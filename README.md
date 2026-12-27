# Zucc-game

**L'Ultimo Piano** (titolo provvisorio) è un roguelite 2D disegnato a inchiostro, gotico e malinconico, nello spirito di *Have a Nice Death*. Il team HRIF è dentro una Torre di uffici dove sono sempre le 17:59: per uscire bisogna salire, un piano e un ascensore alla volta.

**Si gioca qui: <https://linsim-z.github.io/Zucc-game/>**

Parodia amatoriale del team HRIF. Non è un prodotto ufficiale Zucchetti.

## Cosa c'è già

- **Titolo e menu** in un'unica scena: dalla finestra si vede la Torre, poi la telecamera arretra nella sala dove si sceglie fra i dieci personaggi della tavola originale. Un monitor mostra dal vivo come si muove e combatte ciascuno.
- **Piano 1, l'open space**: cinque stanze da attraversare, sei creature che si muovono e attaccano, un mini boss, la pausa caffè e l'ascensore in fondo. Tutto in [docs/PIANI.md](docs/PIANI.md).
- **Atrio della Torre**: portineria, timbratrice, bacheca, macchina del caffè, armadietti per cambiare personaggio, altare dei server, ripiani su cui saltare e l'ascensore.
- **Un attacco base per ognuno**, sempre pronto: fendenti per chi combatte da vicino, piccoli proiettili per chi combatte da lontano. Si prova appena entrati in atrio, sul misirizzi dello sfogatoio.
- **Quaranta abilità**: tre più una super a testa, ognuna con la sua ricarica e i suoi gesti. Si provano nella **sala formazione**, dietro la porta rossa dell'atrio. Tutto in [docs/ABILITA.md](docs/ABILITA.md).
- **Registro delle Presenze**: il bestiario, un libro da sfogliare sul leggio dell'atrio. Cinquantasei creature fra componenti, cancelleria, colleghi e leggende d'ufficio; trenta vivono sulla loro pagina, e con «Affronta» si prova a combatterle in sala formazione. Dieci sono nemici alfa. Tutto in [docs/BESTIARIO.md](docs/BESTIARIO.md).
- **Movimenti** diversi per ogni personaggio: attesa, corsa, frenata, salto, doppio salto, scatto, atterraggio, accucciata e un gesto proprio. Chi cambia direzione si gira con il corpo e chi piroetta mostra la schiena.
- **Un mondo a strati**: ogni ambiente è fatto di fogli disegnati a distanze diverse, con foschia, luci e piccole cose che succedono da sole: [docs/SFONDI.md](docs/SFONDI.md).

Mancano ancora gli altri piani e la progressione: cosa si guadagna salendo.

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
| **Attaccare** (tre mosse di seguito) | F, H o clic sinistro; si può tenere premuto | X |
| Scattare, anche in aria | Maiusc, K o X | B |
| Abilità 1, 2, 3 | 1 2 3, oppure U I O, oppure C V B | LB, RB, LT |
| Super | R o 4, oppure L, oppure N | RT |
| Scendere da un ripiano | ↓ + salto | giù + A |
| Usare, parlare, leggere | E o Invio | Y |
| Pausa | Esc o P | Start |
| Audio, schermo intero | M, G | |

Sul telefono compaiono i pulsanti a schermo. L'attacco base si usa dappertutto, le abilità nel Piano 1 e nella sala formazione, dove `T` (o Select) rende velocissime le ricariche.

## Dove si mettono le mani

| Voglio cambiare… | File |
|---|---|
| Nomi, ruoli, frasi e nomi delle mosse | `src/characters/roster.ts` |
| Velocità, altezza del salto, animazioni | `src/characters/moves.ts` |
| Abilità: danni, ricariche, gesti, descrizioni | `src/characters/skills/`, un file per personaggio: [docs/ABILITA.md](docs/ABILITA.md) |
| Chi c'è nelle stanze del Piano 1, e quando arriva | `src/scenes/floor1.layout.json`: [docs/PIANI.md](docs/PIANI.md) |
| Come si comportano i nemici: punti, danni, tempi | `src/foes/`, un file per creatura |
| Creature del Registro e loro testi | `src/ui/registry.text.ts`: [docs/BESTIARIO.md](docs/BESTIARIO.md) |
| Come sono fatti di fronte e di schiena | `tools/art/views.py`, oppure disegni propri: [docs/IMMAGINI.md](docs/IMMAGINI.md) |
| Battute della portineria, cartelli, bacheca; testi del Piano 1 | `src/scenes/hub.text.ts`, `floor1.text.ts` |
| Quali oggetti ci sono e a che distanza | `src/scenes/hub.set.ts`, `gym.set.ts`, `floor1.set.ts`, `select.set.ts`: [docs/SFONDI.md](docs/SFONDI.md) |
| Ripiani su cui si salta nell'atrio | `src/scenes/hub.layout.json` |
| Comportamento di atrio, sala formazione, piano e menu | `src/scenes/hub.ts`, `gym.ts`, `floor1.ts`, `select.ts` |
| Sfondi e oggetti disegnati | `tools/art/kit/`, oppure immagini proprie: [docs/IMMAGINI.md](docs/IMMAGINI.md) |

Per lavorarci in due, ognuno con il proprio Claude: [docs/COLLABORARE.md](docs/COLLABORARE.md).

## Altri comandi utili

| Comando | A cosa serve |
|---|---|
| `npm run build` | controlla i tipi e crea la versione da pubblicare in `dist/` |
| `npm test` | fa giocare `dist/` a un browser vero: personaggi, abilità, menu, atrio, sala formazione, Registro e il Piano 1 da cima a fondo con tutti e dieci |
| `npm run balance` | misura quanto rendono le abilità di ciascuno e dice se qualcuno è fuori scala |
| `npm run balance -- piano` | fa attraversare il Piano 1 a tutti e dieci: secondi e Pazienza persa in ogni stanza |
| `npm run art:hub`, `art:gym`, `art:openspace`, `art:foes`, `art:select`, `art:bestiary` | ridisegna atrio, sala formazione, Piano 1, nemici, titolo e menu, Registro |
| `npm run balance -- creature` | mette le trenta creature nuove davanti a tre personaggi, una alla volta: quanto durano e quanto fanno male |
| `npm run bestiario` | crea il PDF del Registro delle Presenze, da leggere senza aprire il gioco |
| `npm run art:pieces hub coffee` | esporta un pezzo in PNG, per ritoccarlo a mano |
| `npm run art:characters` | ricrea i personaggi animabili dalla tavola (serve Python con `opencv-python` e `numpy`) |

Con `npm run dev` attivo, http://localhost:5173/dev/viewer.html mostra ogni animazione da sola, anche al rallentatore. `http://localhost:5173/?scene=hub&id=tacmar` entra subito in atrio con il personaggio scelto, `?scene=prova&id=tacmar` in sala formazione (con `&foe=stamp` contro una creatura del Registro), `?scene=piano1&id=tacmar` nel Piano 1 (con `&room=2` davanti alla terza stanza, con `&foe=stamp,mouse` ci arrivano anche loro). http://localhost:5173/dev/foes.html?foes=numb,chair è un banco di prova per i nemici.

## Crediti

Personaggi: tavola originale del team HRIF (`art/source/`). Codice basato su [PixiJS](https://pixijs.com) (licenza MIT). Caratteri: Barlow Condensed, Grenze Gotisch e Covered By Your Grace di Kimberly Geswein (SIL Open Font License 1.1). Sfondi, oggetti e creature sono disegnati dal codice in `tools/art/`.
