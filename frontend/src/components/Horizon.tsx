import { useEffect, useRef, type PointerEvent } from 'react'
import { ROSE } from '../data/winds'
import { azimuthOf, dirOf, horizon, project, unproject, type Basis } from '../engine/aim.ts'
import { RAD, type Vec3 } from '../engine/math.ts'
import { ABBR, degreesOf, sectorOf } from '../engine/rose.ts'

const FOV = 72   // apertura verticale in gradi

interface Props { basis: Basis; selected: number; onSelect: (sector: number) => void; onRotate: (deg: number, alt: number) => void }

/** L'orizzonte nella direzione in cui guarda il telefono, con i venti sul punto da cui soffiano. */
export default function Horizon({ basis, selected, onSelect, onRotate }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null), size = useRef({ w: 0, h: 0 }), draw = useRef(() => {})
  const drag = useRef<{ id: number; x: number; y: number; moved: number } | null>(null)

  draw.current = () => {
    const c = canvas.current, { w, h } = size.current
    if (!c || !w) return
    const g = c.getContext('2d')!, k = c.width / w, F = h / 2 / Math.tan((FOV * RAD) / 2), X = w / 2, Y = h / 2
    const on = (v: Vec3): [number, number] | null => { const q = project(basis, v, F); return q && Math.abs(q[0]) < w && Math.abs(q[1]) < h * 2 ? [X + q[0], Y + q[1]] : null }
    g.setTransform(k, 0, 0, k, 0, 0)
    g.fillStyle = '#dcebf8'; g.fillRect(0, 0, w, h)
    // terreno: in questa proiezione l'orizzonte e' una retta
    const line = horizon(basis, F)
    g.fillStyle = '#cfd9c4'
    if ('all' in line) { if (line.all === 'terra') g.fillRect(0, 0, w, h) } else {
      const y0 = Y + line.at(-X), y1 = Y + line.at(X), far = line.below > 0 ? h + 9999 : -9999
      g.beginPath(); g.moveTo(0, y0); g.lineTo(w, y1); g.lineTo(w, far); g.lineTo(0, far); g.fill()
      g.strokeStyle = '#6d8060'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, y0); g.lineTo(w, y1); g.stroke()
    }
    const stroke = (a: Vec3, b: Vec3, color: string, width: number) => { const p = on(a), q = on(b); if (!p || !q) return; g.strokeStyle = color; g.lineWidth = width; g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke() }
    for (let az = 0; az < 360; az += 5) stroke(dirOf(0, az), dirOf(az % 15 === 0 ? 1.8 : 1, az), '#6d8060', 1)
    g.textAlign = 'center'
    ROSE.forEach((wind, i) => {
      const az = degreesOf(i), main = i % 2 === 0, top = main ? 13 : 7, foot = on(dirOf(0, az)), head = on(dirOf(top, az)), chosen = i === selected
      if (!foot || !head) return
      const color = chosen ? '#b3400f' : i === 0 ? '#b42318' : main ? '#174a7c' : '#4b5c70'
      stroke(dirOf(0, az), dirOf(top, az), color, chosen ? 3 : main ? 2 : 1.25)
      g.fillStyle = color
      if (main) { g.font = `600 ${chosen ? 21 : 18}px Inter, system-ui, sans-serif`; g.fillText(wind.name, head[0], head[1] - 24) }
      g.font = `${main ? 500 : 600} 14px Inter, system-ui, sans-serif`; g.fillText(main ? `${ABBR[i]} ${az}°` : ABBR[i], head[0], head[1] - 6)
      if (chosen) {   // il vento viene verso chi guarda: frecce dal piede in avanti
        for (const drop of [5, 10, 15]) { const q = on(dirOf(-drop, az)); if (!q) continue; const s = 5 + drop * 0.7; g.strokeStyle = color; g.lineWidth = 2.5; g.beginPath(); g.moveTo(q[0] - s, q[1] - s * 0.6); g.lineTo(...q); g.lineTo(q[0] + s, q[1] - s * 0.6); g.stroke() }
      }
    })
    g.strokeStyle = 'rgba(24,36,51,.75)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X - 14, Y); g.lineTo(X - 4, Y); g.moveTo(X + 4, Y); g.lineTo(X + 14, Y); g.moveTo(X, Y - 14); g.lineTo(X, Y - 4); g.moveTo(X, Y + 4); g.lineTo(X, Y + 14); g.stroke()
  }
  useEffect(() => { draw.current() })
  useEffect(() => {
    const c = canvas.current!, fit = () => {
      const b = c.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1)
      size.current = { w: b.width, h: b.height }; c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); draw.current()
    }
    const ro = new ResizeObserver(fit); ro.observe(c); fit()
    return () => ro.disconnect()
  }, [])

  const down = (e: PointerEvent) => { if (drag.current) return; canvas.current!.setPointerCapture(e.pointerId); drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 } }
  const move = (e: PointerEvent) => {
    const d = drag.current
    if (d?.id !== e.pointerId) return
    const dx = e.clientX - d.x, dy = e.clientY - d.y
    d.moved += Math.hypot(dx, dy)
    if (d.moved < 7) return
    d.x = e.clientX; d.y = e.clientY
    const k = FOV / size.current.h
    onRotate(-dx * k, dy * k)
  }
  const up = (e: PointerEvent) => {
    const d = drag.current
    if (d?.id !== e.pointerId) return
    drag.current = null
    if (e.type !== 'pointerup' || d.moved >= 7) return
    const b = canvas.current!.getBoundingClientRect(), F = b.height / 2 / Math.tan((FOV * RAD) / 2)
    onSelect(sectorOf(azimuthOf(unproject(basis, e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2, F))))
  }
  return <canvas ref={canvas} className="horizon" aria-label="Orizzonte con i nomi dei venti nella direzione in cui guardi" role="img" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
}
