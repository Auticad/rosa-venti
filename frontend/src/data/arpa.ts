import { toUtc, type Sample } from '../engine/compare.ts'
import { bearingTo } from '../engine/tools.ts'

// Misure di ARPA Lombardia da dati.lombardia.it, pubblico dominio (CC0). Valori ogni 10 minuti in ora solare, riferiti al periodo che finisce all'orario indicato.

export interface Station { id: string; name: string; province: string; height: number | null; lat: number; lon: number; speed: string; dir: string }
const API = 'https://www.dati.lombardia.it/resource/', q = encodeURIComponent
export const stationsUrl = `${API}nf78-nj6b.json?$select=${q('idsensore,tipologia,idstazione,nomestazione,provincia,quota,lat,lng')}&$where=${q("storico='N' AND tipologia in('Velocità Vento','Direzione Vento')")}&$limit=2000`
/** Le 50.000 misure piu' recenti: a una ogni 10 minuti sono quasi un anno. */
export const sensorUrl = (id: string) => `${API}647i-nhxk.csv?$select=${q('data,valore,stato')}&$where=${q(`idsensore='${id}' AND idoperatore='1'`)}&$order=${q('data DESC')}&$limit=50000`

interface Row { idsensore: string; tipologia: string; idstazione: string; nomestazione: string; provincia?: string; quota?: string; lat: string; lng: string }
/** Una stazione entra solo se ha sia velocita' sia direzione. */
export function toStations(rows: Row[]): Station[] {
  const by = new Map<string, Station>()
  for (const r of rows) {
    const s = by.get(r.idstazione) ?? { id: r.idstazione, name: r.nomestazione, province: r.provincia ?? '', height: r.quota ? Number(r.quota) : null, lat: Number(r.lat), lon: Number(r.lng), speed: '', dir: '' }
    if (/^Velocit/.test(r.tipologia)) s.speed = r.idsensore; else s.dir = r.idsensore
    by.set(r.idstazione, s)
  }
  return [...by.values()].filter((s) => s.speed && s.dir && Number.isFinite(s.lat) && Number.isFinite(s.lon)).sort((a, b) => a.name.localeCompare(b.name, 'it'))
}
export const byDistance = (list: Station[], lat: number, lon: number) => list.map((s) => ({ s, km: bearingTo(lat, lon, s.lat, s.lon).km })).sort((a, b) => a.km - b.km)

/** Righe valide (stato VA o VV): istante UTC e valore. */
export function readSensor(csv: string): Map<number, number> {
  const out = new Map<number, number>()
  for (const line of csv.split('\n').slice(1)) {
    const [t, v, state] = line.replace(/["\r]/g, '').split(',')
    if (!t || !v || (state !== 'VA' && state !== 'VV')) continue
    const at = toUtc(Date.parse(`${t.slice(0, 19)}Z`), 'solare'), x = Number(v)
    if (Number.isFinite(at) && Number.isFinite(x)) out.set(at, x)
  }
  return out
}
/** Unisce i due sensori. -9999 = mancante, 777 e 7777 = calma, 888 e 8888 = direzione variabile. */
export function join(speed: Map<number, number>, dir: Map<number, number>): Sample[] {
  return [...speed].filter(([, v]) => v >= 0 && v < 75).map(([at, v]) => { const d = dir.get(at); return { at, v, dir: d !== undefined && d >= 0 && d <= 360 ? d % 360 : NaN } }).sort((a, b) => a.at - b.at)
}

async function get(url: string, signal?: AbortSignal): Promise<Response> {
  const r = await fetch(url, { signal }).catch((e: Error) => { throw e.name === 'AbortError' ? e : new Error('Il portale di Regione Lombardia non risponde. Controlla la connessione e riprova.') })
  if (!r.ok) throw new Error(`Il portale di Regione Lombardia ha rifiutato la richiesta (errore ${r.status}). Riprova più tardi.`)
  return r
}
export const fetchStations = async (signal?: AbortSignal) => toStations((await (await get(stationsUrl, signal)).json()) as Row[])
export async function fetchSamples(s: Station, signal?: AbortSignal): Promise<Sample[]> {
  const [v, d] = await Promise.all([s.speed, s.dir].map(async (id) => readSensor(await (await get(sensorUrl(id), signal)).text())))
  const out = join(v, d)
  if (!out.length) throw new Error(`Nessuna misura recente da ${s.name}. Scegli un'altra stazione.`)
  return out
}
