import { useEffect, useRef, useState, type PointerEvent } from 'react'
import * as THREE from 'three'
import { ROSE } from '../data/winds'
import { fromLook, type Basis } from '../engine/aim.ts'
import { RAD, norm360 } from '../engine/math.ts'
import { ABBR, SECTOR, degreesOf, sectorOf } from '../engine/rose.ts'
import { share, type Rose } from '../engine/wind.ts'
import { SPEED_COLORS } from './charts'

interface Props {
  heading: number
  /** Orientamento del telefono, se i sensori sono attivi: la rosa resta ferma e il telefono le gira attorno. */
  basis?: Basis | null
  selected: number | null
  onSelect: (sector: number) => void
  onRotate: (deg: number) => void
  /** Con una rosa statistica le punte lasciano il posto a colonne alte quanto la frequenza. */
  rose?: Rose | null
  /** Vento previsto: le scie partono da li' e corrono con la sua velocita'. Senza, seguono il settore scelto. */
  wind?: { dir: number; v: number } | 'calma' | null
}

const DISC = 5
/** Da est, nord, alto agli assi di three.js. */
const V = (e: number, n: number, up: number) => new THREE.Vector3(e, up, -n)
const polar = (deg: number, r: number, up: number) => V(Math.sin(deg * RAD) * r, Math.cos(deg * RAD) * r, up)

function label(text: string, color: string, size: number): THREE.Sprite {
  const c = document.createElement('canvas'), g = c.getContext('2d')!, font = '600 72px Inter, system-ui, sans-serif'
  g.font = font; c.width = Math.ceil(g.measureText(text).width) + 28; c.height = 100
  g.font = font; g.lineWidth = 12; g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.fillStyle = color; g.textBaseline = 'middle'; g.strokeText(text, 14, 52); g.fillText(text, 14, 52)
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false })); s.scale.set((size * c.width) / c.height, size, 1); s.renderOrder = 5
  return s
}

/** Una punta in rilievo: due facce che salgono verso il centro, chiara e scura come nelle carte nautiche. */
function ray(deg: number, length: number, height: number, dark: string): THREE.Mesh {
  const base = length * 0.2, top = V(0, 0, height), tip = polar(deg, length, 0.03), l = polar(deg - 45, base, 0.03), r = polar(deg + 45, base, 0.03)
  const g = new THREE.BufferGeometry().setFromPoints([top, l, tip, top, tip, r]); g.addGroup(0, 3, 0); g.addGroup(3, 3, 1); g.computeVertexNormals()
  const m = (color: string) => new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.55, metalness: 0.05 })
  return new THREE.Mesh(g, [m('#fdfdfb'), m(dark)])
}
const wedge = (a: number, b: number, r0: number, r1: number) => {
  const s = new THREE.Shape(), A = Math.PI / 2 - a * RAD, B = Math.PI / 2 - b * RAD
  s.absarc(0, 0, r1, A, B, true); s.absarc(0, 0, r0, B, A, false); s.closePath(); return s
}
function free(o: THREE.Object3D) {
  o.traverse((x) => { const m = x as THREE.Mesh; m.geometry?.dispose(); for (const k of [m.material ?? []].flat()) { (k as THREE.MeshStandardMaterial).map?.dispose(); k.dispose() } })
}

function build(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100)
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1))
  scene.add(new THREE.HemisphereLight('#ffffff', '#b9c6d6', 2.1)); const sun = new THREE.DirectionalLight('#fff4e2', 2.2); sun.position.set(-6, 9, 3); scene.add(sun)

  const fixed = new THREE.Group(); scene.add(fixed)
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(DISC, DISC + 0.12, 0.3, 128), new THREE.MeshStandardMaterial({ color: '#f3f6fa', roughness: 0.8 })); disc.position.y = -0.16; fixed.add(disc)
  const rim = new THREE.Mesh(new THREE.TorusGeometry(DISC, 0.07, 12, 160), new THREE.MeshStandardMaterial({ color: '#b98a2e', metalness: 0.55, roughness: 0.35 })); rim.rotation.x = Math.PI / 2; fixed.add(rim)
  const ticks: THREE.Vector3[] = []
  for (let d = 0; d < 360; d += 5) ticks.push(polar(d, DISC - 0.12, 0.012), polar(d, DISC - (d % 45 === 0 ? 0.6 : d % 15 === 0 ? 0.42 : 0.26), 0.012))
  fixed.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(ticks), new THREE.LineBasicMaterial({ color: '#33425b' })))
  ROSE.forEach((w, i) => { const main = i % 2 === 0, s = label(main ? w.name : ABBR[i], i === 0 ? '#b42318' : main ? '#174a7c' : '#4b5c70', main ? 0.72 : 0.5); s.position.copy(polar(degreesOf(i), DISC + (main ? 1.05 : 0.6), 0.3)); fixed.add(s) })

  const star = new THREE.Group(); scene.add(star)
  for (const s of [1, 3, 5, 7, 9, 11, 13, 15]) star.add(ray(degreesOf(s), 2.5, 0.42, '#8fb0d0'))
  for (const s of [2, 6, 10, 14]) star.add(ray(degreesOf(s), 3.4, 0.62, '#4f7fae'))
  for (const s of [0, 4, 8, 12]) star.add(ray(degreesOf(s), 4.35, 0.85, s === 0 ? '#c4320a' : '#174a7c'))
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), new THREE.MeshStandardMaterial({ color: '#b98a2e', metalness: 0.6, roughness: 0.3 })); pin.position.y = 0.87; star.add(pin)

  // settore scelto e fili d'aria che lo attraversano, dalla provenienza alla parte opposta
  const chosen = new THREE.Group(); scene.add(chosen)
  const patch = new THREE.Mesh(new THREE.ShapeGeometry(wedge(-SECTOR / 2, SECTOR / 2, 0, DISC - 0.08), 24), new THREE.MeshBasicMaterial({ color: '#ffb27a', transparent: true, opacity: 0.6, depthWrite: false })); patch.rotation.x = -Math.PI / 2; patch.position.y = 0.006; chosen.add(patch)
  const COUNT = 60, air = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.035, 1), new THREE.MeshBasicMaterial({ color: '#d2581c', transparent: true, opacity: 0.75 }), COUNT), stream = new THREE.Group(); stream.add(air); scene.add(stream)
  const seeds = Array.from({ length: COUNT }, (_, i) => ({ x: ((i * 0.618) % 1 - 0.5) * 5.4, y: 0.95 + ((i * 0.377) % 1) * 0.9, t: (i * 0.731) % 1, s: 0.75 + ((i * 0.529) % 1) * 0.5 }))

  let bars: THREE.Group | null = null, phase = 0, last = 0, rate = 0.16
  const setRose = (r: Rose | null) => {
    if (bars) { scene.remove(bars); free(bars); bars = null }
    star.visible = !r
    if (!r) return
    bars = new THREE.Group()
    const top = Math.max(...r.counts.map((_, i) => share(r, i))) || 1, w = 360 / r.sectors
    r.counts.forEach((row, i) => {
      let y = 0
      row.forEach((x, k) => {
        const h = ((x / (r.total || 1)) / top) * 3.2
        if (h < 0.004) return
        const g = new THREE.ExtrudeGeometry(wedge((i * 360) / r.sectors - w * 0.4, (i * 360) / r.sectors + w * 0.4, 1.3, 4.2), { depth: h, bevelEnabled: false, curveSegments: 10 })
        const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: SPEED_COLORS[k], roughness: 0.6 })); m.rotation.x = -Math.PI / 2; m.position.y = y + 0.01; y += h; bars!.add(m)
      })
    })
    scene.add(bars)
  }
  const m4 = new THREE.Matrix4(), one = new THREE.Vector3(), q0 = new THREE.Quaternion()
  return {
    renderer, camera, scene, setRose,
    choose(sector: number | null) { chosen.visible = sector !== null; if (sector !== null) chosen.rotation.y = -degreesOf(sector) * RAD },
    /** Vento reale in azzurro, altrimenti arancione dal settore scelto. La velocita' delle scie e' proporzionale, fra due estremi leggibili. */
    blow(w: Props['wind'], sector: number | null) {
      const real = w && w !== 'calma' ? w : null, dir = real ? real.dir : sector === null ? null : degreesOf(sector)
      stream.visible = w !== 'calma' && dir !== null
      if (dir !== null) stream.rotation.y = -dir * RAD
      rate = real ? Math.min(0.6, Math.max(0.05, real.v * 0.04)) : 0.16; air.material.color.set(real ? '#0b7285' : '#d2581c')
    },
    /** Il filo parte a nord del gruppo ruotato (z negativo) e va verso sud. */
    flow(time: number, high: boolean) {
      phase += Math.min(0.1, Math.max(0, time - last)) * rate; last = time   // somma dei passi: cambiando velocita' le scie non saltano
      seeds.forEach((s, i) => { const t = (s.t + phase * s.s) % 1, z = -6.4 + t * 12.8, fade = Math.sin(Math.PI * t); m4.compose(new THREE.Vector3(s.x, s.y + (high ? 2.4 : 0), z), q0, one.set(1, 1, 0.15 + 0.85 * fade * s.s)); air.setMatrixAt(i, m4) })
      air.instanceMatrix.needsUpdate = true
    },
    aim(b: Basis) {
      const f = V(...b.f), target = new THREE.Vector3(0, 0.35, 0), dist = 19 / Math.min(1, camera.aspect * 0.84)
      camera.position.copy(target).addScaledVector(f, -dist); camera.up.copy(V(...b.u)); camera.lookAt(target)
    },
    dispose() { free(scene); renderer.dispose() },
  }
}

/** Rosa in tre dimensioni. Con i sensori il telefono e' una finestra: inclinalo e giraci attorno. */
export default function Rose3D({ heading, basis, selected, onSelect, onRotate, rose, wind = null }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null), stage = useRef<ReturnType<typeof build> | null>(null), [failed, setFailed] = useState(false)
  const tilt = useRef(48), live = useRef({ heading, basis }), drag = useRef<{ id: number; x: number; y: number; moved: number } | null>(null)
  live.current = { heading, basis }
  const statistical = !!rose, high = useRef(statistical); high.current = statistical

  useEffect(() => {
    const c = canvas.current!
    let s: ReturnType<typeof build>
    try { s = build(c) } catch { setFailed(true); return }
    stage.current = s
    const fit = () => { const w = c.clientWidth, h = c.clientHeight; if (w && h) { s.renderer.setSize(w, h, false); s.camera.aspect = w / h; s.camera.updateProjectionMatrix() } }
    const ro = new ResizeObserver(fit); ro.observe(c); fit()
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0, seen = true
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting }); io.observe(c)
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      if (!seen) return
      const l = live.current
      // mai sotto il piano della rosa: con il telefono in piedi si guarda di taglio, da 14 gradi
      s.aim(l.basis && l.basis.f[2] < -0.24 ? l.basis : fromLook(l.heading, l.basis ? -14 : -tilt.current))
      s.flow(still ? 0.4 : now / 1000, high.current)
      s.renderer.render(s.scene, s.camera)
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); s.dispose(); stage.current = null }
  }, [])
  useEffect(() => { stage.current?.setRose(rose ?? null) }, [rose])
  useEffect(() => { stage.current?.choose(selected); stage.current?.blow(wind, selected) }, [selected, wind])

  const down = (e: PointerEvent) => { if (drag.current) return; canvas.current!.setPointerCapture(e.pointerId); drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 } }
  const move = (e: PointerEvent) => {
    const d = drag.current
    if (d?.id !== e.pointerId) return
    const dx = e.clientX - d.x, dy = e.clientY - d.y
    d.moved += Math.hypot(dx, dy)
    if (d.moved < 7) return
    d.x = e.clientX; d.y = e.clientY
    onRotate(-dx * 0.35); tilt.current = Math.max(14, Math.min(88, tilt.current + dy * 0.3))
  }
  const up = (e: PointerEvent) => {
    const d = drag.current, s = stage.current
    if (d?.id !== e.pointerId) return
    drag.current = null
    if (e.type !== 'pointerup' || d.moved >= 7 || !s) return
    const b = canvas.current!.getBoundingClientRect(), r = new THREE.Raycaster(), hit = new THREE.Vector3()
    r.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), s.camera)
    if (r.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit) && hit.length() < 8 && hit.length() > 0.4) onSelect(sectorOf(norm360(Math.atan2(hit.x, -hit.z) / RAD)))
  }
  if (failed) return <p className="p-4 mb-0">Questo dispositivo non mostra la grafica 3D. Usa la vista Bussola.</p>
  return <canvas ref={canvas} className="rose3d" role="img" aria-label="Rosa dei venti in tre dimensioni" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
}
