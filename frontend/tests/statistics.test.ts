import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { archiveUrl, forecastUrl, nearestHour, periodOf, toHours, toSeries } from '../src/data/openmeteo.ts'
import { MAX_FAVORITES, PLACES, withFavorite, withoutFavorite } from '../src/data/places.ts'
import { BEAUFORT, beaufort } from '../src/engine/beaufort.ts'
import { join, readSensor, sensorUrl, toStations } from '../src/data/arpa.ts'
import { asSeries, compare, hourly, toUtc, type Sample } from '../src/engine/compare.ts'
import { guessColumns, parseCsv, parseTime, seriesFromCsv } from '../src/engine/csv.ts'
import { sectorOf } from '../src/engine/rose.ts'
import { SPRAY, airDensity, apparentWind, atHeight, bearingTo, destination, downwind, foehn, geostrophic, logProfile, orientations, pointOfSail, runwayWind, sailing, spotOk, sprayHour, usability, ventilation, windEnergy, windbreak } from '../src/engine/tools.ts'
import { ALL, circular, circularOf, gamma, resolutionOf, rose, select, share, weibull, type WindSeries } from '../src/engine/wind.ts'

const ref = JSON.parse(readFileSync(new URL('./riferimenti.json', import.meta.url), 'utf8'))
const near = (a: number, b: number, tol: number, what = '') => assert.ok(Math.abs(a - b) <= tol, `${what}: atteso ${b}, ottenuto ${a}`)
const make = (dir: number[], v: number[], month?: number[], hour?: number[]): WindSeries => ({ name: 'x', lat: 45, lon: 10, elevation: 0, source: '', from: '', to: '', n: v.length, month: Uint8Array.from(month ?? v.map(() => 1)), hour: Uint8Array.from(hour ?? v.map(() => 0)), dir: Float32Array.from(dir), v10: Float32Array.from(v), v100: null, clock: 'solare' })
const S = make(ref.d, ref.v, ref.month, ref.hour)

test('rosa statistica: uguale al calcolo in Python, somma 100%', () => {
  const r = rose(S); assert.equal(r.calm, ref.calm)
  r.counts.forEach((row, i) => row.forEach((x, k) => near(x, ref.rose[i][k], 0.02, `settore ${i} classe ${k}`)))
  near(r.counts.flat().reduce((a, b) => a + b, 0) + r.calm, S.n, 1e-6, 'totale'); near(r.counts.reduce((a, _, i) => a + share(r, i), 0) + r.calm / r.total, 1, 1e-9, 'quote')
})
test('direzioni ogni 10 gradi: un vento uniforme resta uniforme', () => {
  const d = Array.from({ length: 36 }, (_, i) => i * 10), r = rose(make(d, d.map(() => 3))); assert.equal(resolutionOf(Float32Array.from(d)), 10)
  for (let i = 0; i < 16; i++) near(share(r, i), 1 / 16, 1e-9, `settore ${i}`)
})
test('statistica circolare come numpy', () => {
  const c = circular(S); near(c.mean, ref.mean, 1e-3, 'media'); near(c.R, ref.R, 1e-6, 'R'); near(c.sd, ref.sd, 1e-3, 'sd'); near(c.vector, ref.vector, 1e-5, 'vettore'); near(c.vectorDir, ref.vectorDir, 1e-3, 'direzione')
  near(circularOf([350, 10]).mean % 360, 0, 1e-9); assert.ok(circularOf([0, 90, 180, 270]).R < 1e-12); assert.ok(circularOf([0, 90, 180, 270]).p > 0.9); assert.ok(c.p < 1e-6)
})
test('Weibull come scipy, media e cubo dalla funzione gamma', () => {
  const w = weibull(S.v10)!; near(w.k, ref.k, 2e-3, 'k'); near(w.c, ref.c, 2e-3, 'c'); near(w.c * gamma(1 + 1 / w.k), ref.wmean, 3e-3, 'media'); near(w.c ** 3 * gamma(1 + 3 / w.k), ref.wcube, 0.5, 'cubo'); near(gamma(5), 24, 1e-9)
})
test('energia, ventilazione, pista, sottovento come numpy', () => {
  const rho = airDensity(300), t = { diameter: 90, rated: 2000, cp: 0.42, cutIn: 3, cutOut: 25, losses: 0.1 }, e = windEnergy(S, atHeight(S, 80, 0.1), t, rho, sectorOf)
  near(e.annual / ref.energy, 1, 1e-4, 'energia'); near(e.bySector.reduce((a, b) => a + b, 0), 1, 1e-9)
  const room = { facade: 200, area: 1.5, volume: 60, height: 6, terrain: 'periferia' as const }, q = ventilation(S, room, 20); near(q.ok, ref.achOk, 1e-3, 'ore'); near([...q.rates].sort((a, b) => a - b)[1500], ref.ach, 0.05, 'mediana')
  near(orientations(S, room, 20)[2].ok, q.ok, 1e-9, 'facciata opposta'); near(usability(S, 137, 5.14), ref.usability, 1e-3, 'pista'); near(usability(S, 317, 5.14), ref.usability, 1e-3, 'pista opposta'); near(downwind(S, 70, 15).share, ref.downwind, 1e-3, 'sottovento')
})
test('casi noti: densità, profilo, geostrofico', () => {
  near(airDensity(0), 1.225, 1e-9); near(airDensity(1000), 1.112, 1e-3); near(logProfile(5, 10, 100, 0.1), 7.5, 1e-9); near(geostrophic(1, 45), 7.9, 0.05); near(geostrophic(2, 45), 2 * geostrophic(1, 45), 1e-9)
})
test('vento sulla pista: traverso e frontale', () => { const a = runwayWind(90, 120, 20); near(a.cross, 10, 1e-9); near(a.head, 17.3205, 1e-4); near(runwayWind(90, 60, 20).cross, -10, 1e-9); near(runwayWind(350, 10, 10).cross, 3.4202, 1e-4); assert.ok(runwayWind(90, 270, 5).head < 0) })
test('vela: vento apparente e andature', () => {
  const a = apparentWind(10, 90, 6); near(a.speed, 11.6619, 1e-4); near(a.angle, 59.036, 1e-3); near(apparentWind(10, 180, 6).speed, 4, 1e-9); assert.equal(pointOfSail(90), 'traverso'); assert.equal(pointOfSail(180), 'poppa')
  const s = sailing(S, 30); near(Object.values(s.points).reduce((x, y) => x + y, 0) + s.calm, 1, 1e-9)
})
test('geografia: andata e ritorno', () => { const [la, lo] = destination(45, 10, 60, 12), b = bearingTo(45, 10, la, lo); near(b.km, 12, 1e-6); near(b.bearing, 60, 1e-6) })
test('frangivento perpendicolare al vento forte', () => { const w = windbreak(make([45, 45, 46, 200], [8, 9, 8, 1]), 5, 8, 200); near(w.axis, 135, 0.1); near(w.strong, 0.75, 1e-9); assert.equal(w.rows, 3); assert.equal(w.protectedDepth, 80) })
test('trattamenti: soglie e direzione dell\'area sensibile', () => {
  const h = { v: 2, gust: 4, dir: 270, t: 18, rh: 65, rain: 0 }; assert.equal(sprayHour(h, SPRAY, null).verdict, 'adatta'); assert.equal(sprayHour(h, SPRAY, 90).verdict, 'da evitare'); assert.equal(sprayHour(h, SPRAY, 270).verdict, 'adatta')
  assert.equal(sprayHour({ ...h, v: 4 }, SPRAY, null).verdict, 'da evitare'); assert.equal(sprayHour({ ...h, v: 0.5 }, SPRAY, null).verdict, 'con cautela'); assert.equal(sprayHour({ ...h, t: 30 }, SPRAY, null).verdict, 'con cautela')
})
test('spot: vento dal mare o da terra', () => { const s = { facing: 270, from: 120, to: 180, min: 2, max: 8 }; assert.ok(spotOk(90, 5, s)); assert.ok(!spotOk(270, 5, s)); assert.ok(!spotOk(90, 9, s)) })
test('föhn: secco senza condensa, più caldo dopo la pioggia', () => { near(foehn(15, 5, 1000).gain, 0, 0.05); const f = foehn(15, 80, 3000); assert.ok(f.gain > 5 && f.gain < 15, `${f.gain}`); assert.ok(f.rh < 40); assert.ok(f.base! > 200 && f.base! < 700, `${f.base}`) })
test('filtri: stagione e fascia oraria che passa la mezzanotte', () => {
  const x = make([0, 0, 0], [1, 1, 1], [1, 7, 7], [23, 23, 12]); assert.equal(select(x, { months: [7], hours: [21, 6] }).n, 1); assert.equal(select(x, ALL).n, 3); assert.equal(select(x, { months: [], hours: [0, 24] }).n, 3)
})
test('Open-Meteo: indirizzo, periodo, ora solare, buchi', () => {
  assert.deepEqual(periodOf(1, new Date('2026-12-26T10:00:00Z')), ['2025-12-21', '2026-12-20']); assert.match(archiveUrl({ name: 'M', lat: 45, lon: 10 }, 5, 'era5'), /models=era5/)
  const t = Date.UTC(2025, 6, 1, 12) / 1000, s = toSeries({ elevation: 20, hourly: { time: [t, t + 3600, t + 7200], wind_speed_10m: [2, null, 3], wind_direction_10m: [360, 10, null], wind_speed_100m: [4, 5, 6] } }, { name: 'M', lat: 45, lon: 15 }, 'migliore')
  assert.equal(s.n, 2); assert.equal(s.hour[0], 13); assert.equal(s.month[0], 7); assert.equal(s.dir[0], 0); assert.ok(Number.isNaN(s.dir[1])); assert.equal(s.v100![1], 6)
})
test('CSV: separatori, virgola decimale, date italiane, righe sbagliate', () => {
  const t = parseCsv('Data;Ora;Direzione vento;Velocità vento\n01/07/2025;14:00;225;3,6\n02/07/2025;15:00;999;7,2\nerrata;;;\n'), c = guessColumns(t.header); assert.deepEqual(c, { time: 0, time2: 1, dir: 2, speed: 3 })
  const { series: s, skipped } = seriesFromCsv(t, c, 'km/h', 'x', 45, 10); assert.equal(skipped, 1); assert.equal(s.n, 2); near(s.v10[0], 1, 1e-6); assert.equal(s.hour[0], 14); assert.equal(s.month[0], 7); assert.ok(Number.isNaN(s.dir[1])); assert.equal(s.from, '2025-07-01')
  assert.deepEqual(parseTime('2025-12-31T23:00'), { month: 12, hour: 23, day: '2025-12-31', at: Date.UTC(2025, 11, 31, 23) }); assert.equal(parseTime('ciao'), null); assert.equal(parseCsv('aa,bb\n"1,5",2').rows[0][0], '1,5')
})
test('previsione: ora locale del luogo anche se il dispositivo sta in un altro fuso', () => {
  // Tokyo: le 00:00 locali del 27 sono le 15:00 UTC del 26
  const t = Date.UTC(2026, 11, 26, 15) / 1000, one = [1, 1, 1], h = toHours({ utc_offset_seconds: 32400, hourly: { time: [t, t + 3600, t + 7200], wind_speed_10m: [2, null, 4], wind_gusts_10m: [null, 1, 6], wind_direction_10m: [10, 20, 30], temperature_2m: one, relative_humidity_2m: one, precipitation: [null, 0, 0] } })
  assert.equal(h.length, 2); assert.equal(h[0].time, '2026-12-27T00:00'); assert.equal(h[0].at, t * 1000); assert.equal(h[0].gust, null); assert.equal(h[0].rain, 0)
  assert.equal(nearestHour(h, (t + 3500) * 1000), 0); assert.equal(nearestHour(h, (t + 3700) * 1000), 1); assert.match(forecastUrl(PLACES[0]), /timeformat=unixtime/)
})
test('scala Beaufort: ogni estremo della tabella nel suo grado', () => {
  const low = [0, 0.3, 1.6, 3.4, 5.5, 8, 10.8, 13.9, 17.2, 20.8, 24.5, 28.5, 32.7], high = [0.2, 1.5, 3.3, 5.4, 7.9, 10.7, 13.8, 17.1, 20.7, 24.4, 28.4, 32.6, 60]
  assert.equal(BEAUFORT.length, 13); low.forEach((v, i) => { assert.equal(beaufort(v).force, i); assert.equal(beaufort(high[i]).force, i) })
})
test('preferiti: aggiunta, nuovo nome, doppioni, limite', () => {
  const casa = { ...PLACES[0], name: ' Casa ' }, one = withFavorite([], casa); assert.deepEqual(one.map((p) => p.name), ['Casa'])
  assert.deepEqual(withFavorite(one, { ...casa, name: 'Ufficio' }).map((p) => p.name), ['Ufficio']); assert.equal(withFavorite(one, { ...casa, name: '  ' }), one); assert.equal(withoutFavorite(one, PLACES[0]).length, 0)
  let many = one; for (let i = 0; i < 30; i++) many = withFavorite(many, { name: `p${i}`, lat: i, lon: 0 }); assert.equal(many.length, MAX_FAVORITES)
})
const H = 36e5, T0 = Date.UTC(2026, 6, 1)
test('misure ogni 10 minuti: finestra centrata, media vettoriale, ore incomplete scartate', () => {
  // valori da -20 a +30 minuti attorno alle 12, direzioni a cavallo del nord
  const at = T0 + 12 * H, raw = [-20, -10, 0, 10, 20, 30].map((m, i): Sample => ({ at: at + m * 6e4, v: i + 1, dir: i % 2 ? 350 : 10 })), more = [40, 50].map((m): Sample => ({ at: at + m * 6e4, v: 9, dir: 90 }))
  const h = hourly([...more, ...raw]); assert.equal(h.length, 1); assert.equal(h[0].at, at); near(h[0].v, 3.5, 1e-9); assert.ok(h[0].dir > 350 || h[0].dir < 10)
  assert.ok(Number.isNaN(hourly(raw.map((r) => ({ ...r, dir: NaN })))[0].dir)); const one = hourly([{ at, v: 2, dir: 90 }, { at: at + H, v: 3, dir: 180 }]); assert.equal(one.length, 2); near(one[1].dir, 180, 1e-9)
})
test('confronto: scarto, rotazione, energia, correlazione come numpy', () => {
  const c0 = ref.confronto, S = c0.s.map((v: number, i: number): Sample => ({ at: T0 + i * H, v, dir: c0.ds[i] })), M = c0.m.map((v: number, i: number): Sample => ({ at: T0 + i * H, v, dir: c0.dm[i] })), c = compare(M, S, 10)!
  for (const k of ['bias', 'mae', 'rmse', 'r', 'cube', 'turn', 'turnAbs', 'within30'] as const) near(c[k], c0[k], 1e-6, k)
  assert.equal(c.turns, c0.turns); assert.equal(c.months.reduce((a, m) => a + m.n, 0), c.n); assert.equal(compare(M.slice(0, 5), S, 10), null); assert.equal(asSeries(S, 'x', 45, 15, '').hour[0], 1)
})
test('ARPA: ora solare in UTC, stati, codici speciali, stazioni complete', () => {
  const v = readSensor('"data","valore","stato"\n"2026-07-01T01:00:00.000","2.50","VA"\n"2026-07-01T01:10:00.000","3","NA"\n"2026-07-01T01:20:00.000","-9999","VA"\n"2026-07-01T01:30:00.000","1","VV"\n'), d = readSensor('h\n"2026-07-01T01:00:00.000","360","VA"\n"2026-07-01T01:30:00.000","777","VA"\n')
  assert.equal(v.size, 3); assert.ok(v.has(T0)); const s = join(v, d); assert.equal(s.length, 2); assert.equal(s[0].dir, 0); assert.ok(Number.isNaN(s[1].dir))
  const row = { idstazione: '166', nomestazione: 'Lunetta', lat: '45.1', lng: '10.8' }; assert.deepEqual(toStations([{ ...row, idsensore: '1', tipologia: 'Velocità Vento' }, { ...row, idsensore: '2', tipologia: 'Direzione Vento' }, { ...row, idstazione: '9', idsensore: '3', tipologia: 'Velocità Vento' }]).map((x) => [x.speed, x.dir]), [['1', '2']])
  assert.match(decodeURIComponent(sensorUrl('14327')), /idsensore='14327' AND idoperatore='1'/)
})
test('orari del file: solare, UTC, ora legale', () => {
  const noon = Date.UTC(2026, 6, 1, 12), winter = Date.UTC(2026, 0, 1, 12); assert.equal(toUtc(noon, 'utc'), noon); assert.equal(toUtc(noon, 'solare'), noon - H); assert.equal(toUtc(noon, 'ufficiale'), noon - 2 * H); assert.equal(toUtc(winter, 'ufficiale'), winter - H)
  assert.equal(toUtc(Date.UTC(2026, 2, 29, 1, 50), 'ufficiale'), Date.UTC(2026, 2, 29, 0, 50)); assert.equal(toUtc(Date.UTC(2026, 2, 29, 3, 0), 'ufficiale'), Date.UTC(2026, 2, 29, 1, 0))
})
