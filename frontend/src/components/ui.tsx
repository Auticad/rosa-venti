import type { ReactNode } from 'react'
import { REFS, type RefKey } from '../data/sources'
import { ABBR, wholeDegrees, sectorOf } from '../engine/rose.ts'

/** Campo numerico con unita'. Un valore non valido non arriva mai al calcolo. */
export function Num({ label, value, onChange, unit, min = 0, max = 1e6, step = 1, hint }: { label: string; value: number; onChange: (v: number) => void; unit?: string; min?: number; max?: number; step?: number; hint?: string }) {
  return (
    <label className="field"><span className="form-label">{label}</span>
      <span className="input-group"><input type="number" className="form-control" defaultValue={value} key={`${label}${min}${max}`} min={min} max={max} step={step} onChange={(e) => { const v = e.target.valueAsNumber; if (v >= min && v <= max) onChange(v) }} />{unit && <span className="input-group-text">{unit}</span>}</span>
      {hint && <span className="form-hint">{hint}</span>}</label>
  )
}
export function Pick<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void }) {
  return <label className="field"><span className="form-label">{label}</span><select className="form-select" value={value} onChange={(e) => onChange(e.target.value as T)}>{options.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
}
/** Direzione da 0 a 359 con cursore e nome del settore. */
export function Direction({ label, value, onChange, hint }: { label: string; value: number; onChange: (v: number) => void; hint?: string }) {
  return <label className="field"><span className="form-label">{label}: <strong>{wholeDegrees(value)}° {ABBR[sectorOf(value)]}</strong></span><input type="range" className="form-range" min="0" max="359" value={value} onChange={(e) => onChange(+e.target.value)} />{hint && <span className="form-hint">{hint}</span>}</label>
}
export function Slider({ label, value, onChange, min, max, step, show }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number; step: number; show: string }) {
  return <label className="field"><span className="form-label">{label}: <strong>{show}</strong></span><input type="range" className="form-range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} /></label>
}
/** Risultati principali: valore in evidenza e spiegazione. */
export function Facts({ items }: { items: [string, ReactNode, string?][] }) {
  return <dl className="results">{items.map(([k, v, note]) => <div key={k}><dt>{k}</dt><dd>{v}</dd>{note && <p>{note}</p>}</div>)}</dl>
}
export function SourceList({ keys }: { keys: readonly RefKey[] }) {
  return <ul className="sources">{keys.map((k) => <li key={k}>{REFS[k][1] ? <a href={REFS[k][1]!} target="_blank" rel="noreferrer">{REFS[k][0]}</a> : REFS[k][0]}</li>)}</ul>
}
