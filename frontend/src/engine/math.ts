/** Vettori nel riferimento locale: x = est, y = nord, z = alto. Angoli in gradi. */
export type Vec3 = [number, number, number]
export const RAD = Math.PI / 180

export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const len = (a: Vec3) => Math.hypot(a[0], a[1], a[2])
export const unit = (a: Vec3): Vec3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }

/** Riporta un angolo fra 0 (compreso) e 360 (escluso). */
export const norm360 = (deg: number) => ((deg % 360) + 360) % 360
/** Differenza con segno da `a` a `b` per la via piu' breve, fra -180 (compreso) e 180. */
export const angleDiff = (a: number, b: number) => norm360(b - a + 180) - 180
