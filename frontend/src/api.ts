// Chiamate al backend locale. L'intestazione X-Rosa-Venti impedisce ad altri siti aperti nel browser di usare la chat:
// un'intestazione propria obbliga il browser a chiedere il permesso, che il server non concede.
const HEADERS = { 'X-Rosa-Venti': '1' }
async function errorOf(r: Response) { const b = await r.json().catch(() => null); return new Error(typeof b?.message === 'string' ? b.message : `Il servizio locale non risponde (errore ${r.status}). Controlla che Docker sia acceso.`) }
export async function api<T>(path: string, method = 'GET'): Promise<T> {
  const r = await fetch(path, { method, headers: HEADERS })
  if (!r.ok) throw await errorOf(r)
  return (r.status === 204 ? undefined : await r.json()) as T
}
/** Legge gli eventi della chat man mano che arrivano. */
export async function* stream(path: string, body: unknown): AsyncGenerator<{ event: string; data: unknown }> {
  const r = await fetch(path, { method: 'POST', headers: { ...HEADERS, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  if (!r.ok || !r.body) throw await errorOf(r)
  const reader = r.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) return
    buffer += value.replace(/\r/g, '')
    for (let end = buffer.indexOf('\n\n'); end >= 0; end = buffer.indexOf('\n\n')) {
      const lines = buffer.slice(0, end).split('\n'); buffer = buffer.slice(end + 2)
      const data = lines.filter((l) => l.startsWith('data:')).map((l) => l.slice(5)).join('\n')
      if (data) yield { event: lines.find((l) => l.startsWith('event:'))?.slice(6).trim() ?? 'message', data: JSON.parse(data) }
    }
  }
}
export interface Ref { n: number; kind: string; heading: string; text: string; link: string; sources: { title: string; url: string | null }[] }
export interface Consumption { weekEur: number; weekMaxEur: number; todayRequests: number; dayMaxRequests: number }
export interface Message { id: number; role: 'UTENTE' | 'APP'; title: string | null; body: string; sources: Ref[]; note: string | null }
export interface Reply { id: number; conversation: string | null; title: string; body: string; sources: Ref[]; note: string | null; refused: boolean; consumption: Consumption }
export interface Item { id: string; title: string; updated: string }
export interface Status { postgres: string; pgvector: string; chatProvider: string; chatModel: string; anthropicKey: boolean; openaiKey: boolean; passages: number; embedded: number; consumption: Consumption }
export interface Report { name: string; method: string; passed: number; total: number; target: number; misses: { input: string; expected: string; got: string }[] }
