import { useCallback, useEffect, useRef, useState } from 'react'
import { blend, fromLook, headingOf, postureOf, turn, type Basis, type Posture } from '../engine/aim.ts'
import { angleDiff, norm360 } from '../engine/math.ts'
import { NorthTracker, type Reading } from '../engine/north.ts'

/** spento: mai chiesti; attesa: permesso dato, nessun dato ancora; attivi; negati; assenti: nessun sensore, per esempio su un computer. */
export type SensorState = 'spenti' | 'attesa' | 'attivi' | 'negati' | 'assenti'

export interface Direction {
  basis: Basis
  posture: Posture
  /** Azimut geografico indicato, in gradi. */
  heading: number
  sensors: SensorState
  hasNorth: boolean
  accuracy: number | null
  /** Correzione data a mano, in gradi. */
  correction: number
  start: () => Promise<void>
  stop: () => void
  /** Gira di `deg` gradi: con i sensori attivi corregge la bussola, altrimenti gira la vista. `alt` alza lo sguardo. */
  rotate: (deg: number, alt?: number) => void
  resetCorrection: () => void
  lookAt: (az: number) => void
}

const screenAngle = () => screen.orientation?.angle ?? (window as { orientation?: number }).orientation ?? 0

export function useDirection(declination: number): Direction {
  const live = useRef({ tracker: new NorthTracker(), sensor: null as Basis | null, on: false, correction: 0, az: 0, alt: 8, declination })
  live.current.declination = declination
  const [sensors, setSensors] = useState<SensorState>('spenti')
  const [view, setView] = useState(() => ({ basis: fromLook(0, 8), posture: 'piano' as Posture, heading: 0, hasNorth: false, accuracy: null as number | null, correction: 0 }))
  const off = useRef<() => void>(() => {})

  // un solo ciclo di disegno: legge l'ultimo dato del sensore, lo smorza e aggiorna React solo se qualcosa e' cambiato
  useEffect(() => {
    let raf = 0, last = 0, basis: Basis | null = null, posture: Posture = 'piano', shown = { heading: -1, tilt: 9, roll: 9, north: false, correction: 0, on: false }
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      if (now - last < 30) return
      last = now
      const l = live.current, sensing = l.on && l.sensor !== null
      const target = sensing ? turn(l.sensor!, l.correction) : fromLook(l.az, l.alt)
      basis = sensing && basis ? blend(basis, target, 0.3) : target
      posture = sensing ? postureOf(basis, posture) : posture
      const heading = sensing ? headingOf(basis, posture) : l.az
      const next = { heading, tilt: basis.f[2], roll: basis.r[2], north: l.tracker.hasNorth, correction: l.correction, on: sensing }
      if (Math.abs(angleDiff(shown.heading, heading)) < 0.08 && Math.abs(next.tilt - shown.tilt) < 0.0015 && Math.abs(next.roll - shown.roll) < 0.0015
        && next.north === shown.north && next.correction === shown.correction && next.on === shown.on) return
      shown = next
      setView({ basis, posture, heading, hasNorth: l.tracker.hasNorth, accuracy: l.tracker.accuracy, correction: l.correction })
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); off.current() }
  }, [])

  const stop = useCallback(() => {
    off.current()
    const l = live.current
    if (l.sensor) l.az = Math.round(headingOf(turn(l.sensor, l.correction), postureOf(l.sensor, 'piano')))
    l.on = false; l.sensor = null
    setSensors('spenti')
  }, [])

  const start = useCallback(async () => {
    const Event = (window as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } }).DeviceOrientationEvent
    if (!Event || !window.isSecureContext) { setSensors('assenti'); return }
    // su iPhone il permesso si puo' chiedere solo dentro un tocco: nessuna attesa prima di questa riga
    if (typeof Event.requestPermission === 'function') {
      try { if ((await Event.requestPermission()) !== 'granted') { setSensors('negati'); return } } catch { setSensors('negati'); return }
    }
    off.current()
    const l = live.current
    l.tracker = new NorthTracker(); l.sensor = null; l.correction = 0; l.on = true
    setSensors('attesa')
    const read = (e: DeviceOrientationEvent) => {
      const b = l.tracker.read(e as DeviceOrientationEvent & Reading, screenAngle(), l.declination)
      if (!b) return
      if (!l.sensor) setSensors('attivi')
      l.sensor = b
    }
    window.addEventListener('deviceorientationabsolute', read as EventListener)
    window.addEventListener('deviceorientation', read)
    const wait = window.setTimeout(() => { if (!l.sensor) { off.current(); l.on = false; setSensors('assenti') } }, 3000)
    off.current = () => {
      clearTimeout(wait)
      window.removeEventListener('deviceorientationabsolute', read as EventListener)
      window.removeEventListener('deviceorientation', read)
      off.current = () => {}
    }
  }, [])

  const rotate = useCallback((deg: number, alt = 0) => {
    const l = live.current
    if (l.on && l.sensor) l.correction = angleDiff(0, l.correction + deg)
    else { l.az = norm360(l.az + deg); l.alt = Math.max(-35, Math.min(60, l.alt + alt)) }
  }, [])
  const resetCorrection = useCallback(() => { live.current.correction = 0 }, [])
  const lookAt = useCallback((az: number) => { const l = live.current; if (!l.on) l.az = norm360(az) }, [])

  return { ...view, sensors, start, stop, rotate, resetCorrection, lookAt }
}
