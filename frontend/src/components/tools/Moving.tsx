import { useMemo, useState } from 'react'
import { declinationAt } from '../../engine/magnetic.ts'
import { angleDiff, norm360 } from '../../engine/math.ts'
import { ABBR, sectorOf, wholeDegrees } from '../../engine/rose.ts'
import { POINTS, apparentWind, pointOfSail, runwayWind, sailing, spotAngle, spotByMonth, spotOk, usability, type Spot } from '../../engine/tools.ts'
import { UNITS, fmt, pct, select, type Filter, type WindSeries } from '../../engine/wind.ts'
import FilterBar from '../FilterBar'
import { Bars } from '../charts'
import { Direction, Facts, Num, Pick } from '../ui'
import { useForecast } from '../useForecast'
import { when } from './Farm'

export function Sailing({ s: all }: { s: WindSeries }) {
  const [filter, setFilter] = useState<Filter>({ months: [6, 7, 8], hours: [9, 18] }), [course, setCourse] = useState(90), [from, setFrom] = useState(315), [tws, setTws] = useState(12), [boat, setBoat] = useState(5)
  const s = useMemo(() => select(all, filter), [all, filter]), go = useMemo(() => sailing(s, course), [s, course]), back = useMemo(() => sailing(s, course + 180), [s, course])
  const twa = Math.abs(angleDiff(course, from)), a = apparentWind(tws, twa, boat), names = POINTS.map((p) => p[1]), short = names.map((n) => n.replace('bolina larga', 'b. larga').replace('gran lasco', 'g. lasco').replace('controvento', 'contro'))
  return (<>
    <h3>Adesso</h3>
    <div className="fields"><Direction label="Rotta" value={course} onChange={setCourse} /><Direction label="Vento da" value={from} onChange={setFrom} /><Num label="Vento reale" value={tws} onChange={setTws} unit="nodi" max={60} /><Num label="Velocità della barca" value={boat} onChange={setBoat} unit="nodi" max={40} step={0.5} /></div>
    <Facts items={[['Andatura', pointOfSail(twa), `vento reale a ${Math.round(twa)}° dalla prua`], ['Vento apparente', `${fmt(a.speed)} nodi`, `a ${Math.round(a.angle)}° dalla prua`]]} />
    {twa < 40 && <p>La maggior parte delle barche non naviga così vicino al vento: servono bordi alternati.</p>}
    <h3>Di solito, su questa rotta</h3><div className="toolbar"><FilterBar value={filter} onChange={setFilter} /></div>
    <div className="pair"><div><p className="mb-1"><strong>Andata</strong>, verso {ABBR[sectorOf(course)]}</p><Bars values={names.map((n) => go.points[n])} labels={short} label="Andature all'andata" /></div><div><p className="mb-1"><strong>Ritorno</strong>, verso {ABBR[sectorOf(course + 180)]}</p><Bars values={names.map((n) => back.points[n])} labels={short} label="Andature al ritorno" /></div></div>
    <p className="text-secondary">Calme: {pct(go.calm)} delle ore.</p>
  </>)
}

const LIMITS = [['20', '20 nodi: da 1.500 m in su'], ['13', '13 nodi: da 1.200 a 1.500 m'], ['10', '10 nodi: sotto 1.200 m']] as const
const name = (n: number) => String(n === 0 ? 36 : n).padStart(2, '0'), opposite = (n: number) => ((n + 17) % 36) + 1
export function Runway({ s }: { s: WindSeries }) {
  const [num, setNum] = useState(9), [from, setFrom] = useState(120), [speed, setSpeed] = useState(15), [gust, setGust] = useState(22), [limit, setLimit] = useState<string>('13')
  const dec = declinationAt(s.lat, s.lon), heading = norm360(num * 10 + dec), w = runwayWind(heading, from, speed), g = runwayWind(heading, from, Math.max(gust, speed)), l = +limit / UNITS.nodi
  const scan = useMemo(() => Array.from({ length: 18 }, (_, i) => usability(s, (i + 1) * 10 + dec, l)), [s, dec, l]), best = scan.indexOf(Math.max(...scan)) + 1, use = usability(s, heading, l)
  return (<>
    <h3>Adesso</h3>
    <div className="fields"><Num label="Numero della pista" value={num} onChange={(v) => setNum(Math.round(v))} min={1} max={36} hint={`Pista ${name(num)}/${name(opposite(num))}: ${wholeDegrees(heading)}° geografici`} /><Direction label="Vento da" value={from} onChange={setFrom} hint="Riferito al nord geografico, come nei METAR" /><Num label="Vento medio" value={speed} onChange={setSpeed} unit="nodi" max={100} /><Num label="Raffica" value={gust} onChange={setGust} unit="nodi" max={150} /></div>
    <Facts items={[['Traverso', `${fmt(Math.abs(w.cross))} nodi`, `da ${w.cross >= 0 ? 'destra' : 'sinistra'}; ${fmt(Math.abs(g.cross))} con la raffica`], [w.head >= 0 ? 'Vento frontale' : 'Vento in coda', `${fmt(Math.abs(w.head))} nodi`, w.head < 0 ? `conviene la pista ${name(opposite(num))}` : undefined]]} />
    <h3>Utilizzabilità della pista</h3><div className="fields"><Pick label="Traverso massimo, per lunghezza di riferimento" value={limit} options={LIMITS} onChange={setLimit} /></div>
    <Facts items={[[`Pista ${name(num)}/${name(opposite(num))}`, pct(use), use >= 0.95 ? 'raggiunge il 95% raccomandato' : 'sotto il 95%: servirebbe una seconda pista'], ['Orientamento migliore', `${name(best)}/${name(opposite(best))}`, pct(scan[best - 1])]]} />
    <Bars values={scan} labels={scan.map((_, i) => name(i + 1))} mark={(num - 1) % 18} max={1} line={{ value: 0.95, label: '95%' }} axis="numero della pista" label="Utilizzabilità per orientamento" />
    <p className="text-secondary">Medie orarie senza raffiche: l'utilizzabilità reale è più bassa.</p>
  </>)
}

const SPOTS: Record<string, [string, Omit<Spot, 'facing'>]> = {
  surf: ['Surf da onda', { from: 120, to: 180, min: 0.5, max: 5.5 }], windsurf: ['Windsurf e kite', { from: 25, to: 100, min: 6, max: 12.5 }], parapendio: ['Parapendio, decollo', { from: 0, to: 30, min: 1.5, max: 6 }],
}
const MONTHS = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic']
export function SpotTool({ s: all }: { s: WindSeries }) {
  const [sport, setSport] = useState('surf'), [spot, setSpot] = useState<Spot>({ facing: 270, ...SPOTS.surf[1] }), [day, setDay] = useState(true), f = useForecast(), set = (p: Partial<Spot>) => setSpot({ ...spot, ...p }), hill = sport === 'parapendio'
  const s = useMemo(() => (day ? select(all, { months: [], hours: [8, 19] }) : all), [all, day]), months = useMemo(() => spotByMonth(s, spot), [s, spot]), best = months.indexOf(Math.max(...months))
  const good = f.hours?.filter((h) => spotOk(h.dir, h.v, spot) && (!day || (+h.time.slice(11, 13) >= 8 && +h.time.slice(11, 13) < 19)))
  return (<>
    <div className="fields" key={sport}><Pick label="Attività" value={sport} options={Object.entries(SPOTS).map(([k, v]) => [k, v[0]] as const)} onChange={(k) => { setSport(k); setSpot({ facing: spot.facing, ...SPOTS[k][1] }) }} />
      <Direction label={hill ? 'La valle è verso' : 'Il mare aperto è verso'} value={spot.facing} onChange={(facing) => set({ facing })} />
      <Num label="Vento minimo" value={Math.round(spot.min * 3.6)} onChange={(v) => set({ min: v / 3.6 })} unit="km/h" max={150} /><Num label="Vento massimo" value={Math.round(spot.max * 3.6)} onChange={(v) => set({ max: v / 3.6 })} unit="km/h" max={150} />
      <Num label="Angolo da" value={spot.from} onChange={(x) => set({ from: x })} unit="°" max={180} hint={`0° = vento ${hill ? 'dalla valle' : 'dal mare'}`} /><Num label="Angolo a" value={spot.to} onChange={(x) => set({ to: x })} unit="°" max={180} hint={`180° = vento ${hill ? 'dal monte' : 'da terra'}`} />
      <label className="form-check field"><input type="checkbox" className="form-check-input" checked={day} onChange={(e) => setDay(e.target.checked)} /><span className="form-check-label">Solo dalle 8 alle 19</span></label></div>
    <h3>Mese per mese</h3><Bars values={months} labels={MONTHS} mark={best} label="Quota di ore adatte per mese" /><p>Mese migliore: <strong>{MONTHS[best]}</strong>, {pct(months[best], 0)} delle ore considerate. Vicino a coste e monti la brezza reale può essere diversa da quella del modello.</p>
    <h3>Prossimi tre giorni</h3>{f.error && <p>{f.error}</p>}{!f.hours && !f.error && <p>Scarico la previsione...</p>}
    {good && (good.length ? <ul className="hours">{good.map((h) => <li key={h.time}><strong>{when(h.time)}, {h.time.slice(11, 16)}</strong>: {fmt(h.v * 3.6, 0)} km/h da {ABBR[sectorOf(h.dir)]}, a {Math.round(spotAngle(h.dir, spot.facing))}°{h.gust !== null && `, raffiche ${fmt(h.gust * 3.6, 0)}`}</li>)}</ul> : <p>Nessuna ora adatta con questi criteri.</p>)}
  </>)
}
