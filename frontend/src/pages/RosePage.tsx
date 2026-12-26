import { Suspense, lazy, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Compass from '../components/Compass'
import Horizon from '../components/Horizon'
import WindNow from '../components/WindNow'
import { useWind } from '../components/WindData'
import { useDirection, type Direction } from '../components/useDirection'
import { useForecast } from '../components/useForecast'
import { nearestHour } from '../data/openmeteo'
import { ROSE } from '../data/winds'
import { declinationAt } from '../engine/magnetic.ts'
import { ABBR, degreesOf, formatDegrees, sectorOf, towards, wholeDegrees } from '../engine/rose.ts'
import { CALM } from '../engine/wind.ts'
import { load, save } from '../storage'

const Rose3D = lazy(() => import('../components/Rose3D'))
type View = 'auto' | 'bussola' | '3d' | 'orizzonte'

function note(d: Direction): string {
  switch (d.sensors) {
    case 'attesa': return 'Attendo i sensori del telefono...'
    case 'negati': return 'Permesso negato. Per ripristinarlo chiudi e riapri la pagina, poi tocca di nuovo «Usa il telefono».'
    case 'assenti': return 'Nessun sensore di orientamento qui. Trascina la rosa per girarla.'
    case 'spenti': return 'Trascina la rosa per girarla, tocca un vento per leggerlo.'
    default: return d.hasNorth
      ? 'Se la direzione non torna, muovi il telefono disegnando un 8, lontano da metalli e magneti, oppure trascina la rosa per correggerla.'
      : 'Il telefono non indica ancora il nord. Tienilo in piano per qualche secondo.'
  }
}

export default function RosePage() {
  const { place } = useWind(), f = useForecast(), [ahead, setAhead] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [view, setView] = useState<View>(() => load('vista', 'auto' as View))
  const declination = declinationAt(place.lat, place.lon)
  const d = useDirection(declination)

  const start = f.hours ? nearestHour(f.hours, f.now) : 0, at = Math.min(ahead, Math.max(0, (f.hours?.length ?? 1) - 1 - start)), hour = f.hours?.[start + at]
  const air = useMemo(() => (hour && hour.v >= CALM ? { dir: hour.dir, v: hour.v } : null), [hour?.dir, hour?.v]) // eslint-disable-line react-hooks/exhaustive-deps

  const facing = sectorOf(d.heading), sector = selected ?? facing, wind = ROSE[sector], from = degreesOf(sector)
  const sensing = d.sensors === 'attivi'
  const showHorizon = view === 'orizzonte' || (view === 'auto' && sensing && d.posture === 'alzato')
  const toggle = (i: number) => setSelected((s) => (s === i ? null : i))
  const show = (v: View) => { setView(v); save('vista', v) }

  return (
    <div className="rose-grid">
      <section className="card rose-card">
        <div className="reading-row">
          <p className="heading-read"><strong>{wholeDegrees(d.heading)}°</strong> {ABBR[facing]}</p>
          <p className="text-secondary mb-0">Da qui soffia {ROSE[facing].name}</p>
        </div>
        {view === '3d'
          ? <Suspense fallback={<div className="rose3d loading">Preparo la vista 3D...</div>}><Rose3D heading={d.heading} basis={sensing ? d.basis : null} selected={sector} onSelect={toggle} onRotate={d.rotate} wind={hour ? air ?? 'calma' : null} /></Suspense>
          : showHorizon ? <Horizon wind={air} basis={d.basis} selected={sector} onSelect={toggle} onRotate={d.rotate} />
          : <Compass wind={air} heading={d.heading} selected={sector} onSelect={toggle} onRotate={d.rotate} />}
        <div className="card-body pt-2">
          <div className="d-flex flex-wrap gap-2 align-items-center">
            {sensing || d.sensors === 'attesa'
              ? <button type="button" className="btn" onClick={d.stop}>Ferma i sensori</button>
              : <button type="button" className="btn btn-primary" onClick={() => void d.start()}>Usa il telefono</button>}
            <div className="btn-group" role="group" aria-label="Vista">
              {([['auto', 'Automatica'], ['bussola', 'Bussola'], ['3d', '3D'], ['orizzonte', 'Orizzonte']] as const).map(([k, label]) =>
                <button key={k} type="button" className={`btn${view === k ? ' active' : ''}`} aria-pressed={view === k} onClick={() => show(k)}>{label}</button>)}
            </div>
          </div>
          <p className="text-secondary mt-3 mb-0" role="status">{view === '3d' && (sensing ? 'Il telefono è una finestra sulla rosa: inclinalo e giraci attorno. ' : 'Trascina in ogni direzione per girare e inclinare. ')}{note(d)}</p>
          {sensing && <p className="text-secondary mt-1 mb-0">
            {d.accuracy !== null && `Errore stimato dal telefono: ${Math.round(d.accuracy)}°. `}
            {Math.abs(d.correction) >= 0.5 && <>Correzione a mano: {d.correction > 0 ? '+' : '−'}{Math.abs(Math.round(d.correction))}°. <button type="button" className="btn btn-link p-0 align-baseline" onClick={d.resetCorrection}>Azzera</button></>}
          </p>}
        </div>
      </section>

      <div className="rose-side">
        <WindNow f={f} at={at} start={start} onAt={setAhead} onLook={sensing ? null : (deg) => d.lookAt(deg)} />
        <section className="card" aria-live={selected === null ? 'off' : 'polite'}>
          <div className="card-body">
            <p className="text-secondary mb-1">{selected === null ? 'Davanti a te' : 'Vento scelto'}</p>
            <h1 className="wind-title">{wind.name}</h1>
            <p className="wind-from">Viene da <strong>{ABBR[sector]}, {formatDegrees(from)}</strong> e va verso {ABBR[sectorOf(towards(from))]}, {formatDegrees(towards(from))}</p>
            <p className="mb-3">{wind.brief}</p>
            <div className="d-flex flex-wrap gap-2">
              <Link className="btn" to={`/venti/${wind.slug}`}>Apri la scheda</Link>
              {selected !== null && !sensing && <button type="button" className="btn" onClick={() => d.lookAt(from)}>Girati verso {ABBR[sector]}</button>}
              {selected !== null && <button type="button" className="btn" onClick={() => setSelected(null)}>Segui la direzione</button>}
            </div>
          </div>
        </section>
        <section className="card">
          <div className="card-body">
            <h2 className="card-title">Nord vero e nord magnetico</h2>
            <p className="mb-0">{place.name}: qui la bussola punta {formatDegrees(Math.abs(declination))} a {declination >= 0 ? 'est' : 'ovest'} del nord geografico. L'app ne tiene già conto. <Link to="/studio/direzioni">Come funziona</Link></p>
          </div>
        </section>
        <p className="text-secondary mb-0">Per orientarsi, non per navigare: la bussola di un telefono può sbagliare di 10-20 gradi.</p>
      </div>
    </div>
  )
}
