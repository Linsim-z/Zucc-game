/**
 * COME COMBATTE, IN SEI VIGNETTE. Per ogni creatura con la pagina viva: quali istanti della scenetta (src/ui/live.acts.ts) finiscono
 * nel PDF e che cosa c'è scritto sotto. Un istante è [didascalia della scenetta, secondi dopo che è comparsa, testo della vignetta].
 *
 * Una creatura che qui non c'è ha comunque le sue vignette: una per didascalia, scelte da sole. Per sceglierle a occhio:
 *   npm run bestiario -- --provini cv        tutti gli istanti in un foglio, dist-pdf/provini/cv.png
 */
export const SHOTS = {
  // ---------------------------------------------------------------- componenti
  toggle: [[0, .77, 'acceso: si carica…'], [0, 1.52, '…e scarica a terra: salta'], [1, .52, 'un colpo, e si spegne'], [2, .27, 'al buio non sa difendersi'], [3, 1.27, 'poi si ricorda chi è'], [4, 1.52, 'torna nelle impostazioni']],
  radio: [[0, .3, 'uno solo è scelto: è lui che fa male'], [0, 1.02, 'parte come una boccia…'], [0, 1.52, '…e fa strike'], [1, .27, 'se lo colpisci…'], [1, .55, '…la scelta salta su un altro'], [2, 1.5, 'nessuna delle precedenti']],
  progress: [[0, .27, 'striscia, e intanto si carica'], [0, .77, 'morde'], [1, .27, 'ogni colpo la rimanda indietro'], [2, 1, 'a novantanove si ferma. Trema.'], [3, .5, 'cento! Festeggia, e fa male'], [4, 1.5, 'operazione annullata']],
  stars: [[0, .77, 'prima ti guarda bene'], [0, 1.27, 'poi lancia le stelle che ha accese'], [0, 1.77, 'fanno male una per una'], [1, .55, 'ogni colpo gliene spegne una'], [2, .5, 'a zero ci rimane male'], [2, 1.27, 'approfittane, con tatto']],
  search: [[0, .77, 'scrive quello che cerca'], [0, 2.02, 'dove guarda, scotta'], [1, 1.77, 'se gli passi dietro…'], [1, 2.9, '…e salti il raggio…'], [2, .5, '…si incanta sul niente'], [2, 1.27, 'è il momento giusto']],
  badge: [[0, .5, 'se lo ignori, cresce'], [0, 1.5, 'e cresce ancora'], [1, 1.02, 'poi si tuffa'], [2, 1.55, 'a 99+ pesa come un’incudine'], [3, .3, 'basta toccarlo'], [4, .95, 'letto']],
  cells: [[0, 1.9, 'marciano, e a ogni muro scendono'], [1, 1.02, 'sparano errori'], [2, 1, 'spariscono: le righe dicono dove cadranno'], [2, 2.5, 'si ordinano dalla A alla Z'], [3, 1.02, 'adesso, che sono a terra'], [4, .75, 'chiuso senza salvare']],
  cursor: [[0, .9, 'ti seleziona…'], [0, 1.4, '…ti solleva…'], [0, 2.4, '…e ti molla'], [1, 1.02, 'esci dal riquadro'], [2, 1.02, 'e resta lì, con la clessidra'], [3, 1.5, 'rilasciato']],
  captcha: [[0, 1.8, 'un, due…'], [0, 3.27, '…tre, stella! Chi si è mosso?'], [1, 2.9, 'se stai fermo, ti crede'], [2, .6, '…è un criceto'], [2, 1.27, 'adesso'], [3, 2.3, 'verifica riuscita']],
  tabs: [[0, 1.27, 'la viola fa partire un video'], [1, 1.27, 'l’arancio sputa finestrelle'], [2, 1.27, 'la verde morde…'], [2, 2.02, '…e resta incastrata'], [3, .6, 'ogni terzo di vita se ne chiude una'], [4, 1.27, 'chiudi tutte']],
  // ---------------------------------------------------------------- cancelleria
  stapler: [[0, 1.27, 'tre punti, uno in fila all’altro'], [1, .4, 'da vicino spalanca la bocca…'], [1, .77, '…e ti spilla a terra'], [2, .6, 'finita la coda, si apre'], [2, 1.27, 'è il momento'], [3, 1.5, 'torna in prestito']],
  mouse: [[0, .77, 'doppio clic'], [1, .77, 'scatta: saltalo'], [1, 1.02, 'oltre il cavo, il cavo se lo riprende'], [1, 1.77, 'a pancia in su non fa paura'], [2, .77, 'a metà vita lo strappa'], [3, 1.5, 'disconnesso']],
  lunch: [[0, .77, 'chiusa, i colpi scivolano'], [1, .4, 'per infilzare deve aprirsi'], [1, 1.02, 'e infilza'], [1, 2.02, 'adesso, che è aperta'], [2, 1.77, 'o ti salta in testa e si chiude'], [3, 1.5, 'scade domani']],
  wetfloor: [[0, .52, 'stende il cartello e ci sale'], [0, 1.02, 'dove passa, resta bagnato'], [1, .27, 'colpiscilo mentre è sul bagnato'], [2, .27, 'cade. Come da cartello'], [3, .77, 'da vicino lo chiude di scatto'], [4, 1.27, 'attenzione']],
  stamp: [[0, .55, 'sceglie una parola…'], [0, 1.05, '…salta…'], [0, 2.05, '…e quello che c’è scritto, succede'], [1, 2.05, 'ogni tanto sbaglia'], [2, 1.77, 'se va a vuoto…'], [2, 2.8, '…resta incollato: adesso']],
  vending: [[0, 1.77, 'i rulli decidono che cosa ti tocca'], [1, 1.52, 'se la merendina si incastra…'], [2, 1.02, '…a calci, scende per te'], [3, 1.02, 'troppo vicino: NON SCUOTERE'], [3, 1.52, 'c’era scritto'], [4, 1.02, 'fuori servizio']],
  turnstile: [[0, .52, 'luce rossa: badge non valido'], [1, 1.77, 'mulinello: stai lontano'], [1, 3.27, 'ti fa passare quando vuole lui'], [2, .15, 'poi gli scappa il verde…'], [3, 1.02, '…passa di corsa, e va in tilt'], [4, 1.02, 'passate pure tutti']],
  // ---------------------------------------------------------------- colleghi
  cv: [[0, .77, 'si vanta, e il naso cresce'], [0, 3.02, 'ogni vanto, un pezzo in più'], [1, .77, 'touché'], [2, 1.27, 'colpiscilo mentre affonda: crac'], [2, 2.27, 'senza naso, dice la verità'], [3, 1.02, 'le faremo sapere']],
  sisyphus: [[0, .77, 'spinge gli stessi mesi da anni'], [0, 1.27, 'te li fa rotolare addosso'], [1, .77, 'o li solleva…'], [1, 1.52, '…e li lascia andare'], [2, 1.27, 'rimandaglieli'], [3, 1.02, '…finito?']],
  remote: [[0, 1.02, 'condivide lo schermo. Con te'], [1, .27, 'senza finestra è in pigiama: adesso'], [2, .52, 'cade la linea…'], [3, .27, '…ed è già alle tue spalle'], [3, .52, 'il fermo immagine si sbriciola'], [4, 1.02, 'esci dalla riunione']],
  receipts: [[0, .52, 'cerca lo scontrino giusto…'], [0, 1.02, '…e ti tira a sé'], [1, 1.27, 'poi fa la trottola'], [2, .27, 'e le gira la testa: adesso'], [3, .77, 'un terzo alla volta si srotola'], [4, 1.02, 'rimborso a novanta giorni']],
  headless: [[0, .52, 'se la stacca…'], [0, 1.02, '…e te la lancia: morde'], [1, 1.02, 'calciala lontano'], [2, .77, 'senza, va a tentoni'], [3, .77, 'o la usa come mazza'], [4, 1.27, 'ritrovata sotto la scrivania']],
  consultant: [[0, .77, 'se ti volti, si avvicina'], [1, .77, 'se lo guardi, si ferma'], [2, 1.27, 'allunga la mano, e non molla'], [3, 2.27, 'reggi il suo sguardo: si copre'], [3, 3.02, 'adesso'], [4, 1.27, 'segue fattura']],
  // ---------------------------------------------------------------- leggende
  twins: [[0, .77, '«Salta con noi.»'], [0, 1.77, 'salta con loro, tre volte'], [1, 1.02, 'poi si apre l’ascensore…'], [1, 1.52, '…e viene giù il caffè'], [2, 3.02, 'se ne cade una, l’altra la rialza'], [3, 1.02, 'insieme, o niente']],
  clip: [[0, .77, 'indovina che cosa stai per fare…'], [0, 2.02, '…e ti salta addosso'], [1, 1.27, 'fai altro, e sbaglia mira'], [2, .77, 'si storce dal dispiacere'], [2, 1.27, 'adesso'], [3, 2.27, 'non mostrare più questo consiglio']],
  vampire: [[0, 1.77, 'manda un invito'], [0, 2.77, 'se ti tocca, hai accettato'], [0, 3.52, '…e addio pomeriggio'], [1, 1.27, 'rifiuta'], [2, 1.52, 'il mantello è pieno di appuntamenti'], [4, 1.27, 'sposto l’invito']],
  offline: [[1, .27, 'corre, salta i cactus…'], [1, .52, '…spostagliene uno'], [1, 1.02, 'e inciampa'], [1, 2.77, 'game over: adesso'], [2, .77, 'da vicino, morde'], [3, 1.27, 'la connessione è tornata']],
  assistant: [[0, 1.27, 'ti chiude un’abilità a chiave'], [1, 1.02, 'mette un timer. Su di te'], [2, .27, 'staccale la spina'], [2, .77, 'e si spegne piano piano'], [2, 1.77, 'adesso, che canta'], [3, 1.02, 'mi dispiace']],
  deadline: [[0, .77, 'si vede solo la pinna'], [1, 1.27, 'taglia il pavimento: salta'], [2, .52, 'un colpo forte, e si proroga'], [3, 1.77, 'oggi.'], [4, 1.52, 'all’ultimo salto si spiaggia'], [5, 1.02, 'ci rivediamo a fine mese']],
  call: [[0, .27, 'striscia fuori dallo schermo…'], [0, 1.27, '…e ti prende per una caviglia'], [1, 1.02, 'o con i capelli'], [2, 1.52, 'quando squilla…'], [3, 1.77, '…rispondi tu, prima che esca'], [4, 1.02, 'ci risentiamo fra sette giorni']],
};
