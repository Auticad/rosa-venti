import { SEASONS, type Filter } from '../engine/wind.ts'

const HOURS: [string, string, [number, number]][] = [['tutte', 'Tutte le ore', [0, 24]], ['giorno', 'Giorno, 9-18', [9, 18]], ['notte', 'Notte, 21-6', [21, 6]], ['mattina', 'Mattina, 6-12', [6, 12]], ['pomeriggio', 'Pomeriggio, 12-18', [12, 18]]]
export const describe = (f: Filter) => `${Object.entries(SEASONS).find(([, m]) => m.join() === f.months.join())?.[0] ?? 'mesi scelti'}, ${HOURS.find(([, , h]) => h.join() === f.hours.join())?.[1].toLowerCase() ?? ''}`
export default function FilterBar({ value, onChange }: { value: Filter; onChange: (f: Filter) => void }) {
  return (<>
    <select className="form-select w-auto" aria-label="Stagione" value={value.months.join()} onChange={(e) => onChange({ ...value, months: e.target.value ? e.target.value.split(',').map(Number) : [] })}>{Object.entries(SEASONS).map(([k, m]) => <option key={k} value={m.join()}>{k === 'anno' ? 'Tutto l\'anno' : k[0].toUpperCase() + k.slice(1)}</option>)}</select>
    <select className="form-select w-auto" aria-label="Ore" value={value.hours.join()} onChange={(e) => onChange({ ...value, hours: e.target.value.split(',').map(Number) as [number, number] })}>{HOURS.map(([k, t, h]) => <option key={k} value={h.join()}>{t}</option>)}</select>
  </>)
}
