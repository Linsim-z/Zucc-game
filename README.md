# Zucc-game

**L'Ultimo Piano** (titolo provvisorio) è un roguelite 2D disegnato a inchiostro, gotico e malinconico, nello spirito di *Have a Nice Death*. Il team HRIF è dentro una Torre di uffici dove sono sempre le 17:59: per uscire bisogna salire, un piano e un ascensore alla volta.

**Si gioca qui: <https://linsim-z.github.io/Zucc-game/>**

Parodia amatoriale del team HRIF. Non è un prodotto ufficiale Zucchetti.

## Cosa c'è già

- **Menu di selezione** con i dieci personaggi della tavola originale e un monitor che mostra dal vivo come si muove ciascuno.
- **Atrio della Torre**: portineria, timbratrice, bacheca, macchina del caffè, armadietti per cambiare personaggio, altare dei server, ripiani su cui saltare e l'ascensore.
- **Movimenti** diversi per ogni personaggio: attesa, corsa, frenata, salto, doppio salto, scatto, atterraggio, accucciata e un gesto proprio. Chi cambia direzione si gira con il corpo e chi piroetta mostra la schiena.

Mancano ancora le abilità, i piani e i nemici.

## Avviarlo sul proprio computer

Serve [Node.js](https://nodejs.org) 20.19 o più recente.

```bash
npm install
```

```bash
npm run dev
```

Poi si apre http://localhost:5173.

## Comandi

| | Tastiera | Gamepad |
|---|---|---|
| Camminare | ← → oppure A D | levetta o croce |
| Saltare (due volte per il doppio salto) | Spazio, W o ↑ | A |
| Scattare, anche in aria | Maiusc, K o X | X, RB o RT |
| Scendere da un ripiano | ↓ + salto | giù + A |
| Usare, parlare, leggere | E o Invio | Y |
| Pausa | Esc o P | Start |
| Audio, schermo intero | M, F | |

Su telefono compaiono i pulsanti a schermo.

## Dove si mettono le mani

| Voglio cambiare… | File |
|---|---|
| Nomi, ruoli, frasi e nomi delle mosse | `src/characters/roster.ts` |
| Velocità, altezza del salto, animazioni | `src/characters/moves.ts` |
| Come sono fatti di fronte e di schiena | `tools/art/views.py`, oppure disegni propri: [docs/IMMAGINI.md](docs/IMMAGINI.md) |
| Battute della portineria, cartelli, bacheca | `src/scenes/hub.text.ts` |
| Posizione di oggetti e ripiani nell'atrio | `src/scenes/hub.layout.json` |
| Comportamento dell'atrio | `src/scenes/hub.ts` |
| Menu di selezione | `src/scenes/select.ts` |
| Sfondi e oggetti disegnati | `tools/art/`, oppure immagini proprie: [docs/IMMAGINI.md](docs/IMMAGINI.md) |

Per lavorarci in due, ognuno con il proprio Claude: [docs/COLLABORARE.md](docs/COLLABORARE.md).

## Altri comandi utili

| Comando | A cosa serve |
|---|---|
| `npm run build` | controlla i tipi e crea la versione da pubblicare in `dist/` |
| `npm test` | fa giocare `dist/` a un browser vero: tutti i personaggi, come si girano, menu, atrio, ascensore |
| `npm run art:hub`, `npm run art:select` | ridisegna atrio e sala di selezione |
| `npm run art:characters` | ricrea i personaggi animabili dalla tavola (serve Python con `opencv-python` e `numpy`) |

Con `npm run dev` attivo, http://localhost:5173/dev/viewer.html mostra ogni animazione da sola, anche al rallentatore. `http://localhost:5173/?scene=hub&id=tacmar` entra subito in atrio con il personaggio scelto.

## Crediti

Personaggi: tavola originale del team HRIF (`art/source/`). Codice basato su [PixiJS](https://pixijs.com) (licenza MIT). Caratteri: Barlow Condensed e Grenze Gotisch (SIL Open Font License 1.1).
