import { RAD, angleDiff, norm360 } from './math.ts'
import { CALM, type WindSeries } from './wind.ts'

// Calcoli degli strumenti pratici. Ogni funzione dichiara ipotesi e unita'; le fonti sono in data/tools.ts.

// --- energia

/** Densita' dell'aria nell'atmosfera standard, kg/m3. */
export const airDensity = (heightM: number) => 1.225 * (1 - 2.25577e-5 * heightM) ** 4.2559
export const BETZ = 16 / 27
/** Profilo logaritmico in condizioni neutre. */
export const logProfile = (v: number, from: number, to: number, z0: number) => v * Math.log(to / z0) / Math.log(from / z0)
/** Esponente del profilo fra 10 e 100 m, limitato a valori fisici. */
export const shear = (v10: number, v100: number) => Math.min(0.6, Math.max(-0.1, Math.log10(v100 / v10)))

/** Velocita' alla quota del mozzo, ora per ora: dai dati a 100 m se ci sono, altrimenti dal profilo logaritmico. */
export function atHeight(s: WindSeries, z: number, z0: number): Float32Array {
  return s.v10.map((v, i) => {
    const w = s.v100?.[i]
    return w !== undefined && v > 0.3 && w > 0 ? v * (z / 10) ** shear(v, w) : w !== undefined ? w : logProfile(v, 10, z, z0)
  })
}

export interface Turbine { diameter: number; rated: number; cp: number; cutIn: number; cutOut: number; losses: number }
/** Potenza elettrica in kW: cresce con il cubo della velocita' fino a quella nominale. */
export function turbinePower(v: number, t: Turbine, rho: number): number {
  if (v < t.cutIn || v >= t.cutOut) return 0
  return Math.min(t.rated, 0.5 * rho * Math.PI * (t.diameter / 2) ** 2 * t.cp * v ** 3 / 1000)
}
export interface Energy { annual: number; factor: number; mean: number; density: number; bySector: number[]; stopped: number }
export function windEnergy(s: WindSeries, v: Float32Array, t: Turbine, rho: number, sectorOf: (d: number) => number): Energy {
  const bySector = Array.from({ length: 16 }, () => 0)
  let kwh = 0, cube = 0, sum = 0, stopped = 0
  for (let i = 0; i < s.n; i++) {
    const p = turbinePower(v[i], t, rho)
    kwh += p; cube += v[i] ** 3; sum += v[i]
    if (p === 0) stopped++
    if (!Number.isNaN(s.dir[i])) bySector[sectorOf(s.dir[i])] += p
  }
  const n = s.n || 1, power = (kwh / n) * (1 - t.losses)
  return { annual: power * 8760, factor: power / t.rated, mean: sum / n, density: 0.5 * rho * cube / n, bySector: bySector.map((e) => (kwh ? e / kwh : 0)), stopped: stopped / n }
}

// --- edifici

/** Terreno attorno all'edificio (ASHRAE): esponente e spessore dello strato limite. */
export const TERRAIN = { citta: [0.33, 460], periferia: [0.22, 370], aperto: [0.14, 270] } as const
export type Terrain = keyof typeof TERRAIN
export const localWind = (v10: number, height: number, t: Terrain) => { const [a, d] = TERRAIN[t]; return v10 * (270 / 10) ** 0.14 * (height / d) ** a }
/** Efficacia dell'apertura: 0,55 con vento perpendicolare, 0,30 a 45 gradi, zero con vento radente (ultimo tratto: ipotesi dell'app). */
export const openingCv = (angle: number) => (angle <= 45 ? 0.55 - (0.25 * angle) / 45 : 0.3 * (1 - (angle - 45) / 45))

export interface Room { facade: number; area: number; volume: number; height: number; terrain: Terrain }
/** Ricambi d'aria all'ora con aperture uguali sulle due facciate opposte. */
export function airChanges(dir: number, v10: number, r: Room): number {
  if (v10 < CALM || Number.isNaN(dir)) return 0
  const d = Math.abs(angleDiff(r.facade, dir)), angle = Math.min(d, 180 - d)
  return (openingCv(angle) * r.area * localWind(v10, r.height, r.terrain) * 3600) / r.volume
}
export function ventilation(s: WindSeries, r: Room, target: number) {
  const a = Float32Array.from({ length: s.n }, (_, i) => airChanges(s.dir[i], s.v10[i], r))
  let ok = 0
  for (const x of a) if (x >= target) ok++
  return { rates: a, ok: s.n ? ok / s.n : 0 }
}
/** La stessa stanza girata di 10 gradi per volta: quota di ore che raggiungono l'obiettivo. */
export const orientations = (s: WindSeries, r: Room, target: number) => Array.from({ length: 18 }, (_, i) => ({ facade: i * 10, ok: ventilation(s, { ...r, facade: i * 10 }, target).ok }))

// --- ambiente

export const EARTH = 6371
/** Punto a una distanza (km) e un azimut da un altro, sulla sfera. */
export function destination(lat: number, lon: number, bearing: number, km: number): [number, number] {
  const a = lat * RAD, d = km / EARTH, b = bearing * RAD, y = Math.asin(Math.sin(a) * Math.cos(d) + Math.cos(a) * Math.sin(d) * Math.cos(b))
  return [y / RAD, lon + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(a), Math.cos(d) - Math.sin(a) * Math.sin(y)) / RAD]
}
export function bearingTo(la1: number, lo1: number, la2: number, lo2: number) {
  const a = la1 * RAD, b = la2 * RAD, l = (lo2 - lo1) * RAD
  const h = Math.sin((b - a) / 2) ** 2 + Math.cos(a) * Math.cos(b) * Math.sin(l / 2) ** 2
  return { bearing: norm360(Math.atan2(Math.sin(l) * Math.cos(b), Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(l)) / RAD), km: 2 * EARTH * Math.asin(Math.sqrt(h)) }
}
/** Quanto spesso un punto, visto dall'impianto in direzione `bearing`, si trova sottovento. */
export function downwind(s: WindSeries, bearing: number, halfWidth: number) {
  let hit = 0, weak = 0, calm = 0
  const byHour = Array.from({ length: 24 }, () => 0), hours = Array.from({ length: 24 }, () => 0)
  for (let i = 0; i < s.n; i++) {
    hours[s.hour[i]]++
    if (s.v10[i] < CALM) { calm++; continue }
    if (Number.isNaN(s.dir[i]) || Math.abs(angleDiff(s.dir[i] + 180, bearing)) > halfWidth) continue
    hit++; byHour[s.hour[i]]++
    if (s.v10[i] < 2) weak++
  }
  const n = s.n || 1
  return { share: hit / n, weak: hit ? weak / hit : 0, calm: calm / n, byHour: byHour.map((x, h) => (hours[h] ? x / hours[h] : 0)) }
}

// --- agricoltura

/** Barriera migliore contro i venti oltre `threshold`: quella che ne riceve di piu' vicino alla perpendicolare. */
export function windbreak(s: WindSeries, threshold: number, height: number, depth: number) {
  const strong: number[] = []
  for (let i = 0; i < s.n; i++) if (s.v10[i] >= threshold && !Number.isNaN(s.dir[i])) strong.push(s.dir[i])
  const score = Array.from({ length: 36 }, (_, i) => { let q = 0; for (const d of strong) q += Math.abs(Math.sin((d - i * 5) * RAD)); return strong.length ? q / strong.length : 0 })
  const best = score.indexOf(Math.max(...score)) * 5
  let near = 0
  for (const d of strong) if (Math.abs(Math.sin((d - best) * RAD)) >= Math.SQRT1_2) near++
  return { axis: best, score, strong: s.n ? strong.length / s.n : 0, near: strong.length ? near / strong.length : 0, protectedDepth: 10 * height, upwind: 2 * height, rows: Math.max(1, Math.ceil(depth / (10 * height))) }
}

export type Verdict = 'adatta' | 'con cautela' | 'da evitare'
export interface SprayLimits { max: number; stop: number; min: number; tMin: number; tMax: number; rh: number }
export const SPRAY: SprayLimits = { max: 3, stop: 5, min: 1, tMin: 10, tMax: 25, rh: 50 }
/** Valuta un'ora per un trattamento. `sensitive` = direzione dell'area da proteggere vista dal campo. */
export function sprayHour(h: { v: number; gust: number | null; dir: number; t: number; rh: number; rain: number }, l: SprayLimits, sensitive: number | null): { verdict: Verdict; why: string[] } {
  const no: string[] = [], care: string[] = []
  if (h.v > l.stop) no.push('vento troppo forte'); else if (h.v > l.max) no.push('vento oltre il limite: attendi che cali')
  if (h.v < l.min) care.push('aria quasi ferma: possibile inversione termica')
  if (h.gust !== null && h.gust > l.stop && !no.length) care.push('raffiche forti')
  if (h.t > l.tMax || h.t < l.tMin) care.push(h.t > l.tMax ? 'troppo caldo' : 'troppo freddo')
  if (h.rh < l.rh) care.push('aria secca')
  if (h.rain > 0.1) no.push('pioggia')
  if (sensitive !== null && h.v >= l.min && Math.abs(angleDiff(h.dir + 180, sensitive)) <= 45) no.push('il vento va verso l\'area sensibile')
  return { verdict: no.length ? 'da evitare' : care.length ? 'con cautela' : 'adatta', why: [...no, ...care] }
}

// --- nautica, aviazione, sport

/** Vento apparente su una barca che va a `boat` nodi con il vento reale a `twa` gradi dalla prua. */
export function apparentWind(tws: number, twa: number, boat: number) {
  const x = tws * Math.sin(twa * RAD), y = tws * Math.cos(twa * RAD) + boat
  return { speed: Math.hypot(x, y), angle: Math.abs(Math.atan2(x, y) / RAD) }
}
export const POINTS: [number, string][] = [[40, 'controvento'], [60, 'bolina'], [80, 'bolina larga'], [100, 'traverso'], [150, 'lasco'], [170, 'gran lasco'], [181, 'poppa']]
export const pointOfSail = (twa: number) => POINTS.find(([max]) => twa < max)![1]
/** Per una rotta: quota di ore in ciascuna andatura, sul totale. */
export function sailing(s: WindSeries, course: number) {
  const out = Object.fromEntries(POINTS.map(([, n]) => [n, 0])) as Record<string, number>
  let calm = 0
  for (let i = 0; i < s.n; i++) { if (s.v10[i] < CALM || Number.isNaN(s.dir[i])) calm++; else out[pointOfSail(Math.abs(angleDiff(course, s.dir[i])))]++ }
  for (const k in out) out[k] /= s.n || 1
  return { points: out, calm: calm / (s.n || 1) }
}

/** Componenti del vento su una pista. `heading` geografico. Traverso positivo da destra, frontale positivo se contrario al moto. */
export function runwayWind(heading: number, dir: number, v: number) {
  const a = angleDiff(heading, dir) * RAD
  return { cross: v * Math.sin(a), head: v * Math.cos(a) }
}
/** Quota di ore in cui il traverso resta entro il limite. Le calme contano come utilizzabili. */
export function usability(s: WindSeries, heading: number, limit: number) {
  let ok = 0, n = 0
  for (let i = 0; i < s.n; i++) {
    if (s.v10[i] < CALM) { ok++; n++; continue }
    if (Number.isNaN(s.dir[i])) continue
    n++
    if (Math.abs(runwayWind(heading, s.dir[i], s.v10[i]).cross) <= limit) ok++
  }
  return n ? ok / n : 0
}

export interface Spot { facing: number; from: number; to: number; min: number; max: number }
/** `facing` = verso il mare aperto o verso valle. L'angolo e' fra il vento e quella direzione: 0 = dal mare, 180 = da terra. */
export const spotAngle = (dir: number, facing: number) => Math.abs(angleDiff(facing, dir))
export const spotOk = (dir: number, v: number, s: Spot) => { const a = spotAngle(dir, s.facing); return v >= s.min && v <= s.max && a >= s.from && a <= s.to }
export function spotByMonth(s: WindSeries, spot: Spot) {
  const ok = Array.from({ length: 12 }, () => 0), n = Array.from({ length: 12 }, () => 0)
  for (let i = 0; i < s.n; i++) { n[s.month[i] - 1]++; if (!Number.isNaN(s.dir[i]) && spotOk(s.dir[i], s.v10[i], spot)) ok[s.month[i] - 1]++ }
  return ok.map((x, i) => (n[i] ? x / n[i] : 0))
}

// --- atmosfera

export const OMEGA = 7.2921e-5
export const coriolis = (lat: number) => 2 * OMEGA * Math.sin(lat * RAD)
/** Vento geostrofico in m/s. Gradiente in hPa ogni 100 km. */
export const geostrophic = (gradient: number, lat: number, rho = 1.225) => (gradient * 100) / 1e5 / (rho * Math.abs(coriolis(lat)))

/** Pressione di vapore saturo in hPa (Tetens). */
const es = (t: number) => 6.112 * Math.exp((17.67 * t) / (t + 243.5))
/**
 * Fohn ideale: l'aria sale, condensa, perde come pioggia tutta l'acqua condensata e scende secca.
 * Passi di 10 m, pressione dall'equazione idrostatica.
 */
export function foehn(t0: number, rh: number, crest: number, landing = 0) {
  const G = 9.81, CP = 1004, RD = 287, LV = 2.5e6, dz = 10
  let t = t0, p = 1013.25, base: number | null = null
  let q = 0.622 * (rh / 100) * es(t) / (p - (rh / 100) * es(t))
  const path: [number, number][] = [[0, t]]
  for (let z = 0; z < crest; z += dz) {
    const qs = 0.622 * es(t) / (p - es(t)), T = t + 273.15
    let rate = G / CP
    if (q >= qs) { base ??= z; rate = (G / CP) * (1 + (LV * qs) / (RD * T)) / (1 + (LV * LV * qs * 0.622) / (CP * RD * T * T)) }
    t -= rate * dz; p *= Math.exp((-G * dz) / (RD * T))
    if (base !== null) q = Math.min(q, 0.622 * es(t) / (p - es(t)))
    path.push([z + dz, t])
  }
  const top = t, pressure = 1013.25 * Math.exp((-G * landing) / (RD * (t0 + 273.15)))
  t += (G / CP) * (crest - landing)
  path.push([landing, t])
  const e = (q * pressure) / (0.622 + q)
  return { top, end: t, gain: t - t0, base, rh: Math.min(100, (100 * e) / es(t)), path }
}
