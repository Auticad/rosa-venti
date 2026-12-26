import { useState, type ChangeEvent } from 'react'
import { guessColumns, parseCsv, seriesFromCsv, type Columns, type Table } from '../engine/csv.ts'
import { UNITS, type Unit } from '../engine/wind.ts'
import { useWind } from './WindData'

/** Carica i dati di una stazione. Il file resta sul dispositivo. */
export default function CsvLoader() {
  const { place, setCsv } = useWind(), [file, setFile] = useState<{ name: string; table: Table } | null>(null), [cols, setCols] = useState<Columns>({ time: 0, time2: null, dir: 1, speed: 2 }), [unit, setUnit] = useState<Unit>('m/s'), [message, setMessage] = useState('')
  const read = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; e.target.value = ''
    if (!f) return
    if (f.size > 40e6) { setMessage('Il file supera i 40 MB. Dividilo per anni.'); return }
    const table = parseCsv(await f.text())
    if (table.rows.length < 2 || table.header.length < 2) { setFile(null); setMessage('Non riconosco una tabella in questo file.'); return }
    const g = guessColumns(table.header); setMessage(''); setFile({ name: f.name, table }); setCols({ time: Math.max(0, g.time), time2: g.time2, dir: g.dir, speed: g.speed })
    const head = table.header[g.speed] ?? ''; setUnit(/km/i.test(head) ? 'km/h' : /kt|kn|nod/i.test(head) ? 'nodi' : 'm/s')
  }
  const apply = () => {
    if (!file) return
    const { series, skipped } = seriesFromCsv(file.table, cols, unit, file.name, place.lat, place.lon)
    if (series.n < 10) { setMessage('Troppe righe non leggibili: controlla le colonne scelte.'); return }
    setCsv(series); setFile(null); setMessage(`${series.n.toLocaleString('it-IT')} righe caricate${skipped ? `, ${skipped.toLocaleString('it-IT')} scartate perché incomplete o fuori scala` : ''}.`)
  }
  const column = (label: string, k: keyof Columns, optional = false) => <label className="field"><span className="form-label">{label}</span><select className="form-select" value={cols[k] ?? -1} onChange={(e) => setCols({ ...cols, [k]: +e.target.value < 0 && optional ? null : +e.target.value })}>{(optional || cols[k] === -1) && <option value={-1}>{optional ? 'Nella stessa colonna' : 'Scegli'}</option>}{file!.table.header.map((h, i) => <option key={i} value={i}>{h}</option>)}</select></label>
  return (
    <details className="card mb-3"><summary className="card-body">Usa i dati di una stazione (CSV)</summary><div className="card-body pt-0">
      <p>Serve una riga per osservazione, con data e ora, direzione di provenienza in gradi e velocità. Il file resta su questo dispositivo.</p>
      <label className="btn">Scegli il file<input type="file" accept=".csv,.txt,.tsv,text/csv" className="visually-hidden" onChange={(e) => void read(e)} /></label>
      {file && <><p className="mt-3 mb-2"><strong>{file.name}</strong>, {file.table.rows.length.toLocaleString('it-IT')} righe</p>
        <div className="fields">{column('Data e ora', 'time')}{column('Ora, se separata', 'time2', true)}{column('Direzione', 'dir')}{column('Velocità', 'speed')}<label className="field"><span className="form-label">Unità della velocità</span><select className="form-select" value={unit} onChange={(e) => setUnit(e.target.value as Unit)}>{Object.keys(UNITS).map((u) => <option key={u}>{u}</option>)}</select></label></div>
        <button type="button" className="btn btn-primary mt-3" disabled={cols.dir < 0 || cols.speed < 0} onClick={apply}>Carica questi dati</button></>}
      {message && <p className="mt-3 mb-0" role="status">{message}</p>}
    </div></details>
  )
}
