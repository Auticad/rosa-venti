import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import katex from 'katex'
import { CHAPTERS } from '../src/data/chapters.ts'
import { PASSAGES } from '../src/data/passages.ts'
import { QUIZ } from '../src/data/quiz.ts'
import { TOOLS } from '../src/data/tools.ts'
import { WINDS } from '../src/data/winds.ts'
import { buildIndex } from '../src/engine/search.ts'

const content = new URL('../../backend/src/main/resources/content/', import.meta.url)
test('ogni formula si legge', () => {
  let n = 0
  for (const p of PASSAGES) { for (const m of p.body.matchAll(/\$\$([\s\S]+?)\$\$|\$([^$\n]+)\$/g)) { n++; try { katex.renderToString(m[1] ?? m[2], { throwOnError: true, strict: 'ignore' }) } catch (e) { assert.fail(`${p.key}: ${m[0]} ${(e as Error).message}`) } } assert.equal((p.body.match(/\$/g) ?? []).length % 2, 0, `${p.key}: $ spaiato`) }
  assert.ok(n > 100, `${n} formule`)
})
test('capitoli e strumenti completi, con fonti', () => { for (const c of CHAPTERS) { assert.ok(c.sections.length >= 3 && c.exercises.length >= 2 && c.sources.length, c.slug) } for (const t of TOOLS) assert.ok(t.method.length > 200 && t.limits.length > 80 && t.sources.length, t.slug) })
test('quiz: opzioni diverse, spiegazione, collegamento a una pagina che esiste', () => {
  const pages = new Set([...WINDS.map((w) => `/venti/${w.slug}`), ...CHAPTERS.map((c) => `/studio/${c.slug}`), ...TOOLS.map((t) => `/strumenti/${t.slug}`)])
  assert.ok(QUIZ.length >= 50, `${QUIZ.length}`); assert.equal(new Set(QUIZ.map((q) => q.q)).size, QUIZ.length)
  for (const q of QUIZ) { assert.equal(new Set(q.options).size, 4, q.q); assert.ok(q.why.length > 10, q.q); assert.ok(pages.has(q.link), q.link) }
})
test('i brani del backend sono aggiornati (npm run indice)', () => assert.deepEqual(JSON.parse(readFileSync(new URL('brani.json', content), 'utf8')), JSON.parse(JSON.stringify(PASSAGES))))
test('ricerca: il brano giusto fra i primi 5 in almeno l\'85% delle prove', () => {
  const search = buildIndex(PASSAGES), suite: [string, string][] = JSON.parse(readFileSync(new URL('prove.json', content), 'utf8')).ricerca
  const misses = suite.filter(([q, want]) => !search(q, 5).some((h) => h.passage.key.startsWith(want)))
  console.log(`ricerca: ${suite.length - misses.length} su ${suite.length}`, misses.map((m) => m[0])); assert.ok(misses.length / suite.length <= 0.15)
})
