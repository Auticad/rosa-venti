import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { SOURCES, searchWinds, type Wind } from '../data/winds'
import { ABBR, degreesOf, formatDegrees, towards } from '../engine/rose.ts'

const GROUPS: [Wind['kind'], string][] = [['principale', 'Gli otto venti principali'], ['intermedio', 'Gli otto venti intermedi'], ['locale', 'Venti locali']]

function direction(w: Wind) {
  if (w.sector === undefined) return 'dipende dai monti'
  return `${ABBR[w.sector]}, ${formatDegrees(degreesOf(w.sector))}`
}

function Row({ wind, open, onToggle }: { wind: Wind; open: boolean; onToggle: () => void }) {
  const ref = useRef<HTMLLIElement>(null)
  useEffect(() => { if (open) ref.current?.scrollIntoView({ block: 'nearest' }) }, [open])
  const from = wind.sector === undefined ? null : degreesOf(wind.sector)
  return (
    <li ref={ref}>
      <button type="button" className="wind-row" aria-expanded={open} onClick={onToggle}>
        <span className="fw-medium">{wind.name}</span><span className="text-secondary">{direction(wind)}</span><span className="chevron" aria-hidden="true" />
      </button>
      {open && (
        <div className="wind-body">
          <dl>
            {wind.aka && <><dt>Altri nomi</dt><dd>{wind.aka}</dd></>}
            {from !== null && <><dt>Direzione</dt><dd>{wind.kind === 'locale' ? 'In prevalenza da' : 'Viene da'} {formatDegrees(from)}, va verso {formatDegrees(towards(from))}</dd></>}
            <dt>Origine del nome</dt><dd>{wind.origin}</dd>
            <dt>Carattere</dt><dd>{wind.character}</dd>
            <dt>Stagione</dt><dd>{wind.season}</dd>
            <dt>Zone</dt><dd>{wind.zones}</dd>
            <dt>Fonti</dt><dd>{wind.sources.map((s, i) => <span key={s}>{i > 0 && '; '}<a href={SOURCES[s][1]} target="_blank" rel="noreferrer">{SOURCES[s][0]}</a></span>)}</dd>
          </dl>
        </div>
      )}
    </li>
  )
}

export default function WindsPage() {
  const { slug } = useParams(), navigate = useNavigate(), [query, setQuery] = useState('')
  const found = searchWinds(query)
  return (
    <div className="column">
      <h1>Venti</h1>
      <p className="text-secondary">Il vento prende il nome dalla direzione da cui viene. Secondo la spiegazione più diffusa, molti nomi italiani nascono da una rosa posta nello Ionio, vicino a Zante: per questo il Grecale viene dalla parte della Grecia.</p>
      <input type="search" className="form-control form-control-lg mb-3" placeholder="Cerca per nome, sigla o concetto, per esempio «Sardegna»" aria-label="Cerca un vento" value={query} onChange={(e) => setQuery(e.target.value)} />
      {found.length === 0 && <p>Nessun vento trovato. Prova con una sola parola.</p>}
      {GROUPS.map(([kind, title]) => {
        const list = found.filter((w) => w.kind === kind)
        return list.length > 0 && (
          <section key={kind} className="card mb-3">
            <div className="card-header"><h2 className="card-title">{title}</h2></div>
            <ul className="wind-list">{list.map((w) => <Row key={w.slug} wind={w} open={w.slug === slug} onToggle={() => navigate(w.slug === slug ? '/venti' : `/venti/${w.slug}`, { replace: true })} />)}</ul>
          </section>
        )
      })}
    </div>
  )
}
