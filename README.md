# Rosa dei venti

Per orientarsi con la rosa dei venti e studiare il vento: dal nome delle direzioni alla statistica, fino agli usi in edilizia, energia, ambiente, navigazione e agricoltura.

**Versione online, anche per telefono:** https://auticad.github.io/rosa-venti/

![La rosa classica con il Maestrale scelto](docs/img/rosa.png)

## Che cosa c'è

- **Rosa a 16 venti** che si orienta con il telefono. In piano è una bussola, alzata mostra l'orizzonte. Sul computer si trascina.
- **Nord geografico**, non magnetico: la declinazione è calcolata con il World Magnetic Model 2025.
- **Schede dei venti** con origine del nome, carattere, stagione, zone e fonti. Comprende Bora e Föhn.
- **Vista 3D** della rosa classica e di quella statistica: con il telefono lo schermo diventa una finestra sulla rosa.
- **Vento adesso**: direzione, velocità e raffiche previste sulla rosa, ora per ora, con i tuoi luoghi preferiti.
- **Dati**: rosa statistica di qualunque luogo con fino a dieci anni di vento orario, oppure con il CSV di una stazione. Esporta PNG e CSV.
- **Strumenti**: energia eolica, ventilazione naturale, zone sottovento, frangivento, trattamenti agricoli, vela, piste di volo, spot. Ognuno dichiara formula, ipotesi, limiti e fonti.
- **Modello e stazione**: di quanto sbaglia il modello, confrontato con le misure di ARPA Lombardia o con un CSV.
- **Studio** a livello universitario: nove capitoli con derivazioni, laboratori, esercizi svolti e quiz.
- **Ricerca nei testi** senza rete e, solo sul PC, **chat** che cita i brani usati, rifiuta le domande fuori tema e ha un tetto di spesa.

![La rosa in tre dimensioni](docs/img/rosa-3d.png)

Il piano e le decisioni sono in [docs/progetto.md](docs/progetto.md), una guida per fase in `docs/`.

## Avvio sul PC

Serve Docker Desktop. Su Windows: doppio clic su `Rosa-Venti.bat`, oppure crea l'icona con `Crea icona sul Desktop.bat`. L'app risponde su http://localhost:8097, solo da quel computer.

Solo l'interfaccia, senza Docker (Node.js 22.18 o successivo):

```
cd frontend
npm install
npm run dev
npm test
```

La chat richiede una chiave Anthropic o OpenAI nelle variabili d'ambiente `APP_ANTHROPIC_API_KEY` e `OPENAI_API_KEY`. Tetti predefiniti: 3 € a settimana e 20 domande al giorno, modificabili in `.env` con `WEEKLY_MAX_EUR` e `DAILY_MAX_REQUESTS`.

## Struttura

| Cartella | Contenuto |
|---|---|
| `frontend/src/engine` | calcoli: puntamento, campo magnetico, statistica circolare, strumenti, ricerca |
| `frontend/src/data` | testi di schede, strumenti, capitoli e quiz con le fonti; accesso ai dati |
| `backend` | Spring Boot: ricerca con pgvector, chat, limiti di spesa |
| `docs` | progetto e una guida per fase |

## Precisione

`npm test` confronta il campo magnetico con i 100 valori di prova pubblicati dalla NOAA controlla le direzioni con sensori simulati e la statistica con risultati calcolati da numpy e scipy. I dati online sono medie orarie di modelli con maglie di 9-25 km. La bussola di un telefono può sbagliare di 10-20 gradi: l'app serve a orientarsi e a studiare, non a navigare.

I testi sono scritti con l'aiuto dell'AI a partire dalle fonti indicate e non sono rivisti da uno specialista.

## Dati e licenza

Dati meteo di [Open-Meteo.com](https://open-meteo.com/), CC BY 4.0, uso non commerciale. Misure di ARPA Lombardia da [dati.lombardia.it](https://www.dati.lombardia.it/), CC0. Mappe © OpenStreetMap.

Codice con licenza MIT. I coefficienti del World Magnetic Model sono di pubblico dominio (NOAA e British Geological Survey).
