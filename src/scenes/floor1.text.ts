/**
 * TUTTI I TESTI DEL PIANO 1. Si possono riscrivere liberamente: ogni riga fra apici è una battuta.
 * Dove c'è un elenco di elenchi, a ogni interazione si passa al gruppo successivo.
 */
export const T = {
  cartello: ['Piano 1', 'Open space. Si esce alle 18:00. Sono le 17:59.'],
  boss: ['Riunione ricorrente', 'Ogni lunedì, dal 2009. Oggi compreso.'],
  chiuso: ['Verbale approvato', 'La sala è libera. Non succedeva da un po’.'],

  /** cartellini con il tasto */
  prompt: { esci: "Prendi l'ascensore", caffe: 'Prendi un caffè', parla: 'Parla', mese: 'Guarda', idrante: 'Leggi', posta: 'Leggi', lavagna: 'Leggi', smarriti: 'Guarda' },

  mese: { nome: 'Dipendente del mese', righe: [
    ['Sette mesi, sette ritratti. È sempre la macchina del caffè.', 'Agosto è vuoto: era in ferie. Si dice che quel mese sia successo di tutto.'],
    ['Qualcuno ha scritto a matita: «Anch’io, una volta». Poi basta.'],
  ] },
  idrante: { nome: 'Sant’Idrante', righe: [
    ['«Sant’Idrante, protettore dei rilasci del venerdì». Il vetro si rompe solo in caso di lunedì.'],
    ['Accanto c’è il quadro delle luci. Tutti gli interruttori sono su «acceso». Non ne esiste un altro tipo.'],
  ] },
  posta: { nome: 'Posta in arrivo', righe: [
    ['Tre scomparti: URGENTE, PIÙ URGENTE, VARIE. I primi due traboccano. Nel terzo c’è una cartolina.', '«Qui si sta bene. Salutami il collega della finestra». Il timbro è del 1998.'],
    ['L’organo suona da solo. Ogni nota è una mail a cui qualcuno ha risposto «a tutti».'],
  ] },
  lavagna: { nome: 'Lavagna', righe: [
    ['Da fare: tutto. In corso: «quasi». Fatto: una ragnatela, e la parola «presto».'],
    ['Il foglietto «quasi» è lì da tanto che il sughero ne ha preso la forma.'],
  ] },
  smarriti: { nome: 'Oggetti smarriti', righe: [
    ['Un ombrello, il filo del discorso, un weekend, la voglia, una scarpa.', 'Il posto della pazienza è vuoto. «Già ritirata», dice il cartellino. Buon per te.'],
    ['Il barattolo del buon umore è vuoto. Però qualcuno l’ha sciacquato e rimesso a posto. È già qualcosa.'],
  ] },

  caffe: { nome: 'Area break', primo: ['Un caffè caldo. Per un attimo non è le 17:59: è solo una pausa.'], poi: [['Il bicchierino è finito. Il cucchiaino no: quelli non finiscono mai.'], ['«Scegliere la quantità di zucchero.» Il pulsante è consumato. La scelta, no.']] },

  /** chi hai rimandato a casa si ferma un momento, prima di uscire davvero */
  risvegli: [
    { righe: ['Da quanto ero lì? L’ultima cosa che ricordo è «ci metti un attimo».', 'Avevo due faldoni in braccio. Non so nemmeno di chi fossero.', 'Finisco il caffè e vado. Stavolta sul serio.'], poi: ['Vado, vado. Lo dico da un po’, ma adesso ho la borsa in mano.'] },
    { righe: ['Ah, il rumore. Eri tu. Grazie: qui di solito si sente solo il neon.', 'In fondo c’è la sala riunioni. Si entra per cinque minuti.', 'Un consiglio: manda a casa prima chi parla. Il tavolo, da solo, non sa che dire.'], poi: ['Prima chi parla. Poi il tavolo.'] },
    { righe: ['Ho riaperto gli occhi e c’era qualcuno sveglio. Che impressione.', 'Se vedi una sirena accesa, comincia da lei: è il resto che le corre dietro.', 'E se arrivi in cima… chiedi se sono poi arrivate, le 18:00.'], poi: ['Mi aspettano a cena. Credo. Spero che sia la stessa cena.'] },
    { righe: ['Il caffè è gratis. È la sola cosa, qui dentro, che ha sempre funzionato.', 'Lo prendo e mi siedo. Seduto davvero, dico: non davanti a uno schermo.', 'Sai che da quella finestra si vede il fiume? Undici anni, e non mi ero mai girato.'], poi: ['Shh. Sto guardando il fiume.'] },
  ],
  nome: 'Collega',

  /** Pazienza finita: ogni volta una riga diversa */
  finita: { sopra: 'CARTELLINO DI PRESENZA', titolo: 'Pazienza finita', righe: ['Capita anche ai migliori, di solito verso le 17:59.', 'Un respiro. Il piano non va da nessuna parte.', 'Nessuno si è fatto male. Solo l’umore.', 'Il corso «Gestire la calma» era rimandato, in effetti.'], timbro: 'Pausa', nota: ['Ti tengo il posto. Portineria', 'Bevi un bicchiere d’acqua. Portineria', 'Riprovaci, non lo dico a nessuno. Portineria'], riprova: 'Riprova da qui', atrio: "Torna nell'atrio" },
  /** fine del piano */
  fatto: { sopra: 'CARTELLINO DI PRESENZA', titolo: 'Piano 1, uscita', sotto: 'Entrata 17:59. Uscita 17:59. Straordinari: molti.', timbro: 'Timbrato', nota: 'Il piano 2 è ancora in allestimento. Torna quando vuoi. Portineria', atrio: "Torna nell'atrio", ancora: 'Rifai il piano' },
  righe: { tempo: 'Tempo trascorso (altrove)', casa: 'Colleghi mandati a casa', posto: 'Cancelleria tornata a posto', presi: 'Colpi presi', schivati: 'Colpi schivati', pause: 'Pause forzate', stanza: 'Arrivo' },
  stanze: ['Posta in partenza', 'Posta in arrivo', 'Da fare', 'Priorità', 'Sala riunioni'],

  postit: { titolo: 'Prima ora', fatto: 'Ecco. Si impara presto.', voci: { colpo: 'attaccare, tre di fila', abilita: "usare un'abilità", scatto: 'scattare via da un attacco', super: 'sprecare una super' } },
};
