import type { RefKey } from './sources.ts'

const r = String.raw
export interface Tool { slug: string; title: string; group: string; intro: string; method: string; limits: string; sources: RefKey[] }

/** Testi degli strumenti: li usano le pagine, la ricerca e la chat. */
export const TOOLS: Tool[] = [
  {
    slug: 'energia', title: 'Energia eolica', group: 'Edifici ed energia',
    intro: 'Quanto produrrebbe una turbina in questo luogo e da quali direzioni arriva l\'energia.',
    method: r`Per ogni ora la velocità passa dalla quota di misura a quella del mozzo. Se ci sono i dati a 100 m, l'esponente del profilo si ricava ora per ora dalle due quote:

$$V(z) = V_{10}\left(\frac{z}{10}\right)^{\alpha}, \qquad \alpha = \log_{10}\frac{V_{100}}{V_{10}}$$

Altrimenti si usa il profilo logaritmico con la rugosità scelta. La potenza cresce con il cubo della velocità fino a quella nominale:

$$P = \min\left(P_n,\ \tfrac12\,\rho\,A\,C_p\,V^3\right)$$

La densità dell'aria $\rho$ diminuisce con la quota del terreno. Il coefficiente $C_p$ non può superare il limite di Betz, 0,593. L'energia annua è la media delle potenze orarie per 8.760 ore, tolte le perdite.`,
    limits: 'È una prima stima. I dati di modello hanno maglie di chilometri e non vedono colline, edifici e alberi vicini. Per investire serve almeno un anno di misure sul posto.',
    sources: ['stull18', 'betz', 'weibullErr', 'openmeteo'],
  },
  {
    slug: 'edifici', title: 'Ventilazione naturale', group: 'Edifici ed energia',
    intro: 'Come orientare le aperture per far passare l\'aria da una facciata a quella opposta.',
    method: r`La portata che il vento spinge attraverso un'apertura è

$$Q = C_v\,A\,V$$

con $A$ area libera dell'apertura e $V$ velocità del vento all'altezza della finestra. L'efficacia $C_v$ vale da 0,5 a 0,6 con vento perpendicolare e da 0,25 a 0,35 con vento diagonale. L'app usa 0,55 e 0,30, con passaggio graduale, e scende a zero con vento radente: quest'ultimo tratto è un'ipotesi dell'app.

La velocità misurata a 10 m in campo aperto si riduce secondo il terreno attorno all'edificio (relazione ASHRAE con esponente e spessore dello strato limite). I ricambi d'aria all'ora sono $n = 3600\,Q/\text{volume}$.`,
    limits: 'Considera solo il vento, non la differenza di temperatura fra dentro e fuori. Presume aperture uguali su facciate opposte, stanza libera da ostacoli e nessun edificio vicino. Non sostituisce il progetto di un tecnico.',
    sources: ['openings', 'wbdg', 'ashrae'],
  },
  {
    slug: 'ambiente', title: 'Zone sottovento', group: 'Ambiente',
    intro: 'Quanto spesso un punto abitato si trova sottovento rispetto a un impianto.',
    method: r`Un vento che viene da $\theta$ porta fumi e odori verso $\theta + 180^\circ$. Un punto in direzione $\beta$ dall'impianto è sottovento quando

$$\left|\theta + 180^\circ - \beta\right| \le \Delta$$

con $\Delta$ semiapertura del settore, regolabile. Sulla mappa ogni spicchio è lungo in proporzione alla frequenza con cui l'aria va da quella parte.

Conta anche la velocità: con vento sotto 2 m/s la diluizione è scarsa. Le calme si contano a parte, perché l'inquinante ristagna attorno alla sorgente in ogni direzione.`,
    limits: 'Mostra dove va l\'aria, non quanto inquinante arriva: per le concentrazioni servono emissioni, altezza del camino, stabilità dell\'atmosfera e un modello di dispersione. Non vale come valutazione ambientale.',
    sources: ['stull18', 'openmeteo'],
  },
  {
    slug: 'frangivento', title: 'Barriere frangivento', group: 'Agricoltura',
    intro: 'Con quale orientamento piantare una siepe e quante file servono.',
    method: r`Una barriera protegge meglio quando è perpendicolare al vento. Fra tutti i venti sopra la soglia scelta, l'app cerca l'asse $\beta$ che rende massima la media di $\left|\sin(\theta - \beta)\right|$.

La zona protetta si misura in altezze $H$ della barriera. La norma tecnica dell'USDA considera 10 altezze sottovento e 2 sopravento. Effetti più deboli si misurano fino a 30 altezze. Una densità del 40-60% protegge la zona più estesa: una parete piena crea vortici e protegge meno lontano.

Il numero di file è la profondità del campo divisa per $10H$, arrotondata per eccesso.`,
    limits: 'Le piante impiegano anni a raggiungere l\'altezza di progetto e i varchi accelerano il vento. Vanno verificati distanze dai confini, ombra sulle colture e vincoli locali.',
    sources: ['usda', 'nrcs', 'nebraska'],
  },
  {
    slug: 'trattamenti', title: 'Trattamenti e deriva', group: 'Agricoltura',
    intro: 'Le ore dei prossimi tre giorni con minor rischio di deriva.',
    method: `Ogni ora della previsione si confronta con le soglie delle buone pratiche dell'Università di Torino. Le condizioni ideali hanno vento sotto 2,5 m/s. È accettabile fino a 3 m/s; fra 3,1 e 5 m/s si sospende e si aspetta; oltre 5 m/s non si tratta mai. La finestra migliore ha temperatura fra 10 e 25 °C e umidità relativa sopra il 50%.

Il vento deve soffiare dalla parte opposta alle aree sensibili, come case, scuole e corsi d'acqua. Se indichi la direzione di un'area da proteggere, l'app segna da evitare le ore in cui il vento va da quella parte, entro 45° per lato.

Il vento quasi assente richiede cautela: di notte e all'alba può segnalare un'inversione termica, con goccioline che restano sospese. La soglia minima di 1 m/s è una scelta dell'app.`,
    limits: 'L\'etichetta del prodotto e le norme regionali prevalgono sempre. La previsione non sostituisce una misura in campo al momento del trattamento.',
    sources: ['deriva', 'openmeteo'],
  },
  {
    slug: 'nautica', title: 'Rotta a vela', group: 'Nautica, aviazione, sport',
    intro: 'Andatura e vento apparente per una rotta, e quanto spesso quella rotta è favorevole.',
    method: r`L'angolo fra la prua e la provenienza del vento reale (TWA) decide l'andatura. A bordo si sente il vento apparente, somma del vento reale e di quello prodotto dal moto. Con vento reale $W$, angolo $\gamma$ e velocità della barca $B$:

$$W_a = \sqrt{(W\sin\gamma)^2 + (W\cos\gamma + B)^2}$$

Di bolina il vento apparente è più forte e più a prua di quello reale, in poppa è più debole. L'app applica poi la stessa regola a tutte le ore dell'archivio e mostra quante volte la rotta, all'andata e al ritorno, cade in ciascuna andatura.`,
    limits: 'Gli angoli che separano le andature sono convenzionali e cambiano da barca a barca. Non considera onde, correnti, scarroccio e raffiche. Per navigare usa bollettini e carte ufficiali.',
    sources: ['stull10', 'openmeteo'],
  },
  {
    slug: 'aviazione', title: 'Vento sulla pista', group: 'Nautica, aviazione, sport',
    intro: 'Componente al traverso e frontale, e quota di ore in cui la pista è utilizzabile.',
    method: r`Con $\delta$ angolo fra pista e provenienza del vento, le componenti sono

$$V_{\text{traverso}} = V\sin\delta, \qquad V_{\text{frontale}} = V\cos\delta$$

Il numero dipinto sulla pista è la direzione magnetica divisa per 10. L'app aggiunge la declinazione del luogo per confrontarla con i dati, riferiti al nord geografico.

L'ICAO raccomanda un'utilizzabilità di almeno il 95%. Per il calcolo si usa un traverso massimo di 20 nodi per piste di riferimento da 1.500 m in su, 13 nodi fra 1.200 e 1.500 m, 10 nodi sotto 1.200 m. Le calme contano come ore utilizzabili.`,
    limits: 'Esercizio di studio, non pianificazione del volo. I limiti veri sono quelli del manuale dell\'aeromobile e del pilota. Servono METAR, TAF e raffiche.',
    sources: ['icao', 'faa', 'noaa'],
  },
  {
    slug: 'sport', title: 'Scelta dello spot', group: 'Nautica, aviazione, sport',
    intro: 'In quali mesi e in quali ore uno spot ha il vento giusto per surf, windsurf o parapendio.',
    method: `Indichi verso dove guarda lo spot: il mare aperto per una spiaggia, la valle per un decollo. L'app misura l'angolo fra quella direzione e la provenienza del vento: 0° è vento dal mare o dalla valle, 180° è vento da terra o dal monte.

Per il surf da onda si cerca di solito vento debole da terra, che ordina le onde. Per windsurf e kite vento laterale o diagonale verso riva, più sicuro di quello da terra. Per il parapendio brezza moderata e frontale al pendio. I valori iniziali sono scelte dell'app, da adattare al tuo livello e alla tua attrezzatura.`,
    limits: 'Non considera onde, fondale, termiche, turbolenza e raffiche. Il vento da terra può portare al largo. Chiedi sempre alla scuola o al club locale prima di uscire.',
    sources: ['stull17', 'openmeteo'],
  },
  {
    slug: 'stazione', title: 'Modello e stazione', group: 'Affidabilità dei dati',
    intro: 'Quanto sbaglia il modello in un punto, confrontato con le misure di una stazione meteo.',
    method: r`Le misure di ARPA Lombardia arrivano ogni 10 minuti in ora solare. L'app le riporta a UTC e ne fa la media attorno a ogni ora intera, da mezz'ora prima a mezz'ora dopo, perché il modello indica il vento a quell'istante. Un'ora conta solo con almeno il 60% delle misure. La direzione è una media vettoriale pesata con la velocità.

Sulle stesse ore, con $m_i$ modello e $s_i$ stazione, si calcolano errore medio ed errore tipico:

$$\text{errore medio} = \frac1n\sum (m_i - s_i), \qquad \text{errore tipico} = \frac1n\sum \left|m_i - s_i\right|$$

Il primo dice se il modello esagera sempre dalla stessa parte, il secondo quanto sbaglia in una singola ora. La correlazione dice se vento forte e debole arrivano negli stessi momenti. L'energia confronta le medie dei cubi, $\overline{m^3}/\overline{s^3}$: un piccolo errore di velocità diventa grande.

Lo scarto di direzione si misura sull'angolo più breve e solo quando entrambi segnano almeno 2 m/s: con vento debole la direzione è troppo instabile. La soglia è una scelta dell'app.`,
    limits: 'La stazione non è la verità assoluta: edifici e alberi vicini la frenano, e l\'altezza dell\'anemometro non compare nell\'elenco usato dall\'app, mentre il modello si riferisce a 10 m. Il modello descrive una maglia di chilometri, la stazione un punto. Il portale mette a disposizione solo gli ultimi mesi. Il risultato vale per quel luogo e quel periodo.',
    sources: ['arpaDati', 'arpaStazioni', 'wmo', 'openmeteo'],
  },
]
export const toolBySlug = (slug?: string) => TOOLS.find((t) => t.slug === slug)
