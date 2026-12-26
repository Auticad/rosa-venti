export interface Place { name: string; lat: number; lon: number }

/** Le sei citta' scelte per i confronti. */
export const PLACES: Place[] = [
  { name: 'Mantova', lat: 45.156, lon: 10.791 },
  { name: 'Trieste', lat: 45.65, lon: 13.77 },
  { name: 'Genova', lat: 44.407, lon: 8.934 },
  { name: 'Cagliari', lat: 39.215, lon: 9.11 },
  { name: 'Palermo', lat: 38.116, lon: 13.361 },
  { name: 'Bolzano', lat: 46.498, lon: 11.354 },
]
/** Luoghi salvati su questo dispositivo, al massimo venti. */
export const MAX_FAVORITES = 20
/** Aggiunge o rinomina: due preferiti non possono avere lo stesso punto. */
export const withFavorite = (list: Place[], p: Place) => { const name = p.name.trim().slice(0, 40); return !name ? list : list.some((q) => samePlace(q, p)) ? list.map((q) => (samePlace(q, p) ? { ...q, name } : q)) : [...list, { ...p, name }].slice(0, MAX_FAVORITES) }
export const withoutFavorite = (list: Place[], p: Place) => list.filter((q) => !samePlace(q, p))
export const samePlace = (a: Place, b: Place) => Math.abs(a.lat - b.lat) < 0.005 && Math.abs(a.lon - b.lon) < 0.005
export const fileOf = (p: Place) => `${p.name.toLowerCase()}.json`
