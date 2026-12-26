import { Suspense, lazy, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import CsvLoader from '../components/CsvLoader'
import FilterBar, { describe } from '../components/FilterBar'
import SeriesBar from '../components/SeriesBar'
import { Bars, RoseChart, classLabel, topOf } from '../components/charts'
import { download, fileName, savePng, toCsv } from '../components/export'
import { Facts } from '../components/ui'
import { ROSE } from '../data/winds'
import { ABBR, degreesOf, sectorOf, wholeDegrees } from '../engine/rose.ts'
import { ALL, CLASSES, UNITS, circular, fmt, mean, pct, quantile, rose, select, share, topSector, type Filter, type Unit, type WindSeries } from '../engine/wind.ts'
import { load, save } from '../storage'

const Rose3D = lazy(() => import('../components/Rose3D'))
const MONTHS = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic']

function View({ series }: { series: WindSeries }) {
  const [filter, setFilter] = useState<Filter>(ALL), [unit, setUnit] = useState<Unit>(() => load('unita', 'm/s' as Unit)), [three, setThree] = useState(false), [area, setArea] = useState(false), [picked, setPicked] = useState<number | null>(null), [heading, setHeading] = useState(0), svg = useRef<SVGSVGElement>(null)
  const s = useMemo(() => select(series, filter), [series, filter]), r = useMemo(() => rose(s), [s]), c = useMemo(() => circular(s), [s]), k = UNITS[unit]
  const byMonth = useMemo(() => { const v = Array(12).fill(0), n = Array(12).fill(0); for (let i = 0; i < s.n; i++) { v[s.month[i] - 1] += s.v10[i]; n[s.month[i] - 1]++ } return v.map((x, i) => (n[i] ? (x / n[i]) * k : 0)) }, [s, k])
  const byHour = useMemo(() => { const v = Array(24).fill(0), n = Array(24).fill(0); for (let i = 0; i < s.n; i++) { v[s.hour[i]] += s.v10[i]; n[s.hour[i]]++ } return v.map((x, i) => (n[i] ? (x / n[i]) * k : 0)) }, [s, k])
  const pick = (i: number) => setPicked((p) => (p === i ? null : i)), top = topSector(r), sector = picked ?? top
  const csv = () => download(fileName('rosa', series.name, `${series.from}.csv`), toCsv([['Luogo', series.name], ['Fonte', series.source], ['Periodo', `${series.from} - ${series.to}`], ['Filtro', describe(filter)], ['Calme (< 0,5 m/s)', (100 * r.calm) / (r.total || 1), '%'], [], ['Settore', 'Vento', 'Gradi', ...CLASSES.map((_, i) => `${classLabel(i, unit)} ${unit} (%)`), 'Totale (%)'], ...r.counts.map((row, i) => [ABBR[i], ROSE[i].name, degreesOf(i), ...row.map((x) => (100 * x) / (r.total || 1)), 100 * share(r, i)])]))
  if (!s.n) return <p>Nessuna ora con questo filtro.</p>
  return (
    <div className="data-grid">
      <section className="card"><div className="card-body">
        <div className="toolbar"><FilterBar value={filter} onChange={setFilter} />
          <select className="form-select w-auto" aria-label="Unità" value={unit} onChange={(e) => { setUnit(e.target.value as Unit); save('unita', e.target.value) }}>{Object.keys(UNITS).map((u) => <option key={u}>{u}</option>)}</select>
          <div className="btn-group" role="group" aria-label="Vista"><button type="button" className={`btn${three ? '' : ' active'}`} aria-pressed={!three} onClick={() => setThree(false)}>Piana</button><button type="button" className={`btn${three ? ' active' : ''}`} aria-pressed={three} onClick={() => setThree(true)}>3D</button></div>
        </div>
        {three ? <Suspense fallback={<div className="rose3d loading">Preparo la vista 3D...</div>}><Rose3D heading={heading} rose={r} selected={sector} onSelect={pick} onRotate={(d) => setHeading((h) => h + d)} /></Suspense>
          : <RoseChart ref={svg} rose={r} unit={unit} equalArea={area} selected={picked} onSelect={pick} title={series.name} note={`${series.source}, ${series.from.slice(0, 4)}-${series.to.slice(0, 4)}, ${describe(filter)}`} />}
        {three && <p className="text-secondary mb-2">Altezza = frequenza, colore = velocità, come nella vista piana. Trascina per girare e inclinare.</p>}
        <div className="d-flex flex-wrap gap-3 align-items-center">
          <button type="button" className="btn" onClick={csv}>Esporta CSV</button>
          {!three && <button type="button" className="btn" onClick={() => svg.current && void savePng(svg.current, fileName('rosa', `${series.name}.png`))}>Salva PNG</button>}
          {!three && <label className="form-check mb-0"><input type="checkbox" className="form-check-input" checked={area} onChange={(e) => setArea(e.target.checked)} /><span className="form-check-label">Area proporzionale alla frequenza</span></label>}
        </div>
      </div></section>
      <div className="stack">
        <section className="card"><div className="card-body">
          <p className="text-secondary mb-1">{picked === null ? 'Direzione più frequente' : 'Direzione scelta'}</p>
          <h2 className="wind-title">{ROSE[sector].name}</h2>
          <p className="mb-0">{pct(share(r, sector))} delle ore, da {ABBR[sector]}. {(() => { const v = Array.from(s.v10).filter((x, i) => x >= 0.5 && !Number.isNaN(s.dir[i]) && sectorOf(s.dir[i]) === sector); return `Quando soffia, in media ${fmt(mean(v) * k)} ${unit}.` })()}</p>
        </div></section>
        <section className="card"><div className="card-body"><h2 className="card-title">In sintesi</h2>
          <Facts items={[['Velocità media', `${fmt(mean(s.v10) * k)} ${unit}`], ['Supera nel 10% delle ore', `${fmt(quantile(s.v10, 0.9) * k)} ${unit}`], ['Calme', pct(r.calm / (r.total || 1)), 'sotto 0,5 m/s'], ['Direzione media', c.R < 0.1 ? 'non significativa' : `${wholeDegrees(c.mean)}° ${ABBR[sectorOf(c.mean)]}`, c.R < 0.1 ? 'le direzioni si annullano' : undefined], ['Concentrazione R', fmt(c.R, 2), '0 = da ogni parte, 1 = sempre dalla stessa'], ['Persistenza', pct(c.steadiness, 0), 'vento vettoriale diviso velocità media']]} />
        </div></section>
        {r.missing > 0 && <p className="text-secondary mb-0">{r.missing.toLocaleString('it-IT')} ore ventose senza direzione, escluse dalla rosa.</p>}
      </div>
      <section className="card"><div className="card-body"><h2 className="card-title">Velocità media nei mesi</h2><Bars values={byMonth} labels={MONTHS} format={(x) => fmt(x)} axis={unit} label="Velocità media per mese" /></div></section>
      <section className="card"><div className="card-body"><h2 className="card-title">Velocità media nel giorno</h2><Bars values={byHour} labels={byHour.map((_, i) => String(i))} every={3} format={(x) => fmt(x)} axis={`ora ${s.clock === 'solare' ? 'solare locale' : 'del file'}, ${unit}`} label="Velocità media per ora" /></div></section>
      <section className="card wide"><div className="card-body"><h2 className="card-title">Tabella delle frequenze</h2><div className="table-responsive"><table className="table numbers"><thead><tr><th>Vento</th>{CLASSES.map((_, i) => <th key={i}>{classLabel(i, unit)}</th>)}<th>Totale</th></tr></thead><tbody>{r.counts.map((row, i) => <tr key={i} className={i === picked ? 'table-active' : ''}><th>{ABBR[i]}</th>{row.map((x, j) => <td key={j}>{pct(x / (r.total || 1))}</td>)}<td><strong>{pct(share(r, i))}</strong></td></tr>)}</tbody></table></div><p className="text-secondary mb-0">Classi in {unit}. Scala della rosa: il bordo vale {pct(topOf(r), 0)}.</p></div></section>
    </div>
  )
}

export default function DataPage() {
  return (<><h1 className="page-h1">Rosa statistica</h1><p className="lead-text">Quanto spesso e quanto forte soffia il vento da ogni direzione.</p><SeriesBar>{(s) => <View series={s} />}</SeriesBar><CsvLoader />
    <p className="text-secondary">I dati online vengono da modelli con maglie di 9-25 km. Descrivono bene il vento generale, meno bene brezze, valli e città. Per un punto preciso usa le misure di una stazione: <Link to="/strumenti/stazione">quanto sbaglia il modello?</Link></p></>)
}
