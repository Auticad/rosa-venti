import { ABBR } from '../engine/rose.ts'

export type SourceKey = keyof typeof SOURCES
export const SOURCES = {
  treccani: ['Vocabolario Treccani, voce «tramontana»', 'https://www.treccani.it/vocabolario/tramontana/'],
  marinai: ['Marinai d\'Italia, ottobre 2012: la rosa dei venti (PDF)', 'https://marinaiditalia.com/public/uploads/2012_10_12.pdf'],
  rosaIt: ['Wikipedia, «Rosa dei venti»', 'https://it.wikipedia.org/wiki/Rosa_dei_venti'],
  rosaEn: ['Wikipedia (inglese), «Compass rose»', 'https://en.wikipedia.org/wiki/Compass_rose'],
  ilmeteo: ['iLMeteo.net, i venti che soffiano in Italia', 'https://www.ilmeteo.net/notizie/divulgazione/rosa-dei-venti-italiani-quali-sono-venti-soffiano-italia-nomi.html'],
  ilmeteoSud: ['iLMeteo.net, Scirocco, Ostro o Libeccio?', 'https://www.ilmeteo.net/notizie/previsioni/scirocco-ostro-o-libeccio-un-po-di-chiarezza-sui-venti-che-soffiano-in-italia.html'],
  meteoScirocco: ['Meteo.it, glossario: Scirocco', 'https://www.meteo.it/wikimeteo/glossario/144/scirocco'],
  meteoLibeccio: ['Meteo.it, glossario: Libeccio', 'https://www.meteo.it/wikimeteo/glossario/101/libeccio'],
  virgilio: ['Vocabolario Virgilio Sapere, «libeccio» (cita Treccani)', 'https://sapere.virgilio.it/parole/vocabolario/libeccio'],
  mistral: ['Etymonline, «mistral»', 'https://www.etymonline.com/it/word/mistral'],
  meteoweb: ['MeteoWeb, la rosa dei venti', 'https://www.meteoweb.eu/2013/11/la-rosa-dei-venti-una-questione-tutta-italiana/237324/'],
  boraDire: ['Agenzia Dire, la Bora secondo Arpa FVG', 'https://www.dire.it/21-02-2018/176348-trieste-e-la-bora-che-fischia-anche-a-piu-di-120-km-orari-cosi-si-vive-controvento/'],
  boraTesi: ['Università di Bologna, tesi di M. Avena sulla Bora (PDF)', 'https://amslaurea.unibo.it/id/eprint/39700/1/Tesi_Magistrale_Matteo_Avena.pdf'],
  boraMeteo: ['iLMeteo.net, come nasce la Bora', 'https://www.ilmeteo.net/notizie/attualita/la-bora-di-trieste-ecco-come-nasce-il-vento-piu-violento-d-italia.html'],
  fohnTre: ['3BMeteo, che cos\'è il foehn', 'https://www.3bmeteo.com/giornale-meteo/il-foehn--cos--egrave---come-si-forma-e-perch-egrave--porta-clima-caldo-678044'],
  fohnRsi: ['RSI con MeteoSvizzera, il favonio', 'https://www.rsi.ch/news/ticino-e-grigioni-e-insubria/Il-favonio-lasciugacapelli-delle-Alpi-16029031.html'],
  fohnDolomiti: ['Il Dolomiti, il favonio e le Alpi', 'https://www.ildolomiti.it/altra-montagna/ambiente/2026/il-vento-mite-che-favorisce-linnesco-di-valanghe-quando-soffia-il-favonio-le-alpi-sembrano-cambiare-stagione-nel-giro-di-poche-ore'],
  fohnMeteo: ['iLMeteo.net, l\'effetto föhn', 'https://www.ilmeteo.net/notizie/divulgazione/effetto-fohn.html'],
} as const

export interface Wind {
  slug: string
  name: string
  /** Altri nomi dello stesso vento. */
  aka?: string
  /** Settore nella rosa a 16; assente per i venti locali. */
  sector?: number
  kind: 'principale' | 'intermedio' | 'locale'
  /** Una riga, mostrata al tocco sulla rosa. */
  brief: string
  origin: string
  character: string
  season: string
  zones: string
  sources: SourceKey[]
}

const MAIN: Wind[] = [
  {
    slug: 'tramontana', name: 'Tramontana', aka: 'Borea per i Greci', sector: 0, kind: 'principale',
    brief: 'Freddo, spesso a raffiche. Di solito porta il bel tempo.',
    origin: 'Da «tramontano», cioè oltre i monti. «Perdere la tramontana» vuol dire perdere l\'orientamento: il nord era il riferimento dei naviganti.',
    character: 'Freddo e a raffiche. Accompagna le discese di aria fredda da nord.',
    season: 'Tutto l\'anno, più frequente da dicembre a marzo.',
    zones: 'Le fonti consultate non indicano una zona precisa: è il nome generale del vento da nord.',
    sources: ['treccani', 'marinai', 'ilmeteo'],
  },
  {
    slug: 'grecale', name: 'Grecale', aka: 'Greco', sector: 2, kind: 'principale',
    brief: 'Freddo e a raffiche, con le irruzioni di aria continentale.',
    origin: 'Dalla Grecia, che sta a nord-est per chi si trova nello Ionio, dove i cartografi centravano la rosa.',
    character: 'Freddo, a raffiche. È forte quando arriva aria fredda dal continente.',
    season: 'Tutto l\'anno, più frequente in inverno.',
    zones: 'Mediterraneo centrale. Sull\'alto Adriatico il vento da nord-est e est-nord-est è la Bora.',
    sources: ['rosaIt', 'ilmeteo', 'ilmeteoSud'],
  },
  {
    slug: 'levante', name: 'Levante', aka: 'Afeliote per i Greci', sector: 4, kind: 'principale',
    brief: 'Fresco e umido, spesso con nubi e pioggia.',
    origin: 'Dal punto in cui si leva il Sole. Anche il nome greco indica il vento che viene da dove nasce il Sole.',
    character: 'Fresco e umido, spesso con nubi e precipitazioni. Da tarda primavera all\'estate può essere secco, con l\'alta pressione.',
    season: 'Le burrasche sono più probabili fra autunno e primavera.',
    zones: 'Mareggiate improvvise soprattutto sulle isole minori del Tirreno.',
    sources: ['marinai', 'ilmeteo'],
  },
  {
    slug: 'scirocco', name: 'Scirocco', sector: 6, kind: 'principale',
    brief: 'Caldo dal Nord Africa: secco alla partenza, umido dopo il mare.',
    origin: 'Origine discussa. La tradizione lo lega alla Siria; altri lo fanno derivare dall\'arabo «shuluq», vento di mezzogiorno.',
    character: 'Nasce caldo e secco sul Nord Africa e si carica di umidità sul mare. Scendendo dai rilievi può tornare caldo e secco anche vicino alla costa.',
    season: 'Soprattutto primavera e autunno.',
    zones: 'Centro-Sud: Sicilia, versante ionico, stretto di Messina.',
    sources: ['marinai', 'meteoScirocco', 'ilmeteo', 'ilmeteoSud'],
  },
  {
    slug: 'ostro', name: 'Ostro', aka: 'Mezzogiorno, Austro; Noto per i Greci', sector: 8, kind: 'principale',
    brief: 'Mite o caldo, umido. Con le perturbazioni può diventare burrascoso.',
    origin: 'Dal latino «Auster», il vento del sud.',
    character: 'Porta aria mite o calda. Con una depressione il tempo diventa umido e instabile e il vento può essere forte.',
    season: 'Le fonti consultate non indicano una stagione precisa.',
    zones: 'Centro-Nord, con piogge sui rilievi esposti a sud.',
    sources: ['marinai', 'ilmeteoSud'],
  },
  {
    slug: 'libeccio', name: 'Libeccio', aka: 'Garbino sull\'Adriatico', sector: 10, kind: 'principale',
    brief: 'Umido e violento, con mareggiate sul Tirreno.',
    origin: 'Origine discussa. La tradizione lo lega alla Libia; il Treccani, citato dalla fonte, lo riporta all\'arabo «lebeg» e al greco «lips», vento piovoso.',
    character: 'Umido, a forti raffiche, legato alle perturbazioni atlantiche. Le raffiche possono superare 100 km/h.',
    season: 'Tutto l\'anno, più forte fra autunno e primavera.',
    zones: 'Coste tirreniche, Sardegna occidentale, versanti appenninici esposti. Si chiama Garbino in Veneto, Emilia-Romagna, Marche e Abruzzo.',
    sources: ['virgilio', 'meteoLibeccio', 'ilmeteo', 'ilmeteoSud'],
  },
  {
    slug: 'ponente', name: 'Ponente', aka: 'Zefiro per i Greci', sector: 12, kind: 'principale',
    brief: 'Mite e umido. D\'estate è spesso una brezza.',
    origin: 'Dal punto in cui il Sole si pone, cioè tramonta.',
    character: 'Mite e di solito umido. D\'estate è spesso una brezza; con i fronti freddi può essere forte.',
    season: 'Brezza in estate, più intenso in autunno e inverno.',
    zones: 'Coste tirreniche, Sicilia e Sardegna.',
    sources: ['marinai', 'ilmeteo', 'ilmeteoSud'],
  },
  {
    slug: 'maestrale', name: 'Maestrale', aka: 'Maestro; Mistral in Provenza', sector: 14, kind: 'principale',
    brief: 'Freddo e forte, dalla valle del Rodano alla Sardegna.',
    origin: 'Dal latino «magistralis», maestro o dominante. Le spiegazioni sulla «via maestra» verso Venezia o verso Roma sono tradizioni che non concordano fra loro.',
    character: 'Freddo e secco, spesso forte. D\'inverno può portare forti cali di temperatura e neve a bassa quota; d\'estate è mite o fresco.',
    season: 'Tutto l\'anno, più freddo e violento in inverno.',
    zones: 'Nasce spesso fra valle del Rodano e golfo del Leone, poi raggiunge Sardegna e Italia centro-meridionale.',
    sources: ['marinai', 'mistral', 'rosaIt', 'ilmeteo'],
  },
]

const HALF_NAMES: [number, string, string][] = [
  [1, 'Greco-Tramontana', 'Tramontana e Grecale'], [3, 'Greco-Levante', 'Grecale e Levante'], [5, 'Levante-Scirocco', 'Levante e Scirocco'], [7, 'Ostro-Scirocco', 'Scirocco e Ostro'],
  [9, 'Ostro-Libeccio', 'Ostro e Libeccio'], [11, 'Ponente-Libeccio', 'Libeccio e Ponente'], [13, 'Ponente-Maestro', 'Ponente e Maestrale'], [15, 'Maestro-Tramontana', 'Maestrale e Tramontana'],
]
const HALF: Wind[] = HALF_NAMES.map(([sector, name, pair]) => ({
  slug: name.toLowerCase(), name, sector, kind: 'intermedio',
  brief: `A metà strada fra ${pair}.`,
  origin: `Il nome unisce quelli dei due venti vicini, ${pair}. Nelle carte nautiche medievali i mezzi venti erano tracciati in verde, gli otto principali in nero.`,
  character: `La tradizione non gli attribuisce un carattere proprio: si descrive con quelli di ${pair}.`,
  season: 'Come i due venti vicini.',
  zones: 'Come i due venti vicini. Quanto soffia davvero in un luogo si vedrà nella rosa statistica (fase F2).',
  sources: ['rosaEn'],
}))

const LOCAL: Wind[] = [
  {
    slug: 'bora', name: 'Bora', kind: 'locale', sector: 3,
    brief: 'Vento di caduta freddo e violento sull\'alto Adriatico.',
    origin: 'Da «boreale», cioè settentrionale; Borea era il vento del nord dei Greci.',
    character: 'L\'aria fredda si accumula dietro il Carso, trova i varchi e precipita verso il mare a raffiche. A Trieste la stazione di Molo Fratelli Bandiera ha registrato 168 km/h nel febbraio 2012.',
    season: 'Soprattutto nella stagione fredda.',
    zones: 'Golfo di Trieste e costa orientale dell\'Adriatico. A Trieste viene in prevalenza da est-nord-est.',
    sources: ['meteoweb', 'boraDire', 'boraTesi', 'boraMeteo'],
  },
  {
    slug: 'fohn', name: 'Föhn', aka: 'Favonio', kind: 'locale',
    brief: 'Vento di caduta caldo e secco, sottovento alle montagne.',
    origin: 'Dal latino «Favonius», legato a «favere», favorire: aiutava i germogli. In tedesco la parola indica anche l\'asciugacapelli.',
    character: 'Non dipende dalla direzione ma da come si forma. L\'aria perde umidità salendo un versante, poi scende dall\'altro e si scalda di circa 1 °C ogni 100 metri.',
    season: 'Tutto l\'anno. In inverno il contrasto di temperatura si nota di più.',
    zones: 'Entrambi i versanti delle Alpi e la pianura Padana. Sull\'Appennino un effetto simile accompagna il Garbino.',
    sources: ['fohnTre', 'fohnRsi', 'fohnDolomiti', 'fohnMeteo'],
  },
]

export const WINDS: Wind[] = [...MAIN, ...HALF, ...LOCAL]
/** I 16 venti della rosa, in ordine di settore. */
export const ROSE: Wind[] = ABBR.map((_, i) => [...MAIN, ...HALF].find((w) => w.sector === i)!)
export const windBySlug = (slug: string | undefined) => WINDS.find((w) => w.slug === slug)

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
/** Ricerca per nome, sigla o concetto: tutte le parole devono comparire nella scheda. */
export function searchWinds(query: string): Wind[] {
  const words = plain(query).split(/\s+/).filter(Boolean)
  return WINDS.filter((w) => {
    const code = w.sector === undefined ? '' : ABBR[w.sector].toLowerCase()
    const text = plain([w.name, w.aka, w.brief, w.origin, w.character, w.season, w.zones].join(' '))
    return words.every((q) => q === code || text.includes(q))
  })
}
