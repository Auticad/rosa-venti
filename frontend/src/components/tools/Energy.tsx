import { useMemo, useState } from 'react'
import { ROSE } from '../../data/winds'
import { ABBR, sectorOf } from '../../engine/rose.ts'
import { BETZ, airDensity, atHeight, windEnergy, type Turbine } from '../../engine/tools.ts'
import { fmt, pct, type WindSeries } from '../../engine/wind.ts'
import { Bars } from '../charts'
import { Facts, Num, Pick } from '../ui'

const PRESETS: Record<string, [string, Turbine, number]> = {
  piccola: ['Piccola, 6 kW', { diameter: 5.5, rated: 6, cp: 0.3, cutIn: 3, cutOut: 20, losses: 0.15 }, 18],
  media: ['Media, 60 kW', { diameter: 24, rated: 60, cp: 0.36, cutIn: 3, cutOut: 25, losses: 0.12 }, 36],
  grande: ['Grande, 3 MW', { diameter: 126, rated: 3000, cp: 0.42, cutIn: 3, cutOut: 25, losses: 0.12 }, 110],
}
export const ROUGHNESS = [['0.0002', 'Mare calmo'], ['0.03', 'Prato aperto'], ['0.1', 'Campi con siepi rade'], ['0.25', 'Campi con molte siepi'], ['0.5', 'Periferia, bosco rado'], ['1', 'Città, foresta']] as const

export default function Energy({ s }: { s: WindSeries }) {
  const [preset, setPreset] = useState('piccola'), [t, setT] = useState<Turbine>(PRESETS.piccola[1]), [hub, setHub] = useState(PRESETS.piccola[2]), [z0, setZ0] = useState<string>('0.1')
  const rho = airDensity(s.elevation ?? 0), v = useMemo(() => atHeight(s, hub, +z0), [s, hub, z0]), e = useMemo(() => windEnergy(s, v, t, rho, sectorOf), [s, v, t, rho]), top = e.bySector.indexOf(Math.max(...e.bySector))
  const set = (p: Partial<Turbine>) => setT({ ...t, ...p })
  const big = e.annual >= 1e6 ? `${fmt(e.annual / 1e6, 2)} GWh` : e.annual >= 1e4 ? `${fmt(e.annual / 1e3)} MWh` : `${fmt(e.annual, 0)} kWh`
  return (<>
    <div className="fields" key={preset}>
      <Pick label="Turbina di partenza" value={preset} options={Object.entries(PRESETS).map(([k, p]) => [k, p[0]] as const)} onChange={(k) => { setPreset(k); setT(PRESETS[k][1]); setHub(PRESETS[k][2]) }} />
      <Num label="Altezza del mozzo" value={hub} onChange={setHub} unit="m" min={5} max={200} />
      <Num label="Diametro del rotore" value={t.diameter} onChange={(diameter) => set({ diameter })} unit="m" min={0.5} max={260} step={0.5} />
      <Num label="Potenza nominale" value={t.rated} onChange={(rated) => set({ rated })} unit="kW" min={0.1} max={20000} step={0.1} />
      <Num label="Coefficiente di potenza" value={t.cp} onChange={(cp) => set({ cp })} min={0.05} max={0.59} step={0.01} hint={`Limite di Betz: ${fmt(BETZ, 3)}`} />
      <Num label="Perdite" value={Math.round(t.losses * 100)} onChange={(x) => set({ losses: x / 100 })} unit="%" max={60} />
      {!s.v100 && <Pick label="Terreno attorno" value={z0} options={ROUGHNESS} onChange={setZ0} />}
    </div>
    <Facts items={[['Produzione in un anno', big], ['Fattore di capacità', pct(e.factor), 'produzione diviso quella a piena potenza continua'], ['Velocità media al mozzo', `${fmt(e.mean)} m/s`], ['Densità di potenza', `${fmt(e.density, 0)} W/m²`, `aria a ${fmt(rho, 3)} kg/m³`], ['Ore ferma', pct(e.stopped, 0), `sotto ${fmt(t.cutIn, 0)} m/s o oltre ${fmt(t.cutOut, 0)} m/s`], ['Energia soprattutto da', ROSE[top].name, pct(e.bySector[top], 0)]]} />
    <h3>Da dove arriva l'energia</h3><Bars values={e.bySector} labels={[...ABBR]} mark={top} label="Quota di energia per direzione" />
    <p className="text-secondary">{s.v100 ? 'Velocità al mozzo ricavata ora per ora dai dati a 10 e 100 m.' : 'Senza dati a 100 m la velocità al mozzo viene dal profilo logaritmico.'} Lo spazio libero serve soprattutto verso le direzioni con più energia.</p>
  </>)
}
