import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { azimuthOf, blend, dirOf, fromDevice, fromLook, headingOf, horizon, postureOf, project, turn, unproject, type Basis } from '../src/engine/aim.ts'
import { declinationAt, decimalYear, magneticField } from '../src/engine/magnetic.ts'
import { angleDiff, cross, dot, len, norm360 } from '../src/engine/math.ts'
import { NorthTracker, type Reading } from '../src/engine/north.ts'
import { ABBR, degreesOf, sectorOf, towards, wholeDegrees } from '../src/engine/rose.ts'

const close = (a: number, b: number, tol = 1e-6, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} atteso ${b}, ottenuto ${a}`)
const closeV = (a: number[], b: number[]) => a.forEach((v, i) => close(v, b[i], 1e-9))
const closeAz = (a: number, b: number, tol = 1e-6) => assert.ok(Math.abs(angleDiff(a, b)) <= tol, `atteso ${b}°, ottenuto ${a}°`)

test('angoli: 350° e 10° distano 20°, non 340°', () => {
  close(angleDiff(350, 10), 20); close(angleDiff(10, 350), -20); close(norm360(-90), 270); close(norm360(720), 0)
})

test('settori: i 16 centri e i bordi cadono dove devono', () => {
  for (let i = 0; i < 16; i++) assert.equal(sectorOf(degreesOf(i)), i)
  assert.equal(ABBR[sectorOf(349)], 'N'); assert.equal(ABBR[sectorOf(348)], 'NNO'); assert.equal(ABBR[sectorOf(11.24)], 'N'); assert.equal(ABBR[sectorOf(11.25)], 'NNE')
  assert.equal(ABBR[sectorOf(359.99)], 'N'); assert.equal(ABBR[sectorOf(-45)], 'NO'); assert.equal(wholeDegrees(359.7), 0)
})

test('un vento va dalla parte opposta a quella da cui viene', () => { assert.equal(towards(315), 135); assert.equal(towards(0), 180); assert.equal(towards(225), 45) })

test('telefono sul tavolo con il bordo alto a nord, est, sud, ovest', () => {
  for (const [alpha, az] of [[0, 0], [270, 90], [180, 180], [90, 270]]) {
    const b = fromDevice(alpha, 0, 0); closeV(b.f, [0, 0, -1]); assert.equal(postureOf(b, 'alzato'), 'piano'); closeAz(headingOf(b, 'piano'), az)
  }
})

test('telefono in piedi: conta dove guarda il retro', () => {
  for (const [alpha, az] of [[0, 0], [270, 90], [180, 180], [90, 270]]) { const b = fromDevice(alpha, 90, 0); assert.equal(postureOf(b, 'piano'), 'alzato'); closeAz(headingOf(b, 'alzato'), az) }
})

test('alzando il telefono senza girarsi la direzione non salta', () => {
  for (let beta = 5; beta <= 85; beta += 5) { const b = fromDevice(300, beta, 0); closeAz(headingOf(b, 'piano'), 60); closeAz(headingOf(b, 'alzato'), 60) }
})

test('fra le due soglie la vista resta quella di prima', () => { const b = fromDevice(0, 50, 0); assert.equal(postureOf(b, 'piano'), 'piano'); assert.equal(postureOf(b, 'alzato'), 'alzato') })

test('la base resta ortonormale, anche con lo schermo ruotato', () => {
  for (const [a, b, g, s] of [[10, 20, 30, 0], [200, 100, -40, 90], [333, -70, 80, 270], [45, 179, 5, 180]]) {
    const k = fromDevice(a, b, g, s); for (const v of [k.f, k.r, k.u]) close(len(v), 1, 1e-9); close(dot(k.f, k.u), 0, 1e-9); closeV(cross(k.r, k.f), k.u)
  }
})

test('proiezione e suo inverso', () => {
  const b = turn(fromDevice(33, 80, 12), 7), F = 500
  for (const [x, y] of [[0, 0], [120, -60], [-200, 90]]) { const q = project(b, unproject(b, x, y, F), F)!; close(q[0], x, 1e-6); close(q[1], y, 1e-6) }
  const l = fromLook(0, 0); assert.ok(project(l, dirOf(0, 10), F)![0] > 0, "l'est sta a destra guardando a nord"); assert.equal(project(l, dirOf(0, 180), F), null)
  const h = horizon(fromLook(40, 0), F); assert.ok('at' in h); close(h.at(100), 0, 1e-9); assert.equal(h.below, 1)
  closeAz(azimuthOf(turn(fromLook(10, 30), 25).f), 35); closeAz(azimuthOf(blend(fromLook(350, 0), fromLook(10, 0), 0.5).f), 0)
})

/** Simula un telefono vero: direzione geografica, inclinazione, zero casuale del giroscopio. */
const iphone = (trueAz: number, beta: number, zero: number, decl: number, noise = 0, accuracy = 10): Reading =>
  ({ type: 'deviceorientation', alpha: norm360(zero - trueAz), beta, gamma: 0, absolute: false, webkitCompassHeading: norm360(trueAz - decl + noise), webkitCompassAccuracy: accuracy })

test('iPhone: bussola piu\' declinazione danno il nord geografico, con qualunque zero del giroscopio', () => {
  for (const zero of [0, 77, 200]) for (const az of [0, 45, 133, 312]) { const n = new NorthTracker(), b = n.read(iphone(az, 20, zero, 4), 0, 4)!; assert.ok(n.hasNorth); closeAz(headingOf(b, 'piano'), az) }
})

test('iPhone: con il telefono alzato la bussola sbagliata non sposta la direzione', () => {
  const n = new NorthTracker(); n.read(iphone(90, 10, 50, 4), 0, 4)
  let b: Basis | null = null; for (let k = 0; k < 200; k++) b = n.read(iphone(90, 88, 50, 4, 180), 0, 4)
  closeAz(headingOf(b!, 'alzato'), 90)
})

test('iPhone: il tremolio della bussola viene smorzato', () => {
  const n = new NorthTracker(); let worst = 0; n.read(iphone(90, 10, 50, 4), 0, 4)
  for (let k = 0; k < 400; k++) worst = Math.max(worst, Math.abs(angleDiff(headingOf(n.read(iphone(90, 10, 50, 4, k % 2 ? 8 : -8), 0, 4)!, 'piano'), 90)))
  assert.ok(worst < 1, `scarto ${worst}°`)
})

test('iPhone: bussola non valida, il nord resta ignoto', () => { const n = new NorthTracker(); assert.ok(n.read(iphone(90, 10, 50, 4, 0, -1), 0, 4)); assert.equal(n.hasNorth, false) })

test('Android: vale l\'evento assoluto e quello relativo si ignora', () => {
  const n = new NorthTracker(), b = n.read({ type: 'deviceorientationabsolute', alpha: 270, beta: 0, gamma: 0, absolute: true }, 0, 4)!
  closeAz(headingOf(b, 'piano'), 94); assert.equal(n.read({ type: 'deviceorientation', alpha: 12, beta: 0, gamma: 0, absolute: false }, 0, 4), null)
})

test('campo magnetico: tutti i valori di prova pubblicati da NOAA per il WMM2025', () => {
  const rows: number[][] = JSON.parse(readFileSync(new URL('./wmm2025-noaa.json', import.meta.url), 'utf8')); assert.ok(rows.length >= 100)
  for (const [year, h, lat, lon, x, y, z, d] of rows) {
    const f = magneticField(lat, lon, h, year), at = `${year} ${lat} ${lon}`
    close(f.north, x, 0.11, at); close(f.east, y, 0.11, at); close(f.down, z, 0.11, at); assert.ok(Math.abs(angleDiff(f.declination, d)) <= 0.006, `${at}: ${f.declination} contro ${d}`)
  }
})

test('Mantova, dicembre 2026: declinazione di circa 4° est (confronto con pygeomag: 4,023°)', () => {
  close(declinationAt(45.156, 10.791, new Date('2026-12-26T12:00:00Z')), 4.023, 0.01); close(decimalYear(new Date('2026-01-01T00:00:00Z')), 2026)
})
