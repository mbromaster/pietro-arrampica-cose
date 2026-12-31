// POSA: la posizione che un arrampicatore cerca da solo.
// Date le prese di mani e piedi trova dove stanno meglio petto, bacino, schiena, gomiti e ginocchia, senza uscire dai limiti del corpo umano.
// Lavora su un corpo di prova, poco alla volta a ogni fotogramma: quello disegnato lo segue con la sua inerzia.
import * as T from '../lib/three.module.min.js?v=151';
import { distParete, pavimentoY } from './mondo.js?v=151';
import { TG, KL, KT, KM, SCHIENA, TESO, Braccio, Gamba, Impugna } from './anatomia.js?v=151';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0), cl = (x, a, b) => Math.max(a, Math.min(b, x));
const q = V(), r = V(), t = V(), H = V(), n_ = V(), M4 = new T.Matrix4();
// variabili: petto (lungo la parete, in su, in fuori), imbardata, inclinazione, beccheggio del torace; torsione, piega laterale e flessione della schiena
// le prime tre sono in metri per un corpo di 1,80 m
const MX = [.70, .70, .36, 1.25, .60, .62, .60, .45, .60], MN = [-.70, -.70, -.30, -1.25, -.60, -.62, -.60, -.45, -.34], ST0 = [.06, .06, .04, .16, .12, .12, .14, .10, .12], STm = [.0012, .0012, .0012, .004, .004, .004, .004, .004, .004];

// spalla con il movimento della scapola: braccio in alto = spalla più alta e più interna; braccio teso = la spalla va verso la mano
export function scapola(out, P, X, Y, Z, s, sp, W) {
  out.copy(P).addScaledVector(X, s * sp).addScaledVector(Y, .115 * KT); q.subVectors(W, out); const L = q.length() || 1, el = cl(q.dot(Y) / L, 0, 1), te = cl((L / TG - .36) / .14, 0, 1), av = cl(-q.dot(Z) / L, -.3, 1);
  return out.addScaledVector(Y, .045 * TG * el).addScaledVector(X, -s * .014 * TG * el).addScaledVector(q, .022 * TG * te * te / L).addScaledVector(Z, -.016 * TG * av * te);
}
// assi del tronco a partire dal riferimento O = {c destra, u su, d dietro}: imbardata y, inclinazione laterale k, beccheggio p (positivo = testa verso la parete)
export function telaio(F, O, y, k, p) {
  const cp = Math.cos(p), sp = Math.sin(p), ck = Math.cos(k), sk = Math.sin(k), cy = Math.cos(y), sy = Math.sin(y);
  t.copy(O.u).multiplyScalar(cp).addScaledVector(O.d, -sp); r.copy(O.d).multiplyScalar(cp).addScaledVector(O.u, sp);
  F.Y.copy(t).multiplyScalar(ck).addScaledVector(O.c, -sk); F.X.copy(O.c).multiplyScalar(ck).addScaledVector(t, sk).multiplyScalar(cy).addScaledVector(r, -sy); F.X.addScaledVector(F.Y, -F.X.dot(F.Y)).normalize(); F.Z.crossVectors(F.X, F.Y); return F;
}
const asse = () => ({ X: V(1, 0, 0), Y: V(0, 1, 0), Z: V(0, 0, 1) });
// riferimento della parete per un gruppo di prese: normale media, "su" della parete, quanto strapiomba
export function riferimento(R, w, prese) {
  R.n.set(0, 0, 0); R.su.set(0, 0, 0); for (const h of prese) if (h) { R.n.add(h.rn || h.n); R.su.add(h.rs || h.su); } R.n.normalize(); R.su.normalize(); R.w = w; R.strap = Math.max(0, -R.n.y); R.plac = Math.max(0, R.n.y);
  const m = w.campus ? .05 : .30 + .45 * R.strap; R.u.copy(UP).multiplyScalar(1 - m).addScaledVector(R.su, m).normalize(); R.c.copy(w.u).addScaledVector(R.u, -w.u.dot(R.u)).normalize(); R.d.crossVectors(R.c, R.u).normalize(); R.pend = Math.acos(cl(R.u.y, -1, 1)) * (R.u.dot(w.n) > 0 ? 1 : -1); return R;
}
export class Posa {
  constructor(sp = .19 * TG, an = .09 * TG) {
    this.sp = sp; this.an = an; this.v = new Float64Array(9); this.vp = new Float64Array(9); this.vq = new Float64Array(9); this.st = Float64Array.from(ST0); this.O = V(); this.P = V(); this.B = V(); this.Tp = asse(); this.Tb = asse();
    this.br = [new Braccio(0), new Braccio(1)]; this.R = [new Impugna(), new Impugna()]; this.S = [V(), V()]; this.ga = [new Gamba(0), new Gamba(1)]; this.A = [V(), V()]; this.mani = [null, null]; this.nuovi = [false, false]; this.nuove = [false, false];
    this.app = [0, 1].map(() => ({ tipo: 'vuoto', presa: null, punta: V(), f0: 20, k: 1 })); this.rif = { c: V(1, 0, 0), u: V(0, 1, 0), d: V(0, 0, 1), n: V(0, 0, 1), su: V(0, 1, 0), w: null, strap: 0, plac: 0, pend: 0 }; this.tors = 0; this.incl = 0; this.costo = 1e9; this.cB = 0; this.fermo = 0; this.qc = new T.Quaternion(); this.qb = new T.Quaternion();
  }
  // nuove prese per le mani: si parte da una posizione ragionevole (petto sotto le mani, bacino vicino alla parete) o da quella di un'altra posa
  mettiMani(w, h0, h1, da) {
    this.mani[0] = h0; this.mani[1] = h1; riferimento(this.rif, w, [h0, h1]); const R = this.rif, dop = h0 && h0 === h1; for (let i = 0; i < 2; i++) if (this.mani[i]) { this.R[i].metti(this.mani[i], i, dop); this.nuovi[i] = true; }
    const u = R.w.u; let di = 0; if (h0 && h1) { q.subVectors(h1.pos, h0.pos); di = cl(.42 * Math.atan2(q.dot(R.su), Math.max(.4 * TG, Math.abs(q.dot(u)))), -.42, .42); } else di = h1 ? .16 : -.16; this.incl = di; this.v.fill(0);
    if (da) this.O.copy(da); else {
      this.O.set(0, 0, 0); let k = 0; const df = h0 && h1 ? cl(q.dot(R.su) * 1.6 / TG, -.35, .35) : 0; for (let i = 0; i < 2; i++) { const h = this.mani[i]; if (!h) continue; const s = i ? 1 : -1, p = h0 && h1 ? .5 + (i ? df : -df) : 1; this.O.addScaledVector(h.pos, p).addScaledVector(R.u, -p * (TESO + .16 * TG)); if (!(h0 && h1)) this.O.addScaledVector(u, -s * .08 * TG); k += p; } this.O.multiplyScalar(1 / k);
      if (h0 && h1) this.O.addScaledVector(u, (h0.pos.dot(u) + h1.pos.dot(u)) / 2 - this.O.dot(u)); const D = distParete(w, this.O, r), Do = (.27 + .15 * R.strap + .10 * R.plac) * TG; if (Math.abs(D) < 1.2) this.O.addScaledVector(r, Do - D);
    }
    this.v[4] = di * .8; this.st.set(ST0); this.fermo = 0; this.monta(); return this;
  }
  // riparte da un'altra posa, con le stesse mani e gli stessi piedi
  copiaDa(S) {
    this.mani[0] = S.mani[0]; this.mani[1] = S.mani[1]; riferimento(this.rif, S.rif.w, S.mani); const dop = S.mani[0] && S.mani[0] === S.mani[1]; this.O.copy(S.O); this.v.set(S.v); this.incl = S.incl; this.tors = this.tb = S.tors; this.st.set(ST0); this.fermo = 0;
    for (let i = 0; i < 2; i++) { if (this.mani[i]) { this.R[i].metti(this.mani[i], i, dop); const a = this.br[i], b = S.br[i]; a.copia(b); a.g.copy(b.g); a.psi = b.psi; a.tilt = b.tilt; a.co = b.co; a.nuovo = false; a.W.copy(b.W); this.nuovi[i] = false; } const p = S.app[i], q = this.app[i]; q.tipo = p.tipo; q.presa = p.presa; q.punta.copy(p.punta); q.f0 = p.f0; q.k = p.k; this.ga[i].fissa = S.ga[i].fissa; this.ga[i].flo = S.ga[i].flo; this.ga[i].copia(S.ga[i]); this.ga[i].nuovo = S.ga[i].nuovo; this.nuove[i] = S.nuove[i]; } this.monta(); return this;
  }
  // quanto sono scomode le gambe che lavorano (0 = comode)
  scomode() { let m = 0; for (let i = 0; i < 2; i++) if (this.app[i].tipo !== 'vuoto') m = Math.max(m, this.ga[i].co); return m; }
  // appoggio del piede i: tipo vuoto = gamba libera. peso k minore se il piede sta ancora arrivando
  mettiPiede(i, tipo, presa, punta, k = 1) {
    const a = this.app[i]; a.k = k; const pari = a.tipo === tipo && a.presa === presa && a.punta.distanceTo(punta) < .004; if (pari) return false; const vicino = a.tipo !== 'vuoto' && a.punta.distanceTo(punta) < .05; a.tipo = tipo; a.presa = presa; a.punta.copy(punta); a.f0 = tipo === 'terra' ? 27 : tipo === 'presa' ? 20 : 8; this.ga[i].fissa = tipo === 'presa' && presa?.gancio ? presa.gC : null; this.ga[i].flo = tipo === 'terra' ? 21 : -6; if (!vicino) this.nuove[i] = tipo !== 'vuoto'; for (let j = 0; j < 9; j++) this.st[j] = Math.max(this.st[j], ST0[j] * .5); this.fermo = 0; return true;
  }
  monta() {
    const v = this.v, R = this.rif, P = this.P; P.copy(this.O).addScaledVector(R.w.u, v[0] * TG).addScaledVector(R.su, v[1] * TG).addScaledVector(R.n, v[2] * TG); telaio(this.Tp, R, v[3], v[4], v[5]); telaio(this.Tb, R, v[3] + v[6], v[4] + v[7], v[5] - v[8]);
    q.addVectors(this.Tp.Y, this.Tb.Y).normalize(); this.B.copy(P).addScaledVector(q, -SCHIENA); for (let i = 0; i < 2; i++) this.A[i].copy(this.B).addScaledVector(this.Tb.X, (i ? 1 : -1) * this.an);
  }
  // orientamento di torace e bacino come rotazioni, per chi deve seguirli
  assetto() { this.monta(); this.qc.setFromRotationMatrix(M4.makeBasis(this.Tp.X, this.Tp.Y, this.Tp.Z)); this.qb.setFromRotationMatrix(M4.makeBasis(this.Tb.X, this.Tb.Y, this.Tb.Z)); return this; }
  // parte dall'orientamento che il corpo ha adesso
  daCorpo(_, __, X, Y, Xb, Yb) {
    const R = this.rif, leggi = (X, Y) => { const k = -Math.asin(cl(Y.dot(R.c), -1, 1)), p = Math.atan2(-Y.dot(R.d), Y.dot(R.u)); t.copy(R.u).multiplyScalar(Math.cos(p)).addScaledVector(R.d, -Math.sin(p)); r.copy(R.d).multiplyScalar(Math.cos(p)).addScaledVector(R.u, Math.sin(p)); q.copy(R.c).multiplyScalar(Math.cos(k)).addScaledVector(t, Math.sin(k)); return [Math.atan2(-X.dot(r), X.dot(q)), k, p]; };
    const c = leggi(X, Y), b = leggi(Xb, Yb), v = this.v, w = [0, 0, 0, c[0], c[1], c[2], b[0] - c[0], b[1] - c[1], c[2] - b[2]]; for (let k = 3; k < 9; k++) v[k] = cl(w[k], MN[k], MX[k]); this.monta(); return this;
  }
  tronco() {
    const v = this.v, R = this.rif, w = R.w, P = this.P, B = this.B, X = this.app, np = (X[0].tipo !== 'vuoto' ? 1 : 0) + (X[1].tipo !== 'vuoto' ? 1 : 0); let c = 0, D;
    c += .45 * (v[6] / .42 - this.tors * .5 / .42) ** 2 + .35 * (v[7] / .34) ** 2 + .32 * ((v[8] - .12) / .42) ** 2;                                     // schiena comoda
    const p0 = np ? 0 : R.pend; c += .30 * ((v[3] - this.tors * .5) / .5) ** 2 + .35 * ((v[4] - this.incl) / .4) ** 2 + .45 * ((v[5] - p0) / .42) ** 2;   // busto nel verso naturale
    D = distParete(w, P) / TG; if (D < .185) c += 30 * ((.185 - D) / .05) ** 2; else c += .40 * ((D - .27 - .15 * R.strap - .10 * R.plac) / .14) ** 2;
    // con un piede alto ci si siede in fuori: il bacino si stacca dalla parete per fare posto alla coscia
    let alto = 0; for (const a of X) if (a.tipo === 'presa' && !a.presa?.gancio) alto = Math.max(alto, cl(1.1 - (B.y - a.punta.y - .16 * KL) / (.34 * KL), 0, 1));
    D = distParete(w, B) / TG; if (D < .150) c += 30 * ((.150 - D) / .05) ** 2; else c += (np ? .75 : .25) * ((D - .175 - .16 * R.plac - .20 * alto - (np ? 0 : .06)) / .13) ** 2;
    q.copy(P).addScaledVector(this.Tp.Y, .34 * KT); D = distParete(w, q) / TG; if (D < .135) c += 30 * ((.135 - D) / .05) ** 2;                                      // la testa non entra nella parete
    let um = 0, nm = 0, up = 0; for (let i = 0; i < 2; i++) if (this.mani[i]) { um += this.mani[i].pos.dot(w.u); nm++; } um /= nm; if (np) { for (const a of X) if (a.tipo !== 'vuoto') up += a.punta.dot(w.u); up /= np; } else up = um;
    c += 1.0 * (((P.dot(w.u) - um) / TG - cl((up - um) / TG * .30, -.14, .14)) / .17) ** 2 + .8 * (((B.dot(w.u) - um) / TG - cl((up - um) / TG * .55, -.22, .22)) / .17) ** 2;      // equilibrio laterale
    for (const a of X) if (a.tipo === 'vuoto') { D = -this.Tb.Z.y; if (D > .12) c += .9 * ((D - .12) / .22) ** 2; }                                                    // gambe nel vuoto: il bacino ruota perché possano pendere
    const pav = pavimentoY(B.x, B.z), mn = X[0].tipo === 'vuoto' && X[1].tipo === 'vuoto' ? .46 : .20; D = (B.y - pav) / TG; if (D < mn) c += 20 * ((mn - D) / .08) ** 2; if (X[0].tipo === 'terra' || X[1].tipo === 'terra') { D = (B.y - pav) / KL; if (D < .72) c += 1.3 * ((.72 - D) / .16) ** 2; } return c;          // con i piedi a terra non ci si accuccia senza motivo
  }
  braccia() {
    let c = 0; const F = this.Tp; for (let i = 0; i < 2; i++) { if (!this.mani[i]) continue; const a = this.br[i]; scapola(this.S[i], this.P, F.X, F.Y, F.Z, a.s, this.sp, a.W); let k = a.valuta(F, this.S[i], this.R[i], a.go, a.psio, a.tilto); const g = a.gom ?? 40; if (g > 32) k += .32 * ((g - 32) / 62) ** 2; c += k; } return c;
  }
  gambe() { let c = 0; H.copy(this.rif.w.n).negate(); for (let i = 0; i < 2; i++) { const a = this.app[i]; if (a.tipo === 'vuoto') continue; const g = this.ga[i]; c += a.k * g.valuta(this.Tb, this.A[i], a.punta, H, a.f0, g.go, g.yawo, g.fio); } return c; }
  valuta(k) { this.monta(); if (k === undefined || k < 6) this.cB = this.braccia(); return this.cB + this.gambe() + this.tronco(); }
  // un arto alla volta: ricerca completa di gomito o ginocchio quando l'appoggio è nuovo. Torna true se ha lavorato
  apri() {
    const F = this.Tp; for (let i = 0; i < 2; i++) if (this.nuovi[i] && this.mani[i]) { const a = this.br[i]; this.nuovi[i] = false; a.W.copy(this.R[i].C); scapola(this.S[i], this.P, F.X, F.Y, F.Z, a.s, this.sp, a.W); a.tutto(F, this.S[i], this.R[i]); a.nuovo = false; a.polso(this.R[i]); return true; }
    H.copy(this.rif.w.n).negate(); for (let i = 0; i < 2; i++) if (this.nuove[i]) { const a = this.app[i]; this.nuove[i] = false; if (a.tipo === 'vuoto') continue; this.ga[i].tutto(this.Tb, this.A[i], a.punta, H, a.f0); this.ga[i].nuovo = false; return true; } return false;
  }
  // al massimo n passi in questo fotogramma. La ricerca completa di un arto è pesante: se tocca a quella, per ora basta così. Torna quanti ne ha fatti
  passi(n) { for (let g = 1; g <= n; g++) { const apre = this.nuovi[0] || this.nuovi[1] || this.nuove[0] || this.nuove[1]; this.passo(); if (apre) return g; } return n; }
  // un passo di ricerca: prima gli arti attorno al corpo, poi il corpo attorno agli arti
  passo() {
    if (this.apri()) return this.costo; const v = this.v, st = this.st, F = this.Tp; H.copy(this.rif.w.n).negate();
    for (let i = 0; i < 2; i++) { if (this.mani[i]) { const a = this.br[i]; a.locale(F, this.S[i], this.R[i], 1); a.polso(this.R[i]); if (a.co > 2.2 && (a.tr = (a.tr || 0) + 1) > 14) { a.tr = 0; this.riprova(a, F, this.S[i], this.R[i]); } } const p = this.app[i]; if (p.tipo !== 'vuoto') { const g = this.ga[i]; g.locale(this.Tb, this.A[i], p.punta, H, p.f0, 1); if (g.co > 2.2 && (g.tr = (g.tr || 0) + 1) > 14) { g.tr = 0; const c0 = g.co, y = g.yawo, f = g.fio; n_.copy(g.go); if (g.tutto(this.Tb, this.A[i], p.punta, H, p.f0) > c0 * .85) { g.go.copy(n_); g.yawo = y; g.fio = f; g.co = c0; } } } }
    let c = this.valuta(); const c0 = c; this.vq.set(v); for (let k = 0; k < 9; k++) {
      const old = v[k], cb = this.cB; let ok = false; for (const z of [1, -1]) { v[k] = cl(old + z * st[k], MN[k], MX[k]); if (v[k] === old) continue; const n = this.valuta(k); if (n < c - 1e-5) { c = n; ok = true; if (z < 0) st[k] = -st[k]; break; } v[k] = old; }
      st[k] = Math.sign(st[k]) * (ok ? Math.min(Math.abs(st[k]) * 1.5, ST0[k] * 1.5) : Math.max(Math.abs(st[k]) * .5, STm[k])); if (!ok) this.cB = cb;
    }
    // se la direzione è buona si prosegue nello stesso verso
    let mosso = 0; this.vp.set(v); for (let k = 0; k < 9; k++) { const d = v[k] - this.vq[k]; mosso += Math.abs(d); v[k] = cl(v[k] + d, MN[k], MX[k]); } if (mosso > 1e-5) { const n = this.valuta(); if (n < c) c = n; else { v.set(this.vp); this.monta(); this.cB = this.braccia(); } } else { this.monta(); this.cB = this.braccia(); }
    this.fermo = c0 - c < .002 ? this.fermo + 1 : 0; return this.costo = c;
  }
  riprova(a, F, S, R) { const c0 = a.co, p = a.psio, t0 = a.tilto; n_.copy(a.go); if (a.tutto(F, S, R) > c0 * .85) { a.go.copy(n_); a.psio = p; a.tilto = t0; a.co = c0; } a.polso(R); }
  // giudizio finale: le articolazioni ci stanno? la mano arriva davvero sulla presa?
  esito() {
    this.monta(); const e = this.es = { mani: [null, null], piedi: [null, null], ok: true }; H.copy(this.rif.w.n).negate(); const F = this.Tp;
    for (let i = 0; i < 2; i++) {
      if (this.mani[i]) { const a = this.br[i]; scapola(this.S[i], this.P, F.X, F.Y, F.Z, a.s, this.sp, a.W); a.g.copy(a.go); a.psi = a.psio; a.tilt = a.tilto; a.fine(F, this.S[i], this.R[i]); e.mani[i] = { ecc: a.ecc, err: a.err, gir: a.gir, L: a.W.distanceTo(this.S[i]), male: a.ecc * 1.2 + a.err * 260 + Math.max(0, a.gir - 12) * .5 }; if (e.mani[i].male > 13) e.ok = false; }
      const p = this.app[i]; if (p.tipo !== 'vuoto') { const g = this.ga[i]; g.g.copy(g.go); g.yaw = g.yawo; g.fi = g.fio; g.fine(this.Tb, this.A[i], p.punta, H, p.f0); e.piedi[i] = { ecc: g.ecc, err: g.err, male: g.ecc * 1.2 + g.err * 200 }; }
    } return e;
  }
}
