# Rosa dei venti: progetto e decisioni

Approvato il 26 dicembre 2026.

## Scopo

Uno strumento personale, pubblicato su GitHub, per orientarsi con la rosa dei venti e per studiare il vento a livello universitario: dai nomi delle direzioni alla statistica, fino agli usi in edilizia, energia, ambiente, navigazione e agricoltura.

L'app tiene collegate due rose diverse:

- **rosa classica:** nomi e direzioni dei venti;
- **rosa statistica:** quanto spesso e quanto forte soffia il vento da ogni direzione, in un luogo e in un periodo.

## Decisioni

La colonna «Origine» distingue le scelte di Pietro (P) dalle proposte di Claude (C), sempre modificabili.

| Tema | Scelta | Origine |
|---|---|---|
| Destinazione | uso personale, app pubblica, non in vendita | P |
| Chat | AI sul PC; sul telefono risposte prese dai testi dell'app, senza AI | P |
| Dati | Open-Meteo e importazione di CSV | P |
| Strumenti pratici | calcolatori con formule, ipotesi e limiti visibili | P |
| Telefono | in piano è una bussola; alzato mostra l'orizzonte con i nomi dei venti | P |
| Livello didattico | università | P |
| Rimandati | modello di dispersione degli inquinanti, immagine della fotocamera | P |
| Venti | 8 principali e 8 intermedi: gradi, origine del nome, caratteristiche, stagione, zone tipiche | P |
| Luoghi | ricerca libera nel mondo; confronto pronto fra Mantova, Trieste, Genova, Cagliari, Palermo, Bolzano | P |
| Venti locali | schede per Bora e Föhn; cenni storici brevi, niente proverbi | C |
| Teoria | due livelli: intuizione e derivazione completa | C |
| Didattica | esercizi svolti e quiz; niente schede per docenti, perché l'uso è personale | C |
| Tetti della chat | 3 € a settimana e 20 domande al giorno, separati dalle altre app | C |
| Fornitore AI | Anthropic fino all'8 gennaio 2027, poi OpenAI; embedding sempre OpenAI | C |
| Accesso | nessuna pagina di accesso: la porta è aperta solo su questo PC | C |
| Vista 3D | rosa classica in rilievo e rosa statistica a colonne, guidate dal telefono; la rosa piana resta il riferimento per leggere i valori | P |
| Calma | sotto 0,5 m/s | C |
| Ore | solari locali, senza ora legale, così le brezze restano allineate al Sole | C |
| Misure di stazione | ARPA Lombardia da dati.lombardia.it (CC0), lette dal browser; altrove CSV. Media centrata sull'ora, direzione confrontata da 2 m/s | C |
| Pubblicazione | repository `rosa-venti`, licenza MIT, GitHub Pages | C |

## Struttura

- **Frontend:** React, TypeScript, Vite, Tabler; installabile come PWA. Three.js per la vista 3D, caricato solo quando si apre.
- **Calcoli:** nel browser, in TypeScript. Funzionano su PC e telefono.
- **Backend, solo sul PC:** Spring Boot, Java 21, PostgreSQL con pgvector, Docker. Serve alla chat.
- **Base di partenza:** Meccanica quantistica per struttura, ricerca e chat; Sistema solare per il modulo di puntamento.
- **GitHub Pages:** tutta l'app tranne la chat AI. Serve anche per i sensori, che richiedono HTTPS.
- **Dati pronti:** le sei città hanno cinque anni di dati preparati da GitHub a ogni pubblicazione e una volta al mese. Se mancano, l'app li chiede a Open-Meteo.

## Regole

1. **Il vento si indica da dove viene.** 0° = nord, 90° = est. Il verso in cui va è l'opposto e ogni strumento dice quale dei due usa.
2. **I numeri li calcola il motore.** La chat spiega e rimanda agli strumenti, non fa conti.
3. **Ogni calcolo si confronta** con una formula esatta o con un calcolo indipendente in Python.
4. **Nord geografico e magnetico restano distinti.** La bussola si corregge con la declinazione del luogo e a mano.
5. **Le calme si contano a parte**, senza assegnarle a una direzione.
6. **I limiti si dichiarano.** I dati di modello descrivono male brezze locali, valli e città; per queste servono dati di stazione.
7. **Ogni soglia e ogni scheda ha una fonte.**
8. **La posizione** resta sul dispositivo, salvo le coordinate inviate a Open-Meteo per chiedere i dati.
9. **Non è uno strumento di sicurezza.** Volo, navigazione, trattamenti fitosanitari e impianti richiedono fonti ufficiali e, dove previsto, un tecnico. L'avviso compare nelle sezioni interessate.

## Strade valutate

- **Unire la struttura di Meccanica quantistica e il puntamento di Sistema solare (scelta).** Parti già provate, chiave AI mai esposta.
- **Solo PWA, senza backend.** Più semplice, ma esporrebbe la chiave AI oppure rinuncerebbe alla chat.
- **Una sezione in più in Sistema solare.** Meno codice, ma due scopi nella stessa app.

## Fasi

Ogni fase comprende test e guida HTML in `docs/` e parte dopo il via di Pietro.

| Fase | Contenuto | Si chiude quando | Stato |
|---|---|---|---|
| F0 | Struttura, Docker, Tabler, navigazione, avvio dal Desktop, predisposizione di Pages | l'app si apre sul PC e, dopo il push, sull'iPhone | sviluppata, pubblicata |
| F1 | Rosa classica: 16 direzioni, schede al tocco, bussola in piano, orizzonte, declinazione, correzione a mano, trascinamento su PC | sull'iPhone le 8 direzioni principali sono corrette, entro l'errore della bussola | confermata da Pietro sul telefono |
| F2 | Dati e rosa statistica: Open-Meteo, CSV, periodo, stagione, ora, classi di velocità, calme | le frequenze sommano a 100% e coincidono con il calcolo in Python | confermata da Pietro |
| F3 | Edifici ed energia: ventilazione naturale, distribuzione di Weibull, profilo del vento con la quota, energia di una turbina | i risultati coincidono con casi noti | confermata da Pietro |
| F4 | Ambiente e agricoltura: settore sottovento sulla mappa, barriere frangivento, finestre con minor rischio di deriva | ogni soglia ha fonte e limite dichiarato | confermata da Pietro |
| F5 | Nautica, aviazione, sport: andature, vento al traverso, direzioni adatte a uno spot | il vento al traverso coincide con la formula esatta | confermata da Pietro |
| F6 | Didattica universitaria: statistica circolare, lettura dei grafici polari, gradiente di pressione e vento geostrofico, brezze e orografia, confronto fra città, progetti su energia e inquinamento | ogni modulo ha derivazione, fonti ed esercizi svolti | confermata da Pietro |
| F7 | Ricerca e chat: citazione del brano, rifiuto dei temi estranei, voce, tetti; sul telefono risposte dai testi | la fonte giusta è fra le prime 5 nell'85% delle prove | confermata da Pietro |
| F8 | Quiz, esportazione CSV e PNG, uso offline | ogni risposta ha spiegazione e fonte | confermata da Pietro |
| F9 | Verifica finale, README, testi per About e topics | test superati e prova di Pietro su PC e iPhone | confermata da Pietro |
| F10 | Vento previsto sulla rosa ora per ora, luoghi preferiti in tutti gli strumenti | la rosa mostra il vento dell'ora corrente e i preferiti compaiono ovunque | sviluppata, pubblicata |
| F11 | Confronto fra modello e stazione: errore medio, scarto di direzione, due rose affiancate | funziona su almeno un mese di dati di una stazione vera | sviluppata, da provare |

## Verificato durante lo sviluppo

- Open-Meteo: uso gratuito non commerciale, licenza CC BY 4.0; le richieste su molti anni valgono più di una chiamata (circa 26 per anno). Il vento a 100 m è disponibile.
- Soglie per i trattamenti: Università di Torino; l'etichetta del prodotto prevale sempre.

## Da provare

- F11: confronto fra ARPA e modello vero di Open-Meteo. La lettura di ARPA è già provata con dati veri: 132 stazioni, Mantova Lunetta 5.119 ore valide su 5.124.

## Rimandati a dopo F9

- Modello semplificato di dispersione degli inquinanti, a scopo didattico.
- Nomi dei venti sovrapposti all'immagine della fotocamera.
