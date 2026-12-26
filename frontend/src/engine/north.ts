import { azimuthOf, flatness, fromDevice, turn, type Basis } from './aim.ts'
import { angleDiff, norm360 } from './math.ts'

export interface Reading {
  type: string
  alpha: number | null
  beta: number | null
  gamma: number | null
  absolute?: boolean
  /** Solo iPhone e iPad: bussola in gradi dal nord magnetico, in senso orario. */
  webkitCompassHeading?: number | null
  /** Solo iPhone e iPad: errore stimato in gradi. Negativo = bussola non valida. */
  webkitCompassAccuracy?: number | null
}

/**
 * Tiene il nord geografico a partire dai sensori del telefono.
 *
 * iPhone: il giroscopio e' preciso ma parte da uno zero qualsiasi; la bussola conosce il nord magnetico ma si legge bene
 * solo con il telefono quasi in piano. Quindi il movimento viene dal giroscopio e la bussola ne corregge lo zero, poco per volta.
 * Android: gli angoli assoluti contengono gia' il nord magnetico.
 * In entrambi i casi si aggiunge la declinazione, cioe' l'angolo fra nord magnetico e geografico.
 */
export class NorthTracker {
  /** Gradi da aggiungere all'azimut del sensore per avere quello geografico. */
  private offset = 0
  private sawAbsolute = false
  hasNorth = false
  /** Errore dichiarato dal telefono, in gradi, se lo dichiara. */
  accuracy: number | null = null

  read(e: Reading, screen: number, declination: number): Basis | null {
    if (e.alpha === null || e.beta === null || e.gamma === null) return null
    const absolute = e.type === 'deviceorientationabsolute' || e.absolute === true
    if (absolute) this.sawAbsolute = true
    else if (this.sawAbsolute) return null   // Android manda entrambi gli eventi: vale quello assoluto

    const raw = fromDevice(e.alpha, e.beta, e.gamma, screen)
    if (absolute) {
      this.offset = declination
      this.hasNorth = true
    } else {
      this.useCompass(e, declination)
    }
    return turn(raw, this.offset)
  }

  private useCompass(e: Reading, declination: number) {
    const heading = e.webkitCompassHeading, accuracy = e.webkitCompassAccuracy
    if (typeof heading !== 'number' || heading < 0 || (typeof accuracy === 'number' && accuracy < 0)) return
    this.accuracy = typeof accuracy === 'number' ? accuracy : null
    // la bussola indica il bordo alto del telefono, qualunque sia la rotazione dello schermo
    const device = fromDevice(e.alpha!, e.beta!, e.gamma!)
    if (device.f[2] > -0.5 || flatness(device.u) < 0.5) return   // troppo inclinato: resta la correzione gia' nota
    const wanted = heading + declination - azimuthOf(device.u)
    this.offset = norm360(this.hasNorth ? this.offset + angleDiff(this.offset, wanted) * 0.06 : wanted)
    this.hasNorth = true
  }
}
