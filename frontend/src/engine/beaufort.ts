/** Scala Beaufort (MeteoSvizzera, tabella 2023): estremo superiore di ogni grado in m/s. */
export const BEAUFORT: readonly (readonly [number, string])[] = [
  [0.25, 'Calma'], [1.55, 'Bava di vento'], [3.35, 'Brezza leggera'], [5.45, 'Brezza tesa'], [7.95, 'Vento moderato'], [10.75, 'Vento teso'], [13.85, 'Vento fresco'],
  [17.15, 'Vento forte'], [20.75, 'Burrasca'], [24.45, 'Burrasca forte'], [28.45, 'Tempesta'], [32.65, 'Tempesta violenta'], [Infinity, 'Uragano'],
]
export function beaufort(v: number): { force: number; name: string } { const force = BEAUFORT.findIndex(([top]) => v < top); return { force, name: BEAUFORT[force][1] } }
