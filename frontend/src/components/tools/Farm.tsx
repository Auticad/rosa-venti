import { useEffect, useMemo, useState } from 'react'
import { fetchForecast, type ForecastHour } from '../../data/openmeteo'
import { ABBR, sectorOf } from '../../engine/rose.ts'
import { SPRAY, sprayHour, windbreak, type SprayLimits, type Verdict } from '../../engine/tools.ts'
import { ALL, fmt, pct, select, type Filter, type WindSeries } from '../../engine/wind.ts'
import FilterBar from '../FilterBar'
import PlacePicker from '../PlacePicker'
import { useWind } from '../WindData'
import { Bars } from '../charts'
import { Direction, Facts, Num } from '../ui'

export function Windbreak({ s: all }: { s: WindSeries }) {
  const [filter, setFilter] = useState<Filter>(ALL), [min, setMin] = useState(5), [height, setHeight] = useState(8), [depth, setDepth] = useState(200)
  const s = useMemo(() => select(all, filter), [all, filter]), w = useMemo(() => windbreak(s, min, height, depth), [s, min, height, depth])
  return (<>
    <div className="toolbar"><FilterBar value={filter} onChange={setFilter} /></div>
    <div className="fields"><Num label="Vento da fermare, oltre" value={min} onChange={setMin} unit="m/s" min={1} max={25} step={0.5} /><Num label="Altezza della barriera" value={height} onChange={setHeight} unit="m" min={1} max={40} step={0.5} /><Num label="Profondità del campo" value={depth} onChange={setDepth} unit="m" min={10} max={5000} step={10} /></div>
    {w.strong === 0 ? <p>In questo periodo nessuna ora supera la soglia. Abbassala per avere un risultato.</p> : <>
      <Facts items={[['Asse della barriera', `${ABBR[sectorOf(w.axis)]}-${ABBR[sectorOf(w.axis + 180)]}`, `a ${w.axis}° dal nord`], ['File necessarie', w.rows, `una ogni ${fmt(w.protectedDepth, 0)} m`], ['Zona protetta', `${fmt(w.protectedDepth, 0)} m`, `sottovento; circa ${fmt(w.upwind, 0)} m sopravento`], ['Ore oltre la soglia', pct(w.strong)], ['Vento forte ben intercettato', pct(w.near, 0), 'entro 45° dalla perpendicolare']]} />
      <h3>Efficacia secondo l'orientamento</h3><Bars values={w.score} labels={w.score.map((_, i) => `${i * 5}°`)} every={6} mark={w.axis / 5} max={1} axis="asse della barriera: 0° = nord-sud, 90° = est-ovest" label="Efficacia per orientamento" />
      {w.near < 0.65 && <p className="text-secondary">I venti forti arrivano da direzioni diverse e una sola barriera ne lascia passare molti. Valuta due barriere ad angolo.</p>}</>}
  </>)
}

export const when = (t: string) => new Date(t).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })
/** Previsione di tre giorni per il luogo scelto, dall'ora attuale in poi. */
export function useForecast() {
  const { place, setPlace } = useWind(), [hours, setHours] = useState<ForecastHour[] | null>(null), [error, setError] = useState(''), [turn, setTurn] = useState(0)
  useEffect(() => {
    const stop = new AbortController()
    setHours(null); setError('')
    fetchForecast(place, stop.signal).then(setHours).catch((e: Error) => { if (e.name !== 'AbortError') setError(e.message) })
    return () => stop.abort()
  }, [place, turn])
  return { place, setPlace, error, retry: () => setTurn((t) => t + 1), hours: hours?.filter((h) => new Date(h.time).getTime() >= Date.now() - 36e5) ?? null }
}

const TONE: Record<Verdict, string> = { adatta: 'bg-green-lt', 'con cautela': 'bg-yellow-lt', 'da evitare': 'bg-red-lt' }
export function Spray() {
  const f = useForecast(), [l, setL] = useState<SprayLimits>(SPRAY), [guard, setGuard] = useState(false), [side, setSide] = useState(90), set = (p: Partial<SprayLimits>) => setL({ ...l, ...p })
  const rows = f.hours?.map((h) => ({ ...h, ...sprayHour(h, l, guard ? side : null) })), days = [...new Set(rows?.map((r) => r.time.slice(0, 10)))]
  return (<>
    <PlacePicker place={f.place} onPlace={f.setPlace} />
    <div className="fields mt-3"><Num label="Vento massimo" value={l.max} onChange={(max) => set({ max })} unit="m/s" min={0.5} max={5} step={0.5} hint="Buone pratiche: 3 m/s, mai oltre 5" /><Num label="Temperatura massima" value={l.tMax} onChange={(tMax) => set({ tMax })} unit="°C" min={10} max={40} /><Num label="Umidità minima" value={l.rh} onChange={(rh) => set({ rh })} unit="%" max={100} />
      <label className="form-check field"><input type="checkbox" className="form-check-input" checked={guard} onChange={(e) => setGuard(e.target.checked)} /><span className="form-check-label">C'è un'area sensibile vicino</span></label>
      {guard && <Direction label="Vista dal campo, si trova a" value={side} onChange={setSide} />}</div>
    {f.error && <div className="alert alert-warning mt-3" role="alert">{f.error} <button type="button" className="btn btn-sm ms-2" onClick={f.retry}>Riprova</button></div>}
    {!rows && !f.error && <p className="mt-3">Scarico la previsione di {f.place.name}...</p>}
    {rows && days.map((d) => <section key={d}><h3>{when(d)}</h3><div className="table-responsive"><table className="table numbers"><thead><tr><th>Ora</th><th>Vento</th><th>Da</th><th>Raffica</th><th>Temp.</th><th>Umid.</th><th className="text-start">Giudizio</th></tr></thead><tbody>
      {rows.filter((r) => r.time.startsWith(d)).map((r) => <tr key={r.time}><th>{r.time.slice(11, 16)}</th><td>{fmt(r.v)} m/s</td><td>{ABBR[sectorOf(r.dir)]}</td><td>{r.gust === null ? '-' : fmt(r.gust)}</td><td>{fmt(r.t, 0)} °C</td><td>{fmt(r.rh, 0)}%</td><td className="text-start"><span className={`badge ${TONE[r.verdict]}`}>{r.verdict}</span> {r.why.join(', ')}</td></tr>)}</tbody></table></div></section>)}
    {rows && <p className="text-secondary">Previsione <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a> (CC BY 4.0), vento a 10 m. Misura il vento in campo prima di iniziare.</p>}
  </>)
}
