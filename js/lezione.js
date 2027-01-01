// COME SI GIOCA: una lezione breve dentro il gioco. Una cosa per volta: la fai e si passa alla successiva. Una per telefono, una per PC, una per visore
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), giro = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const camminato = m => o => { const p = o.vr() ? o.testaW : o.atl.pos; if (!m) return 0; m.p = m.p || p.clone(); return dist(m.p, p); };
const guardato = (o, m) => { if (m.y !== undefined) m.g = (m.g || 0) + Math.min(.3, giro(o.mouse.y, m.y)); m.y = o.mouse.y; return m.g || 0; };
// prese afferrate dopo la partenza
const salite = (o, m) => { const A = o.atl; m.h = m.h || A.H.map(H => H.presa); A.H.forEach((H, i) => { if (H.presa && H.presa !== m.h[i] && A.via !== null && !H.presa.start) m.n = (m.n || 0) + 1; m.h[i] = H.presa; }); return m.n || 0; };
const inParete = o => o.atl.modo === 'parete', gessoPreso = (o, m) => { const g = o.atl.H[0].gesso + o.atl.H[1].gesso, r = !!o.atl.gessoT || m.q !== undefined && g > m.q + .12; m.q = g; return r; };
// due mani insieme su due prese: fatto quando è partito e arrivato. Se da qui non si può (in cima, o prese troppo lontane) dopo un po' si passa oltre
const dueMani = { prima: (o, m) => { m.l = o.due(); m.v = m.c = 0; m.si = true; }, fatto: (o, m, dt) => { if (o.due() > m.l) return !o.atl.mossa && o.atl.modo !== 'aria'; if ((m.c -= dt) < 0) { m.c = .4; m.si = !inParete(o) || !!o.atl.mossa || o.coppie(); } m.v = m.si ? 0 : m.v + dt; return m.v > 4; } };
const PASSI = {
  tel: [
    { luce: '.t-leva b', testo: 'Appoggia il pollice sulla leva e spingi in avanti: cammini', fatto: (o, m) => camminato(m)(o) > .9 },
    { testo: 'Trascina un dito sullo schermo per guardarti intorno', fatto: (o, m) => guardato(o, m) > .8 },
    { luce: '.t-carta .t-giallo', testo: o => o.tel.cq?.t === 'blocco' ? 'Hai scelto un blocco: premi «Arrampica»' : 'Guarda la parete e tocca una presa colorata', fatto: o => o.tel.modo === 'sala' },
    { luce: '[data-a=parti]', testo: o => `Premi «Parti»: ${o.nome} afferra le due prese di partenza`, fatto: o => inParete(o) && o.atl.via !== null },
    { luce: '[data-a=parti]', testo: (o, m) => !inParete(o) ? 'Caduta! Succede sempre. Premi «Parti» e riprova' : m.n ? 'Così! Tocca ancora la presa più in alto' : o.atl.soloOrdini && o.atl.piedi.every(P => P.tipo !== 'presa') ? 'Cerchi arancioni: i piedi. Toccane uno, poi tocca un cerchio azzurro per la mano' : 'Tocca una presa con il cerchio azzurro. La mano giusta si sceglie da sola', fatto: (o, m) => salite(o, m) >= 2 },
    { luce: '[data-a=parti]', testo: o => !inParete(o) ? 'Premi «Parti» e riprova il lancio' : 'Cerchio giallo a tratti: è lontana. Tieni il dito sulla presa e staccalo quando l’anello è nel verde', prima: (o, m) => { m.l = o.tel.nLanci; m.v = 0; }, fatto: (o, m, dt) => { if (o.tel.nLanci > m.l) return !o.atl.mossa && o.atl.modo !== 'aria'; m.v = inParete(o) && !o.atl.mossa && !o.tel.car && !o.tel.fatti.some(q => q[1] === 'lancio') ? m.v + dt : 0; return m.v > 4; } },
    { luce: '[data-a=parti]', testo: o => !inParete(o) ? 'Premi «Parti», poi prova con due mani insieme' : 'Due mani insieme: un dito su una presa, uno su un’altra. Tienili fermi e staccali nel verde', ...dueMani },
    { luce: '[data-a=gesso],[data-a=parti]', testo: o => !inParete(o) ? 'Premi «Parti» per tornare in parete' : 'Barra colorata: forza della mano. Barra bianca: magnesite. Quando cala premi «Magnesite»', fatto: gessoPreso },
    { avanti: 'Avanti', luce: '.t-modo', testo: o => o.atl.soloOrdini ? 'I piedi li decidi tu. Se li vuoi automatici, quando sei a terra scegli «Automatici»' : 'I piedi si sistemano da soli. Vuoi deciderli tu? Quando sei a terra scegli «Decide l’allenatore»', fatto: (o, m, dt) => (m.t = (m.t || 0) + dt) > 9 },
    { ultimo: 'Ho capito', testo: 'Adesso sali fino al TOP. Con «Palestra» torni a camminare, nel menu trovi gare, esercizi e biliardino', fatto: o => !!o.tel.finito || o.tel.modo !== 'sala' },
  ],
  pc: [
    { testo: o => o.S.senzaLucchetto ? 'Tieni premuto e trascina per guardarti intorno' : o.S.lucchetto ? 'Muovi il mouse per guardarti intorno' : 'Clicca sulla scena per cominciare', fatto: (o, m) => guardato(o, m) > .9 },
    { testo: 'Cammina con W A S D oppure con le frecce', fatto: (o, m) => camminato(m)(o) > 1.2 },
    { prima: o => o.davanti(), testo: (o, m) => o.atl.H.some(H => H.presa) ? 'Bene. Adesso l’altra presa PARTENZA con l’altra mano' : 'Punta la presa PARTENZA a sinistra e premi il tasto sinistro. Poi quella a destra con il tasto destro', fatto: o => inParete(o) && o.atl.via !== null },
    { testo: (o, m) => !inParete(o) ? 'Caduta! Succede sempre. Riparti dalle due prese PARTENZA' : 'Punta una presa bianca più in alto. Tasto sinistro: mano sinistra. Tasto destro: mano destra', fatto: (o, m) => salite(o, m) >= 2 },
    { testo: o => !inParete(o) ? 'Riparti dalle due prese PARTENZA, poi prova con due mani insieme' : 'Due mani insieme: tieni premuto il tasto sinistro su una presa, spostati su un’altra e premi il destro', ...dueMani },
    { testo: 'In alto vedi la forza delle mani e, in bianco, la magnesite. Premi X per prenderne altra', fatto: gessoPreso },
    { testo: 'Premi Spazio per lasciarti andare sul materasso', fatto: o => o.atl.modo === 'terra' },
    { avanti: 'Avanti', testo: o => o.atl.soloOrdini ? 'I piedi li decidi tu: Maiusc + clic sull’appoggio. Con P tornano automatici' : 'I piedi si sistemano da soli. Vuoi deciderli tu? Premi P, poi Maiusc + clic sull’appoggio', fatto: (o, m, dt) => (m.t = (m.t || 0) + dt) > 9 },
    { ultimo: 'Ho capito', testo: 'Esc libera il mouse. B apre il cruscotto: gare, altezza, biliardino, allenamento', fatto: o => o.finestra() },
  ],
  vr: [
    { testo: 'Levetta sinistra: cammina. Vai verso la parete', fatto: (o, m) => camminato(m)(o) > .8 },
    { prima: o => o.davanti(), testo: 'Avvicina la mano a una presa PARTENZA e tieni premuto il grilletto', fatto: o => o.atl.H.some(H => H.presa) },
    { testo: 'Tieni premuto. Adesso l’altra mano sull’altra presa PARTENZA', fatto: o => o.atl.via !== null },
    { testo: (o, m) => o.atl.via === null ? 'Riparti dalle due prese PARTENZA' : 'Lascia una mano e afferra una presa bianca più in alto', fatto: (o, m) => salite(o, m) >= 2 },
    { testo: 'Magnesite: porta una mano dietro la schiena e premi il grilletto', fatto: gessoPreso },
    { testo: 'Pulsante A: ti guardi da fuori. Pulsante B: cruscotto, con gare e opzioni', fatto: (o, m, dt) => (m.t = (m.t || 0) + dt) > 9 || o.S.menu || o.S.vista !== 'prima' },
  ],
};
export class Lezione {
  constructor(el, io) { this.el = el; this.io = io; this.on = false; this.t1 = el.querySelector('.lN'); this.t2 = el.querySelector('.lT'); this.b = el.querySelector('.lP i'); this.a = el.querySelector('.lA'); this.a.onclick = () => this.avanti(); el.querySelector('.lC').onclick = () => this.fine(); addEventListener('keydown', e => { if (this.on && this.tipo === 'pc' && e.key === 'Enter' && !e.repeat && !document.querySelector('dialog[open]')) { e.preventDefault(); this.avanti(); } }); }
  avvia(tipo, ritardo = 0) { this.tipo = tipo; this.L = PASSI[tipo]; this.on = true; this.n = -1; this.rit = ritardo; this.ok = 0; this.ult = null; this.el.hidden = true; document.body.classList.add('lezione'); if (!ritardo) this.avanti(); }
  avanti() {
    if (!this.on) return; if (++this.n >= this.L.length) return this.fine(); this.p = this.L[this.n]; this.m = {}; this.ok = 0; this.v = 0; this.ult = null; this.p.prima?.(this.io, this.m); this.t1.textContent = `Lezione · ${this.n + 1} di ${this.L.length}`; this.b.style.width = this.n / this.L.length * 100 + '%'; this.a.textContent = (this.p.ultimo || this.p.avanti || 'Salta') + (this.tipo === 'pc' ? ' (Invio)' : '');
  }
  fine() { if (!this.on) return; this.on = false; this.el.hidden = true; document.body.classList.remove('lezione'); this.luce(null); this.io.finita(); }
  luce(q) { const L = q ? [...document.querySelectorAll(q)].filter(e => !e.closest('[hidden]')) : []; for (const e of document.querySelectorAll('.lampo')) if (!L.includes(e)) e.classList.remove('lampo'); for (const e of L) e.classList.add('lampo'); }
  aggiorna(dt) {
    if (!this.on) return; const o = this.io, vr = this.tipo === 'vr'; if (this.rit > 0) { if ((this.rit -= dt) <= 0) this.avanti(); return; } if (vr !== o.vr() || this.tipo === 'pc' && !o.pc() || this.tipo === 'tel' && !o.S.tel) return this.fine();
    const giu = o.ferma(); this.el.hidden = vr || giu; if (giu) { if (this.n === this.L.length - 1 && this.tipo !== 'tel' && this.p.fatto(o, this.m, dt)) this.fine(); return; } o.atl.fatica = Math.min(o.atl.fatica, .25);          // mentre si impara le mani si stancano poco
    if (this.ok > 0) { if ((this.ok -= dt) <= 0) this.avanti(); return; } const p = this.p, t = typeof p.testo === 'function' ? p.testo(o, this.m) : p.testo; if (t !== this.ult) { this.ult = t; this.t2.textContent = t; this.v = 0; } if (vr && (this.v -= dt) <= 0) { this.v = 5; o.di(t, 5.3); } if ((this.k = (this.k || 0) - dt) < 0) { this.k = .25; this.luce(p.luce); }
    if (!o.S.dopo && p.fatto(o, this.m, dt)) { if (p.ultimo) return this.fine(); this.ok = 1; this.b.style.width = (this.n + 1) / this.L.length * 100 + '%'; this.t2.textContent = o.bravo(); this.luce(null); o.suona(); if (vr) o.di(o.bravo(), 1.2); }
  }
}
