import type { Act, Live } from './live';

/**
 * LE SCENETTE DEL REGISTRO: che cosa succede sulla pagina di ogni creatura viva, e le didascalie scritte a penna.
 * Si leggono dall'alto in basso: `S` è la pagina, `f` la creatura, `S.me` l'omino. `yield 1.2` aspetta 1,2 secondi;
 * `yield* S.move('morso', 200, 'morde')` porta l'omino a 200 di distanza e fa fare alla creatura quella mossa.
 * Le didascalie si possono riscrivere liberamente: una riga corta, minuscola, come un appunto.
 */
export interface Frame {
  /** ingrandimento da vicino; quanto spostare la creatura a destra e quanto alzarla nella pagina */ z?: number; x?: number | ((f: any) => number); up?: number;
  /** a che distanza guarda quando è sola: chi si avvicina o si allontana qui sta fermo */ stay?: number; /** mezza larghezza della stanza, e quanto si allarga e si stringe la pagina */ span?: number; min?: number; max?: number; /** dove si trova, rispetto al centro */ at?: number;
  /** in primo piano guarda a destra */ right?: boolean; /** che cosa tenere fermo mentre è in primo piano */ still?(f: any, dt: number): void;
}
type Scene = (S: Live, f: any) => Act;

export const FRAMES: Record<string, Frame> = {
  toggle: { stay: 165 }, radio: { stay: 235, z: 2.35, x: f => (1 - f.sel) * 88 }, progress: { stay: 60, x: -14, still: f => { f.p = Math.max(f.p, 34); if (f.p > 88) f.p = 34; } }, stars: { stay: 275 }, search: { stay: 260 },
  badge: { stay: 210, z: 3, up: 350, still: f => { f.num = 42; } }, cells: { z: 1.9, up: 230 }, cursor: { stay: 210, z: 2.7, up: 330 }, captcha: { stay: 230 }, tabs: { stay: 260 },
  stapler: { stay: 260, z: 2.1, x: 14 }, mouse: { stay: 200, z: 2.7, x: 6 }, lunch: { stay: 230 }, wetfloor: { stay: 145 }, stamp: { stay: 230 }, vending: { stay: 260 }, turnstile: { stay: 200 },
  cv: { stay: 220, x: -26, z: 2.5, still: f => { f.long = 3; } }, sisyphus: { stay: 300, x: -52, z: 2.05 }, remote: { stay: 260 }, receipts: { stay: 180 }, headless: { stay: 220 }, consultant: { stay: 200, right: true, still: f => { f.seen = 0; } },
  twins: { stay: 240, z: 2.3, still: f => { f.posing = true; } }, vampire: { stay: 240 }, clip: { stay: 240 }, deadline: { stay: 260, still: f => { f.vx *= .8; } }, offline: { stay: 330, z: 1.72, x: 14, span: 460, min: .74, at: 270 }, assistant: { stay: 260, z: 1.86, x: -46 }, call: { stay: 260, z: 1.45, x: 81 },
};

export const ACTS: Record<string, Scene> = {
  // ---------------------------------------------------------------- componenti
  *toggle(S, f) {
    yield* S.move('scossa', 250, 'acceso: scarica a terra', { rest: false }); yield .28; S.me.jump(); yield 1.1;
    S.cap('un colpo, e si spegne'); yield* S.hit(6); yield 1;
    S.cap('al buio non sa difendersi'); yield* S.hit(12); yield .5; yield* S.hit(12); yield .9;
    S.cap('poi si ricorda chi è'); yield 1.9; yield* S.bye('torna nelle impostazioni');
  },
  *radio(S) {
    yield* S.move('boccia', 270, 'quello scelto ti rotola addosso'); yield .6;
    S.cap('se lo colpisci, la scelta salta'); yield* S.hit(8); yield 1.3; yield* S.hit(8); yield 1.3; yield* S.bye('nessuna delle precedenti');
  },
  *progress(S, f) {
    f.p = 58; yield* S.move('morso', 130, 'si carica, e intanto morde'); yield .5;
    f.p = 90; S.cap('ogni colpo la rimanda indietro'); yield* S.hit(9); yield 1.1;
    f.p = 98.6; S.cap('a novantanove si ferma. Trema.'); f.begin('festa'); S.me.eyes = null; S.me.pace = 200; S.me.goal = f.x + S.side * 285; yield S.until(() => f.mode === 'strike', 6); S.cap('cento!'); yield 2.4;
    f.p = 40; yield* S.bye('operazione annullata');
  },
  *stars(S, f) {
    yield* S.move('recensione', 300, 'lancia le stelle che ha accese'); yield .3;
    S.cap('ogni colpo gliene spegne una'); for (let i = 0; i < 6 && f.mode !== 'giù'; i++) { yield* S.hit(4); yield .3; }
    S.cap('a zero ci rimane male'); yield 1; yield* S.hit(12); yield 1.5; yield* S.bye('personale scortese');
  },
  *search(S, f) {
    yield* S.move('raggio', 270, 'dove guarda, scotta'); yield .7;
    yield S.until(() => S.idle, 3); yield* S.stand(230); S.cap('non farti trovare…'); f.begin('raggio'); yield S.until(() => f.mode === 'strike', 3); const s = S.side; S.safe(4); S.me.eyes = null; S.me.pace = 430; S.me.goal = f.x - s * 290; yield 1.2; S.me.goal = f.x + s * 290; yield .3; S.me.jump(); yield S.until(() => f.mode === 'rest', 4);
    S.cap('…e si incanta sul niente'); yield .6; yield* S.hit(12); yield 1; yield* S.bye('nessun altro risultato');
  },
  *badge(S, f) {
    f.num = 9; S.cap('se lo ignori, cresce'); yield* S.stand(230); yield S.until(() => (f.num = Math.min(74, f.num + .32)) >= 74, 4); yield* S.move('tuffo', 0, 'si tuffa'); yield .4;
    f.num = 99; yield* S.move('tonfo', 0, 'a 99+ pesa come un’incudine'); yield .5; f.num = 70; yield S.until(() => S.idle, 3);
    S.cap('basta toccarlo'); yield* S.toss(4); yield 1.8; yield* S.bye('letto');
  },
  *cells(S) {
    S.cap('marciano, e a ogni muro scendono'); yield* S.stand(200); yield 1.8; yield* S.move('errore', 150, 'sparano errori'); yield 1;
    yield* S.move('ordina', 60, 'si ordinano dalla A alla Z'); S.cap('adesso, che sono a terra'); yield* S.hit(16); yield .5; yield* S.hit(16); yield 1.5; yield* S.bye('senza salvare');
  },
  *cursor(S, f) {
    yield* S.move('seleziona', 220, 'ti seleziona, ti solleva, ti molla'); yield .8;
    yield S.until(() => S.idle, 3); yield* S.stand(200); S.cap('esci dal riquadro'); f.begin('seleziona'); yield .75; const s = S.side; S.me.eyes = null; S.me.pace = 620; S.me.goal = f.x + s * 330; yield .2; S.me.dash(); yield S.until(() => f.mode === 'attende', 4);
    S.cap('e resta lì, con la clessidra'); yield .7; yield* S.toss(12); yield 1.2; yield* S.bye('rilasciato');
  },
  *captcha(S, f) {
    yield* S.stand(260); S.cap('un, due, tre… stella'); f.begin('stella'); yield S.until(() => f.mode === 'strike', 3); const s = S.side; let k = 0; S.me.pace = 150; S.me.eyes = f.x; yield S.until(() => { S.me.goal = f.x + s * (250 + 60 * Math.sin(++k / 40)); return f.mode !== 'strike'; }, 7); S.me.goal = S.me.x; yield .5;
    yield S.until(() => S.idle, 3); yield* S.stand(230); S.cap('se stai fermo, ti crede'); f.begin('stella'); yield S.until(() => f.openT > 0, 8); S.cap('…è un criceto'); yield .9; yield* S.hit(14); yield .5; yield* S.hit(14); yield 1.4;
    yield* S.bye('verifica riuscita');
  },
  *tabs(S, f) {
    f.next = 0; yield* S.move('video', 290, 'la viola fa partire un video'); yield .3; yield* S.move('popup', 260, 'l’arancio sputa finestrelle'); yield .8;
    yield* S.move('morso', 230, 'la verde morde, e resta incastrata'); yield* S.hit(14); yield 1.2;
    f.hp = f.max * .69; S.cap('ogni terzo di vita se ne chiude una'); yield* S.hit(12); yield 2; yield* S.bye('chiudi tutte');
  },
  // ---------------------------------------------------------------- cancelleria
  *stapler(S, f) {
    yield* S.move('punti', 280, 'tre punti, uno in fila all’altro'); yield .4; yield* S.move('morso', 130, 'da vicino ti spilla a terra'); yield 1.3;
    yield S.until(() => S.idle, 3); f.ammo = 0; S.cap('finita la coda, si apre'); yield 1.1; yield* S.hit(14); yield .4; yield* S.hit(14); yield 1.2; yield* S.bye('torna in prestito');
  },
  *mouse(S, f) {
    yield* S.move('clic', 130, 'doppio clic'); yield .3; yield* S.stand(230); S.cap('oltre il cavo, il cavo se lo riprende'); f.px = S.A.bounds[0] + 640; S.safe(2.2); f.begin('scatto'); yield S.until(() => f.mode === 'strike', 2); S.me.jump(820); yield S.until(() => f.mode === 'ribalta', 2.5); yield .7; yield* S.hit(12); yield 1.4;
    f.hp = f.max * .55; S.cap('a metà vita lo strappa'); yield* S.hit(9); yield 2.4; yield* S.bye('disconnesso');
  },
  *lunch(S, f) {
    S.cap('chiusa, i colpi scivolano'); yield* S.hit(8); yield .8; yield* S.move('forchetta', 210, 'per infilzare deve aprirsi'); yield .1; yield* S.hit(12); yield .9;
    S.kit.fights = false; yield* S.move('testa', 210, 'o ti salta in testa e si chiude'); yield 1.6; S.kit.fights = true; yield* S.bye('scade domani');
  },
  *wetfloor(S, f) {
    yield* S.move('surf', 300, 'dove passa, resta bagnato'); yield .3;
    S.cap('colpiscilo mentre è sul bagnato'); yield* S.hit(8); yield 1.1; S.cap('come da cartello'); yield* S.hit(12); yield 1.6;
    yield* S.move('cartello', 130, 'da vicino, chiude il cartello'); yield .8; yield* S.bye('attenzione');
  },
  *stamp(S, f) {
    const say = f.draw_.bind(f); f.draw_ = () => 0; yield* S.move('timbro', 210, 'quello che c’è scritto, succede'); yield .8; f.draw_ = () => 3; yield* S.move('timbro', 200, 'ogni tanto sbaglia'); yield 1.9;
    yield S.until(() => S.idle, 3); yield* S.stand(220); f.draw_ = () => 0; S.cap('se va a vuoto, resta incollato'); const s = S.side; f.begin('timbro'); yield S.until(() => f.mode === 'strike', 3); yield .56; S.me.eyes = null; S.me.facing = -s; S.me.dash(); S.me.goal = S.me.x - s * 260; yield S.until(() => f.mode === 'incollato', 3); yield .5; yield* S.hit(14); yield 1.2; f.draw_ = say; yield* S.bye('pratica chiusa');
  },
  *vending(S, f) {
    S.me.pace = 320; yield* S.stand(270); S.cap('i rulli decidono che cosa ti tocca'); f.begin('rulli'); f.kind = 0; yield S.until(() => f.mode === 'rest', 7); yield .6;
    yield S.until(() => S.idle, 3); yield* S.stand(230); S.cap('se la merendina si incastra…'); f.begin('rulli'); f.kind = 2; yield S.until(() => f.mode === 'incastro', 7); yield .5; S.cap('…a calci, scende per te'); yield* S.hit(11); yield .25; yield* S.hit(11); yield .25; yield* S.hit(11); yield 1.8;
    yield* S.move('crollo', 170, 'troppo vicino: NON SCUOTERE'); yield .3; yield* S.hit(14); yield 1; yield* S.bye('fuori servizio');
  },
  *turnstile(S, f) {
    S.cap('luce rossa: badge non valido'); yield* S.hit(9); yield 1; yield* S.move('giro', 230, 'mulinello'); yield .6;
    yield* S.stand(260); S.cap('poi gli scappa il verde'); f.begin('badge'); yield S.until(() => f.green > 0, 4); const s = S.side; S.me.eyes = null; S.me.pace = 700; S.me.goal = f.x + s * 130; yield S.until(() => S.me.idle, 1); S.cap('passa di corsa'); S.me.facing = -s; S.me.dash(); S.me.goal = f.x - s * 170; yield .9; S.me.eyes = f.x; yield* S.hit(16); yield 1.2; yield* S.bye('passate pure tutti');
  },
  // ---------------------------------------------------------------- colleghi
  *cv(S, f) {
    f.long = 1; yield* S.move('vanto', 270, 'più si vanta, più il naso cresce'); yield .5; yield* S.move('vanto', 270); yield .5; f.long = 5; yield* S.move('stoccata', 270, 'touché'); yield .7;
    yield S.until(() => S.idle, 3); yield* S.stand(300); S.cap('colpiscilo mentre affonda'); f.begin('stoccata'); yield S.until(() => f.mode === 'strike', 3); yield .12; yield* S.toss(8); yield .8; yield* S.hit(12); yield 1.3; yield* S.bye('le faremo sapere');
  },
  *sisyphus(S, f) {
    yield* S.move('spinta', 290, 'ti fa rotolare addosso i mesi'); yield .9; yield S.until(() => f.got && S.idle, 7); yield* S.move('solleva', 190, 'o la solleva, e la lascia andare'); yield .9; yield S.until(() => f.got && S.idle, 7); yield* S.stand(300);
    S.cap('rimandagliela'); S.safe(3); f.begin('spinta'); yield S.until(() => f.mode === 'strike', 3); const b = S.A.foes.find(o => o.prop); if (b) { yield S.until(() => Math.abs(b.x - S.me.x) < 150, 1.6); S.me.swing(); yield .05; S.A.hit(b, { dmg: 12, dir: -S.side, kind: 'punch' }); } yield 1.6; yield* S.hit(12); yield 1; yield* S.bye('…finito?');
  },
  *remote(S, f) {
    yield* S.move('condividi', 290, 'condivide lo schermo', { rest: false }); yield .45; S.cap('senza finestra è in pigiama'); yield* S.toss(12); yield 1.4;
    yield S.until(() => S.idle, 3); yield* S.center(-50); S.cap('cade la linea…'); f.begin('linea'); yield 1; S.cap('…ed è già alle tue spalle'); yield 1.5; yield* S.bye('esci dalla riunione');
  },
  *receipts(S, f) {
    yield* S.move('frusta', 260, 'ti tira a sé con uno scontrino'); yield .7; yield* S.move('trottola', 270, 'poi fa la trottola'); yield .2; S.cap('e le gira la testa'); yield* S.hit(12); yield 1.2;
    f.hp = f.max * .69; S.cap('un terzo alla volta si srotola'); yield* S.hit(10); yield 3; yield* S.bye('rimborso a novanta giorni');
  },
  *headless(S, f) {
    yield* S.move('lancio', 270, 'te la lancia, e morde'); yield S.until(() => S.idle && !f.head_, 5); yield* S.stand(270); S.cap('calciala lontano'); S.safe(3); f.begin('lancio'); yield S.until(() => f.mode === 'strike', 2);
    const h = S.A.foes.find(o => o.prop), s = S.side; if (h) { yield S.until(() => Math.abs(h.x - S.me.x) < 120, 1.2); S.me.swing(); yield .04; S.A.hit(h, { dmg: 16, dir: -s, kind: 'punch' }); yield .6; }
    S.cap('senza, va a tentoni'); yield .4; yield* S.hit(12); yield 1.7; yield S.until(() => S.idle && !f.head_, 7); yield* S.move('mazza', 130, 'o la usa come mazza'); yield .8; yield* S.bye('ritrovata sotto la scrivania');
  },
  *consultant(S, f) {
    const s = S.side; yield* S.stand(300); S.cap('se ti volti, si avvicina'); S.me.eyes = S.me.x + s * 90; yield 1.5; S.me.eyes = f.x; S.cap('se lo guardi, si ferma'); yield 1.1;
    f.seen = 0; yield* S.move('mano', 290, 'allunga la mano…'); yield 1.9; f.seen = 1.6; yield S.until(() => f.mode === 'idle', 3); S.cap('reggi il suo sguardo'); S.me.eyes = f.x; yield S.until(() => f.mode === 'scoperto', 4); yield .8; yield* S.hit(14); yield 1.4; yield* S.bye('segue fattura');
  },
  // ---------------------------------------------------------------- leggende
  *twins(S, f) {
    yield* S.center(-30); S.cap('salta con loro'); f.begin('corda'); yield S.until(() => f.mode === 'strike', 3); yield .3; S.me.jump(720); yield .99; S.me.jump(720); yield 1.1; yield S.until(() => S.idle, 3);
    yield* S.move('ascensore', 240, 'dall’ascensore viene giù il caffè'); yield 1.8; yield S.until(() => S.idle, 2); const m = f.mate; m.hp = 3; S.cap('se ne cade una, l’altra la rialza'); S.me.eyes = null; S.me.pace = 520; const d = Math.sign(S.me.x - m.x) || 1; S.me.goal = m.x + d * 100; yield S.until(() => S.me.idle, 1.4); S.me.facing = -d; S.me.swing(); yield .06; S.A.hit(m, { dmg: 9, kind: 'punch', dir: -d }); yield .4; S.me.pace = 300; S.me.goal = S.me.x + d * 60; yield 5.4;
    f.mate.hp = 3; S.A.hit(f.mate, { dmg: 9, kind: 'punch' }); yield* S.bye('insieme');
  },
  *vampire(S, f) {
    f.inviteT = 0; yield* S.stand(280); S.cap('se l’invito ti tocca, hai accettato'); f.begin('invito'); yield S.until(() => f.mode === 'morso', 6); yield 1.6;
    f.inviteT = 0; yield S.until(() => S.idle, 3); yield* S.stand(300); S.cap('rifiuta'); f.begin('invito'); yield S.until(() => !!f.card, 3); yield .12; if (f.card) yield* S.toss(9, f.card); yield .8; yield* S.hit(14); yield 1.4; yield S.until(() => S.idle, 3);
    yield* S.move('appuntamenti', 290, 'il mantello è pieno di appuntamenti'); yield .9; yield* S.move('mantello', 170, 'chiuso lì dentro, non sente niente'); yield .7; yield* S.bye('sposto l’invito');
  },
  *clip(S, f) {
    f.wish = 'colpirmi'; yield* S.move('molla', 190, 'indovina che cosa stai per fare'); yield .5; yield S.until(() => S.idle, 3); yield* S.stand(300); S.cap('fai altro'); f.begin('lancia'); S.safe(2); yield S.until(() => f.mode === 'strike', 3); S.me.jump(900); yield S.until(() => f.mode === 'storta', 2); S.cap('e si storce dal dispiacere'); yield .6; yield* S.hit(13); yield 1.4;
    yield* S.bye('non mostrare più questo consiglio');
  },
  *deadline(S, f) {
    S.cap('si vede solo la pinna'); yield* S.stand(270); yield .9; yield S.until(() => S.idle && Math.abs(f.x - S.me.x) > 250, 4); S.cap('taglia il pavimento: salta'); f.begin('pinna'); yield S.until(() => f.mode === 'strike' && Math.abs(f.x - S.me.x) < 190, 3); S.me.jump(960); yield 1.2; f.days = 1; f.show?.(); S.cap('un colpo forte, e si proroga'); yield* S.hit(44); yield 1.6;
    yield S.until(() => S.idle, 3); f.days = 0; f.show?.(); yield* S.stand(200); S.cap('oggi.'); f.begin('oggi'); yield S.until(() => f.mode === 'secca', 9); S.cap('all’ultimo salto si spiaggia'); yield .7; yield* S.hit(16); yield 1.2; yield* S.bye('ci rivediamo a fine mese');
  },
  *offline(S, f) {
    S.cap('corre, salta i cactus…'); S.safe(5); f.begin('corsa'); yield .5; S.cap('…se glieli sposti, inciampa'); yield .25; const c = S.A.foes.find(o => o.prop); if (c) yield* S.toss(10, c); yield S.until(() => f.mode === 'finita', 4); yield .8; yield* S.hit(14); yield 1.4; S.safe(0); yield S.until(() => S.idle, 3);
    yield* S.move('morso', 190, 'da vicino, morde'); yield .6; yield* S.bye('la connessione è tornata');
  },
  *assistant(S, f) {
    yield* S.move('nega', 290, 'ti chiude un’abilità'); yield 2; yield* S.move('timer', 280, 'il timer scoppia'); yield 2.6; const p = S.A.foes.find(o => o.prop); S.cap('staccale la spina'); if (p) { S.me.eyes = null; S.me.pace = 420; S.me.goal = p.x + S.side * 70; yield S.until(() => S.me.idle, 1.6); S.me.facing = -S.side; S.me.swing(); yield .06; S.A.hit(p, { dmg: 10, dir: -S.side, kind: 'punch' }); } yield 1; yield* S.hit(14); yield 1.8; yield* S.bye('mi dispiace');
  },
  *call(S, f) {
    f.back = 99; yield S.until(() => S.idle, 8); yield* S.move('striscia', 290, 'ti prende per una caviglia'); yield 1.6; yield S.until(() => S.idle, 3); yield* S.move('capelli', 260, 'o con i capelli'); yield .5;
    f.back = 0; yield S.until(() => S.idle, 3); f.from = f.x; f.to = 0; f.go('entra'); S.cap('quando squilla…'); S.me.eyes = null; const s = S.side; yield S.until(() => { S.me.goal = f.x + s * 150; return f.mode === 'dentro' && f.mt > f.T1 + .1; }, 8); S.cap('…rispondi tu, prima che esca'); yield* S.hit(9); yield 1.2; yield* S.hit(14); yield 1.4; yield* S.bye('ci risentiamo fra sette giorni');
  },
};
