import { forwardRef } from 'react'
import { RAD } from '../engine/math.ts'
import { ABBR } from '../engine/rose.ts'
import { CLASSES, UNITS, fmt, pct, share, type Rose, type Unit } from '../engine/wind.ts'

// Grafici SVG. Colori e caratteri sono negli attributi, non nei CSS: cosi' restano nel PNG esportato.
export const SPEED_COLORS = ['#cfe1f2', '#93c3e0', '#519ecb', '#2272b5', '#0b4a8f', '#08264d']
const FONT = 'Inter, system-ui, sans-serif', INK = '#33425b', SOFT = '#5b6b82', LINE = '#d5dde8', ACCENT = '#b3400f'
export const classLabel = (k: number, unit: Unit) => {
  const u = UNITS[unit], d = unit === 'm/s' ? 0 : 0, lo = k === 0 ? 0.5 : CLASSES[k - 1]
  return k === CLASSES.length - 1 ? `oltre ${fmt(lo * u, d)}` : `${fmt(lo * u, k === 0 && unit === 'm/s' ? 1 : d)}-${fmt(CLASSES[k] * u, d)}`
}
const niceTop = (x: number) => [0.02, 0.04, 0.06, 0.08, 0.1, 0.12, 0.16, 0.2, 0.24, 0.3, 0.4, 0.5, 0.6, 0.8, 1].find((v) => v >= x) ?? 1
export const topOf = (r: Rose) => niceTop(Math.max(...r.counts.map((_, i) => share(r, i))))
const wedge = (a: number, b: number, r0: number, r1: number) => {
  const p = (d: number, r: number) => `${(Math.sin(d * RAD) * r).toFixed(2)} ${(-Math.cos(d * RAD) * r).toFixed(2)}`
  return `M${p(a, r0)}L${p(a, r1)}A${r1} ${r1} 0 0 1 ${p(b, r1)}L${p(b, r0)}A${r0} ${r0} 0 0 0 ${p(a, r0)}Z`
}

interface RoseProps { rose: Rose; unit?: Unit; top?: number; title?: string; note?: string; compact?: boolean; equalArea?: boolean; selected?: number | null; onSelect?: (i: number) => void }
/** Rosa statistica: petali per direzione, colori per velocita', calme al centro. */
export const RoseChart = forwardRef<SVGSVGElement, RoseProps>(function RoseChart({ rose, unit = 'm/s', top = topOf(rose), title, note, compact, equalArea, selected, onSelect }, ref) {
  const R = 180, hole = 26, n = rose.sectors, w = 360 / n, scale = (f: number) => hole + (R - hole) * (equalArea ? Math.sqrt(Math.min(1, f / top)) : Math.min(1, f / top))
  const vb = compact ? '-215 -215 430 430' : '-240 -250 480 560'
  return (
    <svg ref={ref} viewBox={vb} className="rose-chart" role="img" aria-label={`${title ?? 'Rosa statistica'}. Calme ${pct(rose.calm / (rose.total || 1))}`} fontFamily={FONT}>
      {title && !compact && <text x="0" y="-228" textAnchor="middle" fontSize="17" fontWeight="600" fill={INK}>{title}</text>}
      {[0.25, 0.5, 0.75, 1].map((q) => <circle key={q} r={scale(q * top)} fill="none" stroke={LINE} strokeWidth="1" />)}
      {ABBR.filter((_, i) => (compact ? i % 4 === 0 : i % 2 === 0)).map((a) => { const d = ABBR.indexOf(a) * 22.5; return <text key={a} x={Math.sin(d * RAD) * (R + 17)} y={-Math.cos(d * RAD) * (R + 17) + 6} textAnchor="middle" fontSize={compact ? 22 : 16} fontWeight="600" fill={a === 'N' ? '#b42318' : INK}>{a}</text> })}
      {rose.counts.map((row, i) => {
        let from = 0
        const c = (i * 360) / n, half = w * 0.42, all = share(rose, i)
        return (
          <g key={i} onClick={onSelect && (() => onSelect(i))} style={onSelect && { cursor: 'pointer' }} opacity={selected === null || selected === undefined || selected === i ? 1 : 0.4}>
            <title>{`${n === 16 ? ABBR[i] : `${c}°`}: ${pct(all)}`}</title>
            {onSelect && <path d={wedge(c - w / 2, c + w / 2, hole, R)} fill="transparent" />}
            {row.map((x, k) => { const f = x / (rose.total || 1), a = scale(from), b = scale(from + f); from += f; return b - a > 0.15 && <path key={k} d={wedge(c - half, c + half, a, b)} fill={SPEED_COLORS[k]} stroke="#fff" strokeWidth="0.6" /> })}
          </g>
        )
      })}
      <circle r={hole} fill="#fff" stroke={LINE} />
      <text y={compact ? 7 : 1} textAnchor="middle" fontSize={compact ? 17 : 13} fontWeight="600" fill={INK}>{fmt((100 * rose.calm) / (rose.total || 1), 0)}%</text>
      {!compact && <text y="14" textAnchor="middle" fontSize="10.5" fill={SOFT}>calma</text>}
      {!compact && [0.5, 1].map((q) => <text key={q} x={Math.sin(33.75 * RAD) * scale(q * top) + 3} y={-Math.cos(33.75 * RAD) * scale(q * top) - 3} fontSize="12" fill={SOFT} stroke="#fff" strokeWidth="3" paintOrder="stroke">{fmt(q * top * 100, q * top * 100 % 1 ? 1 : 0)}%</text>)}
      {!compact && <g transform="translate(-222 226)">
        {SPEED_COLORS.map((c, k) => <g key={k} transform={`translate(${k * 75} 0)`}><rect width="70" height="11" fill={c} /><text y="26" x="35" textAnchor="middle" fontSize="12" fill={INK}>{classLabel(k, unit)}</text></g>)}
        <text y="46" x="0" fontSize="12" fill={SOFT}>Velocità in {unit}</text>
        {note && <text y="64" x="0" fontSize="11" fill={SOFT}>{note}</text>}
      </g>}
    </svg>
  )
})

interface BarsProps { values: number[]; labels: string[]; format?: (x: number) => string; axis?: string; mark?: number; max?: number; every?: number; line?: { value: number; label: string }; curve?: number[]; label: string }
/** Colonne semplici, con eventuale curva o soglia. */
export function Bars({ values, labels, format = (x) => pct(x, 0), axis, mark, max, every = 1, line, curve, label }: BarsProps) {
  const W = 640, H = 220, L = 52, B = 38, T = 12, top = max ?? (Math.max(...values, ...(curve ?? []), line?.value ?? 0) * 1.08 || 1), bw = (W - L - 8) / values.length, y = (v: number) => H - B - ((H - B - T) * Math.min(v, top)) / top
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="bars" role="img" aria-label={label} fontFamily={FONT}>
      {[0, 0.5, 1].map((q) => <g key={q}><line x1={L} x2={W - 8} y1={y(q * top)} y2={y(q * top)} stroke={LINE} /><text x={L - 7} y={y(q * top) + 5} textAnchor="end" fontSize="13" fill={SOFT}>{format(q * top)}</text></g>)}
      {values.map((v, i) => <g key={i}><title>{`${labels[i]}: ${format(v)}`}</title><rect x={L + i * bw} y={T} width={bw} height={H - B - T} fill="transparent" /><rect x={L + i * bw + bw * 0.1} y={y(v)} width={bw * 0.8} height={Math.max(0, H - B - y(v))} rx="2" fill={i === mark ? ACCENT : '#4f7fae'} />
        {i % every === 0 && <text x={L + (i + 0.5) * bw} y={H - B + 17} textAnchor="middle" fontSize="13" fill={INK}>{labels[i]}</text>}</g>)}
      {curve && <path d={curve.map((v, i) => `${i ? 'L' : 'M'}${(L + (i + 0.5) * ((W - L - 8) / curve.length)).toFixed(1)} ${y(v).toFixed(1)}`).join('')} fill="none" stroke={ACCENT} strokeWidth="2.5" />}
      {line && <g><line x1={L} x2={W - 8} y1={y(line.value)} y2={y(line.value)} stroke={ACCENT} strokeWidth="1.5" strokeDasharray="5 4" /><text x={W - 10} y={y(line.value) - 5} textAnchor="end" fontSize="13" fill={ACCENT} stroke="#fff" strokeWidth="3" paintOrder="stroke">{line.label}</text></g>}
      {axis && <text x={(W + L) / 2} y={H - 4} textAnchor="middle" fontSize="13" fill={SOFT}>{axis}</text>}
    </svg>
  )
}

interface LineProps { points: [number, number][]; x: string; y: string; label: string; marks?: { x: number; y: number; text: string }[]; swap?: boolean }
/** Una curva con assi numerici. */
export function Curve({ points, x, y, label, marks = [] }: LineProps) {
  const W = 640, H = 300, L = 60, B = 44, T = 14, R = 16, xs = points.map((p) => p[0]), ys = points.map((p) => p[1]), x0 = Math.min(0, ...xs), x1 = Math.max(...xs), y0 = Math.min(0, ...ys), y1 = Math.max(...ys)
  const X = (v: number) => L + ((W - L - R) * (v - x0)) / (x1 - x0 || 1), Y = (v: number) => H - B - ((H - B - T) * (v - y0)) / (y1 - y0 || 1), f = (v: number) => fmt(v, Math.abs(v) < 10 && v % 1 ? 1 : 0)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="bars" role="img" aria-label={label} fontFamily={FONT}>
      {[0, 0.25, 0.5, 0.75, 1].map((q) => { const vx = x0 + q * (x1 - x0), vy = y0 + q * (y1 - y0); return <g key={q}><line x1={L} x2={W - R} y1={Y(vy)} y2={Y(vy)} stroke={LINE} /><text x={L - 8} y={Y(vy) + 5} textAnchor="end" fontSize="13" fill={SOFT}>{f(vy)}</text><text x={X(vx)} y={H - B + 18} textAnchor="middle" fontSize="13" fill={SOFT}>{f(vx)}</text></g> })}
      <path d={points.map((p, i) => `${i ? 'L' : 'M'}${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join('')} fill="none" stroke="#2272b5" strokeWidth="3" strokeLinejoin="round" />
      {marks.map((m) => <g key={m.text}><circle cx={X(m.x)} cy={Y(m.y)} r="5" fill={ACCENT} /><text x={X(m.x) + (X(m.x) > W * 0.7 ? -9 : 9)} y={Y(m.y) < 24 ? Y(m.y) + 20 : Y(m.y) - 8} textAnchor={X(m.x) > W * 0.7 ? 'end' : 'start'} fontSize="13.5" fontWeight="600" fill={ACCENT} stroke="#fff" strokeWidth="3" paintOrder="stroke">{m.text}</text></g>)}
      <text x={(W + L) / 2} y={H - 6} textAnchor="middle" fontSize="13" fill={INK}>{x}</text><text transform={`translate(14 ${(H - B) / 2}) rotate(-90)`} textAnchor="middle" fontSize="13" fill={INK}>{y}</text>
    </svg>
  )
}
