import { RAD, angleDiff, norm360 } from './math.ts'
import { CALM, type WindSeries } from './wind.ts'

// Confronto fra modello e misure. Istanti in millisecondi UTC, direzioni di provenienza in gradi, velocita' in m/s.

const HOUR = 36e5
export interface Sample { at: number; v: number; dir: number }

/** Intervallo tipico fra due misure, in millisecondi. */
export function stepOf(at: number[]): number {
  const d = at.slice(1, 5000).map((t, i) => t - at[i]).filter((x) => x > 0).sort((a, b) => a - b)
  return d.length ? d[d.length >> 1] : HOUR
}
/**
 * Media delle misure attorno a ogni ora intera, da mezz'ora prima a mezz'ora dopo: il modello da' il valore a quell'istante.
 * La direzione e' la media vettoriale pesata con la velocita'. Un'ora vale solo con almeno il 60% delle misure attese.
 */
export function hourly(samples: Sample[]): Sample[] {
  const s = [...samples].sort((a, b) => a.at - b.at), need = Math.max(1, Math.ceil(0.6 * Math.min(60, HOUR / stepOf(s.map((x) => x.at))))), out: Sample[] = []
  for (let i = 0; i < s.length;) {
    const h = Math.ceil((s[i].at - HOUR / 2) / HOUR) * HOUR
    let n = 0, v = 0, x = 0, y = 0, dirs = 0
    for (; i < s.length && s[i].at <= h + HOUR / 2; i++) { n++; v += s[i].v; if (!Number.isNaN(s[i].dir)) { const w = Math.max(s[i].v, 0.01); dirs++; x += w * Math.sin(s[i].dir * RAD); y += w * Math.cos(s[i].dir * RAD) } }
    if (n >= need) out.push({ at: h, v: v / n, dir: dirs * 2 >= n && Math.hypot(x, y) > 1e-9 ? norm360(Math.atan2(x, y) / RAD) : NaN })
  }
  return out
}

/** Sotto questa velocita' (in uno dei due) la direzione e' troppo instabile per un confronto: scelta dell'app. */
export const STEADY = 2
export interface Month { key: string; n: number; model: number; station: number; mae: number }
export interface Comparison {
  n: number; model: number; station: number; bias: number; mae: number; rmse: number; r: number
  /** Rapporto fra le medie dei cubi: quanto il modello cambia l'energia nel vento. */
  cube: number
  turns: number; turn: number; turnAbs: number; within30: number
  byHour: { model: number[]; station: number[] }; months: Month[]; pairs: [Sample, Sample][]
}
const localHour = (at: number, lon: number) => new Date(at + lon * 240e3 + HOUR / 2).getUTCHours()

export function compare(model: Sample[], station: Sample[], lon: number): Comparison | null {
  const at = new Map(model.map((m) => [m.at, m])), pairs = station.flatMap((s): [Sample, Sample][] => { const m = at.get(s.at); return m ? [[m, s]] : [] }), n = pairs.length
  if (n < 24) return null
  let M = 0, S = 0, MM = 0, SS = 0, MS = 0, abs = 0, sq = 0, m3 = 0, s3 = 0, turns = 0, x = 0, y = 0, turnAbs = 0, near = 0
  const hm = Array(24).fill(0), hs = Array(24).fill(0), hn = Array(24).fill(0), months = new Map<string, Month>()
  for (const [m, s] of pairs) {
    const e = m.v - s.v, h = localHour(s.at, lon), key = new Date(s.at).toISOString().slice(0, 7), k = months.get(key) ?? { key, n: 0, model: 0, station: 0, mae: 0 }
    M += m.v; S += s.v; MM += m.v ** 2; SS += s.v ** 2; MS += m.v * s.v; abs += Math.abs(e); sq += e * e; m3 += m.v ** 3; s3 += s.v ** 3
    hm[h] += m.v; hs[h] += s.v; hn[h]++; k.n++; k.model += m.v; k.station += s.v; k.mae += Math.abs(e); months.set(key, k)
    if (m.v >= STEADY && s.v >= STEADY && !Number.isNaN(m.dir) && !Number.isNaN(s.dir)) { const d = angleDiff(s.dir, m.dir); turns++; x += Math.cos(d * RAD); y += Math.sin(d * RAD); turnAbs += Math.abs(d); if (Math.abs(d) <= 30) near++ }
  }
  const cov = MS / n - (M / n) * (S / n), sd = Math.sqrt(Math.max(0, MM / n - (M / n) ** 2) * Math.max(0, SS / n - (S / n) ** 2)), avg = (a: number[]) => a.map((v, i) => (hn[i] ? v / hn[i] : 0))
  return {
    n, model: M / n, station: S / n, bias: (M - S) / n, mae: abs / n, rmse: Math.sqrt(sq / n), r: sd ? cov / sd : NaN, cube: s3 ? m3 / s3 : NaN,
    turns, turn: turns ? Math.atan2(y, x) / RAD : NaN, turnAbs: turns ? turnAbs / turns : NaN, within30: turns ? near / turns : NaN,
    byHour: { model: avg(hm), station: avg(hs) }, months: [...months.values()].map((k) => ({ ...k, model: k.model / k.n, station: k.station / k.n, mae: k.mae / k.n })), pairs,
  }
}

/** Le ore diventano una serie come le altre, in ore solari locali. */
export function asSeries(s: Sample[], name: string, lat: number, lon: number, source: string): WindSeries {
  const day = (t?: Sample) => (t ? new Date(t.at).toISOString().slice(0, 10) : ''), solar = s.map((x) => new Date(x.at + lon * 240e3 + HOUR / 2))
  return { name, lat, lon, elevation: null, source, from: day(s[0]), to: day(s.at(-1)), n: s.length, month: Uint8Array.from(solar, (d) => d.getUTCMonth() + 1), hour: Uint8Array.from(solar, (d) => d.getUTCHours()), dir: Float32Array.from(s, (x) => (x.v < CALM ? NaN : x.dir)), v10: Float32Array.from(s, (x) => x.v), v100: null, clock: 'solare' }
}

export type Clock = 'solare' | 'ufficiale' | 'utc'
const lastSunday = (y: number, month: number) => { const d = new Date(Date.UTC(y, month + 1, 0)); return Date.UTC(y, month, d.getUTCDate() - d.getUTCDay(), 1) }
/** Da ora italiana a UTC. L'ora legale va dall'ultima domenica di marzo all'ultima di ottobre, alle 01:00 UTC. */
export function toUtc(naive: number, clock: Clock): number {
  if (clock === 'utc') return naive
  const solar = naive - HOUR, y = new Date(naive).getUTCFullYear()
  return clock === 'ufficiale' && solar - HOUR >= lastSunday(y, 2) && solar - HOUR < lastSunday(y, 9) ? solar - HOUR : solar
}
