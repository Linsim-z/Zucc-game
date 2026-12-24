import type { Sfx } from '../engine/audio';

/**
 * REGISTRO DELLE PRESENZE: tutte le parole del bestiario. Si possono riscrivere liberamente.
 * Scrive la Portineria, che ha un monitor al posto della testa e fa il turno di notte.
 * Nessuno si fa male: i componenti si chiudono, la cancelleria torna al suo posto, i colleghi vanno a casa.
 *
 * Per aggiungere una creatura: una riga qui, un disegno con lo stesso `id` (in tools/art/kit/beasts-….mjs, oppure
 * un'immagine in art/override/bestiary/<id>.png) e `npm run art:bestiary`. Le misure dei testi le controlla `npm test`.
 */
export type Role = 'attaccante' | 'tiratore' | 'sciame' | 'scudo' | 'trappola' | 'supporto' | 'mini boss' | 'boss' | 'fuggitivo';
export const ROLES: Role[] = ['attaccante', 'tiratore', 'sciame', 'scudo', 'trappola', 'supporto', 'mini boss', 'boss', 'fuggitivo'];
export interface Entry {
  id: string; name: string; kind: string; where: string; role: Role;
  /** da 1 a 5 zanne */
  danger: number;
  text: string; hit: string; weak: string; note: string;
  /** il verso che fa quando la si tocca: suono e altezza */
  cry: [Sfx, number];
  /** il nome nell'indice, se va a capo in un punto preciso */
  short?: string;
}
export interface Family { name: string; tag: string; list: Entry[] }

export const FAMILIES: Family[] = [
  {
    name: 'Componenti', tag: 'vengono dagli schermi', list: [
      { id: 'card', name: 'Card', kind: 'componente comune', where: 'ovunque, di solito in griglia', role: 'attaccante', danger: 1, cry: ['snap', 1],
        text: 'Di giorno mostra un nome, una scadenza e una barra ferma al 99%. Dopo le 17:59 si apre a metà, e nel dettaglio ci sono i denti.',
        hit: 'Morde con la metà di sopra e lecca quello che resta.', weak: 'Un occhio solo: alle spalle non vede chi arriva.', note: 'Una volta ne ho letta una fino in fondo. Si è commossa.' },
      { id: 'skeleton', name: 'Scheletro', kind: 'fantasma del caricamento', where: 'dove doveva già esserci qualcosa', role: 'scudo', danger: 2, cry: ['holo', .6],
        text: 'Ha la forma di una card che non è mai arrivata. Finché aspetta i dati i colpi lo attraversano, e ad aspettare è bravissimo.',
        hit: 'Un riflesso gli corre addosso, poi corre addosso a te.', weak: 'Quando il riflesso si spegne diventa solido. Per poco.', note: 'Dopo tre anni si è caricato. Era una tabella vuota.' },
      { id: 'chips', name: 'Sciame di Chip', kind: 'filtri selvatici', where: 'sopra gli elenchi lunghi, in stormo', role: 'sciame', danger: 2, cry: ['flap', 1.5],
        text: 'Ognuno porta un filtro che nessuno ricorda di aver messo. Quando sono abbastanza, nella stanza non resta nessun risultato.',
        hit: 'Girano in tondo e nascondono quello che hai intorno.', weak: 'Un colpo largo ne toglie cinque alla volta.', note: '«Cancella tutto» funziona. A dirlo, però, tremano le mani.' },
      { id: 'donut', name: 'Ciambella', kind: 'grafico a digiuno', where: 'nei cruscotti, vicino al distributore', role: 'attaccante', danger: 2, cry: ['thud', 1.3],
        text: 'Rotola per i corridoi in cerca dello spicchio che non torna. Quando lo trova lo mangia, e il mese dopo ne manca un altro.',
        hit: 'Prende la rincorsa e travolge. Le curve non le sa fare.', weak: 'Falla sbattere contro un muro: si rovescia.', note: 'Ho provato a sommare gli spicchi. Adesso non dormo.' },
      { id: 'dropdown', name: 'Tendina', kind: 'campo a sorpresa', where: 'in fondo ai moduli, dove c’è l’asterisco', role: 'trappola', danger: 3, cry: ['zip', .8],
        text: 'Lunga due piani, una voce per vertebra, nessuna in ordine alfabetico. Si arrotola dentro un rettangolo e aspetta che qualcuno scelga.',
        hit: 'Scatta fuori quando le passi davanti.', weak: 'Srotolata non si muove più: corri alla coda.', note: 'La voce giusta viene dopo la zeta.' },
      { id: 'modal', name: 'Modale', kind: 'finestra prepotente', where: 'davanti a quello che stavi facendo', role: 'scudo', danger: 3, cry: ['no', .8],
        text: 'Entra senza bussare, spegne la luce a tutto il resto e pretende una risposta. Finché resta lì, dietro non si muove niente.',
        hit: 'Annulla arriva piano. Conferma fa male.', weak: 'Fuori dalla cornice non sente: passale attraverso con uno scatto.', note: 'Ho risposto di sì per farla smettere. Era la domanda sbagliata.' },
      { id: 'toast', name: 'Toast', kind: 'avviso a scomparsa', where: 'negli angoli in alto, mai da solo', role: 'tiratore', danger: 1, cry: ['pop', 1],
        text: 'Salta fuori, annuncia che è andato tutto bene e sparisce. Nessuno ha mai saputo che cosa fosse andato bene.',
        hit: 'Spara l’avviso ancora caldo, di solito in faccia.', weak: 'Se lo prendi al volo non fa in tempo a parlare.', note: 'Ne ho visto uno rosso. Non ho voluto sapere.' },
      { id: 'timeline', name: 'Linea del tempo', kind: 'millepiedi di date', where: 'nello storico, sempre più in basso', role: 'attaccante', danger: 3, cry: ['tock', 1.2],
        text: 'Una zampa per ogni cosa successa, e a ogni passo ne succede un’altra. Chi la risale tutta ritrova sempre lo stesso martedì.',
        hit: 'Attraversa la stanza in fila e non chiede permesso.', weak: 'Spezzala a metà: i due pezzi litigano sulle date.', note: 'C’è anche il mio primo giorno. Non l’ho aperto.' },
      { id: 'priority', name: 'Priorità Alta', kind: 'fuoco fatuo', where: 'in cima a ogni elenco, con le altre', role: 'supporto', danger: 2, cry: ['bell', 1.4],
        text: 'Corre avanti e indietro chiamando tutti per nome. Dove passa lei il resto del piano si agita, e nessuno ricorda per che cosa.',
        hit: 'Non picchia: mette fretta a chi picchia.', weak: 'Da sola si spegne. Occupatene per prima, stavolta davvero.', note: 'Quando ne arrivano tre insieme metto su il caffè.' },
      { id: 'counter', name: 'Il Contatore', kind: 'colui che somma', where: 'in fondo ai conti', role: 'boss', danger: 5, cry: ['boom', .8],
        text: 'Nacque per contare le presenze. Finite quelle passò ai respiri, poi alle speranze, e arrivò a zero. Da allora gli manca un’unità, e ti ha visto arrivare.',
        hit: 'Cala le card una alla volta, poi chiama il «+1».', weak: 'Ogni card ha un conto suo. Portali tutti a zero.', note: 'Se ti chiede quanti siete, rispondi «nessuno».' },
    ],
  },
  {
    name: 'Cancelleria', tag: 'si è svegliata da sola', list: [
      { id: 'printer', name: 'Stampante inceppata', short: 'Stampante\ninceppata', kind: 'predatore di corridoio', where: 'in fondo al corridoio, mai dove serve', role: 'tiratore', danger: 3, cry: ['saw', .8],
        text: 'Dorme finché nessuno ha fretta. Poi spalanca il cassetto, mostra i denti e avvisa che manca il ciano. Il foglio era in bianco e nero.',
        hit: 'Sputa fogli roventi e chiude i cassetti di scatto.', weak: 'Quando si schiarisce la gola resta a bocca aperta.', note: 'Spegnere, riaccendere, correre. In quest’ordine.' },
      { id: 'chair', name: 'Sedia girevole', short: 'Sedia\ngirevole', kind: 'bestia a cinque ruote', where: 'nelle sale riunioni lasciate al buio', role: 'attaccante', danger: 2, cry: ['squeak', .8],
        text: 'Da quando nessuno la regola ha imparato a farlo da sola. Gira piano, cerca una schiena e, se la trova, la tiene fino a sera.',
        hit: 'Prende la rincorsa, si impenna e ricade.', weak: 'La leva è sotto, a destra. Un colpo e si siede lei.', note: 'Se al mattino è più bassa, qualcuno ha provato a difendersi.' },
      { id: 'postits', name: 'Sciame di post-it', short: 'Sciame di\npost-it', kind: 'farfalle di promemoria', where: 'attorno agli schermi rimasti accesi', role: 'sciame', danger: 1, cry: ['flap', 1.2],
        text: 'Ognuno porta un promemoria che qualcuno ha già dimenticato. Di notte cercano una fronte libera dove posarsi.',
        hit: 'Si attaccano addosso, e in tre pesano come un armadio.', weak: 'La colla dura poco: corri e cadono.', note: 'Su uno c’è scritto «ricordati». Di che cosa non ci stava.' },
      { id: 'tangle', name: 'Groviglio', kind: 'rampicante elettrico', where: 'sotto le scrivanie, dove nessuno guarda', role: 'trappola', danger: 2, cry: ['zap', 1],
        text: 'Cinquanta cavi che si sono trovati bene insieme. Ogni tanto uno prova ad andarsene, e gli altri lo vanno a riprendere.',
        hit: 'Afferra le caviglie e dà la scossa a chi si agita.', weak: 'Cerca la spina. Staccata quella, si addormenta.', note: 'Uno di quei cavi tiene acceso il palazzo. Auguri.' },
      { id: 'shredder', name: 'Distruggidocumenti', short: 'Distruggi-\ndocumenti', kind: 'belva d’archivio', where: 'accanto all’archivio, a digiuno da ieri', role: 'attaccante', danger: 4, cry: ['rip', .8],
        text: 'Mangia tutto quello che ha una firma in fondo. Gli avevano chiesto di fare spazio, e nessuno gli ha mai detto basta.',
        hit: 'Aspira verso di sé. Quello che entra esce a striscioline.', weak: 'Le graffette gli vanno di traverso: aspetta che tossisca.', note: 'Ha mangiato il regolamento. Da allora fa orari suoi.' },
      { id: 'phone', name: 'Interno 104', kind: 'voce senza reparto', where: 'su una scrivania senza sedia', role: 'supporto', danger: 2, cry: ['call', 1],
        text: 'Squilla alle 17:58. La voce chiede un nome, lo ripete sbagliato e passa la chiamata a chi stava dormendo.',
        hit: 'Uno squillo e si svegliano tutti. Poi frusta con il filo.', weak: 'Fra uno squillo e l’altro tace. Riaggancia lì.', note: 'Ho risposto una volta. Cercavano me.' },
      { id: 'binder', name: 'Faldone', kind: 'mollusco da scaffale', where: 'sul ripiano più alto, di costa', role: 'scudo', danger: 3, cry: ['thud', .7],
        text: 'Pesa come gli anni che contiene. Striscia sugli anelli, e quando finalmente si apre non smette più di aprirsi.',
        hit: 'Si lascia cadere dall’alto, poi si chiude con te in mezzo.', weak: 'La copertina para tutto. Gli anelli no.', note: 'Chi l’ha messo in ordine sta a pagina 212.' },
      { id: 'plant', name: 'Ficus', kind: 'pianta da ufficio, adulta', where: 'vicino alle finestre che non si aprono', role: 'trappola', danger: 3, cry: ['hush', .8],
        text: 'Nessuno lo bagna, nessuno lo sposta, tutti lo salutano. Ha messo radici in tre uffici e gira le foglie verso chi parla di potarlo.',
        hit: 'Le radici corrono sotto il pavimento e spuntano ai piedi.', weak: 'Il vaso è di coccio. Lo sa anche lui.', note: 'Gli parlo ogni sera. Da un po’ risponde.' },
    ],
  },
  {
    name: 'Colleghi', tag: 'erano già qui', list: [
      { id: 'numb', name: 'L’Assuefatto', kind: 'collega in risparmio energetico', where: 'open space, file centrali', role: 'attaccante', danger: 1, cry: ['drone', 1],
        text: 'Ha smesso di alzare la testa verso le undici di un giorno qualunque. Le mani vanno avanti da sole, la schiena ha preso la forma della sedia.',
        hit: 'Ti segue piano e ti appoggia addosso il suo lavoro.', weak: 'Un colpo secco alla tastiera e gli torna in mente casa.', note: 'Se ti chiede che giorno è, digli venerdì.' },
      { id: 'commuter', name: 'Il Pendolare', kind: 'viaggiatore in piedi', where: 'fra la timbratrice e il portone, avanti e indietro', role: 'attaccante', danger: 2, cry: ['bell', .8],
        text: 'Dorme appeso a una maniglia che non c’è. Sogna un posto a sedere, e anche nel sogno qualcuno ci ha messo lo zaino.',
        hit: 'Alla frenata ti arriva addosso, borsa compresa.', weak: 'Annuncia la sua fermata: si sveglia e scende.', note: 'Il suo treno passa davvero. Solo, non di qui.' },
      { id: 'stacker', name: 'Portapile', kind: 'archivio ambulante', where: 'sulle scale, sempre in salita', role: 'scudo', danger: 2, cry: ['paper', .7],
        text: 'Porta una pila di fogli più alta di lui e non sa chi l’abbia chiesta. Ogni volta che la posa qualcuno ne aggiunge un po’.',
        hit: 'Inciampa, e mezza stanza sparisce sotto la carta.', weak: 'Alleggeriscilo dall’alto, un colpo alla volta.', note: 'Mi ha chiesto dove metterla. Ho indicato su.' },
      { id: 'copies', name: 'Per conoscenza', short: 'Per\nconoscenza', kind: 'colleghi in copia', where: 'in fondo alle email, in fila', role: 'sciame', danger: 3, cry: ['blip', .7],
        text: 'Fanno tutti lo stesso gesto, un attimo dopo il primo. Ognuno è sicuro che a rispondere sarà un altro.',
        hit: 'Rispondono a tutti, tutti insieme.', weak: 'Tolto l’originale, gli altri svaniscono sollevati.', note: 'Una sera ho contato nove me. Ho salutato, per educazione.' },
      { id: 'contact', name: 'Il Referente', kind: 'apparizione su richiesta', where: 'sempre nell’altra stanza', role: 'trappola', danger: 3, cry: ['whoosh', .8],
        text: 'Tutti sanno chi è, nessuno l’ha visto arrivare. Ha una risposta per ogni domanda, e la dà a chi non l’ha fatta.',
        hit: 'Sparisce, riappare alle tue spalle e ti manda altrove.', weak: 'Chiedi per iscritto: finché non firma deve restare.', note: 'Ho risposto al suo biglietto nel 2011. Aspetto.' },
      { id: 'overtime', name: 'Lo Straordinario', short: 'Lo Straor-\ndinario', kind: 'lampada con qualcuno sotto', where: 'nell’unica stanza ancora accesa', role: 'tiratore', danger: 4, cry: ['key', .8],
        text: 'Doveva finire una cosa veloce. La lampada gli è cresciuta addosso, e dove la punta lui è sempre un’ora più tardi.',
        hit: 'Nel cono di luce il tempo va a metà. Il tuo.', weak: 'Resta al buio. L’interruttore è sulla schiena.', note: 'Gli porto una coperta. La mette sul computer.' },
      { id: 'holiday', name: 'Quasi in ferie', short: 'Quasi\nin ferie', kind: 'creatura di passaggio', where: 'vicino alle uscite, con gli occhiali da sole', role: 'fuggitivo', danger: 1, cry: ['squeak', 1.5],
        text: 'Ha finito tutto, o quasi. Quel quasi gli corre dietro da giugno con il telefono in mano.',
        hit: 'Semina ciabatte, creme e richieste dell’ultimo minuto.', weak: 'Se lo raggiungi prima che parta lascia cadere le ferie.', note: 'Io l’ho lasciato andare. Qualcuno deve pur riuscirci.' },
      { id: 'meeting', name: 'Riunione ricorrente', short: 'Riunione\nricorrente', kind: 'tavolo che convoca', where: 'sala 3, ogni lunedì, per sempre', role: 'mini boss', danger: 4, cry: ['crowd', .8],
        text: 'Cominciò come un quarto d’ora. Ora ha cinque gambe, quattro opinioni e nessun verbale. Chi si siede diventa parte del tavolo.',
        hit: 'Ti aggiunge agli invitati e ti avvicina una sedia.', weak: 'Zittisci chi parla, e gli altri si alzano da soli.', note: 'Ho preso appunti una volta. C’è scritto «ci aggiorniamo».' },
    ],
  },
];

export const BOOK = {
  head: ['PORTINERIA', 'TURNO DI NOTTE'], title: 'Registro\ndelle Presenze', sub: 'di quello che gira in ufficio dopo le 17:59',
  intro: 'Questo libro serviva a segnare chi entrava. Poi le 17:59 non sono più finite, e ho cominciato a segnare anche il resto.',
  legend: ['quanto è pericoloso', 'come attacca', 'come si ferma'],
  rule: 'Nessuno si fa male: i componenti si chiudono, la cancelleria torna al suo posto, i colleghi timbrano l’uscita e vanno a casa.',
  sign: 'Li ho disegnati a mano:\ncon Paint non rendevano.', by: 'la Portineria',
  index: 'Indice', pick: 'Scegline uno.\nLoro l’hanno già fatto con te.',
  labels: { family: 'Famiglia', danger: 'Pericolo', where: 'Dove' },
  blank: { name: 'Pagina bianca', kind: 'prossima segnalazione', text: 'Qui va il prossimo. Si sente già camminare al secondo piano, ma nessuno è ancora sceso a raccontare com’è fatto.', note: 'Se lo incontri prima tu,\nla matita è qui.' },
  prompt: 'Sfoglia il registro', voice: 'Registro delle Presenze',
  hints: { turn: 'sfoglia', index: 'indice', fam: 'famiglia', poke: 'tocca', open: 'apri', move: 'scegli', close: 'chiudi' },
};
