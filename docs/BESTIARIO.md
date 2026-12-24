# Il bestiario

Nel gioco si chiama **Registro delle Presenze**: lo tiene la Portineria, che di notte segna tutto quello che gira in ufficio dopo le 17:59. Si sfoglia dal leggio nell'atrio o dalla pausa. Ventisei creature in tre famiglie, più una pagina bianca per la prossima.

Sei abitano già il primo piano, dove si muovono e attaccano davvero: **L'Assuefatto, Toast, Sciame di post-it, Sedia girevole, Priorità Alta** e la **Riunione ricorrente**. Come si comportano è in [PIANI.md](PIANI.md). Le altre venti per ora sono **disegni e idee**.

La regola che le tiene insieme è una sola: nessuno si fa male. I componenti si chiudono, la cancelleria torna al suo posto, i colleghi timbrano l'uscita e vanno a casa.

## Chi c'è

Il pericolo va da 1 a 5.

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

Da discutere, non è deciso: il secondo piano potrebbe essere quello dei **componenti** (Card, Scheletro, Tendina, Modale), che nel primo si vedono appena. Il Contatore sta meglio in cima: è lui che tiene ferme le 17:59.

## Aggiungere una creatura

Servono due cose con lo stesso `id`.

1. **Le parole**: una voce in `src/ui/registry.text.ts`, nella famiglia giusta. Basta copiarne una e cambiarla.
2. **Il disegno**, in uno di questi due modi:
   - un'immagine in `art/override/bestiary/<id>.png`: figura intera, sfondo trasparente, almeno 1000 pixel di altezza;
   - una funzione nei file `tools/art/kit/beasts-*.mjs`, da aggiungere all'elenco in `tools/art/build_bestiary.mjs`.

Poi:

```bash
npm run art:bestiary
```

La pagina, la miniatura e il posto nell'indice si sistemano da soli. `npm run build && npm test` controlla che ogni testo stia nella sua pagina e che ogni creatura abbia un disegno.

Questo basta per il Registro. Per farla **muovere e attaccare** in un piano servono i pezzi da animare e il suo comportamento: vedi «Una creatura nuova» in [PIANI.md](PIANI.md).

Per rifare un solo disegno senza aspettare gli altri: `node tools/art/build_bestiary.mjs printer thumbs` (`thumbs` sono le miniature).

## Come sono scritte

- Affettuose. Si prende in giro il lavoro d'ufficio, mai un'azienda, un cliente o una persona.
- Il testo descrive, l'attacco dice cosa fa, il punto debole suggerisce **un modo di giocare** e non un numero.
- L'appunto in rosso è la voce della Portineria: una riga sola, quasi sempre sul filo fra buffo e malinconico.
