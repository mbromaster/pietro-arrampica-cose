// SALA: pareti, materassi, soffitto, arredi, luci precalcolate, prese e blocchi.
// Tutto è creato dal codice. Le luci sono "cotte" nei colori dei vertici: niente luci dinamiche sulla sala.
import { LOGO } from './logo.js?v=19';
import * as T from '../lib/three.module.min.js?v=19';

import { MURO } from './muro40.js?v=19';
export { MURO };
import { creaRetro } from './retro.js?v=19';
import { ALLESTIMENTI } from './allestimenti.js?v=19';
const V = (x, y, z) => new T.Vector3(x, y, z);
const UP = V(0, 1, 0);
export const MAT_H = 0.32;                       // altezza materassi
export const SALA = { x0: -6, x1: 6, z0: -5.2, z1: 17.5, h: 5.5 }, ZM = 4.8;   // ZM = fine dei materassi
export const SOP = { y: 2.9, z0: 9.2, scala: { x0: -5.4, x1: -4.05, z0: 11.4, z1: 15.6 } };   // soppalco e scala
export const sulSoppalco = (x, z) => (z > SOP.z0 || (x > 3.6 && z > 6.6)) && !(x < -4 && z > 11.2 && z < 15.6);
export const sullaScala = (x, z) => x > SOP.scala.x0 && x < SOP.scala.x1 && z > SOP.scala.z0 && z < SOP.scala.z1;
export const ostacoliSopra = [];
export const BUCA = { x0: -3.1, x1: 2.5, z0: -2.1, z1: 4.8 }; // zona centrale in cemento

// numeri casuali sempre uguali: la sala è identica a ogni avvio
let seme = 12345;
const rnd = () => ((seme = (seme * 16807) % 2147483647) - 1) / 2147483646;
const tra = (a, b) => a + (b - a) * rnd();

// ---------------------------------------------------------------- PARETI
// Ogni colonna: s = metri lungo la parete, p = profilo [sporgenza, altezza] dal basso in alto.
const R = (...o) => o.map((v, i) => [v, [0.0, 1.4, 2.5, 3.6, 4.7][i]]);
export const PARETI = [
  { nome: 'ovest', o: V(-6, 0, 4.8), u: V(0, 0, -1), n: V(1, 0, 0), L: 10, col: [
    { s: 0, p: R(0, 0, 0, 0, 0) }, { s: 1.4, p: R(0, .1, .3, .35, .3) }, { s: 2.7, p: R(0, 0, .05, .1, .1) },
    { s: 4.2, p: R(.12, .08, .04, .02, 0) }, { s: 5.7, p: R(.12, .08, .04, .02, 0) }, { s: 6.4, p: R(0, 0, 0, 0, 0) },
    { s: 7.4, p: R(.1, .5, .8, .95, 1.05) }, { s: 8.5, p: R(0, .2, .35, .5, .7) }, { s: 10, p: R(0, .2, .35, .5, .7) }] },
  { nome: 'nord', o: V(-6, 0, -5.2), u: V(1, 0, 0), n: V(0, 0, 1), L: 12, col: [
    { s: 0, p: R(0, .1, .2, .4, .5) }, { s: 1.6, p: R(0, .1, .3, .5, .6) }, { s: 3, p: R(0, 0, .02, .12, .22) },
    { s: 4.2, p: R(0, .26, .55, .85, 1.15) }, { s: 7.6, p: R(0, .3, .6, .9, 1.2) }, { s: 8.7, p: R(.1, .85, 1.0, .75, .65) },
    { s: 10.2, p: R(0, .1, .3, .5, .8) }, { s: 12, p: R(0, .1, .3, .5, .8) }] },
  { nome: 'est', o: V(6, 0, -5.2), u: V(0, 0, 1), n: V(-1, 0, 0), L: 10, col: [
    { s: 0, p: [[0, 0], [.1, 1.4], [.3, 2.5], [.6, 3.6], [.9, 4.7]] },
    { s: 1.6, p: [[0, 0], [.1, 2.0], [.6, 2.6], [1.1, 3.6], [1.4, 4.7]] },
    { s: 2.3, p: [[0, 0], [0, 2.25], [1.15, 2.55], [1.75, 3.55], [2.2, 4.7]] },
    { s: 5.2, p: [[0, 0], [0, 2.25], [1.2, 2.55], [1.8, 3.55], [2.3, 4.7]] },
    { s: 6, p: [[0, 0], [.1, 1.9], [.3, 2.6], [.6, 3.6], [.8, 4.7]] },
    // parete a 40 gradi: zoccolo, tavola inclinata, fascia alta
    { s: 6.72, legno: true, p: [[0, 0], [.03, .72], [1.055, 1.945], [2.08, 3.17], [2.14, 4.7]] },
    { s: 9.48, p: [[0, 0], [.03, .72], [1.055, 1.945], [2.08, 3.17], [2.14, 4.7]] },
    { s: 9.62, p: [[0, 0], [.05, .9], [.08, 2.2], [.1, 3.5], [.12, 4.7]] }, { s: 10, p: [[0, 0], [.05, .9], [.08, 2.2], [.1, 3.5], [.12, 4.7]] }] },
  // campus board, a destra della parete a 40 gradi: 18 gradi di strapiombo, solo mani
  { nome: 'campus', libera: true, campus: true, o: V(6, 0, 4.92), u: V(0, 0, 1), n: V(-1, 0, 0), L: 1.6, col: [{ s: 0, legno: true, p: [[.28, 0], [.28, 1.55], [.48, 1.66], [1.2, 3.88], [1.22, 4.5]] }, { s: 1.6, p: [[.28, 0], [.28, 1.55], [.48, 1.66], [1.2, 3.88], [1.22, 4.5]] }] },
  // parete da corda dipinta a montagne: piatta, disegnata in retro.js, niente blocchi ma prese vere
  { nome: 'corda', dipinta: true, o: V(-5.965, 0, 9), u: V(0, 0, -1), n: V(1, 0, 0), L: 4.2, col: [{ s: 0, p: [[0, 0], [0, 1.4], [0, 2.5], [0, 3.6], [0, 5.45]] }, { s: 4.2, p: [[0, 0], [0, 1.4], [0, 2.5], [0, 3.6], [0, 5.45]] }] },
];
// pareti da gara: quattro settori affiancati, sul palco oppure in palestra al posto della parete nord. Spente finché non si montano (arena.js)
export const ARENA = { x: 60, z: 0, L: 5.5, x0: 60 - 11, x1: 60 + 11, zM: 4.8, zP: 6, h: 4.6 };
const NE = [[.10, 0], [.12, 1.4], [.16, 2.5], [.20, 3.6], [.24, 4.6]], AR = (nome, col) => PARETI.push({ nome, arena: true, spenta: true, o: V(0, 0, 0), u: V(1, 0, 0), n: V(0, 0, 1), L: ARENA.L, bozzi: null, col: [{ s: 0, p: NE }, ...col.map(([s, p, t]) => ({ s, p, t })), { s: ARENA.L, p: NE }] });
AR('placca', [[.75, [[.98, 0], [.74, 1.4], [.52, 2.5], [.30, 3.6], [.12, 4.6]], 0], [4.75, [[.98, 0], [.74, 1.4], [.52, 2.5], [.30, 3.6], [.12, 4.6]], 0]]);
AR('spigolo', [[.8, [[.02, 0], [.10, 1.4], [.20, 2.5], [.30, 3.6], [.40, 4.6]], 0], [3.3, [[.02, 0], [.10, 1.4], [.20, 2.5], [.30, 3.6], [.40, 4.6]], 0], [4.45, [[.04, 0], [.34, 1.4], [.62, 2.5], [.66, 3.6], [.50, 4.6]], 0]]);
AR('strapiombo', [[.95, [[.02, 0], [.10, .65], [.95, 1.9], [1.85, 3.2], [2.05, 4.6]], 0], [4.55, [[.02, 0], [.10, .65], [.95, 1.9], [1.85, 3.2], [2.05, 4.6]], 0]]);
AR('prua', [[.9, [[.02, 0], [.50, 1.2], [1.02, 2.2], [.92, 3.2], [.66, 4.6]], 0], [2.6, [[.10, 0], [.86, 1.2], [1.46, 2.2], [1.20, 3.2], [.80, 4.6]], 0], [4.6, [[.02, 0], [.46, 1.2], [.98, 2.2], [.90, 3.2], [.66, 4.6]], 0]]);
export const inArena = x => x > 30;
const APPIGLI = [];                           // le prese della parete da corda, preparate da retro.js

function colonna(w, s) {
  let i = 0; while (i < w.col.length - 2 && s > w.col[i + 1].s) i++;
  const a = w.col[i], b = w.col[i + 1];
  return [a, b, Math.min(1, Math.max(0, (s - a.s) / (b.s - a.s)))];
}
// profilo 2D (sporgenza, altezza) della parete alla distanza s
function profilo(w, s, out = []) {
  const [a, b, f] = colonna(w, s);
  for (let k = 0; k < 5; k++) {
    out[k] = out[k] || [0, 0];
    out[k][0] = a.p[k][0] + (b.p[k][0] - a.p[k][0]) * f;
    out[k][1] = a.p[k][1] + (b.p[k][1] - a.p[k][1]) * f;
  }
  return out;
}
function suParete(w, s, t, out = V()) {
  const p = profilo(w, s), k = Math.min(3, Math.floor(t)), f = t - k;
  const o = p[k][0] + (p[k + 1][0] - p[k][0]) * f, h = p[k][1] + (p[k + 1][1] - p[k][1]) * f;
  return out.copy(w.o).addScaledVector(w.u, s).addScaledVector(w.n, o).addScaledVector(UP, h);
}
export function tDaH(w, s, h) {
  const p = profilo(w, s);
  for (let k = 0; k < 4; k++) if (h <= p[k + 1][1]) return k + Math.max(0, (h - p[k][1]) / (p[k + 1][1] - p[k][1]));
  return 4;
}
// punto + normale + direzione "in su lungo la parete"
export function puntoParete(w, s, t) {
  s = Math.min(w.L - .02, Math.max(.02, s)); t = Math.min(3.99, Math.max(.01, t));
  const k = Math.floor(t), pos = suParete(w, s, t);
  const e = .02, du = suParete(w, s + e, t).sub(suParete(w, s - e, t)).normalize();
  const dv = suParete(w, s, k + .99).sub(suParete(w, s, k + .01)).normalize();
  const n = du.clone().cross(dv).normalize();
  if (n.dot(w.n) < 0 && Math.abs(n.dot(w.n)) > .3) n.negate();
  return { pos, n, su: n.clone().cross(du).normalize(), du, w, s, t };
}
const _pf = [];
// distanza con segno dalla superficie più vicina (nel piano verticale) + direzione di uscita
export function distParete(w, p, out) {
  const dx = p.x - w.o.x, dz = p.z - w.o.z;
  if (w.spenta) return 9; const s = dx * w.u.x + dz * w.u.z, o = dx * w.n.x + dz * w.n.z;
  if (s < 0 || s > w.L || (w.libera && o < -.03)) return 9;
  const q = profilo(w, s, _pf); let best = 9;
  for (let k = 0; k < 4; k++) {
    const ax = q[k][0], ay = q[k][1], bx = q[k + 1][0] - ax, by = q[k + 1][1] - ay;
    const L2 = bx * bx + by * by, f = Math.min(1, Math.max(0, ((o - ax) * bx + (p.y - ay) * by) / L2));
    const ex = o - ax - bx * f, ey = p.y - ay - by * f, d = Math.hypot(ex, ey);
    if (d < Math.abs(best) - 1e-6) {
      const L = Math.sqrt(L2), nx = by / L, ny = -bx / L; // normale verso la sala
      best = (ex * nx + ey * ny) >= 0 ? d : -d;
      if (out) out.copy(w.n).multiplyScalar(nx).addScaledVector(UP, ny);
    }
  }
  if (w.bozzi) for (const k of w.bozzi) { const d = distBozzo(k, p); if (d < best) { best = d; if (out) out.copy(_gb); } }          // volumi e macro prese avvitati alla parete
  return best;
}
// volume: se ha le facce piane conta la più lontana, altrimenti è un ellissoide. Scrive in _gb la direzione d'uscita
const _gb = V(), _pb = V();
function distBozzo(k, p) {
  const x = p.x - k.c.x, y = p.y - k.c.y, z = p.z - k.c.z; if (x * x + y * y + z * z > k.R2) return 9;
  if (k.pi) { let m = -9, i = 0; for (let j = 0; j < k.pi.length; j += 4) { const d = k.pi[j] * x + k.pi[j + 1] * y + k.pi[j + 2] * z - k.pi[j + 3]; if (d > m) { m = d; i = j; } } _gb.set(k.pi[i], k.pi[i + 1], k.pi[i + 2]); return m; }
  const a = (x * k.X.x + y * k.X.y + z * k.X.z) / k.r[0], b = (x * k.Y.x + y * k.Y.y + z * k.Y.z) / k.r[1], c = (x * k.Z.x + y * k.Z.y + z * k.Z.z) / k.r[2], l = Math.sqrt(a * a + b * b + c * c) || 1e-6; _gb.set(0, 0, 0).addScaledVector(k.X, a / k.r[0]).addScaledVector(k.Y, b / k.r[1]).addScaledVector(k.Z, c / k.r[2]).normalize(); return (l - 1) / l * Math.sqrt(x * x + y * y + z * z);
}
export function sporgenza(w, s, h) {
  if (s < 0 || s > w.L) return 0;
  const q = profilo(w, s, _pf);
  for (let k = 0; k < 4; k++) if (h <= q[k + 1][1]) { const f = Math.max(0, (h - q[k][1]) / (q[k + 1][1] - q[k][1])); return q[k][0] + (q[k + 1][0] - q[k][0]) * f; }
  return q[4][0];
}
export const pavimentoY = (x, z, y = 0) => x > 30 ? (z < ARENA.zM ? MAT_H : 0) : sullaScala(x, z) ? (z - SOP.scala.z0) / (SOP.scala.z1 - SOP.scala.z0) * SOP.y : y > 1.9 && sulSoppalco(x, z) ? SOP.y : z > ZM ? (x > 3.5 && z < 6.6 ? MAT_H : 0) : (x > BUCA.x0 && x < BUCA.x1 && z > BUCA.z0) ? 0 : MAT_H;

// ---------------------------------------------------------------- LUCI PRECALCOLATE
const NEON = [[-3.4, 5.05, 6.7, 1], [.4, 5.05, 6.9, 0], [-1.6, 5.05, 11.4, 1], [3.2, 5.05, 11.4, 0], [-1.2, 5.05, 14.8, 0], [3.0, 5.05, 14.6, 1], [-1.6, 2.6, 10.9, 0], [2.4, 2.6, 10.9, 0]].map(([x, y, z, d]) => ({ p: V(x, y, z), dir: d, dietro: true }));
for (const z of [-2.95, -1.0, 1.7, 3.6]) for (const x of [-3.6, -.6, 2.4]) NEON.push({ p: V(x + (z > 0 ? .3 : 0), 5.05, z), dir: (Math.round(x + z) & 1) });
const TRI = [];
function triOmbra() {
  for (const w of PARETI) if (!w.dipinta && !w.arena) for (let i = 0; i < w.col.length - 1; i++) for (let k = 0; k < 4; k++) {
    const P = (c, r) => V().copy(w.o).addScaledVector(w.u, w.col[c].s).addScaledVector(w.n, w.col[c].p[r][0]).addScaledVector(UP, w.col[c].p[r][1]);
    const a = P(i, k), b = P(i + 1, k), c = P(i + 1, k + 1), d = P(i, k + 1);
    for (const [q, r, s] of [[a, b, c], [a, c, d]]) TRI.push({ w, a: q, e1: r.clone().sub(q), e2: s.clone().sub(q) });
  }
}
const _h = V(), _s = V(), _q = V(), _d = V();
function ostruito(o, d, max) {
  for (const t of TRI) {
    if (t.w.spenta) continue; _h.crossVectors(d, t.e2); const a = t.e1.dot(_h); if (a > -1e-6 && a < 1e-6) continue;
    const f = 1 / a; _s.subVectors(o, t.a); const u = f * _s.dot(_h); if (u < 0 || u > 1) continue;
    _q.crossVectors(_s, t.e1); const v = f * d.dot(_q); if (v < 0 || u + v > 1) continue;
    const l = f * t.e2.dot(_q); if (l > .03 && l < max) return true;
  }
  return false;
}
// ombra del soppalco
function sottoTetto(o, l) { if ((o.y - 2.87) * (l.y - 2.87) > 0) return false; const f = (2.87 - o.y) / (l.y - o.y); return sulSoppalco(o.x + (l.x - o.x) * f, o.z + (l.z - o.z) * f); }
const _o = V();
// restituisce un colore-luce [r,g,b]
export function luce(p, n, morbida = 0) {
  _o.copy(p).addScaledVector(n, .05);
  let l = 0;
  for (const k of NEON) {
    _d.subVectors(k.p, _o); const r2 = _d.lengthSq(); if (r2 > 80) continue; const r = Math.sqrt(r2); _d.multiplyScalar(1 / r);
    const c = (n.dot(_d) + morbida) / (1 + morbida); if (c <= 0) continue;
    if (!sottoTetto(_o, k.p) && ((_o.z > 5 && k.p.z > 5) || !ostruito(_o, _d, r))) l += (k.p.y < 3 ? .55 : 1) * c / (1.6 + r2) * 1.9;
  }
  const amb = .24 + .10 * (n.y * .5 + .5) + .07 * Math.min(1, p.y / 3);
  const ang = Math.min(1, .55 + .45 * Math.min(1, (p.y - 0) / .7 + (n.y > .5 ? 1 : 0)));
  const L = Math.min(1.25, (amb + l) * ang);
  const caldo = Math.max(0, Math.min(1, (-p.x - 1) / 6)) * (p.z > 5 ? 0 : 1);           // lato sinistro leggermente più caldo, come nelle foto
  return [L * (1 + .02 * caldo), L, L * (1.02 - .10 * caldo)];
}

// ---------------------------------------------------------------- TEXTURE COMPRESSE
async function texture(renderer, nome, rip) {
  let t; const ext = renderer.extensions.get('WEBGL_compressed_texture_astc');
  try {
    if (!ext) throw 0;
    const b = await (await fetch(`texture/${nome}.astc`)).arrayBuffer(), d = new DataView(b), n = d.getUint32(0, true);
    const mip = []; let off = 4 + n * 8;
    for (let i = 0; i < n; i++) { const w = d.getUint32(4 + i * 8, true), l = d.getUint32(8 + i * 8, true); mip.push({ data: new Uint8Array(b, off, l), width: w, height: w }); off += l; }
    t = new T.CompressedTexture(mip, mip[0].width, mip[0].height, T.RGBA_ASTC_6x6_Format); t.needsUpdate = true;
    t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter;
  } catch { t = await new T.TextureLoader().loadAsync(`texture/${nome}.webp`); }
  t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; if (rip) t.repeat.set(rip, rip);
  return t;
}

// ---------------------------------------------------------------- ACCUMULATORE DI GEOMETRIE (poche chiamate di disegno)
export class Lotto {
  constructor() { this.p = []; this.n = []; this.c = []; this.uv = []; this.i = []; }
  v(p, n, c, u = 0, w = 0) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.c.push(c[0], c[1], c[2]); this.uv.push(u, w); return this.p.length / 3 - 1; }
  geo() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2)); g.setIndex(this.i);
    g.computeBoundingSphere(); return g;
  }
  // rettangolo suddiviso, con luce precalcolata. a = angolo, eu/ev = lati
  quad(a, eu, ev, col = [1, 1, 1], passo = .5, uvS = 1) {
    const lu = eu.length(), lv = ev.length(), nu = Math.max(1, Math.round(lu / passo)), nv = Math.max(1, Math.round(lv / passo));
    const n = eu.clone().cross(ev).normalize(), base = this.p.length / 3, p = V();
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      p.copy(a).addScaledVector(eu, i / nu).addScaledVector(ev, j / nv);
      const l = luce(p, n); this.v(p, n, [col[0] * l[0], col[1] * l[1], col[2] * l[2]], i / nu * lu / uvS, j / nv * lv / uvS);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = base + j * (nu + 1) + i; this.i.push(q, q + 1, q + nu + 2, q, q + nu + 2, q + nu + 1); }
  }
  // aggiunge una geometria three con trasformazione
  agg(g, m, col, lucido) {
    const p = g.attributes.position, n = g.attributes.normal, nm = new T.Matrix3().getNormalMatrix(m), base = this.p.length / 3, a = V(), b = V(); let uno; if (lucido === 'uno') { g.computeBoundingBox(); uno = luce(g.boundingBox.getCenter(V()).applyMatrix4(m), UP, .6); }
    for (let i = 0; i < p.count; i++) {
      a.fromBufferAttribute(p, i).applyMatrix4(m); b.fromBufferAttribute(n, i).applyMatrix3(nm).normalize();
      const l = lucido === 'uno' ? uno.map(q => q * (.80 + .22 * b.y + .06 * b.x)) : lucido ? [1, 1, 1] : luce(a, b, .25); this.v(a, b, [col[0] * l[0], col[1] * l[1], col[2] * l[2]]);
    }
    if (g.index) for (const k of g.index.array) this.i.push(base + k); else for (let k = 0; k < p.count; k++) this.i.push(base + k);
  }
  box(cx, cy, cz, sx, sy, sz, col, ry = 0, lucido) { this.agg(new T.BoxGeometry(sx, sy, sz), new T.Matrix4().makeRotationY(ry).setPosition(cx, cy, cz), col, lucido); }
  tubo(a, b, r, col, seg = 8, lucido) {
    const d = b.clone().sub(a), g = new T.CylinderGeometry(r, r, d.length(), seg, 1);
    this.agg(g, new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(UP, d.normalize()), V(1, 1, 1)), col, lucido);
  }
}
export const hex = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };

// ---------------------------------------------------------------- PRESE
export const COLORI = { giallo: '#f2c20c', blu: '#1457c8', rosso: '#d81e20', verde: '#1f9a3e', viola: '#5b3aa0', nero: '#1c1c20', bianco: '#e9e8e2', rosa: '#ef3f93', acqua: '#7cc4bd', arancio: '#ee5a1c', legno: '#b98a55', cotto: '#b8623d', grigio: '#a9abae' };
// q = quanto affatica (più basso = più comoda)
export const TIPI = {
  giuga: { q: .55, r: .085, d: .075 }, svaso: { q: 1.45, r: .11, d: .06 }, tacca: { q: 1.55, r: .065, d: .032 },
  pinza: { q: 1.15, r: .075, d: .065 }, anello: { q: .75, r: .09, d: .06 }, volume: { q: 1.6, r: .2, d: .12 }, listello: { q: 1.35, r: .115, d: .03 }, cilindro: { q: .85, r: .115, d: .085 }, palmo: { q: 1.9, r: .10, d: .012 }, piede: { q: 2.2, r: .035, d: .03 },
};
export function geoPresa(tipo, r, d) {
  if (tipo === 'anello') { const g = new T.TorusGeometry(r * .68, r * .3, 8, 18); g.scale(1, 1.15, 1.15); g.translate(0, 0, r * .1); return g; }
  if (tipo === 'volume') {
    const g = new T.ConeGeometry(r * 1.35, d, 3, 1); g.rotateX(Math.PI / 2); g.translate(0, 0, d * .5 - .004); const k = g.toNonIndexed(); k.computeVertexNormals(); return k;
  }
  // superficie polare: contorno irregolare + profilo in rilievo
  const an = 18, ri = 6, P = [], I = [], a1 = tra(0, 6), a2 = tra(0, 6), pieg = { giuga: .55, pinza: .2, tacca: .25, svaso: 0, piede: 0 }[tipo];
  const sx = { giuga: 1.25, pinza: .72, tacca: 1.35, svaso: 1.05, piede: 1 }[tipo], sy = { giuga: .72, pinza: 1.35, tacca: .5, svaso: 1, piede: .8 }[tipo];
  P.push(0, 0, d * (tipo === 'giuga' ? .92 : 1));
  for (let j = 1; j <= ri; j++) for (let i = 0; i < an; i++) {
    const a = i / an * Math.PI * 2, f = j / ri, irr = 1 + .07 * Math.sin(2 * a + a1) + .05 * Math.sin(3 * a + a2);
    let x = Math.cos(a) * f * r * sx * irr, y = Math.sin(a) * f * r * sy * irr, z = d * Math.pow(Math.max(0, 1 - Math.pow(f, tipo === 'svaso' ? 2 : 3.2)), .6);
    y -= pieg * x * x / r * .55;                                            // forma a banana
    if (tipo === 'giuga' || tipo === 'tacca') { const l = Math.max(0, y / (r * sy)); z += d * .28 * l * (1 - f * f * f * f); y += z * .28 * l; } // labbro in alto
    P.push(x, y, z);
  }
  for (let i = 0; i < an; i++) I.push(0, 1 + i, 1 + (i + 1) % an);
  for (let j = 0; j < ri - 1; j++) for (let i = 0; i < an; i++) { const a = 1 + j * an + i, b = 1 + j * an + (i + 1) % an; I.push(a, a + an, b, b, a + an, b + an); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}

// ---------------------------------------------------------------- BLOCCHI E ALLESTIMENTI
// Scala dei colori: dal bianco (più facile) al nero (più difficile)
export const SCALA = { bianco: 'Facile', verde: 'Medio facile', blu: 'Medio', giallo: 'Medio difficile', rosso: 'Difficile', nero: 'Molto difficile' };
export const NUMERI = { bianco: [1, 30], verde: [31, 60], blu: [61, 90], giallo: [91, 120], rosso: [121, 140], nero: [141, 150] };   // a pari colore, numero più alto = più difficile
export const NOMECOL = c => c === 'blu' ? 'azzurro' : c;
export const BLOCCHI = [];                    // i blocchi dell'allestimento montato adesso
export { ALLESTIMENTI };
function caricaBlocchi(dati) {                // dati = [[colore, parete, stile, prima mano, [[s, t, tipo, k, rot], ...mani], [...piedi]], ...]
  BLOCCHI.length = 0; for (const [col, wi, stile, prima, mani, piedi, num, zona] of dati) BLOCCHI.push({ col, w: wi, stile, prima, zona, num: num || NUMERI[col][0], nome: `Blocco ${num || ''} ${NOMECOL(col)}`, liv: SCALA[col], mani: mani.length, prese: [...mani.map((p, k) => [...p, k < 2 ? 'P' : k === mani.length - 1 ? 'T' : k === zona ? 'Z' : '']), ...piedi.map(p => [...p, ''])] });
}
export const datiPresa = (wi, s, t, tipo, k, rot = 0) => { const w = PARETI[wi], P = puntoParete(w, s, t), b = TIPI[tipo]; return { pos: P.pos, n: P.n, su: P.su.clone().applyAxisAngle(P.n, rot), P, w, wi, s, t, tipo, q: b.q / Math.sqrt(k), r: b.r * k, d: b.d * k, blocco: null, start: false, top: false }; };
function puntiBlocco(b) { const w = PARETI[b.w]; b.punto = suParete(w, (b.prese[0][0] + b.prese[1][0]) / 2, .3); b.punto.y = 0; b.dir = w.n.clone(); }
// versione senza grafica, usata per collaudare i blocchi
export function soloPrese(dati) { caricaBlocchi(dati); const L = []; BLOCCHI.forEach((b, bi) => { b.lista = b.prese.map(([s, t, tipo, k, rot, m]) => { const h = datiPresa(b.w, s, t, tipo, k, rot); h.blocco = bi; h.start = m === 'P'; h.top = m === 'T'; h.zona = m === 'Z'; h.col = b.col; h.id = L.length; L.push(h); return h; }); puntiBlocco(b); }); return L; }

// griglia della parete a 40 gradi: colonna 0-10 (A-K), riga 1-18; riga 0 = zoccolo
export const cella = (c, r) => r ? [8.1 + (c - 5) * .222, 1 + (r - .3) * .176 / 1.6] : [8.1 + (c - 5) * .222, c % 2 ? .82 : .6];
export const LISTELLI = 9, CORSIE = [['listello', .30, .75, .024], ['listello', .80, 1, .036], ['cilindro', 1.30, 1, .085]];
export function preseCampus() { const L = [], w = PARETI[3]; for (let k = 0; k < 3; k++) for (let n = 1; n <= LISTELLI; n++) for (const lato of [0, 1]) { const [tipo, s, kk] = CORSIE[k], h = datiPresa(3, s + (lato ? .11 : -.11), tDaH(w, s, 1.95 + (n - 1) * .2285), tipo, 1, 0); h.q = TIPI[tipo].q / kk; h.d = CORSIE[k][3]; h.campus = { k, n, lato }; delete h.P; L.push(h); } return L; }
function creaPrese(gruppo, matPrese, na, gara, uno) {          // uno = si monta un blocco solo (telefono): niente altre prese intorno
  seme = 777 + na * 1013;
  const lista = [], matr = new T.Matrix4(), occ = [];
  const libero = (p, d) => occ.every(o => o.pos.distanceTo(p) > d + o.r);
  const ombre = new Lotto(), lotti = PARETI.map(() => new Lotto());
  const metti = (wi, s, t, tipo, col, extra = {}) => {
    const k = extra.k || tra(.8, 1.2), rot = extra.rot ?? tra(-.7, .7), h = datiPresa(wi, s, t, tipo, k, rot), P = h.P, w = h.w, r = h.r, d = h.d, su = h.su, x = su.clone().cross(P.n).normalize();
    matr.makeBasis(x, su, P.n).setPosition(P.pos);
    const g = geoPresa(tipo, r, d), c = hex(COLORI[col]), l = luce(P.pos.clone().addScaledVector(P.n, .05), P.n, .3), L = Math.min(1.15, l[1] * 1.12);
    const cc = tipo === 'piede' ? c : c.map(v => v * tra(.94, 1.04));
    const q = lotti[wi], b0 = q.p.length / 3; q.agg(g, matr, [1, 1, 1], true);
    // ombra propria + interno blu per alcune prese bianche, come nelle foto
    const gp = g.attributes.position;
    for (let i = 0; i < gp.count; i++) {
      const z = gp.getZ(i) / d, y = gp.getY(i) / r, a = L * (.62 + .38 * Math.min(1, z * 1.6)) * (1 + .1 * y);
      let kk = cc; if (extra.interno && Math.hypot(gp.getX(i), gp.getY(i)) < r * .62) kk = hex(COLORI.blu);
      q.c[(b0 + i) * 3] = kk[0] * a; q.c[(b0 + i) * 3 + 1] = kk[1] * a; q.c[(b0 + i) * 3 + 2] = kk[2] * a;
    }
    if (tipo !== 'anello' && tipo !== 'volume') { // foro della vite
      const f = new T.CircleGeometry(.009, 8); f.translate(0, 0, d * (tipo === 'giuga' ? .97 : 1.03) + .003); q.agg(f, matr, [.03, .03, .03], true);
    }
    // ombra di contatto
    const e = r * 1.75, O = P.pos.clone().addScaledVector(P.n, .006).addScaledVector(UP, -r * .22), i0 = ombre.p.length / 3;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) ombre.v(O.clone().addScaledVector(P.du, a * e).addScaledVector(P.su, b * e), P.n, [1, 1, 1], a, b);
    ombre.i.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
    Object.assign(h, { id: lista.length, col, blocco: extra.blocco ?? null, start: !!extra.start, top: !!extra.top, zona: !!extra.zona }); delete h.P;
    lista.push(h); occ.push(h); return h;
  };
  // 1) i blocchi dell'allestimento
  BLOCCHI.forEach((b, bi) => { b.lista = b.prese.map(([s, t, tipo, k, rot, m]) => metti(b.w, s, t, tipo, b.col, { blocco: bi, k, rot, start: m === 'P', top: m === 'T', zona: m === 'Z' })); puntiBlocco(b); });
  // spazio per le targhette
  for (const b of BLOCCHI) {
    for (const h of b.lista) if (h.start || h.top) occ.push({ pos: h.pos.clone().addScaledVector(h.su, -.17), r: .09 }); const w = PARETI[b.w], s0 = (b.prese[0][0] + b.prese[1][0]) / 2; let mig = null, mv = -9;
    for (const ds of [-.62, .62, -.75, .75, -.5, .5, 0]) for (const hh of [1.25, 1.0, .8, 1.5, 1.75, .6]) { const q = s0 + ds; if (q < .35 || q > w.L - .35 || (b.w === 2 && q > 6.3)) continue; const P = puntoParete(w, q, tDaH(w, q, hh)); if (P.n.y < -.6) continue; const g = Math.min(...occ.map(o => o.pos.distanceTo(P.pos) - o.r), .36) - Math.abs(hh - 1.25) * .04 - Math.abs(ds) * .02; if (g > mv) { mv = g; mig = P; } }
    b.targa = mig; for (const k of [-.18, 0, .18]) occ.push({ pos: mig.pos.clone().addScaledVector(mig.du, k), r: .13 });
  }
  // prese della foto che non fanno parte di un blocco
  const foto = !gara && !uno && ALLESTIMENTI[na].extra; if (foto) for (const [wi, s, t, tipo, col, k, rot, interno] of foto) { const bi = BLOCCHI.findIndex(b => b.col === col && !interno && b.w === wi); metti(wi, s, t, tipo, col, { k, rot, interno, blocco: bi < 0 ? undefined : bi }); }
  // 2) altre prese della sala: solo colori fuori scala, così i blocchi si leggono bene
  const tinte = ['viola', 'rosa', 'acqua', 'arancio'];
  PARETI.forEach((w, wi) => {
    if (gara || uno || wi === 3 || w.dipinta || w.arena || (foto && wi === 1)) return; const tab = wi === 2 ? 6.35 : 99;                         // da qui in poi: pannello di allenamento
    for (let k = 0; k < 14; k++) {                             // volumi triangolari grigi: valgono per tutti i blocchi
      const s = tra(.5, Math.min(w.L, tab) - .5), t = tra(.6, 3.6), P = puntoParete(w, s, t); if (libero(P.pos, .34) && distAngolo(w, s, t)) metti(wi, s, t, 'volume', 'grigio', { k: tra(.8, 1.4) });
    }
    let n = 0; for (let k = 0; k < 900 && n < (wi === 2 ? 22 : 40); k++) {
      const s = tra(.25, Math.min(w.L, tab) - .2), t = tra(.35, 3.85), P = puntoParete(w, s, t); if (!libero(P.pos, .17) || !distAngolo(w, s, t)) continue;
      const c = tinte[Math.floor((Math.sin(s * 1.1 + wi * 2 + na) * .5 + .5) * 2.4 + rnd() * 2) % 4], v = rnd(), tipo = c === 'rosa' && v < .7 ? 'anello' : v < .28 ? 'giuga' : v < .46 ? 'svaso' : v < .62 ? 'pinza' : v < .8 ? 'tacca' : 'piede';
      metti(wi, s, t, tipo, c); n++;
    }
  });
  // 3) parete a 40 gradi: disposizione fissa su griglia 11 x 18, più gli appoggi gialli dello zoccolo
  for (const [c, r, tipo, k, rot, col] of MURO.prese) { const [ss, t] = cella(c, r), h = metti(2, ss, t, tipo, col, { k, rot }); h.muro = [c, r]; if (!r) h.zoccolo = true; }
  // 4) campus board: prese senza grafica propria (i listelli sono negli arredi)
  for (const h of preseCampus()) { h.id = lista.length; h.col = 'legno'; lista.push(h); }
  // 5) parete da corda: prese già disegnate, qui diventano afferrabili
  if (!gara) for (const [tipo, s, hh, r, d, c, rot] of APPIGLI) { const w = PARETI[4], st = tipo === 'stella', h = datiPresa(4, s, tDaH(w, s, hh), st ? 'giuga' : tipo, 1, st ? 0 : rot); h.r = r; h.d = d; if (st) h.q = .6; h.corda = true; delete h.P; h.id = lista.length; h.col = c; lista.push(h); }
  lotti.forEach(l => { if (!l.p.length) return; const m = new T.Mesh(l.geo(), matPrese); m.matrixAutoUpdate = false; gruppo.add(m); });
  const mo = new T.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 u;void main(){float d=length(u);gl_FragColor=vec4(0.,0.,0.,.62*smoothstep(1.,.35,d));}',
  });
  const so = new T.Mesh(ombre.geo(), mo); so.renderOrder = 1; so.matrixAutoUpdate = false; gruppo.add(so);
  return lista;
}
export { suParete, profilo, distAngolo };
function distAngolo(w, s, t) { // evita spigoli della parete e angoli della sala
  const P = suParete(w, s, t);
  for (const c of w.col) if (Math.abs(c.s - s) < .12) return false;
  if (Math.abs(t - Math.round(t)) < .08) return false;
  for (const v of PARETI) if (v !== w && !v.dipinta && distParete(v, P) < .3) return false;
  return true;
}

// ---------------------------------------------------------------- SCRITTE
export function tela(w, h, disegna) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); disegna(x, w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function cartello(gruppo, tex, w, h, pos, z, su = UP) {
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, transparent: true }));
  const x = su.clone().cross(z).normalize(); m.matrixAutoUpdate = false; m.matrix.makeBasis(x, z.clone().cross(x), z).setPosition(pos); gruppo.add(m); return m;
}

// ---------------------------------------------------------------- COSTRUZIONE COMPLETA
export async function creaMondo(scene, renderer, avanza = () => {}) {
  const g = new T.Group(); scene.add(g); triOmbra();
  const [tp, tl, tf, tm] = await Promise.all([texture(renderer, 'parete'), texture(renderer, 'legno'), texture(renderer, 'pavimento'), texture(renderer, 'materasso')]);
  const mb = map => new T.MeshBasicMaterial({ map, vertexColors: true });
  const add = (l, m) => { const o = new T.Mesh(l.geo(), m); o.matrixAutoUpdate = false; g.add(o); return o; };
  await avanza('Costruisco le pareti');

  // pareti
  const giuntiT = new Lotto(), giuntiN = new Lotto(), mp = mb(tp), mw = mb(tl);
  PARETI.forEach(w => {
    if (w.dipinta || w.arena) return; const giunti = w === PARETI[1] ? giuntiN : giuntiT, lm = new Lotto(), lw = new Lotto(); let l;
    for (let c = 0; c < w.col.length - 1; c++) for (let k = 0; k < 4; k++) {
      l = w.col[c].legno ? lw : lm;
      const s0 = w.col[c].s, s1 = w.col[c + 1].s, nu = Math.ceil((s1 - s0) / .28), nv = 5, b0 = l.p.length / 3;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const s = s0 + (s1 - s0) * i / nu, t = k + j / nv, p = suParete(w, s, t);          // i bordi combaciano al millimetro: niente fessure tra un pannello e l'altro
        const e = .01, f = Math.min(.98, Math.max(.02, j / nv)), sm = Math.min(s1 - .02, Math.max(s0 + .02, s));
        const du = suParete(w, sm + e, k + f).sub(suParete(w, sm - e, k + f)), dv = suParete(w, sm, k + f + e).sub(suParete(w, sm, k + f - e));
        const n = du.cross(dv).normalize(), L = luce(p, n), pr = profilo(w, s);
        let lung = 0; for (let q = 0; q < k; q++) lung += Math.hypot(pr[q + 1][0] - pr[q][0], pr[q + 1][1] - pr[q][1]);
        lung += Math.hypot(pr[k + 1][0] - pr[k][0], pr[k + 1][1] - pr[k][1]) * (t - k);
        l.v(p, n, L.map(v => v * 1.0), s / 2.4, lung / 2.4);
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = b0 + j * (nu + 1) + i; l.i.push(q, q + 1, q + nu + 2, q, q + nu + 2, q + nu + 1); }
      // fughe tra i pannelli, con la linea scura alta che si vede nelle foto
      const riga = (sa, ta, sb, tb, sp, sc) => {
        const m = ta === tb ? nu : nv; for (let i = 0; i < m; i++) {          // stessi vertici della parete: la linea non ci finisce mai sotto
          const A = puntoParete(w, sa + (sb - sa) * i / m, ta + (tb - ta) * i / m), B = puntoParete(w, sa + (sb - sa) * (i + 1) / m, ta + (tb - ta) * (i + 1) / m);
          const d = B.pos.clone().sub(A.pos).normalize(), q = A.n.clone().cross(d).multiplyScalar(sp), z = giunti.p.length / 3, k2 = [sc, sc, sc];
          const a = A.pos.clone().addScaledVector(A.n, .003), b = B.pos.clone().addScaledVector(B.n, .003);
          giunti.v(a.clone().sub(q), A.n, k2); giunti.v(b.clone().sub(q), A.n, k2); giunti.v(b.clone().add(q), A.n, k2); giunti.v(a.clone().add(q), A.n, k2);
          giunti.i.push(z, z + 1, z + 2, z, z + 2, z + 3);
        }
      };
      if (w.col[c].legno) continue;
      if (k === 3) riga(s0, 3.01, s1, 3.01, .011, .03);
      if (k === 1) riga(s0, 1.0, s1, 1.0, .0028, .12);          // un po' più larghe del vero: se sono più sottili di un pixel si vedono a tratti
      if (c) riga(s0 + .004, k, s0 + .004, k + .999, .0028, .13);
    }
    if (lm.i.length) w.mesh = add(lm, mp); if (lw.i.length) add(lw, mw);
  });
  await avanza('Accendo le luci');

  // materassi e pavimento
  const mat = new Lotto(), pav = new Lotto(), S = SALA, B = BUCA, bianco = [1.02, 1.02, 1.02];
  const piano = (l, x0, z0, x1, z1, y, c, uv) => l.quad(V(x0, y, z1), V(x1 - x0, 0, 0), V(0, 0, z0 - z1), c, .4, uv);
  piano(mat, S.x0, S.z0, S.x1, B.z0, MAT_H, bianco, 2.6); piano(mat, S.x0, B.z0, B.x0, ZM, MAT_H, bianco, 2.6); piano(mat, B.x1, B.z0, S.x1, ZM, MAT_H, bianco, 2.6);
  mat.quad(V(B.x0, 0, B.z0), V(B.x1 - B.x0, 0, 0), V(0, MAT_H, 0), [.9, .9, .9], .4, 2.6);
  mat.quad(V(B.x0, 0, B.z1), V(0, 0, B.z0 - B.z1), V(0, MAT_H, 0), [.9, .9, .9], .4, 2.6);
  mat.quad(V(B.x1, 0, B.z0), V(0, 0, B.z1 - B.z0), V(0, MAT_H, 0), [.9, .9, .9], .4, 2.6);
  piano(pav, B.x0, B.z0, B.x1, B.z1, 0, [.72, .72, .72], 3);
  const giunti = giuntiT, cuc = (x0, z0, x1, z1) => giunti.box((x0 + x1) / 2, MAT_H + .001, (z0 + z1) / 2, Math.abs(x1 - x0) + .012, .004, Math.abs(z1 - z0) + .012, [.12, .12, .12], 0, true);
  cuc(S.x0, B.z0, B.x0, B.z0); cuc(B.x1, B.z0, S.x1, B.z0); cuc(-3.1, S.z0, -3.1, B.z0); cuc(-.3, S.z0, -.3, B.z0); cuc(2.5, S.z0, 2.5, B.z0); cuc(S.x0, 1.2, B.x0, 1.2); cuc(B.x1, 1.4, S.x1, 1.4);
  const mGiu = new T.MeshBasicMaterial({ vertexColors: true }); add(giunti, mGiu); PARETI[1].giunti = add(giuntiN, mGiu);

  // spessore e retro del pannello in legno
  // soffitto, fasce alte
  const cem = new Lotto(), H = S.h;
  cem.quad(V(S.x0, H, S.z0), V(12, 0, 0), V(0, 0, 10), [.62, .60, .55], .8, 3);
  cem.quad(V(S.x0, 4.2, S.z0), V(12, 0, 0), V(0, 1.3, 0), [.5, .48, .42], .8, 3);
  cem.quad(V(S.x0, 4.2, ZM), V(0, 0, -10), V(0, 1.3, 0), [.5, .48, .42], .8, 3);
  cem.quad(V(S.x1, 4.2, S.z0), V(0, 0, 10), V(0, 1.3, 0), [.5, .48, .42], .8, 3);
  pav.p.push(...cem.p); { const o = pav.n.length / 3; pav.n.push(...cem.n); pav.c.push(...cem.c); pav.uv.push(...cem.uv); cem.i.forEach(i => pav.i.push(i + o)); }

  const mPrese = new T.MeshPhongMaterial({ vertexColors: true, shininess: 48, specular: 0x4a4a4a });   // plastica
  // arredi: un solo oggetto
  const a = new Lotto(), gr = [.33, .33, .32], legno = hex('#8a6236'), aranc = hex('#b4532a'), met = [.30, .31, .32];
  for (const z of [-2.4, 1.2]) a.box(0, H - .22, z, 12, .42, .34, [.42, .39, .33]);         // travi
  for (let x = -5; x <= 5; x += 1.25) a.box(x, H - .03, -.2, .05, .06, 10, [.36, .34, .3]);   // nervature
  a.tubo(V(-6, 5.02, .2), V(6, 5.02, .2), .085, aranc, 12); a.tubo(V(3.6, 5.0, -5), V(3.6, 5.0, 4.8), .06, aranc, 10);
  a.tubo(V(-4.6, 5.1, -5), V(-4.6, 5.1, 4.8), .11, met, 12); a.tubo(V(-6, 5.2, -1.7), V(6, 5.2, -1.7), .05, met, 8);
  for (let x = -5.4; x < 6; x += 1.05) a.box(x, 4.92, -5.0 + .45, .07, .5, .07, legno);     // montanti di legno sopra le pareti
  for (let z = -4.2; z < 4.6; z += 1.05) { a.box(-5.75, 4.92, z, .07, .5, .07, legno); a.box(5.0, 4.92, z, .07, .5, .07, legno); }
  for (const k of NEON) { const yy = k.p.y; const dx = k.dir ? .62 : 0, dz = k.dir ? 0 : .62; a.box(k.p.x, yy, k.p.z, .1 + dx * 2, .05, .1 + dz * 2, [.6, .6, .6]); a.box(k.p.x, yy - .035, k.p.z, .055 + dx * 2, .035, .055 + dz * 2, [1.6, 1.62, 1.66], 0, true); }
  for (const [x, z] of [[-2.1, -2.4], [1, -2.4], [-2.1, 2.6], [1, 2.6]]) {                    // lampade a campana
    a.tubo(V(x, 5.4, z), V(x, 4.75, z), .012, met, 5); const c = new T.CylinderGeometry(.07, .24, .24, 18, 1, true); a.agg(c, new T.Matrix4().setPosition(x, 4.64, z), [.45, .46, .47]);
    const c2 = new T.SphereGeometry(.08, 10, 8); a.agg(c2, new T.Matrix4().setPosition(x, 4.58, z), [1.15, 1.1, 1.0], true);
  }
  export_ostacoli.length = ostacoliSopra.length = 0;
  const ost = (x, z, hx, hz) => export_ostacoli.push({ x, z, hx, hz });
  const panca = (x, z, sx, sz, c = gr) => { a.box(x, .2, z, sx, .4, sz, c); a.box(x, .41, z, sx + .02, .03, sz + .02, c.map(v => v * 1.25)); ost(x, z, sx / 2, sz / 2); };
  panca(-2.72, .4, .42, 1.7); panca(-1.4, -1.72, 1.6, .42); panca(1.2, -1.72, 1.3, .42, hex('#1f4a48')); panca(2.1, 1.7, .42, 1.6);
  const barile = (x, z) => {
    a.tubo(V(x, 0, z), V(x, .72, z), .2, hex('#1239a0'), 18); a.tubo(V(x, .2, z), V(x, .23, z), .206, hex('#1a48bb'), 18); a.tubo(V(x, .5, z), V(x, .53, z), .206, hex('#1a48bb'), 18);
    a.tubo(V(x, .72, z), V(x, .77, z), .21, [.04, .04, .045], 18); a.tubo(V(x, .77, z), V(x, 1.75, z), .013, [.6, .6, .6], 6); a.box(x, 1.72, z, .035, .12, .02, [.1, .1, .1]); ost(x, z, .2, .2);
  };
  barile(-2.65, -1.5); barile(2.0, -.1); barile(-2.65, 2.4);
  a.box(-1.1, 3.05, 3.9, 1.25, .18, .16, legno.map(v => v * 1.35));                          // trave appesa a catene
  for (const x of [-1.6, -.6]) for (const z of [3.84, 3.96]) a.tubo(V(x, 3.14, z), V(x, 5.4, z), .008, met, 4);
  for (const x of [-1.55, -1.25, -.95, -.65]) a.box(x, 3.0, 3.815, .16, .05, .012, [.12, .07, .03], 0, true);
  // nastro giallo e nero attorno al pannello di allenamento
  { const w = PARETI[2], lato = (sa, ta, sb, tb, n) => { for (let i = 0; i < n; i++) {
      const P = f => puntoParete(w, sa + (sb - sa) * f, ta + (tb - ta) * f), A = P(i / n), C = P((i + 1) / n), d = C.pos.clone().sub(A.pos), q = A.n.clone().cross(d).normalize().multiplyScalar(.055);
      const c = i % 2 ? [.03, .03, .03] : [.95, .72, .03], z = a.p.length / 3, o = A.n.clone().multiplyScalar(.006), L = luce(A.pos, A.n)[1], k = c.map(v => v * L);
      a.v(A.pos.clone().add(o).sub(q), A.n, k); a.v(C.pos.clone().add(o).sub(q), A.n, k); a.v(C.pos.clone().add(o).add(q), A.n, k); a.v(A.pos.clone().add(o).add(q), A.n, k); a.i.push(z, z + 1, z + 2, z, z + 2, z + 3);
    } };
lato(6.8, 1.02, 6.8, 2.98, 22); lato(9.4, 1.02, 9.4, 2.98, 22); }
  // zona dietro: scala, soppalco, parete da corda
  const retro = creaRetro({ g, Lotto, luce, tela, cartello, a, cem: pav, pav, mat, piano, SOP, ZM, ZF: S.z1, H, geoPresa, mPrese, COLORI, OST: export_ostacoli, OST2: ostacoliSopra, SCALA, NUMERI, NOMECOL, rnd, tra, PARETI, CORSIE, LISTELLI, puntoParete, tDaH, profilo, suParete });
  APPIGLI.length = 0; APPIGLI.push(...retro.appigli);
  add(mat, mb(tm)); add(pav, mb(tf));
  const arredi = add(a, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }));
  await avanza('Avvito le prese');


  // cartelli (nome inventato)
  const f = (x, s, c, t, px, py, al = 'left', w = 800) => { x.font = `${w} ${s}px "Arial Narrow",Arial,sans-serif`; x.fillStyle = c; x.textAlign = al; x.textBaseline = 'middle'; x.fillText(t, px, py); };
  const banner = tela(1024, 224, (x, w, h) => {
    x.fillStyle = '#16181a'; x.fillRect(0, 0, w, h); const L = LOGO.largo; if (L) { const q = h - 44; x.imageSmoothingQuality = 'high'; x.drawImage(L, 26, 22, q * L.width / L.height, q); } else f(x, 84, '#f2c20c', 'Pietro arrampica cose', 30, 112);
    ['sala', 'boulder', 'immaginaria'].forEach((q, i) => f(x, 50, '#efece4', q, 700, 60 + i * 54, 'left', 600));
  });
  const striscione = cartello(g, banner, 2.5, .55, V(.2, 5.0, -3.85), V(0, 0, 1));
  let ga = null; const mondo = { gruppo: g, prese: [], pareti: PARETI, n: -1, striscione, insegne: retro.insegne, bil: retro.bil };
  let gl = null; const LUCI = ['#19d64a', '#2f7bff', '#ff2a22'];
  mondo.accendi = b => {                           // illumina un blocco della parete a 40 gradi: verde partenza, blu intermedie, rosso arrivo
    if (gl) { g.remove(gl); gl.geometry.dispose(); gl = null; } for (const h of mondo.prese) if (h.muro && !h.zoccolo) { h.blocco = null; h.start = h.top = false; } mondo.muro = b; if (!b) return;
    const l = new Lotto(), M = new T.Matrix4(); for (const [c, r, ruolo] of b.p) { const h = mondo.prese.find(q => q.muro && q.muro[0] === c && q.muro[1] === r); if (!h) continue; h.blocco = 99; h.start = ruolo === 0; h.top = ruolo === 2; const P = puntoParete(h.w, h.s, h.t), x = P.su.clone().cross(P.n), col = hex(LUCI[ruolo]), R = Math.max(.062, h.r * 1.15); M.makeBasis(x, P.su, P.n).setPosition(P.pos.clone().addScaledVector(P.n, .012)); l.agg(new T.RingGeometry(R, R + .013, 28), M, col, true); M.setPosition(P.pos.clone().addScaledVector(P.n, .014).addScaledVector(P.su, -R - .028)); l.agg(new T.CircleGeometry(.013, 14), M, col.map(v => v * 1.3 + .1), true); }
    gl = new T.Mesh(l.geo(), new T.MeshBasicMaterial({ vertexColors: true })); gl.matrixAutoUpdate = false; g.add(gl);
  };
  mondo.mPrese = mPrese; mondo.tMat = tm; const togli = () => { if (!ga) return; g.remove(ga); ga.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); if (o.material !== mPrese) { o.material.map?.dispose(); o.material.dispose(); } }); ga = null; };
  mondo.vuota = () => { mondo.accendi(null); togli(); mondo.arena?.smonta(); BLOCCHI.length = 0; mondo.prese = []; mondo.gara = null; mondo.solo = -1; mondo.n = -1; };          // via tutte le prese: si monta l'arena
  mondo.allestisci = (na, gara, solo) => { mondo.arena?.smonta();                 // smonta le prese vecchie e monta quelle nuove. solo = numero dell'unico blocco da montare
    togli(); ga = new T.Group(); g.add(ga); const uno = solo !== undefined; caricaBlocchi(gara ? gara.dati : uno ? [ALLESTIMENTI[na].blocchi[solo]] : ALLESTIMENTI[na].blocchi); mondo.n = gara ? -1 : na; mondo.solo = uno ? solo : -1; mondo.gara = gara || null; mondo.prese = creaPrese(ga, mPrese, Math.max(0, na), gara, uno); if (gara) return segniGara(gara);
    mondo.accendi(mondo.muro || null);
    BLOCCHI.forEach((b, bi) => {
      const t = tela(512, 200, (x, W, H2) => {
        x.fillStyle = '#17191b'; x.beginPath(); x.roundRect(0, 0, W, H2, 22); x.fill(); x.lineWidth = 6; x.strokeStyle = '#8b8f8d'; x.stroke(); x.fillStyle = COLORI[b.col]; x.beginPath(); x.roundRect(3, 3, 122, H2 - 6, [20, 0, 0, 20]); x.fill();
        f(x, b.num > 99 ? 62 : 84, ['bianco', 'giallo'].includes(b.col) ? '#16181a' : '#fff', b.num, 64, 104, 'center'); f(x, 54, '#fff', b.liv, 144, 68); f(x, 44, '#c9cbc9', b.stile, 148, 140, 'left', 400);
      });
      const P = b.targa; cartello(ga, t, .52, .203, P.pos.clone().addScaledVector(P.n, .05), P.n, P.su);
      for (const h of b.lista) if (h.start || h.top) {
        const e = tela(256, 88, (x, W, H2) => { x.fillStyle = h.top ? '#111' : '#f4f2ea'; x.fillRect(0, 0, W, H2); f(x, h.top ? 66 : 48, h.top ? '#fff' : '#111', h.top ? 'TOP' : 'PARTENZA', W / 2, H2 / 2 + 3, 'center'); }), su = puntoParete(h.w, h.s, h.t).su;
        cartello(ga, e, .21, .072, h.pos.clone().addScaledVector(su, h.top ? -.165 : -.17).addScaledVector(h.n, .02), h.n, su);
      }
    });
  };
  // in gara: START e TOP dello stesso colore, ZONA di colore diverso, numero del blocco sulla targhetta
  const segniGara = gara => {
    mondo.accendi(null); const eti = (h, t, bg, fg, giu, l = .21) => { const e = tela(256, 88, (x, W, H2) => { x.fillStyle = bg; x.fillRect(0, 0, W, H2); f(x, 60, fg, t, W / 2, H2 / 2 + 3, 'center'); }), su = puntoParete(h.w, h.s, h.t).su; cartello(ga, e, l, l * .343, h.pos.clone().addScaledVector(su, giu - h.r * .55).addScaledVector(h.n, .02), h.n, su); };
    BLOCCHI.forEach(b => { const t = tela(512, 200, (x, W, H2) => { x.fillStyle = '#17191b'; x.beginPath(); x.roundRect(0, 0, W, H2, 22); x.fill(); x.lineWidth = 6; x.strokeStyle = '#8b8f8d'; x.stroke(); x.fillStyle = COLORI[b.col]; x.beginPath(); x.roundRect(3, 3, 142, H2 - 6, [20, 0, 0, 20]); x.fill(); f(x, 96, ['bianco', 'giallo'].includes(b.col) ? '#16181a' : '#fff', `${gara.sigla || ''}${b.num}`, 74, 104, 'center'); f(x, 50, '#fff', gara.nome, 166, 70); f(x, 42, '#c9cbc9', `Blocco ${b.num}`, 168, 140, 'left', 400); }), P = b.targa; cartello(ga, t, .52, .203, P.pos.clone().addScaledVector(P.n, .05), P.n, P.su); for (const h of b.lista) { if (h.start) eti(h, 'START', '#c8281f', '#fff', -.12); if (h.top) eti(h, 'TOP', '#c8281f', '#fff', -.12); if (h.zona) eti(h, 'ZONA', '#f2c20c', '#141414', -.11, .19); } });
  };
  // luci per prese, mani e atleta: solo due, senza ombre
  scene.add(new T.HemisphereLight(0xffffff, 0x9a948a, 2.35)); const sole = new T.DirectionalLight(0xfffaf0, 1.35); sole.position.set(.6, 5, 2.2); scene.add(sole);
  scene.background = new T.Color(0x15130f);
  return mondo;
}
export const export_ostacoli = [];
