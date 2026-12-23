# Usare immagini proprie

Il gioco funziona già così com'è: tutti gli sfondi sono disegnati da uno script. Se qualcuno vuole disegnarli a mano, o generarli con un altro strumento, basta mettere il file nella cartella giusta.

1. Si salva l'immagine in `art/override/hub/` oppure `art/override/select/`, con il nome indicato sotto, in PNG, WebP o JPG.
2. Si lancia `npm run art:hub` oppure `npm run art:select`. Lo script la adatta alla misura giusta, la taglia e la mette al posto di quella generata.
3. Per tornare indietro si toglie il file e si rilancia il comando.

Chi lavora con Claude può semplicemente allegare l'immagine in chat e dire a cosa serve.

Misure diverse vanno bene purché le proporzioni siano quelle. **Trasparente** significa che dietro si deve vedere altro: serve un PNG o un WebP con lo sfondo vuoto.

## Atrio (`art/override/hub/`)

| File | Misura | Cosa contiene |
|---|---|---|
| `far.png` | 3160 × 1080 | il paesaggio fuori: pianura, pioppi, cielo |
| `wall.png` | 5250 × 1350, trasparente | la parete di fondo: i vetri delle finestre devono far passare la luce |
| `mid.png` | 8100 × 1620, trasparente | pavimento, mobili, ripiani. Gli oggetti vanno tenuti dove sono, perché ci si salta sopra |
| `front.png` | 4875 × 810, trasparente | sagome scure e sfocate in primo piano |
| `desk.png`, `desk-top.png` | 960 × 270, 780 × 180, trasparenti | banco della portineria e cose appoggiate sopra |
| `npc-body.png`, `npc-head.png` | 345 × 210, 420 × 320, trasparenti | chi sta in portineria: corpo e monitor (la faccia la disegna il gioco) |
| `elev-frame.png`, `elev-door.png` | 810 × 1020, 210 × 585, trasparenti | cornice dell'ascensore e anta sinistra (la destra è la stessa, specchiata) |

## Menu (`art/override/select/`)

| File | Misura | Cosa contiene |
|---|---|---|
| `sky.png` | 1875 × 1350 | il cielo con la Torre |
| `hall.png` | 3800 × 1350, trasparente | la sala, con il grande arco aperto sul cielo |
| `plinth.png` | 1140 × 450, trasparente | il piedistallo |
| `door.png` | 1280 × 1080 | un'anta delle porte che si chiudono fra una scena e l'altra |
| `tv.png` | 840 × 474, trasparente | il monitor con l'anteprima dei movimenti |

## Personaggi

Ogni personaggio nasce da `art/characters/<nome>.webp`, ritagliato dalla tavola originale in `art/source/`. Lo script lo divide in testa, braccia, gambe e così via. Per ritoccare un solo pezzo:

```bash
python3 tools/art/build_characters.py tacmar --parts
```

I pezzi compaiono in `art/parts/tacmar/`. Quello corretto si salva con lo stesso nome e la stessa misura in `art/override/tacmar/` e si rilancia il comando senza `--parts`.

Oltre ai pezzi della tavola ci sono quelli che la tavola non mostra, ricavati o dipinti da `tools/art/views.py`. Sono i primi candidati per un ritocco a mano:

| File | Quando si vede |
|---|---|
| `headF.png`, `torsoF.png` | di fronte: cambio di direzione, inizio e fine delle piroette |
| `headB.png`, `torsoB.png` | di schiena: a metà delle piroette |
| `hairBackF.png`, `hairBackB.png` | i capelli lunghi di CAPFRA, di fronte e di schiena |
| `megaF.png` | il megafono di MADSTE puntato verso chi guarda |
| `armUp.png`, `palm.png`, `grip.png` | il braccio alzato di BECALE, il palmo e le dita sulla bottiglia |

Fronte e schiena devono essere simmetrici rispetto al centro, altrimenti a metà del giro si nota lo scambio.

## Per i prossimi piani

Per i nemici e i colleghi da incontrare funziona bene lo stesso formato della tavola HRIF: figura intera, tre quarti verso destra, braccia staccate dal corpo, sfondo chiaro uniforme, almeno 1000 pixel di altezza. Così si possono animare come i dieci personaggi.
