import { norm360 } from './math.ts'

/** Ampiezza di un settore nella rosa a 16 venti. */
export const SECTOR = 360 / 16
/** Sigle italiane: O = ovest. */
export const ABBR = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'] as const

/** Indice del settore, 0 = nord. Ogni settore va da meta' angolo prima a meta' angolo dopo il proprio centro. */
export const sectorOf = (deg: number) => Math.floor(norm360(deg + SECTOR / 2) / SECTOR) % 16
export const degreesOf = (sector: number) => sector * SECTOR
/** Verso in cui va un vento che viene da `deg`. */
export const towards = (deg: number) => norm360(deg + 180)
/** Gradi interi da 0 a 359, senza mai scrivere 360. */
export const wholeDegrees = (deg: number) => Math.round(norm360(deg)) % 360
/** Gradi in italiano: 22,5°. */
export const formatDegrees = (deg: number) => `${deg.toLocaleString('it-IT', { maximumFractionDigits: 1 })}°`
