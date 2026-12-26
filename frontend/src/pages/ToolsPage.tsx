import { Suspense, lazy, type ComponentType } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import SeriesBar from '../components/SeriesBar'
import Text from '../components/Text'
import Building from '../components/tools/Building'
import Energy from '../components/tools/Energy'
import { Spray, Windbreak } from '../components/tools/Farm'
import StationCheck from '../components/tools/Station'
import { Runway, Sailing, SpotTool } from '../components/tools/Moving'
import { SourceList } from '../components/ui'
import { TOOLS, toolBySlug } from '../data/tools'
import type { WindSeries } from '../engine/wind.ts'

const BODY: Record<string, ComponentType<{ s: WindSeries }>> = { energia: Energy, edifici: Building, ambiente: lazy(() => import('../components/tools/Downwind')), frangivento: Windbreak, nautica: Sailing, aviazione: Runway, sport: SpotTool }

/** Strumenti che scelgono da soli i dati da usare. */
const OWN: Record<string, ComponentType> = { trattamenti: Spray, stazione: StationCheck }

export default function ToolsPage() {
  const { slug } = useParams(), t = toolBySlug(slug)
  if (slug && !t) return <Navigate to="/strumenti" replace />
  if (!t) return (
    <div className="column"><h1>Strumenti</h1><p className="lead-text">Calcoli sul vento del luogo che scegli. Ogni strumento dichiara formula, ipotesi e limiti.</p>
      {[...new Set(TOOLS.map((x) => x.group))].map((g) => <section key={g} className="card mb-3"><div className="card-header"><h2 className="card-title">{g}</h2></div><ul className="link-list">{TOOLS.filter((x) => x.group === g).map((x) => <li key={x.slug}><Link to={`/strumenti/${x.slug}`}><strong>{x.title}</strong><span>{x.intro}</span></Link></li>)}</ul></section>)}</div>
  )
  const Body = BODY[t.slug], Own = OWN[t.slug]
  return (
    <div className="column wide-column"><p className="mb-2"><Link to="/strumenti">Strumenti</Link></p><h1>{t.title}</h1><p className="lead-text">{t.intro}</p>
      {Body ? <SeriesBar>{(s) => <section className="card mb-3"><div className="card-body tool"><Suspense fallback={<p>Preparo lo strumento...</p>}><Body key={t.slug} s={s} /></Suspense></div></section>}</SeriesBar> : <section className="card mb-3"><div className="card-body tool"><Own /></div></section>}
      <section className="card mb-3"><div className="card-body reading"><h2 className="card-title">Limiti</h2><p>{t.limits}</p><details><summary>Come si calcola</summary><div className="mt-2"><Text>{t.method}</Text></div></details><h3>Fonti</h3><SourceList keys={t.sources} /></div></section></div>
  )
}
