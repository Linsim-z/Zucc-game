# Attacco base e abilità

Ogni personaggio ha un **attacco base** sempre pronto, tre abilità e una super, ciascuna con la sua ricarica, più una regola propria che cambia il modo di usarle. Quaranta abilità e dieci attacchi base, nessuno ripetuto.

Si provano nella **sala formazione**: la porta rossa nell'atrio, oppure `?scene=prova&id=tacmar` in fondo all'indirizzo. Con `T` (Select sul gamepad, un tocco sulla scritta dal telefono) le ricariche diventano velocissime. Nel menu, scegliendo uno dei cinque quadranti, il monitor recita la mossa dal vivo.

| | Attacco base | Abilità 1, 2, 3 | Super |
|---|---|---|---|
| Tastiera e mouse | `F`, `H` o clic sinistro | `1` `2` `3`, oppure `U` `I` `O`, oppure `C` `V` `B` | `R` o `4`, oppure `L`, oppure `N` |
| Gamepad | X | LB, RB, LT | RT |
| Telefono | ATTACCO, il più grande | i quadranti a schermo | il quadrante d'oro |

## L'attacco base

È il modo di fare danno che c'è sempre: niente ricarica. Ripremendo, o tenendo premuto, si concatenano **tre mosse**, e la terza è la più forte. Si interrompe in ogni istante con uno scatto, un salto o un'abilità, e rimanda indietro i proiettili in arrivo. Vale circa tredici danni al secondo per tutti (TACMAR, che è un pugile, qualcosa in più).

Ognuno ne ha uno solo, di uno solo di questi due tipi.

**Da vicino, un fendente**: un segno di pennello largo, che prende tutti quelli che trova.

| | Nome | Le tre mosse | Danni |
|---|---|---|---|
| TACMAR | Pugni chiusi | jab, diretto, montante corto che solleva da terra; il passo più lungo di tutti, perché deve stare addosso | 4, 5, 6 |
| SARLUC | Tratto di penna | due tratti incrociati, una sottolineatura: la portata più lunga | 4, 4, 6 |
| BECALE | Bottigliata | bottiglia, rovescione, testata: la bottiglia resta intera | 4, 4, 8 |
| BENMIR | Passo base | calcio, giravolta che prende anche alle spalle, calcio alto; a tempo di musica +40% | 4, 4, 6 |
| FRAIVA | Ganci elettrici | due ganci di corrente e una martellata: lenti e pesanti | 6, 6, 10 |

**Da lontano, un piccolo proiettile**: uno alla volta, un bersaglio alla volta. Si resta al sicuro, e infatti contro un gruppo rende circa la metà.

| | Nome | Cosa vola | Danni | Arriva a |
|---|---|---|---|---|
| BARDAL | Palleggio | una palla da tennis che carambola su chi sta accanto; la terza è una schiacciata | 4, 4, 6 | 640 |
| LINSIM | Pagine | due pagine strappate; poi il libro si chiude di colpo e ne volano via tre | 4, 4, 6 e 3 a pagina | 560 |
| CAPFRA | Finestre | finestre a comparsa; la terza è grande e attraversa tutti | 4, 4, 7 | 540 |
| MADSTE | Ehi! Oh! | due richiami a fumetto; poi una megafonata, e il fischio va avanti da solo | 4, 4, 7 e 6 | 470 |
| CICGIU | Palmo | palmi di luce; il terzo è un soffio doppio che attraversa | 4, 4, 4 e 4 | 450 |

La mira aiuta un poco: chi attacca si volta verso il bersaglio più vicino, e il proiettile si alza o si abbassa quanto basta per non passargli accanto.

**Dove s'impara.** In atrio, appena entrati, c'è lo **sfogatoio**: un misirizzi che si chiama Lunedì, torna sempre in piedi e sta lì per essere colpito. Finché non si è attaccato tre volte, sul bersaglio più vicino galleggia un suggerimento con il tasto. In atrio risponde ai colpi anche quasi tutto il resto: provare con la macchina del caffè. In sala formazione l'attacco base ha la sua diapositiva; durante il gioco è il primo quadrante, con tre tacche che si accendono una per mossa.

## Le regole comuni

**Quattro posti, quattro compiti.** Ogni mossa ha un ruolo, e il ruolo decide quanto dura la ricarica.

| Posto | A cosa serve | Ricarica |
|---|---|---|
| Firma | il colpo che si usa sempre | 4-6 s, fino a 8 se evoca qualcosa |
| Mossa | spostarsi o difendersi | 6-9 s |
| Controllo | cambia la situazione nella stanza | 10-14 s |
| Super | il momento che si racconta dopo | 70-90 s |

Le tre ricariche normali di un personaggio, sommate, stanno sempre fra 20 e 32 secondi. `npm test` avvisa se un ritocco esce da questi limiti.

**La super arriva prima a chi si dà da fare.** La sua ricarica scende con il tempo, e ogni danno inflitto toglie 0,03 secondi, al massimo 1,5 per colpo. È la via di mezzo fra i giochi in cui conta solo l'orologio e quelli, come [Overwatch](https://overwatch.fandom.com/wiki/Ultimate_ability) o [Marvel Rivals](https://www.videogamer.com/guides/marvel-rivals-ultimate-charge-faster), dove la super si carica soprattutto facendo danni.

**Niente mana.** In *Have a Nice Death* le armi del mantello non costano mana e hanno solo un [tempo di ricarica](https://haveanicedeath.wiki.gg/wiki/Weapons): qui vale per tutto. Un quadrante che si riempie si capisce al volo.

**In aria si resta un attimo sospesi, ma solo scendendo.** Chi colpisce mentre sale pesa come prima: altrimenti ogni gesto diventerebbe un volo.

**Ogni gesto segue la stessa grammatica.** Un anticipo breve (al massimo 120 millesimi), la scia, un fermo immagine all'impatto tanto più lungo quanto il colpo è forte, le molle che si assestano, un recupero che si può interrompere con uno scatto o un salto. Le fonti sono [Masahiro Sakurai sul fermo immagine](https://sourcegaming.info/2015/11/11/thoughts-on-hitstop-sakurais-famitsu-column-vol-490-1/) e i [dodici principi dell'animazione applicati ai videogiochi](https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games).

## I dieci, uno per uno

### TACMAR incalza

**Pressione**: con un bersaglio a portata di guantone le ricariche corrono del 30% in più. Premia chi resta addosso, che è anche chi rischia di più.

| | Ricarica | Cosa fa |
|---|---|---|
| Uno-due | 4 s | jab, diretto e gancio; dopo una schivata al pelo il gancio diventa un montante |
| Schivata | 6 s | passa sotto al colpo e sbuca alle spalle; se qualcosa la sfiora il tempo rallenta e Uno-due torna pronto |
| Sacco | 12 s | una catena cala dal soffitto e trasforma il bersaglio in un sacco: +40% dai pugni |
| **Dodicesimo round** | 75 s | sale un ring attorno a tutti: raffica, un gancio al rallentatore e il conto fino a dieci |

I pugni nascono dai piedi: gira il bacino, segue la spalla, il guantone arriva per ultimo e più veloce.

### SARLUC misura

**Al pixel**: alla distanza esatta segnata a terra ogni colpo vale più del doppio.

| | Ricarica | Cosa fa |
|---|---|---|
| Pixel perfect | 4 s | un tratto lungo e sottile; nel riquadro a terra il colpo è «Al pixel» |
| Ctrl+Z | 8 s | torna dov'era tre secondi prima, con la Pazienza di allora, e taglia chi incontra |
| Componente | 12 s | seleziona fino a tre bersagli e li collega: per cinque secondi il 70% di ogni colpo arriva anche agli altri |
| **Finale_DEF_v7** | 75 s | il tempo si ferma, si salvano sette versioni della stessa mossa e si esportano tutte insieme |

Il ritorno al punto di partenza è parente della [Distorsione di LeBlanc](https://wiki.leagueoflegends.com/en-us/LeBlanc/LoL). Qui annulla anche gli errori, perché riporta indietro la Pazienza.

### BARDAL palleggia

**Quince, treinta, cuarenta**: ogni palla a segno è un punto. Dopo il 40 il colpo successivo vale doppio, ed è *¡Juego!*

| | Ricarica | Cosa fa |
|---|---|---|
| Víbora | 5 s | palla tagliata che rimbalza da un bersaglio all'altro; quando torna si ripreme e la volée la rimanda più forte |
| ¡Olé! | 8 s | un passo da torero: il bersaglio carica l'asciugamano e inciampa, i proiettili finiscono addosso a chi sta dietro |
| Siesta | 14 s | monta l'amaca e recupera Pazienza; le Z addormentano chi è vicino |
| **Punto de oro** | 80 s | otto colpi sempre più veloci, poi lo smash «por tres» che esce dal campo |

Il gergo è [quello vero del padel spagnolo](https://www.padeladdict.com/conoces-palabras-expresiones-mas-usadas-padel/). La palla che accelera a ogni rimando viene da [Lethal League](https://wiki.gbl.gg/w/Lethal_League/System).

### MADSTE sovrasta

**Crescendo**: un'abilità entro quattro secondi dalla precedente alza il volume, +20% e poi +40%.

| | Ricarica | Cosa fa |
|---|---|---|
| Prova, prova | 5 s | tre urli nel megafono che spingono via tutti e rispediscono i proiettili |
| Parole pesanti | 9 s | urla una parola che diventa pietra; le lettere restano a terra quattro secondi e ci si sale sopra |
| Silenzio in sala! | 14 s | ammutolisce tutti e fa cadere i proiettili; il primo rumore dopo il silenzio colpisce quasi il doppio |
| **Eureka!** | 80 s | trattiene il fiato finché tutto gli viene addosso, poi tre sillabe: l'ultima incrina lo schermo |

I tre urli in crescendo salutano il [microfono di Kirby](https://wikirby.com/wiki/Mic).

### CAPFRA delega

**Organico**: fino a due avatar insieme, e ognuno in campo accorcia le ricariche del 12%.

| | Ricarica | Cosa fa |
|---|---|---|
| Crea avatar | 8 s | evoca un collega in ologramma che per dieci secondi corre e colpisce per conto suo |
| Delega | 6 s | assegna un ticket al bersaglio e gli avatar gli piombano addosso; se non c'è nessuno lo chiude CAPFRA |
| Promozione | 14 s | un avatar diventa Senior: più grande, colpisce quasi il doppio, resta sei secondi in più |
| **Tutti in call** | 88 s | nove colleghi escono dai riquadri di una videochiamata, poi la finestra cade addosso a tutti |

Gli avatar sono gli altri nove personaggi, animati con i loro movimenti veri. L'idea di combattere in coppia, uno che si comanda e uno che lavora per conto suo, viene da [Astral Chain](https://en.wikipedia.org/wiki/Astral_Chain).

### CICGIU restituisce

**Quiete**: stando fermi si disegnano fino a tre cerchi, e l'abilità successiva li spende per +15% ciascuno. È il solo kit che premia chi aspetta.

| | Ricarica | Cosa fa |
|---|---|---|
| Quattro once | 6 s | raccoglie i proiettili nella ruota e li rispedisce raddoppiati; poi un tocco leggero, un attimo di silenzio, e il bersaglio vola via |
| Cinque punti | 9 s | attraversa i bersagli in un soffio e lascia cinque segni, che un istante dopo si accendono |
| Centrare il div | 12 s | `margin: 0 auto`: richiama tutti esattamente al centro, uno sull'altro |
| **Palmo !important** | 85 s | dieci mani diventano una sola, grande come la stanza, che scende dal cielo |

«Quattro once» è un detto del tai chi: [quattro once spostano mille libbre](https://thetaichinotebook.com/2023/01/03/4oz-deflects-1000lbs/).

### LINSIM inganna

**Distrazione**: chi guarda altrove (la controfigura, il soffitto, il libro) subisce il 30% in più.

| | Ricarica | Cosa fa |
|---|---|---|
| Controfigura | 8 s | lascia una controfigura a raccontare; ripremendo ci si scambia di posto e la si fa scoppiare |
| Botola | 9 s | apre il pavimento sotto al bersaglio e lo fa ricadere dal soffitto, meglio se in testa a un altro |
| Taglio di budget | 12 s | il numero della cassa: per tre secondi le due metà vanno ognuna per conto suo e prendono il 40% in più |
| **C'era una volta…** | 80 s | un libro grande come la stanza: cavaliere, drago, fata e re recitano la storia del ticket addosso ai bersagli |

Una controfigura che scoppia ce l'ha anche [Shaco](https://wiki.leagueoflegends.com/Shaco). Qui però il danno vero viene dal pubblico distratto, non dal botto.

### BECALE barcolla

**Tasso**: ogni sorso alza il tasso, fino a tre tacche da +15%, e si barcolla di più. Dopo otto secondi scende.

| | Ricarica | Cosa fa |
|---|---|---|
| Un goccio | 5 s | cura 6 e alza il tasso; il singhiozzo che segue spinge via tutto |
| Passo falso | 7 s | inciampa e gira come una trottola attraverso i colpi; tre bersagli in un giro fanno strike |
| Flambé | 11 s | un sorso, un fiammifero e un soffio: spende tutto il tasso in fuoco |
| **Offro io!** | 75 s | due brindisi, bersagli che barcollano, lo scontrino che cala; il totale si divide alla romana e BECALE non c'era |

Contare i sorsi per sbloccare le mosse migliori è l'idea di [Shun Di in *Virtua Fighter*](https://giantbomb.com/wiki/Characters/Shun_Di). Accumulare qualcosa di pericoloso e smaltirlo tutto insieme, del [Brewmaster di *World of Warcraft*](https://warcraft.wiki.gg/wiki/Purifying_Brew).

### BENMIR trascina

**A tempo**: chi preme sul battere della musica ha la ricarica più corta del 35% e un quarto di danni in più.

| | Ricarica | Cosa fa |
|---|---|---|
| Casqué | 6 s | afferra, un giro di sala e lancio, anche all'indietro; chi viene colpito dal volo cambia coppia |
| Strambata | 8 s | la vela passa radente e porta via tutti per quattrocento passi |
| Pista! | 13 s | il pavimento si accende: chi ci sta sopra balla e non attacca |
| **La febbre del venerdì sera** | 80 s | scende la palla a specchi, sei passi sul battere, poi la palla si stacca |

Come in [Hi-Fi Rush](https://videogames.si.com/features/hi-fi-rush-preview), fuori tempo il colpo parte lo stesso: rende solo di meno.

### FRAIVA scaraventa

**Batteria**: ogni colpo dato o preso la carica; a cento per cento la prossima abilità fa metà danno in più e stordisce. Le braccia restano conserte dall'inizio alla fine.

| | Ricarica | Cosa fa |
|---|---|---|
| Presa di corrente | 6 s | la spina parte dalla schiena, si attacca al bersaglio e lo scaraventa dall'altra parte |
| Carica al 100% | 8 s | una corsa che raccoglie chi trova e lo scarica tutto insieme |
| Messa a terra | 11 s | un salto e giù di peso: più in alto si parte, più fa male (da 22 a 44) |
| **Forza bruta** | 70 s | un lucchetto gigante, quattro cifre, due pugni di corrente che le provano tutte; poi FRAIVA si ricorda che la password è 1234 |

Incassare per poi restituire è l'idea della [Grinta di Sett](https://leagueoflegends.fandom.com/wiki/Sett/LoL).

## Quanto sono equilibrate

Un giocatore automatico usa tutti e dieci sempre nello stesso modo e misura il risultato. L'obiettivo è che ogni **valore** stia fra −15% e +15% dalla media, e ci stanno tutti.

| | Danni/s su 1 | Danni/s su 3 | Controllo (1 / 3) | Valore |
|---|---|---|---|---|
| TACMAR | 10,9 | 17,9 | 63% / 27% | +7% |
| SARLUC | 10,1 | 18,7 | 18% / 12% | −10% |
| BARDAL | 10,5 | 15,5 | 38% / 17% | −10% |
| MADSTE | 9,1 | 19,4 | 28% / 28% | −7% |
| CAPFRA | 11,5 | 21,2 | 20% / 14% | +5% |
| CICGIU | 8,3 | 20,6 | 49% / 47% | +3% |
| LINSIM | 9,3 | 17,1 | 64% / 34% | −1% |
| BECALE | 8,9 | 22,4 | 18% / 16% | −5% |
| BENMIR | 9,7 | 24,0 | 44% / 38% | +15% |
| FRAIVA | 11,9 | 17,1 | 47% / 23% | +5% |

*Controllo* è la parte di tempo in cui i bersagli non possono fare niente. Il *valore* conta per metà i danni su uno e per metà quelli su tre, poi aggiunge il controllo in più o in meno rispetto alla media.

**Cosa non dice questa tabella**

- Il giocatore automatico non sbaglia mai il tempo di BENMIR. A chi preme fuori battuta BENMIR rende circa il 5% *meno* della media.
- SARLUC e BARDAL sembrano bassi perché annullare un colpo e curarsi non fanno danno.
- È una sfida contro manichini. La misura con i nemici veri è qui sotto.

**Contro i nemici veri** la differenza si assottiglia: attraversando il Piano 1 i dieci stanno fra −9% e +6% di tempo, media di tre partite. Tempi e Pazienza persa di ognuno sono in [PIANI.md](PIANI.md#è-troppo-facile-o-troppo-difficile).

**Le super** contro tre bersagli fanno fra 225 e 232 danni in tutto. Fa eccezione CAPFRA, fra 190 e 240, perché dipende da quali colleghi si collegano alla chiamata.

**Uno scontro lungo**: 80 secondi con la super contro tre bersagli, e trenta secondi sotto tiro senza mai schivare.

| | Danni/s | Pazienza persa al minuto | Pazienza curata al minuto |
|---|---|---|---|
| TACMAR | 24,7 | 64 | 0 |
| SARLUC | 16,5 | 256 | 160 |
| BARDAL | 23,3 | 112 | 64 |
| MADSTE | 25,3 | 160 | 0 |
| CAPFRA | 23,3 | 216 | 0 |
| CICGIU | 23,1 | 48 | 0 |
| LINSIM | 21,0 | 128 | 0 |
| BECALE | 22,1 | 176 | 60 |
| BENMIR | 17,0 | 16 | 0 |
| FRAIVA | 18,7 | 80 | 0 |

Dare a tutti lo stesso «budget» e spenderlo in modi diversi è il metodo con cui [Riot tiene in equilibrio i campioni di *League of Legends*](https://www.leagueoflegends.com/en-us/news/dev/dev-champion-balance-framework/).

Dopo ogni ritocco ai numeri si rimisura:

```bash
npm run build && npm run balance
```

```bash
npm run balance -- lunghi
```

```bash
npm run balance -- piano
```

## Cambiare una mossa

Ogni personaggio ha un file in `src/characters/skills/`, per esempio `becale.ts`.

- **Nome, ricarica, durata e descrizione** di un'abilità stanno sulla stessa riga: `name`, `cd`, `T`, `text`.
- **Cosa succede e quando** è in `at`: un elenco di momenti, in secondi dall'inizio del gesto. Lì dentro ci sono anche i danni (`dmg`).
- **Come si muove il corpo** è in `clip`, che riceve la posa e il tempo.
- **La regola propria** sta prima delle abilità: `power` cambia i danni, `rate` la velocità delle ricariche, `meter` disegna l'indicatore.

L'**attacco base** è la voce `basic`, in fondo allo stesso file: nome, descrizione, disegno del quadrante (`icon`) e tre righe, una per mossa, con danno (`dmg`), durata (`T`) e quanto arriva lontano (`reach`). La parte comune sta in `basic.ts`: `sweep` e `poke` dipingono un fendente ad arco o dritto, `fling` lancia un proiettile che arriva fino a `far`.

`src/combat/arena.ts` contiene quello che le abilità possono chiedere al mondo: colpire, spingere, fermare il tempo, lanciare oggetti.

## Da decidere insieme

- L'**attacco base**: cinque combattono da vicino e cinque da lontano. La divisione va bene, o qualcuno deve cambiare lato?
- La vita si chiama **Pazienza**. Il nome piace?
- La super va bene **ogni minuto abbondante**, o deve essere più rara e più forte?
- Come **crescono** le abilità salendo di piano: varianti, potenziamenti, scelte alla *Have a Nice Death*?
