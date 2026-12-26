import { useEffect, useState } from 'react'
import { fetchForecast, type ForecastHour } from '../data/openmeteo'
import type { Place } from '../data/places'
import { load, save } from '../storage'
import { useWind } from './WindData'

interface Saved { key: string; when: number; hours: ForecastHour[] }
const FRESH = 30 * 60e3, KEEP = 8
const keyOf = (p: Place) => `${p.lat},${p.lon}`
const read = (key: string) => load<Saved[]>('previsioni', []).find((s) => s.key === key)

/** Previsione del luogo scelto, dall'ora attuale in poi. Vale mezz'ora; senza rete si usa l'ultima salvata, finche' copre l'ora attuale. */
export function useForecast() {
  const { place, setPlace } = useWind(), [data, setData] = useState<Saved | null>(null), [error, setError] = useState(''), [turn, setTurn] = useState(0), [now, setNow] = useState(Date.now), key = keyOf(place)
  useEffect(() => {
    const tick = () => { if (!document.hidden) setNow(Date.now()) }, id = setInterval(tick, 60e3)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick) }
  }, [])
  const age = Math.floor(now / FRESH)
  useEffect(() => {
    const old = read(key), stop = new AbortController()
    setError(''); setData(old ?? null)
    if (old && Date.now() - old.when < FRESH) return
    fetchForecast(place, stop.signal).then((hours) => {
      const s = { key, when: Date.now(), hours }
      save('previsioni', [s, ...load<Saved[]>('previsioni', []).filter((x) => x.key !== key)].slice(0, KEEP)); setData(s)
    }).catch((e: Error) => { if (e.name !== 'AbortError' && !(old && old.hours.at(-1)!.at > Date.now())) setError(e.message) })
    return () => stop.abort()
  }, [key, turn, age]) // eslint-disable-line react-hooks/exhaustive-deps
  const hours = data?.key === key ? data.hours.filter((h) => h.at > now - 36e5) : null
  /** Momento dello scarico, solo se la copia e' vecchia. */
  const stale = data && hours?.length && now - data.when > 2 * FRESH ? data.when : null
  return { place, setPlace, now, stale, error, retry: () => setTurn((t) => t + 1), hours: hours?.length ? hours : null }
}
