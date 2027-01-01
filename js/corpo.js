// MANI E ATLETA: forme generate da formule (nessun modello esterno), con scheletro per l'animazione.
import * as T from '../lib/three.module.min.js?v=19';
import { tela } from './mondo.js?v=19';
import { LOGO } from './logo.js?v=19';
import { L1, L2, G1, G2, Braccio, Gamba, amb, proporzioni, usa } from './anatomia.js?v=19';
// Stampa della maglia: il logo del gioco. Se l'immagine non c'è, il nome scritto a lettere
const stampaMaglia = () => tela(1024, 700, (x, W, H) => {
  const L = LOGO.grande; if (L) { const h = H - 8, w = h * L.width / L.height; x.imageSmoothingQuality = 'high'; x.drawImage(L, (W - w) / 2, 4, w, h); return; }
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#f2c20c'; x.font = '800 210px Arial,sans-serif'; x.fillText('PIETRO', W / 2, 140); x.font = '800 140px Arial,sans-serif'; x.fillText('ARRAMPICA', W / 2, 340); x.font = '800 260px Arial,sans-serif'; x.fillText('COSE', W / 2, 560);
});
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), _y = V(), _q1 = new T.Quaternion();

// ---------------------------------------------------------------- SUPERFICI
// Ogni parte del corpo è l'unione morbida di capsule (muscoli, ossa, stoffa). q.f schiaccia lungo la profondità, q.M porta nel sistema della parte.
const _loc = [0, 0, 0];
function inLocale(q, x, y, z) { const m = q.M; if (!m) { _loc[0] = x; _loc[1] = y; _loc[2] = z; } else { _loc[0] = m[0] * x + m[4] * y + m[8] * z + m[12]; _loc[1] = m[1] * x + m[5] * y + m[9] * z + m[13]; _loc[2] = m[2] * x + m[6] * y + m[10] * z + m[14]; } }
let _t = 0;                                               // posizione lungo la capsula dell'ultimo punto misurato
const segDist = (px, py, pz, q) => {
  inLocale(q, px, py, pz); px = _loc[0]; py = _loc[1]; pz = _loc[2]; const f = q.f || 1, ax = q.a[0], ay = q.a[1], az = q.a[2], bx = q.b[0] - ax, by = q.b[1] - ay, bz = (q.b[2] - az) / f;
  const dx = px - ax, dy = py - ay, dz = (pz - az) / f, L = bx * bx + by * by + bz * bz; const t = _t = L ? Math.min(1, Math.max(0, (dx * bx + dy * by + dz * bz) / L)) : 0;
  return (Math.hypot(dx - bx * t, dy - by * t, dz - bz * t) - (q.r[0] + (q.r[1] - q.r[0]) * t)) * Math.min(1, f);
};
// superficie morbida (metodo "surface nets") + pesi per lo scheletro + ombre nelle pieghe del corpo
// tagli: [{ M, asse, v, verso, r }] = piani che tagliano la stoffa (maniche, orli, collo)
export function superficie(prim, passo, k, sfuma, { zona, tagli = [], fine = false } = {}) {
  const lo = [9, 9, 9], hi = [-9, -9, -9], m = 2.5 * passo + k;
  for (const q of prim) { const C = q.C = q.M ? inversa(q.M) : null; q.wA = q.wa || [[q.o || 0, 1]]; q.wB = q.wb || q.wA; const R = Math.max(...q.r) / Math.min(1, 1); q.lo = [9, 9, 9]; q.hi = [-9, -9, -9]; for (const e of ['a', 'b']) { const p = q[e], w = C ? [C[0] * p[0] + C[4] * p[1] + C[8] * p[2] + C[12], C[1] * p[0] + C[5] * p[1] + C[9] * p[2] + C[13], C[2] * p[0] + C[6] * p[1] + C[10] * p[2] + C[14]] : p; for (let i = 0; i < 3; i++) { q.lo[i] = Math.min(q.lo[i], w[i] - R); q.hi[i] = Math.max(q.hi[i], w[i] + R); } } if (q.op !== -1) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], q.lo[i] - 2.2 * passo); hi[i] = Math.max(hi[i], q.hi[i] + 2.2 * passo); } }
  const n = lo.map((l, i) => Math.ceil((hi[i] - l) / passo) + 1), [nx, ny, nz] = n, val = new Float32Array(nx * ny * nz).fill(1);
  const unisci = (d, e, kk) => { if (e > d + kk) return d; const h = Math.max(kk - Math.abs(d - e), 0) / kk; return Math.min(d, e) - h * h * kk * .25; };
  for (const q of prim) {                                  // ogni capsula tocca solo le celle vicine
    const c0 = [], c1 = []; for (let i = 0; i < 3; i++) { c0[i] = Math.max(0, Math.floor((q.lo[i] - m - lo[i]) / passo)); c1[i] = Math.min(n[i] - 1, Math.ceil((q.hi[i] + m - lo[i]) / passo)); } const kk = q.k ?? k;
    for (let z = c0[2]; z <= c1[2]; z++) for (let y = c0[1]; y <= c1[1]; y++) for (let x = c0[0]; x <= c1[0]; x++) { const i = x + nx * (y + ny * z), e = segDist(lo[0] + x * passo, lo[1] + y * passo, lo[2] + z * passo, q); if (q.op === -1) { if (-e > val[i] - kk) val[i] = -unisci(-val[i], e, kk); } else val[i] = unisci(val[i], e, kk); }
  }
  const bordo = (x, y, z) => { let b = -9; for (const g of tagli) { inLocale(g, x, y, z); if (g.r && Math.hypot(_loc[(g.asse + 1) % 3], _loc[(g.asse + 2) % 3]) > g.r) continue; const v = (_loc[g.asse] + (g.pend ? g.pend * _loc[2] : 0) + (g.curva ? g.curva * _loc[2] * _loc[2] : 0) + (g.cx ? g.cx * _loc[0] * _loc[0] : 0) - g.v) * g.verso; if (v > b) b = v; } return b; };
  const val0 = tagli.length ? val.slice() : val; if (tagli.length) for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const i = x + nx * (y + ny * z); if (val[i] > .9) continue; const b = bordo(lo[0] + x * passo, lo[1] + y * passo, lo[2] + z * passo); if (b > val[i]) val[i] = b; }
  const id = new Int32Array(val.length).fill(-1), pos = [], idx = [], C = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const i = x + nx * (y + ny * z); let s = 0; for (let c = 0; c < 8; c++) if (val[i + C[c]] < 0) s |= 1 << c; if (s === 0 || s === 255) continue;
    let a = 0, b = 0, c = 0, m2 = 0; for (const [p, q] of E) { if (((s >> p) & 1) === ((s >> q) & 1)) continue; const va = val[i + C[p]], t = va / (va - val[i + C[q]]); a += (p & 1) + ((q & 1) - (p & 1)) * t; b += (p >> 1 & 1) + ((q >> 1 & 1) - (p >> 1 & 1)) * t; c += (p >> 2) + ((q >> 2) - (p >> 2)) * t; m2++; }
    id[i] = pos.length / 3; pos.push(lo[0] + (x + a / m2) * passo, lo[1] + (y + b / m2) * passo, lo[2] + (z + c / m2) * passo);
  }
  const quad = (a, b, c, d, inv) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; inv ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); }, sy = nx, sz = nx * ny;
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) { const i = x + nx * (y + ny * z), v = val[i] < 0; if (v !== val[i + 1] < 0) quad(id[i - sy - sz], id[i - sz], id[i], id[i - sy], !v); if (v !== val[i + sy] < 0) quad(id[i - 1 - sz], id[i - 1], id[i], id[i - sz], !v); if (v !== val[i + sz] < 0) quad(id[i - 1 - sy], id[i - sy], id[i], id[i - 1], !v); }
  // campo interpolato dalla griglia: serve per normali, rifinitura dei punti e ombre
  const cam = (x, y, z, val_ = val) => { const val = val_; x = Math.min(nx - 1.01, Math.max(0, (x - lo[0]) / passo)); y = Math.min(ny - 1.01, Math.max(0, (y - lo[1]) / passo)); z = Math.min(nz - 1.01, Math.max(0, (z - lo[2]) / passo)); const X = x | 0, Y = y | 0, Z = z | 0, a = x - X, b = y - Y, c = z - Z, i = X + nx * (Y + ny * Z), L = (p, q, t) => p + (q - p) * t; return L(L(L(val[i], val[i + 1], a), L(val[i + sy], val[i + sy + 1], a), b), L(L(val[i + sz], val[i + sz + 1], a), L(val[i + sz + sy], val[i + sz + sy + 1], a), b), c); };
  const esatto = (x, y, z) => { let d = 1; for (const q of prim) { const e = segDist(x, y, z, q), kk = q.k ?? k; if (q.op === -1) { if (-e > d - kk) d = -unisci(-d, e, kk); } else d = unisci(d, e, kk); } if (tagli.length) d = Math.max(d, bordo(x, y, z)); return d; }, F = fine ? esatto : cam;
  const N = pos.length / 3, nor = new Float32Array(N * 3), si = new Uint8Array(N * 4), sw = new Float32Array(N * 4), reg = new Float32Array(N), omb = new Float32Array(N), bor = new Float32Array(N), locale = new Float32Array(N * 3), e = passo * (fine ? .5 : .9), acc = new Float32Array(64);
  for (let i = 0; i < N; i++) {
    let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], gx, gy, gz, L; const nrm = () => { gx = F(x + e, y, z) - F(x - e, y, z); gy = F(x, y + e, z) - F(x, y - e, z); gz = F(x, y, z + e) - F(x, y, z - e); L = Math.hypot(gx, gy, gz) || 1; gx /= L; gy /= L; gz /= L; }; nrm();
    bor[i] = tagli.length ? -bordo(x, y, z) : 1; if (tagli.length && Math.abs(bor[i]) < passo * .95 && Math.abs(cam(x, y, z, val0)) < passo * .95) { for (let g = 0; g < 4; g++) { const h = passo * .4, b0 = bordo(x, y, z), bx = (bordo(x + h, y, z) - bordo(x - h, y, z)) / (2 * h), by = (bordo(x, y + h, z) - bordo(x, y - h, z)) / (2 * h), bz = (bordo(x, y, z + h) - bordo(x, y, z - h)) / (2 * h), bq = bx * bx + by * by + bz * bz || 1; x -= bx * b0 / bq; y -= by * b0 / bq; z -= bz * b0 / bq; const c0 = cam(x, y, z, val0), cx = (cam(x + h, y, z, val0) - cam(x - h, y, z, val0)) / (2 * h), cy = (cam(x, y + h, z, val0) - cam(x, y - h, z, val0)) / (2 * h), cz = (cam(x, y, z + h, val0) - cam(x, y, z - h, val0)) / (2 * h), cq = Math.max(.3, cx * cx + cy * cy + cz * cz); x -= cx * c0 / cq; y -= cy * c0 / cq; z -= cz * c0 / cq; } if (Math.hypot(x - pos[i * 3], y - pos[i * 3 + 1], z - pos[i * 3 + 2]) < passo * 1.6) { pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; bor[i] = 0; const h = passo * .9; gx = cam(x + h, y, z, val0) - cam(x - h, y, z, val0); gy = cam(x, y + h, z, val0) - cam(x, y - h, z, val0); gz = cam(x, y, z + h, val0) - cam(x, y, z - h, val0); L = Math.hypot(gx, gy, gz) || 1; gx /= L; gy /= L; gz /= L; } else { x = pos[i * 3]; y = pos[i * 3 + 1]; z = pos[i * 3 + 2]; } } if (bor[i] > passo * 1.2) { const d = Math.max(-passo * .5, Math.min(passo * .5, F(x, y, z))); x -= gx * d; y -= gy * d; z -= gz * d; pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; if (fine) nrm(); }
    nor[i * 3] = gx; nor[i * 3 + 1] = gy; nor[i * 3 + 2] = gz; const o1 = cam(x + gx * .022, y + gy * .022, z + gz * .022) / .022, o2 = cam(x + gx * .05, y + gy * .05, z + gz * .05) / .05; omb[i] = Math.min(1, Math.max(0, .45 * Math.min(1, o1) + .55 * Math.min(1, o2)));
    // pesi: capsule vicine, con l'osso che cambia lungo la capsula
    let mn = 9, best = null; const D = []; for (const q of prim) { if (q.op === -1) continue; const d = segDist(x, y, z, q); D.push(d, _t); if (d < mn) { mn = d; best = q; } } acc.fill(0); let j = 0; for (const q of prim) { if (q.op === -1) continue; const d = D[j++], t = D[j++], w = Math.max(0, 1 - (d - mn) / sfuma) ** 2 * (q.p ?? 1); if (!w) continue; for (const [o, v] of q.wA) acc[o] += w * v * (1 - t); for (const [o, v] of q.wB) acc[o] += w * v * t; }
    let S = 0; for (let g = 0; g < 4; g++) { let b = 0, bv = 0; for (let o = 0; o < 64; o++) if (acc[o] > bv) { bv = acc[o]; b = o; } si[i * 4 + g] = b; sw[i * 4 + g] = bv; S += bv; acc[b] = 0; } for (let g = 0; g < 4; g++) sw[i * 4 + g] /= S || 1; inLocale(best, x, y, z); locale[i * 3] = _loc[0]; locale[i * 3 + 1] = best.pia ? -_loc[2] : _loc[1]; locale[i * 3 + 2] = best.pia ? _loc[1] : _loc[2]; reg[i] = zona ? zona(best, x, y, z) : 0;
  }
  return { pos: new Float32Array(pos), nor, si, sw, idx, zona: reg, omb, bor, loc: locale };
}
const _im = new T.Matrix4(); const inversa = m => _im.fromArray(m).invert().toArray();
// unisce più parti in una sola geometria (una sola chiamata di disegno)
function unisciParti(P) {
  const g = new T.BufferGeometry(), N = P.reduce((a, p) => a + p.pos.length / 3, 0), f = (k, n, A = Float32Array) => { const o = new A(N * n); let q = 0; for (const p of P) { o.set(p[k], q); q += p[k].length; } return o; }, idx = []; let b = 0; for (const p of P) { for (const i of p.idx) idx.push(i + b); b += p.pos.length / 3; }
  g.setAttribute('position', new T.BufferAttribute(f('pos', 3), 3)); g.setAttribute('normal', new T.BufferAttribute(f('nor', 3), 3)); g.setAttribute('skinIndex', new T.BufferAttribute(f('si', 4, Uint8Array), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(f('sw', 4), 4)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(N * 3).fill(1), 3)); g.setAttribute('zona', new T.BufferAttribute(f('zona', 1), 1)); g.setAttribute('bordo', new T.BufferAttribute(f('bor', 1), 1)); g.setAttribute('luogo', new T.BufferAttribute(f('loc', 3), 3)); g.setIndex(idx); g.userData.zone = g.attributes.zona.array; g.userData.omb = f('omb', 1); return g;
}

export const PELLI = ['#f0c8a8', '#d9a07a', '#a96f4a', '#6b4430'];
export const MAGLIE = ['#1d4fc4', '#e2542c', '#1b8f83', '#e6b422', '#e9e6df']; // la prima è la maglia della squadra, con stampa
const CAPELLI = ['#5b3f2b', '#2a1b13'];

// quanto scuriscono le pieghe del corpo
const OMBRA = o => .62 + .38 * o;
// fine = lunghezza visibile dell'avambraccio (nel visore sfuma, con il corpo intero si ferma al polso)
export const TAGLIO = { value: .034 }, SFUMA = { value: .002 };
// Pelle della mano: pieghe delle dita, linee del palmo e grana calcolate nello shader (nessuna texture)
function pelleMano() {
  const m = new T.MeshPhongMaterial({ vertexColors: true, shininess: 16, specular: 0x1e1613 });
  m.onBeforeCompile = h => {
    h.uniforms.taglio = TAGLIO; h.uniforms.sfuma = SFUMA;
    h.vertexShader = 'attribute float piega,zona,lato;varying vec3 vR;varying float vJ,vZ,vP;\n' + h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=vec3(position.x*lato,position.yz);vJ=piega;vZ=zona;vP=normal.z;');
    h.fragmentShader = `uniform float taglio,sfuma;varying vec3 vR;varying float vJ,vZ,vP;
      float hh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float gr(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
      float ln(float d,float w){d/=w;return exp(-d*d);}
      ` + h.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      {float q=(-vR.y-taglio+sfuma)/sfuma;if(q>0.){float d=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));if(q>=1.||d<q)discard;}}
      if(vZ<.5){float pal=smoothstep(.15,.6,vP),dor=smoothstep(.1,.6,-vP);
        float s=pal*(.34*ln(vJ,.00065)+.16*ln(vJ-.0016,.0005));
        s+=dor*.20*exp(-vJ*vJ/.000022)*(.5+.5*sin(vJ*3600.+gr(vR*400.)*2.));
        vec2 p=vR.xy;float c1=length(p-vec2(.047,.026)),c2=p.y-.066-.010*sin((p.x+.034)*42.),c3=p.y-.0555-p.x*.34;
        s+=pal*(.30*ln(c1-.0355,.0008)*step(p.x,.036)*step(.012,p.y)*step(p.y,.066)+.27*ln(c2,.0008)*smoothstep(-.040,-.030,p.x)*step(p.x,.018)+.24*ln(c3,.0007)*step(-.026,p.x)*step(p.x,.028))*step(p.y,.086);
        float g=gr(vR*900.)*.5+gr(vR*260.)*.5;diffuseColor.rgb*=(1.-min(.45,s))*(.93+.14*g);}`);
  };
  m.customProgramCacheKey = () => 'mano'; return m;
}
// ---------------------------------------------------------------- MANO
// Assi: +Y dita, +Z palmo, pollice a +X (destra) o -X (sinistra). Origine = polso.
export class Mano {
  constructor(lato, passo = .0034) {
    const s = lato ? 1 : -1, P = [], dita = [[.0300, .090, .085, [.041, .025, .0195], .0092], [.0100, .0945, .02, [.045, .029, .0205], .0094], [-.0098, .0905, -.045, [.042, .027, .0200], .0089], [-.0280, .081, -.13, [.033, .020, .0180], .0079]];
    const gi = [[0, 0, 0]], pad = [-1];
    // palmo pieno: quattro metacarpi, eminenze di pollice e mignolo, nocche, polso
    [[.0150, .0300], [.0055, .0100], [-.0050, -.0098], [-.0125, -.0275]].forEach(([x0, x1], i) => { const y = dita[i][1]; P.push({ a: [s * x0, .010, 0], b: [s * x1, y - .005, 0], r: [.0165, i === 3 ? .0112 : .0126], o: 0, k: .012 }); P.push({ a: [s * x1, y - .003, -.0062], b: [s * x1, y + .001, -.0050], r: [.0078, .0076], o: 0, k: .006 }); });
    P.push({ a: [s * .001, .028, .002], b: [s * .001, .074, .001], r: [.0155, .0135], o: 0, k: .012 }, { a: [s * .0150, .021, .0078], b: [s * .034, .046, .0105], r: [.0165, .0125], o: 0, k: .012 }, { a: [-s * .0145, .023, .0052], b: [-s * .0265, .058, .0055], r: [.0140, .0110], o: 0, k: .012 }, { a: [s * .036, .050, .006], b: [s * .031, .074, .002], r: [.0095, .0085], o: 0, k: .010 }, // polso e avambraccio: seguono l'osso 15, che ha la direzione vera del braccio
      { a: [0, .004, 0], b: [0, .020, 0], r: [.0252, .0248], f: .80, wa: [[15, .45], [0, .55]], wb: [[0, 1]], k: .014 }, { a: [0, -.030, 0], b: [0, .004, 0], r: [.0262, .0252], f: .78, wa: [[15, 1]], wb: [[15, .45], [0, .55]], k: .012 }, { a: [0, -.125, 0], b: [0, -.030, 0], r: [.0355, .0262], f: .86, wa: [[15, 1]], wb: [[15, 1]], k: .012 });
    for (const [x, y, an, l, r] of dita) { let p = [s * x, y, 0]; l.forEach((q, j) => { const b = [p[0] + s * Math.sin(an) * q, p[1] + Math.cos(an) * q, p[2] + .001 * j]; const o = gi.length; gi.push(p); pad.push(j ? o - 1 : 0); P.push({ a: p, b, r: [r * [1, .93, .87][j], r * [.93, .87, .76][j]], o, k: j ? .0022 : .0052 }); p = b; }); }
    const t0 = [s * .032, .034, .010], t1 = [s * .057, .062, .018], t2 = [s * .068, .088, .02]; gi.push(t0); pad.push(0); P.push({ a: t0, b: t1, r: [.0128, .0104], o: 13, k: .009 }); gi.push(t1); pad.push(13); P.push({ a: t1, b: t2, r: [.0104, .0084], o: 14, k: .0024 });
    gi.push([0, 0, 0]); pad.push(0); const g = unisciParti([superficie(P, passo, .007, .0095, { fine: true })]); this.dettagli(g, P, gi, s);
    this.ossa = gi.map(() => new T.Bone()); gi.forEach((p, i) => { const q = pad[i] < 0 ? [0, 0, 0] : gi[pad[i]]; this.ossa[i].position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (pad[i] >= 0) this.ossa[pad[i]].add(this.ossa[i]); });
    this.mat = pelleMano(); this.mesh = new T.SkinnedMesh(g, this.mat); this.mesh.add(this.ossa[0]); this.mesh.updateMatrixWorld(true); this.mesh.bind(new T.Skeleton(this.ossa)); this.mesh.frustumCulled = false; this.s = s; this.curl = 0; this.gesso = -1;
  }
  // unghie (piccole toppe curve, rigide con l'ultima falange) e distanza dalle pieghe delle dita
  dettagli(g, P, gi, s) {
    const pos = Array.from(g.attributes.position.array), nor = Array.from(g.attributes.normal.array), si = Array.from(g.attributes.skinIndex.array), sw = Array.from(g.attributes.skinWeight.array), col = Array.from(g.attributes.color.array), idx = Array.from(g.index.array), z = Array.from(g.userData.zone), N = z.length, pie = new Float32Array(N).fill(1);
    const ossa = [[1, 2, 3], [4, 5, 6], [7, 8, 9], [10, 11, 12], [13, 14]];
    for (let i = 0; i < N; i++) { const y = pos[i * 3 + 1], x = pos[i * 3]; let b = 1; for (const D of ossa) D.forEach((o, j) => { const q = P.find(p => p.o === o), dx = q.b[0] - q.a[0], dy = q.b[1] - q.a[1], L = Math.hypot(dx, dy), t = ((x - q.a[0]) * dx + (y - q.a[1]) * dy) / L, lat = Math.abs((x - q.a[0]) * dy - (y - q.a[1]) * dx) / L; if (lat > .0125 || t < -.012 || t > L + .012) return; const v = t - (j ? 0 : D.length === 3 ? .016 : 99); if (Math.abs(v) < Math.abs(b)) b = v; }); pie[i] = b; }
    const pp = Array.from(pie);
    for (const D of ossa) {
      const o = D[D.length - 1], q = P.find(p => p.o === o), poll = D.length === 2, d = V(q.b[0] - q.a[0], q.b[1] - q.a[1], q.b[2] - q.a[2]), L = d.length(); d.normalize(); const dor = poll ? V(s * .62, -.1, -.78) : V(0, 0, -1); dor.addScaledVector(d, -dor.dot(d)).normalize(); const lat = d.clone().cross(dor), R = q.r[1] * 1.07, b0 = pos.length / 3, nu = 6, nv = 5;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu * 2 - 1, v = j / nv, a = u * .98 * (1 - .16 * Math.pow(Math.abs(v * 2 - 1), 3)), t = L * (.52 + .62 * v) - (Math.abs(u) ** 3) * L * .10 * (v > .5 ? 1 : -1), cu = v > .62 ? (v - .62) * .55 : 0, rr = (q.r[0] + (q.r[1] - q.r[0]) * Math.min(1, t / L)) * 1.075 * (1 - cu * .55), n = dor.clone().multiplyScalar(Math.cos(a)).addScaledVector(lat, Math.sin(a)); const p = V(q.a[0], q.a[1], q.a[2]).addScaledVector(d, t).addScaledVector(n, rr); pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); si.push(o, 0, 0, 0); sw.push(1, 0, 0, 0); col.push(1, 1, 1); z.push(v > .86 ? 3 : 2); pp.push(1); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b0 + j * (nu + 1) + i, c = a + nu + 1; idx.push(a, a + 1, c + 1, a, c + 1, c); }
    }
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('skinIndex', new T.Uint8BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('piega', new T.Float32BufferAttribute(pp, 1)); const Nz = z.length, om = new Float32Array(Nz).fill(1); om.set(g.userData.omb); g.userData.omb = om; g.userData.zone = z; g.deleteAttribute('bordo'); g.deleteAttribute('luogo'); g.setAttribute('zona', new T.Float32BufferAttribute(z.map(v => v), 1)); g.setAttribute('lato', new T.Float32BufferAttribute(new Float32Array(z.length).fill(s), 1)); g.setIndex(idx);
  }
  colora(pelle, maglia, gesso) {
    const ung = new T.Color(pelle).lerp(new T.Color('#f3b9a8'), .55), lun = new T.Color(pelle).lerp(new T.Color('#fff4ea'), .75), ros = new T.Color(pelle).multiply(new T.Color('#ffb49a'));
    const g = this.mesh.geometry, c = g.attributes.color, z = g.userData.zone, p = new T.Color(pelle), om = g.userData.omb, b = new T.Color('#f3f1ec'), pos = g.attributes.position, nz = g.attributes.normal, k = new T.Color();
    for (let i = 0; i < c.count; i++) {
      if (z[i] > 1) k.copy(z[i] === 3 ? lun : ung).lerp(b, gesso * .3); else {                       // magnesite soprattutto su dita e palmo, niente sul polso
        const sf = Math.min(1, Math.max(0, (pos.getY(i) + .004) / .035)), palmo = (Math.max(0, nz.getZ(i)) * .55 + Math.min(1, Math.max(0, (pos.getY(i) - .02) / .1)) * .55 + .12) * sf, gr = .85 + .3 * Math.abs(Math.sin(pos.getX(i) * 390) * Math.sin(pos.getY(i) * 310 + pos.getZ(i) * 270));
        k.copy(p).lerp(ros, .17 * sf * Math.max(0, nz.getZ(i)) + .17 * Math.min(1, Math.max(0, (pos.getY(i) - .11) / .06)) + (nz.getZ(i) < -.3 && Math.abs(pos.getY(i) - .092) < .012 ? .14 : 0)).lerp(b, Math.min(.93, gesso * palmo * gr * 1.15)); }
      k.multiplyScalar(OMBRA(om[i])); c.setXYZ(i, k.r, k.g, k.b);
    }
    c.needsUpdate = true;
  }
  // l'avambraccio visibile segue la direzione vera f: il polso si piega, non si spezza
  avambraccio(f) { const Q = this.mesh.quaternion, q = this.ossa[15].quaternion; _y.set(0, 1, 0).applyQuaternion(Q); _q1.setFromUnitVectors(_y, f); q.copy(Q).invert().multiply(_q1).multiply(Q); }
  // forma della mano: elenco di angoli [nocche, falange media, falange distale, pollice, opposizione] oppure nome della presa
  forma(tipo, k, dt) {
    const F = Mano.F, t = Array.isArray(tipo) ? tipo : tipo ? F[tipo] || F.giuga : null, v = this.v || (this.v = [.12, .15, .1, .1, 0]), q = 1 - Math.exp(-dt * 16); let mosso = 0;
    for (let i = 0; i < 5; i++) { const z = t ? t[i] : F.aperta[i] + (F.pugno[i] - F.aperta[i]) * k, d = (z - v[i]) * q; v[i] += d; mosso += Math.abs(d); }
    if (mosso < .0008) return; const o = this.ossa; for (let f = 0; f < 4; f++) { const m = 1 + (f - 1.5) * .06; o[1 + f * 3].rotation.x = v[0] * m; o[2 + f * 3].rotation.x = v[1] * m; o[3 + f * 3].rotation.x = v[2]; }
    o[13].rotation.set(.1 + v[3] * .55, 0, this.s * v[3] * .35 + this.s * v[4] * .25); o[14].rotation.set(v[3] * .3, 0, this.s * v[3] * .6);
  }
  piega(k) { // 0 aperta, 1 chiusa
    if (Math.abs(k - this.curl) < .002) return; this.curl = k; const o = this.ossa;
    for (let f = 0; f < 4; f++) { o[1 + f * 3].rotation.x = .12 + k * 1.05; o[2 + f * 3].rotation.x = .12 + k * 1.15; o[3 + f * 3].rotation.x = .08 + k * .75; }
    o[13].rotation.set(.1 + k * .55, 0, this.s * k * .55); o[14].rotation.set(k * .25, 0, this.s * k * .7);
  }
}

// giuga = presa piena; tacca = semi-arcuata (la più sicura per i tendini); svaso = mano aperta, molto palmo; pinza = pollice opposto
Mano.F = { aperta: [.12, .18, .12, .1, 0], pugno: [1.1, 1.2, .8, .9, .3], pronta: [.3, .5, .3, .25, .1], giuga: [.72, 1.2, .75, .55, .4], anello: [.85, 1.25, .8, .8, .5], tacca: [.38, 1.42, .12, .75, .15], svaso: [.34, .42, .28, .2, .1], volume: [.28, .34, .24, .15, 0], pinza: [.5, .7, .5, 1.0, 1.1], listello: [.35, 1.35, .15, .5, .1], cilindro: [.62, .95, .6, .45, .2], piede: [.4, 1.4, .1, .7, .1] };

// ---------------------------------------------------------------- ATLETA
const _tC = V();
export { L1, L2, G1, G2 };
// ossa: quelle con "½" ruotano a metà tra due segmenti, così gomiti, ginocchia, anche e spalle non si schiacciano
const BAC = 0, PET = 1, TES = 2, OM = 3, AV = 5, FE = 7, TI = 9, PI = 11, GOM = 13, GIN = 15, ANC = 17, SPA = 19, AVM = 21, AVD = 23, VIT = 25, COL = 26, NOSSA = 27;
const rad = g => g * Math.PI / 180, RX = a => new T.Matrix4().makeRotationX(rad(a)), RY = a => new T.Matrix4().makeRotationY(rad(a)), RZ = a => new T.Matrix4().makeRotationZ(rad(a)), POS = (x, y, z) => new T.Matrix4().makeTranslation(x, y, z);
const GIU = .034, SCT = .955, TP = 1.62;                    // la testa si costruisce nelle misure del volto e poi si abbassa (GIU) e si rimpicciolisce (SCT) attorno a TP
const calo = P => { const L = P.loc = P.loc || new Float32Array(P.pos.length), z = P.zona; for (let i = 0; i < P.pos.length; i += 3) { const y = P.pos[i + 1], t = Math.max(0, Math.min(1, (y - 1.455) / .135)), k = t * t * (3 - 2 * t); if (z[i / 3] === 5) { L[i] = P.pos[i]; L[i + 1] = y; L[i + 2] = P.pos[i + 2]; } P.pos[i] *= 1 + (SCT - 1) * k; P.pos[i + 2] *= 1 + (SCT - 1) * k; P.pos[i + 1] = y + ((TP + (y - TP) * SCT - GIU) - y) * k; } return P; };
const ABD = 20, FLA = 18, FLG = 36, FLB = 40;             // posa di riposo: gambe un po' aperte e piegate, gomiti a 40 gradi
export class Corpo {
  // st = aspetto (capelli, lunghi, pantaloni, passo); det = finezza delle superfici
  constructor(donna, st = {}) {
    const mie = usa(proporzioni(1.8)), d = donna, sp = d ? .168 : .19, an = .09, u = d ? .84 : 1; this.donna = d; this.sp = sp; this.an = an; this.st = st; this.capelli = st.capelli || CAPELLI[d ? 1 : 0]; this.pantaloni = st.pantaloni; const det = st.passo || .0125;
    // ---- scheletro a riposo
    const R = this.riposo = []; R[BAC] = POS(0, .95, 0); R[PET] = POS(0, 1.30, 0); R[VIT] = POS(0, 1.125, 0); R[COL] = POS(0, 1.455, .012); R[TES] = POS(0, 1.575 - GIU, .006);
    for (const s of [-1, 1]) { const o = s < 0 ? 0 : 1, E = V(s * (sp + L1), 1.415, 0), D = V(s * Math.cos(rad(FLB)), 0, -Math.sin(rad(FLB))), W = E.clone().addScaledVector(D, L2); R[SPA + o] = POS(s * sp, 1.415, 0); R[OM + o] = POS(s * sp, 1.415, 0); R[GOM + o] = POS(E.x, E.y, E.z).multiply(RY(s * FLB / 2)); R[AV + o] = POS(E.x, E.y, E.z).multiply(RY(s * FLB)); R[AVM + o] = R[AV + o].clone(); R[AVD + o] = POS(W.x, W.y, W.z).multiply(RY(s * FLB));
      const Rf = RZ(s * ABD).multiply(RX(FLA)), Rt = RZ(s * ABD).multiply(RX(FLA - FLG)), K = V(0, -G1, 0).applyMatrix4(Rf).add(V(s * an, .95, 0)), Cv = V(0, -G2, 0).applyMatrix4(Rt).add(K), q = new T.Quaternion().slerp(new T.Quaternion().setFromRotationMatrix(Rf), .5); R[FE + o] = POS(s * an, .95, 0).multiply(Rf); R[ANC + o] = new T.Matrix4().makeRotationFromQuaternion(q).setPosition(s * an, .95, 0); R[GIN + o] = POS(K.x, K.y, K.z).multiply(RZ(s * ABD)); R[TI + o] = POS(K.x, K.y, K.z).multiply(Rt); R[PI + o] = POS(Cv.x, Cv.y, Cv.z).multiply(Rt); }
    this.ossa = R.map(() => { const b = new T.Bone(); b.matrixAutoUpdate = false; b.matrixWorldAutoUpdate = false; return b; }); this.sch = new T.Skeleton(this.ossa, R.map(m => m.clone().invert()));
    const piatto = R.map(m => m.clone().multiply(RX(90)));  // stesso osso, ma schiacciato dall'alto in basso
    const cap = (L, o, a, b, r0, r1, wa, wb, e = {}) => L.push({ os: o, M: (e.pia ? piatto : R)[o].clone().invert().toArray(), a: e.pia ? [a[0], a[2], -a[1]] : a, b: e.pia ? [b[0], b[2], -b[1]] : b, r: [r0, r1], wa: typeof wa === 'number' ? [[wa, 1]] : wa, wb: typeof (wb ?? wa) === 'number' ? [[wb ?? wa, 1]] : wb ?? wa, ...e });
    // le matrici sopra servono come "mondo -> osso": superficie() le usa così come sono
    const pelle = [], magl = [], pant = [], cav = [], scar = [], tes = [], cape = [];
    // ---- maglia: torace, spalle, vita, maniche
    cap(magl, PET, [-.048, .012, -.004], [.048, .012, -.004], (d ? .108 : .121), (d ? .108 : .121), PET, PET, { f: .90 }); cap(magl, PET, [-.095 * u, .074, .002], [.095 * u, .074, .002], .070 * u, .070 * u, PET);
    cap(magl, VIT, [d ? -.040 : -.052, .045, 0], [d ? .040 : .052, .045, 0], d ? .092 : .110, d ? .092 : .110, [[VIT, .5], [PET, .5]], undefined, { f: .82 }); cap(magl, VIT, [d ? -.045 : -.055, -.055, .002], [d ? .045 : .055, -.055, .002], d ? .098 : .112, d ? .098 : .112, [[VIT, .8], [BAC, .2]], undefined, { f: .84 });
    cap(magl, BAC, [-.058, .055, .004], [.058, .055, .004], d ? .118 : .120, d ? .118 : .120, [[BAC, .75], [VIT, .25]], undefined, { f: .87 }); cap(magl, BAC, [d ? -.065 : -.060, -.018, .008], [d ? .065 : .060, -.018, .008], d ? .130 : .1240, d ? .130 : .1240, BAC, BAC, { f: .94 }); cap(magl, PET, [0, .125, .010], [0, .186, .012], .066 * u, .060 * u, [[PET, .8], [COL, .2]], [[PET, .5], [COL, .5]], { k: .022 });
    if (d) cap(magl, PET, [-.045, -.018, -.040], [.045, -.018, -.040], .054, .054, PET, PET, { k: .03 });
    for (const s of [-1, 1]) { const o = s < 0 ? 0 : 1;
      if (!d) cap(magl, PET, [s * .042, .030, -.066], [s * .098, .052, -.046], .050, .037, PET, [[PET, .7], [SPA + o, .3]], { k: .03 });
      cap(magl, PET, [s * .112 * u, .022, .012], [s * .078, -.150, .012], .054 * u, .044 * u, [[PET, .85], [SPA + o, .15]], [[PET, .5], [VIT, .5]]); cap(magl, PET, [s * .030, .168, .016], [s * .132 * u, .121, .008], .031 * u, .034 * u, [[PET, .7], [COL, .3]], [[PET, .6], [SPA + o, .4]], { k: .03 }); cap(magl, PET, [s * .074, .060, .058], [s * .068, -.030, .060], .046 * u, .042 * u, PET, PET, { k: .04 });
      cap(magl, OM + o, [-s * .03, -.006, 0], [s * .045, -.007, 0], .057 * u, .055 * u, [[PET, .4], [SPA + o, .6]], [[SPA + o, .5], [OM + o, .5]]); cap(magl, OM + o, [s * .012, .002, 0], [s * .085, -.001, 0], .057 * u, .052 * u, SPA + o, [[OM + o, .8], [SPA + o, .2]], { k: .03 }); cap(magl, OM + o, [s * .06, -.003, 0], [s * .108, -.004, 0], .0555 * u, .0570 * u, [[SPA + o, .3], [OM + o, .7]], OM + o, { k: .03 }); cap(magl, OM + o, [s * .108, -.004, 0], [s * .20, -.004, .002], .0570 * u, .0600 * u, OM + o, OM + o, { k: .03, p: 2 }); }
    // ---- braccia
    for (const s of [-1, 1]) { const o = s < 0 ? 0 : 1, U = d ? st.braccia || .84 : 1, Up = d ? st.polso || .935 : 1, A = [[OM + o, 1]], Gm = [[GOM + o, 1]], Av = [[AV + o, 1]], Am = [[AVM + o, 1]], Ad = [[AVD + o, 1]], x = v => s * v;
      cap(pelle, OM + o, [x(.140), 0, 0], [x(.17), 0, 0], .0445 * U, .0455 * U, A); cap(pelle, OM + o, [x(.145), .002, -.013], [x(.195), 0, -.012], .034 * U, .030 * U, A, A, { k: .02 }); cap(pelle, OM + o, [x(.140), -.002, .014], [x(.20), 0, .012], .035 * U, .028 * U, A, A, { k: .02 });
      cap(pelle, OM + o, [x(.17), 0, 0], [x(.245), 0, .001], .044 * U, .0365 * U, A, [[OM + o, .6], [GOM + o, .4]], { k: .02 }); cap(pelle, OM + o, [x(.245), 0, .001], [x(.28), 0, 0], .0365 * U, .0365 * U, [[OM + o, .5], [GOM + o, .5]], Gm, { k: .015 }); cap(pelle, GOM + o, [0, 0, .021], [x(.004), 0, .023], .017 * U, .017 * U, Gm, Gm, { k: .015 });
      cap(pelle, AV + o, [0, 0, 0], [x(.035), 0, 0], .0365 * U, .0385 * U, Gm, [[AV + o, .8], [GOM + o, .2]], { k: .015 }); cap(pelle, AV + o, [x(.035), 0, 0], [x(.095), 0, 0], .0385 * U, .0370 * U, Av, [[AV + o, .7], [AVM + o, .3]], { k: .02 }); cap(pelle, AV + o, [x(.012), .002, -.015], [x(.105), 0, -.008], .028 * U, .021 * U, [[AV + o, .7], [GOM + o, .3]], [[AVM + o, .6], [AV + o, .4]], { k: .02 });
      cap(pelle, AV + o, [x(.020), -.014, .002], [x(.115), -.008, 0], .029 * U, .020 * U, Av, [[AVM + o, .7], [AV + o, .3]], { k: .02 }); cap(pelle, AV + o, [x(.030), .012, .004], [x(.120), .007, .002], .026 * U, .019 * U, Av, [[AVM + o, .7], [AV + o, .3]], { k: .02 });
      cap(pelle, AV + o, [x(.090), 0, 0], [x(.160), 0, 0], .0375 * U, .0325 * U, [[AVM + o, .6], [AV + o, .4]], [[AVM + o, .6], [AVD + o, .4]], { pia: 1, f: .92, k: .02 }); cap(pelle, AV + o, [x(.155), 0, 0], [x(.215), 0, 0], .0332 * U, .0272 * Up, [[AVM + o, .6], [AVD + o, .4]], Ad, { pia: 1, f: .84, k: .02 }); cap(pelle, AV + o, [x(.215), 0, 0], [x(.246), 0, 0], .0272 * Up, .0215 * Up, Ad, Ad, { pia: 1, f: .78, k: .01 }); }
    // ---- pantaloni
    cap(pant, BAC, [-.058, .002, .002], [.058, .002, .002], d ? .121 : .113, d ? .121 : .113, BAC, BAC, { f: .90 }); cap(pant, BAC, [-.045, .060, 0], [.045, .060, 0], .102, .102, BAC, BAC, { f: .82 }); cap(pant, BAC, [0, -.055, .004], [0, -.078, .010], .064, .060, BAC);
    for (const s of [-1, 1]) { const o = s < 0 ? 0 : 1, U = d ? .95 : 1, x = v => s * v, Fe = [[FE + o, 1]], Gi = [[GIN + o, 1]], Ti = [[TI + o, 1]];
      cap(pant, BAC, [x(.062), -.030, .048], [x(.082), -.088, .040], d ? .082 : .076, d ? .074 : .068, [[BAC, .55], [ANC + o, .45]], [[ANC + o, .9], [BAC, .1]]); cap(pant, FE + o, [0, -.010, 0], [0, -.110, 0], .092 * U, .089 * U, [[ANC + o, .9], [BAC, .1]], [[ANC + o, .35], [FE + o, .65]]); cap(pant, FE + o, [0, -.110, 0], [0, -.250, 0], .089 * U, .077 * U, [[FE + o, .8], [ANC + o, .2]], Fe); cap(pant, FE + o, [0, -.250, 0], [0, -.385, 0], .077 * U, .065 * U, Fe, [[FE + o, .8], [GIN + o, .2]]);
      cap(pant, FE + o, [x(.012), -.100, -.024], [x(.008), -.330, -.015], .068 * U, .050 * U, Fe, Fe, { k: .03 }); cap(pant, FE + o, [0, -.100, .024], [0, -.350, .014], .060 * U, .045 * U, Fe, Fe, { k: .03 }); cap(pant, FE + o, [-x(.030), -.030, .004], [-x(.012), -.190, .004], .062 * U, .050 * U, [[ANC + o, .6], [BAC, .4]], Fe);
      cap(pant, FE + o, [0, -.385, 0], [0, -.450, 0], .065 * U, .0615 * U, [[FE + o, .7], [GIN + o, .3]], Gi, { k: .025 }); cap(pant, GIN + o, [0, .012, -.030], [0, -.018, -.031], .036 * U, .035 * U, Gi, Gi, { k: .025 }); cap(pant, TI + o, [0, 0, 0], [0, -.060, .002], .0615 * U, .0600 * U, Gi, [[TI + o, .8], [GIN + o, .2]], { k: .025 }); cap(pant, TI + o, [0, -.060, .002], [0, -.240, .004], .0600 * U, .0530 * U, Ti, Ti, { k: .025 }); cap(pant, TI + o, [0, -.070, .024], [0, -.190, .020], .045 * U, .040 * U, Ti, Ti, { k: .03 }); cap(pant, TI + o, [0, -.240, .003], [0, -.380, 0], .0530 * U, .0510 * U, Ti);
      cap(cav, TI + o, [0, -.270, 0], [0, -.360, 0], .0400 * U, .0345 * U, Ti, Ti, { k: .02 }); cap(cav, TI + o, [0, -.360, 0], [0, -.420, 0], .0345 * U, .0350 * U, Ti, [[PI + o, .6], [TI + o, .4]], { k: .02 }); cap(cav, TI + o, [0, -.300, .020], [0, -.400, .026], .020, .017, Ti, [[PI + o, .5], [TI + o, .5]], { k: .02 }); for (const z of [-1, 1]) cap(cav, TI + o, [z * .028, -.404, .002], [z * .028, -.408, .002], .012, .012, [[TI + o, .7], [PI + o, .3]], undefined, { k: .012 });
      // scarpette: punta stretta e un po' rivolta in giù, tallone avvolto
      const Pi = [[PI + o, 1]], k = .016; cap(scar, PI + o, [0, -.030, .024], [0, -.056, .030], .036 * U, .036 * U, Pi, Pi, { k }); cap(scar, PI + o, [0, -.036, .010], [x(.004), -.052, -.050], .039 * U, .0385 * U, Pi, Pi, { k, pia: 1, f: .92 }); cap(scar, PI + o, [x(.004), -.056, -.040], [x(.001), -.066, -.095], .0400 * U, .0360 * U, Pi, Pi, { k, pia: 1, f: .74 }); cap(scar, PI + o, [x(.001), -.066, -.095], [-x(.006), -.072, -.132], .0340 * U, .0215 * U, Pi, Pi, { k, pia: 1, f: .70 }); }
    // ---- testa e collo
    const Te = [[TES, 1]], n = d ? .90 : 1; cap(tes, BAC, [0, .495, .016], [0, .640, .008], .0505 * n, .0480 * n, [[PET, .7], [COL, .3]], [[COL, .35], [TES, .65]], { k: .03 }); for (const s of [-1, 1]) { cap(tes, BAC, [s * .048, .645, .016], [s * .016 * n, .500, -.026], .0130 * n, .0105 * n, [[TES, .7], [COL, .3]], PET, { k: .022 }); cap(tes, BAC, [s * .024, .640, .030], [s * .060 * n, .490, .020], .019 * n, .020 * n, [[COL, .6], [TES, .4]], PET, { k: .03 }); }
    if (!d) cap(tes, BAC, [0, .566, -.034], [0, .578, -.037], .0115, .0110, [[COL, .8], [TES, .2]], undefined, { k: .014 });
    const tt = (a, b, r0, r1, e = {}) => cap(tes, BAC, [a[0], a[1] - .95, a[2]], [b[0], b[1] - .95, b[2]], r0, r1, Te, Te, { k: .016, ...e }); const j = d ? .90 : 1;
    tt([0, 1.706, .028], [0, 1.712, -.020], .0835, .0780); tt([-.026, 1.716, -.036], [.026, 1.716, -.036], .0565, .0565, { k: .03 }); tt([0, 1.655, -.022], [0, 1.614, -.032], .0540, .0405 * j, { k: .03 }); tt([0, 1.632, -.060], [0, 1.610, -.061], .0350, .0295, { k: .02 });
    for (const s of [-1, 1]) { tt([s * .0375, 1.6545, -.0555], [s * .0515, 1.662, -.014], .0255, .0240, { k: .024 }); tt([s * .0405 * j, 1.624, .002], [s * .0175 * j, 1.5905, -.0655], .0190 * j, .0160 * j, { k: .028 }); tt([s * .030, 1.6350, -.0640], [s * .024, 1.6180, -.0700], .0190, .0170, { k: .024 }); tt([s * .013, 1.6985, -.0885], [s * .043, 1.6965, -.0725], d ? .0070 : .0095, .0085, { k: .012 }); tt([s * .0315, 1.6803, -.1045], [s * .0335, 1.6803, -.1015], .0162, .0158, { op: -1, k: .010 }); tt([s * .0098, 1.6458, -.1015], [s * .0092, 1.6462, -.0960], .0064, .0072, { k: .007 });
      cap(tes, BAC, [s * .0785, .737, .0125], [s * .0790, .706, .0050], .0150, .0095, Te, Te, { k: .008 }); }
    tt([-.008 * j, 1.5880, -.0775], [.008 * j, 1.5880, -.0775], .0150 * j, .0150 * j, { k: .024 }); tt([0, 1.6860, -.0905], [0, 1.6530, -.1075], d ? .0068 : .0078, .0088, { k: .012 }); tt([0, 1.6495, -.1085], [0, 1.6480, -.1095], d ? .0094 : .0104, d ? .0094 : .0104, { k: .010 }); tt([-.0145, 1.6195, -.0900], [.0145, 1.6195, -.0900], .0068, .0068, { k: .009 }); tt([-.0115, 1.6112, -.0888], [.0115, 1.6112, -.0888], d ? .0080 : .0072, d ? .0080 : .0072, { k: .009 });
    if (st.barba) tt([-.030, 1.588, -.064], [.030, 1.588, -.064], .0260, .0260);
    // ---- capelli
    const ch = (a, b, r0, r1, wa, wb, e = {}) => cap(cape, BAC, [a[0], a[1] - .95, a[2]], [b[0], b[1] - .95, b[2]], r0, r1, wa || Te, wb || wa || Te, e); ch([0, 1.709, .030], [0, 1.716, -.022], .0915, .0855); ch([-.026, 1.724, -.034], [.026, 1.724, -.034], .0610, .0610, 0, 0, { k: .03 });
    if (st.lunghi) { ch([0, 1.690, .055], [0, 1.480, .092], .080, .070, Te, [[TES, .35], [COL, .4], [PET, .25]]); ch([0, 1.480, .092], [0, 1.215, .105], .070, .056, [[TES, .2], [COL, .4], [PET, .4]], PET); for (const s of [-1, 1]) { ch([s * .070, 1.690, .015], [s * .088, 1.500, .040], .034, .034, Te, [[TES, .3], [PET, .7]]); ch([s * .088, 1.500, .040], [s * .098, 1.235, -.020], .034, .022, [[TES, .2], [PET, .8]], PET); } ch([0, 1.692, -.118], [0, 1.560, -.100], .064, .070, 0, 0, { op: -1, k: .014 }); }
    else if (d) { ch([0, 1.735, .105], [0, 1.722, .142], .030, .034); ch([0, 1.722, .142], [0, 1.640, .178], .036, .034); ch([0, 1.640, .178], [0, 1.500, .160], .034, .014, Te, [[TES, .6], [PET, .4]]); }
    // ---- superfici
    const I4 = o => R[o].clone().invert(), I = o => I4(o).toArray(), Z = z => ({ zona: () => z }), taglioCapelli = [{ M: I(BAC), asse: 1, v: .7365, verso: -1, pend: st.lunghi || d ? .55 : .72 }];
    // vestiti: ogni combinazione si costruisce la prima volta che serve. can = canottiera, cor = pantaloncini
    const rid = (L, k, o = {}) => L.map(q => ({ ...q, r: q.r.map(r => r * k), ...o })), nuda = n => rid(magl, .93).filter(q => !(q.op === -1)), OO = [0, 1];
    const cosce = []; for (const s of [-1, 1]) { const o = s < 0 ? 0 : 1, U = d ? .93 : 1, x = v => s * v, Fe = [[FE + o, 1]], Gi = [[GIN + o, 1]], Ti = [[TI + o, 1]];
      cap(cosce, FE + o, [0, -.05, 0], [0, -.200, 0], .078 * U, .074 * U, Fe, Fe); cap(cosce, FE + o, [0, -.200, 0], [0, -.385, 0], .072 * U, .0525 * U, Fe, [[FE + o, .8], [GIN + o, .2]]); cap(cosce, FE + o, [x(.012), -.120, -.024], [x(.008), -.335, -.016], .056 * U, .040 * U, Fe, Fe, { k: .03 }); cap(cosce, FE + o, [x(-.018), -.260, -.012], [x(-.022), -.375, -.012], .036 * U, .032 * U, Fe, [[FE + o, .8], [GIN + o, .2]], { k: .025 }); cap(cosce, FE + o, [0, -.140, .024], [0, -.360, .014], .050 * U, .036 * U, Fe, Fe, { k: .03 });
      cap(cosce, FE + o, [0, -.385, 0], [0, -.450, 0], .0525 * U, .0480 * U, [[FE + o, .7], [GIN + o, .3]], Gi, { k: .025 }); cap(cosce, GIN + o, [0, .010, -.028], [0, -.016, -.029], .029 * U, .028 * U, Gi, Gi, { k: .02 }); cap(cosce, TI + o, [0, 0, 0], [0, -.070, .002], .0480 * U, .0470 * U, Gi, [[TI + o, .8], [GIN + o, .2]], { k: .025 }); cap(cosce, TI + o, [0, -.070, .004], [0, -.230, .004], .0470 * U, .0420 * U, Ti, Ti, { k: .025 });
      cap(cosce, TI + o, [x(-.014), -.075, .026], [x(-.010), -.185, .022], .036 * U, .030 * U, Ti, Ti, { k: .025 }); cap(cosce, TI + o, [x(.018), -.075, .024], [x(.014), -.165, .020], .033 * U, .027 * U, Ti, Ti, { k: .025 }); cap(cosce, TI + o, [0, -.230, .003], [0, -.290, 0], .0420 * U, .0390 * U, Ti, Ti, { k: .02 }); }
    const incl = (o, s, an) => POS(0, 0, 0).multiply(RZ(-s * an)).multiply(I4(o)).toArray(), orlo = d ? -.245 : -.330, giro = d ? .128 : .148;
    const maniche = [{ M: I(OM), asse: 0, v: -.158, verso: -1 }, { M: I(OM + 1), asse: 0, v: .158, verso: 1 }, { M: I(PET), asse: 1, v: .170, verso: 1, pend: -.30, r: .080 }], fondo = { M: I(BAC), asse: 1, v: -.016, verso: -1 };
    const spalline = [-1, 1].map(s => ({ M: incl(PET, s, d ? 15 : 17), asse: 0, v: s * giro, verso: s, curva: s * .5 })), scollo = { M: I(PET), asse: 1, v: d ? .098 : .106, verso: 1, pend: -.30, cx: d ? -16 : -13 };
    const P_ = {
      maglia: () => superficie(magl, det, .032, .035, { ...Z(1), tagli: [...maniche, fondo] }), canotta: () => superficie(magl, det, .032, .035, { ...Z(1), tagli: [fondo, ...spalline, scollo] }),
      braccia: () => superficie(pelle, det * .86, .02, .03, Z(0)), busto: () => superficie([...rid(magl.filter(q => q.M), .925), ...pelle.map(q => ({ ...q }))], det * .9, .026, .032, { ...Z(8), tagli: [{ M: I(PET), asse: 1, v: -.07, verso: -1, r: .19 }] }),
      lunghi: () => superficie(pant, det, .030, .035, { ...Z(2), tagli: [{ M: I(TI), asse: 1, v: -.330, verso: -1, r: .11 }, { M: I(TI + 1), asse: 1, v: -.330, verso: -1, r: .11 }, { M: I(BAC), asse: 1, v: .040, verso: 1 }] }),
      corti: () => superficie(pant.filter(q => q.os !== TI && q.os !== TI + 1 && q.os !== GIN && q.os !== GIN + 1), det, .030, .035, { ...Z(2), tagli: [...OO.map(o => ({ M: I(FE + o), asse: 1, v: orlo, verso: -1, r: .16 })), { M: I(BAC), asse: 1, v: .040, verso: 1 }] }),
      polpacci: () => superficie(cav, det * .72, .02, .03, Z(0)), gambe: () => superficie([...cosce, ...cav], det * .8, .02, .03, { ...Z(0), tagli: OO.map(o => ({ M: I(FE + o), asse: 1, v: orlo + (d ? .05 : .08), verso: 1, r: .16 })) }),
      scarpe: () => superficie(scar, det * .62, .016, .03, { ...Z(3), tagli: [0, 1].flatMap(o => [{ M: I(PI + o), asse: 1, v: -.0895, verso: -1, r: .16 }, { M: I(PI + o), asse: 1, v: -.012, verso: 1, r: .08, pend: -.18 }]) }) }, fatte = {}, geo = {}, pezzo = k => fatte[k] ||= P_[k]();
    this.abito = (can, cor) => { const k = `${can ? 1 : 0}${cor ? 1 : 0}`; if (geo[k]) return geo[k]; const g = unisciParti([can ? 'canotta' : 'maglia', can ? 'busto' : 'braccia', cor ? 'corti' : 'lunghi', cor ? 'gambe' : 'polpacci', 'scarpe'].map(pezzo)); return geo[k] = g; };
    this.can = !!st.canotta; this.cor = !!st.corti; const g = this.abito(this.can, this.cor); this.mat = stoffe(); this.mesh = new T.SkinnedMesh(g, this.mat); this.mesh.bind(this.sch, new T.Matrix4()); this.mesh.frustumCulled = false; this.mesh.visible = false; this.maglia = pezzo(this.can ? 'canotta' : 'maglia');
    const pt = [superficie(tes, st.volto || .0066, .02, .03, { ...Z(5), fine: true }), superficie(cape, .0100, .02, .03, { ...Z(4), tagli: st.lunghi ? [] : taglioCapelli }), ...this.occhiG()]; if (!d && !st.lunghi) pt.push(this.geoCiuffi()); pt.forEach(calo);
    this.testa = new T.SkinnedMesh(unisciParti(pt), this.mat); this.testa.bind(this.sch, new T.Matrix4()); this.testa.frustumCulled = false; this.testa.visible = false;
    // sacchetto della magnesite: oggetto rigido dietro la vita
    this.sacco = new T.Group(); const mS = new T.MeshPhongMaterial({ color: '#1b8f83', shininess: 4 }), mB = new T.MeshPhongMaterial({ color: '#f3f1ec', shininess: 2 }), mN = new T.MeshPhongMaterial({ color: '#23262a', shininess: 6 }), s1 = new T.Mesh(new T.CylinderGeometry(.056, .048, .125, 18), mS), s2 = new T.Mesh(new T.CylinderGeometry(.050, .050, .012, 18), mB), s3 = new T.Mesh(new T.TorusGeometry(.055, .006, 6, 20), mN); s2.position.y = .058; s3.rotation.x = Math.PI / 2; s3.position.y = .061; this.sacco.add(s1, s2, s3); this.sacco.matrixAutoUpdate = false; this.sacco.visible = false;
    this.stampa = this.toppa(stampaMaglia(), 1.318, d ? .225 : .26, d ? .154 : .178, .0035); this.pett = this.toppa(null, d ? 1.135 : 1.13, d ? .19 : .21, .15, .007);
    this.pr = Array.from({ length: NOSSA }, () => new T.Quaternion()); this.br = null; this.batte = 0; this.tb = 2; this.sca = Array.from({ length: NOSSA }, () => V(1, 1, 1)); this.statura(1.8); usa(mie);
  }
  // cambia maglietta/canottiera e pantaloni lunghi/corti
  vesti(can, cor) { can = !!can; cor = !!cor; if (can === this.can && cor === this.cor) return false; this.can = can; this.cor = cor; this.mesh.geometry = this.abito(can, cor); return true; }
  // rimodella il corpo secondo l'altezza: ogni osso si allunga e si allarga con le sue proporzioni (nessuna geometria da rifare)
  statura(H) {
    const d = this.D = proporzioni(H), S = this.sca, g = d.s, n = d.s ** .75, m = (a, b) => (a + b) / 2; for (const o of [PET, VIT, BAC]) S[o].set(g, d.kt, g); S[COL].set(n, d.kt, n); S[TES].setScalar(d.kh);
    for (let i = 0; i < 2; i++) { for (const o of [OM, AV, AVM, AVD, GOM]) S[o + i].set(d.kb, g, g); S[SPA + i].set(m(d.kb, g), m(d.kt, g), g); for (const o of [FE, TI, GIN]) S[o + i].set(g, d.kl, g); S[ANC + i].set(g, m(d.kl, d.kt), g); S[PI + i].setScalar(d.kl); } return this;
  }
  occhiG() { // bulbi oculari: iride, palpebre e ciglia sono disegnate nello shader
    return [-1, 1].map(s => { const r = .0150, c = V(s * .0318, 1.6785, -.0785), g = new T.SphereGeometry(r, 20, 14), n = g.attributes.position.count, f = k => new Float32Array(n * k), o = { pos: f(3), nor: g.attributes.normal.array.slice(), si: new Uint8Array(n * 4), sw: f(4), idx: Array.from(g.index.array), zona: f(1).fill(6), omb: f(1).fill(.92), bor: f(1).fill(1), loc: f(3) }; for (let i = 0; i < n; i++) { const P = g.attributes.position; o.pos[i * 3] = P.getX(i) + c.x; o.pos[i * 3 + 1] = P.getY(i) + c.y; o.pos[i * 3 + 2] = P.getZ(i) + c.z; o.loc[i * 3] = P.getX(i) / r * s; o.loc[i * 3 + 1] = P.getY(i) / r; o.loc[i * 3 + 2] = P.getZ(i) / r; o.si[i * 4] = TES; o.sw[i * 4] = 1; } return o; });
  }
  // ciuffi corti: nastri sottili che partono dalla rosa sulla nuca e seguono la testa
  geoCiuffi() {
    const P = [], N = [], L = [], I = [], O = []; let s = 77; const r = () => (s = s * 16807 % 2147483647) / 2147483647, cx = V(0, 1.722, .004), rosa = V(.012, .80, .60).normalize();
    for (let i = 0; i < 620; i++) {
      const an = r() * Math.PI * 2, el = Math.acos(1 - r() * .92), d = V(Math.sin(el) * Math.cos(an), Math.cos(el), Math.sin(el) * Math.sin(an)), o = V(d.x * .084, d.y * .087, d.z * .106).add(cx); if (o.y < 1.6865 - .72 * o.z + .013) continue; const av = Math.max(0, Math.min(1, (-.035 - o.z) / .045));
      const giu = Math.max(0, Math.min(1, (1.790 - o.y) / .09)), dir = d.clone().sub(rosa); dir.addScaledVector(d, -dir.dot(d)); if (dir.lengthSq() < .01) dir.set(1, 0, 0); dir.normalize(); dir.addScaledVector(V((r() - .5) * .7, 1.5, .25), av); dir.normalize(); dir.x += (r() - .5) * .8; dir.z += (r() - .5) * .8; dir.addScaledVector(d, -dir.dot(d)).normalize(); const alza = (.62 - .42 * giu + .35 * av) * (.7 + r() * .6), l = (.034 - .016 * giu) * (.8 + r() * .5), w = .0040 + r() * .0026, la = d.clone().cross(dir).normalize(), to = .78 + r() * .44;
      const p0 = o.clone().addScaledVector(d, -.004), p1 = o.clone().addScaledVector(dir, l * .55).addScaledVector(d, l * .55 * alza), p2 = o.clone().addScaledVector(dir, l).addScaledVector(d, l * alza * .55), b = P.length / 3; for (const [q, k] of [[p0, 1], [p1, .8]]) for (const e of [-1, 1]) { const v = q.clone().addScaledVector(la, e * w * k); P.push(v.x, v.y, v.z); } P.push(p2.x, p2.y, p2.z); for (let z = 0; z < 5; z++) { const nn = d.clone().addScaledVector(dir, z < 2 ? .1 : .45).addScaledVector(la, z === 4 ? 0 : z % 2 ? .45 : -.45).normalize(); N.push(nn.x, nn.y, nn.z); L.push(to, 0, 0); O.push(z < 2 ? .35 : z < 4 ? .8 : 1); } I.push(b, b + 1, b + 3, b, b + 3, b + 2, b + 2, b + 3, b + 4, b, b + 3, b + 1, b, b + 2, b + 3, b + 2, b + 4, b + 3);
    }
    const n = P.length / 3, si = new Uint8Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { si[i * 4] = TES; sw[i * 4] = 1; } return { pos: new Float32Array(P), nor: new Float32Array(N), si, sw, idx: I, zona: new Float32Array(n).fill(7), omb: new Float32Array(O), bor: new Float32Array(n).fill(1), loc: new Float32Array(L) };
  }
  // Toppa che aderisce alla schiena e si piega con il corpo (stampa della maglia, pettorale)
  toppa(tex, y, w, h, fuori) {
    const M = this.maglia, g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(M.pos, 3)); g.setIndex(M.idx); const st = new T.Mesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide })), rc = new T.Raycaster(), nx = 16, ny = 10, P = [], N = [], U = [], SI = [], SW = [], I = [], dir = V(0, 0, -1);
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = (i / nx - .5) * w, yy = y + (j / ny - .5) * h; rc.set(V(x, yy, .5), dir); const c = rc.intersectObject(st)[0], k = c ? c.face.a : 0; P.push(x, yy, (c ? c.point.z : .08) + fuori); N.push(M.nor[k * 3], M.nor[k * 3 + 1], M.nor[k * 3 + 2]); U.push(i / nx, j / ny); for (let q = 0; q < 4; q++) { SI.push(M.si[k * 4 + q]); SW.push(M.sw[k * 4 + q]); } }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = j * (nx + 1) + i; I.push(q, q + 1, q + nx + 2, q, q + nx + 2, q + nx + 1); }
    const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); o.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); o.setAttribute('skinIndex', new T.Uint8BufferAttribute(SI, 4)); o.setAttribute('skinWeight', new T.Float32BufferAttribute(SW, 4)); o.setIndex(I);
    const m = new T.SkinnedMesh(o, new T.MeshPhongMaterial({ map: tex, transparent: true, shininess: 4, specular: 0x080808, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.bind(this.sch, new T.Matrix4()); m.frustumCulled = false; m.visible = false; return m;
  }
  // Numero di gara: si accende solo in modalità gara
  gara(attiva, numero = this.numero || 27) {
    if (attiva && numero !== this.numero) { this.numero = numero; this.pett.material.map?.dispose(); this.pett.material.map = tela(512, 400, (x, W, H) => { x.fillStyle = '#f7f5f0'; x.beginPath(); x.roundRect(4, 4, W - 8, H - 8, 26); x.fill(); x.fillStyle = '#16181a'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 230px Arial,sans-serif'; x.fillText(numero, W / 2, H / 2 + 34); x.font = '600 40px Arial,sans-serif'; x.fillText('BOULDER', W / 2, 52); }); this.pett.material.needsUpdate = true; }
    this.inGara = attiva; this.pett.visible = attiva && this.mesh.visible && !this.occhi;
  }
  colora(pelle, maglia) {
    const c = [pelle, maglia, this.pantaloni || '#2b3038', '#c8281f', this.capelli, pelle, '#ffffff', this.capelli, pelle].map(q => new T.Color(q)); this.squadra = maglia === MAGLIE[0]; this.stampa.visible = this.squadra && this.mesh.visible && !this.occhi; const w = this.mat.userData.u; w.pel.value.set(pelle); w.cap.value.set(this.capelli);
    for (const me of [this.mesh, this.testa]) { const a = me.geometry.attributes.color, z = me.geometry.userData.zone, o = me.geometry.userData.omb, l = me.geometry.attributes.luogo; for (let i = 0; i < a.count; i++) { const q = c[z[i]], k = OMBRA(o[i]) * (z[i] === 7 ? l.getX(i) : 1); a.setXYZ(i, q.r * k, q.g * k, q.b * k); } a.needsUpdate = true; }
  }
  mostra(v, occhi) { this.occhi = !!occhi; this.mat.userData.u.occhi.value = occhi ? 1 : 0; this.mesh.visible = v; this.sacco.visible = this.testa.visible = v && !occhi; this.stampa.visible = v && !occhi && !!this.squadra; this.pett.visible = v && !occhi && !!this.inGara; }   // occhi: in prima persona si vedono solo braccia e gambe
  get parti() { return [this.mesh, this.testa, this.sacco, this.stampa, this.pett]; }

  // Posa. p = { bacino, petto, dx, su, dxB, suB, sguardo, spalle[2], polsi[2], qmani[2], gomiti[2], cer[2], ginocchia[2], gin[2], caviglie[2], punte[2], terra }
  // Se gomiti e ginocchia mancano (personaggi di contorno) li trova il solutore anatomico.
  posa(p) {
    const O = this.ossa, Q = this.pr, S_ = this.sca, m = tmp.m, met = (o, q, pos) => O[o].matrixWorld.compose(pos, q, S_[o]), assi = (o, X, Y, Z) => Q[o].setFromRotationMatrix(m.makeBasis(X, Y, Z));
    const Zp = tmp.a.crossVectors(p.dx, p.su).normalize(), Zb = tmp.b.crossVectors(p.dxB, p.suB).normalize(); assi(PET, p.dx, p.su, Zp); assi(BAC, p.dxB, p.suB, Zb); met(PET, Q[PET], p.petto); met(BAC, Q[BAC], p.bacino); Q[VIT].slerpQuaternions(Q[BAC], Q[PET], .5); met(VIT, Q[VIT], tmp.c.addVectors(p.petto, p.bacino).multiplyScalar(.5));
    // testa: guarda verso p.sguardo, dentro i limiti del collo
    const te = tmp.te.set(0, .30, 0).applyMatrix4(O[PET].matrixWorld), av = tmp.av.subVectors(p.sguardo, te).normalize(); let y = Math.atan2(av.dot(p.dx), -av.dot(Zp)), x = Math.asin(Math.max(-1, Math.min(1, av.dot(p.su)))); y = Math.max(-1.18, Math.min(1.18, y)); x = Math.max(-.78, Math.min(1.02, x)) * (1 - .22 * Math.abs(y)); Q[TES].setFromEuler(_eu.set(x, -y, 0, 'YXZ')).premultiply(Q[PET]); Q[COL].slerpQuaternions(Q[PET], Q[TES], .5);
    met(COL, Q[COL], tmp.c.set(0, .155, .012).applyMatrix4(O[PET].matrixWorld)); tmp.c.set(0, .120 - GIU, -.006).applyMatrix4(O[COL].matrixWorld); if (p.scosta) { _tC.set(0, .15 * S_[TES].y, 0).applyQuaternion(Q[TES]).add(tmp.c); tmp.c.add(p.scosta(_tC)); } met(TES, Q[TES], tmp.c);
    if (!p.gomiti || p.auto) this.risolvi(p, Zp, Zb);
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1, S = p.spalle[i], E = p.gomiti[i], W = p.polsi[i], u = tmp.v1.subVectors(E, S).normalize(), f = tmp.v2.subVectors(W, E).normalize(), h = p.cer[i];
      // braccio: X lungo l'osso, Y = asse del gomito
      const X = tmp.d.copy(u).multiplyScalar(s), Y = tmp.e.copy(h).addScaledVector(X, -h.dot(X)).normalize(); assi(OM + i, X, Y, tmp.f.crossVectors(X, Y)); met(OM + i, Q[OM + i], S); Q[SPA + i].slerpQuaternions(Q[PET], Q[OM + i], .5); met(SPA + i, Q[SPA + i], S);
      const X2 = tmp.d.copy(f).multiplyScalar(s); Y.copy(h).addScaledVector(X2, -h.dot(X2)).normalize(); assi(AV + i, X2, Y, tmp.f.crossVectors(X2, Y)); met(AV + i, Q[AV + i], E); Q[GOM + i].slerpQuaternions(Q[OM + i], Q[AV + i], .5); met(GOM + i, Q[GOM + i], E);
      // avambraccio: la rotazione della mano si distribuisce lungo l'osso
      _y.set(0, 1, 0).applyQuaternion(p.qmani[i]); _z.set(0, 0, 1).applyQuaternion(p.qmani[i]).applyQuaternion(_q1.setFromUnitVectors(_y, f)); Y.copy(_z).negate().addScaledVector(X2, _z.dot(X2)).normalize(); assi(AVD + i, X2, Y, tmp.f.crossVectors(X2, Y)); met(AVD + i, Q[AVD + i], W); Q[AVM + i].slerpQuaternions(Q[AV + i], Q[AVD + i], .5); met(AVM + i, Q[AVM + i], E);
      // gamba: Y verso l'alto dell'osso, Z dietro
      const A = tmp.sp.set(s * this.an, 0, 0).applyMatrix4(O[BAC].matrixWorld), K = p.ginocchia[i], C = p.caviglie[i], t = tmp.v1.subVectors(K, A).normalize(), c = tmp.v2.subVectors(C, K).normalize(), g = p.gin[i];
      _z.copy(c).addScaledVector(t, -c.dot(t)); if (_z.lengthSq() < .012) _z.copy(g).negate().addScaledVector(t, g.dot(t)); _z.normalize(); _y.copy(t).negate(); assi(FE + i, _x.crossVectors(_y, _z), _y, _z); met(FE + i, Q[FE + i], A); Q[ANC + i].slerpQuaternions(Q[BAC], Q[FE + i], .5); met(ANC + i, Q[ANC + i], A);
      _y.copy(c).negate(); _z.crossVectors(tmp.f.copy(_x), _y).normalize(); _x.crossVectors(_y, _z); assi(TI + i, _x, _y, _z); met(TI + i, Q[TI + i], K); Q[GIN + i].slerpQuaternions(Q[FE + i], Q[TI + i], .5); met(GIN + i, Q[GIN + i], K);
      // piede: la linea caviglia-punta scende di 25.8 gradi quando la pianta è in piano
      const d = tmp.v1.subVectors(p.punte[i], C).normalize(), e = tmp.v3.copy(UP); if (!p.terra) e.lerp(tmp.d.copy(c).negate(), .5); e.addScaledVector(d, -e.dot(d)); if (e.lengthSq() < 1e-4) e.copy(c).negate().addScaledVector(d, c.dot(d)); e.normalize(); _z.copy(d).multiplyScalar(-.9003).addScaledVector(e, -.4352); _y.copy(e).multiplyScalar(.9003).addScaledVector(d, -.4352); assi(PI + i, _x.crossVectors(_y, _z), _y, _z); met(PI + i, Q[PI + i], C);
    }
    this.sacco.matrix.copy(O[BAC].matrixWorld).multiply(tmp.m2.makeRotationX(.12).setPosition(0, .012, .168)); this.sacco.matrixWorldNeedsUpdate = true;
    // battito delle palpebre
    this.tb -= 1 / 72; if (this.tb < 0) this.tb = 2 + Math.random() * 4; this.mat.userData.u.chiudi.value = Math.max(0, 1 - Math.abs(this.tb - .08) / .08);
  }
  risolvi(p, Zp, Zb) {
    if (!this.br) { this.br = [new Braccio(0), new Braccio(1)]; this.ga = [new Gamba(0), new Gamba(1)]; this.Tp = { X: p.dx, Y: p.su, Z: V() }; this.Tb = { X: p.dxB, Y: p.suB, Z: V() }; p.auto = true; p.qmani = p.qmani || [new T.Quaternion(), new T.Quaternion()]; this._an = V(); }
    const mie = usa(this.D), am = [amb.dist, amb.prese, amb.u]; amb.dist = amb.prese = amb.u = null; this.Tp.Z.copy(Zp); this.Tb.Z.copy(Zb); const dt = p.dt || 1 / 72; p.cer = this.br.map(b => b.cer); p.gin = this.ga.map(b => b.g); p.ginocchia = this.ga.map(b => b.K); const G = this.br.map(b => b.E);
    for (let i = 0; i < 2; i++) { this.br[i].libero(this.Tp, p.spalle[i], p.polsi[i], p.palmi[i], dt, this.br[i].nuovo, null, null, 0, p.fless ? p.fless[i] : -6); p.polsi[i].copy(this.br[i].W); p.qmani[i].copy(this.br[i].Q); this._an.copy(p.bacino).addScaledVector(p.dxB, (i ? 1 : -1) * this.an * this.D.s); this.ga[i].ginocchio(this.Tb, this._an, p.caviglie[i], p.punte[i], dt, this.ga[i].nuovo); }
    p.gomiti = G; [amb.dist, amb.prese, amb.u] = am; usa(mie);
  }
}
const UP = V(0, 1, 0), tmp = { m: new T.Matrix4(), m2: new T.Matrix4() }, _x = V(), _z = V(), _eu = new T.Euler(); for (const k of ['a', 'b', 'c', 'te', 'av', 'v1', 'v2', 'v3', 'sp', 'd', 'e', 'f']) tmp[k] = V();

// ---------------------------------------------------------------- MATERIALE: pelle, maglia, tela, gomma, capelli e volto, tutto calcolato nello shader
function stoffe() {
  const m = new T.MeshPhongMaterial({ vertexColors: true, shininess: 14, specular: 0x1c1613 }), u = m.userData.u = { occhi: { value: 0 }, chiudi: { value: 0 }, pel: { value: new T.Color() }, cap: { value: new T.Color() } };
  m.onBeforeCompile = h => {
    Object.assign(h.uniforms, u);
    h.vertexShader = 'attribute float zona,bordo;attribute vec3 luogo;varying vec3 vR,vL;varying float vZ,vB;\n' + h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=position;vL=luogo;vZ=zona;vB=bordo;');
    h.fragmentShader = `uniform float chiudi,occhi;uniform vec3 pel,cap;varying vec3 vR,vL;varying float vZ,vB;float gSpec,gAp;
      float hh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float gr(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
      float cresta(float n){n=2.*n-1.;n=1.-sqrt(n*n+.014);return n*n;}
      vec3 piega(vec3 P,vec3 N,float al){vec3 sx=dFdx(P),sy=dFdy(P),r1=cross(sy,N),r2=cross(N,sx);float d=dot(sx,r1);vec3 g=sign(d)*(dFdx(al)*r1+dFdy(al)*r2);return normalize(abs(d)*N-g);}
      ` + h.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      gSpec=1.;gAp=1.;float z=floor(vZ+.5);
      if(occhi>.5&&(z<2.5||z>7.5)){float f=z>7.5?smoothstep(.205,.262,abs(vR.x)):z<1.5?(z<.5?1.:smoothstep(.205,.262,abs(vR.x))):smoothstep(.930,.800,vR.y);if(f<.999){float d=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));if(d>f)discard;}}
      if(z<.5||z>7.5){diffuseColor.rgb*=.955+.09*gr(vR*620.);}
      else if(z<1.5){float c=smoothstep(.0,.0032,vB);diffuseColor.rgb*=(.40+.60*c)*(.95+.10*gr(vR*vec3(520.,900.,520.)));float l=abs(vB-.0135);diffuseColor.rgb*=1.-.20*smoothstep(.0011,.0,l);gSpec=.25;}
      else if(z<2.5){float c=smoothstep(.0,.0032,vB);diffuseColor.rgb*=(.45+.55*c)*(.88+.24*gr(vR*vec3(700.,420.,700.)));diffuseColor.rgb*=1.-.22*smoothstep(.0012,.0,abs(vB-.017));gSpec=.35;}
      else if(z<3.5){vec3 q=vec3(vL.x,vL.y,vL.z);bool g=q.y<-.0685-.05*(q.z+.05)||q.z<-.103||(q.z>.034&&q.y<-.022);float b=smoothstep(.004,.0,vB);
        vec3 k=g?vec3(.028,.028,.030)*(.8+.4*gr(vR*500.)):diffuseColor.rgb*(.90+.18*gr(vR*600.));if(!g){float s1=abs(q.z+.030)-.0085,s2=abs(q.z-.002)-.0080;float s=min(s1,s2);if(s<0.)k*=.45;else k*=1.-.35*smoothstep(.0022,.0,s);}diffuseColor.rgb=mix(k,vec3(.05),b*.6);gSpec=g?.5:.9;}
      else if(z<4.5){float f=gr(vec3(vR.x*760.,vR.y*90.,vR.z*760.)),f2=gr(vec3(vR.x*260.,vR.y*40.,vR.z*260.));diffuseColor.rgb*=.58+.55*f+.28*f2;gSpec=.9;}
      else if(z<5.5){ // volto
        vec3 p=vL;float ax=abs(p.x),fr=smoothstep(-.045,-.07,p.z);diffuseColor.rgb*=.965+.07*gr(p*680.);
        float gu=length(vec2(ax-.043,p.y-1.648))/.022;diffuseColor.rgb*=mix(vec3(1.),vec3(1.05,.90,.88),fr*.75*exp(-gu*gu));float na=length(vec2(p.x,(p.y-1.648)*.8))/.014;diffuseColor.rgb*=mix(vec3(1.),vec3(1.04,.91,.89),step(p.z,-.098)*.7*exp(-na*na));
        float ys=1.6962+.16*(min(ax,.036)-.012)-max(0.,ax-.038)*.30,so=smoothstep(.0050,.0012,abs(p.y-ys)*(1.+max(0.,ax-.030)*48.))*smoothstep(.0095,.0165,ax)*smoothstep(.0600,.0500,ax)*fr;so*=.62+.5*gr(vec3(p.x*700.+p.y*900.,p.y*260.,1.));diffuseColor.rgb=mix(diffuseColor.rgb,cap*.72,clamp(so,0.,.9));
        float lx=p.x/.0235,ar=1.-lx*lx;if(ar>0.&&p.z<-.075){float me=1.6154+.0016*(1.-ar)*(1.-ar)+.0005*cos(lx*9.)*ar,su=me+.0056*sqrt(ar)-.0012*exp(-lx*lx*60.),gi=me-.0070*sqrt(ar);float la=smoothstep(gi-.0012,gi+.0012,p.y)*smoothstep(su+.0010,su-.0010,p.y);vec3 lc=pel*vec3(.95,.66,.62);diffuseColor.rgb=mix(diffuseColor.rgb,lc*(p.y>me?.88:1.02),la*.72);diffuseColor.rgb*=1.-.55*smoothstep(.0011,.0002,abs(p.y-me));}
        float nr=length(vec2((ax-.0062)/.0036,(p.z+.1035)/.0052));if(p.y<1.6442&&p.z<-.09)diffuseColor.rgb*=1.-.62*smoothstep(1.15,.55,nr);
        float oc=length(vec2((ax-.0318)/.0190,(p.y-1.6800)/.0115));diffuseColor.rgb*=1.-.07*exp(-pow(max(0.,oc-.60),2.)*6.)*fr;gSpec=.8;}
      else if(z<6.5){ // occhio: palpebre, ciglia, iride
        vec3 q=normalize(vL);float a=atan(q.x,-q.z),b=asin(clamp(q.y,-1.,1.)),w=1.-(a*a)/(1.06*1.06);float su=(.365*sqrt(max(0.,w))+.02+.030*a)*(1.-chiudi)-.20*chiudi,gi=-.255*pow(max(0.,w),.7)+.030*a;float ap=(w>0.&&q.z<0.)?smoothstep(.0,.05,su-b)*smoothstep(.0,.05,b-gi):0.;
        gAp=ap;vec3 pa=pel*(b>su?.95-.13*smoothstep(.09,.0,abs(b-su-.20)):.97-.10*smoothstep(.07,.0,abs(b-gi+.05)));float r=length(vec2(a,b-.035));vec3 bi=vec3(.86,.85,.83)*(1.-.30*smoothstep(.25,.02,su-b));vec3 ir=mix(vec3(.235,.135,.070),vec3(.105,.060,.035),smoothstep(.18,.38,r)+.35*gr(vec3(atan(b-.035,a)*9.,r*6.,2.)));vec3 c=r<.40?mix(ir,vec3(.045),smoothstep(.33,.40,r)):bi;if(r<.165)c=vec3(.012);c*=1.-.35*smoothstep(.22,.0,su-b);if(length(vec2(a+.12,b-.15))<.050)c=vec3(1.1);
        diffuseColor.rgb=mix(pa,c,ap);float ci=smoothstep(.075,.0,abs(b-su))*step(0.,w)*step(q.z,0.);diffuseColor.rgb*=1.-.80*ci;gSpec=ap>.5?2.2:.6;}
      else{diffuseColor.rgb*=.72+.5*gr(vR*420.);gSpec=1.1;}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      float lont=1.-smoothstep(.0014,.0046,length(fwidth(vR)));if(vZ>.5&&vZ<1.5){vec3 p=vR;float ax=sqrt((p.x+.035)*(p.x+.035)+.0042),n=gr(vec3(p.x*8.,(p.y+.38*ax+.10*p.x)*24.,p.z*8.)+2.3*gr(p*6.)),n2=gr(vec3(p.x*17.+2.*gr(p*9.),(p.y-.5*ax)*15.,p.z*15.));float v=smoothstep(1.34,1.10,p.y);normal=piega(-vViewPosition,normal,lont*((.0032+.0036*v)*cresta(n)+.0022*cresta(n2)));}
      else if(vZ>1.5&&vZ<2.5){vec3 p=vR;float n=gr(vec3(p.x*9.,p.y*17.,p.z*9.)+2.4*gr(p*6.)),n2=gr(p*vec3(16.,11.,16.));normal=piega(-vViewPosition,normal,lont*(.0042*cresta(n)+.0026*n2));}
      else if(vZ>5.5&&vZ<6.5&&gAp<.5){vec3 q=normalize(vL);normal=piega(-vViewPosition,normal,.0150*.80*(1./max(.45,-q.z)-1.));}`)
      .replace('#include <specularmap_fragment>', '#include <specularmap_fragment>\nspecularStrength*=gSpec;');
  };
  m.customProgramCacheKey = () => 'corpo17'; return m;
}
