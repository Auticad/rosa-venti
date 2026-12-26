import { Link, Navigate, useParams } from 'react-router-dom'
import Text from '../components/Text'
import { LABS } from '../components/labs'
import { SourceList } from '../components/ui'
import { CHAPTERS, chapterBySlug } from '../data/chapters'
import { QUIZ } from '../data/quiz'

export default function StudyPage() {
  const { slug } = useParams(), c = chapterBySlug(slug)
  if (slug && !c) return <Navigate to="/studio" replace />
  if (!c) return (
    <div className="column"><h1>Studio</h1><p className="lead-text">Il vento a livello universitario: prima l'idea, poi la derivazione, poi una prova con dati veri e gli esercizi svolti.</p>
      <section className="card mb-3"><ul className="link-list">{CHAPTERS.map((x) => <li key={x.slug}><Link to={`/studio/${x.slug}`}><strong>{x.title}</strong><span>{x.thesis}</span></Link></li>)}</ul></section>
      <section className="card mb-3"><ul className="link-list"><li><Link to="/quiz"><strong>Quiz</strong><span>{QUIZ.length} domande con spiegazione e ripasso degli errori</span></Link></li></ul></section></div>
  )
  const next = CHAPTERS[CHAPTERS.indexOf(c) + 1]
  return (
    <article className="column wide-column reading"><p className="mb-2"><Link to="/studio">Studio</Link></p><h1>{c.title}</h1><p className="lead-text">{c.thesis}</p>
      <section className="card mb-3"><div className="card-body">{c.sections.map((s) => (s.deep ? <details key={s.title} className="deep"><summary>{s.title}</summary><Text>{s.body}</Text></details> : <section key={s.title}><h2>{s.title}</h2><Text>{s.body}</Text></section>))}</div></section>
      {c.lab?.map((k) => { const [title, Lab] = LABS[k]; return <section key={k} className="lab"><h2>{title}</h2>{k === 'circolare' || k === 'weibull' || k === 'brezza' ? <Lab /> : <div className="card mb-3"><div className="card-body tool"><Lab /></div></div>}</section> })}
      <section className="card mb-3"><div className="card-body"><h2>Esercizi svolti</h2><ol className="exercises">{c.exercises.map((e) => <li key={e.q}><Text>{e.q}</Text><details><summary>Soluzione</summary><Text>{e.a}</Text></details></li>)}</ol></div></section>
      <section className="card mb-3"><div className="card-body"><h2>Fonti</h2><SourceList keys={c.sources} /></div></section>
      {next && <p><Link className="btn" to={`/studio/${next.slug}`}>Prossimo: {next.title}</Link></p>}</article>
  )
}
