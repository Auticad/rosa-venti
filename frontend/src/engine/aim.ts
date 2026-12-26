import { RAD, cross, len, norm360, dot, unit, type Vec3 } from './math.ts'

// Dall'orientamento del telefono alla direzione in cui guarda. Deriva dal modulo di puntamento di Sistema solare.

/** Dove guarda lo schermo: f = avanti (fuori dal retro del telefono), r = destra dello schermo, u = alto dello schermo. */
export interface Basis { f: Vec3; r: Vec3; u: Vec3 }

/** Versore di una direzione: altezza sull'orizzonte e azimut da nord verso est. */
export const dirOf = (alt: number, az: number): Vec3 =>
  [Math.cos(alt * RAD) * Math.sin(az * RAD), Math.cos(alt * RAD) * Math.cos(az * RAD), Math.sin(alt * RAD)]

export const azimuthOf = (v: Vec3) => norm360(Math.atan2(v[0], v[1]) / RAD)

/**
 * Dagli angoli del sensore alla base dello schermo (specifica W3C DeviceOrientation: rotazioni Z, X', Y'').
 * `screen` e' la rotazione dello schermo: 0 verticale, 90 o 270 orizzontale.
 */
export function fromDevice(alpha: number, beta: number, gamma: number, screen = 0): Basis {
  const cA = Math.cos(alpha * RAD), sA = Math.sin(alpha * RAD)
  const cB = Math.cos(beta * RAD), sB = Math.sin(beta * RAD)
  const cG = Math.cos(gamma * RAD), sG = Math.sin(gamma * RAD)
  // assi del telefono: x = destra, y = bordo alto, z = fuori dallo schermo
  const x: Vec3 = [cA * cG - sA * sB * sG, cG * sA + cA * sB * sG, -cB * sG]
  const y: Vec3 = [-cB * sA, cA * cB, sB]
  const z: Vec3 = [cG * sA * sB + cA * sG, sA * sG - cA * cG * sB, cB * cG]
  const c = Math.cos(screen * RAD), n = Math.sin(screen * RAD)
  return {
    f: [-z[0], -z[1], -z[2]],
    r: [x[0] * c - y[0] * n, x[1] * c - y[1] * n, x[2] * c - y[2] * n],
    u: [x[0] * n + y[0] * c, x[1] * n + y[1] * c, x[2] * n + y[2] * c],
  }
}

/** Senza sensori: si guarda verso un azimut e un'altezza, con l'orizzonte in piano. */
export function fromLook(az: number, alt: number): Basis {
  const f = dirOf(alt, az), r: Vec3 = [Math.cos(az * RAD), -Math.sin(az * RAD), 0]
  return { f, r, u: cross(r, f) }
}

/** Ruota la base attorno alla verticale. Gradi, positivi verso est. */
export function turn(b: Basis, deg: number): Basis {
  const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD)
  const t = (v: Vec3): Vec3 => [v[0] * c + v[1] * s, -v[0] * s + v[1] * c, v[2]]
  return { f: t(b.f), r: t(b.r), u: t(b.u) }
}

/** Passaggio morbido da una base all'altra (k fra 0 e 1), per togliere il tremolio del sensore. */
export function blend(a: Basis, b: Basis, k: number): Basis {
  // base quasi opposta: la media non ha senso, si salta direttamente
  if (dot(a.f, b.f) < -0.5 || dot(a.u, b.u) < -0.5) return b
  const mix = (p: Vec3, q: Vec3): Vec3 => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k]
  const f = unit(mix(a.f, b.f)), r = unit(cross(f, mix(a.u, b.u)))
  return { f, r, u: cross(r, f) }
}

/** Come si tiene il telefono. Fra le due soglie resta com'era, cosi' la vista non sfarfalla. */
export type Posture = 'piano' | 'alzato'
export function postureOf(b: Basis, previous: Posture): Posture {
  if (b.f[2] < -0.75) return 'piano'      // inclinato meno di circa 41 gradi
  if (b.f[2] > -0.55) return 'alzato'     // inclinato piu' di circa 57 gradi
  return previous
}

/** Direzione indicata: in piano conta il bordo alto dello schermo, alzato conta dove guarda il retro. */
export const headingOf = (b: Basis, posture: Posture) => azimuthOf(posture === 'piano' ? b.u : b.f)

/** Proiezione gnomonica: pixel rispetto al centro, y verso il basso. Null se il punto e' dietro. F = distanza focale in pixel. */
export function project(b: Basis, v: Vec3, F: number): [number, number] | null {
  const z = dot(v, b.f)
  return z < 0.08 ? null : [(dot(v, b.r) / z) * F, (-dot(v, b.u) / z) * F]
}

/** Inverso di `project`: la direzione che corrisponde a un pixel. */
export function unproject(b: Basis, x: number, y: number, F: number): Vec3 {
  const k = (i: 0 | 1 | 2) => b.f[i] + (b.r[i] * x) / F - (b.u[i] * y) / F
  return unit([k(0), k(1), k(2)])
}

/** Linea dell'orizzonte: y (dal centro, verso il basso) in funzione di x, e da che parte sta il terreno. */
export function horizon(b: Basis, F: number): { at: (x: number) => number; below: 1 | -1 } | { all: 'cielo' | 'terra' } {
  if (Math.abs(b.u[2]) < 1e-3) return { all: b.f[2] > 0 ? 'cielo' : 'terra' }
  return { at: (x) => (b.f[2] * F + b.r[2] * x) / b.u[2], below: b.u[2] > 0 ? 1 : -1 }
}

/** Quanto e' affidabile l'azimut di un vettore: 1 se orizzontale, 0 se verticale. */
export const flatness = (v: Vec3) => Math.hypot(v[0], v[1]) / (len(v) || 1)
