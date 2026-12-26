// npm run indice: esporta i brani per la chat del backend. Da ripetere dopo ogni modifica ai testi.
import { writeFileSync } from 'node:fs'
import { PASSAGES } from '../src/data/passages.ts'

writeFileSync(new URL('../../backend/src/main/resources/content/brani.json', import.meta.url), JSON.stringify(PASSAGES, null, 1) + '\n')
console.log(`${PASSAGES.length} brani esportati`)
