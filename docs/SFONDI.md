# Il mondo a strati

Ogni ambiente è un teatrino di carta: tanti fogli ritagliati, messi uno dietro l'altro a distanze diverse. Quando la telecamera si muove, quelli lontani scorrono piano e quelli vicini veloci. La profondità nasce tutta da lì, ed è lo stesso principio con cui è costruito *Hollow Knight*.

## Quanto è vicino un foglio

Ogni pezzo ha un numero, `p`.

| `p` | Dove sta | Esempi |
|---|---|---|
| 0,01-0,1 | lontanissimo, quasi fermo | cielo, luna, la Torre vista dal menu |
| 0,1-0,65 | oltre la parete | palchi con i colleghi, ponti, ascensori, il grande orologio, torri di schedari |
| 0,8 | la parete | arcate, finestre, ritratti |
| 0,83-0,99 | addossati alla parete | stendardi, termosifoni, panchine, piante |
| **1** | dove si cammina | mobili, ripiani, personaggi |
| 1,03-1,1 | appena davanti ai piedi | cartacce, secchi, cordoni |
| 1,3-1,5 | in primo piano, sfocato | sagome di sedie, cavi, teste |

Chi poggia a terra poggia sempre nel punto giusto per la sua distanza, perché anche il pavimento è in prospettiva: è disegnato una volta sola e viene steso a righe, ognuna con la sua velocità.

Fra uno strato e l'altro ci sono velature di colore, banchi di foschia, coni di luce e polvere. Più un foglio è lontano, più è chiaro, freddo e povero di contrasto; più è vicino, più è scuro.

## Dove si mettono le mani

| Voglio… | File |
|---|---|
| spostare, aggiungere o togliere un oggetto | `src/scenes/hub.set.ts`, `gym.set.ts`, `floor1.set.ts`, `select.set.ts`: una riga per pezzo |
| cambiare cosa si muove da solo (nuvole, passanti, lampade, topi, corvi) | `hub.life.ts`, `gym.room.ts`, `floor1.life.ts`, `select.life.ts` |
| ridisegnare un pezzo con il codice | `tools/art/kit/`, diviso per argomento |
| usare un disegno proprio | [IMMAGINI.md](IMMAGINI.md) |
| capire il motore | `src/fx/diorama.ts` (strati), `lamps.ts` (luci), `ambient.ts` (fiamme, pioggia, polvere) |

Un oggetto si mette in scena così:

```ts
{ n: 'candelabrum', x: 838, p: .98 }
```

`n` è il nome del disegno, `x` la posizione nella stanza, `p` la distanza. Se manca `y` l'oggetto poggia a terra. `f: true` lo specchia, `sway: .03` lo fa ondeggiare quando passa qualcuno, `id` gli dà un nome per poterlo animare.

## Il pennello

Gli sfondi sono disegnati da programmi, uno per oggetto, senza generatori di immagini. `tools/art/brush.mjs` imita quello che fa una mano al tavolo:

1. una **lavatura** di colore, con macchie d'acquerello, setole e il bordo più carico;
2. un **tratteggio** che si infittisce dove manca la luce;
3. la **china a pennino**: ogni lato è un tratto a sé, sottile verso la luce e pesante in ombra;
4. le **luci a scalpello**, spezzate e su un lato solo.

Nessuna linea è perfettamente dritta, ma quelle vicine si piegano insieme.

```bash
npm run art:hub
```

```bash
npm run art:gym
```

```bash
npm run art:select
```

```bash
npm run art:openspace
```

Per rifare solo una parte si aggiunge il nome del gruppo, per esempio `npm run art:hub mid`.

## Un ambiente nuovo

1. Si copiano `gym.set.ts` e `build_gym.mjs` con un altro nome: sono i più corti. Per un piano intero l'esempio è `floor1.set.ts` ([PIANI.md](PIANI.md)).
2. Si decide prima la **luce**: una fonte calda principale, una fredda da fuori, il resto al buio.
3. Si riempiono gli strati dal fondo. Una stanza convince quando ne ha almeno sei e quando in ognuno succede qualcosa di piccolo.
4. Le misure che servono anche al gioco (ripiani, porte, larghezza) vanno nel file `.layout.json`, così disegno e fisica restano d'accordo.
5. Si guarda uno screenshot in bianco e nero: il personaggio deve staccare da tutto quello che ha dietro.
