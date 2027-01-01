// SLANCI: lanci a due mani, rincorsa sui volumi, volo, presa al volo e dondolio. Si aggiungono al motore di arrampicatore.js.
//  · con due mani si arriva più lontano: spingono gambe e braccia insieme, poi il corpo vola come un sasso lanciato (parabola) e le mani arrivano insieme
//  · con una mano si arriva meno lontano ma basta un appiglio piccolo
//  · in rincorsa ogni passo ha un appoggio, un tempo di contatto e un breve volo; l'ultimo passo carica e trasforma la corsa in salto
import * as T from '../lib/three.module.min.js?v=18';
import { distParete, pavimentoY, sporgenza } from './mondo.js?v=18';
import { TG, KT, KL, SCHIENA, BRACCIO, GAMBA, PUNTA, PIEDE, usa } from './anatomia.js?v=18';
import { Posa, scapola } from './posa.js?v=18';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0), cl = (x, l, h) => Math.max(l, Math.min(h, x)), liscio = t => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); }, campana = t => { t = cl(t, 0, 1); return t * t * t * (10 + t * (6 * t - 15)); };
const a = V(), b = V(), c = V(), d = V(), g = V(), m = new T.Matrix4(), _S = V(), _H = V(), _q = new T.Quaternion(), _q2 = new T.Quaternion(), G = 9.8;
const LARGHE = 1.35;          // quanto possono stare lontane tra loro le due mani, per un corpo di 1,80 m
const durata = (dy, dh) => cl(Math.max((-.35 + Math.sqrt(.1225 + 2 * G * Math.max(.04, dy))) / G, dh / 3.5), .30, .80);          // si arriva quasi fermi nel punto più alto
const parabola = (o, p, v, t) => o.copy(p).addScaledVector(v, t).addScaledVector(UP, -.5 * G * t * t);
// curva che passa da A a B in un tempo T con velocità va e vb
function curva(o, A, va, B, vb, T_, t) { const s = cl(t / T_, 0, 1), s2 = s * s, s3 = s2 * s; return o.copy(A).multiplyScalar(2 * s3 - 3 * s2 + 1).addScaledVector(va, (s3 - 2 * s2 + s) * T_).addScaledVector(B, -2 * s3 + 3 * s2).addScaledVector(vb, (s3 - s2) * T_); }
export const SLANCI = {
  // con due mani su che cosa si arriva: [sinistra, destra], oppure null se c'è posto per una mano sola
  coppiaDi(h) { if (h.coppia) return h.s <= h.coppia.s ? [h, h.coppia] : [h.coppia, h]; return h.top || h.r >= .13 ? [h, h] : null; },
  // due prese scelte da chi gioca: quella più a sinistra va alla mano sinistra. Se stanno una sopra l'altra vale la mano che le ha scelte (scelte), oppure la strada più corta.
  // Torna la coppia, null se c'è posto per una mano sola, oppure il motivo per cui non si può
  paio(h, h2, scelte) {
    if (!h2 || h2 === h || h2 === h.coppia) return this.coppiaDi(h); usa(this.D); if (h2.w !== h.w) return 'pareti_due'; if (h2.pos.distanceTo(h.pos) > LARGHE * TG) return 'larghe_due';
    const d = (h.s - h2.s) / TG; if (Math.abs(d) > .14) return d < 0 ? [h, h2] : [h2, h]; if (scelte) return [h, h2]; const [A, B] = this.H, via = (x, y) => A.polso.distanceTo(x.pos) + B.polso.distanceTo(y.pos); return via(h, h2) <= via(h2, h) ? [h, h2] : [h2, h];
  },
  // tra queste prese, più in alto delle mani, ce ne sono due su cui lanciare insieme? Serve alla lezione
  haCoppie(L) { const y = Math.min(...this.H.map(H => H.presa ? H.presa.pos.y : 9)) - .05, P = L.filter(h => h.pos.y > y && !this.H.some(H => H.presa === h)); return P.some((h, i) => P.slice(i + 1).some(k => { const hh = this.paio(h, k); return Array.isArray(hh) && this.diverse(hh) && !!this.portataDue(hh); })); },
  // ogni mano su una presa sua, non la stessa presa grande e non due gemelle
  diverse(hh) { return hh[0] !== hh[1] && hh[0].coppia !== hh[1]; },
  // liscia e grande: con una mano sola, arrivando in volo, si scivola quasi sempre
  portataDue(hh) {
    usa(this.D); a.set(0, 0, 0); let n = 0, f = 0, k = 0; for (const H of this.H) { if (H.presa) { a.add(H.presa.pos); n++; f += H.forza; } k += H.gesso * .5; } if (n) a.multiplyScalar(1 / n); else { a.copy(this.petto).addScaledVector(UP, .35 * TG); f = (this.H[0].forza + this.H[1].forza) / 2; } b.addVectors(hh[0].pos, hh[1].pos).multiplyScalar(.5); const dist = a.distanceTo(b), mx = (hh[0].arena ? 2.02 : 1.72) * TG; if (dist > mx) return null;
    const q = f / Math.max(1, n), p = this.potenza ?? 1, z = this.diverse(hh) ? hh.some(h => h.grande) ? .85 : .95 : 1, H = this.H, lon = n > 1 ? Math.max(hh[0].pos.distanceTo(H[1].presa.pos), hh[1].pos.distanceTo(H[0].presa.pos)) : 9, k2 = cl((lon / TG - 1.0) / .35, 0, 1), pr = x => .97 * (1 - k2) + x * k2;          // se alle due prese ci si arriverebbe anche con una mano alla volta, è un saltino: riesce quasi sempre
    if (hh[0].arena) return { dist, lancio: true, due: true, pr: pr(z * (1 - .22 * Math.max(0, dist - .9 * TG) / (mx - .9 * TG)) * (.75 + .25 * q) * (.9 + .1 * Math.min(1, k * 2)) * this.spinta(hh[0])) };
    return { dist, lancio: true, due: true, pr: pr(z * cl(1 - Math.max(0, dist - .7 * TG) / (mx - .7 * TG) * .42, .2, 1) * (.55 + .45 * q) * (.8 + .2 * Math.min(1, k * 2)) * (.6 + .4 * p)) };
  },
  // h2 = seconda presa, se le due mani vanno in due posti diversi. scelte = h è per la sinistra e h2 per la destra
  ordinaDue(h, esito, h2, scelte) {
    usa(this.D); if (this.modo === 'aria' || this.att) return 'attendi'; const M = this.mossa; if (M && !M.due && M.fase < 3 && h2 && (M.h === h || M.h === h2)) this.mossa = this.coda = null;          // una mano stava per andarci da sola: partono insieme
    const hh = this.paio(h, h2, scelte); if (!hh) return 'una_mano'; if (typeof hh === 'string') return hh; if (this.mossa || this.meta) { this.coda = (this.coda || []).filter(q => q.due || !h2 || (q.h !== h && q.h !== h2)); this.coda.push({ due: true, h, h2, esito, scelte }); if (this.coda.length > 3) this.coda.shift(); return null; }          // sta ancora finendo un movimento: il lancio parte subito dopo
    if (this.modo === 'terra') { const S = h.salto ? h : h2?.salto ? h2 : null; return S ? this.ordinaCorsa(S, true, 0, esito, hh) : 'due_da_terra'; }
    const [s, d] = [0, 1].map(i => this.H[i].presa === hh[i]); if (s && d) return null; if (s || d) return this.ordina(s ? 1 : 0, hh[s ? 1 : 0], esito);          // una mano c'è già: si muove solo l'altra
    const Q = this.portataDue(hh); if (!Q) return 'lontana_due'; this.gessoT = null; this.fila = []; this.coda = null; this.mossa = { due: true, i: -1, h: hh[0], hh, lancio: true, riesce: esito ?? Math.random() < Q.pr, fase: 0, t: 0, dur0: .14, dur2: .60 }; return null;
  },
  // prova con la mente la posizione d'arrivo, appesi con le due mani e le gambe libere
  pensaDue(M) {
    const p = M.pens || (M.pens = { n: 0 }); if (!M.posa) { const S = M.posa = new Posa(this.sp, this.an); S.tors = S.tb = 0; S.mettiMani(M.hh[0].w, M.hh[0], M.hh[1]); for (let j = 0; j < 2; j++) S.mettiPiede(j, 'vuoto', null, S.app[j].punta); return; }
    const S = M.posa; if ((p.n += S.passi(4)) < 30 && S.fermo < 5) return; const e = S.esito(); return Math.max(...e.mani.map(q => q ? q.male : 0)) <= 70 ? 'si' : this.diverse(M.hh) ? 'scomode_due' : 'girata';
  },
  mossaDue(dt, M) {
    M.t += dt; if (M.fase === 0) { if (!M.si) { const r = this.pensaDue(M); if (r === 'si') M.si = true; else if (r) { this.mossa = null; this.ev.rifiuto(r, -1, M.h); return; } } if (M.si && M.t > M.dur0) { M.fase = 2; M.t = 0; } }
    else if (M.t >= M.dur2) { this.mossa = null; if (this.via !== null) this.soloParete = true; this.partiVolo({ S: M.posa, hh: M.hh, mani: [0, 1], riesce: M.riesce, err: M.err }); }
  },
  // caricamento: prima giù e in fuori, a braccia tese, poi si tira e si spinge. Torna quanto spostare petto e bacino
  carica(M, tp, tb, w) {
    const q = cl(M.t / M.dur2, 0, 1), su = liscio((q - .60) / .40), giu = liscio(q / .52) * (1 - su); a.addVectors(M.hh[0].pos, M.hh[1].pos).multiplyScalar(.5).sub(this.petto); const l = cl(a.dot(w.u) / TG, -1, 1);
    tp.addScaledVector(UP, (-.17 * giu + .20 * su) * TG).addScaledVector(w.n, (.09 * giu) * TG).addScaledVector(w.u, l * (-.08 * giu + .12 * su) * TG); { const w0 = tp.dot(w.n); for (const z of [-.24, -.14, -.05, .05, .16, .30, .46]) { const D = distParete(w, b.copy(tp).addScaledVector(this.su, .385 * KT).addScaledVector(UP, z * TG * (z > 0 ? Math.min(1, q * 1.6) : 1 - su)), c); if (D < .15 * TG) tp.addScaledVector(w.n, Math.min(.34, .16 * TG - D)); } tb.addScaledVector(w.n, (tp.dot(w.n) - w0) * .5); }          // un volume sopra la testa: prima ci si sporge in fuori, poi si salta
    tb.addScaledVector(UP, (-.25 * giu + .22 * su) * TG).addScaledVector(w.n, (.13 * giu + .03 * su) * TG).addScaledVector(w.u, l * (-.11 * giu + .12 * su) * TG);
  },
  // ---------------------------------------------------------- VOLO
  partiVolo({ S, hh, mani, riesce, err = 0 }) {
    usa(this.D); S.assetto(); const w = hh[mani[0]].w, dP = a.subVectors(S.P, this.petto), T_ = durata(dP.y, Math.hypot(dP.x, dP.z)), H = this.H, giro = (X, Y) => new T.Quaternion().setFromRotationMatrix(m.makeBasis(X, Y, b.crossVectors(X, Y)));
    const W = this.volo = { t: 0, T: T_, S, hh, mani, riesce, err: riesce ? 0 : err || this.errL || (Math.random() < .6 ? -1 : 1), w, P0: this.petto.clone(), B0: this.bacino.clone(), v: dP.clone().multiplyScalar(1 / T_).addScaledVector(UP, G * T_ / 2), vb: V().subVectors(S.B, this.bacino).multiplyScalar(1 / T_).addScaledVector(UP, G * T_ / 2), qc0: giro(this.dx, this.su), qb0: giro(this.dxB, this.suB), da: H.map(h => h.polso.clone()), dq: H.map(h => h.quat.clone()), teneva: H.map(h => !!h.presa), P: [null, null], Q: [null, null], dita: [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]] };
    for (const i of mani) { const k = S.br[i]; scapola(_S, S.P, S.Tp.X, S.Tp.Y, S.Tp.Z, i ? 1 : -1, this.sp, k.W); k.g.copy(k.go); k.psi = k.psio; k.tilt = k.tilto; k.fine(S.Tp, _S, S.R[i]); W.P[i] = k.W.clone(); W.Q[i] = k.Q.clone(); if (W.err) W.P[i].addScaledVector(UP, W.err < 0 ? -.13 * TG : .07 * TG).addScaledVector(w.n, .03); }
    this.mossa = this.coda = this.gessoT = null; this.fila = []; this.modo = 'aria'; this.w = w; this.vola_ = true; for (const P of this.piedi) P.fisso = false; this.ev.slancio?.();
  },
  aggVolo(dt) {
    const W = this.volo, H = this.H, S = W.S; W.t += dt; const t = Math.min(W.t, W.T), f = t / W.T, k = liscio(f); parabola(this.petto, W.P0, W.v, t); parabola(this.bacino, W.B0, W.vb, t); this.vP.copy(W.v).addScaledVector(UP, -G * t); this.vB.copy(W.vb).addScaledVector(UP, -G * t);
    this.qC.slerpQuaternions(W.qc0, S.qc, k); this.qB.slerpQuaternions(W.qb0, S.qb, k); this.dx.set(1, 0, 0).applyQuaternion(this.qC); this.su.set(0, 1, 0).applyQuaternion(this.qC); this.dxB.set(1, 0, 0).applyQuaternion(this.qB); this.suB.set(0, 1, 0).applyQuaternion(this.qB); this.tors = S.tors * k; this.incl = S.incl * k; this.nS.lerp(S.rif.n, k).normalize(); this.suS.lerp(S.rif.su, k).normalize();
    for (let z = 0; z < 2; z++) { a.addVectors(this.su, this.suB).normalize(); b.subVectors(this.bacino, this.petto); const L = b.length() || 1; b.multiplyScalar(1 / L).addScaledVector(a, -.35).normalize(); this.bacino.copy(this.petto).addScaledVector(b, SCHIENA); for (const v of this.mondo.pareti) { let D = distParete(v, this.bacino, c); if (D < .15 * TG) this.bacino.addScaledVector(c, .15 * TG - D); D = distParete(v, this.petto, c); if (D < .17 * TG) this.petto.addScaledVector(c, .17 * TG - D); D = distParete(v, this.tC ? a.addVectors(this.petto, this.tC) : a.copy(this.petto).addScaledVector(this.su, .385 * KT), c); if (D < .135 * TG) this.petto.addScaledVector(c, .135 * TG - D); } }
    this.assi(); const st = .24; for (let i = 0; i < 2; i++) {          // le mani tirano fino all'ultimo, poi si aprono e vanno insieme verso la presa nuova
      const X = H[i], mia = W.mani.includes(i); if (X.presa && f < st) continue; if (X.presa) { this.lascia(i); W.da[i].copy(X.polso); W.dq[i].copy(X.quat); W.t1 = f; } this.spalla(i, _S); const s = i ? 1 : -1; if (!mia) { X.forma = null; X.dita = null; a.copy(this.petto).addScaledVector(this.dx, s * .34 * TG).addScaledVector(this.su, (-.16 + .10 * k) * TG).addScaledVector(this.Tp.Z, -.16 * TG); X.polso.lerp(a, 1 - Math.exp(-dt * 11)); this.manoLibera(i, dt); continue; }
      const f0 = W.t1 || 0, q = campana((f - f0) / (1 - f0) * 1.03), P = W.P[i]; a.lerpVectors(W.da[i], P, q).addScaledVector(W.w.n, Math.sin(Math.PI * q) * .10 * TG); this.fuoriSpalla(i, a); b.subVectors(a, _S); if (b.length() > BRACCIO) a.copy(_S).addScaledVector(b.normalize(), BRACCIO); (W.qd = W.qd || [new T.Quaternion(), new T.Quaternion()])[i].slerpQuaternions(W.dq[i], W.Q[i], liscio(q * 1.2)); this.B[i].libero(this.Tp, _S, a, null, dt, false, W.qd[i], S.br[i].g, 4 * q * q); this.daiBraccio(i); X.forma = null; X.dita = W.dita[i]; const v = liscio(q * 1.6 - .5); for (let z = 0; z < 5; z++) X.dita[z] = [.22, .35, .22, .2, .1][z] * (1 - v) + S.br[i].dita[z] * v * .85;
    } if (H[0].presa || H[1].presa) this.polsiSuPrese(dt);
    this.piediInParete(dt, W.w, false, false); this.sguardo.lerp(a.addVectors(W.hh[W.mani[0]].pos, W.hh[W.mani[W.mani.length - 1]].pos).multiplyScalar(.5), 1 - Math.exp(-dt * 10)); this.pos.set(this.bacino.x, pavimentoY(this.bacino.x, this.bacino.z), this.bacino.z); if (W.t >= W.T) this.arrivo(W);
  },
  arrivo(W) {
    const S = W.S, w = W.w; this.volo = null; this.modo = 'parete'; this.w = w; const v = d.copy(this.vB).clampLength(0, 3.2), h = V().copy(v).setY(0), l = h.dot(w.u);
    for (const P of this.piedi) { P.tipo = 'vuoto'; P.presa = null; P.t = 1; P.volo = P.fisso = false; P.eta = -.75; P.eta0 = false; P.vel = (P.vel || V()).copy(h).multiplyScalar(.5); }
    if (!W.riesce) { this.ev.scivola(W.mani[0], null, true); this.vB.copy(v).multiplyScalar(.7); this.cadi(true); this.vel.set(h.x * .35, -.4, h.z * .35).addScaledVector(w.n, .8); return; }
    for (const i of W.mani) { this.mossa = { i, posa: S }; this.afferra(i, W.hh[i]); this.mossa = null; } this.posa = S; S.tb = S.tors; this.tPiano = 1.05; for (const i of [0, 1]) if (!W.mani.includes(i)) this.B[i].nuovo = false;
    // il corpo continua il suo volo e dondola come un pendolo: più forte in strapiombo e quando si arriva di lato
    const st = this.vuotoSotto(); this.vP.copy(h).multiplyScalar(.5); this.vB.copy(h).multiplyScalar(1.1); this.oscilla(cl(l / 2.2, -1, 1) * (W.mani.length > 1 ? .36 : .48), .12 + .85 * st);
  },
  // quanto la parete rientra sotto le mani: più rientra, più le gambe volano in fuori
  vuotoSotto() { const w = this.w; let y = 0, s = 0, n = 0; for (const H of this.H) if (H.presa) { y += H.presa.pos.y; s += a.subVectors(H.presa.pos, w.o).dot(w.u); n++; } if (!n) return 0; y /= n; s /= n; return cl((sporgenza(w, s, y - .1) - sporgenza(w, s, y - 1.25 * TG)) / (1.15 * TG), 0, 1); },
  // dopo una presa al volo il corpo intero oscilla attorno alle mani: lat = di lato, fuori = lontano dalla parete (radianti)
  oscilla(lat, fuori) { this.dond = { t: 0, lat, fuori }; this.tPiano = Math.max(this.tPiano, 1.15); for (const P of this.piedi) if (P.tipo === 'vuoto') P.eta = -1; },
  dondola(dt, tp, tb, qx, qy, w) {
    const D = this.dond; D.t += dt; const su = this.piedi.some(P => P.t >= 1 && (P.tipo === 'presa' || P.tipo === 'muro')); if (su) D.f = (D.f ?? 1) * Math.exp(-dt * 7); const k = Math.exp(-D.t / 1.05) * (D.f ?? 1); if (k < .03 || !this.attaccato) { this.dond = null; return; }
    const s = Math.sin(3.7 * D.t), s2 = Math.sin(3.4 * D.t); a.set(0, 0, 0); let n = 0; for (const H of this.H) if (H.presa) { a.add(H.presa.pos); n++; } a.multiplyScalar(1 / n); _q.setFromAxisAngle(w.n, D.lat * s * k); _q2.setFromAxisAngle(w.u, -D.fuori * s2 * k); _q.multiply(_q2); for (const p of [tp, tb]) p.sub(a).applyQuaternion(_q).add(a); qx.premultiply(_q); qy.premultiply(_q);
  },
  // ---------------------------------------------------------- RINCORSA
  // dal punto di partenza sul materasso: passi sui volumi e salto verso la presa h, con una mano (i) o con due
  ordinaCorsa(h, due, i, esito, scelta) {
    const C = h.salto, hh = due ? scelta || this.coppiaDi(h) : null; if (due && !hh) return 'una_mano'; if (this.att || this.meta || this.corsa) return 'attendi'; const p = this.puntoVia(h), q = { h, hh: hh || (i ? [null, h] : [h, null]), mani: due ? [0, 1] : [i], riesce: esito ?? Math.random() < (!due ? C.una ?? .8 : this.diverse(hh) ? (C.una ?? .8) * .85 : C.due ?? .8), C };
    if (a.subVectors(p, this.pos).setY(0).length() > .12) { this.meta = { p, i, h, w: h.w, corsa: q }; return null; } this.partiCorsa(q); return null;
  },
  puntoVia(h) { const w = h.w, [s, o] = h.salto.da, p = V().copy(w.o).addScaledVector(w.u, s).addScaledVector(w.n, o); p.y = pavimentoY(p.x, p.z); return p; },
  // va a mettersi al punto di partenza, pronto
  vaiVia(h) { this.meta = { p: this.puntoVia(h), i: 0, h, w: h.w, pronto: true }; },
  // la stessa rincorsa per chi gioca in prima persona nel visore: punti da cui passa la testa e velocità di stacco. g = gravità scelta per il comfort
  percorsoTesta(h, g, quota) {
    usa(this.D); const C = h.salto, w = h.w, P = [], su = quota; let t = 0, pr = this.puntoVia(h); for (const [n] of C.passi) { const p = typeof n === 'string' ? this.puntaSu(C.punti.get(n), V()) : V().copy(w.o).addScaledVector(w.u, n[0]).addScaledVector(w.n, n[1]); if (typeof n !== 'string') p.y = pavimentoY(p.x, p.z); t += cl(pr.distanceTo(p) / 2.6, .32, .48); P.push({ t, p: V().copy(p).addScaledVector(UP, su * .93).addScaledVector(w.n, typeof n === 'string' ? .20 * TG : 0) }); pr = p; }
    const A = P[P.length - 1], B = V().copy(h.pos).addScaledVector(h.rn || h.n, .42 * TG).addScaledVector(UP, -.34 * TG); a.subVectors(B, A.p); const T_ = cl((-.4 + Math.sqrt(.16 + 2 * g * Math.max(.05, a.y))) / g, .42, 1); return { P, T: t, v: a.clone().multiplyScalar(1 / T_).addScaledVector(UP, g * T_ / 2), curva };
  },
  partiCorsa(q) {
    usa(this.D); const { h, C } = q, w = h.w, K = C.passi.map(([n, i]) => { if (typeof n === 'string') { const k = C.punti.get(n); return { i, p: this.puntaSu(k, V()), su: true }; } const p = V().copy(w.o).addScaledVector(w.u, n[0]).addScaledVector(w.n, n[1]); p.y = pavimentoY(p.x, p.z) + PUNTA; return { i, p }; }), n = K.length;
    const S = new Posa(this.sp, this.an); S.tors = S.tb = 0; S.mettiMani(w, q.hh[0], q.hh[1]); for (let j = 0; j < 2; j++) S.mettiPiede(j, 'vuoto', null, S.app[j].punta); let t = .10, pr = this.pos.clone(); pr.y += PUNTA; K.forEach((k, j) => { const D = pr.distanceTo(k.p), v = 1.9 + .55 * Math.min(4, j); k.t0 = t + cl(D / v, .25, .42); k.st = j === n - 1 ? .21 : .165; k.t1 = k.t0 + k.st; t = k.t0; pr = k.p; });
    K.forEach((k, j) => { k.tm = j === n - 1 ? k.t0 + .07 : k.t0 + k.st * .5; k.B = k.p.clone().addScaledVector(UP, (j === n - 1 ? .735 : k.su ? .80 : .835) * KL).addScaledVector(w.n, k.su ? .13 * TG : 0); }); this.corsa = { t: 0, K, q, S, n: 0, B0: this.bacino.clone(), piedi: [0, 1].map(i => ({ p: this.piedi[i].punta.clone(), c: this.piedi[i].pos.clone(), t: 0 })), T: K[n - 1].t1, passo: -1 };
    this.modo = 'aria'; this.w = w; this.meta = this.coda = this.gessoT = null; this.via = h.blocco; this.valida = true; this.fatto = false; this.soloParete = true; this.ev.via(h.blocco);
  },
  aggCorsa(dt) {
    const C = this.corsa, K = C.K, n = K.length, w = this.w, S = C.S; if (C.n < 60) C.n += S.passi(C.n < 26 ? 3 : 1); C.t += dt; const t = C.t;
    if (!C.fine && t > K[n - 1].t0 - .1) { S.assetto(); const B1 = V().copy(K[n - 1].p).addScaledVector(UP, .93 * KL).addScaledVector(w.n, .15 * TG); a.subVectors(S.B, B1); B1.addScaledVector(g.copy(a).setY(0).clampLength(0, .22), 1); a.subVectors(S.B, B1); const T_ = durata(a.y, Math.hypot(a.x, a.z)); C.fine = { B: B1, v: a.clone().multiplyScalar(1 / T_).addScaledVector(UP, G * T_ / 2) }; }
    // bacino: passa sopra ogni appoggio, con un piccolo volo tra uno e l'altro
    const N = [{ t: 0, B: C.B0 }, ...K.map(k => ({ t: k.tm, B: k.B }))]; if (C.fine) N.push({ t: C.T, B: C.fine.B, v: C.fine.v }); let j = 0; while (j < N.length - 2 && t > N[j + 1].t) j++; const vel = i => { const q = N[i]; if (q.v) return q.v; const p = N[Math.max(0, i - 1)], s = N[Math.min(N.length - 1, i + 1)]; return V().subVectors(s.B, p.B).multiplyScalar((i ? 1 : .35) / Math.max(.05, s.t - p.t)); }, A = N[j], Z = N[j + 1], T_ = Z.t - A.t, x = cl((t - A.t) / T_, 0, 1), v0 = vel(j), v1 = vel(j + 1);
    c.copy(this.bacino); curva(this.bacino, A.B, v0, Z.B, v1, T_, t - A.t); if (!Z.v) this.bacino.y += .045 * KL * Math.sin(Math.PI * x) * (j ? 1 : .3); this.vB.subVectors(this.bacino, c).multiplyScalar(1 / Math.max(dt, .001)); this.vP.copy(this.vB);
    // busto: guarda dove corre e, sull'ultimo appoggio, si gira verso la parete
    const ul = liscio((t - K[n - 1].t0 + .12) / .26); g.copy(v0).lerp(v1, x).setY(0); if (g.lengthSq() < .01) g.copy(w.n).negate(); g.normalize(); d.copy(g).multiplyScalar(-1).addScaledVector(w.n, .30 + 1.5 * ul).normalize(); this.dir.lerp(d, 1 - Math.exp(-dt * 13)).setY(0).normalize(); const pende = (.17 - .10 * ul) * Math.min(1, t / .25); this.su.copy(UP).addScaledVector(g, pende).normalize(); b.crossVectors(UP, this.dir).normalize();
    let kc = 0; while (kc < n - 1 && t > K[kc + 1].t0) kc++; const pr = kc ? K[kc] : { t0: 0, i: 1 - K[0].i }, nx = t < K[0].t0 ? K[0] : K[Math.min(n - 1, kc + 1)], q0 = t < K[0].t0 ? { t0: 0, i: 1 - K[0].i } : K[kc], fa = cl((t - q0.t0) / Math.max(.1, (nx.t0 > q0.t0 ? nx.t0 : C.T) - q0.t0), 0, 1), osc = (q0.i ? 1 : -1) * Math.cos(Math.PI * fa) * Math.min(1, t / .2) * (1 - ul);          // +1: piede destro davanti
    const tw = osc * .16; this.dx.copy(b).addScaledVector(this.dir, -tw); this.dx.addScaledVector(this.su, -this.dx.dot(this.su)).normalize(); this.suB.copy(this.su); this.dxB.copy(b).addScaledVector(this.dir, tw * .8); this.dxB.addScaledVector(this.suB, -this.dxB.dot(this.suB)).normalize(); this.petto.copy(this.bacino).addScaledVector(this.su, SCHIENA); this.tors = this.incl = 0; this.assi();
    // piedi
    _H.copy(g).addScaledVector(w.n, -.9 * ul).normalize(); for (let i = 0; i < 2; i++) {
      const P = this.piedi[i], Gb = this.Gb[i], F = C.piedi[i], an = this.anca(i, V()), giu = K.find(k => k.i === i && t >= k.t0 && t < k.t1); Gb.fissa = null; P.tipo = 'vuoto'; P.presa = null; P.t = 1; P.volo = false;
      if (giu) { if (F.k !== giu) { F.k = giu; this.ev.piede('terra'); C.passo++; Gb.nuovo = false; } const fi = (18 + 34 * liscio((t - giu.t0 - giu.st * .45) / (giu.st * .55))) * Math.PI / 180; P.punta.copy(giu.p); a.copy(giu.p).addScaledVector(_H, -PIEDE * Math.cos(fi)).addScaledVector(UP, PIEDE * Math.sin(fi)); b.subVectors(a, an); const L = b.length(), mx = GAMBA + .012 * KL; if (L > mx) a.copy(an).addScaledVector(b, mx / L); P.pos.copy(a); Gb.ginocchio(this.Tb, an, P.pos, P.punta, dt, false, false); P.pos.copy(Gb.C); F.c.copy(P.pos); F.t = t; continue; }
      const pros = K.find(k => k.i === i && k.t0 > t); if (!pros) { // l'ultima gamba sale piegata e aiuta il salto
        const su = liscio((t - F.t) / .22); a.copy(an).addScaledVector(UP, (-.80 + .34 * su) * KL).addScaledVector(g, (-.18 + .30 * su) * KL).addScaledVector(w.n, .04 * KL); P.pos.lerp(a, 1 - Math.exp(-dt * 16)); }
      else { const D = pros.t0 - F.t, x_ = cl((t - F.t) / Math.max(.08, D), 0, 1), q = campana(x_); a.copy(pros.p).addScaledVector(_H, -PIEDE * .93).addScaledVector(UP, PIEDE * .36); P.pos.lerpVectors(F.c, a, q).addScaledVector(UP, Math.sin(Math.PI * Math.min(1, x_ * 1.05)) * (.25 * KL)); }
      b.subVectors(P.pos, an); { const L = b.length(), mx = GAMBA + .01 * KL; if (L > mx) P.pos.copy(an).addScaledVector(b, mx / L); } Gb.ginocchio(this.Tb, an, P.pos, P.punta, dt, false, true); P.pos.copy(Gb.C); }
    // braccia: opposte alle gambe, poi indietro e su per il salto
    for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, H = this.H[i], o = -osc * s, av = o * (1 - ul); H.presa = null; a.copy(this.petto).addScaledVector(b.crossVectors(UP, this.dir).normalize(), s * (this.sp + .07 * TG - .05 * TG * Math.max(0, av))).addScaledVector(UP, (-.27 + .11 * Math.max(0, av) + .03 * Math.max(0, -av) + .34 * ul * ul) * TG).addScaledVector(g, (.05 + .24 * av) * TG * (1 - ul)).addScaledVector(w.n, (.10 * (1 - ul) - .17 * ul) * TG); H.polso.lerp(a, 1 - Math.exp(-dt * 20)); this.spalla(i, _S); b.subVectors(H.polso, _S); if (b.length() > BRACCIO) H.polso.copy(_S).addScaledVector(b.normalize(), BRACCIO); this.manoLibera(i, dt); H.pieg += (.55 - H.pieg) * Math.min(1, dt * 9); }
    this.sguardo.lerp(a.copy(kc < n - 1 ? K[kc + 1].p : C.q.h.pos), 1 - Math.exp(-dt * 9)); this.pos.set(this.bacino.x, pavimentoY(this.bacino.x, this.bacino.z), this.bacino.z); if (t < C.T) return; const Q = C.q; this.corsa = null; for (const P of this.piedi) { P.vel = (P.vel || V()).copy(this.vB).multiplyScalar(.6); P.eta0 = false; } this.partiVolo({ S, hh: Q.hh, mani: Q.mani, riesce: Q.riesce, err: Q.err });
  },
};
