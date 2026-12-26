# Rosa dei venti

Per orientarsi con la rosa dei venti e studiare il vento: dal nome delle direzioni alla statistica, fino agli usi in edilizia, energia, ambiente, navigazione e agricoltura.

**Versione online, anche per telefono:** https://auticad.github.io/rosa-venti/

![La rosa classica con il Maestrale scelto](docs/img/rosa.png)

## Che cosa c'è

- **Rosa a 16 venti** che si orienta con il telefono. In piano è una bussola, alzata mostra l'orizzonte. Sul computer si trascina.
- **Nord geografico**, non magnetico: la declinazione è calcolata con il World Magnetic Model 2025.
- **Schede dei venti** con origine del nome, carattere, stagione, zone e fonti. Comprende Bora e Föhn.
- **Metodo**: come si passa dai sensori alla direzione, con idea e derivazione.

In sviluppo: rosa statistica con dati reali, strumenti di calcolo, sezione di studio, chat. Il piano è in [docs/progetto.md](docs/progetto.md).

## Avvio sul PC

Serve Docker Desktop. Su Windows: doppio clic su `Rosa-Venti.bat`, oppure crea l'icona con `Crea icona sul Desktop.bat`. L'app risponde su http://localhost:8097, solo da quel computer.

Solo l'interfaccia, senza Docker (Node.js 22.18 o successivo):

```
cd frontend
npm install
npm run dev
npm test
```

## Struttura

| Cartella | Contenuto |
|---|---|
| `frontend/src/engine` | calcoli: puntamento, nord, campo magnetico, settori |
| `frontend/src/data` | schede dei venti con le fonti, luoghi, coefficienti del modello |
| `backend` | Spring Boot: stato dell'app, in seguito ricerca e chat |
| `docs` | progetto e una guida per fase |

## Precisione

`npm test` confronta il campo magnetico con i 100 valori di prova pubblicati dalla NOAA e controlla le direzioni con sensori simulati. La bussola di un telefono può sbagliare di 10-20 gradi: l'app serve a orientarsi e a studiare, non a navigare.

I testi sono scritti con l'aiuto dell'AI a partire dalle fonti indicate e non sono rivisti da uno specialista.

## Licenza

Codice con licenza MIT. I coefficienti del World Magnetic Model sono di pubblico dominio (NOAA e British Geological Survey).
