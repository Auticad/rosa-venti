import type { ReactNode } from 'react'
import { MODELS, type Model } from '../data/openmeteo'
import PlacePicker from './PlacePicker'
import { useSeries } from './WindData'
import type { WindSeries } from '../engine/wind.ts'

const day = (s: string) => s.split('-').reverse().join('/')
/** Luogo, periodo e fonte dei dati. I figli ricevono la serie solo quando c'e'. */
export default function SeriesBar({ children, extra }: { children: (s: WindSeries) => ReactNode; extra?: ReactNode }) {
  const d = useSeries()
  return (<>
    <section className="card mb-3"><div className="card-body series-bar">
      {d.csv ? <div className="d-flex flex-wrap gap-2 align-items-center"><strong>{d.csv.name}</strong><button type="button" className="btn" onClick={() => d.setCsv(null)}>Torna ai dati online</button></div> : <>
        <PlacePicker place={d.place} onPlace={d.setPlace} />
        <select className="form-select w-auto" aria-label="Periodo" value={d.choice.years} onChange={(e) => d.setChoice({ ...d.choice, years: +e.target.value })}>{[1, 5, 10].map((y) => <option key={y} value={y}>{y === 1 ? 'Ultimo anno' : `Ultimi ${y} anni`}</option>)}</select>
        <select className="form-select w-auto" aria-label="Archivio" value={d.choice.model} onChange={(e) => d.setChoice({ ...d.choice, model: e.target.value as Model })}>{Object.entries(MODELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      </>}
      {extra}
      <p className="text-secondary mb-0 w-100" role="status">
        {d.loading ? <><span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />Scarico i dati di {d.place.name}. Dieci anni possono richiedere qualche secondo.</>
          : d.series ? <>{d.series.n.toLocaleString('it-IT')} ore, dal {day(d.series.from)} al {day(d.series.to)}. Fonte: {!d.series.source.startsWith('Open-Meteo') ? d.series.source : <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">{d.series.source}</a>}{d.series.source.startsWith('Open-Meteo') && ' (CC BY 4.0)'}.{d.series.source.startsWith('Open-Meteo') && ' Vento a 10 m.'} Ore {d.series.clock === 'solare' ? 'solari locali' : 'come nel file'}.{Date.parse(d.series.to) - Date.parse(d.series.from) < 350 * 864e5 && ' Meno di un anno: mancano alcune stagioni.'}</> : null}
      </p>
      {d.error && <div className="alert alert-warning mb-0 w-100" role="alert">{d.error} <button type="button" className="btn btn-sm ms-2" onClick={d.retry}>Riprova</button></div>}
    </div></section>
    {d.series && children(d.series)}
  </>)
}
