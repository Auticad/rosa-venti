import { useMemo, useState } from 'react'
import { ABBR, sectorOf } from '../../engine/rose.ts'
import { orientations, ventilation, type Room, type Terrain } from '../../engine/tools.ts'
import { fmt, pct, quantile, select, type Filter, type WindSeries } from '../../engine/wind.ts'
import FilterBar from '../FilterBar'
import { Bars } from '../charts'
import { Direction, Facts, Num, Pick } from '../ui'

export default function Building({ s: all }: { s: WindSeries }) {
  const [filter, setFilter] = useState<Filter>({ months: [6, 7, 8], hours: [21, 6] }), [room, setRoom] = useState<Room>({ facade: 180, area: 1, volume: 60, height: 5, terrain: 'periferia' }), [target, setTarget] = useState(10)
  const s = useMemo(() => select(all, filter), [all, filter]), v = useMemo(() => ventilation(s, room, target), [s, room, target]), scan = useMemo(() => orientations(s, room, target), [s, room, target])
  const best = scan.reduce((a, b) => (b.ok > a.ok ? b : a)), set = (p: Partial<Room>) => setRoom({ ...room, ...p }), name = (d: number) => `${ABBR[sectorOf(d)]}-${ABBR[sectorOf(d + 180)]}`
  return (<>
    <div className="toolbar"><FilterBar value={filter} onChange={setFilter} /></div>
    <div className="fields">
      <Direction label="Facciata con le finestre rivolta a" value={room.facade} onChange={(facade) => set({ facade })} hint="L'altra apertura è sulla facciata opposta" />
      <Num label="Area aperta per facciata" value={room.area} onChange={(area) => set({ area })} unit="m²" min={0.05} max={50} step={0.05} />
      <Num label="Volume del locale" value={room.volume} onChange={(volume) => set({ volume })} unit="m³" min={5} max={5000} />
      <Num label="Altezza delle finestre" value={room.height} onChange={(height) => set({ height })} unit="m" min={1} max={100} />
      <Pick<Terrain> label="Attorno" value={room.terrain} options={[['aperto', 'Campagna aperta'], ['periferia', 'Periferia, paese'], ['citta', 'Città densa']]} onChange={(terrain) => set({ terrain })} />
      <Num label="Obiettivo" value={target} onChange={setTarget} unit="ricambi/ora" min={0.5} max={200} step={0.5} />
    </div>
    <Facts items={[['Ore che raggiungono l\'obiettivo', pct(v.ok, 0)], ['Ricambi tipici', `${fmt(quantile(v.rates, 0.5))} all'ora`, 'valore superato metà del tempo'], ['Orientamento migliore', name(best.facade), `${pct(best.ok, 0)} delle ore`]]} />
    <h3>Se l'edificio fosse girato</h3><Bars values={scan.map((o) => o.ok)} labels={scan.map((o) => `${o.facade}°`)} every={3} mark={Math.round((room.facade % 180) / 10) % 18} max={1} axis="direzione della facciata; quella opposta dà lo stesso risultato" label="Quota di ore per orientamento" />
  </>)
}
