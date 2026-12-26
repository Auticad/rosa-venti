import { useEffect, useState } from 'react'
import { DEMO } from '../env'

interface Status { postgres: string; pgvector: string; chatProvider: string; anthropicKey: boolean; openaiKey: boolean }

const COMING: [string, string][] = [
  ['Rosa statistica', 'dati reali di un luogo: frequenza e intensità per direzione'],
  ['Edifici ed energia', 'ventilazione naturale e stima eolica'],
  ['Ambiente e agricoltura', 'zone sottovento, frangivento, deriva dei trattamenti'],
  ['Nautica, aviazione, sport', 'andature, vento al traverso, scelta dello spot'],
  ['Studio', 'statistica circolare, vento geostrofico, brezze, confronto fra città'],
  ['Chat', 'risposte sui temi dell\'app; con l\'AI solo sul PC'],
]

function StatusCard() {
  const [status, setStatus] = useState<Status | null>(null), [failed, setFailed] = useState(false)
  useEffect(() => { fetch('/api/status').then((r) => { if (!r.ok) throw new Error(); return r.json() }).then(setStatus).catch(() => setFailed(true)) }, [])
  const key = (ok: boolean) => ok ? 'presente' : 'assente'
  return (
    <section className="card mb-3">
      <div className="card-body">
        <h2 className="card-title">Stato sul PC</h2>
        {failed && <p className="mb-0">Il servizio locale non risponde. La rosa e le schede funzionano lo stesso. Controlla che Docker sia acceso e ricarica.</p>}
        {!failed && !status && <p className="mb-0">Lettura in corso...</p>}
        {status && <dl className="facts mb-0">
          <dt>Database</dt><dd>PostgreSQL {status.postgres}, pgvector {status.pgvector}</dd>
          <dt>Chiave Anthropic</dt><dd>{key(status.anthropicKey)}</dd>
          <dt>Chiave OpenAI</dt><dd>{key(status.openaiKey)}</dd>
          <dt>Spesa</dt><dd>nessuna: in questa versione non parte alcuna chiamata a pagamento</dd>
        </dl>}
      </div>
    </section>
  )
}

export default function InfoPage() {
  return (
    <div className="column reading">
      <h1>Informazioni</h1>
      <section className="card mb-3">
        <div className="card-body">
          <h2 className="card-title">Che cosa c'è adesso</h2>
          <p>La rosa classica con 16 venti, le schede dei venti e la bussola del telefono, corretta con la declinazione magnetica.</p>
          <h3>In arrivo</h3>
          <dl className="facts mb-0">{COMING.map(([k, v]) => <div key={k} className="d-contents"><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        </div>
      </section>
      {!DEMO && <StatusCard />}
      <section className="card mb-3">
        <div className="card-body">
          <h2 className="card-title">Usarla sul telefono</h2>
          <p>Su iPhone apri la pagina in Safari, tocca Condividi e poi «Aggiungi alla schermata Home». Dopo la prima apertura funziona anche senza rete. I sensori richiedono un indirizzo HTTPS e il tuo permesso.</p>
          <h3>Dati personali</h3>
          <p>La posizione serve solo a calcolare la declinazione. Resta su questo dispositivo, arrotondata a circa un chilometro.</p>
          <h3>Limiti</h3>
          <p className="mb-0">È uno strumento di studio e orientamento. Non sostituisce bussola nautica, carte ufficiali e bollettini. I testi sono scritti con l'aiuto dell'AI a partire dalle fonti indicate e non sono rivisti da uno specialista.</p>
        </div>
      </section>
    </div>
  )
}
