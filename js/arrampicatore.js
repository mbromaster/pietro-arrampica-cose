// ARRAMPICATORE: mani, fatica, magnesite, piedi automatici, corpo, ordini dell'allenatore.
import * as T from '../lib/three.module.min.js?v=2';
import { distParete, sporgenza, puntoParete, tDaH, pavimentoY } from './mondo.js?v=2';
import { L1, L2, G1, G2 } from './corpo.js?v=2';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0);
const a = V(), b = V(), c = V(), d = V(), e = V(), m = new T.Matrix4();
const liscio = t => t * t * (3 - 2 * t);
export const BRACCIO = L1 + L2 - .015, GAMBA = G1 + G2 - .02;

// Orientamento della mano da due assi: F = dita, P = palmo
export function quatMano(F, P, out) { c.crossVectors(F, P).normalize(); d.crossVectors(P, c).normalize(); m.makeBasis(c, d, P); return out.setFromRotationMatrix(m); }
const _F = V(), _P = V();
export function posaPresa(h, spalla, lato, doppia, pos, quat) {
  const n = h.n; _F.subVectors(h.pos, spalla); _F.addScaledVector(n, -_F.dot(n)).normalize().multiplyScalar(.75).addScaledVector(h.su, .6);
  _F.addScaledVector(n, -_F.dot(n)).normalize(); _P.copy(n).negate(); quatMano(_F, _P, quat);
  const su = h.tipo === 'giuga' || h.tipo === 'tacca' ? .45 : h.tipo === 'anello' ? .55 : .25;
  pos.copy(h.pos).addScaledVector(h.su, h.r * su).addScaledVector(n, h.d * (h.tipo === 'svaso' || h.tipo === 'volume' ? 1 : .8) + .022).addScaledVector(_F, -.112);
  if (doppia) { c.crossVectors(h.su, n); pos.addScaledVector(c, (lato ? 1 : -1) * Math.min(.055, h.r * .6)); }
}

export class Arrampicatore {
  constructor(mondo, eventi) {
    this.mondo = mondo; this.ev = eventi; this.modo = 'terra'; this.pos = V(-3, .32, .3); this.dir = V(1, 0, 0); this.fatica = 1; this.squat = 0; this.vel = V(); this.passo = 0; this.meta = null; this.coda = null; this.mossa = null; this.gessoT = null; this.sp = .19; this.an = .09;
    this.H = [0, 1].map(() => ({ presa: null, blocco: false, off: V(), forza: 1, gesso: .6, polso: V(), quat: new T.Quaternion(), pieg: .25, t: 0 }));
    this.piedi = [0, 1].map(() => ({ pos: V(), punta: V(), da: V(), daP: V(), a: V(), aP: V(), t: 1, tipo: 'terra', presa: null, rif: V(9, 9, 9), eta: 0 }));
    this.petto = V(0, 1.3, 0); this.bacino = V(0, .95, 0); this.su = V(0, 1, 0); this.dx = V(1, 0, 0); this.sguardo = V(); this.via = null; this.valida = true; this.fatto = false; this.tTop = 0; this.tempo = 0;
  }
  get attaccato() { return !!(this.H[0].presa || this.H[1].presa); }

  // ---------------------------------------------------------- PRESE E REGOLE DEL BLOCCO
  afferra(i, h, polvere = true) {
    const H = this.H[i]; H.presa = h; H.t = 0; H.gesso = Math.max(0, H.gesso - .05); this.modo = 'parete'; this.vel.set(0, 0, 0); this.ev.presa(i, h);
    const O = this.H[1 - i].presa;
    if (this.via === null) { if (h.start && O && O.start && O.blocco === h.blocco) { this.via = h.blocco; this.valida = true; this.fatto = false; this.ev.via(h.blocco); } }
    else if (h.blocco !== this.via && this.valida && !this.fatto) { this.valida = false; this.ev.altroColore(); }
  }
  lascia(i) { const H = this.H[i]; if (!H.presa) return; H.presa = null; H.blocco = false; this.ev.lascia(i); }
  aTerra() { this.liberaPiedi(); this.via = null; this.valida = true; this.fatto = false; this.tTop = 0; }
  regole(dt) {
    const [A, B] = this.H; if (this.via !== null && this.valida && !this.fatto && A.presa?.top && B.presa?.top && !this.mossa) { this.tTop += dt; if (this.tTop > .8) { this.fatto = true; this.ev.top(this.via); } } else this.tTop = 0;
  }
  // ---------------------------------------------------------- FATICA E MAGNESITE
  stanca(dt, k = 1) {
    const app = this.piedi.reduce((s, p) => s + (p.t < 1 || p.tipo === 'vuoto' ? 0 : p.tipo === 'muro' ? .6 : 1), 0); // un piede su una presa aiuta più dell'aderenza
    for (let i = 0; i < 2; i++) {
      const H = this.H[i], h = H.presa; if (!h) { H.forza = Math.min(1, H.forza + dt * (this.modo === 'terra' ? .4 : .13)); continue; }
      if (H.blocco && k === 0) continue;
      const strap = Math.max(0, -h.n.y), sola = this.H[1 - i].presa ? 1 : 1.7, pie = 1.5 - .25 * app, g = 1.5 - .8 * Math.min(1, H.gesso * 1.6);
      H.gesso = Math.max(0, H.gesso - dt * .013 * k);
      H.forza -= dt * .021 * h.q * (1 + 1.3 * strap) * sola * pie * g * this.fatica * k; H.t += dt;
      if (H.forza <= 0) { H.forza = 0; this.ev.scivola(i); this.lascia(i); if (this.mossa?.i === i) this.mossa = null; }
    }
  }
  // ---------------------------------------------------------- PIEDI AUTOMATICI
  scegliPiede(i, w) {
    const P = this.piedi[i], s = i ? 1 : -1, an = a.copy(this.bacino).addScaledVector(this.dx, s * this.an), pav = pavimentoY(an.x, an.z);
    const id = b.copy(an).addScaledVector(this.su, -.64).addScaledVector(this.dx, s * .11), altro = this.piedi[1 - i];
    P.da.copy(P.pos); P.daP.copy(P.punta); P.t = 0; P.eta = 0; P.rif.copy(this.bacino);
    if (an.y - pav < .90) { P.tipo = 'terra'; P.presa = null; P.a.copy(an).addScaledVector(this.dx, s * .06); P.a.y = pav + .09; P.aP.copy(P.a).addScaledVector(w.n, -.12); return; }
    if (this.soloOrdini) { P.tipo = 'vuoto'; P.presa = null; return; }
    let mig = null, mp = .46;
    for (const h of this.mondo.prese) {
      if (h.w !== w || (this.via !== null && h.blocco !== this.via) || h === altro.presa || h === this.H[0].presa || h === this.H[1].presa) continue;
      const dd = h.pos.distanceTo(id); if (dd > .5) continue; c.subVectors(h.pos, an); const L = c.length(); if (L > GAMBA + .02 || L < .3 || -c.y < .22 * (1 + h.n.y)) continue;
      d.subVectors(h.pos, this.bacino); if (d.dot(this.dx) * s < -.12) continue; const v = dd + (h.tipo === 'svaso' ? .06 : 0) + (h.pos.y > id.y + .2 ? .08 : 0); if (v < mp) { mp = v; mig = h; }
    }
    if (mig) { P.tipo = 'presa'; P.presa = mig; P.aP.copy(mig.pos).addScaledVector(mig.n, .015).addScaledVector(UP, mig.r * .4 + .02); P.a.copy(P.aP).addScaledVector(mig.n, .115).addScaledVector(UP, .055); return; }
    // aderenza sulla parete
    c.subVectors(id, w.o); const q = c.dot(w.u); if (q > .1 && q < w.L - .1) {
      let Q; for (let j = 0; j < 4; j++) { Q = puntoParete(w, q, tDaH(w, q, Math.max(pav + .15, id.y + j * .11))); if (d.copy(Q.pos).addScaledVector(Q.n, .13).distanceTo(an) < GAMBA - .07) break; Q.no = true; }
      if (Q.n.y > -.56 && !Q.no) { P.tipo = 'muro'; P.presa = null; P.aP.copy(Q.pos).addScaledVector(Q.n, .02); P.a.copy(Q.pos).addScaledVector(Q.n, .13).addScaledVector(UP, -.01); return; }
    }
    P.tipo = 'vuoto'; P.presa = null;
  }
  piediInParete(dt, w, subito) {
    for (let i = 0; i < 2; i++) {
      const P = this.piedi[i], s = i ? 1 : -1, altro = this.piedi[1 - i]; P.eta += dt;
      a.copy(this.bacino).addScaledVector(this.dx, s * this.an); const L = P.a.distanceTo(a);
      const perso = P.tipo !== 'vuoto' && (L > GAMBA || (L < .30)), mosso = P.rif.distanceTo(this.bacino) > .2 && P.eta > .3 && altro.t >= 1;
      if (P.fisso && L > GAMBA + .035) { P.fisso = false; this.ev.piedeStaccato(i); }
      if (!P.fisso && (subito || perso || mosso || (P.tipo === 'vuoto' && P.eta > .45))) { const pr = P.tipo, vp = P.presa; if (!(perso && P.t < 1 && P.eta < .12)) { this.scegliPiede(i, w); if (P.presa === vp && pr === P.tipo && pr === 'presa') P.t = 1; } if (subito) { P.t = 1; P.pos.copy(P.a); P.punta.copy(P.aP); } }
      if (P.tipo === 'vuoto') { // penzola
        c.copy(this.bacino).addScaledVector(this.dx, s * .12).addScaledVector(UP, -.78).addScaledVector(w.n, .05 + .05 * Math.sin(this.tempo * 2.4 + i * 1.7)); const k = subito ? 1 : 1 - Math.exp(-dt * 7);
        P.pos.lerp(c, k); c.addScaledVector(w.n, -.07).addScaledVector(UP, -.09); P.punta.lerp(c, k); P.a.copy(P.pos); P.t = 1; continue;
      }
      if (P.t < 1) { P.t = Math.min(1, P.t + dt / .26); const k = liscio(P.t); P.pos.lerpVectors(P.da, P.a, k).addScaledVector(w.n, Math.sin(Math.PI * k) * .09); P.punta.lerpVectors(P.daP, P.aP, k).addScaledVector(w.n, Math.sin(Math.PI * k) * .08); if (P.t >= 1) this.ev.piede(P.tipo); }
    }
  }
  // ---------------------------------------------------------- CORPO APPESO
  corpoAppeso(dt, subito, testa) {
    const A = this.H, M = this.mossa, k = subito ? 1 : 1 - Math.exp(-dt * 8), n = e.set(0, 0, 0), su = d.set(0, 0, 0), ce = c.set(0, 0, 0); let N = 0, w = null, sola = -1;
    for (let i = 0; i < 2; i++) {
      const h = A[i].presa, mv = M && M.i === i && M.t0 <= 0; if (!h && !mv) continue; let f = 1;
      if (mv) { const q = Math.min(1, M.t / M.dur * 1.35); f = Math.max(.03, liscio(q)); if (h) { n.addScaledVector(h.n, 1 - f); su.addScaledVector(h.su, 1 - f); ce.addScaledVector(h.pos, 1 - f); N += 1 - f; w = h.w; } n.addScaledVector(M.h.n, f); su.addScaledVector(M.h.su, f); ce.addScaledVector(M.h.pos, f); N += f; w = w || M.h.w; }
      else { n.add(h.n); su.add(h.su); ce.add(h.pos); N++; w = h.w; }
      sola = sola === -1 ? i : 2;
    }
    if (!w) return null; this.w = w; ce.multiplyScalar(1 / N); n.normalize();
    a.copy(UP).multiplyScalar(.62).addScaledVector(su.normalize(), .38).normalize(); this.su.lerp(a, k).normalize();
    a.copy(w.u).addScaledVector(this.su, -w.u.dot(this.su)).normalize(); this.dx.lerp(a, k); this.dx.addScaledVector(this.su, -this.dx.dot(this.su)).normalize();
    if (testa) { a.copy(testa).addScaledVector(this.su, -.33); this.petto.lerp(a, subito ? 1 : 1 - Math.exp(-dt * 20)); }
    else {
      const strap = Math.max(0, -n.y), nn = b.copy(w.n).lerp(n, .5).normalize();
      if (sola !== 2) a.copy(ce).addScaledVector(UP, -.55).addScaledVector(nn, .27).addScaledVector(this.dx, sola ? -.13 : .13);
      else a.copy(ce).addScaledVector(this.su, -.36 - .12 * strap).addScaledVector(UP, -.05).addScaledVector(nn, .29 - .1 * Math.min(.6, strap));
      if (M && M.lancio && M.t0 <= 0) { const q = M.t / M.dur; a.addScaledVector(UP, q < .35 ? -.2 * Math.sin(q / .35 * Math.PI) : .1); }
      const pav = pavimentoY(a.x, a.z); a.y = Math.max(a.y, pav + (sola !== 2 ? 1.12 : .95)); this.petto.lerp(a, k);
      for (let g = 0; g < 5; g++) {
        for (const v of this.mondo.pareti) { const D = distParete(v, this.petto, b); if (D < .23) this.petto.addScaledVector(b, .23 - D); }
        for (let i = 0; i < 2; i++) if (A[i].presa && !(M && M.i === i && M.t0 <= 0)) { a.copy(this.petto).addScaledVector(this.dx, (i ? 1 : -1) * this.sp).addScaledVector(this.su, .115); b.subVectors(A[i].polso, a); const L = b.length(); if (L > BRACCIO) this.petto.addScaledVector(b, (L - BRACCIO) / L); }
      }
    }
    a.copy(this.petto).addScaledVector(this.su, -.35); if (!testa) for (const P of this.piedi) if (P.fisso) a.addScaledVector(this.dx, Math.max(-.09, Math.min(.09, b.subVectors(P.a, this.petto).dot(this.dx) * .3))); // il bacino va verso i piedi
    const oy = Math.sin(this.tempo * 1.9) * .006; a.y += oy; this.bacino.lerp(a, subito ? 1 : 1 - Math.exp(-dt * 12));
    b.subVectors(this.bacino, this.petto).setLength(.35); this.bacino.copy(this.petto).add(b);
    if (!testa) for (let g = 0; g < 3; g++) for (let i = 0; i < 2; i++) {        // il corpo si abbassa per arrivare all'appoggio, se le braccia lo permettono
      const P = this.piedi[i]; if (P.fisso) { a.copy(this.bacino).addScaledVector(this.dx, (i ? 1 : -1) * this.an); b.subVectors(P.a, a); const L = b.length(); if (L > GAMBA - .01) { b.multiplyScalar((L - GAMBA + .01) / L); this.bacino.add(b); this.petto.addScaledVector(b, .8); } }
      if (A[i].presa && !(M && M.i === i && M.t0 <= 0)) { a.copy(this.petto).addScaledVector(this.dx, (i ? 1 : -1) * this.sp).addScaledVector(this.su, .115); b.subVectors(A[i].polso, a); const L = b.length(); if (L > BRACCIO) { b.multiplyScalar((L - BRACCIO) / L); this.petto.add(b); this.bacino.add(b); } }
    }
    for (const v of this.mondo.pareti) { const D = distParete(v, this.bacino, b); if (D < .17) this.bacino.addScaledVector(b, .17 - D); }
    return w;
  }
  polsiSuPrese() { const dop = this.H[0].presa && this.H[0].presa === this.H[1].presa; for (let i = 0; i < 2; i++) { const H = this.H[i]; if (H.presa) { a.copy(this.petto).addScaledVector(this.dx, (i ? 1 : -1) * this.sp).addScaledVector(this.su, .115); b.copy(a); posaPresa(H.presa, b, i, dop, H.polso, H.quat); H.pieg = H.presa.tipo === 'svaso' || H.presa.tipo === 'volume' ? .3 : H.presa.tipo === 'tacca' ? .62 : .78; } } }

  // ---------------------------------------------------------- VISTA ALLENATORE
  ordina(i, h) { // risposta: null = ok, altrimenti motivo
    if (this.modo === 'aria') return 'attendi'; if (this.mossa || this.meta) { this.coda = { i, h }; return null; }
    const pav = pavimentoY(this.pos.x, this.pos.z);
    if (this.modo === 'terra') {
      if (h.pos.y > .32 + 2.3) return 'alta'; const st = this.meta = { p: V().copy(h.pos).addScaledVector(h.w.n, .5), i, h, w: h.w };
      c.subVectors(st.p, h.w.o); const s = Math.min(h.w.L - .3, Math.max(.3, c.dot(h.w.u))), f = Math.max(sporgenza(h.w, s, .9), h.pos.y < 2.2 ? 0 : sporgenza(h.w, s, 1.9)); st.p.copy(h.w.o).addScaledVector(h.w.u, s).addScaledVector(h.w.n, f + .42); st.p.y = pavimentoY(st.p.x, st.p.z); return null;
    }
    if (this.H[i].presa === h) return null; const O = this.H[1 - i].presa, dist = h.pos.distanceTo(O ? O.pos : this.petto), stat = O ? 1.12 : .62, mx = O ? 1.55 : .95;
    if (dist > mx) return 'lontana';
    const lancio = dist > stat, pr = lancio ? Math.max(.12, 1 - (dist - stat) / (mx - stat) * (.45 + .3 * h.q)) * (.55 + .45 * (O ? this.H[1 - i].forza : this.H[i].forza)) * (.8 + .2 * Math.min(1, this.H[i].gesso * 2)) : 1;
    this.inizia(i, h, lancio, Math.random() < pr); return null;
  }
  inizia(i, h, lancio, riesce) {
    const H = this.H[i]; this.gessoT = null; this.mossa = { i, h, lancio, riesce, t: 0, t0: lancio ? .18 : .26, dur: lancio ? .55 : .62, da: H.polso.clone(), dq: H.quat.clone() }; this.modo = 'parete';
  }
  prendiGesso() {
    if (this.modo === 'aria' || this.mossa || this.meta) return false; if (this.modo === 'parete' && !(this.H[0].presa && this.H[1].presa)) { const l = this.H[0].presa ? 1 : 0; this.gessoT = { t: 0, mani: [l] }; return true; }
    const l = this.modo === 'terra' ? [0, 1] : [this.H[0].forza < this.H[1].forza ? 0 : 1]; if (this.modo === 'parete') { this.gessoT = { t: 0, mani: l, torna: this.H[l[0]].presa }; this.lascia(l[0]); } else this.gessoT = { t: 0, mani: l }; return true;
  }
  // Ordine per un piede: resta dove dice l'allenatore finché la gamba ci arriva
  ordinaPiede(i, h) {
    if (this.modo !== 'parete' || !this.attaccato) return 'prima_mani'; if (h.w !== this.w) return 'piede_lontano';
    const P = this.piedi[i], O = this.piedi[1 - i]; if (this.H.some(m => m.presa === h) || (O.presa === h && O.tipo === 'presa')) return 'occupata'; if (P.presa === h && P.fisso) return null;
    const an = a.copy(this.bacino).addScaledVector(this.dx, (i ? 1 : -1) * this.an), aP = V().copy(h.pos).addScaledVector(h.n, .015).addScaledVector(UP, h.r * .4 + .02), cav = V().copy(aP).addScaledVector(h.n, .115).addScaledVector(UP, .055), L = cav.distanceTo(an);
    if (h.pos.y > this.bacino.y + .12) return 'piede_alto'; if (L > GAMBA + .16 || L < .2) return 'piede_lontano';
    P.da.copy(P.pos); P.daP.copy(P.punta); P.a.copy(cav); P.aP.copy(aP); P.t = 0; P.eta = 0; P.rif.copy(this.bacino); P.tipo = 'presa'; P.presa = h; P.fisso = true;
    if (this.via !== null && h.blocco !== this.via && this.valida && !this.fatto) { this.valida = false; this.ev.altroColore(); } return null;
  }
  liberaPiedi() { for (const p of this.piedi) p.fisso = false; }
  cadi() { this.liberaPiedi(); this.lascia(0); this.lascia(1); this.mossa = this.coda = this.meta = this.gessoT = null; if (this.modo === 'parete') { this.modo = 'aria'; this.vel.set(0, 0, 0); if (this.w) this.vel.addScaledVector(this.w.n, .55); this.tA = 0; } }

  aggiornaAllenatore(dt, g) {
    this.tempo += dt; const H = this.H;
    if (this.modo === 'terra') return this.aggTerra(dt);
    if (this.modo === 'aria') {
      this.tA += dt; this.vel.y = Math.max(-g.vmax, this.vel.y - g.g * dt); this.petto.addScaledVector(this.vel, dt); for (const v of this.mondo.pareti) { const D = distParete(v, this.petto, b); if (D < .3) this.petto.addScaledVector(b, .3 - D); }
      this.su.lerp(UP, 1 - Math.exp(-dt * 6)).normalize(); a.copy(this.petto).addScaledVector(this.su, -.35); this.bacino.lerp(a, 1 - Math.exp(-dt * 14)); b.subVectors(this.bacino, this.petto).setLength(.35); this.bacino.copy(this.petto).add(b); this.dx.addScaledVector(this.su, -this.dx.dot(this.su)).normalize();
      const f = this.w.n; for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, P = this.piedi[i], k = 1 - Math.exp(-dt * 8); a.copy(this.petto).addScaledVector(this.dx, s * .48).addScaledVector(UP, .22 + .05 * Math.sin(this.tempo * 9 + i)).addScaledVector(f, -.18); H[i].polso.lerp(a, k); this.manoLibera(i, dt); a.copy(this.bacino).addScaledVector(this.dx, s * .15).addScaledVector(UP, -.7).addScaledVector(f, -.12); P.pos.lerp(a, k); a.addScaledVector(f, -.1).addScaledVector(UP, -.05); P.punta.lerp(a, k); P.tipo = 'vuoto'; }
      this.sguardo.copy(this.petto).addScaledVector(f, -1.2).addScaledVector(UP, -.4);
      const pav = pavimentoY(this.bacino.x, this.bacino.z); if (this.bacino.y < pav + .55) { this.modo = 'terra'; this.pos.set(this.bacino.x, pav, this.bacino.z); this.dir.copy(f); this.squat = 1; this.vS = 0; this.ev.atterra(Math.min(1, -this.vel.y / 3)); this.aTerra(); } return;
    }
    // in parete
    const M = this.mossa;
    if (M) {
      if (M.t0 > 0) { M.t0 -= dt; if (M.t0 <= 0) { if (H[M.i].presa) { this.lascia(M.i); } M.da.copy(H[M.i].polso); M.dq.copy(H[M.i].quat); } }
      else {
        M.t += dt; const q = Math.min(1, M.t / M.dur), k = liscio(q); a.copy(this.petto).addScaledVector(this.dx, (M.i ? 1 : -1) * this.sp).addScaledVector(this.su, .115); b.copy(a); const P = M.P = M.P || V(), Q = M.Q = M.Q || new T.Quaternion(); posaPresa(M.h, b, M.i, H[1 - M.i].presa === M.h, P, Q);
        H[M.i].polso.lerpVectors(M.da, P, k).addScaledVector(M.h.n, Math.sin(Math.PI * k) * .13); H[M.i].quat.slerpQuaternions(M.dq, Q, Math.min(1, k * 1.3)); H[M.i].pieg = .25 + .3 * k;
        if (q >= 1) { this.mossa = null; if (M.riesce) this.afferra(M.i, M.h); else { this.ev.scivola(M.i); this.cadi(); return; } }
      }
    } else if (this.coda) { const q = this.coda; this.coda = null; const r = this.ordina(q.i, q.h); if (r) this.ev.rifiuto(r); }
    if (!this.attaccato && !this.mossa) { this.cadi(); return; }
    const w = this.corpoAppeso(dt); if (!w) return; this.polsiSuPrese(); this.piediInParete(dt, w);
    this.maniLibere(dt, w);
    b.copy(this.mossa ? this.mossa.h.pos : this.petto); if (!this.mossa) b.addScaledVector(this.su, .9).addScaledVector(w.n, -.6); this.sguardo.lerp(b, 1 - Math.exp(-dt * 5)); this.pos.set(this.bacino.x, 0, this.bacino.z);
  }
  manoLibera(i, dt) { const H = this.H[i]; a.copy(this.petto).addScaledVector(this.dx, (i ? 1 : -1) * this.sp).addScaledVector(this.su, .115); _F.subVectors(H.polso, a).normalize(); _P.copy(this.dx).multiplyScalar(i ? -1 : 1).addScaledVector(_F, -_F.dot(this.dx) * (i ? -1 : 1)); if (_P.lengthSq() < .05) _P.crossVectors(this.dx, this.su).negate().addScaledVector(_F, 0); _P.addScaledVector(_F, -_P.dot(_F)).normalize(); const q = new T.Quaternion(); quatMano(_F, _P, q); H.quat.slerp(q, 1 - Math.exp(-dt * 12)); H.pieg += (.28 - H.pieg) * Math.min(1, dt * 8); }
  maniLibere(dt, w) {
    const Gs = this.gessoT; if (Gs) { Gs.t += dt; if (Gs.t > .55 && !Gs.fatto) { Gs.fatto = true; for (const i of Gs.mani) { this.H[i].gesso = 1; this.ev.gesso(i, this.H[i].polso); } } if (Gs.t > .95) { this.gessoT = null; if (Gs.torna && this.modo === 'parete') this.inizia(Gs.mani[0], Gs.torna, false, true); } }
    for (let i = 0; i < 2; i++) {
      const H = this.H[i]; if (H.presa || (this.mossa && this.mossa.i === i)) continue; const s = i ? 1 : -1, die = b.crossVectors(this.dx, this.su), g = this.gessoT && this.gessoT.mani.includes(i) && this.gessoT.t < .8;
      if (g) a.copy(this.bacino).addScaledVector(this.dx, s * .06).addScaledVector(die, .20).addScaledVector(this.su, .14 + .02 * Math.sin(this.tempo * 16)); else a.copy(this.petto).addScaledVector(this.dx, s * (.27 + .02 * Math.sin(this.tempo * 1.7))).addScaledVector(UP, -.36).addScaledVector(die, this.modo === 'terra' ? -.05 + s * .16 * Math.sin(this.passo) * this.and : .02);
      H.polso.lerp(a, 1 - Math.exp(-dt * (g ? 9 : 7))); this.manoLibera(i, dt);
    }
  }
  aggTerra(dt) {
    this.and = this.and ?? 0; const v = 1.5; let muove = false; if (this.squat > 0) this.squat = Math.max(0, this.squat - dt / .9);
    if (this.meta && this.squat <= .1) {
      a.subVectors(this.meta.p, this.pos).setY(0); const L = a.length(); if (L > .05) { a.normalize(); this.pos.addScaledVector(a, Math.min(L, v * dt)); muove = true; if (L > .45) this.dir.lerp(b.copy(a).negate(), 1 - Math.exp(-dt * 8)).normalize(); else this.dir.lerp(this.meta.w.n, 1 - Math.exp(-dt * 9)).normalize(); this.passo += dt * 8.4; const f = Math.floor(this.passo / Math.PI); if (f !== this.uf) { this.uf = f; this.ev.passo(); } }
      else { this.dir.lerp(this.meta.w.n, 1 - Math.exp(-dt * 12)).normalize(); if (this.dir.dot(this.meta.w.n) > .985) { const q = this.meta; this.meta = null; this.w = q.w; for (const p of this.piedi) { p.rif.set(9, 9, 9); p.a.copy(p.pos); p.aP.copy(p.punta); p.t = 1; p.tipo = 'terra'; p.rif.copy(this.bacino); p.eta = 0; } this.inizia(q.i, q.h, false, true); this.mossa.t0 = .05; return; } }
    }
    this.and += ((muove ? 1 : 0) - this.and) * Math.min(1, dt * 8);
    const py = pavimentoY(this.pos.x, this.pos.z); this.pos.y += (py - this.pos.y) * Math.min(1, dt * 10); this.su.copy(UP); this.dx.crossVectors(UP, this.dir).normalize();
    const sq = liscio(Math.min(1, this.squat)); this.bacino.copy(this.pos); this.bacino.y += .945 - .42 * sq - .02 * this.and * Math.abs(Math.sin(this.passo)); this.bacino.addScaledVector(this.dir, .12 * sq); this.petto.copy(this.bacino); this.petto.y += .35; this.petto.addScaledVector(this.dir, -.16 * sq + .004 * Math.sin(this.tempo * 1.8)); this.su.subVectors(this.petto, this.bacino).normalize();
    for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, P = this.piedi[i], f = this.passo + (i ? Math.PI : 0), av = Math.cos(f) * .24 * this.and, al = Math.max(0, -Math.sin(f)) * .10 * this.and; a.copy(this.pos).addScaledVector(this.dx, s * (.10 + .06 * sq)).addScaledVector(this.dir, -av); a.y += .09 + al; P.pos.lerp(a, 1 - Math.exp(-dt * 22)); b.copy(P.pos).addScaledVector(this.dir, -.12).addScaledVector(this.dx, s * .025); b.y -= .0 + al * .3; P.punta.copy(b); P.tipo = 'terra'; P.a.copy(P.pos); P.t = 1; }
    this.maniLibere(dt); b.copy(this.petto).addScaledVector(this.dir, -1.5).addScaledVector(UP, .75); this.sguardo.lerp(b, 1 - Math.exp(-dt * 6)); if (this.coda && !this.meta) { const q = this.coda; this.coda = null; this.ordina(q.i, q.h); }
  }
  // posa immediata (cambio vista)
  assesta() { this.sguardo.copy(this.petto).addScaledVector(UP, .6); if (this.modo === 'parete') { this.polsiSuPrese(); for (let i = 0; i < 8; i++) { const w = this.corpoAppeso(.05, true); if (w) this.w = w; this.polsiSuPrese(); } if (this.w) { this.piediInParete(0, this.w, true); this.sguardo.addScaledVector(this.w.n, -.6); } } else { for (const p of this.piedi) p.pos.copy(this.pos); for (const h of this.H) h.polso.copy(this.pos).setY(this.pos.y + .9); for (let i = 0; i < 30; i++) this.aggTerra(.05); } }
  testa(out) { return out.copy(this.petto).addScaledVector(this.su, .33); }
}
