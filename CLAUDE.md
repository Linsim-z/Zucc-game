# L'Ultimo Piano: contesto per Claude

Roguelite 2D parodistico ambientato in una Zucchetti gotica e malinconica, in stile disegnato a mano, nello spirito di *Have a Nice Death*. A inizio partita si sceglie uno dei dieci personaggi del team HRIF; ogni piano della Torre finisce con un ascensore. Chi lavora qui parla italiano: rispondi in italiano.

## Stato

- Fatti: titolo e menu di selezione, atrio (hub), sala formazione, movimenti, attacco base (un fendente o un piccolo proiettile) e quaranta abilità dei dieci personaggi, Registro delle Presenze (il bestiario: 26 creature disegnate, con i testi), **Piano 1** (open space: cinque stanze, sei creature che si muovono e attaccano, mini boss, caffè, ascensore: `docs/PIANI.md`), audio sintetizzato, tastiera, gamepad e touch.
- Da fare, da decidere **insieme a chi chiede** e non di propria iniziativa: progressione (che cosa si guadagna salendo), secondo piano, le altre venti creature. Le domande aperte sono in fondo a `docs/ABILITA.md` e in `docs/BESTIARIO.md`.
- Scelte fatte in attesa di un parere: chi finisce la Pazienza riprova dalla stanza (`RETRY` in `floor1.ts`), il caffè ridà 60 e le tazze 18, l'attacco base sta su F, H e clic (lo schermo intero è passato a G); cinque attaccano da vicino e cinque da lontano (`far` nella voce `basic`).
- Provvisori: il titolo "L'Ultimo Piano", i nomi di mosse e abilità, "Pazienza" come nome della vita.

## Comandi

- `npm run dev` avvia il gioco; `npm run build` controlla i tipi e crea `dist/`; `npm test` gioca `dist/` da solo in circa un minuto, Piano 1 compreso (serve Playwright, vedi l'inizio di `tests/run.mjs`). `npm test -- registry` fa solo le prove con quel nome. Il caso è fisso: una prova che fallisce fallisce sempre allo stesso modo.
- Prima di consegnare una modifica: `npm run build && npm test`, e guarda uno screenshot di quello che hai toccato. Se hai cambiato i numeri di un'abilità anche `npm run balance` (un minuto): ogni valore deve restare fra −15% e +15%. Se hai cambiato l'attacco base, un nemico o una stanza, `npm run balance -- piano` (un minuto): attraversa il Piano 1 con tutti e dieci e stampa tempi e Pazienza persa; `npm run balance -- colpo` misura l'attacco base da solo.
- `npm run art:hub`, `art:gym`, `art:openspace`, `art:foes`, `art:select`, `art:bestiary`, `art:skills` ridisegnano la grafica (uno per volta: due insieme della stessa scena si sovrascrivono); con il nome di un gruppo (`npm run art:hub mid`) solo quella parte. `npm run art:pieces hub coffee` esporta un pezzo in PNG.
- La versione da far giocare è <https://linsim-z.github.io/Zucc-game/>: `.github/workflows/pages.yml` la pubblica da solo a ogni modifica unita a `main`. Esiste anche un artifact intitolato «L'Ultimo Piano», di chi possiede il repository: si aggiorna con il contenuto di `dist/` solo se viene chiesto, senza crearne un altro.
- Parametri della pagina: `?scene=hub&id=<personaggio>`, `?scene=prova&id=<personaggio>` (sala formazione), `?scene=piano1&id=<personaggio>` (con `&room=2` si parte davanti alla terza stanza, con `&room=5` sono tutte libere), `?skip` (salta il titolo), `?q=0.5` (risoluzione fissa), `?manual` (il tempo avanza solo con `window.__game.tick(1/60)`: per prove e screenshot ripetibili).

## Come è fatto

TypeScript, PixiJS 8 (WebGL) e Vite. Nessun motore di gioco: è tutto in `src/`.

- `engine/`: `app.ts` (ciclo, scene, ridimensionamento), `input.ts`, `audio.ts` (suoni sintetizzati, nessun file), `assets.ts`, `math.ts`.
- `rig/`: i personaggi sono i **disegni originali** tagliati in parti e animati con ossa, mesh deformabile e molle per capelli e stoffa. `pose.ts` spiega le convenzioni degli angoli. `yaw.ts` li fa **girare davvero**: tre quarti (la tavola), fronte e schiena sono disegni diversi, e il passaggio dall'uno all'altro scorre sul volume del corpo.
- `characters/`: `roster.ts` (chi sono), `moves.ts` (numeri di gioco e animazioni di ciascuno), `clips.ts` (pezzi comuni: corsa, salto, scatto…), `props.ts` (racchetta, kite, pagine…), `rigs.ts` (articolazioni), `actor.ts` (fisica e stati), `skills/` (l'attacco base e le abilità, un file per personaggio: `docs/ABILITA.md`; `basic.ts` è la parte comune dell'attacco base: `sweep` e `poke` da vicino, `fling` da lontano).
- `combat/`: `kit.ts` (ricariche, gesto in corso, regola del personaggio), `arena.ts` (colpi, proiettili, fermo immagine, telecamera: le abilità parlano solo con questa), `foe.ts` (quello che ogni bersaglio sa fare: cadere, volare, subire gli stati delle abilità), `dummy.ts` (il manichino della sala).
- `foes/`: chi abita i piani. `mob.ts` (decide, si volta, attacca a turno, se ne va), poi un file per creatura; `folk.ts` e `art.ts` sono i corpi a pezzi. Un nemico nuovo: `docs/PIANI.md`.
- `fx/`: `diorama.ts` è il **mondo a strati** (`docs/SFONDI.md`): fogli a distanze diverse, foschia, pavimento in prospettiva. `lamps.ts`, `ambient.ts` (fiamme, pioggia, polvere), `fx.ts` e `strokes.ts` (effetti dei colpi), `leaf.ts` e `boil.ts` (pagine che si voltano, disegni che tremano).
- `scenes/`: per ogni ambiente il comportamento (`select.ts`, `hub.ts`, `gym.ts`, `floor1.ts`), **che cosa sta dove** (`….set.ts`, solo elenchi) e quello che si muove da solo (`….life.ts`, `gym.room.ts`). `hub.text.ts` e `floor1.text.ts` hanno tutte le battute, `….layout.json` le misure condivise fra gioco e disegno, `reel.ts` e `demo.ts` il monitor del menu, `hub.hits.ts` gli oggetti dell'atrio che rispondono ai colpi. Per i piani: `rooms.ts` (stanze a ondate), `gate.ts` (cancelli), `lift.ts` (ascensori).
- `ui/`: `registry.ts` e `registry.text.ts` (il Registro, si apre con `shelf.ts`), `dials.ts` (quadranti di attacco base e abilità), `nudge.ts` (il suggerimento «Colpisci», finché non si è imparato), dialoghi, pausa, post-it, porte, `spots.ts` (i punti in cui si può usare qualcosa), `slip.ts` (cartellino di sconfitta e di fine piano), `bossbar.ts`.
- `tools/art/`: la grafica è disegnata da codice. `brush.mjs` è il **pennello** (lavatura, tratteggio, china, luci a scalpello), `kit/` contiene i pezzi divisi per argomento, `pack.mjs` li imballa, i `build_….mjs` dicono quali. `ink.mjs` e `skills/` servono solo agli oggetti delle abilità. `public/assets/`, `*.generated.json` e `src/characters/atlas/` sono generati: non modificarli a mano. Le viste di fronte e di schiena dei personaggi nascono in `views.py`.

Per vedere un'animazione fotogramma per fotogramma, con `npm run dev` attivo si apre `/dev/viewer.html` e dalla console si usa `viewer`: `turns([...], 'run' | 'idle' | 'air' | 'dash')`, `doubles`, `dashes`, `flairs`, `table` (girevole), `film` (con effetti e accessori). `/dev/foes.html?id=tacmar&foes=numb,chair` è il banco di prova dei nemici (dalla console `bench`).

Misure: lo schermo è sempre alto 1080 unità, la larghezza (`game.W`) va da 1440 a 2520. Il terreno è a y = 880. La fisica gira a passi fissi di 1/120 s. I testi in gioco stanno sopra le 24 unità e l'interfaccia segue `game.ui`, altrimenti sul telefono non si leggono.

Una scena nuova implementa `Scene` di `engine/app.ts` e si apre con `game.go(...)`, che chiude e riapre le porte dell'ascensore. `kit = true` mostra sul telefono i pulsanti di attacco e abilità, `kit = 'solo'` quello dell'attacco e basta (l'atrio). Per un piano giocabile l'esempio è `floor1.ts` con i suoi `floor1.*`; `tests/player.mjs` sa giocarlo da solo.

## Regole

- **Mondo a strati**: ogni ambiente è un diorama. Lontano = chiaro, freddo e poco contrastato; vicino = quasi nero e sfocato. Un oggetto nuovo si disegna con `brush.mjs` e si mette in scena con una riga nel `.set.ts`; mai un fondale unico. In ogni strato succede qualcosa di piccolo.
- **Stile**: carbone, crema e oro, bordeaux con parsimonia; bordi chiari su un solo lato delle sagome; forme spigolose, grana, luci calde nel buio. Font: Grenze Gotisch per i titoli, Barlow Condensed per il resto, Covered By Your Grace solo per gli appunti a mano. Niente bianco puro né nero puro.
- **Mai figurine di carta**: chi si gira passa di fronte e chi piroetta mostra la schiena. Il cambio di direzione è automatico; per una piroetta si usa `twirl` di `clips.ts` (canale `yaw`), mai un `sx` che si stringe o cambia segno. Le mani restano attaccate a quello che tengono: se un braccio deve arrivare al viso serve un disegno apposta, come il sorso di BECALE (`sip` in `rigs.ts`).
- **Personaggi**: usa solo i nomi in codice (TACMAR, SARLUC…). Mai nomi veri, foto o dettagli personali di chi c'è dietro. Nei testi evita di dare un genere ai personaggi: scrivi «Tieni pronta la racchetta», non «Sei pronto».
- **Tono**: parodia affettuosa della vita d'ufficio, con un fondo malinconico. Niente accuse o giudizi reali sull'azienda, sui clienti o sulle persone; niente nomi di prodotti interni. Nessuna creatura muore: i componenti si chiudono, la cancelleria torna al suo posto, i colleghi vanno a casa. La scritta «Non è un prodotto ufficiale Zucchetti» nel titolo resta.
- Commenti nel codice in italiano, identificatori in inglese.
- Il gioco deve girare anche dentro un riquadro isolato (artifact): percorsi relativi, nessuna risorsa esterna, `localStorage` solo dentro `try/catch`, niente `alert` o `confirm`, audio e schermo intero solo dopo un clic.
- Le immagini fornite da chi disegna vanno in `art/override/<cartella>/<pezzo>.png` (vedi `docs/IMMAGINI.md`), non sopra i file generati.
- Un ramo per ogni lavoro e una pull request verso `main`: qui si lavora in più persone.
