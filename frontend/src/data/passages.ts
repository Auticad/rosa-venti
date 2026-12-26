import { CHAPTERS } from './chapters.ts'
import { REFS, type RefKey } from './sources.ts'
import { TOOLS } from './tools.ts'
import { SOURCES, WINDS } from './winds.ts'
import { ABBR, degreesOf, formatDegrees } from '../engine/rose.ts'

export interface Source { title: string; url: string | null }
/** Un brano della base: lo usano la ricerca, le risposte sul telefono e la chat. */
export interface Passage { key: string; kind: 'VENTO' | 'STUDIO' | 'ESERCIZIO' | 'STRUMENTO'; heading: string; body: string; link: string; sources: Source[] }

const refs = (keys: readonly RefKey[]): Source[] => keys.map((k) => ({ title: REFS[k][0], url: REFS[k][1] }))

export const PASSAGES: Passage[] = [
  ...WINDS.map((w): Passage => {
    const from = w.sector === undefined ? 'La direzione dipende dai monti.' : `Viene ${w.kind === 'locale' ? 'in prevalenza ' : ''}da ${ABBR[w.sector]}, ${formatDegrees(degreesOf(w.sector))}.`
    return { key: `vento/${w.slug}`, kind: 'VENTO', heading: w.name, link: `/venti/${w.slug}`, sources: w.sources.map((s) => ({ title: SOURCES[s][0], url: SOURCES[s][1] })),
      body: `${w.brief} ${from}${w.aka ? ` Altri nomi: ${w.aka}.` : ''}\n\nOrigine del nome: ${w.origin}\n\nCarattere: ${w.character}\n\nStagione: ${w.season}\n\nZone: ${w.zones}` }
  }),
  ...CHAPTERS.flatMap((c) => [
    ...c.sections.map((s, i): Passage => ({ key: `studio/${c.slug}/${i + 1}`, kind: 'STUDIO', heading: `${c.title}: ${s.title}`, body: s.body, link: `/studio/${c.slug}`, sources: refs(c.sources) })),
    ...c.exercises.map((e, i): Passage => ({ key: `studio/${c.slug}/esercizio/${i + 1}`, kind: 'ESERCIZIO', heading: `${c.title}, esercizio ${i + 1}`, body: `${e.q}\n\nSoluzione. ${e.a}`, link: `/studio/${c.slug}`, sources: refs(c.sources) })),
  ]),
  ...TOOLS.flatMap((t): Passage[] => [
    { key: `strumento/${t.slug}/metodo`, kind: 'STRUMENTO', heading: `${t.title}: come si calcola`, body: `${t.intro}\n\n${t.method}`, link: `/strumenti/${t.slug}`, sources: refs(t.sources) },
    { key: `strumento/${t.slug}/limiti`, kind: 'STRUMENTO', heading: `${t.title}: limiti`, body: t.limits, link: `/strumenti/${t.slug}`, sources: refs(t.sources) },
  ]),
]
