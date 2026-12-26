import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ABBR, degreesOf, sectorOf, wholeDegrees } from '../../engine/rose.ts'
import { bearingTo, destination, downwind } from '../../engine/tools.ts'
import { ALL, fmt, pct, rose, select, share, type Filter, type WindSeries } from '../../engine/wind.ts'
import FilterBar from '../FilterBar'
import { Bars } from '../charts'
import { Facts, Slider } from '../ui'

type Point = [number, number]
export default function Downwind({ s: all }: { s: WindSeries }) {
  const [filter, setFilter] = useState<Filter>(ALL), [plant, setPlant] = useState<Point>([all.lat, all.lon]), [home, setHome] = useState<Point>(() => destination(all.lat, all.lon, 135, 1.5)), [half, setHalf] = useState(15), [moving, setMoving] = useState<'casa' | 'impianto'>('casa')
  const box = useRef<HTMLDivElement>(null), map = useRef<L.Map | null>(null), layer = useRef<L.LayerGroup | null>(null), click = useRef<(p: Point) => void>(() => {})
  const s = useMemo(() => select(all, filter), [all, filter]), r = useMemo(() => rose(s), [s]), way = bearingTo(...plant, ...home), d = useMemo(() => downwind(s, way.bearing, half), [s, way.bearing, half]), even = ((2 * half) / 360) * (1 - d.calm)
  click.current = (p) => (moving === 'casa' ? setHome(p) : setPlant(p))

  // la mappa si crea una volta; il luogo cambia nell'effetto successivo
  useEffect(() => {
    const m = L.map(box.current!, { scrollWheelZoom: false })
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(m)
    m.on('click', (e: L.LeafletMouseEvent) => click.current([e.latlng.lat, e.latlng.lng]))
    map.current = m
    const ro = new ResizeObserver(() => m.invalidateSize()); ro.observe(box.current!)
    return () => { ro.disconnect(); m.remove(); map.current = null; layer.current = null }
  }, [])
  useEffect(() => { setPlant([all.lat, all.lon]); setHome(destination(all.lat, all.lon, 135, 1.5)); map.current?.setView([all.lat, all.lon], 13) }, [all.lat, all.lon])
  useEffect(() => {
    if (!map.current) return
    layer.current?.remove()
    const g = L.layerGroup().addTo(map.current), top = Math.max(...r.counts.map((_, i) => share(r, i))) || 1, reach = Math.max(1, way.km * 1.15)
    layer.current = g
    r.counts.forEach((_, i) => {
      const f = share(r, i) / top, to = degreesOf(i) + 180, pts: Point[] = [plant]
      if (f < 0.01) return
      for (let a = -11; a <= 11; a += 2) pts.push(destination(...plant, to + a, reach * f))
      L.polygon(pts, { color: '#b3400f', weight: 1, fillColor: '#e2703a', fillOpacity: 0.15 + 0.4 * f }).bindTooltip(`Verso ${ABBR[sectorOf(to)]}: ${pct(share(r, i))} delle ore`).addTo(g)
    })
    L.polyline([plant, home], { color: '#174a7c', weight: 2, dashArray: '6 6' }).addTo(g)
    const dot = (p: Point, fillColor: string, name: string) => L.circleMarker(p, { radius: 9, color: '#fff', weight: 2, fillColor, fillOpacity: 1 }).bindTooltip(name, { permanent: true, direction: 'top', offset: [0, -8] }).addTo(g)
    dot(plant, '#182433', 'Impianto'); dot(home, '#2272b5', 'Punto abitato')
  }, [r, plant, home, way.km])

  return (<>
    <div className="toolbar"><FilterBar value={filter} onChange={setFilter} /><div className="btn-group" role="group" aria-label="Che cosa sposta il tocco sulla mappa">{(['casa', 'impianto'] as const).map((k) => <button key={k} type="button" className={`btn${moving === k ? ' active' : ''}`} aria-pressed={moving === k} onClick={() => setMoving(k)}>{k === 'casa' ? 'Sposta il punto' : 'Sposta l\'impianto'}</button>)}</div></div>
    <div ref={box} className="map" /><p className="text-secondary mt-2">Tocca la mappa per spostare il punto abitato o l'impianto. Gli spicchi mostrano dove va l'aria, non le concentrazioni. Lo sfondo della mappa richiede la rete.</p>
    <div className="fields"><Slider label="Semiapertura del settore" value={half} onChange={setHalf} min={5} max={45} step={5} show={`${half}°`} /></div>
    <Facts items={[['Sottovento', pct(d.share), d.share > even * 1.3 ? 'più che con un vento uniforme' : d.share < even * 0.7 ? 'meno che con un vento uniforme' : 'come con un vento uniforme'], ['Con vento debole', pct(d.weak, 0), 'delle ore sottovento, sotto 2 m/s: diluizione scarsa'], ['Calme', pct(d.calm), 'ristagno attorno all\'impianto'], ['Posizione', `${fmt(way.km)} km a ${ABBR[sectorOf(way.bearing)]}`, `${wholeDegrees(way.bearing)}° dall'impianto`]]} />
    <h3>In quali ore</h3><Bars values={d.byHour} labels={d.byHour.map((_, i) => String(i))} every={3} format={(x) => pct(x, x < 0.1 ? 1 : 0)} axis={`ora ${s.clock === 'solare' ? 'solare locale' : 'del file'}`} label="Quota di ore sottovento nel giorno" />
  </>)
}
