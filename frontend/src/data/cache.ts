import type { WindSeries } from '../engine/wind.ts'

// Le serie scaricate restano nel browser (IndexedDB): si rivedono senza rete e non si riscaricano ogni volta.
const open = () => new Promise<IDBDatabase>((ok, no) => {
  const r = indexedDB.open('rosa-venti', 1)
  r.onupgradeneeded = () => r.result.createObjectStore('serie')
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error)
})
const run = async <T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>) => {
  const db = await open()
  try { return await new Promise<T>((ok, no) => { const r = f(db.transaction('serie', mode).objectStore('serie')); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) }) } finally { db.close() }
}
interface Saved { when: number; series: WindSeries }
export const readSeries = (key: string) => run<Saved | undefined>('readonly', (s) => s.get(key)).catch(() => undefined)
export const saveSeries = (key: string, series: WindSeries) => run('readwrite', (s) => s.put({ when: Date.now(), series } satisfies Saved, key)).catch(() => undefined)
export const clearSeries = () => run('readwrite', (s) => s.clear())
