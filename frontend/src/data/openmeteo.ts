import type { Sample } from '../engine/compare.ts'
import type { WindSeries } from '../engine/wind.ts'
import type { Place } from './places.ts'

// Dati di Open-Meteo.com, licenza CC BY 4.0. Uso gratuito non commerciale: 600 richieste al minuto, 10.000 al giorno;
// un anno di dati orari ne vale circa 26.

export type Model = 'migliore' | 'era5'
export const MODELS: Record<Model, string> = { migliore: 'Migliore disponibile (9-25 km)', era5: 'ERA5, serie omogenea (25 km)' }

const iso = (d: Date) => d.toISOString().slice(0, 10)
/** Anni interi che finiscono sei giorni fa: gli archivi arrivano con qualche giorno di ritardo. */
export function periodOf(years: number, today = new Date()): [string, string] {
  const end = new Date(today.getTime() - 6 * 864e5), start = new Date(end)
  start.setUTCFullYear(start.getUTCFullYear() - years); start.setUTCDate(start.getUTCDate() + 1)
  return [iso(start), iso(end)]
}
export function archiveUrl(p: Place, years: number, model: Model, today = new Date()) {
  const [from, to] = periodOf(years, today)
  return `https://archive-api.open-meteo.com/v1/archive?latitude=${p.lat}&longitude=${p.lon}&start_date=${from}&end_date=${to}&hourly=wind_speed_10m,wind_direction_10m,wind_speed_100m&wind_speed_unit=ms&timezone=GMT&timeformat=unixtime${model === 'era5' ? '&models=era5' : ''}`
}

export interface Archive { elevation?: number; hourly: { time: number[]; wind_speed_10m: (number | null)[]; wind_direction_10m: (number | null)[]; wind_speed_100m?: (number | null)[] } }

/** Le ore diventano ore solari locali: UTC piu' un'ora ogni 15 gradi di longitudine. Cosi' le brezze restano allineate al Sole, senza ora legale. */
export function toSeries(a: Archive, p: Place, model: Model): WindSeries {
  const h = a.hourly, keep: number[] = []
  h.time.forEach((_, i) => { if (h.wind_speed_10m[i] !== null && h.wind_speed_10m[i] !== undefined) keep.push(i) })
  const when = keep.map((i) => new Date((h.time[i] + p.lon * 240) * 1000 + 30 * 60e3)), high = h.wind_speed_100m
  return {
    name: p.name, lat: p.lat, lon: p.lon, elevation: a.elevation ?? null, source: `Open-Meteo, ${model === 'era5' ? 'ERA5' : 'archivio storico'}`,
    from: keep.length ? iso(new Date(h.time[keep[0]] * 1000)) : '', to: keep.length ? iso(new Date(h.time[keep.at(-1)!] * 1000)) : '', n: keep.length,
    month: Uint8Array.from(when, (d) => d.getUTCMonth() + 1), hour: Uint8Array.from(when, (d) => d.getUTCHours()),
    dir: Float32Array.from(keep, (i) => (h.wind_direction_10m[i] ?? NaN) % 360), v10: Float32Array.from(keep, (i) => h.wind_speed_10m[i]!),
    v100: high && keep.every((i) => high[i] !== null && high[i] !== undefined) ? Float32Array.from(keep, (i) => high[i]!) : null, clock: 'solare',
  }
}

async function get<T>(url: string, signal?: AbortSignal): Promise<T> {
  let r: Response
  try { r = await fetch(url, { signal }) } catch (e) { if ((e as Error).name === 'AbortError') throw e; throw new Error('Open-Meteo non risponde. Controlla la connessione e riprova.') }
  if (r.status === 429) throw new Error('Troppi dati richiesti a Open-Meteo in poco tempo. Aspetta un minuto e riprova.')
  const body = await r.json().catch(() => null)
  if (!r.ok || !body) throw new Error(`Open-Meteo ha rifiutato la richiesta${body?.reason ? `: ${body.reason}` : ` (errore ${r.status})`}.`)
  return body as T
}
export const fetchArchive = async (p: Place, years: number, model: Model, signal?: AbortSignal) => {
  const s = toSeries(await get<Archive>(archiveUrl(p, years, model), signal), p, model)
  if (!s.n) throw new Error('Nessun dato di vento per questo luogo e periodo.')
  return s
}

/** Ore del modello fra due istanti, per il confronto con una stazione. */
export async function fetchModelHours(p: { lat: number; lon: number }, from: number, to: number, model: Model, signal?: AbortSignal): Promise<Sample[]> {
  const { hourly: h } = await get<Archive>(`https://archive-api.open-meteo.com/v1/archive?latitude=${p.lat}&longitude=${p.lon}&start_date=${iso(new Date(from))}&end_date=${iso(new Date(to))}&hourly=wind_speed_10m,wind_direction_10m&wind_speed_unit=ms&timezone=GMT&timeformat=unixtime${model === 'era5' ? '&models=era5' : ''}`, signal)
  return h.time.flatMap((t, i) => { const v = h.wind_speed_10m[i]; return v === null || v === undefined ? [] : [{ at: t * 1000, v, dir: (h.wind_direction_10m[i] ?? NaN) % 360 }] })
}

export interface Found extends Place { detail: string }
export async function searchPlaces(q: string, signal?: AbortSignal): Promise<Found[]> {
  interface R { name: string; latitude: number; longitude: number; country?: string; admin1?: string }
  const r = await get<{ results?: R[] }>(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=it&format=json`, signal)
  return (r.results ?? []).map((x) => ({ name: x.name, lat: +x.latitude.toFixed(3), lon: +x.longitude.toFixed(3), detail: [x.admin1, x.country].filter(Boolean).join(', ') }))
}

/** `at` = istante in millisecondi, `time` = ora locale del luogo (AAAA-MM-GGThh:mm). */
export interface ForecastHour { at: number; time: string; v: number; gust: number | null; dir: number; t: number; rh: number; rain: number }
type N = (number | null)[]
export interface Forecast { utc_offset_seconds: number; hourly: { time: number[]; wind_speed_10m: N; wind_gusts_10m: N; wind_direction_10m: N; temperature_2m: N; relative_humidity_2m: N; precipitation: N } }
export const forecastUrl = (p: Place) => `https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&hourly=wind_speed_10m,wind_gusts_10m,wind_direction_10m,temperature_2m,relative_humidity_2m,precipitation&wind_speed_unit=ms&timezone=auto&timeformat=unixtime&forecast_days=3`
/** Gli istanti sono UTC: con lo scarto del luogo si ottiene la sua ora, anche se il dispositivo sta in un altro fuso. */
export function toHours(r: Forecast): ForecastHour[] {
  const h = r.hourly
  return h.time.flatMap((sec, i) => {
    const v = h.wind_speed_10m[i], dir = h.wind_direction_10m[i], t = h.temperature_2m[i], rh = h.relative_humidity_2m[i]
    return v === null || dir === null || t === null || rh === null ? [] : [{ at: sec * 1000, time: new Date((sec + r.utc_offset_seconds) * 1000).toISOString().slice(0, 16), v, dir, t, rh, gust: h.wind_gusts_10m[i], rain: h.precipitation[i] ?? 0 }]
  })
}
/** Posizione dell'ora piu' vicina a un istante. */
export const nearestHour = (hours: ForecastHour[], now: number) => hours.reduce((best, h, i) => (Math.abs(h.at - now) < Math.abs(hours[best].at - now) ? i : best), 0)
export async function fetchForecast(p: Place, signal?: AbortSignal): Promise<ForecastHour[]> {
  const hours = toHours(await get<Forecast>(forecastUrl(p), signal))
  if (!hours.length) throw new Error('Nessuna previsione per questo luogo.')
  return hours
}
