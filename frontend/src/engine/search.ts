import type { Passage } from '../data/passages.ts'

// Ricerca per parole (BM25) sul dispositivo: nessuna rete e nessun costo.

const STOP = new Set('a ad al alla alle allo ai agli che chi ci come con cosa cui da dal dalla dalle dello dei degli del della delle di dove e ed era fa fra gli ha hai ho i il in io la le lo ma mi nei nel nella nelle no non o per perche piu puo quale quali quando quanto quanta quanti questa questo se si sono su sul sulla sui tra tu un una uno vento venti the qual cos dell all nell sull l d un mio devo deve serve'.split(' '))
const SYN: Record<string, string> = { aereo: 'aviazione', aeroporto: 'aviazione', atterraggio: 'pista', atterrare: 'pista', decollo: 'pista', barca: 'vela', nord: 'nord', siepe: 'frangivento', siepi: 'frangivento', alberi: 'barriera', pesticidi: 'trattamenti', fitosanitari: 'trattamenti', diserbo: 'trattamenti', pala: 'turbina', pale: 'turbina', eolico: 'eolica', finestre: 'aperture', finestra: 'apertura', casa: 'edificio', smog: 'inquinamento', odori: 'odori', puzza: 'odori', garbino: 'garbino', favonio: 'fohn', foehn: 'fohn', phon: 'fohn', altezza: 'quota', altitudine: 'quota', surf: 'spot', kite: 'spot', kitesurf: 'spot', parapendio: 'spot' }

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
/** Radice grezza: toglie le desinenze piu' comuni e taglia le parole lunghe. */
const stem = (w: string) => (w.length > 5 ? w.replace(/(zioni|zione|menti|mento|mente|ita|iche|ici|ica|ico|are|ere|ire|ando|endo|ato|ata|ati|ate)$/, '') : w).replace(/[aeio]$/, '').slice(0, 8)
export function terms(text: string, query = false): string[] {
  const words = plain(text.replace(/\$\$?[^$]+\$\$?/g, ' ')).split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !STOP.has(w))
  return (query ? words.flatMap((w) => (SYN[w] && SYN[w] !== w ? [w, SYN[w]] : [w])) : words).map(stem).filter((w) => w.length > 1)
}

export interface Hit { passage: Passage; score: number; found: number }
export function buildIndex(passages: Passage[]) {
  const docs = passages.map((p) => { const tf = new Map<string, number>(); let len = 0; const add = (t: string, w: number) => { for (const x of terms(t)) { tf.set(x, (tf.get(x) ?? 0) + w); len += w } }; add(p.heading, 3); add(p.body, 1); return { p, tf, len } })
  const avg = docs.reduce((a, d) => a + d.len, 0) / docs.length, df = new Map<string, number>()
  for (const d of docs) for (const t of d.tf.keys()) df.set(t, (df.get(t) ?? 0) + 1)
  return (query: string, limit = 8): Hit[] => {
    const q = [...new Set(terms(query, true))]
    return docs.map(({ p, tf, len }) => {
      let score = 0, found = 0
      for (const t of q) { const f = tf.get(t); if (!f) continue; found++; score += Math.log(1 + (docs.length - df.get(t)! + 0.5) / (df.get(t)! + 0.5)) * (f * 2.2) / (f + 1.2 * (0.3 + (0.7 * len) / avg)) }
      return { passage: p, score: p.kind === 'ESERCIZIO' ? score * 0.7 : score, found }
    }).filter((h) => h.score > 0).sort((a, b) => b.score - a.score).slice(0, limit)
  }
}
