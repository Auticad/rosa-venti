import type { ForecastHour } from '../data/openmeteo'
import { REFS } from '../data/sources'
import { ROSE } from '../data/winds'
import { beaufort } from '../engine/beaufort.ts'
import { ABBR, sectorOf, wholeDegrees } from '../engine/rose.ts'
import { CALM, fmt } from '../engine/wind.ts'
import PlacePicker from './PlacePicker'
import type { useForecast } from './useForecast'
import { Slider } from './ui'

const clock = (ms: number) => new Date(ms).toLocaleString('it-IT', { weekday: 'long', hour: '2-digit', minute: '2-digit' })
/** Giorno e ora del luogo, non del dispositivo. */
const label = (h: ForecastHour) => `${new Date(`${h.time.slice(0, 10)}T12:00`).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric' })}, ore ${h.time.slice(11, 16)}`

interface Props { f: ReturnType<typeof useForecast>; at: number; start: number; onAt: (ahead: number) => void; onLook: ((deg: number) => void) | null }
/** Vento previsto nel luogo scelto. `start` e' l'ora attuale nell'elenco, `at` lo spostamento in avanti. */
export default function WindNow({ f, at, start, onAt, onLook }: Props) {
  const h = f.hours?.[start + at], calm = h && h.v < CALM, sector = h ? sectorOf(h.dir) : 0
  return (
    <section className="card"><div className="card-body">
      <h2 className="card-title"><span className="now-mark" aria-hidden="true" />{at ? 'Vento previsto' : 'Vento adesso'}</h2>
      <PlacePicker place={f.place} onPlace={f.setPlace} />
      {h && f.hours && <div className="mt-3">
        <p className="now-speed">{fmt(h.v)} m/s <span>{fmt(h.v * 3.6, 0)} km/h</span></p>
        <p className="mb-1">{calm ? 'Aria quasi ferma: la direzione non è significativa.' : <>{beaufort(h.v).name}, forza {beaufort(h.v).force}. Viene da <strong>{ABBR[sector]}, {wholeDegrees(h.dir)}°</strong>: {ROSE[sector].name}.</>}{h.gust !== null && ` Raffiche ${fmt(h.gust * 3.6, 0)} km/h.`}</p>
        <Slider label="Ora" value={at} onChange={onAt} min={0} max={f.hours.length - 1 - start} step={1} show={label(h)} />
        <div className="d-flex flex-wrap gap-2 mt-2">{at > 0 && <button type="button" className="btn" onClick={() => onAt(0)}>Torna ad adesso</button>}{onLook && !calm && <button type="button" className="btn" onClick={() => onLook(h.dir)}>Girati verso il vento</button>}</div>
        <p className="text-secondary mt-3 mb-0">Previsione <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a> (CC BY 4.0) a 10 m, non una misura. Nomi dalla <a href={REFS.beaufort[1]} target="_blank" rel="noreferrer">scala Beaufort</a>.{f.stale !== null && ` Copia salvata ${clock(f.stale)}.`}</p>
      </div>}
      {!f.hours && !f.error && <p className="mt-3 mb-0" role="status">Scarico la previsione...</p>}
      {f.error && <div className="alert alert-warning mt-3 mb-0" role="alert">{f.error} <button type="button" className="btn btn-sm ms-2" onClick={f.retry}>Riprova</button></div>}
    </div></section>
  )
}
