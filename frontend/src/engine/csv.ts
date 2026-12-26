import type { Unit, WindSeries } from './wind.ts'
import { UNITS } from './wind.ts'

export interface Table { header: string[]; rows: string[][]; separator: string }

/** Legge un CSV con separatore ; , o tabulazione, campi fra virgolette compresi. */
export function parseCsv(text: string): Table {
  const clean = text.replace(/^\uFEFF/, ''), first = clean.split(/\r?\n/).find((l) => l.trim() && !l.startsWith('#')) ?? ''
  const separator = [';', '\t', ','].reduce((a, b) => (first.split(b).length > first.split(a).length ? b : a))
  const rows: string[][] = []
  for (const line of clean.split(/\r?\n/)) {
    if (!line.trim() || line.startsWith('#')) continue
    const cells: string[] = []
    let cell = '', quoted = false
    for (const ch of line) { if (ch === '"') quoted = !quoted; else if (ch === separator && !quoted) { cells.push(cell.trim()); cell = '' } else cell += ch }
    cells.push(cell.trim()); rows.push(cells)
  }
  const named = rows.length > 0 && rows[0].some((c) => /[a-z]{2}/i.test(c))
  return { separator, header: named ? rows[0] : (rows[0] ?? []).map((_, i) => `Colonna ${i + 1}`), rows: named ? rows.slice(1) : rows }
}

export interface Columns { time: number; time2: number | null; dir: number; speed: number }
/** Prova a riconoscere le colonne dai nomi. -1 se non le trova. */
export function guessColumns(header: string[]): Columns {
  const find = (re: RegExp, not?: RegExp) => header.findIndex((h) => re.test(h) && !not?.test(h))
  const time = find(/data|date|time|timestamp|quando/i), hour = find(/^ora$|^ore$|^hour$|^time$/i)
  return { time, time2: hour >= 0 && hour !== time ? hour : null, dir: find(/dir|settore|gradi|wd/i), speed: find(/vel|speed|intens|ws|wind_?s|vento/i, /dir|raff|gust/i) }
}

const num = (s: string | undefined) => { const x = s?.trim().replace(',', '.'); return x ? Number(x) : NaN }
/** Mese e ora da date ISO (2025-07-01T14:00) o italiane (01/07/2025 14:00). */
export function parseTime(s: string): { month: number; hour: number; day: string; at: number } | null {
  const iso = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T ]+(\d{1,2})(?::(\d{2}))?)?/.exec(s), it = iso ? null : /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})(?:[T ,]+(\d{1,2})(?::(\d{2}))?)?/.exec(s)
  const x = iso ? [iso[1], iso[2], iso[3], iso[4], iso[5]] : it ? [it[3], it[2], it[1], it[4], it[5]] : null
  if (!x) return null
  const [y, m, d, h, min] = x
  if (+m < 1 || +m > 12 || +d < 1 || +d > 31 || +(h ?? 0) > 24) return null
  return { month: +m, hour: +(h ?? 0) % 24, day: `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`, at: Date.UTC(+y, +m - 1, +d, +(h ?? 0), +(min ?? 0)) }
}

export function seriesFromCsv(t: Table, c: Columns, unit: Unit, name: string, lat: number, lon: number): { series: WindSeries; skipped: number } {
  const month: number[] = [], hour: number[] = [], dir: number[] = [], v: number[] = [], at: number[] = []
  let skipped = 0, from = '9', to = ''
  for (const r of t.rows) {
    const when = parseTime(`${r[c.time] ?? ''}${c.time2 !== null ? ` ${r[c.time2] ?? ''}` : ''}`), speed = num(r[c.speed]) / UNITS[unit], d = num(r[c.dir])
    if (!when || !(speed >= 0 && speed < 110)) { skipped++; continue }
    at.push(when.at); month.push(when.month); hour.push(when.hour); v.push(speed); dir.push(d >= 0 && d <= 360 ? d % 360 : NaN)
    if (when.day < from) from = when.day
    if (when.day > to) to = when.day
  }
  return { skipped, series: { name, lat, lon, elevation: null, source: 'file CSV', from: from === '9' ? '' : from, to, n: v.length, month: Uint8Array.from(month), hour: Uint8Array.from(hour), dir: Float32Array.from(dir), v10: Float32Array.from(v), v100: null, at: Float64Array.from(at), clock: 'file' } }
}
