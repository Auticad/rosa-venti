import { useEffect, useState } from 'react'
import { api, type Report, type Status } from '../api'
import { clearSeries } from '../data/cache'
import { DEMO } from '../env'

const eur = (n: number) => n.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
function StatusCard() {
  const [s, setS] = useState<Status | null>(null), [error, setError] = useState(''), [report, setReport] = useState<Report | null>(null), [busy, setBusy] = useState(false)
  useEffect(() => { api<Status>('/api/status').then(setS).catch((e: Error) => setError(e.message)) }, [])
  const test = async (name: string) => { setBusy(true); setReport(null); setError(''); try { setReport(await api<Report>(`/api/evaluation/${name}`, 'POST')) } catch (e) { setError((e as Error).message) } setBusy(false) }
  return (
    <section className="card mb-3"><div className="card-body"><h2 className="card-title">Stato sul PC</h2>
      {error && <p>{error}</p>}{!error && !s && <p className="mb-0">Lettura in corso...</p>}
      {s && <><dl className="facts"><dt>Database</dt><dd>PostgreSQL {s.postgres}, pgvector {s.pgvector}</dd><dt>Chat</dt><dd>{s.chatProvider === 'anthropic' ? 'Anthropic' : 'OpenAI'}, {s.chatModel}: chiave {(s.chatProvider === 'anthropic' ? s.anthropicKey : s.openaiKey) ? 'presente' : 'assente'}</dd><dt>Ricerca per significato</dt><dd>{s.openaiKey ? `${s.embedded} brani su ${s.passages}` : 'spenta: manca la chiave OpenAI, si cerca per parole'}</dd><dt>Consumi</dt><dd>{s.consumption.todayRequests} domande oggi su {s.consumption.dayMaxRequests}, {eur(s.consumption.weekEur)} € questa settimana su {eur(s.consumption.weekMaxEur)} €</dd></dl>
        <h3>Prove di qualità</h3><p>Usano le chiavi vere e costano meno di un centesimo.</p><div className="d-flex flex-wrap gap-2"><button type="button" className="btn" disabled={busy} onClick={() => void test('ricerca')}>Prova la ricerca</button><button type="button" className="btn" disabled={busy} onClick={() => void test('tema')}>Prova il controllo di tema</button></div></>}
      {busy && <p className="mt-3 mb-0">Prova in corso...</p>}{report && <div className="mt-3" role="status"><p className="mb-1"><strong>{report.name}: {report.passed} su {report.total}</strong>, obiettivo {Math.round(report.target * 100)}%. {report.method}.</p>{report.misses.length > 0 && <ul>{report.misses.map((m) => <li key={m.input}>«{m.input}»: atteso {m.expected}, ottenuto {m.got}</li>)}</ul>}</div>}
    </div></section>
  )
}
export default function InfoPage() {
  const [cleared, setCleared] = useState('')
  return (
    <div className="column reading"><h1>Informazioni</h1>{!DEMO && <StatusCard />}
      <section className="card mb-3"><div className="card-body"><h2 className="card-title">Usarla sul telefono</h2><p>Su iPhone apri la pagina in Safari, tocca Condividi e poi «Aggiungi alla schermata Home». Dopo la prima apertura rosa, schede, studio, quiz e ricerca funzionano senza rete. I dati del vento restano disponibili per i luoghi già aperti, la previsione finché copre l'ora attuale.</p>
        <h3>Dati personali</h3><p>I luoghi preferiti restano su questo dispositivo: telefono e PC hanno elenchi separati. Le coordinate del luogo scelto vanno a Open-Meteo per ottenere i dati del vento. «Modello e stazione» legge le misure dal portale di Regione Lombardia. La mappa carica le immagini da OpenStreetMap. Nient'altro lascia il dispositivo; sul PC le domande della chat vanno al fornitore del modello.</p>
        <button type="button" className="btn" onClick={() => void clearSeries().then(() => setCleared('Dati cancellati.')).catch(() => setCleared('Non riesco a cancellare i dati.'))}>Cancella i dati del vento salvati</button> <span role="status">{cleared}</span></div></section>
      <section className="card mb-3"><div className="card-body"><h2 className="card-title">Limiti</h2><p>È uno strumento di studio. Non sostituisce bollettini, carte ufficiali, un tecnico o l'etichetta di un prodotto. I dati online sono medie orarie di modelli con maglie di 9-25 km, senza raffiche.</p><p className="mb-0">I testi sono scritti con l'aiuto dell'AI a partire dalle fonti indicate e non sono rivisti da uno specialista.</p></div></section>
      <section className="card mb-3"><div className="card-body"><h2 className="card-title">Crediti</h2><p className="mb-0">Dati meteo di <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo.com</a> (CC BY 4.0). Mappe © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>. Misure di ARPA Lombardia da dati.lombardia.it (CC0). World Magnetic Model di NOAA e British Geological Survey. Codice con licenza MIT su <a href="https://github.com/Auticad/rosa-venti" target="_blank" rel="noreferrer">GitHub</a>.</p></div></section></div>
  )
}
