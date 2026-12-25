# I piani

Un piano è un corridoio di stanze fra due ascensori. Si entra in una stanza, i cancelli scendono, arriva chi deve arrivare; quando non c'è più nessuno i cancelli risalgono. In fondo c'è un ascensore.

Per ora esiste il **Piano 1, open space**. Dall'atrio ci si arriva con l'ascensore, dall'indirizzo con `?scene=piano1&id=tacmar`. Con `&room=2` si comincia davanti alla terza stanza (si conta da 0), con `&room=5` le stanze sono già tutte libere.

## Il Piano 1

| Stanza | Chi c'è | Cosa insegna |
|---|---|---|
| 1. Posta in partenza | L'Assuefatto, da solo e poi in due | prendere le misure |
| 2. Posta in arrivo | Toast sui ripiani, L'Assuefatto a terra | scegliere chi togliere per primo, rimandare indietro i colpi |
| *Area break* | caffè e colleghi che si sono svegliati | riprendere fiato |
| 3. Da fare | Sciame di post-it e Sedia girevole | muoversi sempre |
| 4. Priorità | Priorità Alta dietro a tutti gli altri | chi dà fretta viene prima di chi picchia |
| 5. Sala riunioni | **Riunione ricorrente**, mini boss | aspettare il momento buono |

Chi ha già salutato si ritrova più avanti con una tazza in mano, e ha qualcosa da dire.

## Le regole

**L'attacco base** (`F`, `H`, clic sinistro, X sul gamepad, ATTACCO sul telefono) non ha ricarica. Sono tre mosse di fila, e la terza è la più forte: fendenti per chi combatte da vicino, piccoli proiettili per chi combatte da lontano. Rimanda indietro i proiettili. Si interrompe con uno scatto, un salto o un'abilità. I dieci, uno per uno: [ABILITA.md](ABILITA.md#lattacco-base).

**La Pazienza** è la vita: 100 punti. Dopo un colpo preso ci sono 0,8 secondi di tregua.

- La macchina del caffè ne ridà 60, una volta sola per piano.
- Ogni stanza liberata lascia una tazza calda: 18 punti.
- Finita la Pazienza si timbra una pausa e si riprova **dalla stessa stanza**, con la Pazienza piena. Le pause restano scritte sul cartellino finale.

**Un attacco per volta.** Quanti sono sono, al massimo due preparano un attacco insieme, e fra uno e l'altro passa quasi mezzo secondo. Prima di ogni attacco sulla testa di chi lo prepara si riempie un segnale rosso.

**Nessuno muore.** I colleghi timbrano e vanno a casa (dodici, in tutto il piano), la cancelleria torna al suo posto (diciannove pezzi, post-it compresi).

## Chi ci abita

| | Punti | Danno | Come attacca | Il punto debole |
|---|---|---|---|---|
| L'Assuefatto | 46 | 12 | alza la pila di lavoro e te la appoggia addosso | colpito mentre la alza la perde, e subisce di più |
| Toast | 26 | 8 a fetta | abbassa la leva e spara due avvisi dove stai andando | le fette si rimandano indietro |
| Post-it | 4 | 2 | si tuffano a turno e restano attaccati: in tre si cammina a metà velocità | correndo o scattando si staccano |
| Sedia girevole | 62 | 15 | rincorsa, morso, e ricade di schiena | quando è a terra la leva è scoperta: +60% |
| Priorità Alta | 36 | 0 | urla, e chi le sta vicino va più in fretta | da sola si spegne |
| Riunione ricorrente | 4 × 104 e 165 | 5-16 | parla uno alla volta, trascina il tavolo, ti avvicina una sedia | si colpisce chi ha il microfono acceso |

Nella riunione gli invitati sentono poco i colpi finché tacciono. Interrompere chi parla fa sedere tutto il tavolo: è il momento buono. Quando sono andati via tutti sembra finita, ma è una riunione ricorrente.

## Dove si mettono le mani

| Voglio… | File |
|---|---|
| cambiare chi c'è in una stanza, e quando arriva | `src/scenes/floor1.layout.json`, voce `waves` |
| spostare o aggiungere un oggetto | `src/scenes/floor1.set.ts`: [SFONDI.md](SFONDI.md) |
| cambiare battute, insegne, cartellini | `src/scenes/floor1.text.ts` |
| cambiare quanto ridanno caffè e tazze, o far ripartire da capo chi perde | le costanti in cima a `src/scenes/floor1.ts` (`COFFEE`, `CUP`, `GRACE`, `RETRY`) |
| cambiare punti, danni e tempi di una creatura | `src/foes/`, un file per creatura |
| cambiare l'attacco base di un personaggio | in fondo al suo file in `src/characters/skills/`, voce `basic` |
| cambiare come si aprono e si chiudono le stanze | `src/scenes/rooms.ts` e `gate.ts` |

Un'ondata si scrive così: chi, dove, come arriva, quanti.

```json
[["chair", 8980, "mist"], ["postits", 9400, "board", 4]]
```

*Come arriva*: `doze` è già lì che dorme, `mist` esce dal fondo della sala, `drop` cade dall'alto (e resta sul ripiano, se ce n'è uno), `board` si stacca dalla lavagna.

## Una creatura nuova

1. Se non c'è ancora nel Registro si comincia da lì: [BESTIARIO.md](BESTIARIO.md).
2. I **pezzi** da animare si disegnano in `tools/art/kit/` e si aggiungono a `tools/art/build_foes.mjs`; `npm run art:foes` li prepara.
3. Il **comportamento** è una classe in `src/foes/` che estende `Mob`. Servono tre funzioni: `think` (cosa fa quando è padrona di sé), `leave` (come se ne va), `draw`. La più corta da copiare è `alert.ts`.
4. Si aggiunge all'elenco in `src/foes/index.ts` e a `spawn` in `src/scenes/rooms.ts`.

`Mob` e `Foe` sanno già cadere, volare via, dormire, ballare, restare appesi: le quaranta abilità funzionano su chiunque li estenda. Con `npm run dev` attivo, `http://localhost:5173/dev/foes.html?id=tacmar&foes=numb,chair` apre un banco di prova vuoto con chi si vuole.

## È troppo facile o troppo difficile?

Un giocatore automatico attraversa le cinque stanze con tutti e dieci e stampa secondi e Pazienza persa.

```bash
npm run build && npm run balance -- piano
```

Imita una persona che ha capito come si gioca; con `esordiente` o `esperto` cambia chi gioca, con un numero cambia il caso (`npm run balance -- piano esordiente 7`). È una stima: serve a confrontare i personaggi fra loro e a vedere l'effetto di un ritocco, non a sapere se ci si diverte. Per quello bisogna giocarci.

Secondi di combattimento e Pazienza persa, media dei dieci personaggi:

| Chi gioca | Posta in partenza | Posta in arrivo | Da fare | Priorità | Sala riunioni | In tutto |
|---|---|---|---|---|---|---|
| esordiente | 25 s, −2 | 33 s, −6 | 22 s, −9 | 29 s, −27 | 49 s, −62 | 2:39, −106 |
| medio | 18 s, 0 | 22 s, −7 | 19 s, −7 | 24 s, −16 | 37 s, −28 | 2:00, −59 |
| esperto | 16 s, 0 | 20 s, −8 | 18 s, 0 | 22 s, −7 | 34 s, −26 | 1:50, −41 |

Si parte da 100, il caffè ne ridà 60 e ogni stanza liberata 18: chi comincia arriva in fondo, ma il caffè gli serve.

Personaggio per personaggio, media di tre partite di chi ha capito come si gioca (caso 3, 7 e 11):

| | Tempo nelle stanze | Rispetto alla media | Pazienza persa |
|---|---|---|---|
| TACMAR | 2:07 | +6% | 70 |
| SARLUC | 2:07 | +5% | 54 |
| BARDAL | 2:08 | +6% | 61 |
| MADSTE | 1:49 | −9% | 49 |
| CAPFRA | 1:57 | −3% | 72 |
| CICGIU | 2:01 | 0% | 97 |
| LINSIM | 1:57 | −3% | 45 |
| BECALE | 2:04 | +3% | 48 |
| BENMIR | 1:52 | −7% | 41 |
| FRAIVA | 2:02 | +1% | 49 |

Una partita sola oscilla parecchio: prima di toccare i numeri conviene guardarne almeno tre.

## Un piano nuovo

1. Si copiano i cinque file `floor1.*` (misure, scenografia, vita, parole, scena) e `tools/art/build_openspace.mjs`.
2. Si decide **che cosa insegna** ogni stanza prima di decidere chi la abita, e si mescolano le creature solo dopo averle presentate una alla volta.
3. Si aggiunge la scena in `src/main.ts` e la si collega al cartellino di fine piano.
4. Si aggiunge il piano alle prove in `tests/run.mjs`: `tests/player.mjs` sa già giocarlo.
