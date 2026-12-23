# L'Ultimo Piano: contesto per Claude

Roguelite 2D parodistico ambientato in una Zucchetti gotica e malinconica, in stile disegnato a mano, nello spirito di *Have a Nice Death*. A inizio partita si sceglie uno dei dieci personaggi del team HRIF; ogni piano della Torre finisce con un ascensore. Chi lavora qui parla italiano: rispondi in italiano.

## Stato

- Fatti: titolo e menu di selezione, atrio (hub), movimenti di tutti i personaggi, ascensore con cartello "Piano 1 in allestimento", audio sintetizzato, tastiera, gamepad e touch.
- Da fare, da decidere **insieme a chi chiede** e non di propria iniziativa: abilità dei personaggi, nemici, primo piano giocabile, progressione.
- Provvisori: il titolo "L'Ultimo Piano" e i nomi delle mosse in `roster.ts`.

## Comandi

- `npm run dev` avvia il gioco; `npm run build` controlla i tipi e crea `dist/`; `npm test` gioca `dist/` da solo in circa dieci secondi (serve Playwright, vedi l'inizio di `tests/run.mjs`).
- Prima di consegnare una modifica: `npm run build && npm test`, e guarda uno screenshot di quello che hai toccato.
- La versione da far giocare è <https://linsim-z.github.io/Zucc-game/>: `.github/workflows/pages.yml` la pubblica da solo a ogni modifica unita a `main`. Esiste anche un artifact intitolato «L'Ultimo Piano», di chi possiede il repository: si aggiorna con il contenuto di `dist/` solo se viene chiesto, senza crearne un altro.
- Parametri della pagina: `?scene=hub&id=<personaggio>`, `?skip` (salta il titolo), `?q=0.5` (risoluzione fissa), `?manual` (il tempo avanza solo con `window.__game.tick(1/60)`: per prove e screenshot ripetibili).

## Come è fatto

TypeScript, PixiJS 8 (WebGL) e Vite. Nessun motore di gioco: è tutto in `src/`.

- `engine/`: `app.ts` (ciclo, scene, ridimensionamento), `input.ts`, `audio.ts` (suoni sintetizzati, nessun file), `assets.ts`, `math.ts`.
- `rig/`: i personaggi sono i **disegni originali** tagliati in parti e animati con ossa, mesh deformabile e molle per capelli e stoffa. `pose.ts` spiega le convenzioni degli angoli. `yaw.ts` li fa **girare davvero**: tre quarti (la tavola), fronte e schiena sono disegni diversi, e il passaggio dall'uno all'altro scorre sul volume del corpo.
- `characters/`: `roster.ts` (chi sono), `moves.ts` (numeri di gioco e animazioni di ciascuno), `clips.ts` (pezzi comuni: corsa, salto, scatto…), `props.ts` (racchetta, kite, pagine…), `rigs.ts` (articolazioni), `actor.ts` (fisica e stati).
- `scenes/`: `select.ts` (titolo e menu), `hub.ts` (atrio), `hub.text.ts` (tutte le battute), `hub.layout.json` (misure condivise fra gioco e disegno), `demo.ts` (monitor del menu).
- `fx/`, `ui/`: particelle, pioggia, fiamme, dialoghi, pausa, post-it, porte.
- `tools/art/`: gli sfondi sono disegnati da codice (`ink.mjs` è il "pennello"). `src/scenes/hub.generated.json` e `src/characters/atlas/` sono generati: non modificarli a mano. Le viste di fronte e di schiena dei personaggi nascono in `views.py`.

Per vedere un'animazione fotogramma per fotogramma, con `npm run dev` attivo si apre `/dev/viewer.html` e dalla console si usa `viewer`: `turns([...], 'run' | 'idle' | 'air' | 'dash')`, `doubles`, `dashes`, `flairs`, `table` (girevole), `film` (con effetti e accessori).

Misure: lo schermo è sempre alto 1080 unità, la larghezza (`game.W`) va da 1440 a 2520. Il terreno dell'atrio è a y = 880. La fisica gira a passi fissi di 1/120 s. I testi in gioco stanno sopra le 24 unità e l'interfaccia segue `game.ui`, altrimenti sul telefono non si leggono.

Una scena nuova implementa `Scene` di `engine/app.ts` e si apre con `game.go(...)`, che chiude e riapre le porte dell'ascensore. `hub.ts` è l'esempio da seguire per un piano giocabile: strati con parallasse, `Level` con solidi e ripiani, `Actor` per chi si comanda.

## Regole

- **Stile**: carbone, crema e oro, bordeaux con parsimonia; bordi chiari su un solo lato delle sagome; forme spigolose, grana, luci calde nel buio. Font: Grenze Gotisch per i titoli, Barlow Condensed per il resto. Niente bianco puro né nero puro.
- **Mai figurine di carta**: chi si gira passa di fronte e chi piroetta mostra la schiena. Il cambio di direzione è automatico; per una piroetta si usa `twirl` di `clips.ts` (canale `yaw`), mai un `sx` che si stringe o cambia segno. Le mani restano attaccate a quello che tengono: se un braccio deve arrivare al viso serve un disegno apposta, come il sorso di BECALE (`sip` in `rigs.ts`).
- **Personaggi**: usa solo i nomi in codice (TACMAR, SARLUC…). Mai nomi veri, foto o dettagli personali di chi c'è dietro. Nei testi evita di dare un genere ai personaggi: scrivi «Tieni pronta la racchetta», non «Sei pronto».
- **Tono**: parodia affettuosa della vita d'ufficio. Niente accuse o giudizi reali sull'azienda, sui clienti o sulle persone. La scritta «Non è un prodotto ufficiale Zucchetti» nel titolo resta.
- Commenti nel codice in italiano, identificatori in inglese.
- Il gioco deve girare anche dentro un riquadro isolato (artifact): percorsi relativi, nessuna risorsa esterna, `localStorage` solo dentro `try/catch`, niente `alert` o `confirm`, audio e schermo intero solo dopo un clic.
- Le immagini fornite da chi disegna vanno in `art/override/` (vedi `docs/IMMAGINI.md`), non sopra i file generati.
- Un ramo per ogni lavoro e una pull request verso `main`: qui si lavora in più persone.
