import type { RefKey } from './sources.ts'

const r = String.raw
export type LabKey = 'circolare' | 'weibull' | 'profilo' | 'geostrofico' | 'fohn' | 'brezza' | 'confronto' | 'petali'
export interface Section { title: string; body: string; deep?: boolean }
export interface Chapter { slug: string; title: string; thesis: string; sections: Section[]; lab?: LabKey[]; exercises: { q: string; a: string }[]; sources: RefKey[] }

/** Capitoli di studio. `deep` = derivazione, chiusa finche' non la si apre. */
export const CHAPTERS: Chapter[] = [
  {
    slug: 'direzioni', title: 'Dal telefono al nome del vento', thesis: 'Direzioni, settori, nord magnetico e sensori.',
    sections: [
      { title: 'Il vento si indica da dove viene', body: 'Una Tramontana soffia da nord verso sud. Una bandiera, invece, si stende verso dove il vento va. Confondere i due versi è l\'errore più comune: sposta il risultato di 180°.' },
      { title: 'Componenti del vento', deep: true, body: r`Si misura l'azimut di provenienza $\theta$ da nord in senso orario. Con $u$ positiva verso est, $v$ positiva verso nord e velocità $V$, le componenti del moto dell'aria sono

$$u = -V\sin\theta, \qquad v = -V\cos\theta$$

Il segno meno traduce «viene da» in «va verso». Per tornare indietro serve l'arcotangente a due argomenti, che distingue i quadranti:

$$\theta = \operatorname{atan2}(-u,\,-v) \bmod 360^\circ$$

Controllo: un vento di Ponente ha $\theta = 270^\circ$, quindi $u = V$ e $v = 0$. L'aria va verso est.` },
      { title: 'Dal grado al nome', body: r`Sedici venti dividono il cerchio in settori di 22,5°. Ogni nome vale per metà settore prima e metà dopo la sua direzione: la Tramontana va da 348,75° a 11,25°. Con i settori numerati da 0 a 15 l'indice è

$$k = \left\lfloor \frac{\theta + 11{,}25^\circ}{22{,}5^\circ} \right\rfloor \bmod 16$$` },
      { title: 'Nord magnetico e nord geografico', body: 'L\'ago della bussola segue il campo magnetico terrestre, che non punta esattamente al polo. L\'angolo fra i due nord si chiama declinazione. Cambia da luogo a luogo e di anno in anno.' },
      { title: 'Il modello magnetico', deep: true, body: r`Con declinazione $D$ positiva verso est, la direzione geografica è $\theta_g = \theta_m + D$. Il World Magnetic Model 2025 descrive il campo come gradiente di un potenziale in armoniche sferiche:

$$W = a\sum_{n=1}^{12}\left(\frac{a}{r}\right)^{n+1}\sum_{m=0}^{n}\left(g_n^m\cos m\lambda + h_n^m\sin m\lambda\right)\breve P_n^m(\sin\varphi')$$

Dalle componenti nord $X$ ed est $Y$ si ricava $D = \operatorname{atan2}(Y, X)$. Il calcolo dell'app coincide con i 100 valori di prova pubblicati dalla NOAA. Il modello vale fino al 2030. Non conosce ferro, cavi e magneti vicini, che spostano la bussola molto più della declinazione.` },
      { title: 'Dal telefono alla direzione', body: 'In piano conta il bordo alto dello schermo, come in una bussola. Alzando il telefono conta dove guarda il retro. Su iPhone il giroscopio segue i movimenti e la bussola corregge il nord poco per volta, solo quando il telefono è quasi in piano.' },
      { title: 'Le rotazioni del sensore', deep: true, body: r`Il browser fornisce tre angoli, $\alpha, \beta, \gamma$, cioè tre rotazioni successive. La rotazione completa è

$$R = R_z(\alpha)\,R_x(\beta)\,R_y(\gamma)$$

Le colonne di $R$ sono gli assi del telefono visti da terra, con $x$ verso est, $y$ verso nord e $z$ in alto. Per il vettore scelto $\mathbf p$ l'azimut è $\theta = \operatorname{atan2}(p_x,\,p_y)$. Il passaggio fra bussola e orizzonte avviene fra 41° e 57° di inclinazione; in mezzo la vista resta quella di prima.` },
    ],
    exercises: [
      { q: 'Un vento ha componenti u = 3 m/s e v = −3 m/s. Da dove viene e quanto è forte?', a: r`$\theta = \operatorname{atan2}(-3, 3) = -45^\circ \rightarrow 315^\circ$: è Maestrale. La velocità è $\sqrt{9+9} \approx 4{,}2$ m/s.` },
      { q: 'La bussola segna 90° in un luogo con declinazione 4° est. Qual è la direzione geografica?', a: r`$90^\circ + 4^\circ = 94^\circ$. Il nord magnetico sta a est di quello geografico, quindi ogni lettura magnetica va aumentata.` },
      { q: 'A quale settore appartiene una direzione di 349°?', a: r`$(349 + 11{,}25)/22{,}5 = 16{,}01$. La parte intera è 16, che modulo 16 dà 0: Tramontana.` },
    ],
    sources: ['noaa', 'wmo'],
  },
  {
    slug: 'leggere-la-rosa', title: 'Leggere la rosa statistica', thesis: 'Una distribuzione a due variabili su un grafico polare.', lab: ['petali'],
    sections: [
      { title: 'Che cosa mostra', body: 'La rosa statistica riassume migliaia di osservazioni. Ogni petalo punta verso la direzione da cui il vento viene. La lunghezza dice quanto spesso accade, i colori dividono le ore per velocità. La percentuale delle calme sta al centro, perché una calma non ha direzione.' },
      { title: 'La tabella dietro il grafico', body: r`Direzione e velocità sono due variabili osservate insieme. Se $n_{ij}$ è il numero di ore nel settore $i$ e nella classe di velocità $j$, su $N$ ore totali, la frequenza congiunta è $f_{ij} = n_{ij}/N$. Sommando sulle velocità si ottiene la frequenza di ogni direzione, sommando sulle direzioni quella di ogni velocità:

$$f_{i\cdot} = \sum_j f_{ij}, \qquad f_{\cdot j} = \sum_i f_{ij}, \qquad \sum_{i,j} f_{ij} + f_{\text{calma}} = 1$$

La distribuzione delle velocità dentro un settore, $f_{ij}/f_{i\cdot}$, è una distribuzione condizionata: risponde a «quando soffia da qui, quanto è forte?».` },
      { title: 'L\'inganno dell\'area', deep: true, body: r`L'occhio confronta le aree, ma di solito la frequenza è scritta nella lunghezza. Un petalo di apertura $\Delta\theta$ e raggio $r$ ha area $\tfrac12 r^2\Delta\theta$. Se $r \propto f$, una frequenza doppia occupa un'area quadrupla.

Con $r \propto \sqrt f$ l'area diventa proporzionale alla frequenza, ma si legge peggio il valore sull'anello. Nessuna delle due scelte è sbagliata: va dichiarata. Per confrontare con precisione conviene la tabella o un grafico a barre.` },
      { title: 'L\'inganno dell\'arrotondamento', deep: true, body: r`Molte stazioni arrotondano la direzione a 10°. Con 16 settori, quattro di essi raccolgono tre valori (per esempio 350°, 0° e 10° per il nord) e dodici ne raccolgono due. Un vento uniforme apparirebbe con petali da $3/36 = 8{,}3\%$ e da $2/36 = 5{,}6\%$.

L'app considera ogni valore arrotondato come un intervallo e divide l'osservazione fra i settori in proporzione. Un vento uniforme torna a dare $6{,}25\%$ ovunque.` },
      { title: 'Le calme', body: 'La soglia di calma cambia la rosa. La guida dell\'Organizzazione meteorologica mondiale indica 0,2 m/s, le osservazioni aeronautiche 0,5 m/s, circa un nodo. L\'app usa 0,5 m/s: sotto questa velocità la direzione è poco affidabile.' },
    ],
    exercises: [
      { q: 'In un anno di 8.760 ore ci sono 438 ore di calma e 1.314 ore di vento da nord-ovest. Qual è la frequenza del nord-ovest sul totale e fra le sole ore ventose?', a: r`Sul totale $1314/8760 = 15{,}0\%$. Fra le ore ventose $1314/(8760-438) = 15{,}8\%$. Bisogna sempre dire quale delle due si usa.` },
      { q: 'Un petalo è lungo il doppio di un altro. Quanto è più grande la sua area?', a: 'Quattro volte, a parità di apertura. La frequenza però è solo doppia.' },
      { q: 'Perché confrontare due rose con scale radiali diverse è scorretto?', a: 'Perché la lunghezza dei petali non è più confrontabile: un petalo al bordo può valere il 10% in una rosa e il 30% nell\'altra. Nel confronto fra città l\'app usa la stessa scala per tutte.' },
    ],
    sources: ['wmo', 'wmoAero', 'faa'],
  },
  {
    slug: 'statistica-circolare', title: 'Statistica circolare', thesis: 'Perché la media di 350° e 10° è nord e non sud.', lab: ['circolare'],
    sections: [
      { title: 'La media sbagliata', body: 'La media aritmetica di 350° e 10° è 180°: sud, l\'opposto della risposta giusta. Il problema nasce dallo zero, scelto per convenzione. Sul cerchio 359° e 1° sono vicini, ma i numeri non lo sanno. La soluzione è trattare ogni direzione come una freccia e sommare le frecce.' },
      { title: 'Vettore medio', body: r`Ogni direzione $\theta_i$ diventa un versore. Le medie delle componenti sono

$$\bar C = \frac1n\sum\cos\theta_i, \qquad \bar S = \frac1n\sum\sin\theta_i$$

La direzione media è $\bar\theta = \operatorname{atan2}(\bar S, \bar C)$ e la lunghezza $R = \sqrt{\bar C^2 + \bar S^2}$ misura la concentrazione: 1 se il vento viene sempre dalla stessa parte, vicino a 0 se le direzioni si annullano. La deviazione standard circolare è $\sqrt{-2\ln R}$, in radianti.` },
      { title: 'Media delle direzioni e vento medio', body: 'Sono due domande diverse. La direzione media dà lo stesso peso a ogni ora. Il vento vettoriale medio pesa ogni direzione con la velocità e dice dove si sposterebbe l\'aria in un anno. Il rapporto fra il modulo del vento vettoriale e la velocità media si chiama persistenza: è alto per gli alisei, basso dove il vento cambia spesso.' },
      { title: 'Da dove viene la deviazione standard', deep: true, body: r`Per una distribuzione normale avvolta sul cerchio, con varianza $\sigma^2$, il valore atteso del versore è

$$E\left[e^{i\theta}\right] = e^{i\mu - \sigma^2/2}$$

Il suo modulo è $R = e^{-\sigma^2/2}$. Invertendo si ottiene $\sigma = \sqrt{-2\ln R}$, che per dati molto concentrati coincide con la deviazione standard ordinaria.` },
      { title: 'La distribuzione di von Mises', deep: true, body: r`È l'analogo della normale sul cerchio:

$$f(\theta) = \frac{1}{2\pi I_0(\kappa)}\,e^{\kappa\cos(\theta - \mu)}$$

$\kappa$ è la concentrazione e $I_0$ la funzione di Bessel modificata di ordine zero, che normalizza l'area. Con $\kappa = 0$ la distribuzione è uniforme. La stima di massima verosimiglianza risolve $I_1(\kappa)/I_0(\kappa) = R$; l'app usa l'approssimazione a tratti di Fisher.` },
      { title: 'Il test di Rayleigh e i suoi limiti', deep: true, body: r`L'ipotesi nulla è che le direzioni siano uniformi. La statistica è $z = nR^2$ e, per $n$ grande, $p \approx e^{-z}$.

Due avvertenze. Il test cerca una sola direzione preferita: una brezza che alterna est e ovest dà $R \approx 0$ e non viene riconosciuta. Inoltre presume osservazioni indipendenti, mentre il vento di un'ora somiglia a quello dell'ora prima. Con autocorrelazione $\rho_1$ il numero effettivo di dati è circa

$$n_{\text{eff}} \approx n\,\frac{1-\rho_1}{1+\rho_1}$$

Su migliaia di ore $p$ risulta quasi sempre minuscolo: guarda $R$, non solo $p$.` },
    ],
    exercises: [
      { q: 'Calcola direzione media, R e deviazione standard circolare di 350°, 10° e 30°.', a: r`$\sum\cos = 2{,}836$, $\sum\sin = 0{,}500$. La media è $\operatorname{atan2}(0{,}5;\ 2{,}836) = 10^\circ$. $R = 2{,}879/3 = 0{,}960$. La deviazione è $\sqrt{-2\ln 0{,}960} = 0{,}286$ rad, circa $16{,}4^\circ$.` },
      { q: 'Con n = 100 e R = 0,10 si può escludere che le direzioni siano uniformi?', a: r`$z = 100\cdot 0{,}01 = 1$ e $p \approx e^{-1} = 0{,}37$. No: un valore simile capita spesso per caso.` },
      { q: 'Un anno di dati orari ha autocorrelazione 0,9. Quante osservazioni indipendenti vale, circa?', a: r`$8760\cdot 0{,}1/1{,}9 \approx 461$, circa il 5% delle ore.` },
    ],
    sources: ['berens', 'fisher'],
  },
  {
    slug: 'energia', title: 'Weibull e potenza del vento', thesis: 'Perché la velocità media non basta per stimare l\'energia.', lab: ['weibull'],
    sections: [
      { title: 'Il cubo della velocità', body: r`In un secondo una sezione $A$ è attraversata da una massa d'aria $\rho A V$. La sua energia cinetica al secondo, cioè la potenza, è

$$P = \tfrac12\,\rho\,A\,V^3$$

Se la velocità raddoppia la potenza diventa otto volte tanto. Poche ore di vento forte contano più di molte ore di vento debole.` },
      { title: 'La media inganna', body: 'Due luoghi con la stessa velocità media possono avere energie molto diverse. In uno il vento è costante, nell\'altro alterna calme e burrasche: il secondo ha più energia, perché il cubo premia i valori alti. Serve l\'intera distribuzione delle velocità.' },
      { title: 'La distribuzione di Weibull', body: r`Descrive bene molte serie di vento con due parametri: la scala $c$, vicina alla velocità tipica, e la forma $k$, che è bassa per venti irregolari e alta per venti costanti.

$$f(V) = \frac kc\left(\frac Vc\right)^{k-1}e^{-(V/c)^k}$$

È un modello, non una legge. Può sbagliare con molte calme o con due regimi di vento sovrapposti: confronta sempre la curva con l'istogramma.` },
      { title: 'Momenti e stima dei parametri', deep: true, body: r`Con la sostituzione $x = (V/c)^k$ ogni momento si riduce alla funzione gamma:

$$\overline{V^m} = c^m\,\Gamma\!\left(1 + \frac mk\right)$$

La media è $c\,\Gamma(1+1/k)$ e la densità di potenza $\tfrac12\rho\,c^3\,\Gamma(1+3/k)$. La massima verosimiglianza porta a un'equazione in $k$, che l'app risolve con il metodo di Newton:

$$\frac{\sum V_i^k\ln V_i}{\sum V_i^k} - \frac1k - \frac1n\sum\ln V_i = 0, \qquad c = \left(\frac1n\sum V_i^k\right)^{1/k}$$` },
      { title: 'Il limite di Betz', deep: true, body: r`Una turbina non può fermare tutta l'aria: se lo facesse, altra aria non passerebbe. Sia $V$ la velocità a monte, $V(1-a)$ sul rotore e $V(1-2a)$ a valle. La potenza estratta è forza per velocità:

$$P = 2\rho A V^3\,a(1-a)^2 \quad\Rightarrow\quad C_p = 4a(1-a)^2$$

Annullando la derivata, $4(1-a)(1-3a) = 0$, si trova $a = 1/3$ e

$$C_{p,\max} = \frac{16}{27} \approx 0{,}593$$

È un limite della meccanica dei fluidi, non della tecnologia.` },
    ],
    exercises: [
      { q: 'Con k = 2 e c = 6 m/s calcola velocità media e densità di potenza. Quanto si sbaglia usando il cubo della media?', a: r`$\bar V = 6\,\Gamma(1{,}5) = 5{,}32$ m/s. $\overline{V^3} = 216\,\Gamma(2{,}5) = 287$, quindi $\tfrac12\cdot 1{,}225\cdot 287 = 176$ W/m². Il cubo della media è 150: si perderebbe quasi metà dell'energia, perché il rapporto vale 1,91.` },
      { q: 'Potenza di una turbina di 100 m di diametro con Cp = 0,42 e vento di 8 m/s, al livello del mare.', a: r`$A = 7854$ m². $P = \tfrac12\cdot 1{,}225\cdot 7854\cdot 512\cdot 0{,}42 \approx 1{,}03$ MW.` },
      { q: 'Un venditore promette un rotore con rendimento del 70% sull\'energia del vento. È possibile?', a: 'No, per un rotore libero nel flusso: il limite di Betz è 59,3%. Un numero più alto usa una definizione diversa, per esempio un\'area più piccola di quella che cattura davvero il vento.' },
    ],
    sources: ['betz', 'weibullErr', 'stull17'],
  },
  {
    slug: 'profilo', title: 'Il vento e la quota', thesis: 'Il suolo frena l\'aria: di quanto dipende dalla rugosità.', lab: ['profilo'],
    sections: [
      { title: 'Perché a 10 metri', body: 'Vicino al suolo la velocità cambia molto in pochi metri. Senza una quota comune due stazioni non sarebbero confrontabili: la convenzione è 10 m in campo aperto. Una turbina, una finestra e un campo di mais vivono a quote diverse, quindi il dato va trasferito.' },
      { title: 'Il profilo logaritmico', body: r`In condizioni neutre, cioè senza forti differenze di temperatura fra suolo e aria:

$$V(z) = \frac{u_*}{\kappa}\ln\frac{z}{z_0}$$

$z_0$ è la rugosità, la quota a cui il vento si annulla sulla carta; $u_*$ è la velocità d'attrito e $\kappa \approx 0{,}4$ la costante di von Kármán. Valori tipici di $z_0$: 0,0002 m per il mare calmo, 0,03 m per un prato, 0,1 m per campi con siepi rade, 0,5 m per periferie e boschi radi, 1 m o più per città e foreste.` },
      { title: 'Derivazione', deep: true, body: r`Nei primi metri lo sforzo di taglio $\tau$ è quasi costante. Si definisce $u_*^2 = \tau/\rho$. I vortici che trasportano quantità di moto non possono essere più grandi della distanza dal suolo, quindi la lunghezza di mescolamento è $\ell = \kappa z$ e

$$u_* = \kappa z\,\frac{\partial V}{\partial z} \quad\Rightarrow\quad \frac{\partial V}{\partial z} = \frac{u_*}{\kappa z}$$

Integrando da $z_0$, dove $V = 0$, si ottiene il logaritmo. Il rapporto fra due quote elimina $u_*$:

$$\frac{V(z_2)}{V(z_1)} = \frac{\ln(z_2/z_0)}{\ln(z_1/z_0)}$$` },
      { title: 'La legge di potenza e la stabilità', body: r`In ingegneria si usa spesso $V(z) = V_{10}(z/10)^\alpha$, con $\alpha$ circa 0,14 in campo aperto. È una formula empirica. L'esponente reale cambia nel giorno: di giorno il riscaldamento mescola l'aria e $\alpha$ è basso; di notte l'aria fredda ristagna al suolo e $\alpha$ sale anche oltre 0,3. Per questo l'app, quando può, lo ricava ora per ora dai dati a 10 e a 100 m.` },
    ],
    exercises: [
      { q: 'A 10 m su un prato (z₀ = 0,03 m) il vento è 5 m/s. Quanto vale a 80 m?', a: r`$5\cdot\ln(80/0{,}03)/\ln(10/0{,}03) = 5\cdot 7{,}889/5{,}809 = 6{,}8$ m/s.` },
      { q: 'Nello stesso caso, quanto vale la velocità d\'attrito?', a: r`$u_* = 0{,}4\cdot 5/5{,}809 = 0{,}34$ m/s.` },
      { q: 'I dati danno 4 m/s a 10 m e 7,2 m/s a 100 m. Qual è l\'esponente e che cosa suggerisce?', a: r`$\alpha = \log_{10}(7{,}2/4) = 0{,}26$. È più alto di 0,14: terreno rugoso oppure aria stabile, tipica della notte.` },
    ],
    sources: ['stull18', 'holton'],
  },
  {
    slug: 'geostrofico', title: 'Pressione e vento geostrofico', thesis: 'Perché il vento gira attorno alle depressioni invece di riempirle.', lab: ['geostrofico'],
    sections: [
      { title: 'Due forze in equilibrio', body: 'La differenza di pressione spinge l\'aria verso la bassa pressione. La rotazione terrestre la devia verso destra nell\'emisfero nord. In quota, dove l\'attrito è trascurabile, le due forze si bilanciano e l\'aria scorre parallela alle isobare, con la bassa pressione a sinistra. Più le isobare sono fitte, più il vento è forte.' },
      { title: 'La formula', body: r`Con $f = 2\Omega\sin\varphi$ parametro di Coriolis e $\partial p/\partial n$ gradiente di pressione perpendicolare alle isobare:

$$V_g = \frac{1}{\rho f}\left|\frac{\partial p}{\partial n}\right|$$

A 45° di latitudine $f \approx 1{,}03\cdot 10^{-4}\ \text{s}^{-1}$. Un gradiente di 1 hPa ogni 100 km vale circa 8 m/s al livello del mare.` },
      { title: 'Derivazione', deep: true, body: r`Le equazioni del moto orizzontale senza attrito sono

$$\frac{du}{dt} = -\frac1\rho\frac{\partial p}{\partial x} + fv, \qquad \frac{dv}{dt} = -\frac1\rho\frac{\partial p}{\partial y} - fu$$

Se l'accelerazione è piccola rispetto alla forza di Coriolis i termini a sinistra si trascurano e restano

$$u_g = -\frac{1}{\rho f}\frac{\partial p}{\partial y}, \qquad v_g = \frac{1}{\rho f}\frac{\partial p}{\partial x}$$

Il prodotto scalare fra vento e gradiente è nullo: il vento è parallelo alle isobare. L'approssimazione vale se il numero di Rossby $Ro = V/(fL)$ è molto minore di 1.` },
      { title: 'Vicino al suolo', body: 'L\'attrito rallenta l\'aria e indebolisce la deviazione, perché la forza di Coriolis dipende dalla velocità. Il vento taglia allora le isobare verso la bassa pressione, di poco sul mare e di più su terreni rugosi. L\'aria converge nella depressione e sale: da qui nubi e pioggia. Attorno agli anticicloni accade il contrario.' },
      { title: 'Che cosa vede la rosa', body: 'La rosa di un luogo pianeggiante e aperto riflette le configurazioni di pressione più frequenti. Vicino a monti e coste prevalgono invece canalizzazione e brezze: la direzione dipende dalla valle più che dalle isobare.' },
    ],
    exercises: [
      { q: 'Le isobare sono tracciate ogni 4 hPa e distano 250 km a 45° di latitudine. Quanto vale il vento geostrofico?', a: r`Il gradiente è 1,6 hPa ogni 100 km. $V_g = 1{,}6\cdot 7{,}9 \approx 12{,}7$ m/s, circa 46 km/h.` },
      { q: 'Perché la formula non si usa vicino all\'equatore?', a: r`Perché $\sin\varphi \to 0$, quindi $f \to 0$ e la formula darebbe velocità infinite. Senza deviazione l'aria va direttamente verso la bassa pressione.` },
      { q: 'Confronta il numero di Rossby di una perturbazione (V = 10 m/s, L = 1.000 km) e di una brezza (V = 5 m/s, L = 20 km) a 45°.', a: r`Perturbazione: $10/(1{,}03\cdot10^{-4}\cdot10^6) \approx 0{,}1$, il bilancio geostrofico regge. Brezza: $5/(1{,}03\cdot10^{-4}\cdot2\cdot10^4) \approx 2{,}4$, la rotazione conta poco e la brezza soffia dal mare quasi in linea retta.` },
    ],
    sources: ['stull10', 'holton'],
  },
  {
    slug: 'brezze', title: 'Brezze e orografia', thesis: 'Il vento nato vicino a casa: mare, valli, montagne.', lab: ['brezza', 'fohn'],
    sections: [
      { title: 'Brezza di mare e di terra', body: 'Di giorno la terra si scalda più del mare. L\'aria sopra la terra si dilata e sale, in basso arriva aria fresca dal mare. Di notte la terra si raffredda di più e il verso si inverte, con vento più debole. In una rosa annuale compaiono due petali opposti; separando giorno e notte si vede l\'alternanza.' },
      { title: 'Quanto accelera una brezza', deep: true, body: r`Il teorema della circolazione di Bjerknes lega la circolazione $C$ alla differenza di temperatura fra terra e mare. Su un circuito chiuso fra le pressioni $p_0$ e $p_1$:

$$\frac{dC}{dt} = R_d\,\ln\frac{p_0}{p_1}\,\left(\overline T_{\text{terra}} - \overline T_{\text{mare}}\right)$$

Dividendo per la lunghezza del circuito, $2(L+h)$, si ha l'accelerazione media. Il valore risulta grande: nella realtà attrito e rimescolamento fermano la brezza a pochi metri al secondo.` },
      { title: 'Valli e pendii', body: 'I pendii al sole scaldano l\'aria, che risale: è il vento anabatico. La valle intera si scalda più della pianura e nel pomeriggio richiama aria verso monte. Di notte l\'aria fredda scende lungo i pendii, vento catabatico, e scorre verso la pianura. In una valle la rosa ha quasi solo due direzioni, quelle dell\'asse.' },
      { title: 'Föhn', body: r`L'aria che sale un versante si raffredda di circa 9,8 °C ogni chilometro finché resta non satura. Quando condensa, il calore liberato riduce il raffreddamento a circa 5-7 °C per chilometro. Se l'acqua cade come pioggia, l'aria scende dall'altra parte secca e si scalda di 9,8 °C per chilometro lungo tutta la discesa. Arriva quindi più calda e più secca di com'era partita.

È lo schema classico. In molti casi reali conta di più l'aria che scende da quote alte, già calda e secca in termini potenziali, anche senza pioggia sopravento.` },
      { title: 'Bora e varchi', body: 'La Bora è aria fredda e densa che si accumula dietro una catena bassa e trabocca dai varchi. Il restringimento e la discesa la accelerano, come l\'acqua che scavalca uno sbarramento. Al contrario del föhn arriva fredda, perché parte molto più fredda dell\'aria che trova.' },
    ],
    exercises: [
      { q: 'Aria a 20 °C sale da 0 a 2.800 m con condensazione da 800 m (raffreddamento 6 °C/km), poi scende a 0 m secca. Con che temperatura arriva?', a: r`Salita: $20 - 0{,}8\cdot9{,}8 - 2\cdot6 = 0{,}2$ °C. Discesa: $0{,}2 + 2{,}8\cdot9{,}8 = 27{,}6$ °C. Il guadagno è 7,6 °C.` },
      { q: 'Terra più calda del mare di 10 °C, circuito fra 1.000 e 900 hPa, lungo 20 km e alto 1 km. Quanto vale l\'accelerazione media?', a: r`$dC/dt = 287\cdot\ln(1000/900)\cdot10 = 302$ m²/s². Diviso per 42.000 m dà $0{,}0072$ m/s². In un'ora sarebbero 26 m/s: l'attrito è indispensabile per spiegare le brezze reali.` },
      { q: 'Una rosa annuale ha due petali uguali, est e ovest. Quanto vale R, circa, e che cosa conviene fare?', a: r`Le due direzioni si annullano e $R \approx 0$, anche se il vento è tutt'altro che casuale. Conviene separare giorno e notte, oppure raddoppiare gli angoli prima di calcolare la media.` },
    ],
    sources: ['stull17', 'holton'],
  },
  {
    slug: 'confronto', title: 'Città a confronto', thesis: 'Coste, pianura e valli alpine con gli stessi dati e la stessa scala.', lab: ['confronto'],
    sections: [
      { title: 'Che cosa confrontare', body: 'Le sei città scelte rappresentano ambienti diversi: Mantova in pianura interna, Trieste e Genova su golfi ai piedi dei rilievi, Cagliari e Palermo sulle isole, Bolzano in una conca alpina. Confronta la percentuale di calme, la velocità media, la concentrazione R e la differenza fra giorno e notte.' },
      { title: 'Come leggere le differenze', body: 'Prima di spiegare una differenza con il clima, escludi le altre cause: periodo diverso, scala diversa, quota della stazione, ostacoli. Qui periodo, fonte e scala sono uguali per tutte. Resta un limite comune: una maglia di 9-25 km mescola mare, costa e monti nello stesso valore.' },
      { title: 'Quando il modello sbaglia', deep: true, body: 'La rianalisi combina osservazioni e modello su celle larghe. In una valle stretta la cella contiene cime e fondovalle, quindi direzione e velocità sono medie che nessuno misura. Le raffiche di Bora, legate a varchi di pochi chilometri, risultano smorzate. Il controllo giusto è caricare un CSV di una stazione vicina e confrontare le due rose: lo scarto è un risultato, non un difetto da nascondere.' },
    ],
    exercises: [
      { q: 'Due città hanno la stessa velocità media, ma una ha il 30% di calme e l\'altra il 5%. Quale ha più energia eolica?', a: 'Non si può dire con certezza, ma è probabile la prima: per avere la stessa media con più calme deve avere più ore di vento forte, e l\'energia dipende dal cubo. Serve la distribuzione completa.' },
      { q: 'Il modello indica 3 m/s di media, una stazione in centro 1,5 m/s. Quale dei due è sbagliato?', a: 'Forse nessuno. Il modello rappresenta un\'area ampia a 10 m su terreno medio, la stazione un punto riparato dagli edifici. Misurano cose diverse.' },
    ],
    sources: ['openmeteo', 'stull17'],
  },
  {
    slug: 'progetti', title: 'Due progetti completi', thesis: 'Inquinamento urbano e transizione energetica, dai dati alla relazione.',
    sections: [
      { title: 'Progetto 1: da dove arriva l\'inquinamento', body: 'Domanda: con quali venti le polveri sottili sono più alte in una stazione? Materiali: un CSV orario di vento e uno di concentrazioni, dagli archivi dell\'agenzia ambientale regionale. Passi: allinea gli orari, escludi le calme e contale a parte, raggruppa per settore, calcola la concentrazione media e il numero di ore, disegna le due rose affiancate.' },
      { title: 'L\'indicatore da usare', deep: true, body: r`La media per settore può dipendere da pochi episodi. Un indicatore più robusto è la probabilità condizionata: fissata una soglia alta, per esempio il 75° percentile, per ogni settore $i$ si calcola

$$\mathrm{CPF}_i = \frac{m_i}{n_i}$$

con $n_i$ ore di vento dal settore e $m_i$ quelle sopra soglia. Un settore con CPF alta indica una possibile sorgente in quella direzione. Se $n_i$ è piccolo il valore è incerto: riporta sempre anche $n_i$.

Un'associazione non basta a dimostrare una causa. Una certa direzione può coincidere con aria fredda, inversione termica e riscaldamenti accesi.` },
      { title: 'Progetto 2: una turbina per la scuola', body: 'Domanda: quanta parte dei consumi coprirebbe una piccola turbina? Passi: carica i dati del luogo nella pagina Dati, apri lo strumento Energia, scegli diametro e potenza di un modello reale, confronta la produzione con le bollette, ripeti con mozzo a 15 e a 30 m. Chiudi con un\'analisi di sensibilità: di quanto cambia il risultato se la velocità vera è inferiore del 10%?' },
      { title: 'La sensibilità', deep: true, body: r`Finché la turbina lavora sotto la potenza nominale $P \propto V^3$, quindi un errore relativo piccolo sulla velocità si triplica: $\Delta P/P \approx 3\,\Delta V/V$. Con il 10% in meno la potenza cala del $1 - 0{,}9^3 = 27\%$. È il motivo per cui una stima da modello non basta per decidere.` },
      { title: 'Come valutare il lavoro', body: 'Una buona relazione dichiara fonte e periodo dei dati, soglia di calma, numero di ore per settore e scala dei grafici. Separa ciò che i dati mostrano da ciò che si suppone. Indica almeno un modo in cui la conclusione potrebbe essere sbagliata.' },
    ],
    exercises: [
      { q: 'Dal settore SE arrivano 40 ore di vento, 18 delle quali sopra soglia. Dal settore O 600 ore, 120 sopra soglia. Calcola la CPF e commenta.', a: r`SE: $18/40 = 45\%$. O: $120/600 = 20\%$. Il sud-est è più associato a valori alti, ma con 40 ore l'errore standard è circa $\sqrt{0{,}45\cdot0{,}55/40} = 8\%$. Il segnale c'è, la stima è imprecisa.` },
      { q: 'Una turbina produce 10.000 kWh con la velocità del modello. Quanto produrrebbe, circa, con un vento inferiore del 15%?', a: r`$0{,}85^3 = 0{,}61$: circa 6.100 kWh, se lavora quasi sempre sotto la potenza nominale.` },
    ],
    sources: ['stull17', 'openmeteo', 'betz'],
  },
]
export const chapterBySlug = (slug?: string) => CHAPTERS.find((c) => c.slug === slug)
