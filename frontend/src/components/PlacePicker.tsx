import { useState, type FormEvent } from 'react'
import { searchPlaces, type Found } from '../data/openmeteo'
import { PLACES, samePlace, type Place } from '../data/places'

/** Scelta del luogo: sei citta', ricerca nel mondo, posizione del dispositivo o coordinate. */
export default function PlacePicker({ place, onPlace }: { place: Place; onPlace: (p: Place) => void }) {
  const [message, setMessage] = useState(''), [mode, setMode] = useState<'cerca' | 'coordinate' | null>(null), [found, setFound] = useState<Found[]>([])
  const known = PLACES.find((p) => samePlace(p, place)), pick = (p: Place) => { setMode(null); setFound([]); setMessage(''); onPlace(p) }

  const locate = () => {
    if (!navigator.geolocation) { setMessage('Questo browser non fornisce la posizione.'); return }
    setMessage('Attendo la posizione...')
    navigator.geolocation.getCurrentPosition(({ coords }) => pick({ name: 'La mia posizione', lat: +coords.latitude.toFixed(2), lon: +coords.longitude.toFixed(2) }),
      () => setMessage('Posizione non disponibile. Cerca un luogo o scrivi le coordinate.'), { timeout: 10000 })
  }
  const search = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const q = String(new FormData(e.currentTarget).get('q')).trim()
    if (q.length < 2) return
    setMessage('Cerco...'); setFound([])
    try { const r = await searchPlaces(q); setFound(r); setMessage(r.length ? '' : 'Nessun luogo trovato.') } catch (x) { setMessage((x as Error).message) }
  }
  const coordinates = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget), num = (k: string) => { const s = String(data.get(k)).trim().replace(',', '.'); return s ? Number(s) : NaN }
    const lat = num('lat'), lon = num('lon')
    if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) { setMessage('Latitudine fra -90 e 90, longitudine fra -180 e 180.'); return }
    pick({ name: `${lat.toFixed(2)}, ${lon.toFixed(2)}`, lat, lon })
  }
  return (
    <div>
      <div className="d-flex flex-wrap gap-2">
        <select className="form-select w-auto" aria-label="Luogo" value={mode ?? known?.name ?? 'attuale'} onChange={(e) => {
          const v = e.target.value, p = PLACES.find((q) => q.name === v)
          setMessage(''); setFound([])
          if (v === 'cerca' || v === 'coordinate') setMode(v); else if (v === 'posizione') locate(); else if (p) pick(p); else setMode(null)
        }}>
          {!known && <option value="attuale">{place.name}</option>}
          {PLACES.map((p) => <option key={p.name}>{p.name}</option>)}
          <option value="cerca">Cerca un altro luogo...</option><option value="posizione">La mia posizione</option><option value="coordinate">Scrivi le coordinate...</option>
        </select>
        {mode === 'cerca' && <form className="d-flex gap-2" onSubmit={(e) => void search(e)}><input className="form-control" name="q" type="search" autoFocus placeholder="Città o località" aria-label="Città o località" /><button className="btn btn-primary">Cerca</button></form>}
        {mode === 'coordinate' && <form className="d-flex flex-wrap gap-2" onSubmit={coordinates}>
          <input className="form-control coord" name="lat" placeholder="Latitudine" aria-label="Latitudine" defaultValue={place.lat} /><input className="form-control coord" name="lon" placeholder="Longitudine" aria-label="Longitudine" defaultValue={place.lon} /><button className="btn btn-primary">Applica</button>
        </form>}
      </div>
      {found.length > 0 && <ul className="found">{found.map((f) => <li key={`${f.lat}${f.lon}`}><button type="button" onClick={() => pick({ name: f.name, lat: f.lat, lon: f.lon })}>{f.name} <span className="text-secondary">{f.detail}</span></button></li>)}</ul>}
      {message && <p className="text-secondary mt-2 mb-0" role="status">{message}</p>}
    </div>
  )
}
