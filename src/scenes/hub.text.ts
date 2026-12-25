/**
 * TUTTI I TESTI DELL'ATRIO. Si possono riscrivere liberamente: ogni riga fra apici è una battuta.
 * Dove c'è un elenco di elenchi, a ogni interazione si passa al gruppo successivo.
 */
export const T = {
  cartello: ['Atrio', 'Piano terra. Ore 17:59, da sempre.'],

  portineria: {
    nome: 'Portineria',
    prima: [
      'Ah. Un badge che si muove. Buonasera.',
      "Qui sono le 17:59. Da quanto? Non si sa: l'orologio ha aperto un ticket.",
      "Per uscire bisogna salire. L'ascensore è in fondo a destra, dopo l'archivio.",
      'Un piano alla volta, fino in cima. Dicono che lassù siano le 18:00.',
    ],
    dopo: [
      ['Il caffè è gratis. Il tempo che ci metti, no.'],
      ['Per cambiare collega ci sono gli armadietti. Nessuno si offende. Quasi.'],
      ['Sono qui dal Windows 95. Ho visto cose che voi desktop non potete immaginare.'],
      ['Al primo piano c’è l’open space. Se qualcuno ti fissa con la tazza in mano, non è cattiveria: è martedì.'],
      ['La riunione del primo piano è cominciata lunedì. Non mi risulta sia finita. Non mi risulta quale lunedì.'],
      ['Se ti prudono le mani c’è lo sfogatoio, accanto alla bacheca. I colleghi no, grazie.'],
      ['Se finisci la Pazienza, siediti un attimo. Qui il tempo non passa: nessuno se ne accorge.'],
    ],
    /** un saluto diverso per ogni personaggio */
    saluto: {
      tacmar: 'TACMAR. Per favore: la timbratrice non è un sacco da boxe.',
      sarluc: 'SARLUC. Sì, lo so che il banco è storto di due pixel.',
      bardal: 'BARDAL. Il campo è al sesto piano. Credo. Tieni pronta la racchetta.',
      madste: 'MADSTE. Ti sentivo arrivare dal parcheggio.',
      capfra: 'CAPFRA. Sei tu o uno dei tuoi avatar? Lascia stare, timbrate tutti.',
      cicgiu: 'CICGIU. Una benedizione a questo z-index, se avanza tempo.',
      linsim: 'LINSIM. Raccontamela breve, che qui è sempre la stessa ora.',
      becale: 'BECALE. Mi dicono che per te la giornata comincia adesso.',
      benmir: "BENMIR. Dentro non c'è vento. Però l'aria condizionata promette bene.",
      fraiva: 'FRAIVA. Se ti allontani tu, si spegne il palazzo. Resta nei paraggi.',
    } as Record<string, string>,
  },

  timbratrice: { nome: 'Timbratrice', righe: [['BIP. Ore 08:59. In orario, per un soffio.'], ['BIP. Risulti già dentro. Come tutti, del resto.'], ['BIP. Questa volta la macchina ha timbrato te.']] },
  bacheca: {
    nome: 'Bacheca', righe: [
      ['SMARRITA motivazione. Vista l’ultima volta lunedì alle 9:04. Chi la trova può tenerla fino a venerdì.'],
      ['AVVISO. La riunione per ridurre le riunioni è stata divisa in tre riunioni.'],
      ['CERCASI quarto per il padel. Astenersi chi dice «ci provo».'],
      ["SI RICORDA che l'ascensore ferma a tutti i piani. Anche a quelli che non esistono."],
      ['Il corso «Gestire la calma» è rimandato con urgenza.'],
    ],
  },
  caffe: { nome: 'Caffè eterno', righe: [['Un caffè lungo quanto una call. Ti senti in grado di fare le scale.'], ['Un altro. Le mani scrivono da sole.'], ['Zucchero esaurito. La macchina si scusa a modo suo: niente resto.']] },
  server: { nome: 'Altare dei server', righe: [["Uptime 99,98%. Per lo 0,02 si accende un cero."], ['Una spia lampeggia. Meglio non chiederle perché.'], ['Hai provato a spegnerlo e riaccenderlo? Lui ha provato con te.']] },
  portone: { nome: 'Portone', righe: [['Chiuso. Fuori piove sulla pianura. Per uscire devono essere le 18:00.'], ['Lo zerbino dice «salve con nome». Meglio obbedire.']] },

  /** che cosa si sente quando si colpisce qualcosa: una battuta per volta, in ordine, poi si ricomincia */
  colpi: {
    portone: ['Chiuso.', 'Chiuso anche così.', 'Fuori piove lo stesso.'], timbratrice: ['BIP.', 'BIP. Timbratura energica.', 'BIP. Questa era la pausa.', 'BIP. Straordinario non autorizzato.'],
    bacheca: ['Un avviso in meno.', 'Non l’aveva letto nessuno.', 'Le puntine reggono.'], portineria: ['Ehi.', 'Prendo nota.', 'Il bancone è in comodato.', 'C’è lo sfogatoio, per quello.'],
    registro: ['Risulti agli atti.', 'Una pagina in meno. Meglio.', 'Presenza contestata.'], caffe: ['Glu glu.', 'Un altro colpetto.'], offerto: 'Offre la casa.', ignoto: ['Non fa una piega.', 'Non si volta.', 'Pensa ancora al lunedì.'],
    armadietti: ['Occupato.', 'Un attimo.', 'Occupato anche qui.'], formazione: ['Avanti.', 'È aperto: basta spingere.'], schedari: ['Era in ordine alfabetico.', 'Archiviato.', 'Definitivo. Quasi.'],
    server: ['Uptime 99,97%.', 'Uptime 99,96%.', 'Uptime 99,95%. Basta così, grazie.', 'Riavvio. Uptime 99,98%.'], ascensore: ['Già chiamato.', 'Insistere non lo fa scendere prima.', 'Premere due volte non serve.'],
    lunedi: ['Lunedì finito.', 'Di nuovo lunedì.'], assopito: '…eh? Presente.',
  },

  prompt: { portone: 'Prova a uscire', timbratrice: 'Timbra', bacheca: 'Leggi', portineria: 'Parla', caffe: 'Prendi un caffè', armadietti: 'Cambia personaggio', server: 'Accendi un cero', formazione: 'Prova le abilità', registro: 'Sfoglia il registro', ascensore: "Chiama l'ascensore" },

  postit: { titolo: 'Da fare oggi', fatto: 'Tutto fatto. Strano.', voci: { cammina: 'camminare', salta: 'saltare', doppio: 'risaltare, in aria', scatta: 'scattare', attacca: 'attaccare', scendi: 'scendere dai ripiani', parla: 'parlare in portineria', formazione: 'provare le abilità', registro: 'sfogliare il registro', ascensore: "prendere l'ascensore" } },
};
