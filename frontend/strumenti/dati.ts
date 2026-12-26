// npm run dati: scarica cinque anni di vento per le sei citta' di confronto in public/dati/.
// Lo esegue GitHub a ogni pubblicazione; senza questi file l'app scarica gli stessi dati da sola.
import { mkdirSync, writeFileSync } from 'node:fs'
import { archiveUrl, type Archive } from '../src/data/openmeteo.ts'
import { PLACES, fileOf } from '../src/data/places.ts'

const out = new URL('../public/dati/', import.meta.url)
mkdirSync(out, { recursive: true })
for (const [i, p] of PLACES.entries()) {
  // cinque anni valgono circa 130 richieste e il limite e' 600 al minuto
  if (i > 0 && i % 4 === 0) await new Promise((r) => setTimeout(r, 65_000))
  const r = await fetch(archiveUrl(p, 5, 'migliore'))
  if (!r.ok) throw new Error(`${p.name}: errore ${r.status} ${await r.text()}`)
  const { elevation, hourly } = (await r.json()) as Archive
  writeFileSync(new URL(fileOf(p), out), JSON.stringify({ elevation, hourly }))
  console.log(`${p.name}: ${hourly.time.length} ore`)
}
