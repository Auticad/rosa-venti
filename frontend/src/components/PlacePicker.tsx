import { useState, type FormEvent } from 'react'
import { PLACES, type Place } from '../data/places'

/** Luogo per la declinazione. La posizione non esce dal dispositivo. */
export default function PlacePicker({ place, onPlace }: { place: Place; onPlace: (p: Place) => void }) {
  const [message, setMessage] = useState(''), [custom, setCustom] = useState(false)
  const known = PLACES.some((p) => p.name === place.name)

  const locate = () => {
    if (!navigator.geolocation) { setMessage('Questo browser non fornisce la posizione.'); return }
    setMessage('Attendo la posizione...')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { setMessage(''); setCustom(false); onPlace({ name: 'La mia posizione', lat: +coords.latitude.toFixed(2), lon: +coords.longitude.toFixed(2) }) },
      () => setMessage('Posizione non disponibile. Scegli una città o scrivi le coordinate.'), { timeout: 10000 })
  }
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget), num = (k: string) => { const s = String(data.get(k)).trim().replace(',', '.'); return s ? Number(s) : NaN }
    const lat = num('lat'), lon = num('lon')
    if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) { setMessage('Latitudine fra -90 e 90, longitudine fra -180 e 180.'); return }
    setMessage(''); setCustom(false); onPlace({ name: 'Coordinate scelte', lat, lon })
  }
  return (
    <div>
      <div className="d-flex flex-wrap gap-2">
        <select className="form-select w-auto" aria-label="Luogo" value={custom ? 'coordinate' : known ? place.name : 'attuale'}
          onChange={(e) => { const p = PLACES.find((q) => q.name === e.target.value); setCustom(e.target.value === 'coordinate'); if (p) onPlace(p) }}>
          {!known && <option value="attuale">{place.name}</option>}
          {PLACES.map((p) => <option key={p.name}>{p.name}</option>)}
          <option value="coordinate">Scrivi le coordinate...</option>
        </select>
        <button type="button" className="btn" onClick={locate}>Usa la mia posizione</button>
      </div>
      {custom && (
        <form className="d-flex flex-wrap gap-2 mt-2" onSubmit={submit}>
          <input className="form-control coord" name="lat" inputMode="text" placeholder="Latitudine" aria-label="Latitudine" defaultValue={place.lat} />
          <input className="form-control coord" name="lon" inputMode="text" placeholder="Longitudine" aria-label="Longitudine" defaultValue={place.lon} />
          <button className="btn btn-primary">Applica</button>
        </form>
      )}
      {message && <p className="text-secondary mt-2 mb-0" role="status">{message}</p>}
    </div>
  )
}
