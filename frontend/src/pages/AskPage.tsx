import { useState } from 'react'
import Chat from '../components/Chat'
import Finder from '../components/Finder'
import { DEMO } from '../env'

const EXAMPLES = ['Perché la Bora è fredda e il Föhn è caldo?', 'Come si calcola la direzione media del vento?', 'Quando posso fare un trattamento senza deriva?', 'Come oriento le finestre per rinfrescare la casa?']
export default function AskPage() {
  const [tab, setTab] = useState<'chat' | 'testi'>(DEMO ? 'testi' : 'chat')
  return (
    <div className="column"><h1>Chiedi</h1>
      {DEMO ? <p className="lead-text">Risposte prese dai testi dell'app, anche senza rete. La chat con l'AI è solo nella versione per PC.</p> : <div className="btn-group mb-3" role="group" aria-label="Modo">{([['chat', 'Chat con l\'AI'], ['testi', 'Cerca nei testi, gratis']] as const).map(([k, t]) => <button key={k} type="button" className={`btn${tab === k ? ' active' : ''}`} aria-pressed={tab === k} onClick={() => setTab(k)}>{t}</button>)}</div>}
      {tab === 'chat' ? <Chat examples={EXAMPLES} /> : <Finder examples={EXAMPLES} />}</div>
  )
}
