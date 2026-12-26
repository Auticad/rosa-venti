import { memo, useRef, type PointerEvent } from 'react'
import { ROSE } from '../data/winds'
import { RAD, angleDiff, norm360 } from '../engine/math.ts'
import { ABBR, SECTOR, degreesOf, sectorOf } from '../engine/rose.ts'

const RING = 172, INNER = 150
const at = (deg: number, r: number) => [Math.sin(deg * RAD) * r, -Math.cos(deg * RAD) * r] as const
const p = (deg: number, r: number) => at(deg, r).map((v) => v.toFixed(2)).join(' ')

/** Una punta della stella: meta' chiara e meta' scura, come nelle carte nautiche. */
function Ray({ deg, length, half, tone }: { deg: number; length: number; half: number; tone: string }) {
  const base = length * 0.2
  return <g className={tone}><path d={`M0 0L${p(deg - half, base)}L${p(deg, length)}Z`} className="light" /><path d={`M0 0L${p(deg + half, base)}L${p(deg, length)}Z`} className="dark" /></g>
}

/** La parte che non cambia: si disegna una volta e poi gira tutta insieme. */
const Card = memo(function Card() {
  return (
    <g aria-hidden="true">
      <circle r={RING} className="ring" /><circle r={INNER} className="ring-inner" />
      {Array.from({ length: 72 }, (_, i) => i * 5).map((d) => <path key={d} d={`M${p(d, RING)}L${p(d, d % 45 === 0 ? INNER : d % 15 === 0 ? RING - 13 : RING - 7)}`} className={d % 15 === 0 ? 'tick strong' : 'tick'} />)}
      {[1, 3, 5, 7, 9, 11, 13, 15].map((s) => <Ray key={s} deg={degreesOf(s)} length={78} half={45} tone="half" />)}
      {[2, 6, 10, 14].map((s) => <Ray key={s} deg={degreesOf(s)} length={112} half={45} tone="inter" />)}
      {[0, 4, 8, 12].map((s) => <Ray key={s} deg={degreesOf(s)} length={142} half={45} tone={s === 0 ? 'north' : 'cardinal'} />)}
    </g>
  )
})

interface Props { /** Vento previsto: provenienza in gradi. */ wind?: { dir: number } | null; heading: number; selected: number; onSelect: (sector: number) => void; onRotate: (deg: number) => void }

/** Rosa classica: il nord disegnato punta al nord vero, in alto c'e' la direzione in cui guardi. */
export default function Compass({ wind, heading, selected, onSelect, onRotate }: Props) {
  const svg = useRef<SVGSVGElement>(null)
  const drag = useRef<{ id: number; angle: number; moved: number } | null>(null)

  const polar = (e: PointerEvent) => {
    const b = svg.current!.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2
    return { angle: Math.atan2(x, -y) / RAD, radius: (Math.hypot(x, y) / b.width) * 560 }
  }
  const down = (e: PointerEvent) => { if (drag.current) return; svg.current!.setPointerCapture(e.pointerId); drag.current = { id: e.pointerId, angle: polar(e).angle, moved: 0 } }
  const move = (e: PointerEvent) => {
    const d = drag.current
    if (d?.id !== e.pointerId) return
    const { angle } = polar(e), step = angleDiff(d.angle, angle)
    d.moved += Math.abs(step)
    if (d.moved < 4) return           // un tocco un po' mosso resta un tocco
    d.angle = angle; onRotate(-step)
  }
  const up = (e: PointerEvent) => {
    const d = drag.current
    if (d?.id !== e.pointerId) return
    drag.current = null
    const { angle, radius } = polar(e)
    if (e.type === 'pointerup' && d.moved < 4 && radius > 14 && radius < 275) onSelect(sectorOf(angle + heading))
  }

  const from = degreesOf(selected)
  return (
    <svg ref={svg} viewBox="-280 -250 560 500" className="compass" role="group" aria-label="Rosa dei venti" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <g transform={`rotate(${-heading})`}>
        <path d={`M0 0L${p(from - SECTOR / 2, RING)}A${RING} ${RING} 0 0 1 ${p(from + SECTOR / 2, RING)}Z`} className="picked" />
        <Card />
        {/* il vento scelto entra dal suo settore ed esce dalla parte opposta */}
        {wind && <g transform={`rotate(${wind.dir})`} className="now-wind" aria-hidden="true"><path d="M0-118L-13-150L-5-150V-186H5V-150L13-150Z" /></g>}
        <g transform={`rotate(${from})`}>{['halo', 'flow'].map((c) => <path key={c} className={c} d="M0-146V-92m-10-14 10 14 10-14M0 92V146m-10-14 10 14 10-14" />)}</g>
      </g>
      {ROSE.map((w, i) => {
        const main = i % 2 === 0, a = degreesOf(i) - heading, [x, y] = at(a, 1)
        // i nomi restano diritti: piu' sono larghi, piu' si allontanano dall'anello quando stanno di lato
        const label = main ? w.name : ABBR[i], wide = label.length * (main ? 4.9 : 4), r = RING + 14 + Math.abs(x) * wide + Math.abs(y) * 5
        return (
          <text key={w.slug} x={x * r} y={y * r + 5} textAnchor="middle" className={`${main ? 'name' : 'code'}${i === selected ? ' on' : ''}${i === 0 ? ' n' : ''}`}
            role="button" tabIndex={0} aria-pressed={i === selected} aria-label={`${w.name}, ${ABBR[i]}`}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(i) } }}>{label}</text>
        )
      })}
      <path d={`M0-${RING + 2}-9-${INNER + 3}H9Z`} className="lubber" aria-hidden="true" />
      <circle r="5" className="hub" aria-hidden="true" />
      <title>{`Direzione ${Math.round(norm360(heading)) % 360} gradi`}</title>
    </svg>
  )
}
