import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { byDistance, fetchSamples, fetchStations, type Station } from '../../data/arpa'
import { cached } from '../../data/cache'
import { MODELS, fetchModelHours, type Model } from '../../data/openmeteo'
import { STEADY, asSeries, compare, hourly, toUtc, type Clock, type Sample } from '../../engine/compare.ts'
import { fmt, pct, rose, type WindSeries } from '../../engine/wind.ts'
import { useWind } from '../WindData'
import { Bars, RoseChart, topOf } from '../charts'
import { download, fileName, toCsv } from '../export'
import { Facts, Pick } from '../ui'

const DAY = 864e5, date = (ms: number) => new Date(ms).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }), monthName = (k: string) => new Date(`${k}-15`).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })
const signed = (x: number, d = 1) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${fmt(Math.abs(x), d)}`
interface Target { key: string; name: string; lat: number; lon: number; hours: Sample[]; source: string }

function Result({ t, model }: { t: Target; model: Model }) {
  const { setCsv } = useWind(), [grid, setGrid] = useState<{ key: string; hours: Sample[] } | null>(null), [error, setError] = useState(''), [turn, setTurn] = useState(0), [used, setUsed] = useState(false)
  const from = t.hours[0].at, to = Math.min(t.hours.at(-1)!.at, Date.now() - 6 * DAY), key = `modello:${t.lat},${t.lon},${model},${new Date(from).toISOString().slice(0, 10)},${new Date(to).toISOString().slice(0, 10)}`
  useEffect(() => {
    const stop = new AbortController()
    setError(''); setUsed(false)
    if (to - from < DAY) { setError('Servono almeno due giorni di misure, finiti da almeno sei giorni: il modello arriva con qualche giorno di ritardo.'); return }
    cached(key, 30 * DAY, () => fetchModelHours(t, from, to, model, stop.signal)).then((hours) => setGrid({ key, hours })).catch((e: Error) => { if (e.name !== 'AbortError') setError(e.message) })
    return () => stop.abort()
  }, [key, turn]) // eslint-disable-line react-hooks/exhaustive-deps
  const c = useMemo(() => (grid?.key === key ? compare(grid.hours, t.hours, t.lon) : undefined), [grid, key, t])
  const roses = useMemo(() => { if (!c) return null; const r = [1, 0].map((i) => rose(asSeries(c.pairs.map((p) => p[i as 0 | 1]), '', t.lat, t.lon, ''))); return { r, top: Math.max(...r.map(topOf)) } }, [c, t])
  if (error) return <div className="alert alert-warning" role="alert">{error} <button type="button" className="btn btn-sm ms-2" onClick={() => setTurn(turn + 1)}>Riprova</button></div>
  if (c === undefined) return <p role="status">Scarico il modello per le stesse ore...</p>
  if (!c || !roses) return <p>Le ore in comune fra misure e modello sono troppo poche per un confronto.</p>
  const rel = c.model / c.station - 1, csv = () => download(fileName('confronto', `${t.name}.csv`), toCsv([['Stazione', t.name], ['Fonte misure', t.source], ['Fonte modello', `Open-Meteo, ${MODELS[model]}`], [], ['Ora UTC', 'Stazione m/s', 'Stazione gradi', 'Modello m/s', 'Modello gradi'], ...c.pairs.map(([m, s]) => [new Date(s.at).toISOString().slice(0, 16).replace('T', ' '), s.v, Number.isNaN(s.dir) ? '' : Math.round(s.dir), m.v, Number.isNaN(m.dir) ? '' : m.dir])]))
  return (<>
    <p className="verdict">{Math.abs(rel) < 0.1 ? <>In media il modello dà <strong>quasi la stessa velocità</strong> della stazione.</> : <>In media il modello dà <strong>il {fmt(Math.abs(rel) * 100, 0)}% di vento in {rel > 0 ? 'più' : 'meno'}</strong> della stazione.</>} {c.turns >= 50 ? <>Quando soffia almeno {STEADY} m/s, la direzione coincide entro 30° in <strong>{Math.round(c.within30 * 100)} ore su 100</strong>.</> : 'Le ore con vento sufficiente sono troppo poche per giudicare la direzione.'}</p>
    <p className="text-secondary">{c.n.toLocaleString('it-IT')} ore in comune, dal {date(c.pairs[0][1].at)} al {date(c.pairs.at(-1)![1].at)}.{c.pairs.at(-1)![1].at - c.pairs[0][1].at < 350 * DAY && ' Meno di un anno: il risultato vale per questi mesi, non per tutte le stagioni.'}</p>
    <Facts items={[['Media della stazione', `${fmt(c.station)} m/s`], ['Media del modello', `${fmt(c.model)} m/s`], ['Errore medio', `${signed(c.bias)} m/s`, 'positivo = modello più forte'], ['Errore tipico', `${fmt(c.mae)} m/s`, 'media degli scarti, senza segno'], ['Correlazione', fmt(c.r, 2), '1 = sale e scende insieme alla stazione'], ['Energia nel vento', `${fmt(c.cube)} volte`, 'modello diviso stazione, dal cubo della velocità'],
      ...(c.turns >= 50 ? [['Rotazione media', Math.abs(c.turn) < 1 ? 'nessuna' : `${fmt(Math.abs(c.turn), 0)}° ${c.turn > 0 ? 'oraria' : 'antioraria'}`, 'del modello rispetto alla stazione'], ['Scarto di direzione', `${fmt(c.turnAbs, 0)}°`, `${c.turns.toLocaleString('it-IT')} ore da ${STEADY} m/s in su`]] as [string, string, string][] : [])]} />
    <h3>Le due rose, stesse ore e stessa scala</h3>
    <div className="pair">{['Stazione', 'Modello'].map((n, i) => <figure key={n}><RoseChart rose={roses.r[i]} top={roses.top} compact title={n} /><figcaption>{n}</figcaption></figure>)}</div>
    <p className="text-secondary">Il bordo vale {pct(roses.top, 0)} delle ore. Al centro le calme, sotto 0,5 m/s.</p>
    <h3>Velocità media nel giorno</h3><Bars values={c.byHour.station} curve={c.byHour.model} labels={c.byHour.station.map((_, i) => String(i))} every={3} format={(x) => fmt(x)} axis="ora solare locale, m/s" label="Velocità media per ora: stazione e modello" /><p className="text-secondary">Colonne: stazione. Linea: modello.</p>
    <h3>Mese per mese</h3><div className="table-responsive"><table className="table numbers"><thead><tr><th>Mese</th><th>Ore</th><th>Stazione</th><th>Modello</th><th>Errore medio</th><th>Errore tipico</th></tr></thead><tbody>{c.months.map((m) => <tr key={m.key}><th>{monthName(m.key)}</th><td>{m.n}</td><td>{fmt(m.station)} m/s</td><td>{fmt(m.model)} m/s</td><td>{signed(m.model - m.station)}</td><td>{fmt(m.mae)}</td></tr>)}</tbody></table></div>
    <div className="d-flex flex-wrap gap-2 align-items-center"><button type="button" className="btn btn-primary" onClick={() => { setCsv(asSeries(t.hours, t.name, t.lat, t.lon, t.source)); setUsed(true) }}>Usa le misure in Dati e Strumenti</button><button type="button" className="btn" onClick={csv}>Esporta CSV</button></div>
    {used && <p className="mt-2 mb-0" role="status">Fatto: ora <Link to="/dati">Dati</Link> e <Link to="/strumenti">Strumenti</Link> usano {t.name}. Per tornare al modello tocca «Torna ai dati online».</p>}
  </>)
}

function Arpa({ model }: { model: Model }) {
  const { place } = useWind(), [list, setList] = useState<Station[] | null>(null), [chosen, setChosen] = useState<string | null>(null), [data, setData] = useState<{ id: string; hours: Sample[] } | null>(null), [error, setError] = useState(''), [turn, setTurn] = useState(0)
  useEffect(() => { setError(''); cached('arpa:stazioni', 30 * DAY, () => fetchStations()).then(setList).catch((e: Error) => setError(e.message)) }, [turn])
  const sorted = useMemo(() => (list ? byDistance(list, place.lat, place.lon) : []), [list, place]), s = list?.find((x) => x.id === chosen) ?? sorted[0]?.s, id = s?.id
  useEffect(() => {
    if (!s) return
    const stop = new AbortController()
    setError('')
    cached(`arpa:${s.id}`, DAY / 4, async () => hourly(await fetchSamples(s, stop.signal))).then((hours) => { if (!stop.signal.aborted) setData({ id: s.id, hours }) }).catch((e: Error) => { if (e.name !== 'AbortError') setError(e.message) })
    return () => stop.abort()
  }, [id, turn]) // eslint-disable-line react-hooks/exhaustive-deps
  const t = useMemo<Target | null>(() => (s && data?.id === s.id && data.hours.length ? { key: s.id, name: s.name, lat: s.lat, lon: s.lon, hours: data.hours, source: 'ARPA Lombardia (CC0)' } : null), [s, data])
  const option = ({ s: x, km }: { s: Station; km: number }) => <option key={x.id} value={x.id}>{x.name}{x.province && ` (${x.province})`}, {fmt(km, 0)} km</option>
  return (<>
    {list && s && <div className="fields"><label className="field"><span className="form-label">Stazione</span><select className="form-select" value={s.id} onChange={(e) => setChosen(e.target.value)}><optgroup label={`Più vicine a ${place.name}`}>{sorted.slice(0, 8).map(option)}</optgroup><optgroup label="Tutte le altre">{[...sorted.slice(8)].sort((a, b) => a.s.name.localeCompare(b.s.name, 'it')).map(option)}</optgroup></select>
      <span className="form-hint">{list.length} stazioni di ARPA Lombardia{sorted[0].km > 60 ? `. ${place.name} è lontana: per altre regioni carica un CSV in Dati` : s.height !== null ? `. Quota del terreno: ${s.height} m` : ''}</span></label></div>}
    {error ? <div className="alert alert-warning" role="alert">{error} <button type="button" className="btn btn-sm ms-2" onClick={() => setTurn(turn + 1)}>Riprova</button></div> : t ? <Result key={t.key} t={t} model={model} /> : <p role="status">{list ? `Scarico le misure di ${s?.name}...` : 'Cerco le stazioni...'}</p>}
  </>)
}
function File({ csv, model }: { csv: WindSeries; model: Model }) {
  const [clock, setClock] = useState<Clock>('solare')
  const t = useMemo<Target>(() => ({ key: csv.name + clock, name: csv.name, lat: csv.lat, lon: csv.lon, source: 'file CSV', hours: hourly(Array.from(csv.at!, (at, i) => ({ at: toUtc(at, clock), v: csv.v10[i], dir: csv.dir[i] }))) }), [csv, clock])
  return (<><div className="fields"><Pick label="Orario del file" value={clock} onChange={setClock} options={[['solare', 'Ora solare italiana'], ['ufficiale', 'Ora ufficiale, con ora legale'], ['utc', 'UTC']]} /></div>
    <p className="text-secondary">Il modello si legge nel punto scelto quando hai caricato il file: {fmt(csv.lat, 2)}, {fmt(csv.lon, 2)}.</p>{t.hours.length ? <Result key={t.key} t={t} model={model} /> : <p>Nessuna ora completa nel file.</p>}</>)
}
/** Quanto si puo' fidare del modello in un punto: lo dicono le misure di una stazione. */
export default function StationCheck() {
  const { csv } = useWind(), file = csv?.at ? csv : null, [source, setSource] = useState<'arpa' | 'file'>(file ? 'file' : 'arpa'), [model, setModel] = useState<Model>('migliore'), own = source === 'file' && file
  return (<><div className="fields">{file && <Pick label="Misure" value={source} onChange={setSource} options={[['arpa', 'ARPA Lombardia'], ['file', file.name]]} />}<Pick label="Modello" value={model} onChange={setModel} options={Object.entries(MODELS) as [Model, string][]} /></div>
    {own ? <File csv={own} model={model} /> : <Arpa model={model} />}</>)
}
