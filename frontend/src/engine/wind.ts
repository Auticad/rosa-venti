import { RAD, norm360 } from './math.ts'

// Serie di vento e statistica. Direzioni di provenienza in gradi, velocita' in m/s.

export interface WindSeries {
  name: string
  lat: number
  lon: number
  /** Quota del terreno in metri, se nota. */
  elevation: number | null
  source: string
  from: string
  to: string
  n: number
  month: Uint8Array        // 1-12
  hour: Uint8Array         // 0-23
  dir: Float32Array        // NaN se la direzione manca
  v10: Float32Array
  v100: Float32Array | null
  /** Istanti del file, in millisecondi, senza correggere il fuso: solo per i CSV. */
  at?: Float64Array
  /** Che cosa indica `hour`. */
  clock: 'solare' | 'file'
}

export interface Filter { months: number[]; hours: [number, number] }
export const ALL: Filter = { months: [], hours: [0, 24] }
export const SEASONS: Record<string, number[]> = { anno: [], inverno: [12, 1, 2], primavera: [3, 4, 5], estate: [6, 7, 8], autunno: [9, 10, 11] }

/** Vero se l'ora sta nella fascia. Una fascia come 21-6 passa per la mezzanotte. */
export const inHours = (h: number, [a, b]: [number, number]) => (a === b ? true : a < b ? h >= a && h < b : h >= a || h < b)

export function select(s: WindSeries, f: Filter): WindSeries {
  const all = f.hours[0] % 24 === f.hours[1] % 24
  if (!f.months.length && all) return s
  const keep: number[] = []
  for (let i = 0; i < s.n; i++) if ((!f.months.length || f.months.includes(s.month[i])) && (all || inHours(s.hour[i], f.hours))) keep.push(i)
  const f32 = (a: Float32Array) => Float32Array.from(keep, (i) => a[i]), u8 = (a: Uint8Array) => Uint8Array.from(keep, (i) => a[i])
  return { ...s, n: keep.length, month: u8(s.month), hour: u8(s.hour), dir: f32(s.dir), v10: f32(s.v10), v100: s.v100 && f32(s.v100), at: s.at && Float64Array.from(keep, (i) => s.at![i]) }
}

/** Sotto questa velocita' il vento si conta come calma: 0,5 m/s, circa 1 nodo. */
export const CALM = 0.5
/** Limiti superiori delle classi di velocita'; l'ultima e' aperta. */
export const CLASSES = [2, 4, 6, 8, 11, Infinity]

/** Passo con cui sono scritte le direzioni: 10 gradi nei bollettini, 1 grado in molti archivi, 0 se continue. */
export function resolutionOf(dir: Float32Array): number {
  let one = true, ten = true
  for (const d of dir) { if (Number.isNaN(d)) continue; if (d % 10) ten = false; if (d % 1) { one = false; break } }
  return ten && one ? 10 : one ? 1 : 0
}

export interface Rose { sectors: number; counts: number[][]; calm: number; missing: number; total: number }

/**
 * Tabella direzione per velocita'. Una direzione arrotondata rappresenta un intervallo: se questo scavalca un confine
 * l'osservazione si divide fra i due settori. Senza questa correzione, con dati ogni 10 gradi, alcuni settori
 * raccoglierebbero tre direzioni e altri due.
 */
export function rose(s: WindSeries, sectors = 16): Rose {
  const width = 360 / sectors, res = resolutionOf(s.dir), counts = Array.from({ length: sectors }, () => CLASSES.map(() => 0))
  let calm = 0, missing = 0
  for (let i = 0; i < s.n; i++) {
    const v = s.v10[i]
    if (v < CALM) { calm++; continue }
    if (Number.isNaN(s.dir[i])) { missing++; continue }
    const k = CLASSES.findIndex((c) => v < c), x = norm360(s.dir[i] - res / 2 + width / 2), a = Math.floor(x / width) % sectors
    const inside = res ? Math.min(1, (width * (Math.floor(x / width) + 1) - x) / res) : 1
    counts[a][k] += inside
    if (inside < 1) counts[(a + 1) % sectors][k] += 1 - inside
  }
  return { sectors, counts, calm, missing, total: s.n - missing }
}
export const share = (r: Rose, sector: number) => r.counts[sector].reduce((a, b) => a + b, 0) / (r.total || 1)
export const topSector = (r: Rose) => r.counts.map((_, i) => share(r, i)).reduce((best, x, i, a) => (x > a[best] ? i : best), 0)

export interface Circular { n: number; mean: number; R: number; sd: number; kappa: number; z: number; p: number; vector: number; vectorDir: number; steadiness: number }

/** Statistica circolare delle direzioni (calme escluse) e vento vettoriale medio. */
export function circular(s: WindSeries): Circular {
  let n = 0, S = 0, C = 0, U = 0, V = 0, sum = 0
  for (let i = 0; i < s.n; i++) {
    const v = s.v10[i], d = s.dir[i]
    sum += v
    if (v < CALM || Number.isNaN(d)) continue
    const a = Math.sin(d * RAD), b = Math.cos(d * RAD)
    n++; S += a; C += b; U += v * a; V += v * b
  }
  return { ...fromSums(n, S, C), vector: s.n ? Math.hypot(U, V) / s.n : 0, vectorDir: norm360(Math.atan2(U, V) / RAD), steadiness: sum ? Math.hypot(U, V) / sum : 0 }
}
export function circularOf(degrees: number[]) {
  let S = 0, C = 0
  for (const d of degrees) { S += Math.sin(d * RAD); C += Math.cos(d * RAD) }
  return fromSums(degrees.length, S, C)
}
function fromSums(n: number, S: number, C: number) {
  const r = Math.hypot(S, C), R = n ? r / n : 0
  // concentrazione di von Mises (Fisher, 1993) e test di Rayleigh (Zar; Berens, 2009)
  const kappa = R < 0.53 ? 2 * R + R ** 3 + (5 * R ** 5) / 6 : R < 0.85 ? -0.4 + 1.39 * R + 0.43 / (1 - R) : 1 / (R ** 3 - 4 * R ** 2 + 3 * R)
  return { n, mean: norm360(Math.atan2(S, C) / RAD), R, sd: R > 0 ? Math.sqrt(-2 * Math.log(R)) / RAD : Infinity, kappa, z: n ? (r * r) / n : 0, p: n ? Math.min(1, Math.exp(Math.sqrt(1 + 4 * n + 4 * (n * n - r * r)) - (1 + 2 * n))) : 1 }
}

export function mean(a: ArrayLike<number>) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return a.length ? s / a.length : 0 }
export function quantile(a: Float32Array, q: number) { const b = Float32Array.from(a).sort(), x = (b.length - 1) * q, i = Math.floor(x); return b.length ? b[i] + (x - i) * ((b[i + 1] ?? b[i]) - b[i]) : 0 }

/** Weibull a due parametri con la massima verosimiglianza, sulle velocita' maggiori di zero. */
export function weibull(v: Float32Array): { k: number; c: number } | null {
  const x: number[] = []
  for (const a of v) if (a > 0) x.push(a)
  if (x.length < 10) return null
  const top = Math.max(1e-9, x.reduce((a, b) => Math.max(a, b), 0)), y = x.map((a) => a / top), L = y.map(Math.log), m = mean(L)
  let k = 2
  for (let step = 0; step < 100; step++) {
    let A = 0, B = 0, D = 0
    for (let i = 0; i < y.length; i++) { const p = y[i] ** k; A += p; B += p * L[i]; D += p * L[i] * L[i] }
    const f = B / A - 1 / k - m, df = D / A - (B / A) ** 2 + 1 / (k * k), next = Math.max(0.05, k - f / df)
    if (Math.abs(next - k) < 1e-9) { k = next; break }
    k = next
  }
  return { k, c: top * mean(y.map((a) => a ** k)) ** (1 / k) }
}
export const weibullPdf = (v: number, k: number, c: number) => (v < 0 ? 0 : (k / c) * (v / c) ** (k - 1) * Math.exp(-((v / c) ** k)))

/** Funzione gamma (Lanczos), per media e potenza dalla Weibull. */
export function gamma(z: number): number {
  if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z))
  const g = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7]
  let x = g[0]
  for (let i = 1; i < 9; i++) x += g[i] / (z - 1 + i)
  const t = z + 6.5
  return Math.sqrt(2 * Math.PI) * t ** (z - 0.5) * Math.exp(-t) * x
}

export const UNITS = { 'm/s': 1, 'km/h': 3.6, nodi: 3.6 / 1.852 } as const
export type Unit = keyof typeof UNITS
export const fmt = (x: number, digits = 1) => x.toLocaleString('it-IT', { minimumFractionDigits: digits, maximumFractionDigits: digits })
export const pct = (x: number, digits = 1) => `${fmt(x * 100, digits)}%`
