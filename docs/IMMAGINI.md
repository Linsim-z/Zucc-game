# Usare immagini proprie

Il gioco funziona già così com'è: sfondi, oggetti e creature sono disegnati da programmi. Ogni pezzo però si può sostituire con un disegno vero, uno alla volta, senza toccare il resto.

Chi lavora con Claude può semplicemente allegare l'immagine in chat e dire a cosa serve. Chi vuole fare da sé segue questi passi.

## Sostituire un pezzo

1. Si esporta il pezzo com'è adesso, per averne misura e forma:

   ```bash
   npm run art:pieces hub coffee
   ```

   Compare in `art/parts/hub/coffee.png`, con lo sfondo trasparente. Senza il nome del pezzo li esporta tutti.
2. Ci si disegna sopra, o si rifà da capo **con le stesse proporzioni**. Più grande va bene, più largo no: verrebbe stirato, e il comando del passo 4 lo segnala.
3. Si salva con lo stesso nome in `art/override/hub/coffee.png` (PNG o WebP).
4. Si ricostruisce la scena:

   ```bash
   npm run art:hub
   ```

Per tornare indietro si toglie il file e si rilancia il comando.

| Cartella | Cosa contiene | Comando |
|---|---|---|
| `hub` | l'atrio | `npm run art:hub` |
| `gym` | la sala formazione | `npm run art:gym` |
| `openspace` | il Piano 1 | `npm run art:openspace` |
| `foes` | i pezzi animati di chi abita i piani | `npm run art:foes` |
| `select` | il titolo, il menu e le porte dell'ascensore | `npm run art:select` |
| `bestiary` | il Registro delle Presenze e le creature | `npm run art:bestiary` |

## I pezzi più in vista

L'elenco completo, con le misure: `npm run art:pieces hub elenco`.

**Atrio**: `coffee` (macchina del caffè), `desk` e `deskTop` (portineria), `npcHead` e `npcBody` (chi ci sta dentro: la faccia la disegna il gioco), `registry` (leggio), `lockers`, `board` (bacheca), `clockin` (timbratrice), `servers` (altare), `entrance`, `elevFrame` ed `elevDoor` (ascensore: l'anta destra è la sinistra specchiata), `gymDoor`, `window`, `portraits`, `monument`, `clock` (il grande orologio).

**Sala formazione**: `apse`, `organ`, `glassA` e `glassB` (vetrate), `screen`, `lectern`, `candelabrum`, `pupil0`, `pupil1`, `pupil2` (il coro).

**Piano 1**: `farBay0`, `farBay1`, `farRose` (la navata), `pipes` (l'organo della posta), `stall0`, `stall1`, `stall2` (gli stalli dei colleghi), `gonfalon0`, `gonfalon1`, `gonfalon2`, `desk0`, `desk1`, `desk2`, `cabs0`, `cabs1` (schedari), `rack` (scaffale) e `filed` (chi ci dorme dentro), `copier`, `kanban` (la lavagna), `breakWall` e `coffee` (la pausa caffè), `meetWall` (la sala riunioni), `elevFrame`.

**Titolo e menu**: `sky`, `moon`, `tower`, `treeA`, `treeB`, `pillarL`, `pillarR`, `arch`, `rail` (la balaustra), `dais` (il piedistallo), `punch` (il marcatempo), `niche` e `nicheOn`, `tv`, `door`, `dial`.

**Registro**: ogni creatura ha il nome dell'`id` in `src/ui/registry.text.ts` (`card`, `printer`, `numb`…). Per aggiungerne una nuova basta l'immagine: [BESTIARIO.md](BESTIARIO.md). Delle trenta con la pagina viva si disegna solo quello che sta attorno (`<id>` e gli appunti `n_<id>`): loro sono fatte di pezzi della cartella `foes`.

## A cosa stare attenti

- **I ripiani restano dove sono.** Su armadietti, macchina del caffè, scaffali e server ci si salta sopra: il bordo superiore va tenuto alla stessa altezza.
- **Le fiamme e le spie le mette il gioco.** Candele, lampade e lucine vanno disegnate spente e nello stesso punto.
- **Luce da un lato solo**, ombre scure ma mai nere, chiari color crema ma mai bianchi.
- I fogli lontani sono chiari, freddi e poco contrastati, quelli vicini quasi neri: vedi [SFONDI.md](SFONDI.md).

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

I nemici del Piano 1 sono montati con i pezzi della cartella `foes` (teste, schiene, maniche, gambe, oggetti), che si possono ridisegnare uno alla volta come tutti gli altri.

Per un nemico o un collega nuovo funziona bene lo stesso formato della tavola HRIF: figura intera, tre quarti verso destra, braccia staccate dal corpo, sfondo chiaro uniforme, almeno 1000 pixel di altezza. Così si può animare come i dieci personaggi, e intanto entra nel Registro.
