import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { readSeries, saveSeries } from '../data/cache'
import { fetchArchive, toSeries, type Archive, type Model } from '../data/openmeteo'
import { PLACES, fileOf, samePlace, type Place } from '../data/places'
import type { WindSeries } from '../engine/wind.ts'
import { DEMO } from '../env'
import { load, save } from '../storage'

export interface Choice { years: number; model: Model }
interface Data {
  place: Place; setPlace: (p: Place) => void
  /** Luoghi preferiti: stanno solo su questo dispositivo. */
  favorites: Place[]; setFavorites: (l: Place[]) => void
  choice: Choice; setChoice: (c: Choice) => void
  /** Serie del luogo scelto oppure del CSV caricato. */
  series: WindSeries | null; loading: boolean; error: string | null
  csv: WindSeries | null; setCsv: (s: WindSeries | null) => void
  need: () => void; retry: () => void
}
const Ctx = createContext<Data | null>(null)
const MONTH = 30 * 864e5

/** Prima la copia nel browser, poi il file pronto (solo online), poi Open-Meteo. Senza rete vale anche una copia vecchia. */
export async function loadSeries(p: Place, c: Choice, signal?: AbortSignal): Promise<WindSeries> {
  const key = `${p.lat},${p.lon},${c.years},${c.model}`, saved = await readSeries(key)
  if (saved && Date.now() - saved.when < MONTH) return { ...saved.series, name: p.name }
  try {
    let s: WindSeries | null = null
    const known = PLACES.find((q) => samePlace(p, q))
    if (DEMO && known && c.years === 5 && c.model === 'migliore') {
      const r = await fetch(`./dati/${fileOf(known)}`, { signal }).catch(() => null)
      if (r?.ok) s = await r.json().then((a: Archive) => toSeries(a, p, c.model)).catch(() => null)
    }
    s ??= await fetchArchive(p, c.years, c.model, signal)
    await saveSeries(key, s)
    return s
  } catch (e) { if (saved && (e as Error).name !== 'AbortError') return { ...saved.series, name: p.name }; throw e }
}

export function WindProvider({ children }: { children: ReactNode }) {
  const [place, setPlaceState] = useState<Place>(() => load('luogo', PLACES[0])), [choice, setChoiceState] = useState<Choice>(() => load('dati', { years: 5, model: 'migliore' as Model }))
  const [favorites, setFavoritesState] = useState<Place[]>(() => load('preferiti', []))
  const [online, setOnline] = useState<WindSeries | null>(null), [csv, setCsv] = useState<WindSeries | null>(null), [loading, setLoading] = useState(false), [error, setError] = useState<string | null>(null)
  const [wanted, setWanted] = useState(false), [turn, setTurn] = useState(0), last = useRef('')

  useEffect(() => {
    if (!wanted) return
    const key = JSON.stringify([place.lat, place.lon, choice, turn])
    if (last.current === key) return
    const stop = new AbortController()
    setLoading(true); setError(null); setOnline(null)
    loadSeries(place, choice, stop.signal).then((s) => { last.current = key; setOnline(s); setLoading(false) })
      .catch((e: Error) => { if (e.name !== 'AbortError') { setError(e.message); setLoading(false) } })
    return () => stop.abort()
  }, [wanted, place, choice, turn])

  const need = useCallback(() => setWanted(true), [])
  const value = useMemo<Data>(() => ({
    place, favorites, choice, csv, setFavorites: (l) => { setFavoritesState(l); save('preferiti', l) },
    setCsv, loading: loading && !csv, error: csv ? null : error, series: csv ?? online, need, retry: () => setTurn((t) => t + 1),
    setPlace: (p) => { setPlaceState(p); setCsv(null); save('luogo', p) }, setChoice: (c) => { setChoiceState(c); save('dati', c) },
  }), [place, favorites, choice, csv, online, loading, error, need])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
export const useWind = () => useContext(Ctx)!
/** Come useWind, ma avvia lo scarico dei dati. */
export function useSeries() { const d = useWind(), { need } = d; useEffect(need, [need]); return d }
