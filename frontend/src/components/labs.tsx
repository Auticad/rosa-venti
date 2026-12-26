import { useEffect, useMemo, useRef, useState, type ComponentType } from 'react'
import type { LabKey } from '../data/chapters'
import { PLACES, type Place } from '../data/places'
import { ABBR, sectorOf, wholeDegrees } from '../engine/rose.ts'
import { coriolis, foehn, geostrophic, logProfile } from '../engine/tools.ts'
import { CALM, circular, fmt, gamma, mean, pct, rose, select, weibull, weibullPdf, type WindSeries } from '../engine/wind.ts'
import SeriesBar from './SeriesBar'
import { loadSeries } from './WindData'
import { Bars, Curve, RoseChart, topOf } from './charts'
import { Facts, Num, Pick, Slider } from './ui'
import { ROUGHNESS } from './tools/Energy'

function Petals() {
  const [area, setArea] = useState(false), counts = Array.from({ length: 16 }, (_, i) => [0, i === 0 ? 40 : i === 4 ? 20 : i === 8 ? 10 : 0, 0, 0, 0, 0])
  return (<><p>Il nord ha frequenza 40%, l'est 20%, il sud 10%. Confronta l'impressione visiva nelle due scale.</p><div className="btn-group mb-2" role="group" aria-label="Scala">{([[false, 'Raggio proporzionale'], [true, 'Area proporzionale']] as const).map(([v, t]) => <button key={t} type="button" className={`btn${area === v ? ' active' : ''}`} aria-pressed={area === v} onClick={() => setArea(v)}>{t}</button>)}</div>
    <div className="small-chart"><RoseChart compact equalArea={area} rose={{ sectors: 16, counts, calm: 30, missing: 0, total: 100 }} title="Esempio" /></div></>)
}
function CircularLab() {
  return <SeriesBar>{(s) => { const c = circular(s), day = circular(select(s, { months: [], hours: [9, 18] })), night = circular(select(s, { months: [], hours: [21, 6] })), name = (x: typeof c) => `${wholeDegrees(x.mean)}° ${ABBR[sectorOf(x.mean)]}`
    let sum = 0, n = 0; for (let i = 0; i < s.n; i++) if (s.v10[i] >= CALM && !Number.isNaN(s.dir[i])) { sum += s.dir[i]; n++ }
    return <Facts items={[['Media aritmetica', `${fmt(sum / n, 0)}°`, 'sbagliata: dipende da dove si mette lo zero'], ['Direzione media', name(c), `R = ${fmt(c.R, 2)}`], ['Deviazione standard circolare', `${fmt(c.sd, 0)}°`], ['Concentrazione κ', fmt(c.kappa, 2), 'von Mises'], ['Solo di giorno', name(day), `R = ${fmt(day.R, 2)}`], ['Solo di notte', name(night), `R = ${fmt(night.R, 2)}`], ['Vento vettoriale medio', `${fmt(c.vector)} m/s`, `da ${wholeDegrees(c.vectorDir)}°`], ['Test di Rayleigh', c.p < 0.001 ? 'p < 0,001' : `p = ${fmt(c.p, 3)}`, 'su ore non indipendenti: da leggere con cautela']]} /> }}</SeriesBar>
}
function WeibullLab() {
  return <SeriesBar>{(s) => {
    const w = weibull(s.v10), top = Math.ceil(Math.min(25, s.v10.reduce((a, b) => Math.max(a, b), 0))), bins = Array.from({ length: Math.max(4, top) }, () => 0)
    if (!w) return <p>Troppo poche ore con vento per una stima.</p>
    for (const v of s.v10) bins[Math.min(bins.length - 1, Math.floor(v))]++
    const cube = mean(Array.from(s.v10, (v) => v ** 3)), fit = w.c ** 3 * gamma(1 + 3 / w.k), avg = mean(s.v10)
    return (<><Bars values={bins.map((b) => b / s.n)} labels={bins.map((_, i) => String(i))} every={2} curve={Array.from({ length: 120 }, (_, i) => weibullPdf(((i + 0.5) * bins.length) / 120, w.k, w.c))} axis="velocità, m/s (classi di 1 m/s); linea = Weibull" label="Istogramma delle velocità e curva di Weibull" />
      <Facts items={[['Forma k', fmt(w.k, 2)], ['Scala c', `${fmt(w.c, 2)} m/s`], ['Potenza reale', `${fmt(0.6125 * cube, 0)} W/m²`, 'dalle ore dell\'archivio'], ['Potenza dalla Weibull', `${fmt(0.6125 * fit, 0)} W/m²`, `scarto ${fmt(100 * (fit / cube - 1), 0)}%`], ['Potenza dalla sola media', `${fmt(0.6125 * avg ** 3, 0)} W/m²`, `il ${fmt((100 * avg ** 3) / cube, 0)}% di quella reale`]]} /></>)
  }}</SeriesBar>
}
function ProfileLab() {
  const [v, setV] = useState(5), [z, setZ] = useState(80), [z0, setZ0] = useState<string>('0.03'), r = +z0, low = Math.max(r * 1.01, 0.05), pts = Array.from({ length: 80 }, (_, i): [number, number] => { const h = low * (120 / low) ** (i / 79); return [Math.max(0, logProfile(v, 10, h, r)), h] })
  return (<><div className="fields"><Slider label="Vento a 10 m" value={v} onChange={setV} min={1} max={15} step={0.5} show={`${fmt(v)} m/s`} /><Slider label="Quota" value={z} onChange={setZ} min={2} max={120} step={1} show={`${z} m`} /><Pick label="Superficie" value={z0} options={ROUGHNESS} onChange={setZ0} /></div>
    <Curve points={pts} x="velocità, m/s" y="quota, m" label="Profilo logaritmico del vento" marks={[{ x: logProfile(v, 10, z, r), y: z, text: `${fmt(logProfile(v, 10, z, r))} m/s a ${z} m` }]} />
    <p>Rispetto a 10 m la potenza disponibile a {z} m è {fmt((logProfile(v, 10, z, r) / v) ** 3)} volte.</p></>)
}
function GeoLab() {
  const [g, setG] = useState(1.5), [lat, setLat] = useState(45), V = geostrophic(g, lat)
  return (<><div className="fields"><Slider label="Gradiente di pressione" value={g} onChange={setG} min={0.2} max={5} step={0.1} show={`${fmt(g)} hPa ogni 100 km`} /><Slider label="Latitudine" value={lat} onChange={setLat} min={15} max={75} step={1} show={`${lat}° nord`} /></div>
    <Facts items={[['Vento geostrofico', `${fmt(V)} m/s`, `${fmt(V * 3.6, 0)} km/h, densità 1,225 kg/m³`], ['Parametro di Coriolis', `${fmt(coriolis(lat) * 1e4, 2)} · 10⁻⁴ s⁻¹`], ['Numero di Rossby', fmt(V / (coriolis(lat) * 1e6), 2), 'su 1.000 km: il bilancio regge se è molto minore di 1']]} />
    <Curve points={Array.from({ length: 61 }, (_, i): [number, number] => [15 + i, geostrophic(g, 15 + i)])} x="latitudine, gradi" y="m/s" label="Vento geostrofico per latitudine" marks={[{ x: lat, y: V, text: `${fmt(V)} m/s` }]} /></>)
}
function FoehnLab() {
  const [t, setT] = useState(15), [rh, setRh] = useState(75), [crest, setCrest] = useState(2800), f = foehn(t, rh, crest)
  return (<><div className="fields"><Num label="Temperatura di partenza" value={t} onChange={setT} unit="°C" min={-10} max={35} /><Slider label="Umidità relativa" value={rh} onChange={setRh} min={10} max={100} step={1} show={`${rh}%`} /><Slider label="Altezza della cresta" value={crest} onChange={setCrest} min={500} max={4500} step={100} show={`${crest.toLocaleString('it-IT')} m`} /></div>
    <Facts items={[['Arrivo a valle', `${fmt(f.end)} °C`, f.gain > 0.1 ? `${fmt(f.gain)} °C più calda della partenza` : 'come alla partenza: non è caduta pioggia'], ['Umidità all\'arrivo', `${fmt(f.rh, 0)}%`], ['Base delle nubi', f.base === null ? 'nessuna nube' : `${fmt(f.base, 0)} m`], ['In cresta', `${fmt(f.top)} °C`]]} />
    <Curve points={f.path} x="quota, m (andata lungo la salita, ritorno lungo la discesa)" y="°C" label="Temperatura dell'aria lungo la salita e la discesa" marks={[{ x: 0, y: f.end, text: 'arrivo' }]} />
    <p className="text-secondary">Caso limite: tutta l'acqua condensata cade come pioggia. Nella realtà il guadagno è di solito minore.</p></>)
}
function BreezeLab() {
  return <SeriesBar>{(all) => { const s = select(all, { months: [6, 7, 8], hours: [0, 24] }), day = rose(select(s, { months: [], hours: [11, 18] })), night = rose(select(s, { months: [], hours: [23, 6] })), top = Math.max(topOf(day), topOf(night)), a = circular(select(s, { months: [], hours: [11, 18] })), b = circular(select(s, { months: [], hours: [23, 6] })), gap = Math.abs(((a.mean - b.mean + 540) % 360) - 180)
    return (<><p>Estate, stessa scala. Se la direzione si inverte fra giorno e notte, il luogo ha un regime di brezza che il modello riesce a vedere.</p><div className="pair"><figure><RoseChart compact rose={day} top={top} title="Giorno" /><figcaption>Giorno, 11-18</figcaption></figure><figure><RoseChart compact rose={night} top={top} title="Notte" /><figcaption>Notte, 23-6</figcaption></figure></div>
      <p>Direzione media di giorno {wholeDegrees(a.mean)}° (R {fmt(a.R, 2)}), di notte {wholeDegrees(b.mean)}° (R {fmt(b.R, 2)}). Differenza: <strong>{fmt(gap, 0)}°</strong>.</p></>) }}</SeriesBar>
}
function CompareLab() {
  const [list, setList] = useState<Place[]>(PLACES), [data, setData] = useState<Record<string, WindSeries | string>>({}), [part, setPart] = useState<'tutte' | 'giorno' | 'notte'>('tutte'), started = useRef(false)
  const run = async () => { for (const p of list) { setData((d) => ({ ...d, [p.name]: 'attendi' })); try { const s = await loadSeries(p, { years: 5, model: 'migliore' }); setData((d) => ({ ...d, [p.name]: s })) } catch (e) { setData((d) => ({ ...d, [p.name]: (e as Error).message })) } } }
  useEffect(() => { if (!started.current) { started.current = true; void run() } }, [])   // eslint-disable-line react-hooks/exhaustive-deps
  const f = { months: [], hours: (part === 'giorno' ? [9, 18] : part === 'notte' ? [21, 6] : [0, 24]) as [number, number] }
  const ready = useMemo(() => list.flatMap((p) => { const s = data[p.name]; if (!s || typeof s === 'string') return []; const x = select(s, f); return [{ p, x, r: rose(x), c: circular(x) }] }), [data, list, part])   // eslint-disable-line react-hooks/exhaustive-deps
  const top = Math.max(0.02, ...ready.map((x) => topOf(x.r))), pending = list.filter((p) => !data[p.name] || data[p.name] === 'attendi'), bad = list.filter((p) => typeof data[p.name] === 'string' && data[p.name] !== 'attendi')
  return (<><div className="toolbar"><Pick label="Ore" value={part} options={[['tutte', 'Tutte'], ['giorno', 'Giorno, 9-18'], ['notte', 'Notte, 21-6']]} onChange={setPart} /></div>
    {pending.length > 0 && <p role="status">Scarico cinque anni per {pending.map((p) => p.name).join(', ')}...</p>}
    {bad.length > 0 && <div className="alert alert-warning" role="alert">{bad.map((p) => `${p.name}: ${data[p.name]}`).join(' ')} <button type="button" className="btn btn-sm ms-2" onClick={() => { setList([...list]); void run() }}>Riprova</button></div>}
    <div className="cities">{ready.map(({ p, r }) => <figure key={p.name}><RoseChart compact rose={r} top={top} title={p.name} /><figcaption>{p.name}</figcaption></figure>)}</div>
    {ready.length > 0 && <><p className="text-secondary">Bordo delle rose: {pct(top, 0)} delle ore. Al centro le calme.</p><div className="table-responsive"><table className="table numbers"><thead><tr><th>Città</th><th>Media</th><th>Calme</th><th>Direzione media</th><th>R</th><th>Persistenza</th></tr></thead><tbody>{ready.map(({ p, x, r, c }) => <tr key={p.name}><th>{p.name}</th><td>{fmt(mean(x.v10))} m/s</td><td>{pct(r.calm / r.total, 0)}</td><td>{c.R < 0.1 ? 'non definita' : `${wholeDegrees(c.mean)}° ${ABBR[sectorOf(c.mean)]}`}</td><td>{fmt(c.R, 2)}</td><td>{pct(c.steadiness, 0)}</td></tr>)}</tbody></table></div><p className="text-secondary">Dati <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a> (CC BY 4.0), ultimi cinque anni.</p></>}</>)
}
export const LABS: Record<LabKey, [string, ComponentType]> = {
  petali: ['Raggio o area', Petals], circolare: ['Prova con i dati del tuo luogo', CircularLab], weibull: ['La Weibull del tuo luogo', WeibullLab], profilo: ['Il vento con la quota', ProfileLab], geostrofico: ['Dal gradiente al vento', GeoLab], fohn: ['Aria che scavalca un monte', FoehnLab], brezza: ['Cerca la brezza', BreezeLab], confronto: ['Le sei città', CompareLab],
}
