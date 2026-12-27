# Il bestiario

Nel gioco si chiama **Registro delle Presenze**: lo tiene la Portineria, che di notte segna tutto quello che gira in ufficio dopo le 17:59. Si sfoglia dal leggio nell'atrio o dalla pausa. Cinquantasei creature in quattro famiglie, più una pagina bianca per la prossima.

- **Trentasei si muovono e attaccano davvero**: le sei del [primo piano](PIANI.md) e le trenta nuove, venti di base e dieci **alfa**.
- **Venti sono ancora disegni e idee**: Card, Scheletro, Modale, Stampante, Il Contatore e gli altri dell'elenco in fondo.

La regola che le tiene insieme è una sola: nessuno si fa male. I componenti si chiudono, la cancelleria torna al suo posto, i colleghi timbrano l'uscita e vanno a casa.

## Come si guardano

- **Nel libro**: le trenta nuove hanno la pagina viva. Prima si vedono da vicino, poi arriva un omino a penna rossa che si prende tutti gli attacchi, il trucco e il punto debole. Seguono il puntatore con lo sguardo e, se si toccano, reagiscono.
- **In sala formazione**: il bottone **Affronta** sulla pagina (Invio, oppure A sul gamepad) chiude il libro e porta davanti a quella creatura, che combatte sul serio. Sul telo del proiettore resta la sua scheda; quando se ne va torna dopo qualche secondo. Dalla pausa si torna ai manichini. Per andarci diretti: `?scene=prova&id=tacmar&foe=stamp`.
- **In una stanza vera**: `?scene=piano1&id=tacmar&room=1&foe=stamp,mouse` le aggiunge in fondo alla seconda stanza del Piano 1.
- **Su carta**: `npm run bestiario` crea il PDF, 107 pagine da sfogliare senza aprire il gioco. Come si cambia: [Il libro stampato](#il-libro-stampato).

## Le trenta nuove

Il pericolo va da 1 a 5. Il segno α vuol dire nemico alfa. Come attaccano è scritto nel Registro.

### Componenti

| | Ruolo | Pericolo | Viene da | Il trucco | Come si ferma |
|---|---|---|---|---|---|
| L’Interruttore | scudo | 2 | l’interruttore acceso/spento | Acceso non sente quasi niente. Il primo colpo però lo spegne. | Da spento va a tentoni per tre secondi: è adesso. |
| Una sola risposta | attaccante | 1 | il radio button, e una pista da bowling | Se lo colpisci cambia idea, e la scelta salta su un altro. | I vuoti non fanno male: tieni d’occhio il pallino pieno. |
| Novantanove per cento | trappola | 2 | la barra di avanzamento | Si carica da sola, e ogni colpo la rimanda indietro. | Non lasciarla finire: a novantanove colpisci, o allontanati. |
| Cinque stelle | tiratore | 2 | il voto a cinque stelle | Ogni colpo gli spegne una stella. E con lei un proiettile. | A zero stelle si siede e ci resta male. Approfittane, con tatto. |
| Cerca | tiratore | 2 | il campo di ricerca | Il raggio non fa distinzioni: portalo addosso a un collega. | Quando trova «0 risultati» si incanta sulla pagina vuota. |
| Pallino rosso | supporto | 1 | il pallino delle notifiche | Più aspetti più cresce, e mette fretta a chi ha vicino. | Basta toccarlo: «Letto.», e torna a zero. |
| Foglio di calcolo | sciame | 3 | la griglia dei dati, e i marziani in fila delle vecchie sale giochi | Meno ne restano, più corrono. | Quando si ordinano finiscono a terra, e tornano su a piedi. |
| Trascina e rilascia | trappola | 2 | il puntatore, e la manina di «Trascina e rilascia» | Esci dal riquadro e prenderà il primo collega che trova. | Riquadro vuoto: gli spunta la clessidra, e resta lì fermo. |
| **Non sono un robot** α | scudo | 4 | la casella «Non sono un robot», e «Un, due, tre, stella» | Se stai fermo ti crede, e la scheda si apre. | Dentro c’è un criceto. Finché è aperto, i colpi arrivano. |
| **Troppe schede** α | attaccante | 4 | le schede del browser, e l’Idra a tre teste | A ogni terzo di vita se ne chiude una. Poi «Riapri scheda chiusa». | Quando morde a vuoto la testa resta incastrata. |

### Cancelleria

| | Ruolo | Pericolo | Viene da | Il trucco | Come si ferma |
|---|---|---|---|---|---|
| La Spillatrice | tiratore | 2 | la spillatrice da scrivania, e un coccodrillo | La coda è il caricatore: a ogni colpo si accorcia. | Finiti i punti si apre tutta per ricaricare. Lì è tenera. |
| Il Mouse | attaccante | 2 | il mouse con il filo, e un topo vero | A metà vita strappa il cavo. Senza fili corre più forte. | Fallo correre oltre il filo, o aspetta che resti senza batteria. |
| La cosa nel frigo | scudo | 3 | il contenitore dimenticato nel frigo, e i bauli che mordono | Chiusa è ermetica: i colpi scivolano sul coperchio. | Per attaccare deve aprirsi. A metà vita ne esce un pezzo. |
| L’uomo del cartello | attaccante | 2 | il cartello «Pavimento bagnato» | Sul bagnato si scivola tutti. Lui compreso. | Colpiscilo mentre ha i piedi sul bagnato: fa come da disegno. |
| Il Timbro | attaccante | 2 | il timbro, e i blocchi che schiacciano dei giochi a piattaforme | COPIA ne fa uno più piccolo. Ogni tanto sbaglia: APPROVATO. | Se va a vuoto resta incollato al pavimento col suo inchiostro. |
| **Il Distributore** α | tiratore | 4 | il distributore di merendine, e una slot machine | Se la merendina si incastra smette di badarti: a calci, scende per te. | Se ti crolla addosso, spostati: a terra non si difende. |
| **Il Tornello** α | scudo | 4 | il tornello, e un buttafuori | Con la luce rossa rimbalza tutto, proiettili compresi. | Dopo ogni attacco gli scappa il verde: attraversalo con uno scatto. |

### Colleghi

| | Ruolo | Pericolo | Viene da | Il trucco | Come si ferma |
|---|---|---|---|---|---|
| Curriculum gonfiato | attaccante | 2 | Pinocchio | Più le spara grosse, più arriva lontano. | Colpiscilo durante l’affondo: il naso si spezza. |
| L’Arretrato | scudo | 3 | il mito di Sisifo | Colpisci la palla mentre rotola: torna al mittente. | Se la distruggi tutta resta a mani vuote, e si siede a pensarci. |
| Dalla vita in su | tiratore | 2 | le videochiamate, con la camicia sopra e il pigiama sotto | Se cade la linea resta l’immagine ferma. È già alle tue spalle. | Senza finestra è in pigiama: colpisci mentre la lancia. |
| La Nota Spese | attaccante | 3 | la mummia dei vecchi film | A ogni terzo di vita si trova il capo e si srotola un pezzo. | Più è sottile più è fragile, e dopo la trottola barcolla. |
| Ha perso la testa | attaccante | 2 | il cavaliere senza testa | Senza testa il corpo va a tentoni finché non la ritrova. | Calciala lontano: per un po’ ha altro a cui pensare. |
| **Il Consulente** α | trappola | 4 | Slender Man | Se lo guardi sta fermo. Quando ti volti, è più vicino. | Reggi il suo sguardo tre secondi: perde la compostezza. |

### Leggende

| | Ruolo | Pericolo | Viene da | Il trucco | Come si ferma |
|---|---|---|---|---|---|
| Le Gemelle del terzo piano | attaccante | 3 | le gemelle di «Shining» | Se aprono l’ascensore, esce una marea di caffè. | Finché ne resta una, l’altra si rialza: mandale via insieme. |
| La Graffetta premurosa | trappola | 2 | la graffetta che aiutava a scrivere, negli anni Novanta | Indovina la tua mossa e colpisce dove ti troverai. | Fai altro da quello che ha previsto: si storce dal dispiacere. |
| **Hai due minuti?** α | trappola | 4 | Dracula | Se l’invito ti tocca hai accettato: ti morde e si riprende. | Colpisci l’invito: RIFIUTATO, e resta stordito. |
| **Nessuna connessione** α | attaccante | 4 | il dinosauro che compare quando manca la rete | Ogni corsa è più veloce della prima. Sotto metà vita fa notte. | Sposta un cactus mentre corre: inciampa. GAME OVER. |
| **Assistente vocale** α | tiratore | 4 | HAL 9000, e gli assistenti da salotto | Il suo lucchetto ti blocca un’abilità per qualche secondo. | Stacca la spina: la riattacca, ma intanto canta. |
| **La Scadenza** α | attaccante | 4 | «Lo squalo» | Ogni pochi secondi passa un giorno. A zero: SCADE OGGI. | Un bel colpo alla pinna vale una proroga. All’ultimo salto si spiaggia. |
| **Sei su muto** α | trappola | 4 | «The Ring» | «Shhh.»: sei su muto, e non senti più arrivare i colpi. | Colpisci lo schermo mentre squilla: cade la linea. |

### Che cosa vuol dire alfa

Un nemico di base si conosce in un'occhiata e di solito arriva in compagnia. Un alfa è un incontro:

- ha fra 200 e 290 punti, contro i 36-104 degli altri, e la sua barra ha la cornice d'oro;
- un colpetto non lo interrompe: serve un colpo forte, un'abilità o il suo punto debole;
- ha almeno tre mosse, e una regola tutta sua che si impara combattendo;
- nel Registro ha il sigillo di ceralacca accanto al nome.

Con un giocatore automatico che ha capito come si gioca, da solo e senza super, un nemico di base dura circa 6 secondi e costa 3 punti di Pazienza, un alfa 17 secondi e 7 punti. Creatura per creatura:

```bash
npm run build && npm run balance -- creature
```

Vale quello che si dice per i piani: è una stima, serve a confrontarle fra loro e a vedere l'effetto di un ritocco.

## Le altre ventisei

Le sei del primo piano sono **L'Assuefatto, Toast, Sciame di post-it, Sedia girevole, Priorità Alta** e la **Riunione ricorrente**: [PIANI.md](PIANI.md). Le prime cinque si possono anche affrontare in sala formazione. Le altre venti aspettano il loro turno.

### Componenti: vengono dagli schermi

| | Ruolo | Pericolo | Come attacca | Come si ferma |
|---|---|---|---|---|
| Card | attaccante | 1 | Morde con la metà di sopra e lecca quello che resta. | Un occhio solo: alle spalle non vede chi arriva. |
| Scheletro | scudo | 2 | Un riflesso gli corre addosso, poi corre addosso a te. | Quando il riflesso si spegne diventa solido. Per poco. |
| Sciame di Chip | sciame | 2 | Girano in tondo e nascondono quello che hai intorno. | Un colpo largo ne toglie cinque alla volta. |
| Ciambella | attaccante | 2 | Prende la rincorsa e travolge. Le curve non le sa fare. | Falla sbattere contro un muro: si rovescia. |
| Tendina | trappola | 3 | Scatta fuori quando le passi davanti. | Srotolata non si muove più: corri alla coda. |
| Modale | scudo | 3 | Annulla arriva piano. Conferma fa male. | Fuori dalla cornice non sente: passale attraverso con uno scatto. |
| Toast | tiratore | 1 | Spara l'avviso ancora caldo, di solito in faccia. | Se lo prendi al volo non fa in tempo a parlare. |
| Linea del tempo | attaccante | 3 | Attraversa la stanza in fila e non chiede permesso. | Spezzala a metà: i due pezzi litigano sulle date. |
| Priorità Alta | supporto | 2 | Non picchia: mette fretta a chi picchia. | Da sola si spegne. Occupatene per prima, stavolta davvero. |
| **Il Contatore** | boss | 5 | Cala le card una alla volta, poi chiama il «+1». | Ogni card ha un conto suo. Portali tutti a zero. |

### Cancelleria: si è svegliata da sola

| | Ruolo | Pericolo | Come attacca | Come si ferma |
|---|---|---|---|---|
| Stampante inceppata | tiratore | 3 | Sputa fogli roventi e chiude i cassetti di scatto. | Quando si schiarisce la gola resta a bocca aperta. |
| Sedia girevole | attaccante | 2 | Prende la rincorsa, si impenna e ricade. | La leva è sotto, a destra. Un colpo e si siede lei. |
| Sciame di post-it | sciame | 1 | Si attaccano addosso, e in tre pesano come un armadio. | La colla dura poco: corri e cadono. |
| Groviglio | trappola | 2 | Afferra le caviglie e dà la scossa a chi si agita. | Cerca la spina. Staccata quella, si addormenta. |
| Distruggidocumenti | attaccante | 4 | Aspira verso di sé. Quello che entra esce a striscioline. | Le graffette gli vanno di traverso: aspetta che tossisca. |
| Interno 104 | supporto | 2 | Uno squillo e si svegliano tutti. Poi frusta con il filo. | Fra uno squillo e l'altro tace. Riaggancia lì. |
| Faldone | scudo | 3 | Si lascia cadere dall'alto, poi si chiude con te in mezzo. | La copertina para tutto. Gli anelli no. |
| Ficus | trappola | 3 | Le radici corrono sotto il pavimento e spuntano ai piedi. | Il vaso è di coccio. Lo sa anche lui. |

### Colleghi: erano già qui

| | Ruolo | Pericolo | Come attacca | Come si ferma |
|---|---|---|---|---|
| L'Assuefatto | attaccante | 1 | Ti segue piano e ti appoggia addosso il suo lavoro. | Un colpo secco alla tastiera e gli torna in mente casa. |
| Il Pendolare | attaccante | 2 | Alla frenata ti arriva addosso, borsa compresa. | Annuncia la sua fermata: si sveglia e scende. |
| Portapile | scudo | 2 | Inciampa, e mezza stanza sparisce sotto la carta. | Alleggeriscilo dall'alto, un colpo alla volta. |
| Per conoscenza | sciame | 3 | Rispondono a tutti, tutti insieme. | Tolto l'originale, gli altri svaniscono sollevati. |
| Il Referente | trappola | 3 | Sparisce, riappare alle tue spalle e ti manda altrove. | Chiedi per iscritto: finché non firma deve restare. |
| Lo Straordinario | tiratore | 4 | Nel cono di luce il tempo va a metà. Il tuo. | Resta al buio. L'interruttore è sulla schiena. |
| Quasi in ferie | fuggitivo | 1 | Semina ciabatte, creme e richieste dell'ultimo minuto. | Se lo raggiungi prima che parta lascia cadere le ferie. |
| **Riunione ricorrente** | mini boss | 4 | Ti aggiunge agli invitati e ti avvicina una sedia. | Zittisci chi parla, e gli altri si alzano da soli. |

## Chi va dove

Il Piano 1 insegna un ruolo per stanza e mescola le creature solo dopo averle presentate: è la stessa idea da tenere per i prossimi.

Da discutere, non è deciso: il secondo piano potrebbe essere quello dei **componenti**, che nel primo si vedono appena, con un alfa di guardia a metà strada (Non sono un robot, o Troppe schede). Le Leggende funzionano meglio se si incontrano di rado e non si sa quando. Il Contatore sta meglio in cima: è lui che tiene ferme le 17:59.

Una creatura si mette in una stanza con una riga di `src/scenes/floor1.layout.json`, voce `waves`: `["stamp", 9000, "mist"]`. I suoi disegni si scaricano da soli.

## Aggiungere una creatura

**Solo sulla carta** servono due cose con lo stesso `id`.

1. **Le parole**: una voce in `src/ui/registry.text.ts`, nella famiglia giusta. Basta copiarne una e cambiarla.
2. **Il disegno**, in uno di questi due modi:
   - un'immagine in `art/override/bestiary/<id>.png`: figura intera, sfondo trasparente, almeno 1000 pixel di altezza;
   - una funzione nei file `tools/art/kit/beasts-*.mjs`, da aggiungere all'elenco in `tools/art/build_bestiary.mjs`.

Poi:

```bash
npm run art:bestiary
```

La pagina, la miniatura e il posto nell'indice si sistemano da soli. `npm run build && npm test` controlla che ogni testo stia nella sua pagina e che ogni creatura abbia un disegno. Per rifare un solo disegno senza aspettare gli altri: `node tools/art/build_bestiary.mjs printer thumbs` (`thumbs` sono le miniature, `groups` lo sfondo delle foto di classe nell'indice).

**Che si muove e attacca** ha anche i pezzi da animare e un comportamento: «Una creatura nuova» in [PIANI.md](PIANI.md). Appena è nell'elenco di `src/foes/index.ts` sulla sua pagina compare «Affronta».

## Le pagine vive

Sulla pagina non c'è un filmato: c'è la creatura del gioco, in una stanza grande quanto il foglio. Se si cambia un attacco, cambia anche nel libro.

| Voglio… | File |
|---|---|
| cambiare le didascalie a penna, o che cosa succede nella scenetta | `src/ui/live.acts.ts`: una scenetta per creatura, si legge dall'alto in basso |
| cambiare quanto è grande da vicino, o da che parte guarda | la voce `FRAMES` dello stesso file |
| cambiare il foglietto incollato in alto, la macchia di colore, gli appunti con le frecce | `tools/art/kit/beasts-live.mjs`, poi `node tools/art/build_bestiary.mjs <id>` |
| rifare la miniatura per l'indice dopo aver cambiato il disegno | `npm run art:shots <id>`, poi `node tools/art/build_bestiary.mjs thumbs` |

Con `npm run dev` attivo, `http://localhost:5173/dev/leaf.html?id=stamp` mostra una pagina da sola.

Per dare una pagina viva a una creatura che ha già il comportamento bastano una scenetta in `live.acts.ts`, una voce in `beasts-live.mjs` e il campo `trick` nei testi.

## Il libro stampato

`npm run bestiario` scrive `dist-pdf/registro-delle-presenze.pdf` in un paio di minuti: fa recitare le creature vive, le fotografa e impagina. I testi sono quelli del gioco (`src/ui/registry.text.ts`), quindi una creatura nuova o cambiata ci finisce da sola. La cartella `dist-pdf/` non sta nel repository.

| Voglio… | Come |
|---|---|
| rifare solo qualche pagina, per guardarla al volo | `npm run bestiario -- --solo cv,tabs` (in `dist-pdf/prova.pdf`) |
| ristampare tutto dopo aver cambiato un testo o l'impaginazione | `npm run bestiario -- --foto-pronte`: non rifà le fotografie, una ventina di secondi |
| scegliere altri momenti per il fumetto | `npm run bestiario -- --provini cv` mostra tutti gli istanti della scenetta; quelli scelti, con la didascalia, stanno in `tools/bestiario/scatti.mjs` |
| cambiare le otto fotografie di «Visti dal vivo» | `tools/bestiario/scene.mjs`: chi gioca, contro chi, che cosa succede, ritaglio; `-- --scene dino` la mostra a schermo intero |
| aggiungere «Affronta nel gioco» sotto a ogni creatura | `npm run bestiario -- --gioco <indirizzo del gioco>`; ha senso quando a quell'indirizzo le creature ci sono già |
| cambiare la pagina di una creatura | `tools/bestiario/pagine.mjs` |
| cambiare copertina, indici, fila per altezza, chiusura | `tools/bestiario/capitoli.mjs`, e i disegni in `tools/bestiario/tavole.mjs` |

## Come sono scritte

- Affettuose. Si prende in giro il lavoro d'ufficio, mai un'azienda, un cliente o una persona.
- Il testo descrive, l'attacco dice cosa fa, il trucco dice **che cosa ha di strano**, il punto debole suggerisce **un modo di giocare** e non un numero.
- Chi viene dalla cultura popolare si riconosce ma non si nomina: niente titoli, niente marchi. L'origine sta nel campo `from`, che nel gioco non si legge: compare solo in fondo alla pagina stampata.
- L'appunto in rosso è la voce della Portineria: una riga sola, quasi sempre sul filo fra buffo e malinconico.
