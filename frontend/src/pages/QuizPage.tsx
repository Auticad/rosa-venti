import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { QUIZ, type Question } from '../data/quiz'
import { load, save } from '../storage'

const shuffle = <T,>(a: readonly T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }
/** Domande sbagliate, tenute sul dispositivo: escono dall'elenco quando la risposta e' giusta. */
const wrong = () => load<string[]>('errori', [])

function Round({ questions, onEnd }: { questions: Question[]; onEnd: () => void }) {
  const [at, setAt] = useState(0), [answer, setAnswer] = useState<string | null>(null), [right, setRight] = useState(0), q = questions[at], options = useMemo(() => (q ? shuffle(q.options) : []), [q])
  if (!q) return <div className="card"><div className="card-body"><h2>{right} su {questions.length}</h2><p>{wrong().length ? `Restano ${wrong().length} domande da ripassare.` : 'Nessun errore da ripassare.'}</p><button type="button" className="btn btn-primary" onClick={onEnd}>Torna al quiz</button></div></div>
  const choose = (o: string) => { if (answer) return; setAnswer(o); const ok = o === q.options[0]; if (ok) setRight((r) => r + 1); save('errori', ok ? wrong().filter((x) => x !== q.q) : [...new Set([...wrong(), q.q])]) }
  return (
    <div className="card"><div className="card-body"><p className="text-secondary">Domanda {at + 1} di {questions.length}</p><h2>{q.q}</h2>
      <div className="options">{options.map((o) => <button key={o} type="button" className={`btn${answer && o === q.options[0] ? ' right' : answer === o ? ' wrong' : ''}`} disabled={!!answer && answer !== o && o !== q.options[0]} onClick={() => choose(o)}>{o}</button>)}</div>
      {answer && <div role="status"><p className="mt-3"><strong>{answer === q.options[0] ? 'Giusto.' : `No: ${q.options[0]}.`}</strong> {q.why} <Link to={q.link}>Ripassa</Link></p><button type="button" className="btn btn-primary" onClick={() => { setAnswer(null); setAt(at + 1) }}>{at + 1 < questions.length ? 'Avanti' : 'Vedi il risultato'}</button></div>}</div></div>
  )
}
export default function QuizPage() {
  const [round, setRound] = useState<Question[] | null>(null), errors = QUIZ.filter((q) => wrong().includes(q.q))
  return (
    <div className="column"><p className="mb-2"><Link to="/studio">Studio</Link></p><h1>Quiz</h1>
      {round ? <Round key={round.map((q) => q.q).join()} questions={round} onEnd={() => setRound(null)} /> : <><p className="lead-text">{QUIZ.length} domande. Ogni risposta ha una spiegazione e il collegamento alla pagina da ripassare.</p><div className="d-flex flex-wrap gap-2"><button type="button" className="btn btn-primary" onClick={() => setRound(shuffle(QUIZ).slice(0, 10))}>10 domande a caso</button><button type="button" className="btn" onClick={() => setRound(shuffle(QUIZ))}>Tutte</button>{errors.length > 0 && <button type="button" className="btn" onClick={() => setRound(shuffle(errors))}>Ripassa gli errori ({errors.length})</button>}</div></>}</div>
  )
}
