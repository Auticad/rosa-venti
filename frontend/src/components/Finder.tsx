import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PASSAGES } from '../data/passages'
import { buildIndex } from '../engine/search.ts'
import Text from './Text'
import { useDictation } from './useDictation'

const KIND = { VENTO: 'Vento', STUDIO: 'Studio', ESERCIZIO: 'Esercizio', STRUMENTO: 'Strumento' }
/** Risposte prese dai testi dell'app: funziona senza rete, senza AI e senza costi. */
export default function Finder({ examples }: { examples: string[] }) {
  const [text, setText] = useState(''), search = useMemo(() => buildIndex(PASSAGES), []), hits = useMemo(() => search(text, 6), [search, text]), voice = useDictation(setText)
  // un solo termine trovato su molti non basta per dire che c'e' una risposta
  const [first, ...rest] = hits, sure = first && first.score > 3
  return (<>
    <div className="d-flex gap-2"><input type="search" className="form-control form-control-lg" placeholder="Scrivi una domanda sul vento" aria-label="Domanda" value={text || voice.interim} onChange={(e) => setText(e.target.value)} />{voice.supported && <button type="button" className={`btn${voice.listening ? ' btn-danger' : ''}`} onClick={voice.listening ? voice.stop : voice.start}>{voice.listening ? 'Ferma' : 'Detta'}</button>}</div>
    {voice.error && <p className="text-danger mt-2 mb-0">{voice.error}</p>}
    {!text && <><p className="mt-3 mb-1">Per esempio:</p><ul className="examples">{examples.map((x) => <li key={x}><button type="button" className="link-like" onClick={() => setText(x)}>{x}</button></li>)}</ul></>}
    <div aria-live="polite">
      {text && !sure && <p className="mt-3">Nei testi dell'app non trovo una risposta sicura. Prova con altre parole o nomina un vento, uno strumento o un concetto.</p>}
      {sure && <article className="card mt-3"><div className="card-body reading"><p className="text-secondary mb-1">{KIND[first.passage.kind]}</p><h2>{first.passage.heading}</h2><Text>{first.passage.body}</Text><Link className="btn" to={first.passage.link}>Apri la pagina</Link></div></article>}
      {text && rest.length > 0 && <section className="card mt-3"><div className="card-header"><h2 className="card-title">{sure ? 'Vedi anche' : 'Forse cercavi'}</h2></div><ul className="link-list">{(sure ? rest : hits).map(({ passage: p }) => <li key={p.key}><Link to={p.link}><strong>{p.heading}</strong><span>{KIND[p.kind]}</span></Link></li>)}</ul></section>}
    </div></>)
}
