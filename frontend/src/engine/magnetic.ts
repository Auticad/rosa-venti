import model from '../data/wmm2025.json' with { type: 'json' }
import { RAD } from './math.ts'

// World Magnetic Model 2025 (NOAA e British Geological Survey, dominio pubblico). Valido dal 2025 al 2030.
// Sviluppo in armoniche sferiche fino al grado 12, con funzioni di Legendre semi-normalizzate secondo Schmidt.

const N = 12, A = 6378.137, F = 1 / 298.257223563, E2 = F * (2 - F), R = 6371.2
export const VALID_FROM = model.epoca, VALID_TO = model.fine

const table = () => Array.from({ length: N + 1 }, () => new Float64Array(N + 1))
const G = table(), H = table(), DG = table(), DH = table()
for (const [n, m, g, h, dg, dh] of model.coefficienti) { G[n][m] = g; H[n][m] = h; DG[n][m] = dg; DH[n][m] = dh }

export interface Field { north: number; east: number; down: number; declination: number }

/** Anno con decimali: il 2 luglio 2026 e' circa 2026,5. */
export function decimalYear(d: Date): number {
  const y = d.getUTCFullYear(), start = Date.UTC(y, 0, 1)
  return y + (d.getTime() - start) / (Date.UTC(y + 1, 0, 1) - start)
}

/** Campo magnetico terrestre in nanotesla. Altezza in km sull'ellissoide. La declinazione e' positiva verso est. */
export function magneticField(lat: number, lon: number, heightKm: number, year: number): Field {
  const t = Math.min(VALID_TO, Math.max(VALID_FROM, year)) - VALID_FROM
  const la = Math.max(-89.9999, Math.min(89.9999, lat)) * RAD, lo = lon * RAD
  // da coordinate geografiche a geocentriche
  const s = Math.sin(la), rc = A / Math.sqrt(1 - E2 * s * s)
  const p = (rc + heightKm) * Math.cos(la), z = (rc * (1 - E2) + heightKm) * s
  const r = Math.hypot(p, z), phi = Math.asin(z / r)
  const x = Math.sin(phi), c = Math.cos(phi)

  // funzioni di Legendre associate in x = sin(latitudine geocentrica) e derivata rispetto alla latitudine
  const P = table(), D = table()
  P[0][0] = 1
  for (let n = 1; n <= N; n++) {
    for (let m = 0; m <= n; m++) {
      if (n === m) {
        const k = n === 1 ? 1 : Math.sqrt((2 * n - 1) / (2 * n))
        P[n][m] = k * c * P[n - 1][m - 1]
        D[n][m] = k * (c * D[n - 1][m - 1] - x * P[n - 1][m - 1])
      } else {
        const a = (2 * n - 1) / Math.sqrt(n * n - m * m), b = n > 1 ? Math.sqrt(((n - 1) ** 2 - m * m) / (n * n - m * m)) : 0
        P[n][m] = a * x * P[n - 1][m] - b * (n > 1 ? P[n - 2][m] : 0)
        D[n][m] = a * (x * D[n - 1][m] + c * P[n - 1][m]) - b * (n > 1 ? D[n - 2][m] : 0)
      }
    }
  }

  let X = 0, Y = 0, Z = 0
  for (let n = 1; n <= N; n++) {
    const q = (R / r) ** (n + 2)
    for (let m = 0; m <= n; m++) {
      const g = G[n][m] + t * DG[n][m], h = H[n][m] + t * DH[n][m], cm = Math.cos(m * lo), sm = Math.sin(m * lo)
      X -= q * (g * cm + h * sm) * D[n][m]
      Y += (q * m * (g * sm - h * cm) * P[n][m]) / c
      Z -= q * (n + 1) * (g * cm + h * sm) * P[n][m]
    }
  }
  // ritorno al riferimento geografico
  const d = phi - la, north = X * Math.cos(d) - Z * Math.sin(d), down = X * Math.sin(d) + Z * Math.cos(d)
  return { north, east: Y, down, declination: Math.atan2(Y, north) / RAD }
}

export const declinationAt = (lat: number, lon: number, date = new Date()) => magneticField(lat, lon, 0, decimalYear(date)).declination
