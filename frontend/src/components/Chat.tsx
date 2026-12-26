import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { api, stream, type Consumption, type Item, type Message, type Reply } from '../api'
import Text, { AnyLink } from './Text'
import { useDictation } from './useDictation'

const eur = (n: number) => n.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const clean = (live: string) => (live.startsWith('TITOLO:') ? (live.includes('\n') ? live.slice(live.indexOf('\n') + 1) : '') : 'TITOLO:'.startsWith(live) ? '' : live)

function Answer({ m }: { m: Message }) {
  const anchor = `fonte-${m.id}`
  return (
    <article className="card mb-3"><div className="card-body reading">{m.title && <h2>{m.title}</h2>}<Text anchor={anchor}>{m.body}</Text>{m.note && <p className="text-secondary mb-0">{m.note}</p>}</div>
      {m.sources.length > 0 && <div className="card-body border-top"><h3 className="card-title">Brani usati</h3><ol className="refs">{m.sources.map((r) => <li key={r.n} id={`${anchor}-${r.n}`} value={r.n}><AnyLink to={r.link}>{r.heading}</AnyLink><details><summary>Leggi il brano</summary><Text>{r.text}</Text></details>{r.sources.map((s, i) => <span key={s.title} className="text-secondary">{i > 0 && '; '}{s.url ? <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a> : s.title}</span>)}</li>)}</ol></div>}</article>
  )
}
/** Chat con il modello, solo sul PC. Le domande fuori tema si rifiutano prima di cercare una risposta. */
export default function Chat({ examples }: { examples: string[] }) {
  const [list, setList] = useState<Item[]>([]), [open, setOpen] = useState<string | null>(null), [messages, setMessages] = useState<Message[]>([]), [text, setText] = useState(''), [busy, setBusy] = useState<string | null>(null), [live, setLive] = useState(''), [notice, setNotice] = useState<string | null>(null), [usage, setUsage] = useState<Consumption | null>(null)
  const end = useRef<HTMLDivElement>(null), voice = useDictation((t) => setText((x) => (x ? `${x} ` : '') + t)), refresh = useCallback(() => api<Item[]>('/api/conversations').then(setList).catch((e: Error) => setNotice(e.message)), [])
  useEffect(() => { void refresh(); api<Consumption>('/api/usage').then(setUsage).catch(() => undefined) }, [refresh])
  useEffect(() => { if (busy) end.current?.scrollIntoView({ block: 'nearest' }) }, [busy, live])

  const show = async (id: string) => { setNotice(null); if (!id) { setOpen(null); setMessages([]); return } try { setMessages((await api<{ messages: Message[] }>(`/api/conversations/${id}`)).messages); setOpen(id) } catch (e) { setNotice((e as Error).message) } }
  const remove = async () => { if (!open || !window.confirm('Eliminare questa conversazione?')) return; try { await api(`/api/conversations/${open}`, 'DELETE'); await show(''); void refresh() } catch (e) { setNotice((e as Error).message) } }
  const send = async (question: string) => {
    if (busy || !question.trim()) return
    voice.stop(); setNotice(null); setLive(''); setBusy('Invio la domanda'); setText('')
    const mine: Message = { id: -Date.now(), role: 'UTENTE', title: null, body: question.trim(), sources: [], note: null }
    setMessages((m) => [...m, mine])
    const undo = (why: string) => { setMessages((m) => m.filter((x) => x.id !== mine.id)); setText(question); setNotice(why) }
    let done = false
    try {
      for await (const { event, data } of stream('/api/chat', { conversation: open, text: question })) {
        if (event === 'stato') { setBusy(data as string); setLive('') }
        else if (event === 'testo') setLive((x) => x + (data as { t: string }).t)
        else if (event === 'errore') { done = true; undo((data as { message: string }).message) }
        else if (event === 'fine') { const r = data as Reply; done = true; setUsage(r.consumption); if (r.refused) undo(r.body); else { setMessages((m) => [...m, { id: r.id, role: 'APP', title: r.title, body: r.body, sources: r.sources, note: r.note }]); setOpen(r.conversation); void refresh() } }
      }
      if (!done) undo('La risposta si è interrotta. Riprova.')
    } catch (e) { undo((e as Error).message) } finally { setBusy(null); setLive('') }
  }
  const key = (e: KeyboardEvent) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(text) } }
  return (<>
    {list.length > 0 && <div className="d-flex flex-wrap gap-2 mb-3"><select className="form-select history" aria-label="Conversazioni" value={open ?? ''} onChange={(e) => void show(e.target.value)}><option value="">Nuova conversazione</option>{list.map((c) => <option key={c.id} value={c.id}>{c.updated} · {c.title}</option>)}</select>{open && <button type="button" className="btn" onClick={() => void remove()}>Elimina</button>}</div>}
    {messages.length === 0 && !busy && <><p>Le risposte si basano sui testi dell'app e indicano i brani usati. Per i numeri rimandano agli strumenti. Il modello può sbagliare: controlla le fonti.</p><ul className="examples">{examples.map((x) => <li key={x}><button type="button" className="link-like" onClick={() => setText(x)}>{x}</button></li>)}</ul></>}
    <div aria-live="polite">{messages.map((m) => (m.role === 'UTENTE' ? <p key={m.id} className="mine">{m.body}</p> : <Answer key={m.id} m={m} />))}
      {busy && <p className="text-secondary"><span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />{busy}</p>}{clean(live) && <article className="card mb-3"><div className="card-body reading"><Text anchor="viva">{clean(live)}</Text></div></article>}</div>
    {notice && <div className="alert alert-warning" role="alert">{notice}</div>}<div ref={end} />
    <textarea className="form-control" rows={2} maxLength={1000} placeholder="Fai una domanda sul vento" aria-label="Domanda" value={text + (voice.interim ? ` ${voice.interim}` : '')} onChange={(e) => setText(e.target.value)} onKeyDown={key} />
    <div className="d-flex flex-wrap gap-2 align-items-center mt-2">{voice.supported && <button type="button" className={`btn${voice.listening ? ' btn-danger' : ''}`} title="In Chrome ed Edge l'audio passa dal servizio di riconoscimento del browser" onClick={voice.listening ? voice.stop : voice.start}>{voice.listening ? 'Ferma' : 'Detta'}</button>}
      {usage && <span className="text-secondary">Domande di oggi: {usage.todayRequests} su {usage.dayMaxRequests}. Settimana: {eur(usage.weekEur)} € su {eur(usage.weekMaxEur)} €</span>}<button type="button" className="btn btn-primary ms-auto" disabled={!!busy || !text.trim()} onClick={() => void send(text)}>Invia</button></div>
    {voice.error && <p className="text-danger mt-2 mb-0">{voice.error}</p>}</>)
}
