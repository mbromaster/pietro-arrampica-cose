// ARRAMPICATORE: biomeccanica del movimento, fatica, magnesite, piedi, ordini dell'allenatore.
// Principi usati:
//  · a riposo le braccia sono quasi distese (il peso va su ossa e legamenti, non sui muscoli)
//  · prima i piedi, poi le mani: si carica l'appoggio, spingono le gambe, il braccio accompagna
//  · in strapiombo l'anca del lato che allunga ruota verso la parete e si carica la diagonale mano-piede opposti
//  · il baricentro resta vicino alla parete e sopra gli appoggi; senza piedi il corpo oscilla come un pendolo
//  · la mano segue un profilo di velocità a campana, la scapola si alza con il braccio, il tallone si alza se serve
//  · la forza sulle mani viene dall'equilibrio dei momenti tra mani, piedi e baricentro
//  · polso, gomito, spalla, anca, ginocchio e caviglia restano nei limiti del corpo umano (anatomia.js): se una posizione è scomoda si spostano petto, bacino e piedi
import * as T from '../lib/three.module.min.js?v=18';
import { distParete, sporgenza, puntoParete, tDaH, pavimentoY } from './mondo.js?v=18';
import { TG, KL, KT, KM, PIEDE, SCHIENA, BRACCIO, TESO, GAMBA, PUNTA, Braccio, Gamba, Impugna, amb, misuraColonna, eccessiColonna, proporzioni, usa } from './anatomia.js?v=18';
import { Posa, scapola, riferimento } from './posa.js?v=18';
import { SLANCI } from './slanci.js?v=18';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0);
const a = V(), b = V(), c = V(), d = V(), e = V(), m = new T.Matrix4();
const _A2 = V(), n_ = V(), s_ = V(), nn = V(), tp = V(), tb = V(), q1 = V(), q2 = V(), ind = V(), sx_ = V(), oP = V(), oB = V();
const cl = (x, l, h) => Math.max(l, Math.min(h, x)), liscio = t => t * t * (3 - 2 * t);
const campana = t => { t = cl(t, 0, 1); return t * t * t * (10 + t * (6 * t - 15)); };   // minimo strappo: velocità a campana
export { BRACCIO };

export function quatMano(F, P, out) { c.crossVectors(F, P).normalize(); d.crossVectors(P, c).normalize(); m.makeBasis(c, d, P); return out.setFromRotationMatrix(m); }
const _P0 = V(), _P = V(), _S = V(), _A = V(), _An = V(), _H = V(), qx = new T.Quaternion(), qy = new T.Quaternion(), _mc = {}, _ec = {};
// atterraggio: [tempo, altezza bacino, arretramento, inclinazione del busto (+ indietro)]
const ALTO = [[0, .80, .02, -.1], [.16, .46, .08, -.55], [.42, .26, .22, -.35], [.75, .125, .40, .42], [1.35, .125, .42, .30], [1.75, .26, .26, -.55], [2.15, .52, .10, -.62], [2.75, .945, 0, 0]];
const BASSO = [[0, .88, 0, 0], [.18, .66, .09, -.38], [.65, .945, 0, 0]];

const _lA = V(), _lO = V(), _lK = V(), _lR = V(), _lH = V(), ANG = [.12, .25, .4, .55, .75, .95, 1.2, 1.5, 1.9], TESTA = .135;          // TESTA: distanza minima tra il centro della testa e pareti o volumi
export class Arrampicatore {
  constructor(mondo, eventi) {
    this.mondo = mondo; this.ev = eventi; this.modo = 'terra'; this.pos = V(-3, .32, .3); this.dir = V(1, 0, 0); this.fatica = 1; this.att = null; this.vel = V(); this.passo = 0; this.and = 0; this.meta = null; this.coda = null; this.mossa = null; this.gessoT = null; this.D = proporzioni(1.8); this.largo = .19; this.sp = .19; this.an = .09;
    this.H = [0, 1].map(() => ({ presa: null, blocco: false, off: V(), forza: 1, gesso: .6, polso: V(), quat: new T.Quaternion(), gomito: V(), dita: null, pieg: .25, forma: null, t: 0 }));
    this.piedi = [0, 1].map(() => ({ pos: V(), punta: V(), daP: V(), aP: V(), t: 1, dur: .35, tipo: 'terra', presa: null, w: null, eta: 0, fi: .4 }));
    this.petto = V(0, 1.3, 0); this.bacino = V(0, .95, 0); this.vP = V(); this.vB = V(); this.su = V(0, 1, 0); this.dx = V(1, 0, 0); this.suB = V(0, 1, 0); this.dxB = V(1, 0, 0); this.tors = 0; this.incl = 0; this.carico = .2; this.spalle = [V(), V()]; this.nS = V(0, 0, 1); this.suS = V(0, 1, 0);
    this.B = [new Braccio(0), new Braccio(1)]; this.R = [new Impugna(), new Impugna()]; this.Gb = [new Gamba(0), new Gamba(1)]; this.gp = [new Gamba(0), new Gamba(1)]; this.gs = [new Gamba(0), new Gamba(1)]; this.posa = null; this.qC = new T.Quaternion(); this.qB = new T.Quaternion();
    this.Tp = { X: this.dx, Y: this.su, Z: V(0, 0, 1) }; this.Tb = { X: this.dxB, Y: this.suB, Z: V(0, 0, 1) }; this.dista = p => { let m = 9; if (this.w) m = distParete(this.w, p); return m; };
    this.sguardo = V(); this.via = null; this.valida = true; this.fatto = false; this.tTop = 0; this.tempo = 0; this.tPiano = 0;
  }
  // altezza del corpo in metri: cambiano ossa, portata e passo
  statura(H, largo = this.largo) { this.D = proporzioni(H); this.largo = largo; usa(this.D); this.sp = largo * TG; this.an = .09 * TG; this.posa = null; for (const x of [...this.B, ...this.Gb]) x.nuovo = true; }
  get attaccato() { return !!(this.H[0].presa || this.H[1].presa); }
  // spalla con movimento della scapola: braccio in alto = spalla più alta e più interna
  spalla(i, out = this.spalle[i]) {
    usa(this.D);
    sx_.crossVectors(this.dx, this.su); return scapola(out, this.petto, this.dx, this.su, sx_, i ? 1 : -1, this.sp, this.H[i].polso);
  }
  assi() { this.Tp.Z.crossVectors(this.dx, this.su).normalize(); this.Tb.Z.crossVectors(this.dxB, this.suB).normalize(); const pa = (this.modo === 'parete' || this.volo) && this.w; amb.dist = pa ? this.dista : null; amb.prese = pa ? this.vicine : null; amb.u = pa ? this.w.u : null; amb.ku = cl(1.05 - 1.35 * Math.max(0, -this.nS.y), .15, 1); }
  guardaVicino() { const w = this.w, B = this.bacino; this.vicine = this.mondo.prese.filter(h => h.w === w && h.d > .05 && !h.muro && !h.campus && h.pos.distanceToSquared(B) < 2.2); this.tVic = .3; }
  daiBraccio(i) { const H = this.H[i], B = this.B[i]; H.polso.copy(B.W); H.quat.copy(B.Q); H.gomito.copy(B.E); }
  anca(i, out) { return out.copy(this.bacino).addScaledVector(this.dxB, (i ? 1 : -1) * this.an); }

  // ---------------------------------------------------------- PRESE E REGOLE DEL BLOCCO
  neutra(h) { return h.tipo === 'volume' || !!h.zoccolo; }                         // i volumi grigi valgono per tutti
  afferra(i, h) {
    const H = this.H[i], M = this.mossa; H.presa = h; H.t = 0; if (h.beta) this.ultB = h; for (const p of this.piedi) p.nT = 0; if (M && M.i === i && M.posa) { const a = this.B[i], b = M.posa.br[i]; a.copia(b); a.g.copy(b.g); a.psi = b.psi; a.tilt = b.tilt; a.co = b.co; a.nuovo = false; } else this.B[i].nuovo = true; H.gesso = Math.max(0, H.gesso - .04); this.modo = 'parete'; this.vel.set(0, 0, 0); this.ev.presa(i, h);
    const O = this.H[1 - i].presa;
    if (this.via === null) { if (h.start && O && O.start && O.blocco === h.blocco) { this.via = h.blocco; this.valida = true; this.fatto = false; this.tPiano = 0; if (!this.soloTerra && !this.soloOrdini) this.soloParete = true; this.ev.via(h.blocco); } }          // partenza valida: da qui i piedi lavorano in parete, non tornano a terra. Se li decide l'allenatore restano a terra finché non li ordina o finché una mano non va oltre la partenza
    else if (h.blocco !== this.via && !this.neutra(h) && this.valida && !this.fatto) { this.valida = false; this.ev.altroColore(); }
  }
  lascia(i) { const H = this.H[i]; if (!H.presa) return; H.presa = null; H.blocco = false; H.forma = null; this.ev.lascia(i); }
  // solo per il disegno: gomiti e ginocchia che finirebbero dentro un volume girano attorno al loro arto, la testa si scosta. Non tocca la fisica
  libera(p, dt) {
    const w = this.w, L = this.lib ||= { a: [0, 0, 0, 0], P: [V(), V(), V(), V()], h: [V(), V(), V(), V()], t: V() }; if (!w || this.modo === 'terra') { L.a.fill(0); L.t.set(0, 0, 0); p.scosta = this.tC = null; return; }
    const giro = (n, A, C, K, h, r) => {
      _lA.subVectors(C, A).normalize(); const O = _lO.copy(A).addScaledVector(_lA, _lK.subVectors(K, A).dot(_lA)), R = _lR.subVectors(K, O), prova = x => distParete(w, _lK.copy(R).applyAxisAngle(_lA, x).add(O)) - r; const D0 = prova(0); let m = 0;
      if (D0 < 0 && R.length() > .02) { let md = D0; const s = L.a[n] < 0 ? -1 : 1; for (const x of ANG) { let ok = false; for (const z of [s, -s]) { const D = prova(x * z); if (D > md + .002) { md = D; m = x * z; } if (D >= 0) { ok = true; break; } } if (ok) break; } }
      L.a[n] += (m - L.a[n]) * (1 - Math.exp(-dt * (Math.abs(m) > Math.abs(L.a[n]) ? 34 : 9))); if (Math.abs(L.a[n]) < .004) return null; L.P[n].copy(R).applyAxisAngle(_lA, L.a[n]).add(O); L.h[n].copy(h).applyAxisAngle(_lA, L.a[n]); return n;
    };
    for (let i = 0; i < 2; i++) { let n = giro(i, p.spalle[i], p.polsi[i], p.gomiti[i], p.cer[i], .040 * TG); if (n !== null) { p.gomiti[i] = L.P[n]; p.cer[i] = L.h[n]; } this.anca(i, _lH); n = giro(2 + i, _lH, p.caviglie[i], p.ginocchia[i], p.gin[i], .062 * TG); if (n !== null) { p.ginocchia[i] = L.P[n]; p.gin[i] = L.h[n]; } }
    // centro vero della testa, che si gira e si alza per guardare: il corpo se ne ricorda per il fotogramma dopo
    p.scosta = L.fn ||= c => { this.tC = (this.tC || V()).subVectors(c, this.petto); const D = distParete(this.w, c, _lO), q = TESTA * this.D.s, m = D < q - .02 ? Math.min(.10, q - .02 - D) : 0; return L.t.lerp(_lO.multiplyScalar(m), 1 - Math.exp(-(p.dtL || dt) * 24)); };
  }
  // chi sta in piedi davanti a un volume si tiene abbastanza in fuori da non averlo addosso: p si sposta in fuori finché corpo e testa sono liberi
  spazio(p, w) { if (!w?.bozzi) return p; for (let k = 0; k < 24; k++) { let D = 9; for (const y of [.35, .75, 1.05, 1.30, 1.50, 1.66]) D = Math.min(D, distParete(w, _lK.copy(p).setY(p.y + y * TG)) - (y > 1.4 ? .15 : .19) * TG); if (D >= 0) break; p.addScaledVector(w.n, .04); } return p; }
  aTerra() { this.volo = this.corsa = this.dond = null; this.liberaPiedi(); this.soloParete = false; this.via = null; this.valida = true; this.fatto = false; this.tTop = 0; }
  regole(dt) {
    const [A, B] = this.H; if (this.via !== null && this.valida && !this.fatto && A.presa?.top && B.presa?.top && !this.mossa) { this.tTop += dt; if (this.tTop > .8) { this.fatto = true; this.ev.top(this.via); } } else this.tTop = 0;
  }
  // ---------------------------------------------------------- FATICA: forza minima sulle mani = momento del peso / distanza mani-piedi
  calcolaCarico() {
    const w = this.w; let np = 0, qa = 0, nh = 0; a.set(0, 0, 0); b.set(0, 0, 0);
    let gan = 1; for (const P of this.piedi) if (P.t >= 1 && P.tipo === 'presa' && P.presa.gancio) gan *= .68; else if (P.t >= 1 && (P.tipo === 'presa' || P.tipo === 'terra' || P.tipo === 'muro')) { a.add(P.punta); np++; qa += P.tipo === 'terra' ? 1 : P.tipo === 'muro' ? .55 : P.presa.tipo === 'piede' || P.presa.tipo === 'svaso' ? .85 : 1; }
    for (const H of this.H) if (H.presa) { b.add(H.presa.pos); nh++; }
    if (!nh) return this.carico = 0; if (!np || !w) return this.carico = gan;
    a.multiplyScalar(1 / np); b.multiplyScalar(1 / nh); c.copy(this.bacino).multiplyScalar(.55).addScaledVector(this.petto, .45);
    const xf = a.dot(w.n), xh = b.dot(w.n), xc = c.dot(w.n), h = Math.max(.3 * TG, b.y - a.y), mom = Math.max(0, xc - xf - .055 * TG * Math.max(0, 1 - 1.5 * Math.max(0, -this.nS.y))) / Math.hypot(xh - xf, h), lat = Math.abs(c.sub(a).dot(w.u)) / h * .5;
    const app = qa / 2; return this.carico = cl(.09 + mom + lat + (1 - app) * .30, .1, 1) * gan;
  }
  stanca(dt, k = 1) {
    const F = this.calcolaCarico(), nh = (this.H[0].presa ? 1 : 0) + (this.H[1].presa ? 1 : 0);
    for (let i = 0; i < 2; i++) {
      const H = this.H[i], h = H.presa; if (!h) { H.forza = Math.min(1, H.forza + dt * (this.modo === 'terra' ? this.recTerra ?? .4 : .06)); continue; }
      if (H.blocco && k === 0) continue;
      const g = 1.45 - .75 * Math.min(1, H.gesso * 1.6), ny = (h.rn || h.n).y, app = this.piedi.some(P => P.t >= 1 && (P.tipo === 'presa' || P.tipo === 'muro' || P.tipo === 'terra')), incl = (h.tipo === 'svaso' ? 1 + Math.max(0, -h.n.y) : 1) * (1 - (app ? .84 : .35) * cl(ny / .13, 0, 1)),          /* in placca il peso sta sui piedi: le mani servono solo per l'equilibrio */ cx = F / nh, calo = .138 * h.q * incl * Math.pow(cx, 1.25) * g * this.fatica * (this.preparazione ? this.preparazione(h) : 1);
      H.gesso = Math.max(0, H.gesso - dt * .009 * k); H.t += dt;
      H.forza = calo < .0065 && this.fatica <= 1 ? Math.min(1, H.forza + dt * .012) : H.forza - dt * calo * k;      // su una presa comoda e ben in piedi si recupera
      if (H.forza <= 0) { H.forza = 0; this.ev.scivola(i, h); this.lascia(i); if (this.mossa?.i === i) this.mossa = null; }
    }
  }
  // ---------------------------------------------------------- PIEDI
  muoviPiede(i, tipo, presa, punta) {
    const P = this.piedi[i]; if (tipo === 'terra' && this.soloOrdini && this.via !== null) P.nT = (P.nT || 0) + 1; P.daP.copy(P.punta); P.aP.copy(punta); P.tipo = tipo; P.presa = presa; P.t = 0; P.eta = 0; P.sc = 0; P.male = 0; P.dur = .26 + .32 * Math.min(1, P.daP.distanceTo(punta));
  }
  staccaPiede(i, eta = 0) { const P = this.piedi[i]; P.tipo = 'vuoto'; P.presa = null; P.t = 1; P.eta = eta; P.eta0 = true; P.male = P.sc = 0; P.volo = false; }
  // gancio: tallone che tira da sopra oppure punta infilata dietro. Le due posizioni dipendono da quanto è lungo il piede
  gancio(h) { if (h.gk === PIEDE) return h; h.gk = PIEDE; h.gC = h.gC || V(); h.gT = h.gT || V(); if (h.gancio === 'tallone') { h.gC.copy(h.pos).addScaledVector(h.n, .064 * KL); h.gT.copy(h.gC).addScaledVector(h.gD, PIEDE); } else { h.gT.copy(h.pos).addScaledVector(h.n, .030 * KL); h.gC.copy(h.gT).addScaledVector(h.gD, -PIEDE); } return h; }
  puntaSu(h, out) { if (h.gancio) return out.copy(this.gancio(h).gT); if (h.liscia) return out.copy(h.pos).addScaledVector(h.n, .021); return out.copy(h.pos).addScaledVector(h.n, h.tipo === 'piede' ? .02 : Math.min(.035, h.d * .6)).addScaledVector(UP, h.r * (h.tipo === 'svaso' || h.tipo === 'volume' ? .5 : .55) + .018); }
  // sceglie gli appoggi per un bacino in B con assi F. mano = mano che sta per muoversi (-1 nessuna).
  // Torna per ogni piede null (resta dov'è) oppure { tipo, h, punta }
  scegliPiedi(B, F, su, mano, w, tutti, vieta) {
    const out = [null, null]; _H.copy(w.n).negate(); const pav = pavimentoY(B.x, B.z), C = [[], []], prese = this.mondo.prese, M = this.mossa;
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1, P = this.piedi[i]; _A.copy(B).addScaledVector(F.X, s * this.an); if (P.fisso) { C[i].push({ h: P.presa, v: -1, x: q1.subVectors(P.punta, B).dot(w.u) }); continue; }
      const idl = s * (mano < 0 ? .17 : mano === i ? .10 : .23) * TG;
      if (!this.soloOrdini) for (const h of prese) {
        if (h.w !== w || h.gancio || h.tipo === 'palmo' || h === this.H[0].presa || h === this.H[1].presa || (M && h === M.h) || (vieta && vieta.has(h)) || (this.via !== null ? h.blocco !== this.via && !this.neutra(h) : h.blocco === null && h.tipo !== 'volume')) continue;
        this.puntaSu(h, q1); b.subVectors(q1, _A); const L = b.length(); if (L > GAMBA + .10 * KL || -b.y < .13 * KL) continue;
        q2.subVectors(q1, B); const x = q2.dot(w.u), y = -q2.dot(su); if (y < .30 * KL || q2.length() > GAMBA + .12 * KL || h.n.y < -.92) continue;
        let v = Math.abs(x - idl) / TG * 1.15 + Math.abs(y / KL - .66) * .85 + (x * s < -.06 * TG ? .4 : 0) + ({ piede: .03, svaso: .09, volume: .10 }[h.tipo] || 0) - (P.presa === h ? .13 : 0); if (v > .95) continue;
        const al = cl(1.1 - (B.y - q1.y - .16 * KL) / (.34 * KL), 0, 1), D = al > 0 ? distParete(w, B) / TG : 0;          // appoggio alto: il bacino si siederà in fuori, la gamba si giudica da lì
        const co = this.gs[i].rapido(F, al > 0 ? _A2.copy(_A).addScaledVector(w.n, Math.max(0, .175 + .20 * al - D) * TG) : _A, q1, _H, 20); if (co > 5) continue; v += Math.min(.5, .12 * Math.max(0, co - .5)); if (v < .80) C[i].push({ h, v, x });
      }
      C[i].sort((p, r) => p.v - r.v); C[i].length = Math.min(C[i].length, 6); C[i].push({ h: null, v: .8, x: idl });
    }
    let mg = null, mv = 9; for (const l of C[0]) for (const r of C[1]) { if (l.h && l.h === r.h) continue; let v = l.v + r.v + (l.x > r.x - .05 * TG ? .45 : 0) + (r.x - l.x > .95 * TG ? .4 : 0); if (v < mv) { mv = v; mg = [l, r]; } }
    if (!mg) return out;
    for (let i = 0; i < 2; i++) {
      const P = this.piedi[i], o = mg[i], s = i ? 1 : -1; if (P.fisso) continue; _A.copy(B).addScaledVector(F.X, s * this.an);
      if (o.h) { if (P.presa !== o.h || P.tipo !== 'presa') out[i] = { tipo: 'presa', h: o.h, punta: this.puntaSu(o.h, V()) }; continue; }
      if (!this.soloParete && P.tipo === 'terra' && _A.y - pav < .97 * KL) { const g = this.gs[i]; g.flo = 21; if (g.rapido(F, _A, P.t < 1 ? P.aP : P.punta, _H, 27) < 2) continue; }
      if (P.tipo === 'presa' && !tutti && P.punta.distanceTo(_A) < GAMBA) { const g = this.gs[i]; g.flo = -6; if (g.rapido(F, _A, P.punta, _H, 20) < 4) continue; }
      out[i] = this.trovaLibero(i, w, B, F, su, !!mg[1 - i].h); if (out[i].tipo === 'vuoto' && P.tipo === 'vuoto') out[i] = null;
    } return out;
  }
  // blocchi da Coppa del Mondo: chi ha tracciato ha già pensato dove vanno i piedi quando si arriva su questa presa. null = si sceglie come sempre
  piediScelti(h) {
    if (!h.beta || this.soloOrdini) return null; const out = [null, null]; for (let i = 0; i < 2; i++) { const P = this.piedi[i], b = h.beta[i]; if (b === undefined || P.fisso) continue; if (b === null) { if (P.tipo !== 'vuoto') out[i] = { tipo: 'vuoto', h: null, punta: V() }; continue; } if (P.presa === b && P.tipo === 'presa') continue; out[i] = { tipo: 'presa', h: b, punta: this.puntaSu(b, V()) }; } return out;
  }
  pianificaPiedi(B, mano, w, tutti) {
    this.fila = []; if (this.soloTerra && this.piedi.every(p => p.tipo === 'terra')) return;          // osservazione in gara: si toccano le START restando in piedi
    if (w.campus) { for (let i = 0; i < 2; i++) if (this.piedi[i].tipo !== 'terra' || (this.H[0].presa && this.H[1].presa)) { this.piedi[i].fisso = false; this.staccaPiede(i); } return; }   // campus: solo mani
    this.assi(); const O = this.H, u = this.ultB && (O[0].presa === this.ultB || O[1].presa === this.ultB) ? this.piediScelti(this.ultB) : null; if (u && !this.scomodi?.has(this.ultB)) return this.inFila(u); const o = this.scegliPiedi(B, this.Tb, this.suS, mano, w, tutti); this.inFila(o);
  }
  inFila(o) { this.fila = []; const ord = this.piedi[0].punta.y <= this.piedi[1].punta.y ? [0, 1] : [1, 0]; for (const i of ord) if (o[i] && !this.piedi[i].fisso) this.fila.push({ i, ...o[i] }); }
  trovaLibero(i, w, B, F, su, altro) {     // nessuna presa: aderenza, bandiera (gamba tesa per l'equilibrio) o gamba nel vuoto
    const s = i ? 1 : -1, an = _An.copy(B).addScaledVector(F.X, s * this.an), pav = pavimentoY(an.x, an.z); _H.copy(w.n).negate(); const g = this.gs[i], prova = (tipo, f0) => { g.flo = tipo === 'terra' ? 21 : -6; return g.rapido(F, an, q1, _H, f0); }; let mc = 6, mt = null; const mP = V();
    if (!this.soloParete && an.y - pav < .97 * KL) { // a terra: sotto l'anca, oppure più avanti se il bacino è basso
      const bas = cl((.78 - (an.y - pav) / KL) / .5, 0, 1); for (const av of [-.04, -.04 - .22 * bas, .10 * bas - .04, -.38 * bas - .04]) for (const la of [.05, .14]) { q1.copy(an).addScaledVector(F.X, s * la * KL).addScaledVector(w.n, av * KL); q1.y = pav + PUNTA; const o = q2.subVectors(q1, w.o).dot(w.u), D = q2.dot(w.n) - sporgenza(w, o, pav + .1); if (D < .1 * KL) q1.addScaledVector(w.n, .1 * KL - D); const c = prova('terra', 27) + .2 * Math.abs(av + .04); if (c < mc) { mc = c; mt = 'terra'; mP.copy(q1); } } if (mt) return { tipo: mt, h: null, punta: mP }; if (this.soloTerra) return { tipo: 'terra', h: null, punta: V().copy(this.piedi[i].punta) }; }
    if (!this.soloOrdini) for (const [lat, giu, tipo] of altro ? [[.36, .66, 'bandiera'], [.30, .74, 'bandiera'], [.2, .60, 'muro'], [.12, .70, 'muro']] : [[.17, .64, 'muro'], [.17, .52, 'muro'], [.26, .60, 'muro']]) {
      const l = q1.copy(B).addScaledVector(w.u, s * lat * KL).addScaledVector(su, -giu * KL).sub(w.o).dot(w.u); if (l < .1 || l > w.L - .1) continue;
      const Q = puntoParete(w, l, tDaH(w, l, Math.max(pav + .12, q1.y + w.o.y))); if (Q.n.y < (tipo === 'muro' ? -.42 : -.55)) continue; q1.copy(Q.pos).addScaledVector(Q.n, .022); if (q1.distanceTo(an) > GAMBA + .06 * KL || q1.distanceTo(an) < .40 * KL) continue; const c = prova(tipo, 8); if (c < mc) { mc = c; mt = tipo; mP.copy(q1); }
    } return mt ? { tipo: mt, h: null, punta: mP } : { tipo: 'vuoto', h: null, punta: mP };
  }
  // prima persona, prima di staccarsi da terra: piedi sul pavimento, sotto le anche
  piediSotto(w) {
    usa(this.D); this.fila = []; for (let i = 0; i < 2; i++) { const P = this.piedi[i]; this.anca(i, a); const y = pavimentoY(a.x, a.z); P.tipo = 'terra'; P.presa = null; P.t = 1; P.eta = P.sc = P.male = 0; P.volo = P.fisso = false; this.Gb[i].fissa = null; P.punta.copy(a).addScaledVector(this.dxB, (i ? 1 : -1) * .05 * KL); P.punta.y = y + PUNTA; P.pos.copy(P.punta).addScaledVector(w.n, .12 * KL); P.pos.y = y + .09 * KL; }
  }
  piediInParete(dt, w, subito, auto = true) {
    usa(this.D); if (this.soloOrdini && this.via !== null && !this.soloParete && !this.soloTerra && this.piedi.every(p => p.tipo !== 'terra')) this.soloParete = true;
    this.assi(); this.tPiano -= dt; const F = this.fila || (this.fila = []), fermo = this.piedi.every(p => p.t >= 1), M = this.mossa, S = M && M.fase === 3 && M.posa ? M.posa : this.posa;
    // avvia il prossimo passo: un piede alla volta, l'altro sostiene
    if (F.length && (fermo || subito)) for (let g = subito ? 2 : 1; g-- && F.length;) { const f = F.shift(); if (this.piedi[f.i].fisso || (f.tipo === 'terra' && this.piedi[f.i].nT > 1)) continue; if (f.tipo === 'vuoto') this.staccaPiede(f.i); else { this.muoviPiede(f.i, f.tipo, f.h, f.punta); if (f.tipo === 'presa') this.piedi[f.i].dur = Math.max(.38, this.piedi[f.i].dur); } if (subito) { const P = this.piedi[f.i]; P.t = 1; P.punta.copy(P.aP); } }
    for (let i = 0; i < 2; i++) {
      const P = this.piedi[i], s = i ? 1 : -1; P.eta += dt; this.anca(i, a);
      if (P.tipo === 'vuoto') {                            // la gamba pende dal bacino con inerzia propria
        const pv0 = _P0.copy(P.pos); P.vel = P.vel || V(); if (P.eta0) { P.eta0 = false; P.vel.set(0, 0, 0); } const pvG = pavimentoY(a.x, a.z), giuG = Math.max(.34 * KL, Math.min(.80 * KL, a.y - pvG - .13 * KL)), cf = cl((giuG - .45 * KL) / (.41 * KL), -.25, 1), die = .41 * KL * Math.sqrt(Math.max(0, 1 - cf * cf)); q2.copy(this.Tb.Z).setY(0); if (q2.lengthSq() < .09) q2.copy(w.n); q2.normalize(); c.copy(a).addScaledVector(this.dxB, s * (.05 + .10 * Math.max(0, die / KL - .2)) * TG).addScaledVector(UP, -giuG).addScaledVector(this.vB, -.10).addScaledVector(q2, die * .92).addScaledVector(w.n, .02 * Math.sin(this.tempo * 1.7 + i * 2)); if (subito) P.pos.copy(c); else { const D1 = Math.min(dt, .03); P.vel.addScaledVector(q1.subVectors(c, P.pos), 56 * D1).multiplyScalar(Math.max(0, 1 - 11 * D1)).clampLength(0, 3.5); P.pos.addScaledVector(P.vel, dt); }
        for (const v of this.mondo.pareti) { const D = distParete(v, P.pos, b); if (D < .10 * TG) P.pos.addScaledVector(b, .10 * TG - D); } const pv = pavimentoY(P.pos.x, P.pos.z); const mo = subito ? 1 : 1 - Math.exp(-dt * 11); if (P.pos.y < pv + .17 * KL) P.pos.y += (pv + .17 * KL - P.pos.y) * mo;
        b.subVectors(P.pos, a); { const L = b.length(), z = b.dot(this.Tb.Z) - .10 * KL - die, x = -s * b.dot(this.dxB) - .22 * L; if (z > 0) P.pos.addScaledVector(this.Tb.Z, -z * mo); if (x > 0) P.pos.addScaledVector(this.dxB, s * x * mo); }   // l'anca non va indietro oltre 15 gradi
        this.Gb[i].ginocchio(this.Tb, a, P.pos, P.punta, dt, subito, true); P.pos.copy(this.Gb[i].C); if (!subito && dt > 0) P.vel.lerp(q1.subVectors(P.pos, pv0).multiplyScalar(1 / dt).clampLength(0, 3.5), .5);
        if (auto && P.eta > .5 && !this.mossa && this.tPiano < 0) { this.pianificaPiedi(this.bacino, -1, w, true); this.tPiano = .6; } continue;
      }
      // il piede poggia di punta: rotazione, altezza del tallone e ginocchio vengono dalla posizione più comoda per la gamba
      const terra = P.tipo === 'terra', G = this.Gb[i], uncino = P.tipo === 'presa' && !!P.presa.gancio; G.fissa = uncino ? this.gancio(P.presa).gC : null; const f0 = terra ? 27 : P.tipo === 'muro' || P.tipo === 'bandiera' ? 8 : 20; _H.copy(w.n).negate(); G.flo = terra ? 21 : -6; const gu = S && S.app[i].tipo === P.tipo && S.app[i].punta.distanceTo(P.t < 1 ? P.aP : P.punta) < .01 && !S.ga[i].nuovo ? S.ga[i] : null;
      if (P.t < 1) {
        const g = this.gp[i]; g.flo = G.flo; g.fissa = G.fissa; if (!P.volo) { P.volo = true; P.c0 = G.leggi(this.Tb, a, G.K, G.C, P.punta, P.c0 || {}); P.c1 = P.c1 || {}; P.daD = (P.daD || V()).subVectors(P.punta, P.pos).normalize(); P.dV = P.dV || V(); g.nuovo = true; }
        // arrivo: come starà la gamba nella posizione già decisa per tutto il corpo, altrimenti con il bacino dov'è adesso
        P.t = Math.min(1, P.t + dt / P.dur); let Fb = this.Tb, Fa = a; if (gu) { g.copia(gu); g.g.copy(gu.go); g.yaw = gu.yawo; g.fi = gu.fio; g.nuovo = false; Fb = S.Tb; Fa = S.A[i]; g.caviglia(P.aP, _H, g.yaw, g.fi, g.C); g.piega(Fb, Fa, g.C, g.g); g.K.copy(g.ultimoK()); } else g.appoggio(this.Tb, a, P.aP, _H, f0, dt, false, null);
        g.leggi(Fb, Fa, g.K, g.C, P.aP, P.c1); const k = campana(P.t), su_ = Math.sin(Math.PI * k); G.tra(this.Tb, a, P.c1, P.c1, 1, 0, q2, q1); q2.subVectors(g.C, q2); G.tra(this.Tb, a, P.c0, P.c1, k, 14 * su_, P.pos, q1); P.pos.addScaledVector(q2, k * k).addScaledVector(w.n, .03 * su_);
        { const D = distParete(w, P.pos, b), mn = Math.min(.13 * TG, Math.max(.06, distParete(w, g.C))); if (Math.abs(D) < 1.2 && D < mn) P.pos.addScaledVector(b, mn - D); } _P0.copy(q1);
        q1.subVectors(P.aP, g.C).normalize(); P.dV.copy(P.daD).lerp(q1, liscio(cl(k * 1.15, 0, 1))).normalize(); G.vola(this.Tb, a, P.pos, P.punta, P.dV, _P0, k * k, dt); P.pos.copy(G.C); P.fi = .35;
        if (P.t >= 1) { P.volo = false; P.punta.copy(P.aP); G.copia(g); G.yaw = g.yaw; G.fi = g.fi; G.co = g.co; this.ev.piede(P.tipo); }
      } else { P.volo = false; if (uncino) P.punta.copy(P.presa.gT); G.appoggio(this.Tb, a, P.punta, _H, f0, dt, subito, gu); if (uncino) { G.limita(a, P.punta, P.presa.gD); G.chiudi(this.Tb, a, P.punta); } P.pos.copy(G.C); P.fi = G.fi * Math.PI / 180; if (!P.presa && !P.fisso && G.err > .006) { q1.subVectors(P.punta, G.C).setLength(PIEDE).add(G.C); P.punta.lerp(q1, Math.min(1, dt * 14)); if (!terra && distParete(w, P.punta) > .07) P.male = 9; } }
      // il ginocchio è dalla parte sbagliata e con il piede fermo non può girare: si rifà il passo sulla stessa presa
      if (gu && P.t >= 1 && !this.mossa && P.tipo !== 'terra' && G.costo > 3 && gu.co < G.costo * .45 && G.g.dot(gu.go) < .5) { if ((P.gx = (P.gx || 0) + dt) > .25) { const f = P.fisso; P.gx = 0; this.muoviPiede(i, P.tipo, P.presa, V().copy(P.punta)); P.dur = .44; P.fisso = f; if (f) P.saldo = 1.4; } } else P.gx = 0;
      const L = P.pos.distanceTo(a), male = P.t >= 1 && (G.ecc > 9 || G.err > .03); P.male = male ? (P.male || 0) + dt : 0; P.saldo = P.fisso ? Math.max(0, (P.saldo || 0) - dt) : 0; const stacca = P.saldo > 0 && !this.mossa ? L > GAMBA + .16 * KL : L > GAMBA + .03 * KL || (P.t >= 1 && L < .22 * KL) || P.male > .45 || (P.t >= 1 && G.ecc > 50) || G.err > .10 || (P.male > .12 && ((!uncino && P.punta.y > a.y - .12 * KL) || G.err > .08));
      if (P.t >= 1 && stacca) { if (P.fisso) { P.fisso = false; this.ev.piedeStaccato(i); } this.staccaPiede(i, .2); this.tPiano = Math.min(this.tPiano, .05); }
    }
    // un appoggio diventato scomodo non si subisce: si rifà il passo
    if (auto && !F.length && this.piedi.every(p => p.t >= 1)) for (let i = 0; i < 2; i++) { const P = this.piedi[i], G = this.Gb[i]; if (P.fisso || P.tipo === 'vuoto') continue; P.sc = G.costo > (P.tipo === 'presa' ? 8 : 4) && !(M && M.fase === 3 && P.tipo !== 'terra') ? (P.sc || 0) + dt : 0; if (P.sc < (P.tipo === 'terra' ? .12 : .25)) continue; P.sc = 0; if (P.tipo === 'presa') { const v = new Set([P.presa]); this.assi(); const o = this.scegliPiedi(this.bacino, this.Tb, this.suS, M ? M.i : -1, w, true, v); if (!o[i]) o[i] = this.trovaLibero(i, w, this.bacino, this.Tb, this.suS, this.piedi[1 - i].tipo === 'presa'); o[1 - i] = null; this.inFila(o); } else { const o = [null, null]; o[i] = this.trovaLibero(i, w, this.bacino, this.Tb, this.suS, this.piedi[1 - i].tipo === 'presa'); this.inFila(o); } break; }
    // migliora gli appoggi quando il corpo è fermo
    if (auto && !this.mossa && !F.length && this.tPiano < 0 && this.piedi.every(p => p.t >= 1)) { this.tPiano = .7; const male = this.piedi.some(p => !p.fisso && (p.tipo !== 'presa' || p.punta.distanceTo(this.anca(p === this.piedi[1] ? 1 : 0, a)) < .36 * KL)); if (male && (this.via !== null || w.campus || this.piedi.every(p => p.tipo !== 'terra'))) this.pianificaPiedi(this.bacino, -1, w); }
  }

  // ---------------------------------------------------------- CORPO: dove devono stare petto e bacino
  corpoAppeso(dt, subito, testa) {
    usa(this.D);
    const A = this.H, M = this.mossa, fase = M ? M.fase : -1; let w = null; n_.set(0, 0, 0); s_.set(0, 0, 0);
    for (let i = 0; i < 2; i++) { const h = A[i].presa; if (h) { n_.add(h.rn || h.n); s_.add(h.rs || h.su); w = w || h.w; } if (M && M.i === i && (fase === 3 || !w)) { const f = fase === 3 ? .2 + campana(M.t / M.dur) : .01; n_.addScaledVector(M.h.rn || M.h.n, f); s_.addScaledVector(M.h.rs || M.h.su, f); w = w || M.h.w; } }
    if (!w) return null; this.w = w; const k = subito ? 1 : 1 - Math.exp(-dt * 5); this.nS.lerp(n_.normalize(), k).normalize(); this.suS.lerp(s_.normalize(), k).normalize();
    const cont = this.piedi.filter(p => p.t >= 1 && p.tipo !== 'vuoto' && p.tipo !== 'bandiera').length;
    if (testa) this.sottoTesta(dt, subito, testa, w, cont); else this.versoPosa(dt, subito, w);
    const su = this.su;
    // --- vincoli anatomici: lunghezza di braccia, gambe e colonna, spazio dalla parete
    const f3 = M && fase === 3 ? campana(cl((M.t / M.dur) * (M.lancio ? 1.45 : 1.3), 0, 1)) : 0;
    const vincoli = (P, B, giri) => {
      const op = this.petto, ob = this.bacino; this.petto = P; this.bacino = B;
      for (let g = 0; g < giri; g++) {
        for (let i = 0; i < 2; i++) { const F = this.piedi[i]; if (F.t < 1 || F.tipo === 'vuoto' || F.tipo === 'bandiera') continue; this.anca(i, a); b.subVectors(F.punta, a);
          // la posizione studiata, se è comoda, sa meglio di una regola fissa quanto la gamba può stendersi o chiudersi
          const S = this.posa, pl = S && F.tipo === S.app[i].tipo && S.ga[i].co < 3 && S.app[i].punta.distanceTo(F.punta) < .01 ? S.A[i].distanceTo(F.punta) : 0, L = b.length(), mx = Math.max(GAMBA + .085 * KL, pl + .004), mn = pl ? Math.min(.36 * KL, pl) : .36 * KL;
          if (L > mx) { b.multiplyScalar((L - mx) / L); B.add(b); if (!testa) P.addScaledVector(b, .8); } else if (L < mn) { b.multiplyScalar((L - mn) / Math.max(.05, L) * .6); B.add(b); } }
        if (!testa) for (let i = 0; i < 2; i++) {
          const mv = M && M.i === i && fase === 3; if (!A[i].presa && !mv) continue; if (mv && !M.P) continue; const W = mv ? M.P : A[i].polso; this.spalla(i, a); b.subVectors(W, a); const L = b.length(); let mx = BRACCIO; if (mv) { mx = Math.max(BRACCIO - .015, M.l0 + (BRACCIO - .015 - M.l0) * f3); }
          if (L > mx) { b.multiplyScalar((L - mx) / L); P.add(b); B.addScaledVector(b, .75); } else if (!mv && L < .21 * TG) { b.multiplyScalar((L - .21 * TG) / Math.max(.05, L)); P.add(b); B.addScaledVector(b, .35); }
        }
        a.subVectors(B, P); const L = a.length() || 1; a.multiplyScalar(1 / L); const co = -a.dot(su); if (co < .80) a.addScaledVector(su, -(.80 - co) * 1.3).normalize(); q1.copy(P).addScaledVector(a, SCHIENA); if (testa) B.copy(q1); else { q2.subVectors(q1, B).multiplyScalar(.5); B.add(q2); P.sub(q2); }
        for (const v of this.mondo.pareti) { let D = distParete(v, B, b); if (D < .140 * TG) B.addScaledVector(b, .140 * TG - D); if (!testa) { D = distParete(v, P, b); if (D < .175 * TG) P.addScaledVector(b, .175 * TG - D); D = distParete(v, this.tC ? q1.addVectors(P, this.tC) : q1.copy(P).addScaledVector(su, .385 * KT), b); if (D < TESTA * TG) { if (b.y < -.2) b.addScaledVector(v.n, .9).normalize(); P.addScaledVector(b, TESTA * TG - D); } } }
        const pv = pavimentoY(B.x, B.z); if (B.y < pv + .17 * TG) B.y = pv + .17 * TG;
      }
      this.petto = op; this.bacino = ob;
    };
    vincoli(tp, tb, subito ? 7 : 3);
    // --- dinamica: molla smorzata; senza piedi il bacino oscilla come un pendolo
    if (subito || testa) { if (subito) { this.petto.copy(tp); this.bacino.copy(tb); } else { this.petto.lerp(tp, 1 - Math.exp(-dt * 20)); this.bacino.lerp(tb, 1 - Math.exp(-dt * 11)); } this.vP.set(0, 0, 0); this.vB.set(0, 0, 0); vincoli(this.petto, this.bacino, 2); return w; }
    const pass = Math.max(1, Math.ceil(dt / .012)), h = dt / pass, libero = !cont && !this.dond && !(M && fase === 3), rap = this.dond ? 13 : M?.due && fase === 2 ? 15 : M && fase === 3 ? (M.lancio ? 15 : 9.5) : this.piedi.some(p => p.t < 1 && (p.fisso || p.tipo === 'presa')) ? 9 : 6.5;
    for (let g = 0; g < pass; g++) {
      oP.copy(this.petto); oB.copy(this.bacino); const oP1 = libero ? 5.2 : rap, zP = libero ? .55 : .95, oB1 = libero ? 3.5 : rap * .95, zB = libero ? .2 : .92;
      this.vP.addScaledVector(q1.subVectors(tp, this.petto), oP1 * oP1 * h).multiplyScalar(Math.max(0, 1 - 2 * zP * oP1 * h)); this.vB.addScaledVector(q1.subVectors(tb, this.bacino), oB1 * oB1 * h).multiplyScalar(Math.max(0, 1 - 2 * zB * oB1 * h));
      this.petto.addScaledVector(this.vP, h); this.bacino.addScaledVector(this.vB, h); vincoli(this.petto, this.bacino, 2);
      const vm = (M?.lancio && fase === 3 ? 4.2 : libero ? 3.2 : 2.3) * h; for (const [x, o] of [[this.petto, oP], [this.bacino, oB]]) { q1.subVectors(x, o); if (q1.length() > vm) x.copy(o).addScaledVector(q1.normalize(), vm); }   // nessuno scatto innaturale
      for (let i = 0; i < 2; i++) if (A[i].presa) { this.spalla(i, a); b.subVectors(A[i].polso, a); const L = b.length(); if (L > BRACCIO) { b.multiplyScalar((L - BRACCIO) / L); this.petto.add(b); this.bacino.addScaledVector(b, .8); } }
      this.vP.subVectors(this.petto, oP).multiplyScalar(1 / h).clampLength(0, 4.5); this.vB.subVectors(this.bacino, oB).multiplyScalar(1 / h).clampLength(0, 4.5);
    }
    return w;
  }
  // in prima persona con il visore: il corpo sta sotto la testa vera
  sottoTesta(dt, subito, testa, w, cont) {
    const strap = Math.max(0, -this.nS.y), mix = cont ? .30 + .45 * strap : .08 + .10 * strap; ind.copy(UP).multiplyScalar(1 - mix).addScaledVector(this.suS, mix).normalize(); c.copy(w.u).addScaledVector(ind, -w.u.dot(ind)).normalize(); this.su.copy(ind); this.dx.copy(c); this.suB.copy(ind); this.dxB.copy(c); this.tors = this.incl = 0;
    tp.copy(testa).addScaledVector(this.su, -.33 * KT); tb.copy(tp).addScaledVector(this.suB, -SCHIENA); const D = distParete(w, tb, b), Do = (cont ? .165 + .16 * Math.max(0, this.nS.y) : .24) * TG; if (Math.abs(D) < 1.2) tb.addScaledVector(b, cl(Do - D, -.13, .3));
  }
  // piedi veri dentro una posa di prova (in volo conta dove stanno andando)
  piediNella(S) { for (let i = 0; i < 2; i++) { const P = this.piedi[i], v = P.t < 1, f = this.fila?.find(x => x.i === i); if (f && f.tipo === 'presa' && this.mossa?.fase === 1) { S.mettiPiede(i, 'presa', f.h, f.punta, .3); continue; } S.mettiPiede(i, P.tipo, P.presa, P.tipo === 'vuoto' ? S.app[i].punta : v ? P.aP : P.punta, (v ? .4 : 1) * (P.tipo === 'bandiera' ? .6 : 1)); } }
  // il corpo segue la posa migliore per le prese che ha; mentre raggiunge passa a quella preparata per la presa nuova
  versoPosa(dt, subito, w) {
    const M = this.mossa, H = this.H, h0 = H[0].presa, h1 = H[1].presa; m.makeBasis(this.dx, this.su, a.crossVectors(this.dx, this.su)); this.qC.setFromRotationMatrix(m); m.makeBasis(this.dxB, this.suB, a.crossVectors(this.dxB, this.suB)); this.qB.setFromRotationMatrix(m); let vel = 7;
    if (M && M.fase === 3 && M.posa) {
      if (!M.k0) M.k0 = { P: this.petto.clone(), B: this.bacino.clone(), qc: this.qC.clone(), qb: this.qB.clone() }; const S = M.posa.assetto(), f = campana(cl(M.t / M.dur * (M.lancio ? 1.45 : 1.25), 0, 1)); tp.lerpVectors(M.k0.P, S.P, f); tb.lerpVectors(M.k0.B, S.B, f); qx.slerpQuaternions(M.k0.qc, S.qc, f); qy.slerpQuaternions(M.k0.qb, S.qb, f); vel = 16; if (!M.lancio) { const gi = Math.min(1, M.k0.qb.angleTo(S.qb) / 1.1), ar = Math.sin(Math.PI * f) * (.02 + .09 * gi) * TG; tb.addScaledVector(w.n, ar); tp.addScaledVector(w.n, ar * .4); } this.tors += (S.tors - this.tors) * (1 - Math.exp(-dt * 6));
    } else if (h0 || h1) {
      let S = this.posa; if (!S || S.mani[0] !== h0 || S.mani[1] !== h1 || S.rif.w !== w) { S = this.posa = new Posa(this.sp, this.an); S.tors = this.tors * .6; S.mettiMani(w, h0, h1, subito ? null : this.petto); if (!subito) S.daCorpo(this.Tp, this.Tb, this.dx, this.su, this.dxB, this.suB); S.tb = S.tors; }
      this.piediNella(S); if (subito) for (let g = 0; g < 45; g++) S.passo(); else { S.tors += (S.tb * .55 - S.tors) * (1 - Math.exp(-dt * 1.4)); if (S.fermo < 10 || (S.giro = (S.giro || 0) + 1) % 10 === 0) S.passo(); }
      // se resta in una posizione scomoda ricomincia da capo su un altro corpo di prova e, se va meglio, cambia
      const ch = [0, 1].map(j => S.app[j].tipo === 'presa' ? S.app[j].presa : null); if (!S.ch || S.ch[0] !== ch[0] || S.ch[1] !== ch[1]) { S.ch = ch; S.sf = 0; S.sfida = null; }     // piedi nuovi: si può ripensare la posizione
      if (!subito && !this.mossa && !S.sfida && S.sf < 2 && S.fermo > 4 && (S.costo > 14 || S.scomode() > 2.6)) { const N = S.sfida = new Posa(this.sp, this.an); N.tors = N.tb = S.sf ? (S.tors > 0 ? -.7 : .7) : 0; N.mettiMani(w, h0, h1); N.v[3] = N.tors * .6; N.k = 0; S.sf++; }
      if (S.sfida) { const N = S.sfida; this.piediNella(N); if ((N.k += N.passi(3)) >= 30) { S.sfida = null; if (N.costo < S.costo * .80 - .3) { N.ch = S.ch; N.sf = S.sf; S = this.posa = N; } } }
      S.assetto(); this.tors = S.tors; this.incl = S.incl; tp.copy(S.P); tb.copy(S.B); qx.copy(S.qc); qy.copy(S.qb);
      if (M?.due) { if (M.fase === 2) { this.carica(M, tp, tb, w); vel = 14; } } else if (M && M.fase === 2 && M.posa) { const f = liscio(cl(M.t / M.dur2, 0, 1)); if (M.lancio) { tp.addScaledVector(UP, -.10 * TG * f).addScaledVector(w.n, .05 * TG * f); tb.addScaledVector(UP, -.08 * TG * f); } else { const N = M.posa.assetto(), z = .22 * f; tp.lerp(N.P, z); tb.lerp(N.B, z); qx.slerp(N.qc, z); qy.slerp(N.qb, z); } }
      tb.y += Math.sin(this.tempo * 1.7) * .003;
    } else { tp.copy(this.petto); tb.copy(this.bacino); if (M) { M.t0 = M.t0 || { P: this.petto.clone(), B: this.bacino.clone() }; tp.copy(M.t0.P); tb.copy(M.t0.B); } qx.copy(this.qC); qy.copy(this.qB); }
    if (this.dond) { this.dondola(dt, tp, tb, qx, qy, w); vel = Math.max(vel, 13); }
    // rotazioni con continuità; la colonna non si torce mai oltre i suoi limiti
    const k = subito ? 1 : 1 - Math.exp(-dt * vel); this.qC.slerp(qx, k); this.qB.slerp(qy, k);
    for (let g = 0; g < 7; g++) { this.dx.set(1, 0, 0).applyQuaternion(this.qC); this.su.set(0, 1, 0).applyQuaternion(this.qC); this.dxB.set(1, 0, 0).applyQuaternion(this.qB); this.suB.set(0, 1, 0).applyQuaternion(this.qB); this.assi(); misuraColonna([this.Tb.X, this.Tb.Y, this.Tb.Z], [this.Tp.X, this.Tp.Y, this.Tp.Z], _mc); eccessiColonna(_mc, _ec); if (Math.abs(_ec.schienaRot) + Math.abs(_ec.schienaLat) + Math.abs(_ec.schienaFless) < .5) break; this.qB.slerp(this.qC, .12); }
  }
  polsiSuPrese(dt) {
    usa(this.D);
    const dop = this.H[0].presa && this.H[0].presa === this.H[1].presa, M = this.mossa, S = M && M.fase === 3 && M.posa ? M.posa : this.posa; this.assi();
    for (let i = 0; i < 2; i++) { const H = this.H[i]; if (!H.presa) continue; this.spalla(i, _S); const g = S && S.mani[i] === H.presa && !S.br[i].nuovo ? S.br[i] : null; this.B[i].segui(this.Tp, _S, this.R[i].metti(H.presa, i, dop), dt || .016, !dt, g); this.daiBraccio(i); H.forma = H.presa.tipo; H.dita = this.B[i].dita; }
  }
  // il polso resta ad almeno 21 cm dalla spalla (gomito a 140 gradi) e davanti al petto
  fuoriSpalla(i, W) {
    const s = i ? 1 : -1; b.subVectors(W, _S); const L = b.length(), mn = .21 * TG; if (L < mn) { b.addScaledVector(this.dx, s * .10 * TG * (1 - L / mn)).addScaledVector(this.Tp.Z, -.05 * TG * (1 - L / mn)); W.copy(_S).addScaledVector(b.normalize(), mn); }
    b.subVectors(W, this.petto); const x = b.dot(this.dx) * s, y = b.dot(this.su), z = b.dot(this.Tp.Z), av = .17 * TG; if (y < .10 * TG && x < .24 * TG && z > -av) W.addScaledVector(this.Tp.Z, -(z + av) * cl((.24 - x / TG) / .12, 0, 1)); if (this.w) { const D = distParete(this.w, W, q1); if (D < .035) W.addScaledVector(q1, .035 - D); } return W;
  }

  // ---------------------------------------------------------- PRIMA DI PARTIRE: prova la posizione di arrivo e, se è scomoda, cerca altri appoggi
  // torna undefined finché ci pensa, 'si' se la posizione c'è, altrimenti il motivo per cui non parte
  pensa(M) {
    const p = M.pens || (M.pens = { k: 0, n: 0, giro: 0, prove: [] }), i = M.i, O = this.H[1 - i].presa, w = M.h.w;
    if (p.k === 0) { const S = M.posa = new Posa(this.sp, this.an); riferimento(S.rif, w, [O, M.h]); S.tors = S.tb = (i ? 1 : -1) * cl(.16 + 1.15 * S.rif.strap - 1.2 * S.rif.plac, 0, 1) * (M.lancio ? .25 : 1) * (p.verso || 1); S.mettiMani(w, i ? O : M.h, i ? M.h : O); p.k = 1; p.n = 0; return; }
    const S = M.posa; if (p.k === 1) { if ((p.n += S.passi(4)) < 12) return; p.k = 2; p.n = 0; return; }
    if (p.k === 2) { // appoggi per i piedi, scelti attorno al bacino di arrivo
      if (w.campus) { for (let j = 0; j < 2; j++) S.mettiPiede(j, 'vuoto', null, S.app[j].punta); p.sc = [null, null]; }
      else { const sp = this.soloParete; if (M.stacca) this.soloParete = true; const be = !p.vuoto && !p.giro && !p.prove.length ? this.piediScelti(M.h) : null; p.sc = be || p.vuoto && [0, 1].map(j => this.piedi[j].fisso || this.piedi[j].tipo === 'vuoto' ? null : { tipo: 'vuoto', h: null, punta: V() }); if (!p.sc) p.sc = p.vuoto ? [0, 1].map(j => this.piedi[j].fisso || this.piedi[j].tipo === 'vuoto' ? null : { tipo: 'vuoto', h: null, punta: V() }) : this.scegliPiedi(S.B, S.Tb, S.rif.su, i, w, false, p.vieta); this.soloParete = sp; this.piediNella(S); for (let j = 0; j < 2; j++) { const o = p.sc[j]; if (o) S.mettiPiede(j, o.tipo, o.h, o.punta, o.tipo === 'bandiera' ? .6 : 1); } } p.k = 3; return;
    }
    if (p.k === 3) {
      if ((p.n += S.passi(4)) < 24 && S.fermo < 5) return; const e = S.esito(); p.n = 0; const pm = [0, 1].map(j => e.piedi[j] && e.piedi[j].male > 8);
      if ((pm[0] || pm[1]) && p.giro < 2) { p.giro++; p.vieta = p.vieta || new Set(); for (let j = 0; j < 2; j++) if (pm[j]) { if (S.app[j].presa) p.vieta.add(S.app[j].presa); S.mettiPiede(j, 'vuoto', null, S.app[j].punta); } for (let g = 0; g < 2; g++) S.passo(); p.k = 2; return; }   // piede in posizione impossibile: se ne cerca un altro
      const male = Math.max(...e.mani.map(q => q ? q.male : 0)); p.prove.push({ S, sc: p.sc, male, e, costo: S.costo });
      if (male <= 13 && (S.costo < 9 || p.prove.length > 1)) return this.scelta(M, p); if (p.prove.length === 1 && w.campus) return this.scelta(M, p);
      if (p.prove.length === 1) { p.verso = -.6; p.giro = 0; p.vieta = null; p.k = 0; return; }                                // l'altra anca verso la parete
      if (p.prove.length === 2 && male > 13) { p.verso = 1; p.vuoto = true; p.giro = 2; p.k = 0; return; }                     // piedi staccati
      return this.scelta(M, p);
    }
  }
  scelta(M, p) {
    p.prove.sort((x, y) => (Math.max(0, x.male - 13) - Math.max(0, y.male - 13)) * 3 + x.costo - y.costo); const g = p.prove[0]; M.posa = g.S; M.sc = g.sc; if (g.male <= (M.lancio ? 60 : 30)) return 'si';
    const mn = g.e.mani, i = M.i, x = mn[i], y = mn[1 - i], peg = !y || (x && x.male >= y.male) ? x : y; if (peg.err > .05 && peg.L > BRACCIO - .04 * TG) return this.piedi.some(q => q.tipo === 'terra') || !g.S.app.some(q => q.tipo !== 'vuoto') ? 'corta' : 'corta_piedi'; return peg === x ? 'girata' : 'incrocio';
  }

  // ---------------------------------------------------------- VISTA ALLENATORE: ordini
  // quanto è lontana la presa h per la mano i: null = non ci arriva, lancio = serve un salto, pr = probabilità di tenerla
  portata(i, h) {
    usa(this.D); const O = this.H[1 - i].presa, dist = h.pos.distanceTo(O ? O.pos : this.petto), stat = (O ? 1.14 : .62) * TG, mx = stat + (O ? .41 : .33); if (dist > mx) return null;
    const lancio = dist > stat, pr = lancio && h.arena ? (1 - .22 * (dist - stat) / (mx - stat)) * (.75 + .25 * (O ? this.H[1 - i].forza : this.H[i].forza)) * (.9 + .1 * Math.min(1, this.H[i].gesso * 2)) * this.spinta(h) * (h.grande || h.coppia ? .5 : 1) : lancio ? Math.max(.12, 1 - (dist - stat) / (mx - stat) * (.45 + .3 * h.q)) * (.55 + .45 * (O ? this.H[1 - i].forza : this.H[i].forza)) * (.8 + .2 * Math.min(1, this.H[i].gesso * 2)) * (.55 + .45 * (this.potenza ?? 1)) * (h.grande || h.coppia ? .5 : 1) : 1; return { dist, lancio, pr };
  }
  // quanto la potenza aiuta un lancio: nei blocchi di gara conta la differenza con la forza che il blocco richiede
  spinta(h) { const p = this.potenza ?? 1; return h.fr ? cl(.94 + (p * 100 - h.fr) * .012, .2, 1.05) : .72 + .28 * p; }
  ordina(i, h, esito) { // risposta: null = ok, altrimenti motivo. esito (solo telefono): il lancio riesce o no secondo chi gioca, non a caso
    usa(this.D);
    if (this.modo === 'aria' || this.att) return 'attendi'; if (this.mossa || this.meta) { (this.coda = this.coda || []).push({ i, h }); if (this.coda.length > 3) this.coda.shift(); return null; }
    if (this.modo === 'terra') {
      if (h.salto) return this.ordinaCorsa(h, false, i, esito);
      if (h.pos.y > .32 + 2.3 * TG + .30 * Math.max(0, 1 - TG) * 1.5) return 'alta'; const st = this.meta = { p: V().copy(h.pos), i, h, w: h.w };
      c.subVectors(st.p, h.w.o); const s = cl(c.dot(h.w.u) + (i ? -.16 : .16) * TG, .3, h.w.L - .3), f = Math.max(sporgenza(h.w, s, .9), sporgenza(h.w, s, h.pos.y < 2.2 ? 1.75 : 1.9)); st.p.copy(h.w.o).addScaledVector(h.w.u, s).addScaledVector(h.w.n, f + .36 * TG); st.p.y = pavimentoY(st.p.x, st.p.z); this.spazio(st.p, h.w); return null;
    }
    if (this.H[i].presa === h) return null; const Q = this.portata(i, h); if (!Q) return 'lontana';
    this.inizia(i, h, Q.lancio, esito ?? Math.random() < Q.pr); this.mossa.stacca = this.soloOrdini && this.via !== null && !h.start && !this.soloTerra; return null;          // oltre la partenza: se i piedi li decide l'allenatore e sono ancora a terra, si staccano
  }
  daCoda(q) { return q.due ? this.ordinaDue(q.h, q.esito, q.h2, q.scelte) : this.ordina(q.i, q.h); }          // ordini dati mentre si muoveva
  // fasi: 0 guarda la presa · 1 sistema i piedi · 2 carica · 3 raggiungi
  inizia(i, h, lancio, riesce, svelta) {
    const H = this.H[i], L = H.polso.distanceTo(h.pos); this.gessoT = null; this.fila = [];
    this.mossa = { i, h, lancio, riesce, fase: svelta ? 3 : 0, t: 0, dur0: .16, dur2: lancio ? .46 : .24, dur: lancio ? .46 : .42 + .34 * Math.min(1.2, L), da: H.polso.clone(), dq: H.quat.clone(), P: V(), Q: new T.Quaternion() }; this.modo = 'parete'; if (svelta) this.bersaglio();
  }
  bersaglio(giri = 1) { // dove e come finirà la mano: si legge dalla posa preparata, che intanto si adatta ai piedi veri
    const M = this.mossa, i = M.i; if (!M.posa) { const O = this.H[1 - i].presa, S = M.posa = new Posa(this.sp, this.an); S.tors = S.tb = this.tors * .6; S.mettiMani(M.h.w, i ? O : M.h, i ? M.h : O); this.assi(); if (O) S.v[4] *= .5; giri = 14; }
    const S = M.posa; this.piediNella(S); if (S.fermo < 8) for (let g = 0; g < giri; g++) S.passo(); S.assetto(); const b_ = S.br[i]; scapola(_S, S.P, S.Tp.X, S.Tp.Y, S.Tp.Z, i ? 1 : -1, this.sp, b_.W); b_.g.copy(b_.go); b_.psi = b_.psio; b_.tilt = b_.tilto; amb.dist = this.dista; amb.prese = this.vicine; b_.fine(S.Tp, _S, S.R[i]); M.P.copy(b_.W); M.Q.copy(b_.Q); if (M.l0 === undefined) M.l0 = this.spalla(i, e).distanceTo(M.P);
  }
  prendiGesso() {
    if (this.modo === 'aria' || this.mossa || this.meta || this.att) return false; if (this.modo === 'parete' && !(this.H[0].presa && this.H[1].presa)) { const l = this.H[0].presa ? 1 : 0; this.gessoT = { t: 0, mani: [l] }; return true; }
    const l = this.modo === 'terra' ? [0, 1] : [this.H[0].forza < this.H[1].forza ? 0 : 1]; if (this.modo === 'parete') { this.gessoT = { t: 0, mani: l, torna: this.H[l[0]].presa }; this.lascia(l[0]); } else this.gessoT = { t: 0, mani: l }; return true;
  }
  ordinaPiede(i, h) {
    usa(this.D);
    if (h.campus) return 'solo_mani';
    if (this.modo !== 'parete' || !this.attaccato) return 'prima_mani'; if (h.w !== this.w) return 'piede_lontano';
    const P = this.piedi[i], O = this.piedi[1 - i]; if (this.H.some(m => m.presa === h) || (this.mossa && this.mossa.h === h) || (O.presa === h && O.tipo === 'presa')) return 'occupata'; if (P.presa === h && P.tipo === 'presa') { P.fisso = true; return null; }
    const p = this.puntaSu(h, V()), L = p.distanceTo(this.anca(i, a)); if (h.pos.y > this.bacino.y + (h.gancio ? .80 : .34) * TG) return 'piede_alto'; if (L > GAMBA + .40 * KL) return 'piede_lontano';
    if (this.mp && this.mp.i !== i) { this.mp2 = { i, h }; return null; }          // l'altro piede sta ancora partendo: questo va subito dopo
    // in che ordine provare: per un appoggio alto conviene quasi sempre sedersi in fuori e aprire l'anca da quella parte
    const alto = h.pos.y > this.bacino.y - .55 * KL; this.mp = { i, h, p, k: 0, n: 0, t: 0, prove: [], giro: alto ? ['com', 'seduto', 'fronte', 'dx', 'sx', 'libero'] : ['com', 'fronte', 'dx', 'sx', 'seduto', 'libero'] }; return null;
  }
  // corpo di prova con le mani di adesso: 'com' com'è, 'seduto' in fuori con l'anca aperta dal lato d, 'dx' e 'sx' girato di fianco, 'fronte' diritto
  partiDa(v, d, w, h0, h1) {
    const S = new Posa(this.sp, this.an); if (v === 'com' && this.posa && this.posa.mani[0] === h0 && this.posa.mani[1] === h1) return S.copiaDa(this.posa);
    S.tors = S.tb = v === 'dx' ? .7 : v === 'sx' ? -.7 : 0; S.mettiMani(w, h0, h1); S.v[3] = S.tors * .6; if (v === 'seduto' || v === 'libero') { S.v[2] = .06; S.v[3] = .5 * d; S.v[5] = .35; S.v[6] = .3 * d; S.v[8] = .2; S.monta(); } return S;
  }
  // prima di muovere la mano si alzano i piedi: con quali anche? Si prova com'è adesso e, se il ginocchio non ha posto, seduti in fuori e aperti dalla parte del piede che sale
  prepara(M) {
    const h0 = this.H[0].presa, h1 = this.H[1].presa, sc = M.sc || [null, null], nu = [0, 1].filter(j => sc[j] && sc[j].tipo === 'presa' && !this.piedi[j].fisso);
    if (!nu.length || M.h.w.campus || !(h0 || h1) || !(this.via !== null || this.piedi.every(p => p.tipo !== 'terra'))) { M.pr = true; return; }
    const Q = M.pq || (M.pq = { k: 0, n: 0, S: null, prove: [], giro: [['com', 0], ...nu.map(j => ['seduto', j ? -1 : 1]), ['seduto', 0]] });
    if (!Q.S) { const S = Q.S = this.partiDa(Q.giro[Q.k][0], Q.giro[Q.k][1], this.w, h0, h1); this.piediNella(S); for (let j = 0; j < 2; j++) if (sc[j] && !this.piedi[j].fisso) S.mettiPiede(j, sc[j].tipo, sc[j].h, sc[j].punta, sc[j].tipo === 'bandiera' ? .6 : 1); Q.n = 0; return; }
    const S = Q.S; if ((Q.n += S.passi(7)) < 24 && S.fermo < 5) return; const e = S.esito(), mani = Math.max(...e.mani.map(q => q ? q.male : 0)), ga = S.scomode(); Q.prove.push({ S, ga, voto: S.costo + Math.max(0, ga - 1.8) * 1.5 + Math.max(0, mani - 10) }); Q.S = null; Q.k++;
    if (!(ga < 1.8 && mani < 8) && Q.k < Q.giro.length) return; Q.prove.sort((x, y) => x.voto - y.voto); this.posa = Q.prove[0].S; this.posa.tb = this.posa.tors; M.pr = true;
  }
  // il piede guarda la presa e prova con la mente: com'è adesso, seduto in fuori con l'anca aperta, frontale, girato da una parte o dall'altra, con l'altro piede libero.
  // Parte solo se mani, anca, ginocchio e caviglia ci stanno, e da quel momento l'appoggio non si molla
  pensaPiede(dt) {
    const m_ = this.mp, { i, h, p } = m_, P = this.piedi[i], h0 = this.H[0].presa, h1 = this.H[1].presa, w = this.w; m_.t += dt; if (!h0 && !h1) { this.mp = null; return; }
    if (h0 === h || h1 === h) { this.mp = null; this.ev.rifiuto('occupata', i, h); return; }
    const N_ = 30, posa = () => { const v = m_.giro[m_.k], S = this.partiDa(v, i ? -1 : 1, w, h0, h1); S.libero = v === 'libero'; this.piediNella(S); if (S.libero) S.mettiPiede(1 - i, 'vuoto', null, S.app[1 - i].punta); S.mettiPiede(i, 'presa', h, p); return S; };
    if (!m_.S) { m_.S = posa(); m_.n = 0; } const S = m_.S; if ((m_.n += S.passi(5)) < N_ && S.fermo < 6) return;
    const e = S.esito(), f = e.piedi[i], o = e.piedi[1 - i], mani = Math.max(...e.mani.map(q => q ? q.male : 0)); m_.prove.push({ S, f, mani, male: f.male + Math.max(0, mani - 13) + (o ? Math.max(0, o.male - 6) : 0) + (S.libero ? 1.5 : 0), costo: S.costo + (S.libero ? 1.2 : 0) }); m_.S = null; m_.k++;
    const buona = m_.prove.find(q => q.male < 2 && q.S.scomode() < 1.8); if (!buona && m_.k < 6 && !(m_.k === 5 && (this.piedi[1 - i].tipo === 'vuoto' || m_.prove.some(q => q.male < 5 && q.S.ga[i].co < 2.6)))) return;
    m_.prove.sort((x, y) => (Math.max(0, x.male - 4) - Math.max(0, y.male - 4)) * 4 + x.costo - y.costo); const b_ = m_.prove[0]; this.mp = null;
    if (b_.male > 8 || b_.S.ga[i].co > 2.6 || b_.S.costo > 14) { this.ev.rifiuto(h.pos.y > this.bacino.y - .10 * TG ? 'piede_alto' : b_.f.err > .035 ? 'piede_lontano' : 'piede_scomodo', i, h); return; }
    this.posa = b_.S; b_.S.tb = b_.S.tors; this.fila = []; if (b_.S.libero) this.staccaPiede(1 - i, -.25); this.muoviPiede(i, 'presa', h, p); P.dur = Math.max(P.dur, .42); P.fisso = true; P.saldo = 1.6; this.tPiano = .7; for (const p of this.piedi) p.nT = 0;
    if (this.via !== null && h.blocco !== this.via && !this.neutra(h) && this.valida && !this.fatto) { this.valida = false; this.ev.altroColore(); }
  }
  liberaPiedi() { for (const p of this.piedi) { p.fisso = false; p.nT = 0; } this.fila = []; this.mp = this.mp2 = null; }
  cadi(vera = false) { // vera = non l'ha deciso chi gioca
    this.vera = vera && !this.fatto; if (this.volo || this.corsa) { this.volo = this.corsa = null; this.modo = 'parete'; }
    this.liberaPiedi(); this.lascia(0); this.lascia(1); this.mossa = this.coda = this.meta = this.gessoT = null;
    if (this.modo === 'parete') { this.modo = 'aria'; this.vel.copy(this.vB).multiplyScalar(.6); if (this.w) this.vel.addScaledVector(this.w.n, .5); this.tA = 0; this.yA = this.bacino.y; }
  }

  // ---------------------------------------------------------- CICLO IN VISTA ALLENATORE
  aggiornaAllenatore(dt, g) {
    usa(this.D);
    this.tempo += dt; const H = this.H;
    if (this.volo) return this.aggVolo(dt); if (this.corsa) return this.aggCorsa(dt); if (this.modo === 'terra') return this.aggTerra(dt); if (this.modo === 'aria') return this.aggAria(dt, g);
    if (this.w && ((this.tVic = (this.tVic || 0) - dt) < 0)) this.guardaVicino(); this.assi();          // chi pensa la posizione deve vedere la parete e le prese vicine
    const M = this.mossa;
    if (M?.due) { this.mossaDue(dt, M); if (this.volo) return this.aggVolo(0); } else if (M) {
      M.t += dt; const q = M.t;
      if (M.fase === 0) {                           // guarda la presa e prova con la mente la posizione di arrivo
        if (!M.si) { const r = this.pensa(M); if (r === 'si') M.si = true; else if (r) { this.mossa = null; this.coda = null; this.ev.rifiuto(r, M.i, M.h); } } else if (!M.pr) this.prepara(M);
        if (M.si && M.pr && q > M.dur0) { if (M.stacca) this.soloParete = true; M.fase = 1; M.t = 0; this.fila = []; if (M.h.w.campus) this.pianificaPiedi(this.bacino, M.i, M.h.w); else if (this.via !== null || this.piedi.every(p => p.tipo !== 'terra')) this.inFila(M.sc || [null, null]); }
      } else if (M.fase === 1 && ((!this.fila?.length && this.piedi.every(p => p.t >= 1)) || M.t > 1.7)) { M.fase = 2; M.t = 0; this.fila = []; }
      else if (M.fase === 1) {}
      else if (M.fase === 2 && M.t <= M.dur2) this.bersaglio(2); else if (M.fase === 2) { M.fase = 3; M.t = 0; if (H[M.i].presa) this.lascia(M.i); M.da.copy(H[M.i].polso); M.dq.copy(H[M.i].quat); this.bersaglio(2); if (M.lancio) { q1.subVectors(M.h.pos, this.petto).setLength(1.5); this.vP.add(q1); this.vB.addScaledVector(q1, 1.1); } }
      else if (M.fase === 3) {
        this.bersaglio(1); const t = Math.min(1, M.t / M.dur), k = campana((t - (M.lancio ? .28 : .1)) / (M.lancio ? .72 : .9)), P = M.P, X = H[M.i], B = this.B[M.i]; // prima si muove il corpo, poi la mano
        a.lerpVectors(M.da, P, k).addScaledVector(M.h.n, Math.sin(Math.PI * k) * (.05 + .10 * Math.min(1, M.da.distanceTo(P)))); this.spalla(M.i, _S); this.fuoriSpalla(M.i, a); b.subVectors(a, _S); if (b.length() > BRACCIO) a.copy(_S).addScaledVector(b.normalize(), BRACCIO);
        M.Qd = M.Qd || new T.Quaternion(); M.Qd.slerpQuaternions(M.dq, M.Q, liscio(cl(k * 1.2, 0, 1))); B.libero(this.Tp, _S, a, null, dt, false, M.Qd, M.posa.br[M.i].g, 4 * k * k); this.daiBraccio(M.i); X.forma = null; X.dita = M.dita = M.dita || [0, 0, 0, 0, 0]; const v = liscio(cl(k * 1.6 - .5, 0, 1)); for (let z = 0; z < 5; z++) M.dita[z] = [.22, .35, .22, .2, .1][z] * (1 - v) + M.posa.br[M.i].dita[z] * v * .82;
        const dist = H[M.i].polso.distanceTo(P); if (t >= 1 && (dist < .05 || M.t > M.dur + .8)) { if (dist > .16 && M.riesce && !M.svelta) M.riesce = dist < .3; if (M.riesce) { this.afferra(M.i, M.h); this.mossa = null; this.posa = M.posa; M.posa.tb = M.posa.tors; this.tPiano = .15; if (M.lancio) { if (Math.max(0, -this.nS.y) > .18) { for (const p of this.piedi) if (!p.fisso) { p.tipo = 'vuoto'; p.presa = null; p.eta = -.45; } this.tPiano = .9; this.vB.addScaledVector(this.w.n, .9); if (M.h.arena) this.oscilla((M.i ? 1 : -1) * .36, .12 + .75 * this.vuotoSotto()); } } } else { this.mossa = null; this.ev.scivola(M.i, null, true); this.cadi(true); return; } }
      }
    } else if (this.coda?.length) { const q = this.coda.shift(), r = this.daCoda(q); if (r) { this.coda = null; this.ev.rifiuto(r); } }
    if (!this.attaccato && !this.mossa) { this.cadi(true); return; }
    // la mano che teneva si è aperta prima che l'altra partisse: senza mani non si resta su, tranne un attimo in piedi su parete dritta. Se l'altra è già in volo e ha ancora forza può salvarsi
    if (this.via !== null && this.mossa && !this.mossa.lancio && (this.mossa.fase < 3 || this.H[this.mossa.i].forza < .18) && !this.attaccato) { if ((this.tNo = (this.tNo || 0) + dt) > (this.nS.y > -.05 && this.piedi.every(p => p.fisso) ? 1.1 : .32)) { this.tNo = 0; this.cadi(true); return; } } else this.tNo = 0;
    if (this.mp && !this.mossa) this.pensaPiede(dt);
    else if (this.mp2 && !this.mp && !this.mossa && this.piedi.every(p => p.t >= 1)) { const q = this.mp2, r = (this.mp2 = null, this.ordinaPiede(q.i, q.h)); if (r) this.ev.rifiuto(r, q.i, q.h); }
    const w = this.corpoAppeso(dt); if (!w) return; this.polsiSuPrese(dt); this.piediInParete(dt, w); this.maniLibere(dt);
    // sguardo: prima l'appoggio del piede che si muove, poi la presa
    const pm = this.piedi.find(p => p.t < .75 && p.tipo !== 'vuoto'); if (pm && !(this.mossa && this.mossa.fase !== 1)) b.copy(pm.aP); else if (this.mossa) b.copy(this.mossa.h.pos); else b.copy(this.petto).addScaledVector(this.su, .85 * TG).addScaledVector(w.n, -.5 * TG).addScaledVector(w.u, .25 * Math.sin(this.tempo * .5));
    this.sguardo.lerp(b, 1 - Math.exp(-dt * 6)); this.pos.set(this.bacino.x, 0, this.bacino.z);
  }
  manoLibera(i, dt, palmo) { const H = this.H[i]; H.forma = null; H.dita = null; this.assi(); this.spalla(i, _S); if (palmo) _P.copy(palmo); else _P.copy(this.dx).multiplyScalar(i ? -1 : 1); this.B[i].libero(this.Tp, _S, H.polso, _P, dt, dt > .04 && this.B[i].nuovo); this.daiBraccio(i); H.pieg += (.3 - H.pieg) * Math.min(1, dt * 8); }
  maniLibere(dt) {
    const Gs = this.gessoT; if (Gs) { Gs.t += dt; if (Gs.t > .6 && !Gs.fatto) { Gs.fatto = true; for (const i of Gs.mani) { this.H[i].gesso = 1; this.ev.gesso(i, this.H[i].polso); } } if (Gs.t > 1.05) { this.gessoT = null; if (Gs.torna && this.modo === 'parete') { this.inizia(Gs.mani[0], Gs.torna, false, true, true); } } }
    const die = e.crossVectors(this.dx, this.su), terra = this.modo === 'terra', cad = this.att ? 1 : 0;
    for (let i = 0; i < 2; i++) {
      const H = this.H[i]; if (H.presa || (this.mossa && this.mossa.i === i && this.mossa.fase === 3)) continue; const s = i ? 1 : -1, g = this.gessoT && this.gessoT.mani.includes(i) && this.gessoT.t < .85;
      if (g) a.copy(this.bacino).addScaledVector(this.dxB, s * .06 * TG).addScaledVector(die, .19 * TG).addScaledVector(this.su, .13 * TG + .02 * Math.sin(this.tempo * 16));
      else if (cad) a.copy(this.petto).addScaledVector(this.dx, s * .20 * TG).addScaledVector(die, -.34 * TG).addScaledVector(this.su, -.10 * TG);            // braccia davanti: mai appoggiare le mani dietro cadendo
      else { const osc = Math.sin(this.passo + (i ? 0 : Math.PI)) * this.and; a.copy(this.petto).addScaledVector(this.dx, s * (this.sp + .055 * TG)).addScaledVector(UP, (-.375 + .035 * Math.abs(osc)) * TG).addScaledVector(die, (terra ? -.05 - .17 * osc : .03) * TG); }
      H.polso.lerp(a, 1 - Math.exp(-dt * (g || cad ? 10 : terra ? 16 : 6))); this.spalla(i, a); b.subVectors(H.polso, a); if (b.length() > BRACCIO) H.polso.copy(a).addScaledVector(b.normalize(), BRACCIO); this.manoLibera(i, dt);
    }
  }
  aggAria(dt, g) {      // caduta controllata: busto eretto, gambe semi piegate e larghe quanto le spalle, braccia davanti
    this.tA += dt; this.vel.y = Math.max(-g.vmax, this.vel.y - g.g * dt); this.petto.addScaledVector(this.vel, dt); for (const v of this.mondo.pareti) { const D = distParete(v, this.petto, b); if (D < .32 * TG) this.petto.addScaledVector(b, .32 * TG - D); }
    const f = this.w.n, k0 = 1 - Math.exp(-dt * 5); this.su.lerp(UP, k0).normalize(); q1.copy(this.w.u); this.dx.lerp(q1, k0); this.dx.addScaledVector(this.su, -this.dx.dot(this.su)).normalize(); this.suB.copy(this.su); this.dxB.copy(this.dx); this.tors *= 1 - k0;
    a.copy(this.petto).addScaledVector(this.su, -SCHIENA); this.bacino.lerp(a, 1 - Math.exp(-dt * 10)); b.subVectors(this.bacino, this.petto).setLength(SCHIENA); this.bacino.copy(this.petto).add(b);
    const pav = pavimentoY(this.bacino.x, this.bacino.z), vicino = cl(1.4 - (this.bacino.y - pav) / KL, 0, 1);
    for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, P = this.piedi[i], k = 1 - Math.exp(-dt * 9), H = this.H[i]; a.copy(this.petto).addScaledVector(this.dx, s * (.36 - .1 * vicino) * TG).addScaledVector(UP, (.16 - .2 * vicino) * TG).addScaledVector(f, -.26 * TG); H.polso.lerp(a, k); this.manoLibera(i, dt); a.copy(this.bacino).addScaledVector(this.dx, s * .17 * TG).addScaledVector(UP, -.74 * KL).addScaledVector(f, -.10 * KL); if (a.y < pav + .09 * KL) a.y = pav + .09 * KL; P.pos.lerp(a, k); a.addScaledVector(f, -.11 * KL).addScaledVector(UP, (-.055 + .04 * vicino) * KL); P.punta.lerp(a, k); P.tipo = 'vuoto'; P.presa = null; this.assi(); this.Gb[i].ginocchio(this.Tb, this.anca(i, _A), P.pos, P.punta, dt, false); }
    this.sguardo.lerp(a.copy(this.petto).addScaledVector(f, -1.2).addScaledVector(UP, -.75), 1 - Math.exp(-dt * 6));
    if (this.bacino.y < pav + .80 * KL) { const alto = this.yA - (pav + .8 * KL) > .75 * TG; this.modo = 'terra'; this.pos.set(this.bacino.x, pav, this.bacino.z).addScaledVector(f, -.02); this.dir.copy(f); this.att = { t: 0, k: alto ? ALTO : BASSO }; this.passo = 0; this.and = 0; for (const p of this.piedi) { p.tipo = 'terra'; p.t = 1; } this.ev.atterra(Math.min(1, -this.vel.y / 3)); this.aTerra(); }
  }
  aggTerra(dt) {
    const V0 = 1.02 * Math.sqrt(KL); let muove = false, h = .945, die = 0, inc = 0; const A = this.att;
    if (A) { A.t += dt; const K = A.k; let j = 0; while (j < K.length - 2 && A.t > K[j + 1][0]) j++; const f = liscio(cl((A.t - K[j][0]) / (K[j + 1][0] - K[j][0]), 0, 1)); h = K[j][1] + (K[j + 1][1] - K[j][1]) * f; die = K[j][2] + (K[j + 1][2] - K[j][2]) * f; inc = K[j][3] + (K[j + 1][3] - K[j][3]) * f; if (A.t > K[K.length - 1][0]) this.att = null; }
    if (this.meta && !this.att) {
      a.subVectors(this.meta.p, this.pos).setY(0); const L = a.length();
      if (L > .05) { a.normalize(); this.pos.addScaledVector(a, Math.min(L, V0 * dt * Math.max(.35, this.and))); muove = true; q1.copy(L > .4 ? a.negate() : this.meta.w.n); this.giraVerso(q1, dt * (L > .4 ? 5.5 : 7)); this.passo += dt * 6.4 / Math.sqrt(KL); const f = Math.floor(this.passo / Math.PI); if (f !== this.uf) { this.uf = f; this.ev.passo(); } }
      else { this.giraVerso(this.meta.w.n, dt * 7); if (this.dir.dot(this.meta.w.n) > .985 && this.and < .15) { const q = this.meta; this.meta = null; if (q.pronto) return; if (q.corsa) return this.partiCorsa(q.corsa); this.w = q.w; this.nS.copy(q.h.n); this.suS.copy(q.h.su); this.vP.set(0, 0, 0); this.vB.set(0, 0, 0); this.tors = this.incl = 0; for (const p of this.piedi) { p.aP.copy(p.punta); p.t = 1; p.tipo = 'terra'; p.presa = null; p.eta = 0; } this.inizia(q.i, q.h, false, true); this.mossa.fase = 2; this.mossa.dur2 = .12; return; } }
    }
    const L0 = this.libero; if (L0 && !this.meta) { // prima persona al computer: il corpo segue lo sguardo e i tasti
      this.giraVerso(q1.set(Math.sin(L0.yaw), 0, Math.cos(L0.yaw)), dt * 9); if (L0.muove && !this.att) { muove = true; this.passo += dt * 7.6 / Math.sqrt(KL); const f = Math.floor(this.passo / Math.PI); if (f !== this.uf) { this.uf = f; this.ev.passo(); } } }
    this.and += ((muove ? 1 : 0) - this.and) * Math.min(1, dt * 6); const py = pavimentoY(this.pos.x, this.pos.z, L0 ? this.pos.y : 0); this.pos.y += (py - this.pos.y) * Math.min(1, dt * 10);
    // cammino: appoggio 60%, volo 40%; bacino e spalle ruotano in senso opposto
    const cic = this.passo, tw = Math.sin(cic) * .10 * this.and, resp = Math.sin(this.tempo * 1.7) * .004; this.dx.crossVectors(UP, this.dir).normalize(); q2.copy(this.dx);
    h *= KL; die *= TG; this.bacino.copy(this.pos).addScaledVector(this.dir, die + .012 * this.and); this.bacino.y += h + (-.035 * this.and + .016 * this.and * Math.cos(cic * 2)) * KL; this.bacino.addScaledVector(q2, Math.sin(cic) * .018 * this.and);
    this.su.copy(UP).multiplyScalar(Math.cos(inc)).addScaledVector(this.dir, Math.sin(inc) - .03 * this.and).normalize(); this.petto.copy(this.bacino).addScaledVector(this.su, SCHIENA + resp); this.dxB.copy(q2).addScaledVector(this.dir, tw).normalize(); this.dx.copy(q2).addScaledVector(this.dir, -tw).normalize(); this.suB.copy(this.su); this.tors = this.incl = 0;
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1, P = this.piedi[i], u = ((cic / (2 * Math.PI) + (i ? .5 : 0)) % 1 + 1) % 1, st = .6, amp = .29 * KL * this.and; let av, al = 0, tac = 0;
      if (u < st) { av = amp * (1 - 2 * u / st); tac = Math.max(0, u / st - .72) / .28 * .5; } else { const v = (u - st) / (1 - st); av = amp * (-1 + 2 * liscio(v)); al = Math.sin(Math.PI * v) * .085 * KL; tac = .5 * (1 - v) - .22 * Math.max(0, v - .6); }
      a.copy(this.pos).addScaledVector(q2, s * (.105 + (A ? .07 : 0)) * TG).addScaledVector(this.dir, -av - .10 * KL - (A ? die * .05 : 0)); a.y += PUNTA + al * this.and; const k = 1 - Math.exp(-dt * (A ? 14 : 26)); P.punta.lerp(a, k); const fi = .45 + tac * this.and; b.copy(P.punta).addScaledVector(this.dir, Math.cos(fi) * PIEDE).addScaledVector(UP, Math.sin(fi) * PIEDE).addScaledVector(q2, -s * .02 * TG); P.pos.copy(b); P.tipo = 'terra'; P.t = 1; P.aP.copy(P.punta); P.fi = .45;
    } this.assi(); for (let i = 0; i < 2; i++) { const P = this.piedi[i]; this.Gb[i].ginocchio(this.Tb, this.anca(i, _A), P.pos, P.punta, dt, this.Gb[i].nuovo); }
    this.maniLibere(dt); b.copy(this.petto).addScaledVector(this.dir, -1.5).addScaledVector(UP, (A ? .1 : .55) * TG); if (this.meta && !muove) b.copy(this.meta.h.pos); this.sguardo.lerp(b, 1 - Math.exp(-dt * 6));
    if (this.coda?.length && !this.meta && !this.att) { const q = this.coda.shift(), r = this.daCoda(q); if (r) this.ev.rifiuto(r); }
  }
  giraVerso(t, vel) { const x = Math.atan2(this.dir.x, this.dir.z), y = Math.atan2(t.x, t.z); let dl = Math.atan2(Math.sin(y - x), Math.cos(y - x)); const z = x + dl * (1 - Math.exp(-vel)); this.dir.set(Math.sin(z), 0, Math.cos(z)); }
  // posa immediata (cambio vista)
  assesta() {
    usa(this.D);
    for (const x of [...this.B, ...this.Gb]) x.nuovo = true; this.posa = null; this.vP.set(0, 0, 0); this.vB.set(0, 0, 0); this.att = null; this.fila = [];
    if (this.modo === 'parete') {
      this.tVic = 0; const h0 = this.H[0].presa || this.H[1].presa; if (h0) { this.nS.copy(h0.n); this.suS.copy(h0.su); this.w = h0.w; this.dx.copy(h0.w.u); this.su.copy(UP); this.dxB.copy(this.dx); this.suB.copy(UP); this.guardaVicino(); }
      for (const H of this.H) if (!H.presa) H.polso.copy(this.petto).addScaledVector(UP, -.3 * TG); this.polsiSuPrese(); for (let i = 0; i < 3; i++) { this.corpoAppeso(.05, true); this.polsiSuPrese(); }
      for (let i = 0; i < 2; i++) if (!this.piedi[i].fisso) { this.staccaPiede(i); this.piedi[i].punta.copy(this.bacino).addScaledVector(UP, -.7 * KL); }
      this.pianificaPiedi(this.bacino, -1, this.w, true); this.piediInParete(.01, this.w, true); for (let i = 0; i < 3; i++) { this.corpoAppeso(.05, true); this.polsiSuPrese(); } this.piediInParete(.01, this.w, true); for (let i = 0; i < 20; i++) this.maniLibere(.05); this.sguardo.copy(this.petto).addScaledVector(UP, .6).addScaledVector(this.w.n, -.6);
    } else { this.passo = 0; this.and = 0; for (const h of this.H) h.polso.copy(this.pos).setY(this.pos.y + .9 * TG); for (let i = 0; i < 30; i++) this.aggTerra(.05); this.sguardo.copy(this.petto).addScaledVector(this.dir, -1.5).addScaledVector(UP, .55); }
  }
  testa(out) { usa(this.D); return out.copy(this.petto).addScaledVector(this.su, .275 * KT + .055 * this.D.kh); }
}
Object.assign(Arrampicatore.prototype, SLANCI);
