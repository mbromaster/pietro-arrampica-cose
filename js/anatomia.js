// ANATOMIA: angoli delle articolazioni, limiti del corpo umano, soluzione di braccia e gambe.
// Tutti gli angoli sono in gradi. Il lato sinistro viene specchiato, così ogni formula vale per il destro.
// Riferimento del tronco: X = destra, Y = su, Z = dietro. Mano: X = pollice (destra), Y = dita, Z = palmo.
import * as T from '../lib/three.module.min.js?v=151';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), GR = 180 / Math.PI, cl = (x, a, b) => Math.max(a, Math.min(b, x));
const curva = (x, P) => { if (x <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (x <= P[i][0]) return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * (x - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return P[P.length - 1][1]; };
// Limiti di movimento attivo di un arrampicatore allenato (valori clinici, con la mobilità d'anca tipica di chi scala)
export const LIM = {
  polsoFless: [-70, 75],       // estensione, flessione
  polsoDev: [-35, 22],         // verso il mignolo, verso il pollice
  avambraccio: [-85, 88],      // pronazione, supinazione
  gomito: [0, 148],
  ginocchio: [0, 150], caviglia: [-32, 52], piedeLato: [-35, 42],   // caviglia: flessione dorsale, plantare
  schienaRot: 45, schienaLat: 35, schienaFless: [-32, 65], colloRot: 78, colloFless: [-68, 55], colloLat: 42,
};
// spalla: quanto l'omero può andare dietro il tronco e oltre la linea mediana, secondo l'altezza (uy: -1 in basso, 1 in alto)
const DIETRO = [[-1, .30], [-.57, .82], [0, .58], [.5, .46], [.9, .32], [1, .30]], MEDIO = [[-1, .30], [-.8, .56], [0, .74], [.5, .62], [.9, .40], [1, .36]];
const ROT_EST = [[0, 72], [90, 102], [150, 128], [180, 138]], ROT_INT = [[0, -85], [90, -78], [150, -50], [180, -38]];
// anca: elevazione massima della coscia secondo il piano (0 = di lato, 90 = davanti, -90 = dietro, 180 = verso l'altra gamba)
const ANCA_EL = [[-180, 32], [-90, 24], [-45, 42], [0, 72], [40, 112], [90, 128], [135, 95], [180, 32]], ANCA_EST = [[0, 58], [60, 78], [130, 80]], ANCA_INT = [[0, -46], [60, -52], [130, -42]];

const _u = V(), _f = V(), _t = V(), _y = V(), _z = V(), _h = V(), _p = V(), _r0 = V(), _r1 = V(), _g = V(), _a = V(), _b = V(), _q = new T.Quaternion(), LATO = V(1, 0, 0), AVANTI = V(0, 0, -1), SU = V(0, 1, 0);
const loc = (v, X, Y, Z, s, o) => { const x = v.dot(X) * s, y = v.dot(Y), z = v.dot(Z); return o.set(x, y, z); };
const ax = V(), ay = V(), az = V();

// ---------------------------------------------------------------- MISURE
// S spalla, E gomito, W polso, q = orientamento della mano nel mondo, cern = asse del gomito (se il braccio è teso)
export function misuraBraccio(i, X, Y, Z, S, E, W, q, o = {}, cern) { ax.set(1, 0, 0).applyQuaternion(q); ay.set(0, 1, 0).applyQuaternion(q); az.set(0, 0, 1).applyQuaternion(q); return misuraAssi(i ? 1 : -1, X, Y, Z, S, E, W, ax, ay, az, o, cern); }
function misuraAssi(s, X, Y, Z, S, E, W, hx, hy, hz, o, cern) {
  loc(_a.subVectors(E, S), X, Y, Z, s, _u).normalize(); loc(_a.subVectors(W, E), X, Y, Z, s, _f).normalize();
  const cu = cl(_u.dot(_f), -1, 1); o.gomito = Math.acos(cu) * GR; _h.crossVectors(_u, _f); if (_h.lengthSq() < .004) { if (cern) loc(cern, X, Y, Z, s, _h); else _h.set(1, 0, 0); _h.addScaledVector(_f, -_h.dot(_f)); } _h.normalize();
  // polso: quanto la mano si piega e si inclina rispetto all'avambraccio
  if (hx) {
    loc(hx, X, Y, Z, s, _t).multiplyScalar(s); loc(hy, X, Y, Z, s, _y); loc(hz, X, Y, Z, s, _z); const A = _f.dot(_t), B = _f.dot(_y), C = _f.dot(_z); o.polsoFless = Math.atan2(-C, B) * GR; o.polsoDev = Math.asin(cl(-A, -1, 1)) * GR;
    // rotazione dell'avambraccio: si raddrizza il polso e si guarda dove punta il palmo
    _q.setFromUnitVectors(_y, _f); _p.copy(_z).applyQuaternion(_q); _g.crossVectors(_h, _f); if (_g.dot(_u) > 0) _g.negate(); o.avambraccio = Math.atan2(_p.dot(_g), -_p.dot(_h)) * GR;
  }
  // spalla
  o.uy = _u.y; o.elev = Math.acos(cl(-_u.y, -1, 1)) * GR; o.piano = Math.atan2(-_u.z, _u.x) * GR; o.dietro = _u.z; o.medio = -_u.x;
  _q.setFromUnitVectors(LATO, _u); _r0.copy(AVANTI).applyQuaternion(_q); _r1.copy(SU).applyQuaternion(_q); _g.crossVectors(_h, _u); if (_g.dot(_f) < 0) _g.negate(); o.spallaRot = Math.atan2(_g.dot(_r1), _g.dot(_r0)) * GR; o.teso = cu > .985;
  return o;
}
const fuori = (v, L) => v < L[0] ? v - L[0] : v > L[1] ? v - L[1] : 0;
// gradi oltre il limite, articolazione per articolazione (0 = movimento possibile)
export function eccessiBraccio(o, e = {}) {
  e.polsoFless = fuori(o.polsoFless, LIM.polsoFless); e.polsoDev = fuori(o.polsoDev, LIM.polsoDev); e.avambraccio = fuori(o.avambraccio, LIM.avambraccio); e.gomito = fuori(o.gomito, LIM.gomito);
  const D = curva(o.uy, DIETRO), M = o.dietro > .12 ? Math.min(.30, curva(o.uy, MEDIO)) : curva(o.uy, MEDIO); e.spallaDietro = o.dietro > D ? (Math.asin(cl(o.dietro, -1, 1)) - Math.asin(D)) * GR : 0; e.spallaMedio = o.medio > M ? (Math.asin(cl(o.medio, -1, 1)) - Math.asin(M)) * GR : 0;
  e.spallaRot = o.teso ? 0 : fuori(o.spallaRot, [curva(o.elev, ROT_INT), curva(o.elev, ROT_EST)]); return e;
}
// A anca, K ginocchio, C caviglia, P punta del piede (contatto); assi del bacino
export function misuraGamba(i, X, Y, Z, A, K, C, P, o = {}) {
  const s = i ? 1 : -1; loc(_a.subVectors(K, A), X, Y, Z, s, _u).normalize(); loc(_a.subVectors(C, K), X, Y, Z, s, _f).normalize(); loc(_a.subVectors(P, C), X, Y, Z, s, _p).normalize();
  const cu = cl(_u.dot(_f), -1, 1); o.ginocchio = Math.acos(cu) * GR; o.ancaElev = Math.acos(cl(-_u.y, -1, 1)) * GR; o.ancaPiano = Math.atan2(-_u.z, _u.x) * GR; o.tesa = cu > .97;
  _q.setFromUnitVectors(_b.set(0, -1, 0), _u); _r0.copy(AVANTI).applyQuaternion(_q); _r1.copy(LATO).applyQuaternion(_q); _g.copy(_f).addScaledVector(_u, -_f.dot(_u)).negate(); if (_g.lengthSq() < 1e-6) _g.copy(_r0); _g.normalize(); o.ancaRot = Math.atan2(_g.dot(_r1), _g.dot(_r0)) * GR;
  // caviglia: angolo tra tibia e linea caviglia-punta; 26 gradi è l'inclinazione naturale di quella linea
  o.caviglia = 90 - 25.8 - Math.acos(cl(_f.dot(_p), -1, 1)) * GR;
  _b.copy(_p).addScaledVector(_f, -_p.dot(_f)); _g.copy(_u).addScaledVector(_f, -_u.dot(_f)); if (o.tesa || _g.lengthSq() < .004 || _b.lengthSq() < .01) { o.piedeLato = 0; return o; } _b.normalize(); _g.normalize(); _h.crossVectors(_f, _g); o.piedeLato = Math.atan2(_b.dot(_h), _b.dot(_g)) * GR; return o;
}
export function eccessiGamba(o, e = {}) {
  const L = curva(o.ancaPiano, ANCA_EL); e.ancaElev = o.ancaElev > L ? o.ancaElev - L : 0; e.ancaRot = o.tesa ? 0 : fuori(o.ancaRot, [curva(o.ancaElev, ANCA_INT), curva(o.ancaElev, ANCA_EST)]); e.ginocchio = fuori(o.ginocchio, LIM.ginocchio); e.caviglia = fuori(o.caviglia, LIM.caviglia); e.piedeLato = fuori(o.piedeLato, LIM.piedeLato); return e;
}
// torace rispetto al bacino, testa rispetto al torace: matrici degli assi [X, Y, Z]
export function misuraColonna(A, B, o = {}, pre = 'schiena') {
  const y = B[1], yx = y.dot(A[0]), yy = y.dot(A[1]), yz = y.dot(A[2]); o[pre + 'Lat'] = Math.asin(cl(yx, -1, 1)) * GR; o[pre + 'Fless'] = Math.atan2(-yz, yy) * GR;
  _q.setFromUnitVectors(_a.set(yx, yy, yz).normalize(), SU); _b.set(B[2].dot(A[0]), B[2].dot(A[1]), B[2].dot(A[2])).applyQuaternion(_q); o[pre + 'Rot'] = Math.atan2(_b.x, _b.z) * GR; return o;
}
export function eccessiColonna(o, e = {}, pre = 'schiena') { const t = LIM[pre + 'Rot'], l = LIM[pre + 'Lat']; e[pre + 'Rot'] = fuori(o[pre + 'Rot'], [-t, t]); e[pre + 'Lat'] = fuori(o[pre + 'Lat'], [-l, l]); e[pre + 'Fless'] = fuori(o[pre + 'Fless'], LIM[pre + 'Fless']); return e; }

// ================================================================ SOLUTORE
// Misure in metri per un corpo di 1,80 m; usa() le cambia secondo l'altezza scelta (TG = altezza / 1,80)
export let L1 = .28, L2 = .25, G1 = .45, G2 = .41, PIEDE = .148;          // omero, avambraccio, femore, tibia, caviglia-punta
export let TG = 1, KL = 1, KT = 1, KM = 1, SCHIENA = .35, BRACCIO = .522, TESO = .495, GAMBA = .845, PUNTA = .0251;
// Proporzioni che cambiano con la statura: chi è basso ha testa più grande e gambe più corte in proporzione, chi è alto il contrario
export function proporzioni(H = 1.8) {
  const s = H / 1.8, kl = s ** 1.12, kb = s ** 1.10, kh = s ** .40, kt = (1.766 * s - .95 * kl - .225 * kh) / .591; return { H, s, kl, kb, kh, kt, km: s ** .95 };
}
let _D = proporzioni(); export const usa = d => { const p = _D; if (d === p) return p; _D = d; TG = d.s; KL = d.kl; KT = d.kt; KM = d.km; L1 = .28 * d.kb; L2 = .25 * d.kb; G1 = .45 * d.kl; G2 = .41 * d.kl; PIEDE = .148 * d.kl; SCHIENA = .35 * d.kt; BRACCIO = L1 + L2 - .008 * d.kb; TESO = L1 + L2 - .035 * d.kb; GAMBA = G1 + G2 - .015 * d.kl; PUNTA = .0895 * d.kl - PIEDE * .4352; LM = L1 + L2 - .006 * d.kb; GM = G1 + G2 - .010 * d.kl; return p; };
export const amb = { dist: null, prese: null, u: null, ku: 1 };            // distanza dalla parete, prese vicine, direzione lungo la parete e quanto conta tenere le ginocchia aperte: li fornisce il motore
// quanto un punto del corpo di raggio q entra nella parete o in una presa sporgente (0 = fuori, 1 = in pieno)
const urto = (P, q) => { let m = 0; if (amb.dist) { const D = amb.dist(P); if (D < q) m = (q - D) / q; } const L = amb.prese; if (L) for (let i = 0; i < L.length; i++) { const h = L[i], x = P.x - h.pos.x, y = P.y - h.pos.y, z = P.z - h.pos.z, a = x * h.n.x + y * h.n.y + z * h.n.z, rr = h.r + q, dd = h.d + q; if (a > dd) continue; const k = (x * x + y * y + z * z - a * a) / (rr * rr) + (a > 0 ? a * a / (dd * dd) : 0); if (k < 1) m = Math.max(m, (1 - Math.sqrt(k)) * 1.2); } return m; };
const RUOTA = 1.4, SOTTO = 2.6, FUORI = 2.6, SCELTA = .25;                                           // quanto pesa un ginocchio girato in dentro o più basso del piede
let LM = L1 + L2 - .006, GM = G1 + G2 - .010; const RAD = 1 / GR, UP = V(0, 1, 0), exp = (dt, k) => 1 - Math.exp(-dt * k);
// costo di un angolo: comodo al centro, scomodo vicino al limite, quasi vietato oltre
const costo = (v, lo, m, hi, w) => { const x = v > m ? (v - m) / (hi - m) : (m - v) / (m - lo); return w * (x * x + (x > .78 ? 9 * (x - .78) * (x - .78) : 0)) + (x > .96 ? 260 * (x - .96) * (x - .96) : 0); };
const barr = (x, w) => w * x * x + (x > .96 ? 260 * (x - .96) * (x - .96) : 0);

// ---- come si chiude la mano su ogni tipo di presa
// A: inclinazione delle tre falangi (0 = lungo la parete verso l'alto, 90 = dritte verso la parete); nodo: articolazione che sta sul bordo
// y, fy: altezza del bordo = y * raggio + fy; z, fz: sporgenza = z * spessore + fz; imb: quanto la mano può ruotare sulla presa; est: estensione comoda del polso
const FAL = [.0435, .0280, .0203], NOCCA = .0925;
export const GRIP = {
  giuga: { A: [30, 88, 118], nodo: 1, y: .735, fy: .0095, z: .80, fz: .007, imb: 40, est: 8, tilt: [0, 58], pol: [.55, .4] },
  anello: { A: [25, 84, 104], nodo: 1, y: .989, fy: .0054, z: .564, fz: .0072, imb: 45, est: 8, tilt: [-4, 58], pol: [.6, .5] },
  tacca: { A: [12, 97, 88], nodo: 2, y: .52, fy: .0078, z: 0, fz: .028, imb: 26, est: 20, tilt: [-20, 48], pol: [.75, .15] },
  svaso: { A: [24, 38, 60], nodo: 0, y: .30, fy: 0, z: .95, fz: .012, imb: 75, est: 14, tilt: [0, 26], pol: [.2, .1] },
  volume: { A: [42, 46, 52], nodo: 0, y: .10, fy: 0, z: .85, fz: .013, imb: 80, est: 14, tilt: [-4, 36], pol: [.15, 0] },
  pinza: { A: [26, 80, 104], nodo: 1, y: .93, fy: .008, z: .62, fz: .006, imb: 50, est: 8, tilt: [0, 52], gira: 18, pol: [.8, 1.1] },
  listello: { A: [14, 96, 90], nodo: 2, y: 0, fy: .0268, z: 0, fz: .028, imb: 16, est: 16, tilt: [-20, 48], pol: [.45, .1] },
  cilindro: { A: [28, 66, 98], nodo: 1, y: 0, fy: .0434, z: 0, fz: .072, imb: 16, est: 6, tilt: [0, 62], pol: [.5, .25] },
  palmo: { A: [3, 8, 12], nodo: 0, y: 0, fy: .015, z: 0, fz: .021, imb: 95, est: 34, tilt: [-3, 12], pol: [.30, .05] },          // mano aperta che spinge sulla parete liscia
  piede: { A: [12, 95, 90], nodo: 2, y: .55, fy: .0078, z: 0, fz: .027, imb: 40, est: 18, tilt: [-20, 48], pol: [.6, .1] },
};
export class Impugna {                                     // la mano i sulla presa h
  constructor() { this.C = V(); this.su = V(); this.r = V(); this.n = V(); }
  metti(h, i, doppia) {
    const G = GRIP[h.tipo] || GRIP.giuga, s = i ? 1 : -1; this.G = G; this.h = h; this.doppia = doppia; this.n.copy(h.n); this.r.crossVectors(h.su, h.n); const a = s * (G.gira || 0) * RAD; this.su.copy(h.su).multiplyScalar(Math.cos(a)).addScaledVector(this.r, Math.sin(a)); this.r.crossVectors(this.su, h.n);
    this.C.copy(h.pos).addScaledVector(this.su, h.r * G.y + G.fy * KM).addScaledVector(h.n, h.d * G.z + G.fz * KM); if (doppia) this.C.addScaledVector(_a.crossVectors(h.su, h.n), s * Math.min(.062 * KM, h.r * .66)); return this;
  }
}
const _c0 = V(), _c1 = V(), _c2 = V(), _qi = new T.Quaternion();
const eccSpalla = o => { const D = curva(o.uy, DIETRO), M = o.dietro > .12 ? Math.min(.30, curva(o.uy, MEDIO)) : curva(o.uy, MEDIO); let e = 0; if (o.dietro > D) e += (o.dietro - D) * 70; if (o.medio > M) e += (o.medio - M) * 70; if (!o.teso) { const lo = curva(o.elev, ROT_INT), hi = curva(o.elev, ROT_EST); e += Math.max(0, lo - o.spallaRot, o.spallaRot - hi); } return e; };
const eccAnca = o => { const L = curva(o.ancaPiano, ANCA_EL); let e = Math.max(0, o.ancaElev - L); if (!o.tesa) e += Math.max(0, curva(o.ancaElev, ANCA_INT) - o.ancaRot, o.ancaRot - curva(o.ancaElev, ANCA_EST)); return e; };
const _up = V(), _hx = V(), _hy = V(), _hz = V(), _W = V(), _E = V(), _d = V(), _gg = V(), _k = V(), _o = {}, _T = V(), _C = V(), _P = V();
function polsoSu(R, psi, tilt) {                           // posizione del polso e assi della mano, dato quanto è ruotata (psi) e staccata dalla parete (tilt)
  const cp = Math.cos(psi * RAD), sp = Math.sin(psi * RAD), ca = Math.cos(tilt * RAD), sa = Math.sin(tilt * RAD), G = R.G; _up.copy(R.su).multiplyScalar(cp).addScaledVector(R.r, sp);
  _hy.copy(_up).multiplyScalar(ca).addScaledVector(R.n, -sa); _hz.copy(R.n).multiplyScalar(-ca).addScaledVector(_up, -sa); _hx.crossVectors(_hy, _hz); _W.copy(R.C);
  for (let k = 0; k < G.nodo; k++) { const A = G.A[k] * RAD; _W.addScaledVector(_up, -FAL[k] * KM * Math.cos(A)).addScaledVector(R.n, FAL[k] * KM * Math.sin(A)); } _W.addScaledVector(_hy, -NOCCA * KM);
}
const M4 = new T.Matrix4(), _g4 = V(), _k2 = V(), _ax = V(), _g0 = V(), _g1 = V(), _g2 = V(), _g3 = V(), _u2 = V(), _f2 = V(), _x1 = V(), _y1 = V(), _z1 = V(), _dir = V(), _lat = V();
const ruotaG = (out, base, an) => out.copy(base).multiplyScalar(Math.cos(an)).addScaledVector(_a.crossVectors(_ax, base), Math.sin(an));
// porta la direzione o.g verso la direzione d attorno all'asse _ax; per i giri ampi prova i due versi e prende il più comodo
function gira(o, d, dt, k, vmax, val) {
  _g1.copy(d).addScaledVector(_ax, -d.dot(_ax)); if (_g1.lengthSq() < 1e-6) return; _g1.normalize(); let an = Math.atan2(_a.crossVectors(o.g, _g1).dot(_ax), o.g.dot(_g1));
  if (Math.abs(an) < .9) o.lungo = 0; else if (val && !o.lungo) { let c1 = 0, c2 = 0; const al = an > 0 ? an - 2 * Math.PI : an + 2 * Math.PI, ax0 = _k3.copy(_ax); for (const t of [.25, .5, .75]) { _ax.copy(ax0); ruotaG(_g4, o.g, an * t); c1 = Math.max(c1, val(_g4)); _ax.copy(ax0); ruotaG(_g4, o.g, al * t); c2 = Math.max(c2, val(_g4)); } _ax.copy(ax0); o.lungo = c2 < c1 * .8 ? (al > 0 ? 1 : -1) : 2; }
  if (o.lungo === 1 && an < 0) an += 2 * Math.PI; else if (o.lungo === -1 && an > 0) an -= 2 * Math.PI; const v = cl(an * exp(dt, k), -vmax * dt, vmax * dt); ruotaG(_g2, o.g, v); o.g.copy(_g2).normalize();
}
const _P4 = V(), _k3 = V(), _P3 = V(), _g5 = V(), _g6 = V();
// o.go = direzione migliore attorno all'asse _ax: ricerca vicina, e ogni tanto su tutto il giro se la posizione resta scomoda
function cerca(o, val, dt, c) {
  const ax0 = _k3.copy(_ax), pr = an => { _ax.copy(ax0); ruotaG(_g5, o.go, an); return val(_g5); };
  for (let z = 0; z < 2; z++) { let ok = false; for (const q of [1, -1]) { const n = pr(q * o.passi[0]); if (n < c - 1e-5) { c = n; o.go.copy(_g5).normalize(); ok = true; break; } } o.passi[0] = ok ? Math.min(.4, o.passi[0] * 1.5) : Math.max(.02, o.passi[0] * .5); }
  o.tg = (o.tg ?? .1) - dt; if (o.tg < 0) { o.tg = .12; if (c > 1.3) { let m = c; _g6.copy(o.go); for (let k = 1; k < 14; k++) { const n = pr(k * Math.PI / 7); if (n < m * .85 - .05) { m = n; _g6.copy(_g5); } } if (m < c) { o.go.copy(_g6).normalize(); o.passi[0] = .15; c = m; } } } _ax.copy(ax0); return c;
}
export class Braccio {
  constructor(i) {
    this.i = i; this.s = i ? 1 : -1; this.S = V(); this.E = V(); this.W = V(); this.Q = new T.Quaternion(); this.cer = V(); this.g = V(this.s * .5, -.7, .5); this.go = this.g.clone(); this.psi = this.psio = 0; this.tilt = this.tilto = 10; this.rho = 0; this.passi = [.2, 4, 4]; this.costo = 0; this.co = 0; this.tc = 0; this.nuovo = true; this.dita = [.15, .2, .12, .1, 0]; this.m = {}; this.e = {}; this.ecc = 0;
  }
  // costo della posizione con la mano sulla presa R; scrivi = tieni il risultato
  valuta(B, S, R, g, psi, tilt, scrivi) {
    polsoSu(R, psi, tilt); const G = R.G; let c = this.arto(B, S, _W, g, _hx, _hy, _hz, -G.est);
    c += barr(Math.abs(psi) / G.imb, .45) + (tilt < G.tilt[0] ? .12 * (G.tilt[0] - tilt) ** 2 : tilt > G.tilt[1] ? .12 * (tilt - G.tilt[1]) ** 2 : 0);
    if (scrivi) { this.W.copy(_W); this.E.copy(_E); this.Q.setFromRotationMatrix(M4.makeBasis(_hx, _hy, _hz)); const A = G.A, d = this.dita; d[0] = (A[0] - tilt) * RAD; d[1] = (A[1] - A[0]) * RAD; d[2] = (A[2] - A[1]) * RAD; d[3] = G.pol[0]; d[4] = G.pol[1]; } return c;
  }
  piega(S, W, g) {                                         // dalla spalla S al polso W con il gomito verso g: scrive _E (gomito) e _k (polso raggiunto)
    _d.subVectors(W, S); const L = _d.length() || 1e-6, Lc = cl(L, .155 * TG, LM); _d.multiplyScalar(1 / L); _gg.copy(g).addScaledVector(_d, -g.dot(_d)); if (_gg.lengthSq() < 1e-8) _gg.set(this.s * .5, -.7, .5).addScaledVector(_d, -(this.s * .5 * _d.x - .7 * _d.y + .5 * _d.z)); _gg.normalize();
    const cA = cl((L1 * L1 + Lc * Lc - L2 * L2) / (2 * L1 * Lc), -1, 1), h = L1 * Math.sqrt(Math.max(0, 1 - cA * cA)); _E.copy(S).addScaledVector(_d, L1 * cA).addScaledVector(_gg, h); if (Lc !== L) _k.copy(S).addScaledVector(_d, Lc); else _k.copy(W); return L;
  }
  arto(B, S, W, g, hx, hy, hz, fl) {                       // quanto è scomodo il braccio in questa posizione
    const L = this.piega(S, W, g), o = misuraAssi(this.s, B.X, B.Y, B.Z, S, _E, _k, hx, hy, hz, _o); this.gom = o.gomito; let c = L > LM ? 3 * ((L - LM) / (.03 * TG)) ** 2 : L < .27 * TG ? 3 * ((.27 * TG - L) / (.045 * TG)) ** 2 : 0;
    if (hx) c += costo(o.polsoFless, -58, fl, 52, .9) + costo(o.polsoDev, LIM.polsoDev[0], -4, LIM.polsoDev[1], .9) + costo(o.avambraccio, LIM.avambraccio[0], -5, LIM.avambraccio[1], .4);
    const D = curva(o.uy, DIETRO), Mm = o.dietro > .12 ? Math.min(.30, curva(o.uy, MEDIO)) : curva(o.uy, MEDIO); if (o.dietro > 0) c += barr(o.dietro / D, .5); if (o.medio > 0) c += barr(o.medio / Mm, .5);
    if (!o.teso) { const lo = curva(o.elev, ROT_INT), hi = curva(o.elev, ROT_EST); c += costo(o.spallaRot, lo, (lo + hi) * .5 + 6, hi, .35); } if (o.gomito > 135) c += .02 * (o.gomito - 135) ** 2;
    c += .30 * (1 + _gg.y);                                 // il gomito scende per il suo peso
    { const q = urto(_E, .062 * TG); if (q) c += 5 * q + 22 * q * q; }
    _T.subVectors(_E, S); const tx = _T.dot(B.X) * this.s + .19 * TG, ty = _T.dot(B.Y), tz = _T.dot(B.Z); if (ty < .02 && ty > -.5 * TG) { const q = (tx / (.20 * TG)) ** 2 + (tz / (.135 * TG)) ** 2; if (q < 1) c += 6 * (1 - q); }   // il gomito non entra nel busto
    return c;
  }
  ruotaG(out, base, an) { return out.copy(base).multiplyScalar(Math.cos(an)).addScaledVector(_a.crossVectors(_ax, base), Math.sin(an)); }
  asse(S, W, base) { _ax.subVectors(W, S).normalize(); base.addScaledVector(_ax, -base.dot(_ax)); if (base.lengthSq() < 1e-6) base.set(this.s * .5, -.7, .5).addScaledVector(_ax, -(this.s * .5 * _ax.x - .7 * _ax.y + .5 * _ax.z)); return base.normalize(); }
  // un giro di ricerca locale attorno alla soluzione migliore
  locale(B, S, R, giri = 1) {
    const st = this.passi, G = R.G; polsoSu(R, this.psio, this.tilto); this.asse(S, _W, this.go); let c = this.valuta(B, S, R, this.go, this.psio, this.tilto);
    for (let z = 0; z < giri; z++) for (let k = 0; k < 3; k++) {
      let meglio = false; for (const q of [1, -1]) {
        const v = q * st[k]; let n; if (k === 0) { this.ruotaG(_g1, this.go, v); n = this.valuta(B, S, R, _g1, this.psio, this.tilto); if (n < c - 1e-5) { this.go.copy(_g1).normalize(); c = n; meglio = true; break; } }
        else if (k === 1) { n = this.valuta(B, S, R, this.go, this.psio + v, this.tilto); if (n < c - 1e-5) { this.psio += v; c = n; meglio = true; break; } } else { n = this.valuta(B, S, R, this.go, this.psio, this.tilto + v); if (n < c - 1e-5) { this.tilto += v; c = n; meglio = true; break; } }
      } st[k] = meglio ? Math.min(st[k] * 1.5, k ? 9 : .4) : Math.max(st[k] * .55, k ? .6 : .025);
    } return this.co = c;
  }
  // ricerca completa: tutte le direzioni del gomito
  tutto(B, S, R) {
    const G = R.G; _d.subVectors(R.C, S).normalize(); const ga = Math.atan2(_d.dot(R.r), _d.dot(R.su)) * GR, be = Math.atan2(-_d.dot(R.n), Math.max(.15, Math.hypot(_d.dot(R.su), _d.dot(R.r)))) * GR, p0 = cl(ga * .55, -G.imb * .75, G.imb * .75), t0 = cl(be - G.est, G.tilt[0] + 1, G.tilt[1] - 1); let mc = 1e9, mp = 0, mt = 0;
    polsoSu(R, p0, t0); _g0.set(0, -1, 0).addScaledVector(B.X, this.s * .5).addScaledVector(B.Z, .3); this.asse(S, _W, _g0); const L = [];
    for (let k = 0; k < 12; k++) { this.asse(S, _W, _g0); this.ruotaG(this.go, _g0, k * Math.PI / 6); this.psio = p0; this.tilto = t0; this.passi[0] = .25; this.passi[1] = this.passi[2] = 7; const c = this.locale(B, S, R, 3); L.push([c, this.go.clone(), this.psio, this.tilto]); } L.sort((a, b) => a[0] - b[0]);
    for (const q of L.slice(0, 3)) { this.go.copy(q[1]); this.psio = q[2]; this.tilto = q[3]; this.passi[0] = .15; this.passi[1] = this.passi[2] = 4; const c = this.locale(B, S, R, 12); if (c < mc) { mc = c; _g2.copy(this.go); mp = this.psio; mt = this.tilto; } }
    this.go.copy(_g2); this.psio = mp; this.tilto = mt; this.passi[0] = .06; this.passi[1] = this.passi[2] = 1.5; return this.co = mc;
  }
  // segue la presa nel tempo: la soluzione si sposta con continuità, senza scatti
  segui(B, S, R, dt, subito, guida) {
    if (guida && (this.nuovo || subito)) { this.copia(guida); this.locale(B, S, R, 2); this.g.copy(this.go); this.psi = this.psio; this.tilt = this.tilto; this.nuovo = false; this.tc = .3; }
    else if (this.nuovo || subito) { this.tutto(B, S, R); this.g.copy(this.go); this.psi = this.psio; this.tilt = this.tilto; this.nuovo = false; this.tc = .3; }
    else {
      this.locale(B, S, R, 1); if (guida) { const c = this.valuta(B, S, R, guida.go, guida.psio, guida.tilto); if (c < this.co * .9 - .03) { this.copia(guida); this.co = c; } }
      this.tc -= dt; if (this.tc < 0) { this.tc = guida ? .9 : .35; if (this.co > (guida ? 3 : 1.6)) { const c = this.co, p = this.psio, t = this.tilto; _g3.copy(this.go); if (this.tutto(B, S, R) > c * .8 - .1) { this.go.copy(_g3); this.psio = p; this.tilto = t; this.co = c; } } }
      this.psi += (this.psio - this.psi) * exp(dt, 13); this.tilt += (this.tilto - this.tilt) * exp(dt, 13); polsoSu(R, this.psi, this.tilt); _k2.copy(_W); this.verso(S, _k2, dt, 13, 9, g => this.valuta(B, S, R, g, this.psi, this.tilt));
    }
    return this.fine(B, S, R);
  }
  fine(B, S, R) { polsoSu(R, this.psi, this.tilt); this.dentro(B, S, _k2.copy(_W)); this.costo = this.valuta(B, S, R, this.g, this.psi, this.tilt, true); this.stringi(B, S, R.C); return this.chiudi(B, S); }
  polso(R) { polsoSu(R, this.psio, this.tilto); this.W.copy(_W); }
  copia(a) { this.go.copy(a.go); this.psio = a.psio; this.tilto = a.tilto; this.passi[0] = .08; this.passi[1] = this.passi[2] = 1.5; }
  // la spalla ha l'ultima parola sul gomito: se la direzione disegnata è impossibile prende la più vicina possibile
  dentro(B, S, W) {
    const ecc = g => { this.piega(S, W, g); const o = misuraAssi(this.s, B.X, B.Y, B.Z, S, _E, _k, null, null, null, _o); return eccSpalla(o); }; this.asse(S, W, this.g); let m = ecc(this.g), an = 0; if (m < .8) return 0; const ax0 = _k3.copy(_ax);
    fuoriG: for (let k = 1; k <= 26; k++) for (const q of [1, -1]) { _ax.copy(ax0); ruotaG(_g1, this.g, q * k * .12); const n = ecc(_g1); if (n < .8) { m = n; an = q * k * .12; break fuoriG; } if (n < m - 1.5) { m = n; an = q * k * .12; } }
    if (an) { const v = this.vmx || this.vm0 || .28; an = cl(an, -v, v); _ax.copy(ax0); ruotaG(_g1, this.g, an); this.g.copy(_g1).normalize(); } return m;
  }
  telaio(B, S) { _u2.subVectors(this.E, S).normalize(); _f2.subVectors(this.W, this.E).normalize(); this.cer.crossVectors(_u2, _f2).multiplyScalar(this.s); if (this.cer.lengthSq() < 1e-6) this.cer.copy(B.X); this.cer.normalize(); _g3.copy(_u2).addScaledVector(_f2, -_u2.dot(_f2)).negate(); if (_g3.lengthSq() < 1e-6) _g3.crossVectors(this.cer, _f2); _g3.normalize(); }
  // blocco finale di polso e avambraccio: se serve è la mano a ruotare sulla presa, con il punto di contatto C che resta fermo
  stringi(B, S, C) {
    if (C) _c0.subVectors(C, this.W).applyQuaternion(_qi.copy(this.Q).invert()); this.gir = 0; let cor = 0;
    for (let z = 0; z < 8; z++) {
      M4.makeRotationFromQuaternion(this.Q); _x1.setFromMatrixColumn(M4, 0); _y1.setFromMatrixColumn(M4, 1); _z1.setFromMatrixColumn(M4, 2); misuraAssi(this.s, B.X, B.Y, B.Z, S, this.E, this.W, _x1, _y1, _z1, _o);
      const ro = cl(_o.avambraccio, -82, 85), th = cl(_o.polsoFless, -67, 72), de = cl(_o.polsoDev, -33, 20), q = Math.abs(ro - _o.avambraccio) + Math.abs(th - _o.polsoFless) + Math.abs(de - _o.polsoDev); if (!z) this.gir = q; if (q < .6) break;
      this.telaio(B, S); componi(this.s, _f2, this.cer, _g3, ro + cor, th, de, this.Q);
      M4.makeRotationFromQuaternion(this.Q); _x1.setFromMatrixColumn(M4, 0); _y1.setFromMatrixColumn(M4, 1); _z1.setFromMatrixColumn(M4, 2); misuraAssi(this.s, B.X, B.Y, B.Z, S, this.E, this.W, _x1, _y1, _z1, _o); { let k = ro - _o.avambraccio; if (k > 180) k -= 360; if (k < -180) k += 360; cor = cl(cor + k, -45, 45); componi(this.s, _f2, this.cer, _g3, ro + cor, th, de, this.Q); } if (!C) continue; _W.copy(_c0).applyQuaternion(this.Q); _W.subVectors(C, _W); this.piega(S, _W, this.g); this.E.copy(_E); this.W.copy(_k);
    }
    this.err = C ? _W.copy(_c0).applyQuaternion(this.Q).add(this.W).distanceTo(C) : 0; return this;
  }
  verso(S, W, dt, k, vmax, val) { this.asse(S, W, this.g); return gira(this, this.go, dt, k, vmax, val); }
  chiudi(B, S) {                                           // asse del gomito e controllo finale
    this.S.copy(S);
    this.telaio(B, S); misuraBraccio(this.i, B.X, B.Y, B.Z, S, this.E, this.W, this.Q, this.m); eccessiBraccio(this.m, this.e); let q = 0; for (const k in this.e) q += Math.abs(this.e[k]); this.ecc = q; return this;
  }
  // braccio libero: il polso va in W, il palmo guarda verso P quanto permette l'avambraccio. Qd = orientamento richiesto (mano che va verso una presa)
  libero(B, S, W, P, dt, subito, Qd, gd, kd = 0, fl = -6) {
    if (Qd) { M4.makeRotationFromQuaternion(Qd); _x1.setFromMatrixColumn(M4, 0); _y1.setFromMatrixColumn(M4, 1); _z1.setFromMatrixColumn(M4, 2); } const hx = Qd ? _x1 : null, val = g => this.arto(B, S, W, g, hx, _y1, _z1, fl) + (gd ? .7 * kd * (1 - _gg.dot(gd)) : 0);
    this.asse(S, W, this.go); let c = val(this.go); if (this.nuovo || subito) { _g0.copy(this.go); for (let k = 1; k < 16; k++) { this.ruotaG(_g1, _g0, k * Math.PI / 8); const n = val(_g1); if (n < c) { c = n; this.go.copy(_g1); } } this.passi[0] = .15; }
    c = cerca(this, val, dt, c); if (this.nuovo || subito) { c = cerca(this, val, 0, c); cerca(this, val, 0, c); this.g.copy(this.go); } else this.verso(S, W, dt, 18, 12, val);
    if (this.dentro(B, S, W) > 1.2) { // nessun gomito possibile con il polso qui: il polso si avvicina al davanti del corpo quanto basta
      _c1.copy(S).addScaledVector(B.X, this.s * .09 * TG).addScaledVector(B.Y, -.24 * TG).addScaledVector(B.Z, -.27 * TG); _c2.copy(W); let k = 1; const g0 = _g6.copy(this.g); for (; k < 9; k++) { W.lerpVectors(_c2, _c1, k / 8); this.g.copy(g0); this.vmx = 9; const e = this.dentro(B, S, W); this.vmx = 0; if (e < 1.2) break; } this.g.copy(g0); this.tau = (this.tau || 0) + (Math.min(1, k / 8) - (this.tau || 0)) * exp(dt || .016, 16); W.lerpVectors(_c2, _c1, this.tau); this.dentro(B, S, W); } else if (this.tau > .01) { this.tau *= Math.exp(-(dt || .016) * 9); _c1.copy(S).addScaledVector(B.X, this.s * .09 * TG).addScaledVector(B.Y, -.24 * TG).addScaledVector(B.Z, -.27 * TG); W.lerp(_c1, this.tau); this.dentro(B, S, W); }
    this.costo = val(this.g); this.E.copy(_E); this.W.copy(_k); this.nuovoL = this.nuovo; this.nuovo = false; this.telaio(B, S);
    let ro, th = fl, de = -2; if (Qd) { misuraAssi(this.s, B.X, B.Y, B.Z, S, this.E, this.W, _x1, _y1, _z1, _o); ro = cl(_o.avambraccio, -80, 82); th = cl(_o.polsoFless, -62, 66); de = cl(_o.polsoDev, -31, 18); this.rho = ro; }
    else { ro = cl(Math.atan2(P.dot(_g3), -P.dot(this.cer)) * GR, -62, 66); if (subito || this.nuovoL) this.rho = ro; else this.rho += (ro - this.rho) * exp(dt, 10); ro = this.rho; }
    componi(this.s, _f2, this.cer, _g3, ro, th, de, this.Q); this.stringi(B, S, null); return this.chiudi(B, S);
  }
}
// mano nel mondo a partire dagli angoli: rotazione dell'avambraccio, flessione e inclinazione del polso
function componi(s, f, cer, g2, ro, th, de, Q) {
  const r = ro * RAD, t = th * RAD, d = de * RAD; _hz.copy(cer).multiplyScalar(-Math.cos(r)).addScaledVector(g2, Math.sin(r)).normalize(); _hx.crossVectors(f, _hz); _hy.copy(f).multiplyScalar(Math.cos(d)).addScaledVector(_hx, s * Math.sin(d)); _hx.multiplyScalar(Math.cos(d)).addScaledVector(f, -s * Math.sin(d));
  _a.copy(_hy).multiplyScalar(Math.cos(t)).addScaledVector(_hz, Math.sin(t)); _hz.multiplyScalar(Math.cos(t)).addScaledVector(_hy, -Math.sin(t)); Q.setFromRotationMatrix(M4.makeBasis(_hx, _a, _hz));
}

// ---------------------------------------------------------------- GAMBA
// punta del piede con la caviglia rilassata: segue la tibia, senza storcersi
const _P5 = V(); function rilassa(B, A, K, C, out) { _f2.subVectors(C, K).normalize(); _u2.subVectors(K, A).normalize(); _g3.copy(_u2).addScaledVector(_f2, -_u2.dot(_f2)); if (_g3.lengthSq() < .01) _g3.copy(B.Z).negate().addScaledVector(_f2, B.Z.dot(_f2)); _g3.normalize(); return out.copy(C).addScaledVector(_f2, PIEDE * Math.cos(42 * RAD)).addScaledVector(_g3, PIEDE * Math.sin(42 * RAD)); }
export class Gamba {
  constructor(i) { this.fissa = null; /* gancio: la caviglia sta qui, si cerca solo il ginocchio */ this.vmx = 0; this.vm0 = .16; this.i = i; this.s = i ? 1 : -1; this.K = V(); this.C = V(); this.g = V(this.s * .5, .2, -.8); this.go = this.g.clone(); this.yaw = this.yawo = 18; this.fi = this.fio = 20; this.passi = [.2, 5, 5]; this.nuovo = true; this.flo = -6; this.m = {}; this.e = {}; this.ecc = 0; this.costo = 0; this.co = 0; this.tc = 0; }
  // P punto d'appoggio della punta, H direzione in cui guarda il piede (orizzontale), fi0 inclinazione comoda
  caviglia(P, H, yaw, fi, out) { if (this.fissa) return out.copy(this.fissa); const y = yaw * RAD, f = fi * RAD; _lat.crossVectors(H, UP); _dir.copy(H).multiplyScalar(Math.cos(y) * Math.cos(f)).addScaledVector(_lat, this.s * Math.sin(y) * Math.cos(f)).addScaledVector(UP, -Math.sin(f)); return out.copy(P).addScaledVector(_dir, -PIEDE); }
  piega(B, A, C, g) {
    _d.subVectors(C, A); const L = _d.length() || 1e-6, Lc = cl(L, .24 * KL, GM); _d.multiplyScalar(1 / L); _gg.copy(g).addScaledVector(_d, -g.dot(_d)); if (_gg.lengthSq() < 1e-8) _gg.copy(B.Z).negate().addScaledVector(_d, B.Z.dot(_d)); _gg.normalize(); const cA = cl((G1 * G1 + Lc * Lc - G2 * G2) / (2 * G1 * Lc), -1, 1), h = G1 * Math.sqrt(Math.max(0, 1 - cA * cA)); _E.copy(A).addScaledVector(_d, G1 * cA).addScaledVector(_gg, h);
    if (L !== Lc) _k.copy(A).addScaledVector(_d, Lc); else _k.copy(C); return L;
  }
  arto(B, A, C, P, g) {
    const L = this.piega(B, A, C, g), o = misuraGamba(this.i, B.X, B.Y, B.Z, A, _E, _k, P, _o); let c = L > GM ? 3 * ((L - GM) / (.03 * KL)) ** 2 : L < .30 * KL ? 3 * ((.30 * KL - L) / (.05 * KL)) ** 2 : 0;
    c += barr(o.ancaElev / curva(o.ancaPiano, ANCA_EL), .4) + costo(o.ginocchio, -20, 55, 146, .12) + costo(o.caviglia, LIM.caviglia[0], 8, LIM.caviglia[1], .4); if (!o.tesa) {
      // a gamba piegata l'anca si apre: ginocchio verso l'esterno (a rana). In dentro ci va solo se serve davvero, come nel tallonaggio d'anca in strapiombo
      const lo = curva(o.ancaElev, ANCA_INT), hi = curva(o.ancaElev, ANCA_EST), pg = cl((o.ginocchio - 32) / 40, 0, 1), me = 14 + 14 * pg, R = o.ancaRot; c += R > me ? costo(R, lo, me, hi, .4) : costo(R, lo, me, hi, .4 + RUOTA * pg) ; c += costo(o.piedeLato, LIM.piedeLato[0], 6, LIM.piedeLato[1], .4);
      // visto da dietro il ginocchio punta fuori, dalla parte del suo fianco. In strapiombo conta meno: lì girarlo in dentro è una tecnica vera
      if (this.fissa) {} else if (amb.u && pg > 0) { const f = .45 - _gg.dot(amb.u) * this.s; if (f > 0) c += pg * amb.ku * FUORI * f * f; }
      // il ginocchio sta sopra il piede che spinge, mai sotto
      const su = this.fissa ? 0 : cl((A.y - C.y + .06 * KL) / (.20 * KL), 0, 1); if (su > 0) { const d = (C.y + .13 * KL - _E.y) / (.13 * KL); if (d > 0) c += su * SOTTO * d * d; }
    }
    { const q = urto(_E, .078 * TG); if (q) c += 5 * q + 26 * q * q; } return c;
  }
  valuta(B, A, P, H, fi0, g, yaw, fi) { this.caviglia(P, H, yaw, fi, _C); if (this.fissa) return this.arto(B, A, _C, P, g); return this.arto(B, A, _C, P, g) + costo(yaw, -55, 16, 72, .22) + costo(fi, this.flo, fi0, 62, .25); }
  // giudizio veloce su un appoggio: serve a scegliere dove mettere i piedi
  rapido(B, A, P, H, fi0, giri = 1) { const ku = amb.ku; amb.ku = ku * SCELTA; const c = this.rapido_(B, A, P, H, fi0, giri); amb.ku = ku; return c; }          // per scegliere, il ginocchio in fuori conta meno: ci pensa poi il corpo ad aprirsi
  rapido_(B, A, P, H, fi0, giri) { let c = 1e9, my = 0; for (const y of [-12, 22]) { this.caviglia(P, H, y, fi0, _C); _g0.copy(B.Z).negate().addScaledVector(B.X, this.s * .5).addScaledVector(B.Y, .2); this.asse(A, _C, _g0, B); for (const k of [-.7, 0, .7, 1.3]) { ruotaG(_g1, _g0, k * this.s); const n = this.valuta(B, A, P, H, fi0, _g1, y, fi0); if (n < c) { c = n; my = y; _g3.copy(_g1); } this.asse(A, _C, _g0, B); } } if (c > .7 && c < 60) { this.go.copy(_g3); this.yawo = my; this.fio = fi0; this.passi[0] = .22; this.passi[1] = this.passi[2] = 8; c = this.locale(B, A, P, H, fi0, giri + 1); } return c; }
  ultimoK() { return _E; }
  asse(A, C, base, B) { _ax.subVectors(C, A).normalize(); base.addScaledVector(_ax, -base.dot(_ax)); if (base.lengthSq() < 1e-6) base.copy(B.Z).negate().addScaledVector(B.X, this.s * .4).addScaledVector(_ax, 0); base.addScaledVector(_ax, -base.dot(_ax)); return base.normalize(); }
  locale(B, A, P, H, fi0, giri = 1) {
    const st = this.passi; this.caviglia(P, H, this.yawo, this.fio, _C); this.asse(A, _C, this.go, B); let c = this.valuta(B, A, P, H, fi0, this.go, this.yawo, this.fio); const rG = ruotaG;
    for (let z = 0; z < giri; z++) for (let k = 0; k < 3; k++) {
      let ok = false; for (const q of [1, -1]) { const v = q * st[k]; let n; if (k === 0) { rG(_g1, this.go, v); n = this.valuta(B, A, P, H, fi0, _g1, this.yawo, this.fio); if (n < c - 1e-5) { this.go.copy(_g1).normalize(); c = n; ok = true; break; } } else if (k === 1) { n = this.valuta(B, A, P, H, fi0, this.go, this.yawo + v, this.fio); if (n < c - 1e-5) { this.yawo += v; c = n; ok = true; break; } } else { n = this.valuta(B, A, P, H, fi0, this.go, this.yawo, this.fio + v); if (n < c - 1e-5) { this.fio += v; c = n; ok = true; break; } } } st[k] = ok ? Math.min(st[k] * 1.5, k ? 10 : .4) : Math.max(st[k] * .55, k ? .8 : .03);
    } return this.co = c;
  }
  tutto(B, A, P, H, fi0) {
    let mc = 1e9; const L = [], rG = ruotaG; for (const y of [-22, 18, 48]) for (let k = 0; k < 8; k++) { this.yawo = y; this.fio = fi0; this.caviglia(P, H, y, fi0, _C); _g0.copy(B.Z).negate().addScaledVector(B.X, this.s * .5).addScaledVector(B.Y, .2); this.asse(A, _C, _g0, B); rG(this.go, _g0, (k - 3.5) * .5); this.passi[0] = .25; this.passi[1] = this.passi[2] = 7; const c = this.locale(B, A, P, H, fi0, 2); L.push([c, this.go.clone(), this.yawo, this.fio]); } L.sort((a, b) => a[0] - b[0]); let my, mf;
    for (const q of L.slice(0, 3)) { this.go.copy(q[1]); this.yawo = q[2]; this.fio = q[3]; this.passi[0] = .15; this.passi[1] = this.passi[2] = 4; const c = this.locale(B, A, P, H, fi0, 9); if (c < mc) { mc = c; _g2.copy(this.go); my = this.yawo; mf = this.fio; } } this.go.copy(_g2); this.yawo = my; this.fio = mf; this.passi[0] = .06; this.passi[1] = this.passi[2] = 1.5; return this.co = mc;
  }
  // piede appoggiato in P: trova ginocchio e caviglia
  appoggio(B, A, P, H, fi0, dt, subito, guida) {
    if (guida && (this.nuovo || subito)) { this.copia(guida); this.locale(B, A, P, H, fi0, 2); this.g.copy(this.go); this.yaw = this.yawo; this.fi = this.fio; this.nuovo = false; this.tc = .3; }
    else if (this.nuovo || subito) { this.tutto(B, A, P, H, fi0); this.g.copy(this.go); this.yaw = this.yawo; this.fi = this.fio; this.nuovo = false; this.tc = .3; }
    else { this.locale(B, A, P, H, fi0, 1); if (guida) { const c = this.valuta(B, A, P, H, fi0, guida.go, guida.yawo, guida.fio); if (c < this.co * .9 - .03) { this.copia(guida); this.co = c; } } this.tc -= dt; if (this.tc < 0) { this.tc = guida ? .9 : .4; if (this.co > (guida ? 3 : 1.6)) { const c = this.co, y = this.yawo, f = this.fio; _g3.copy(this.go); if (this.tutto(B, A, P, H, fi0) > c * .8 - .1) { this.go.copy(_g3); this.yawo = y; this.fio = f; this.co = c; } } } this.yaw += (this.yawo - this.yaw) * exp(dt, 11); this.fi += (this.fio - this.fi) * exp(dt, 11); this.caviglia(P, H, this.yaw, this.fi, _C); _k2.copy(_C); this.verso(A, _k2, B, dt, 13, 9, g => this.valuta(B, A, P, H, fi0, g, this.yaw, this.fi)); }
    return this.fine(B, A, P, H, fi0);
  }
  fine(B, A, P, H, fi0) { this.caviglia(P, H, this.yaw, this.fi, _C); this.dentro(B, A, _k2.copy(_C)); this.costo = this.valuta(B, A, P, H, fi0, this.g, this.yaw, this.fi); this.K.copy(_E); this.C.copy(_k); this.stringi(B, A, P); return this.chiudi(B, A, P); }
  copia(a) { this.go.copy(a.go); this.yawo = a.yawo; this.fio = a.fio; this.passi[0] = .08; this.passi[1] = this.passi[2] = 1.5; }
  // l'anca ha l'ultima parola sul ginocchio
  dentro(B, A, C) {
    const ecc = g => { this.piega(B, A, C, g); return eccAnca(misuraGamba(this.i, B.X, B.Y, B.Z, A, _E, _k, _P4.copy(_k).addScaledVector(B.Z, -PIEDE), _o)); }; this.asse(A, C, this.g, B); let m = ecc(this.g), an = 0; if (m < .8) return 0; const ax0 = _k3.copy(_ax);
    fuoriG: for (let k = 1; k <= 26; k++) for (const q of [1, -1]) { _ax.copy(ax0); ruotaG(_g1, this.g, q * k * .12); const n = ecc(_g1); if (n < .8) { m = n; an = q * k * .12; break fuoriG; } if (n < m - 1.5) { m = n; an = q * k * .12; } }
    if (an) { const v = this.vmx || this.vm0 || .28; an = cl(an, -v, v); _ax.copy(ax0); ruotaG(_g1, this.g, an); this.g.copy(_g1).normalize(); } return m;
  }
  // blocco finale della caviglia: il piede ruota attorno alla punta, che resta ferma sull'appoggio
  stringi(B, A, P) { if (this.fissa) { this.err = this.C.distanceTo(this.fissa); return this; } for (let z = 0; z < 6; z++) { misuraGamba(this.i, B.X, B.Y, B.Z, A, this.K, this.C, P, _o); if (_o.caviglia > -29 && _o.caviglia < 49 && _o.piedeLato > -32 && _o.piedeLato < 39) break; _P4.copy(P); this.limita(A, _P4); _C.copy(this.C).add(P).sub(_P4); this.piega(B, A, _C, this.g); this.K.copy(_E); this.C.copy(_k); } this.err = Math.abs(this.C.distanceTo(P) - PIEDE); return this; }
  verso(A, C, B, dt, k, vmax, val) { this.asse(A, C, this.g, B); gira(this, this.go, dt, k, vmax, val); }
  possibile(B, A, C, dt = .016) {
    const e0 = this.dentro(B, A, C); if (e0 < 1.2 && !(this.tau > .01)) return; _c1.copy(A).addScaledVector(B.X, this.s * .10 * KL).addScaledVector(B.Y, -.66 * KL).addScaledVector(B.Z, -.22 * KL); _c2.copy(C); let k = 0; const g0 = _g6.copy(this.g);
    if (e0 >= 1.2) for (k = 1; k < 11; k++) { C.lerpVectors(_c2, _c1, k / 10); this.g.copy(g0); this.vmx = 9; const e = this.dentro(B, A, C); this.vmx = 0; if (e < 1.2) break; } this.g.copy(g0); this.tau = (this.tau || 0) + (Math.min(1, k / 10) - (this.tau || 0)) * exp(dt, k ? 16 : 9); C.lerpVectors(_c2, _c1, this.tau); this.dentro(B, A, C);
  }
  // caviglia già decisa (camminata, atterraggio, gamba nel vuoto): trova solo il ginocchio. molle = piede rilassato, la punta segue la tibia
  ginocchio(B, A, C, P, dt, subito, molle) {
    this.asse(A, C, this.go, B); const val = molle ? g => { this.piega(B, A, C, g); return this.arto(B, A, C, rilassa(B, A, _E, _k, _P5), g); } : g => this.arto(B, A, C, P, g); let c = val(this.go); if (this.nuovo || subito) { _g0.copy(this.go); for (let k = 1; k < 12; k++) { ruotaG(_g1, _g0, k * Math.PI / 6); const n = val(_g1); if (n < c) { c = n; this.go.copy(_g1); } } this.passi[0] = .15; }
    c = cerca(this, val, dt, c); if (this.nuovo || subito) { c = cerca(this, val, 0, c); cerca(this, val, 0, c); this.g.copy(this.go); } else this.verso(A, C, B, dt, 18, 12, val); this.possibile(B, A, C, dt); this.nuovo = false; this.costo = val(this.g); this.K.copy(_E); this.C.copy(_k);
    if (molle) { P.lerp(rilassa(B, A, this.K, this.C, _P5), subito ? 1 : exp(dt, 30)); this.limita(A, P); }
    return this.chiudi(B, A, P);
  }
  limita(A, P, dir) { // corregge la punta P perché caviglia e rotazione del piede restino possibili
    _f2.subVectors(this.C, this.K).normalize(); _u2.subVectors(this.K, A).normalize(); _g3.copy(_u2).addScaledVector(_f2, -_u2.dot(_f2)); if (_g3.lengthSq() < .004) _g3.copy(this.g).addScaledVector(_f2, -this.g.dot(_f2)); _g3.normalize(); _g4.crossVectors(_f2, _g3); if (dir) _P.copy(dir); else _P.subVectors(P, this.C); _P.normalize();
    const an = cl(Math.acos(cl(_P.dot(_f2), -1, 1)), (90 - 25.8 - 46) * RAD, (90 - 25.8 + 27) * RAD); let y = Math.atan2(_P.dot(_g4), _P.dot(_g3)); y = this.s > 0 ? cl(y, -36 * RAD, 30 * RAD) : cl(y, -30 * RAD, 36 * RAD); P.copy(this.C).addScaledVector(_f2, PIEDE * Math.cos(an)).addScaledVector(_g3, PIEDE * Math.sin(an) * Math.cos(y)).addScaledVector(_g4, PIEDE * Math.sin(an) * Math.sin(y)); return P;
  }
  // la gamba letta come angoli: direzione della coscia nel bacino, rotazione dell'anca, piegamento del ginocchio
  leggi(B, A, K, C, P, o) { misuraGamba(this.i, B.X, B.Y, B.Z, A, K, C, P, _o); o.u = (o.u || V()).copy(_u); o.r = _o.ancaRot; o.g = _o.ginocchio; return o; }
  // a metà strada tra due posizioni ruotano anca e ginocchio, come in un corpo vero: il piede segue il ginocchio. q = piega in più a metà passo
  tra(B, A, a, b, k, q, C, gd) {
    const an = Math.acos(cl(a.u.dot(b.u), -1, 1)), sn = Math.sin(an); if (sn < .02) _x1.copy(a.u).lerp(b.u, k).normalize(); else _x1.copy(a.u).multiplyScalar(Math.sin((1 - k) * an) / sn).addScaledVector(b.u, Math.sin(k * an) / sn);
    const pa = cl((a.g - 12) / 28, 0, 1), pb = cl((b.g - 12) / 28, 0, 1), ra = b.r + (a.r - b.r) * Math.max(pa, 1 - pb), rb = a.r + (b.r - a.r) * Math.max(pb, 1 - pa), R = (ra + (rb - ra) * k) * RAD, G = Math.min(146, a.g + (b.g - a.g) * k + q) * RAD;      // gamba quasi tesa: la rotazione non conta, si usa quella dell'altra posizione
    _q.setFromUnitVectors(_y1.set(0, -1, 0), _x1); _y1.copy(AVANTI).applyQuaternion(_q).multiplyScalar(Math.cos(R)).addScaledVector(_z1.copy(LATO).applyQuaternion(_q), Math.sin(R)); _z1.copy(_x1).multiplyScalar(Math.cos(G)).addScaledVector(_y1, -Math.sin(G));
    const w = (v, o) => o.set(0, 0, 0).addScaledVector(B.X, v.x * this.s).addScaledVector(B.Y, v.y).addScaledVector(B.Z, v.z); w(_y1, gd); w(_x1, _g4); C.copy(A).addScaledVector(_g4, G1); w(_z1, _g4); return C.addScaledVector(_g4, G2);
  }
  // piede che si sposta verso l'appoggio: caviglia in C, punta che guarda verso dir. Il ginocchio si orienta subito, finché la gamba è quasi tesa
  vola(B, A, C, P, dir, gd, kd, dt) {
    this.asse(A, C, this.go, B); _P3.copy(C).addScaledVector(dir, PIEDE); const kk = 2.2, val = g => this.arto(B, A, C, _P3, g) + (gd ? kk * (1 - _gg.dot(gd)) : 0); if (gd) { this.go.copy(gd); this.asse(A, C, this.go, B); this.tg = .5; } cerca(this, val, dt, val(this.go)); this.verso(A, C, B, dt, 22, 9 + 15 * cl((70 - (this.m.ginocchio || 0)) / 50, 0, 1), val); this.possibile(B, A, C, dt); this.costo = val(this.g); this.K.copy(_E); this.C.copy(_k); this.limita(A, P, dir); return this.chiudi(B, A, P);
  }
  chiudi(B, A, P) { misuraGamba(this.i, B.X, B.Y, B.Z, A, this.K, this.C, P, this.m); eccessiGamba(this.m, this.e); let q = 0; for (const k in this.e) q += Math.abs(this.e[k]); this.ecc = q; return this; }
}
