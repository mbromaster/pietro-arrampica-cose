// ARRAMPICATORE: biomeccanica del movimento, fatica, magnesite, piedi, ordini dell'allenatore.
// Principi usati:
//  · a riposo le braccia sono quasi distese (il peso va su ossa e legamenti, non sui muscoli)
//  · prima i piedi, poi le mani: si carica l'appoggio, spingono le gambe, il braccio accompagna
//  · in strapiombo l'anca del lato che allunga ruota verso la parete e si carica la diagonale mano-piede opposti
//  · il baricentro resta vicino alla parete e sopra gli appoggi; senza piedi il corpo oscilla come un pendolo
//  · la mano segue un profilo di velocità a campana, la scapola si alza con il braccio, il tallone si alza se serve
//  · la forza sulle mani viene dall'equilibrio dei momenti tra mani, piedi e baricentro
import * as T from '../lib/three.module.min.js?v=7';
import { distParete, sporgenza, puntoParete, tDaH, pavimentoY } from './mondo.js?v=7';
import { L1, L2, G1, G2 } from './corpo.js?v=7';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0);
const a = V(), b = V(), c = V(), d = V(), e = V(), m = new T.Matrix4();
const n_ = V(), s_ = V(), nn = V(), tp = V(), tb = V(), q1 = V(), q2 = V(), ind = V(), sx_ = V(), oP = V(), oB = V();
const cl = (x, l, h) => Math.max(l, Math.min(h, x)), liscio = t => t * t * (3 - 2 * t);
const campana = t => { t = cl(t, 0, 1); return t * t * t * (10 + t * (6 * t - 15)); };   // minimo strappo: velocità a campana
export const BRACCIO = L1 + L2 - .008, TESO = L1 + L2 - .035, GAMBA = G1 + G2 - .015, PIEDE = .135;

export function quatMano(F, P, out) { c.crossVectors(F, P).normalize(); d.crossVectors(P, c).normalize(); m.makeBasis(c, d, P); return out.setFromRotationMatrix(m); }
const _F = V(), _P = V();
export function posaPresa(h, spalla, lato, doppia, pos, quat) {
  const n = h.n; _F.subVectors(h.pos, spalla); _F.addScaledVector(n, -_F.dot(n)).normalize().multiplyScalar(.75).addScaledVector(h.su, .6);
  _F.addScaledVector(n, -_F.dot(n)).normalize(); _P.copy(n).negate(); quatMano(_F, _P, quat);
  const su = { giuga: .74, tacca: .5, anello: .72, listello: .22, cilindro: .30 }[h.tipo] ?? .25;
  pos.copy(h.pos).addScaledVector(h.su, h.r * su).addScaledVector(n, h.d * ({ svaso: 1, volume: 1, giuga: 1.0, cilindro: .9 }[h.tipo] ?? .8) + .022).addScaledVector(_F, -.112);
  if (doppia) { c.crossVectors(h.su, n); pos.addScaledVector(c, (lato ? 1 : -1) * Math.min(.06, h.r * .62)); }
}
// atterraggio: [tempo, altezza bacino, arretramento, inclinazione del busto (+ indietro)]
const ALTO = [[0, .80, .02, -.1], [.16, .46, .08, -.55], [.42, .26, .22, -.35], [.75, .125, .40, .42], [1.35, .125, .42, .30], [1.75, .26, .26, -.55], [2.15, .52, .10, -.62], [2.75, .945, 0, 0]];
const BASSO = [[0, .88, 0, 0], [.18, .66, .09, -.38], [.65, .945, 0, 0]];

export class Arrampicatore {
  constructor(mondo, eventi) {
    this.mondo = mondo; this.ev = eventi; this.modo = 'terra'; this.pos = V(-3, .32, .3); this.dir = V(1, 0, 0); this.fatica = 1; this.att = null; this.vel = V(); this.passo = 0; this.and = 0; this.meta = null; this.coda = null; this.mossa = null; this.gessoT = null; this.sp = .19; this.an = .09;
    this.H = [0, 1].map(() => ({ presa: null, blocco: false, off: V(), forza: 1, gesso: .6, polso: V(), quat: new T.Quaternion(), pieg: .25, forma: null, t: 0 }));
    this.piedi = [0, 1].map(() => ({ pos: V(), punta: V(), daP: V(), aP: V(), t: 1, dur: .35, tipo: 'terra', presa: null, w: null, eta: 0, fi: .4 }));
    this.petto = V(0, 1.3, 0); this.bacino = V(0, .95, 0); this.vP = V(); this.vB = V(); this.su = V(0, 1, 0); this.dx = V(1, 0, 0); this.suB = V(0, 1, 0); this.dxB = V(1, 0, 0); this.tors = 0; this.incl = 0; this.carico = .2; this.spalle = [V(), V()]; this.nS = V(0, 0, 1); this.suS = V(0, 1, 0);
    this.sguardo = V(); this.via = null; this.valida = true; this.fatto = false; this.tTop = 0; this.tempo = 0; this.tPiano = 0;
  }
  get attaccato() { return !!(this.H[0].presa || this.H[1].presa); }
  // spalla con movimento della scapola: braccio in alto = spalla più alta e più interna
  spalla(i, out = this.spalle[i]) {
    const s = i ? 1 : -1; out.copy(this.petto).addScaledVector(this.dx, s * this.sp).addScaledVector(this.su, .115);
    sx_.subVectors(this.H[i].polso, out); const L = sx_.length() || 1, el = cl(sx_.dot(this.su) / L, 0, 1); return out.addScaledVector(this.su, .045 * el).addScaledVector(this.dx, -s * .014 * el);
  }
  anca(i, out) { return out.copy(this.bacino).addScaledVector(this.dxB, (i ? 1 : -1) * this.an); }

  // ---------------------------------------------------------- PRESE E REGOLE DEL BLOCCO
  neutra(h) { return h.tipo === 'volume' || !!h.zoccolo; }                         // i volumi grigi valgono per tutti
  afferra(i, h) {
    const H = this.H[i]; H.presa = h; H.t = 0; H.gesso = Math.max(0, H.gesso - .04); this.modo = 'parete'; this.vel.set(0, 0, 0); this.ev.presa(i, h);
    const O = this.H[1 - i].presa;
    if (this.via === null) { if (h.start && O && O.start && O.blocco === h.blocco) { this.via = h.blocco; this.valida = true; this.fatto = false; this.tPiano = 0; this.ev.via(h.blocco); } }
    else if (h.blocco !== this.via && !this.neutra(h) && this.valida && !this.fatto) { this.valida = false; this.ev.altroColore(); }
  }
  lascia(i) { const H = this.H[i]; if (!H.presa) return; H.presa = null; H.blocco = false; H.forma = null; this.ev.lascia(i); }
  aTerra() { this.liberaPiedi(); this.via = null; this.valida = true; this.fatto = false; this.tTop = 0; }
  regole(dt) {
    const [A, B] = this.H; if (this.via !== null && this.valida && !this.fatto && A.presa?.top && B.presa?.top && !this.mossa) { this.tTop += dt; if (this.tTop > .8) { this.fatto = true; this.ev.top(this.via); } } else this.tTop = 0;
  }
  // ---------------------------------------------------------- FATICA: forza minima sulle mani = momento del peso / distanza mani-piedi
  calcolaCarico() {
    const w = this.w; let np = 0, qa = 0, nh = 0; a.set(0, 0, 0); b.set(0, 0, 0);
    for (const P of this.piedi) if (P.t >= 1 && (P.tipo === 'presa' || P.tipo === 'terra' || P.tipo === 'muro')) { a.add(P.punta); np++; qa += P.tipo === 'terra' ? 1 : P.tipo === 'muro' ? .55 : P.presa.tipo === 'piede' || P.presa.tipo === 'svaso' ? .85 : 1; }
    for (const H of this.H) if (H.presa) { b.add(H.presa.pos); nh++; }
    if (!nh) return this.carico = 0; if (!np || !w) return this.carico = 1;
    a.multiplyScalar(1 / np); b.multiplyScalar(1 / nh); c.copy(this.bacino).multiplyScalar(.55).addScaledVector(this.petto, .45);
    const xf = a.dot(w.n), xh = b.dot(w.n), xc = c.dot(w.n), h = Math.max(.3, b.y - a.y), mom = Math.max(0, xc - xf) / Math.hypot(xh - xf, h), lat = Math.abs(c.sub(a).dot(w.u)) / h * .5;
    const app = qa / 2; return this.carico = cl(.09 + mom + lat + (1 - app) * .30, .1, 1);
  }
  stanca(dt, k = 1) {
    const F = this.calcolaCarico(), nh = (this.H[0].presa ? 1 : 0) + (this.H[1].presa ? 1 : 0);
    for (let i = 0; i < 2; i++) {
      const H = this.H[i], h = H.presa; if (!h) { H.forza = Math.min(1, H.forza + dt * (this.modo === 'terra' ? .4 : .06)); continue; }
      if (H.blocco && k === 0) continue;
      const g = 1.45 - .75 * Math.min(1, H.gesso * 1.6), incl = h.tipo === 'svaso' ? 1 + Math.max(0, -h.n.y) : 1, cx = F / nh, calo = .138 * h.q * incl * Math.pow(cx, 1.25) * g * this.fatica * (this.preparazione ? this.preparazione(h) : 1);
      H.gesso = Math.max(0, H.gesso - dt * .009 * k); H.t += dt;
      H.forza = calo < .0065 && this.fatica <= 1 ? Math.min(1, H.forza + dt * .012) : H.forza - dt * calo * k;      // su una presa comoda e ben in piedi si recupera
      if (H.forza <= 0) { H.forza = 0; this.ev.scivola(i, h); this.lascia(i); if (this.mossa?.i === i) this.mossa = null; }
    }
  }
  // ---------------------------------------------------------- PIEDI
  muoviPiede(i, tipo, presa, punta) {
    const P = this.piedi[i]; P.daP.copy(P.punta); P.aP.copy(punta); P.tipo = tipo; P.presa = presa; P.t = 0; P.eta = 0; P.dur = .26 + .32 * Math.min(1, P.daP.distanceTo(punta));
  }
  puntaSu(h, out) { return out.copy(h.pos).addScaledVector(h.n, h.tipo === 'piede' ? .02 : Math.min(.035, h.d * .6)).addScaledVector(UP, h.r * (h.tipo === 'svaso' || h.tipo === 'volume' ? .5 : .55) + .018); }
  // sceglie gli appoggi per una posizione del bacino. mano = mano che sta per muoversi (-1 nessuna)
  pianificaPiedi(B, mano, w, tutti) {
    if (w.campus) { for (const P of this.piedi) if (P.tipo !== 'terra' || (this.H[0].presa && this.H[1].presa)) { P.tipo = 'vuoto'; P.presa = null; P.t = 1; P.fisso = false; } this.fila = []; return; }   // campus: solo mani
    const pav = pavimentoY(this.bacino.x, this.bacino.z), C = [[], []], su = this.suS, prese = this.mondo.prese;
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1, P = this.piedi[i]; if (P.fisso) { C[i].push({ h: P.presa, v: -1, x: q1.subVectors(P.punta, B).dot(w.u) }); continue; }
      const idl = s * (mano < 0 ? .17 : mano === i ? .10 : .23); this.anca(i, a);
      if (!this.soloOrdini) for (const h of prese) {
        if (h.w !== w || h === this.H[0].presa || h === this.H[1].presa || (this.via !== null ? h.blocco !== this.via && !this.neutra(h) : h.blocco === null && h.tipo !== 'volume')) continue;
        this.puntaSu(h, q1); b.subVectors(q1, a); const L = b.length(); if (L > GAMBA + .10 || -b.y < .13) continue;
        q2.subVectors(q1, B); const x = q2.dot(w.u), y = -q2.dot(su); if (y < .22 || q2.length() > GAMBA + .12 || h.n.y < -.92) continue;
        let v = Math.abs(x - idl) * 1.15 + Math.abs(y - .66) * .85 + (x * s < -.06 ? .4 : 0) + ({ piede: .03, svaso: .09, volume: .10 }[h.tipo] || 0) - (P.presa === h ? .13 : 0); if (v < .78) C[i].push({ h, v, x });
      }
      C[i].sort((p, r) => p.v - r.v); C[i].length = Math.min(C[i].length, 6); C[i].push({ h: null, v: .8, x: idl });
    }
    let mg = null, mv = 9; for (const l of C[0]) for (const r of C[1]) { if (l.h && l.h === r.h) continue; let v = l.v + r.v + (l.x > r.x - .05 ? .45 : 0) + (r.x - l.x > .95 ? .4 : 0); if (v < mv) { mv = v; mg = [l, r]; } }
    if (!mg) return; const ord = this.piedi[0].punta.y <= this.piedi[1].punta.y ? [0, 1] : [1, 0]; this.fila = [];
    for (const i of ord) {
      const P = this.piedi[i], o = mg[i], s = i ? 1 : -1; if (P.fisso) continue;
      if (o.h) { if (P.presa !== o.h || P.tipo !== 'presa') this.fila.push({ i, tipo: 'presa', h: o.h }); continue; }
      if (P.tipo === 'terra' && this.anca(i, a).y - pav < .97) continue; if (P.tipo === 'presa' && !tutti && P.punta.distanceTo(this.anca(i, a)) < GAMBA) continue;
      this.fila.push({ i, tipo: 'libero', B: B.clone(), altro: !!mg[1 - i].h });
    }
  }
  piedeLibero(i, w, B, altro) {     // nessuna presa: aderenza, bandiera (gamba tesa per l'equilibrio) o gamba nel vuoto
    const s = i ? 1 : -1, an = this.anca(i, a), pav = pavimentoY(an.x, an.z);
    if (an.y - pav < .97) { q1.copy(an).addScaledVector(this.dx, s * .06).addScaledVector(w.n, -.06); q1.y = pav + .035; const o = q2.subVectors(q1, w.o).dot(w.u), f = sporgenza(w, o, pav + .1); const D = q2.dot(w.n) - f; if (D < .1) q1.addScaledVector(w.n, .1 - D); return this.muoviPiede(i, 'terra', null, q1); }
    if (!this.soloOrdini) for (const [lat, giu, tipo] of altro ? [[.36, .66, 'bandiera'], [.2, .58, 'muro']] : [[.17, .6, 'muro'], [.17, .48, 'muro']]) {
      const l = q1.copy(B).addScaledVector(w.u, s * lat).addScaledVector(this.suS, -giu).sub(w.o).dot(w.u); if (l < .1 || l > w.L - .1) continue;
      const Q = puntoParete(w, l, tDaH(w, l, Math.max(pav + .12, q1.y + w.o.y))); if (Q.n.y < (tipo === 'muro' ? -.42 : -.55)) continue; q1.copy(Q.pos).addScaledVector(Q.n, .022); if (q1.distanceTo(an) > GAMBA + .06 || q1.distanceTo(an) < .3) continue; return this.muoviPiede(i, tipo, null, q1);
    }
    const P = this.piedi[i]; P.tipo = 'vuoto'; P.presa = null; P.t = 1; P.eta = 0;
  }
  piediInParete(dt, w, subito, auto = true) {
    this.tPiano -= dt; const F = this.fila || (this.fila = []), fermo = this.piedi.every(p => p.t >= 1);
    // avvia il prossimo passo: un piede alla volta, l'altro sostiene
    if (F.length && (fermo || subito)) for (let g = subito ? 2 : 1; g-- && F.length;) { const f = F.shift(); if (this.piedi[f.i].fisso) continue; f.h ? this.muoviPiede(f.i, 'presa', f.h, this.puntaSu(f.h, q1)) : this.piedeLibero(f.i, w, f.B, f.altro); if (subito) { const P = this.piedi[f.i]; P.t = 1; P.punta.copy(P.aP); } }
    for (let i = 0; i < 2; i++) {
      const P = this.piedi[i], s = i ? 1 : -1; P.eta += dt; this.anca(i, a);
      if (P.tipo === 'vuoto') {                            // la gamba pende dal bacino con inerzia propria
        const k = subito ? 1 : 1 - Math.exp(-dt * 6.5); c.copy(this.bacino).addScaledVector(this.dxB, s * .10).addScaledVector(UP, -.80).addScaledVector(this.vB, -.10).addScaledVector(w.n, .03 + .02 * Math.sin(this.tempo * 1.7 + i * 2)); P.pos.lerp(c, k); c.addScaledVector(w.n, -.06).addScaledVector(UP, -.105); P.punta.lerp(c, k);
        for (const v of this.mondo.pareti) { const D = distParete(v, P.pos, b); if (D < .07) { P.pos.addScaledVector(b, .07 - D); P.punta.addScaledVector(b, .07 - D); } } const pv = pavimentoY(P.pos.x, P.pos.z); if (P.pos.y < pv + .09) P.pos.y = pv + .09; if (P.punta.y < pv + .03) P.punta.y = pv + .03;
        if (auto && P.eta > .5 && !this.mossa && this.tPiano < 0) { this.pianificaPiedi(this.bacino, -1, w, true); this.tPiano = .6; } continue;
      }
      if (P.t < 1) { P.t = Math.min(1, P.t + dt / P.dur); const k = campana(P.t), L = P.daP.distanceTo(P.aP); P.punta.lerpVectors(P.daP, P.aP, k).addScaledVector(w.n, Math.sin(Math.PI * Math.min(1, P.t * 1.08)) * (.045 + .09 * Math.min(1, L))); if (P.t >= 1) { P.punta.copy(P.aP); this.ev.piede(P.tipo); } }
      // caviglia: il piede poggia di punta, il tallone si alza se la gamba è tesa e scende in aderenza
      const terra = P.tipo === 'terra', base = terra ? .45 : P.tipo === 'muro' || P.tipo === 'bandiera' ? .08 : .34, est = this.tors * .65;
      q2.copy(w.n).multiplyScalar(Math.cos(est)).addScaledVector(w.u, terra ? s * -.12 : Math.sin(est) - s * .22).normalize(); let fi = base;
      for (let g = 0; g < 5; g++) { P.nx = P.nx || V(); P.nx.copy(P.punta).addScaledVector(q2, Math.cos(fi) * PIEDE).addScaledVector(UP, Math.sin(fi) * PIEDE); if (P.nx.distanceTo(a) <= GAMBA || fi > 1.1) break; fi += .2; }
      P.fi += (fi - P.fi) * (subito ? 1 : 1 - Math.exp(-dt * 16)); q1.copy(P.punta).addScaledVector(q2, Math.cos(P.fi) * PIEDE).addScaledVector(UP, Math.sin(P.fi) * PIEDE);
      for (const v of this.mondo.pareti) { const D = distParete(v, q1, b); if (D < .05) q1.addScaledVector(b, .05 - D); } P.pos.lerp(q1, subito ? 1 : 1 - Math.exp(-dt * 30));
      const L = P.pos.distanceTo(a), stacca = L > GAMBA + .03 || (P.t >= 1 && L < .16);
      if (P.t >= 1 && stacca) { if (P.fisso) { P.fisso = false; this.ev.piedeStaccato(i); } P.presa = null; P.tipo = 'vuoto'; P.eta = .2; P.t = 1; this.tPiano = Math.min(this.tPiano, .05); }
    }
    // migliora gli appoggi quando il corpo è fermo
    if (auto && !this.mossa && !F.length && this.tPiano < 0 && this.piedi.every(p => p.t >= 1)) { this.tPiano = .7; const male = this.piedi.some(p => !p.fisso && (p.tipo !== 'presa' || p.punta.distanceTo(this.anca(p === this.piedi[1] ? 1 : 0, a)) < .36)); if (male && (this.via !== null || w.campus || this.piedi.every(p => p.tipo !== 'terra'))) this.pianificaPiedi(this.bacino, -1, w); }
  }

  // ---------------------------------------------------------- CORPO: dove devono stare petto e bacino
  corpoAppeso(dt, subito, testa) {
    const A = this.H, M = this.mossa, fase = M ? M.fase : -1, W = []; let w = null, nMani = 0; n_.set(0, 0, 0); s_.set(0, 0, 0);
    for (let i = 0; i < 2; i++) { const h = A[i].presa; if (h) { n_.add(h.n); s_.add(h.su); w = w || h.w; nMani++; } if (M && M.i === i && (fase === 3 || !w)) { const f = fase === 3 ? .2 + campana(M.t / M.dur) : .01; n_.addScaledVector(M.h.n, f); s_.addScaledVector(M.h.su, f); w = w || M.h.w; } }
    if (!w) return null; this.w = w; const k = subito ? 1 : 1 - Math.exp(-dt * 5); this.nS.lerp(n_.normalize(), k).normalize(); this.suS.lerp(s_.normalize(), k).normalize();
    const n = this.nS, strap = Math.max(0, -n.y), plac = Math.max(0, n.y), cont = this.piedi.filter(p => p.t >= 1 && p.tipo !== 'vuoto' && p.tipo !== 'bandiera').length, terra = this.piedi.some(p => p.tipo === 'terra');
    // --- orientamento: inclinazione laterale verso la mano alta, torsione del lato che allunga
    let tT = this.tors * .55, iT = 0; const rag = M && fase >= 2, forzaT = cl(.16 + 1.15 * strap - 1.2 * plac, 0, 1);
    if (rag) tT = (M.i ? 1 : -1) * forzaT * (M.lancio ? .25 : 1); else if (testa) tT = 0;
    q1.copy(M && fase === 3 && M.P ? M.P : A[1].polso); q2.copy(A[0].polso); if (M && M.i === 0 && fase === 3 && M.P) { q2.copy(M.P); q1.copy(A[1].polso); }
    if ((A[0].presa || (M && M.i === 0)) && (A[1].presa || (M && M.i === 1))) { ind.subVectors(q1, q2); iT = cl(.42 * Math.atan2(ind.dot(this.suS), Math.max(.4, Math.abs(ind.dot(w.u)))), -.42, .42); } else if (nMani === 1) iT = A[1].presa ? .16 : -.16;
    if (subito) { this.tors = tT; this.incl = iT; } else { this.tors += (tT - this.tors) * (1 - Math.exp(-dt * (M?.lancio ? 9 : 5))); this.incl += (iT - this.incl) * (1 - Math.exp(-dt * 6)); }
    const mix = cont ? .30 + .45 * strap : .08 + .10 * strap; nn.copy(w.n).lerp(n, .6).normalize();
    ind.copy(UP).multiplyScalar(1 - mix).addScaledVector(this.suS, mix).normalize(); c.copy(w.u).addScaledVector(ind, -w.u.dot(ind)).normalize(); d.crossVectors(c, ind).normalize(); // c = destra, ind = su, d = dietro
    const ruota = (S, D, y, r) => { a.copy(c).multiplyScalar(Math.cos(r)).addScaledVector(ind, Math.sin(r)); b.copy(ind).multiplyScalar(Math.cos(r)).addScaledVector(c, -Math.sin(r)); S.copy(b); D.copy(a).multiplyScalar(Math.cos(y)).addScaledVector(d, -Math.sin(y)); D.addScaledVector(S, -D.dot(S)).normalize(); };
    ruota(this.su, this.dx, this.tors * .5, this.incl); ruota(this.suB, this.dxB, this.tors * 1.0, -this.incl * .35);
    const su = this.su, dx = this.dx, pav = pavimentoY(this.bacino.x, this.bacino.z);

    // --- petto
    if (testa) { tp.copy(testa).addScaledVector(su, -.33); }
    else {
      tp.set(0, 0, 0); let tot = 0; const ys = [0, 1].map(i => A[i].presa ? A[i].polso.dot(su) : -9), diff = cl((ys[1] - ys[0]) * 1.6, -.35, .35);
      for (let i = 0; i < 2; i++) if (A[i].presa) { const s = i ? 1 : -1, pw = nMani === 2 ? .5 + (i ? diff : -diff) : 1; q1.copy(A[i].polso).addScaledVector(su, -TESO + .02 - .115).addScaledVector(dx, -s * (nMani === 2 ? this.sp : .07)); tp.addScaledVector(q1, pw); tot += pw; }
      if (tot) tp.multiplyScalar(1 / tot); else tp.copy(this.pos).addScaledVector(UP, 1.29);
      if (M && fase === 2) { const f = liscio(cl(M.t / M.dur2, 0, 1)); if (M.lancio) tp.addScaledVector(UP, -.10 * f).addScaledVector(nn, .05 * f); else if (nMani) { const P = this.piedi[M.i]; tp.addScaledVector(w.u, cl(q1.subVectors(P.punta, tp).dot(w.u), -.2, .2) * .4 * f); tp.addScaledVector(su, .06 * f); } }
      // distanza dalla parete
      const D = distParete(w, tp, b), Do = .27 - .03 * strap + .10 * plac; if (Math.abs(D) < 1) tp.addScaledVector(b, (Do - D) * (D < Do ? 1 : .7));
      if (terra) tp.y = Math.max(tp.y, pav + (nMani === 2 ? .98 : 1.12));
    }
    // --- bacino: sotto il petto, vicino alla parete, sopra gli appoggi
    const colloca = () => {
      tb.copy(tp).addScaledVector(this.suB, -.35); let x = 0, nx = 0; for (let i = 0; i < 2; i++) { const P = this.piedi[i]; if (P.t >= 1 && P.tipo !== 'vuoto' && P.tipo !== 'bandiera') { const pw = M && fase >= 2 && M.i === i ? 1.6 : 1; x += q1.subVectors(P.punta, tb).dot(w.u) * pw; nx += pw; } }
      if (nx) tb.addScaledVector(w.u, cl(x / nx * .5, -.12, .12)); const D = distParete(w, tb, b), Do = cont ? .165 + .16 * plac : .24; if (Math.abs(D) < 1.2) tb.addScaledVector(b, cl(Do - D, -.13, .3)); tb.y += Math.sin(this.tempo * 1.7) * .004;
    };
    colloca();
    // --- vincoli anatomici: lunghezza di braccia, gambe e colonna, spazio dalla parete
    const f3 = M && fase === 3 ? campana(cl((M.t / M.dur) * (M.lancio ? 1.45 : 1.3), 0, 1)) : 0;
    const vincoli = (P, B, giri, molle) => {
      const op = this.petto, ob = this.bacino; this.petto = P; this.bacino = B;
      for (let g = 0; g < giri; g++) {
        for (let i = 0; i < 2; i++) { const F = this.piedi[i]; if (F.t < 1 || F.tipo === 'vuoto' || F.tipo === 'bandiera') continue; this.anca(i, a); b.subVectors(F.punta, a); const L = b.length(), mx = GAMBA + .085; if (L > mx) { b.multiplyScalar((L - mx) / L); B.add(b); if (!testa) P.addScaledVector(b, .8); } else if (L < .34) { b.multiplyScalar((L - .34) / Math.max(.05, L) * .6); B.add(b); } }
        if (!testa) for (let i = 0; i < 2; i++) {
          const mv = M && M.i === i && fase === 3; if (!A[i].presa && !mv) continue; if (mv && !M.P) continue; const W = mv ? M.P : A[i].polso; this.spalla(i, a); b.subVectors(W, a); const L = b.length(); let mx = BRACCIO; if (mv) { mx = Math.max(BRACCIO - .015, M.l0 + (BRACCIO - .015 - M.l0) * f3); }
          if (L > mx) { b.multiplyScalar((L - mx) / L); P.add(b); B.addScaledVector(b, .75); } else if (L < .2 && !mv) { b.multiplyScalar((L - .2) / Math.max(.05, L)); P.add(b); }
        }
        a.subVectors(B, P); const L = a.length() || 1; a.multiplyScalar(1 / L); const co = -a.dot(su); if (co < .80) a.addScaledVector(su, -(.80 - co) * 1.3).normalize(); q1.copy(P).addScaledVector(a, .35); if (testa) B.copy(q1); else { q2.subVectors(q1, B).multiplyScalar(.5); B.add(q2); P.sub(q2); }
        for (const v of this.mondo.pareti) { let D = distParete(v, B, b); if (D < .145) B.addScaledVector(b, .145 - D); if (!testa) { D = distParete(v, P, b); if (D < .185) P.addScaledVector(b, .185 - D); } }
        const pv = pavimentoY(B.x, B.z); if (B.y < pv + .17) B.y = pv + .17;
      }
      this.petto = op; this.bacino = ob;
    };
    vincoli(tp, tb, 7);
    // --- dinamica: molla smorzata; senza piedi il bacino oscilla come un pendolo
    if (subito || testa) { if (subito) { this.petto.copy(tp); this.bacino.copy(tb); } else { this.petto.lerp(tp, 1 - Math.exp(-dt * 20)); this.bacino.lerp(tb, 1 - Math.exp(-dt * 11)); } this.vP.set(0, 0, 0); this.vB.set(0, 0, 0); vincoli(this.petto, this.bacino, 2); return w; }
    const pass = Math.max(1, Math.ceil(dt / .012)), h = dt / pass, libero = !cont && !(M && fase === 3), rap = M && fase === 3 ? (M.lancio ? 15 : 8.5) : 6.5;
    for (let g = 0; g < pass; g++) {
      oP.copy(this.petto); oB.copy(this.bacino); const oP1 = libero ? 5.2 : rap, zP = libero ? .55 : .95, oB1 = libero ? 3.5 : rap * .95, zB = libero ? .2 : .92;
      this.vP.addScaledVector(q1.subVectors(tp, this.petto), oP1 * oP1 * h).multiplyScalar(Math.max(0, 1 - 2 * zP * oP1 * h)); this.vB.addScaledVector(q1.subVectors(tb, this.bacino), oB1 * oB1 * h).multiplyScalar(Math.max(0, 1 - 2 * zB * oB1 * h));
      this.petto.addScaledVector(this.vP, h); this.bacino.addScaledVector(this.vB, h); vincoli(this.petto, this.bacino, 3);
      const vm = (M?.lancio && fase === 3 ? 4.2 : libero ? 3.2 : 2.3) * h; for (const [x, o] of [[this.petto, oP], [this.bacino, oB]]) { q1.subVectors(x, o); if (q1.length() > vm) x.copy(o).addScaledVector(q1.normalize(), vm); }   // nessuno scatto innaturale
      for (let i = 0; i < 2; i++) if (A[i].presa) { this.spalla(i, a); b.subVectors(A[i].polso, a); const L = b.length(); if (L > BRACCIO) { b.multiplyScalar((L - BRACCIO) / L); this.petto.add(b); this.bacino.addScaledVector(b, .8); } }
      this.vP.subVectors(this.petto, oP).multiplyScalar(1 / h).clampLength(0, 4.5); this.vB.subVectors(this.bacino, oB).multiplyScalar(1 / h).clampLength(0, 4.5);
    }
    return w;
  }
  polsiSuPrese(dt) { const dop = this.H[0].presa && this.H[0].presa === this.H[1].presa; for (let i = 0; i < 2; i++) { const H = this.H[i]; if (H.presa) { this.spalla(i, e); posaPresa(H.presa, e, i, dop, dt ? q1 : H.polso, dt ? this._q || (this._q = new T.Quaternion()) : H.quat); if (dt) { const k = 1 - Math.exp(-dt * 24); H.polso.lerp(q1, k); H.quat.slerp(this._q, k); } H.forma = H.presa.tipo; } } }

  // ---------------------------------------------------------- VISTA ALLENATORE: ordini
  ordina(i, h) { // risposta: null = ok, altrimenti motivo
    if (this.modo === 'aria' || this.att) return 'attendi'; if (this.mossa || this.meta) { (this.coda = this.coda || []).push({ i, h }); if (this.coda.length > 3) this.coda.shift(); return null; }
    if (this.modo === 'terra') {
      if (h.pos.y > .32 + 2.3) return 'alta'; const st = this.meta = { p: V().copy(h.pos), i, h, w: h.w };
      c.subVectors(st.p, h.w.o); const s = cl(c.dot(h.w.u) + (i ? -.16 : .16), .3, h.w.L - .3), f = Math.max(sporgenza(h.w, s, .9), sporgenza(h.w, s, h.pos.y < 2.2 ? 1.75 : 1.9)); st.p.copy(h.w.o).addScaledVector(h.w.u, s).addScaledVector(h.w.n, f + .36); st.p.y = pavimentoY(st.p.x, st.p.z); return null;
    }
    if (this.H[i].presa === h) return null; const O = this.H[1 - i].presa, dist = h.pos.distanceTo(O ? O.pos : this.petto), stat = O ? 1.14 : .62, mx = O ? 1.55 : .95;
    if (dist > mx) return 'lontana';
    const lancio = dist > stat, pr = lancio ? Math.max(.12, 1 - (dist - stat) / (mx - stat) * (.45 + .3 * h.q)) * (.55 + .45 * (O ? this.H[1 - i].forza : this.H[i].forza)) * (.8 + .2 * Math.min(1, this.H[i].gesso * 2)) * (.55 + .45 * (this.potenza ?? 1)) : 1;
    this.inizia(i, h, lancio, Math.random() < pr); return null;
  }
  // fasi: 0 guarda la presa · 1 sistema i piedi · 2 carica · 3 raggiungi
  inizia(i, h, lancio, riesce, svelta) {
    const H = this.H[i], L = H.polso.distanceTo(h.pos); this.gessoT = null; this.fila = [];
    this.mossa = { i, h, lancio, riesce, fase: svelta ? 3 : 0, t: 0, dur0: .16, dur2: lancio ? .46 : .24, dur: lancio ? .46 : .42 + .34 * Math.min(1.2, L), da: H.polso.clone(), dq: H.quat.clone(), P: V(), Q: new T.Quaternion() }; this.modo = 'parete'; if (svelta) this.bersaglio();
  }
  bersaglio() { const M = this.mossa; this.spalla(M.i, e); M.l0 = M.l0 ?? -1; posaPresa(M.h, e, M.i, this.H[1 - M.i].presa === M.h, M.P, M.Q); if (M.l0 < 0) M.l0 = this.spalla(M.i, e).distanceTo(M.P); }
  prendiGesso() {
    if (this.modo === 'aria' || this.mossa || this.meta || this.att) return false; if (this.modo === 'parete' && !(this.H[0].presa && this.H[1].presa)) { const l = this.H[0].presa ? 1 : 0; this.gessoT = { t: 0, mani: [l] }; return true; }
    const l = this.modo === 'terra' ? [0, 1] : [this.H[0].forza < this.H[1].forza ? 0 : 1]; if (this.modo === 'parete') { this.gessoT = { t: 0, mani: l, torna: this.H[l[0]].presa }; this.lascia(l[0]); } else this.gessoT = { t: 0, mani: l }; return true;
  }
  ordinaPiede(i, h) {
    if (h.campus) return 'solo_mani';
    if (this.modo !== 'parete' || !this.attaccato) return 'prima_mani'; if (h.w !== this.w) return 'piede_lontano';
    const P = this.piedi[i], O = this.piedi[1 - i]; if (this.H.some(m => m.presa === h) || (O.presa === h && O.tipo === 'presa')) return 'occupata'; if (P.presa === h && P.fisso) return null;
    const p = this.puntaSu(h, V()), L = p.distanceTo(this.anca(i, a)); if (h.pos.y > this.bacino.y + .12) return 'piede_alto'; if (L > GAMBA + .2 || L < .15) return 'piede_lontano';
    this.fila = (this.fila || []).filter(f => f.i !== i); this.muoviPiede(i, 'presa', h, p); P.fisso = true;
    if (this.via !== null && h.blocco !== this.via && !this.neutra(h) && this.valida && !this.fatto) { this.valida = false; this.ev.altroColore(); } return null;
  }
  liberaPiedi() { for (const p of this.piedi) p.fisso = false; this.fila = []; }
  cadi() {
    this.liberaPiedi(); this.lascia(0); this.lascia(1); this.mossa = this.coda = this.meta = this.gessoT = null;
    if (this.modo === 'parete') { this.modo = 'aria'; this.vel.copy(this.vB).multiplyScalar(.6); if (this.w) this.vel.addScaledVector(this.w.n, .5); this.tA = 0; this.yA = this.bacino.y; }
  }

  // ---------------------------------------------------------- CICLO IN VISTA ALLENATORE
  aggiornaAllenatore(dt, g) {
    this.tempo += dt; const H = this.H;
    if (this.modo === 'terra') return this.aggTerra(dt); if (this.modo === 'aria') return this.aggAria(dt, g);
    const M = this.mossa;
    if (M) {
      M.t += dt; const q = M.t;
      if (M.fase === 0 && q > M.dur0) {             // prepara i piedi per dove arriverà il bacino
        M.fase = 1; M.t = 0; const O = H[1 - M.i].presa, w = O ? O.w : M.h.w;
        if (O && O.w === M.h.w) { tp.copy(O.pos).lerp(M.h.pos, .5); const alza = tp.dot(this.suS) - (H[M.i].presa ? q1.copy(O.pos).lerp(H[M.i].presa.pos, .5).dot(this.suS) : tp.dot(this.suS)); q2.copy(this.bacino).addScaledVector(this.suS, cl(alza * .75, -.1, .34)).addScaledVector(w.u, cl(q1.subVectors(tp, this.bacino).dot(w.u) * .7, -.3, .3)); if (this.via !== null || this.piedi.every(p => p.tipo !== 'terra')) this.pianificaPiedi(q2.clone(), M.i, w); }
      } else if (M.fase === 1 && ((!this.fila?.length && this.piedi.every(p => p.t >= 1)) || M.t > 1.7)) { M.fase = 2; M.t = 0; this.fila = []; }
      else if (M.fase === 2 && M.t > M.dur2) { M.fase = 3; M.t = 0; if (H[M.i].presa) this.lascia(M.i); M.da.copy(H[M.i].polso); M.dq.copy(H[M.i].quat); this.bersaglio(); if (M.lancio) { q1.subVectors(M.h.pos, this.petto).setLength(1.5); this.vP.add(q1); this.vB.addScaledVector(q1, 1.1); } }
      else if (M.fase === 3) {
        this.bersaglio(); const t = Math.min(1, M.t / M.dur), k = campana((t - (M.lancio ? .28 : .1)) / (M.lancio ? .72 : .9)), P = M.P; // prima si muove il corpo, poi la mano
        H[M.i].polso.lerpVectors(M.da, P, k).addScaledVector(M.h.n, Math.sin(Math.PI * k) * (.05 + .10 * Math.min(1, M.da.distanceTo(P)))); H[M.i].quat.slerpQuaternions(M.dq, M.Q, Math.min(1, k * 1.25)); H[M.i].forma = k > .55 ? 'pronta' : null; H[M.i].pieg = .22;
        this.spalla(M.i, a); b.subVectors(H[M.i].polso, a); if (b.length() > BRACCIO) H[M.i].polso.copy(a).addScaledVector(b.normalize(), BRACCIO);
        const dist = H[M.i].polso.distanceTo(P); if (t >= 1 && (dist < .05 || M.t > M.dur + .8)) { this.mossa = null; if (dist > .16 && M.riesce && !M.svelta) M.riesce = dist < .3; if (M.riesce) { this.afferra(M.i, M.h); this.tPiano = .15; if (M.lancio) { if (Math.max(0, -this.nS.y) > .18) { for (const p of this.piedi) if (!p.fisso) { p.tipo = 'vuoto'; p.presa = null; p.eta = -.45; } this.tPiano = .9; this.vB.addScaledVector(this.w.n, .9); } } } else { this.ev.scivola(M.i); this.cadi(); return; } }
      }
    } else if (this.coda?.length) { const q = this.coda.shift(), r = this.ordina(q.i, q.h); if (r) { this.coda = null; this.ev.rifiuto(r); } }
    if (!this.attaccato && !this.mossa) { this.cadi(); return; }
    const w = this.corpoAppeso(dt); if (!w) return; this.polsiSuPrese(dt); this.piediInParete(dt, w); this.maniLibere(dt);
    // sguardo: prima l'appoggio del piede che si muove, poi la presa
    const pm = this.piedi.find(p => p.t < .75 && p.tipo !== 'vuoto'); if (pm && !(this.mossa && this.mossa.fase !== 1)) b.copy(pm.aP); else if (this.mossa) b.copy(this.mossa.h.pos); else b.copy(this.petto).addScaledVector(this.su, .85).addScaledVector(w.n, -.5).addScaledVector(w.u, .25 * Math.sin(this.tempo * .5));
    this.sguardo.lerp(b, 1 - Math.exp(-dt * 6)); this.pos.set(this.bacino.x, 0, this.bacino.z);
  }
  manoLibera(i, dt) { const H = this.H[i]; H.forma = null; this.spalla(i, a); _F.subVectors(H.polso, a).normalize(); _P.copy(this.dx).multiplyScalar(i ? -1 : 1); _P.addScaledVector(_F, -_P.dot(_F)); if (_P.lengthSq() < .05) { _P.crossVectors(this.dx, this.su).negate(); _P.addScaledVector(_F, -_P.dot(_F)); } _P.normalize(); this._q = this._q || new T.Quaternion(); quatMano(_F, _P, this._q); H.quat.slerp(this._q, 1 - Math.exp(-dt * 12)); H.pieg += (.3 - H.pieg) * Math.min(1, dt * 8); }
  maniLibere(dt) {
    const Gs = this.gessoT; if (Gs) { Gs.t += dt; if (Gs.t > .6 && !Gs.fatto) { Gs.fatto = true; for (const i of Gs.mani) { this.H[i].gesso = 1; this.ev.gesso(i, this.H[i].polso); } } if (Gs.t > 1.05) { this.gessoT = null; if (Gs.torna && this.modo === 'parete') { this.inizia(Gs.mani[0], Gs.torna, false, true, true); } } }
    const die = e.crossVectors(this.dx, this.su), terra = this.modo === 'terra', cad = this.att ? 1 : 0;
    for (let i = 0; i < 2; i++) {
      const H = this.H[i]; if (H.presa || (this.mossa && this.mossa.i === i && this.mossa.fase === 3)) continue; const s = i ? 1 : -1, g = this.gessoT && this.gessoT.mani.includes(i) && this.gessoT.t < .85;
      if (g) a.copy(this.bacino).addScaledVector(this.dxB, s * .06).addScaledVector(die, .19).addScaledVector(this.su, .13 + .02 * Math.sin(this.tempo * 16));
      else if (cad) a.copy(this.petto).addScaledVector(this.dx, s * .20).addScaledVector(die, -.34).addScaledVector(this.su, -.10);            // braccia davanti: mai appoggiare le mani dietro cadendo
      else { const osc = Math.sin(this.passo + (i ? 0 : Math.PI)) * this.and; a.copy(this.petto).addScaledVector(this.dx, s * (this.sp + .055)).addScaledVector(UP, -.375 + .035 * Math.abs(osc)).addScaledVector(die, terra ? -.05 - .17 * osc : .03); }
      H.polso.lerp(a, 1 - Math.exp(-dt * (g || cad ? 10 : terra ? 16 : 6))); this.spalla(i, a); b.subVectors(H.polso, a); if (b.length() > BRACCIO) H.polso.copy(a).addScaledVector(b.normalize(), BRACCIO); this.manoLibera(i, dt);
    }
  }
  aggAria(dt, g) {      // caduta controllata: busto eretto, gambe semi piegate e larghe quanto le spalle, braccia davanti
    this.tA += dt; this.vel.y = Math.max(-g.vmax, this.vel.y - g.g * dt); this.petto.addScaledVector(this.vel, dt); for (const v of this.mondo.pareti) { const D = distParete(v, this.petto, b); if (D < .32) this.petto.addScaledVector(b, .32 - D); }
    const f = this.w.n, k0 = 1 - Math.exp(-dt * 5); this.su.lerp(UP, k0).normalize(); q1.copy(this.w.u); this.dx.lerp(q1, k0); this.dx.addScaledVector(this.su, -this.dx.dot(this.su)).normalize(); this.suB.copy(this.su); this.dxB.copy(this.dx); this.tors *= 1 - k0;
    a.copy(this.petto).addScaledVector(this.su, -.35); this.bacino.lerp(a, 1 - Math.exp(-dt * 10)); b.subVectors(this.bacino, this.petto).setLength(.35); this.bacino.copy(this.petto).add(b);
    const pav = pavimentoY(this.bacino.x, this.bacino.z), vicino = cl(1.4 - (this.bacino.y - pav), 0, 1);
    for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, P = this.piedi[i], k = 1 - Math.exp(-dt * 9), H = this.H[i]; a.copy(this.petto).addScaledVector(this.dx, s * (.36 - .1 * vicino)).addScaledVector(UP, .16 - .2 * vicino).addScaledVector(f, -.26); H.polso.lerp(a, k); this.manoLibera(i, dt); a.copy(this.bacino).addScaledVector(this.dx, s * .17).addScaledVector(UP, -.74).addScaledVector(f, -.10); if (a.y < pav + .09) a.y = pav + .09; P.pos.lerp(a, k); a.addScaledVector(f, -.11).addScaledVector(UP, -.055 + .04 * vicino); P.punta.lerp(a, k); P.tipo = 'vuoto'; P.presa = null; }
    this.sguardo.lerp(a.copy(this.petto).addScaledVector(f, -1.2).addScaledVector(UP, -.75), 1 - Math.exp(-dt * 6));
    if (this.bacino.y < pav + .80) { const alto = this.yA - (pav + .8) > .75; this.modo = 'terra'; this.pos.set(this.bacino.x, pav, this.bacino.z).addScaledVector(f, -.02); this.dir.copy(f); this.att = { t: 0, k: alto ? ALTO : BASSO }; this.passo = 0; this.and = 0; for (const p of this.piedi) { p.tipo = 'terra'; p.t = 1; } this.ev.atterra(Math.min(1, -this.vel.y / 3)); this.aTerra(); }
  }
  aggTerra(dt) {
    const V0 = 1.02; let muove = false, h = .945, die = 0, inc = 0; const A = this.att;
    if (A) { A.t += dt; const K = A.k; let j = 0; while (j < K.length - 2 && A.t > K[j + 1][0]) j++; const f = liscio(cl((A.t - K[j][0]) / (K[j + 1][0] - K[j][0]), 0, 1)); h = K[j][1] + (K[j + 1][1] - K[j][1]) * f; die = K[j][2] + (K[j + 1][2] - K[j][2]) * f; inc = K[j][3] + (K[j + 1][3] - K[j][3]) * f; if (A.t > K[K.length - 1][0]) this.att = null; }
    if (this.meta && !this.att) {
      a.subVectors(this.meta.p, this.pos).setY(0); const L = a.length();
      if (L > .05) { a.normalize(); this.pos.addScaledVector(a, Math.min(L, V0 * dt * Math.max(.35, this.and))); muove = true; q1.copy(L > .4 ? a.negate() : this.meta.w.n); this.giraVerso(q1, dt * (L > .4 ? 5.5 : 7)); this.passo += dt * 6.4; const f = Math.floor(this.passo / Math.PI); if (f !== this.uf) { this.uf = f; this.ev.passo(); } }
      else { this.giraVerso(this.meta.w.n, dt * 7); if (this.dir.dot(this.meta.w.n) > .985 && this.and < .15) { const q = this.meta; this.meta = null; this.w = q.w; this.nS.copy(q.h.n); this.suS.copy(q.h.su); this.vP.set(0, 0, 0); this.vB.set(0, 0, 0); this.tors = this.incl = 0; for (const p of this.piedi) { p.aP.copy(p.punta); p.t = 1; p.tipo = 'terra'; p.presa = null; p.eta = 0; } this.inizia(q.i, q.h, false, true); this.mossa.fase = 2; this.mossa.dur2 = .12; return; } }
    }
    const L0 = this.libero; if (L0 && !this.meta) { // prima persona al computer: il corpo segue lo sguardo e i tasti
      this.giraVerso(q1.set(Math.sin(L0.yaw), 0, Math.cos(L0.yaw)), dt * 9); if (L0.muove && !this.att) { muove = true; this.passo += dt * 7.6; const f = Math.floor(this.passo / Math.PI); if (f !== this.uf) { this.uf = f; this.ev.passo(); } } }
    this.and += ((muove ? 1 : 0) - this.and) * Math.min(1, dt * 6); const py = pavimentoY(this.pos.x, this.pos.z, L0 ? this.pos.y : 0); this.pos.y += (py - this.pos.y) * Math.min(1, dt * 10);
    // cammino: appoggio 60%, volo 40%; bacino e spalle ruotano in senso opposto
    const cic = this.passo, tw = Math.sin(cic) * .10 * this.and, resp = Math.sin(this.tempo * 1.7) * .004; this.dx.crossVectors(UP, this.dir).normalize(); q2.copy(this.dx);
    this.bacino.copy(this.pos).addScaledVector(this.dir, die + .012 * this.and); this.bacino.y += h - .035 * this.and + .016 * this.and * Math.cos(cic * 2); this.bacino.addScaledVector(q2, Math.sin(cic) * .018 * this.and);
    this.su.copy(UP).multiplyScalar(Math.cos(inc)).addScaledVector(this.dir, Math.sin(inc) - .03 * this.and).normalize(); this.petto.copy(this.bacino).addScaledVector(this.su, .35 + resp); this.dxB.copy(q2).addScaledVector(this.dir, tw).normalize(); this.dx.copy(q2).addScaledVector(this.dir, -tw).normalize(); this.suB.copy(this.su); this.tors = this.incl = 0;
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1, P = this.piedi[i], u = ((cic / (2 * Math.PI) + (i ? .5 : 0)) % 1 + 1) % 1, st = .6, amp = .29 * this.and; let av, al = 0, tac = 0;
      if (u < st) { av = amp * (1 - 2 * u / st); tac = Math.max(0, u / st - .72) / .28 * .5; } else { const v = (u - st) / (1 - st); av = amp * (-1 + 2 * liscio(v)); al = Math.sin(Math.PI * v) * .085; tac = .5 * (1 - v) - .22 * Math.max(0, v - .6); }
      a.copy(this.pos).addScaledVector(q2, s * (.105 + (A ? .07 : 0))).addScaledVector(this.dir, -av - .10 - (A ? die * .05 : 0)); a.y += .035 + al * this.and; const k = 1 - Math.exp(-dt * (A ? 14 : 26)); P.punta.lerp(a, k); const fi = .45 + tac * this.and; b.copy(P.punta).addScaledVector(this.dir, Math.cos(fi) * PIEDE).addScaledVector(UP, Math.sin(fi) * PIEDE).addScaledVector(q2, -s * .02); P.pos.copy(b); P.tipo = 'terra'; P.t = 1; P.aP.copy(P.punta); P.fi = .45;
    }
    this.maniLibere(dt); b.copy(this.petto).addScaledVector(this.dir, -1.5).addScaledVector(UP, A ? .1 : .55); if (this.meta && !muove) b.copy(this.meta.h.pos); this.sguardo.lerp(b, 1 - Math.exp(-dt * 6));
    if (this.coda?.length && !this.meta && !this.att) { const q = this.coda.shift(), r = this.ordina(q.i, q.h); if (r) this.ev.rifiuto(r); }
  }
  giraVerso(t, vel) { const x = Math.atan2(this.dir.x, this.dir.z), y = Math.atan2(t.x, t.z); let dl = Math.atan2(Math.sin(y - x), Math.cos(y - x)); const z = x + dl * (1 - Math.exp(-vel)); this.dir.set(Math.sin(z), 0, Math.cos(z)); }
  // posa immediata (cambio vista)
  assesta() {
    this.vP.set(0, 0, 0); this.vB.set(0, 0, 0); this.att = null; this.fila = [];
    if (this.modo === 'parete') {
      const h0 = this.H[0].presa || this.H[1].presa; if (h0) { this.nS.copy(h0.n); this.suS.copy(h0.su); this.w = h0.w; this.dx.copy(h0.w.u); this.su.copy(UP); }
      for (const H of this.H) if (!H.presa) H.polso.copy(this.petto).addScaledVector(UP, -.3); this.polsiSuPrese(); for (let i = 0; i < 12; i++) { this.corpoAppeso(.05, true); this.polsiSuPrese(); }
      for (const P of this.piedi) if (!P.fisso) { P.tipo = 'vuoto'; P.presa = null; P.punta.copy(this.bacino).addScaledVector(UP, -.7); }
      this.pianificaPiedi(this.bacino, -1, this.w, true); this.piediInParete(.01, this.w, true); for (let i = 0; i < 6; i++) { this.corpoAppeso(.05, true); this.polsiSuPrese(); } this.piediInParete(.01, this.w, true); for (let i = 0; i < 20; i++) this.maniLibere(.05); this.sguardo.copy(this.petto).addScaledVector(UP, .6).addScaledVector(this.w.n, -.6);
    } else { this.passo = 0; this.and = 0; for (const h of this.H) h.polso.copy(this.pos).setY(this.pos.y + .9); for (let i = 0; i < 30; i++) this.aggTerra(.05); this.sguardo.copy(this.petto).addScaledVector(this.dir, -1.5).addScaledVector(UP, .55); }
  }
  testa(out) { return out.copy(this.petto).addScaledVector(this.su, .33); }
}
