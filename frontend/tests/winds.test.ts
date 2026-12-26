import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ROSE, SOURCES, WINDS, searchWinds } from '../src/data/winds.ts'

test('sedici venti, uno per settore, con indirizzi unici', () => {
  assert.equal(ROSE.length, 16); ROSE.forEach((w, i) => assert.equal(w?.sector, i))
  assert.equal(new Set(WINDS.map((w) => w.slug)).size, WINDS.length)
  assert.deepEqual(ROSE.filter((_, i) => i % 2 === 0).map((w) => w.name), ['Tramontana', 'Grecale', 'Levante', 'Scirocco', 'Ostro', 'Libeccio', 'Ponente', 'Maestrale'])
})
test('ogni scheda e\' completa e ha almeno una fonte', () => {
  for (const w of WINDS) { for (const k of ['brief', 'origin', 'character', 'season', 'zones'] as const) assert.ok(w[k].length > 5, `${w.slug}: ${k}`); assert.ok(w.sources.length > 0); for (const s of w.sources) assert.match(SOURCES[s][1], /^https:/) }
})
test('ricerca per nome, sigla, concetto, senza accenti', () => {
  assert.deepEqual(searchWinds('fohn').map((w) => w.slug)[0], 'fohn'); assert.ok(searchWinds('SO').some((w) => w.slug === 'libeccio')); assert.ok(searchWinds('sardegna freddo').some((w) => w.slug === 'maestrale'))
  assert.equal(searchWinds('').length, WINDS.length); assert.equal(searchWinds('monsone').length, 0)
})
