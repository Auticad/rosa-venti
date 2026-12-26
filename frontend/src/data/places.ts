export interface Place { name: string; lat: number; lon: number }

/** Le sei citta' scelte per i confronti. La ricerca libera nel mondo arriva con i dati del vento (F2). */
export const PLACES: Place[] = [
  { name: 'Mantova', lat: 45.156, lon: 10.791 },
  { name: 'Trieste', lat: 45.65, lon: 13.77 },
  { name: 'Genova', lat: 44.407, lon: 8.934 },
  { name: 'Cagliari', lat: 39.215, lon: 9.11 },
  { name: 'Palermo', lat: 38.116, lon: 13.361 },
  { name: 'Bolzano', lat: 46.498, lon: 11.354 },
]
export const samePlace = (a: Place, b: Place) => Math.abs(a.lat - b.lat) < 0.005 && Math.abs(a.lon - b.lon) < 0.005
export const fileOf = (p: Place) => `${p.name.toLowerCase()}.json`
