import { useState, type FormEvent } from 'react'
import { searchPlaces, type Found } from '../data/openmeteo'
import { MAX_FAVORITES, PLACES, samePlace, withFavorite, withoutFavorite, type Place } from '../data/places'
import { useWind } from './WindData'

/** Scelta del luogo: preferiti, sei citta', ricerca nel mondo, posizione del dispositivo o coordinate. */
export default function PlacePicker({ place, onPlace }: { place: Place; onPlace: (p: Place) => void }) {
  const [message, setMessage] = useState(''), [mode, setMode] = useState<'cerca' | 'coordinate' | 'nome' | null>(null), [found, setFound] = useState<Found[]>([])
  const { favorites, setFavorites } = useWind(), cities = PLACES.filter((p) => !favorites.some((f) => samePlace(f, p)))
  const mine = favorites.findIndex((p) => samePlace(p, place)), city = cities.findIndex((p) => samePlace(p, place)), pick = (p: Place) => { setMode(null); setFound([]); setMessage(''); onPlace(p) }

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
  const star = () => {
    setFound([]); setMessage('')
    if (mine >= 0) { setFavorites(withoutFavorite(favorites, place)); setMode(null); setMessage(`«${place.name}» tolto dai preferiti.`) }
    else if (favorites.length >= MAX_FAVORITES) setMessage(`Hai già ${MAX_FAVORITES} preferiti: togline uno per aggiungerne un altro.`)
    else setMode(mode === 'nome' ? null : 'nome')
  }
  const saveAs = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const name = String(new FormData(e.currentTarget).get('nome')).trim()
    if (!name) return
    setFavorites(withFavorite(favorites, { ...place, name })); pick({ ...place, name }); setMessage(`«${name}» aggiunto ai preferiti.`)
  }
  return (
    <div>
      <div className="d-flex flex-wrap gap-2">
        <select className="form-select w-auto" aria-label="Luogo" value={mode && mode !== 'nome' ? mode : mine >= 0 ? `f${mine}` : city >= 0 ? `c${city}` : 'attuale'} onChange={(e) => {
          const v = e.target.value, p = v[0] === 'f' ? favorites[+v.slice(1)] : /^c\d/.test(v) ? cities[+v.slice(1)] : undefined
          setMessage(''); setFound([])
          if (v === 'cerca' || v === 'coordinate') setMode(v); else if (v === 'posizione') locate(); else if (p) pick(p); else setMode(null)
        }}>
          {mine < 0 && city < 0 && <option value="attuale">{place.name}</option>}
          {favorites.length > 0 && <optgroup label="Preferiti">{favorites.map((p, i) => <option key={`${p.lat},${p.lon}`} value={`f${i}`}>{p.name}</option>)}</optgroup>}
          <optgroup label="Città">{cities.map((p, i) => <option key={p.name} value={`c${i}`}>{p.name}</option>)}</optgroup>
          <option value="cerca">Cerca un altro luogo...</option><option value="posizione">La mia posizione</option><option value="coordinate">Scrivi le coordinate...</option>
        </select>
        <button type="button" className="btn btn-icon star" aria-pressed={mine >= 0} aria-label={mine >= 0 ? 'Togli dai preferiti' : 'Aggiungi ai preferiti'} title={mine >= 0 ? 'Togli dai preferiti' : 'Aggiungi ai preferiti'} onClick={star}><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" /></svg></button>
        {mode === 'nome' && <form className="d-flex gap-2" onSubmit={saveAs}><input className="form-control" name="nome" autoFocus maxLength={40} defaultValue={place.name} onFocus={(e) => e.target.select()} aria-label="Nome del preferito" /><button className="btn btn-primary">Salva</button></form>}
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
