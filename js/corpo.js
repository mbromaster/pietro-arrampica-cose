// MANI E ATLETA: forme generate da formule (nessun modello esterno), con scheletro per l'animazione.
import * as T from '../lib/three.module.min.js?v=7';
import { tela, distParete } from './mondo.js?v=7';
// Grafica originale della squadra: profilo di cime con tre prese, e il nome del gioco
const stampaMaglia = () => tela(1024, 700, (x, W, H) => {
  const o = '#f5a524'; x.strokeStyle = o; x.fillStyle = o; x.lineWidth = 40; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(270, 270); x.lineTo(430, 70); x.lineTo(530, 190); x.lineTo(620, 100); x.lineTo(760, 270); x.stroke();
  for (const [a, b, r] of [[430, 250, 24], [530, 282, 17], [625, 232, 21]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.font = '800 176px Arial,sans-serif'; x.fillText('PIETRO', W / 2, 408); x.font = '700 104px Arial,sans-serif'; x.fillText('arrampica cose', W / 2, 540); x.fillStyle = o; x.font = '800 74px Arial,sans-serif'; x.fillText('T E A M', W / 2, 648);
});
const V = (x, y, z) => new T.Vector3(x, y, z);

const segDist = (px, py, pz, q) => {                      // capsula con raggio variabile, schiacciabile in z (q.f)
  const f = q.f || 1, ax = q.a[0], ay = q.a[1], az = q.a[2], bx = q.b[0] - ax, by = q.b[1] - ay, bz = (q.b[2] - az) / f;
  const dx = px - ax, dy = py - ay, dz = (pz - az) / f, L = bx * bx + by * by + bz * bz;
  const t = L ? Math.min(1, Math.max(0, (dx * bx + dy * by + dz * bz) / L)) : 0;
  return (Math.hypot(dx - bx * t, dy - by * t, dz - bz * t) - (q.r[0] + (q.r[1] - q.r[0]) * t)) * Math.min(1, f);
};
// superficie morbida attorno alle capsule (metodo "surface nets") + pesi per lo scheletro
function superficie(prim, passo, k, sfuma, zona) {
  const lo = [9, 9, 9], hi = [-9, -9, -9];
  for (const q of prim) for (const e of ['a', 'b']) for (let i = 0; i < 3; i++) { const r = Math.max(...q.r); lo[i] = Math.min(lo[i], q[e][i] - r - 2 * passo); hi[i] = Math.max(hi[i], q[e][i] + r + 2 * passo); }
  const n = lo.map((l, i) => Math.ceil((hi[i] - l) / passo) + 1), [nx, ny, nz] = n, val = new Float32Array(nx * ny * nz).fill(1);
  const campo = (x, y, z) => { let d = 1; for (const q of prim) { const e = segDist(x, y, z, q); const kk = q.k ?? k; if (e > d + kk) continue; const h = Math.max(kk - Math.abs(d - e), 0) / kk; d = Math.min(d, e) - h * h * kk * .25; } return d; };
  // riempie solo vicino alle capsule
  const tocca = new Uint8Array(val.length), m = 2.5 * passo + k;
  for (const q of prim) {
    const r = Math.max(...q.r) + m, c0 = [], c1 = [];
    for (let i = 0; i < 3; i++) { c0[i] = Math.max(0, Math.floor((Math.min(q.a[i], q.b[i]) - r - lo[i]) / passo)); c1[i] = Math.min(n[i] - 1, Math.ceil((Math.max(q.a[i], q.b[i]) + r - lo[i]) / passo)); }
    for (let z = c0[2]; z <= c1[2]; z++) for (let y = c0[1]; y <= c1[1]; y++) for (let x = c0[0]; x <= c1[0]; x++) {
      const i = x + nx * (y + ny * z); if (tocca[i]) continue; tocca[i] = 1; val[i] = campo(lo[0] + x * passo, lo[1] + y * passo, lo[2] + z * passo);
    }
  }
  const id = new Int32Array(val.length).fill(-1), pos = [], idx = [], C = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const i = x + nx * (y + ny * z); let s = 0; for (let c = 0; c < 8; c++) if (val[i + C[c]] < 0) s |= 1 << c; if (s === 0 || s === 255) continue;
    let a = 0, b = 0, c = 0, m2 = 0;
    for (const [p, q] of E) { if (((s >> p) & 1) === ((s >> q) & 1)) continue; const va = val[i + C[p]], t = va / (va - val[i + C[q]]); a += (p & 1) + ((q & 1) - (p & 1)) * t; b += (p >> 1 & 1) + ((q >> 1 & 1) - (p >> 1 & 1)) * t; c += (p >> 2) + ((q >> 2) - (p >> 2)) * t; m2++; }
    id[i] = pos.length / 3; pos.push(lo[0] + (x + a / m2) * passo, lo[1] + (y + b / m2) * passo, lo[2] + (z + c / m2) * passo);
  }
  const quad = (a, b, c, d, inv) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; inv ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  const sy = nx, sz = nx * ny;
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const i = x + nx * (y + ny * z), v = val[i] < 0;
    if (v !== val[i + 1] < 0) quad(id[i - sy - sz], id[i - sz], id[i], id[i - sy], !v);
    if (v !== val[i + sy] < 0) quad(id[i - 1 - sz], id[i - 1], id[i], id[i - sz], !v);
    if (v !== val[i + sz] < 0) quad(id[i - 1 - sy], id[i - sy], id[i], id[i - 1], !v);
  }
  const N = pos.length / 3, nor = [], si = [], sw = [], reg = [], e = passo * .5;
  for (let i = 0; i < N; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    let gx = campo(x + e, y, z) - campo(x - e, y, z), gy = campo(x, y + e, z) - campo(x, y - e, z), gz = campo(x, y, z + e) - campo(x, y, z - e); const L = Math.hypot(gx, gy, gz) || 1; nor.push(gx / L, gy / L, gz / L);
    const D = new Map(); let mn = 9, best = null; for (const q of prim) { const d = segDist(x, y, z, q); if (d < mn) { mn = d; best = q; } if (!D.has(q.o) || D.get(q.o) > d) D.set(q.o, d); }
    let w = [...D].map(([o, d]) => [o, Math.max(0, 1 - (d - mn) / sfuma) ** 2]).filter(a => a[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 4); const S = w.reduce((a, b) => a + b[1], 0);
    while (w.length < 4) w.push([0, 0]); si.push(...w.map(a => a[0])); sw.push(...w.map(a => a[1] / S)); reg.push(zona ? zona(best, x, y, z) : 0);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setAttribute('skinIndex', new T.Uint8BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4)); g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(N * 3).fill(1), 3)); g.setIndex(idx); g.userData.zone = reg; return g;
}

export const PELLI = ['#f0c8a8', '#d9a07a', '#a96f4a', '#6b4430'];
export const MAGLIE = ['#1d4fc4', '#e2542c', '#1b8f83', '#e6b422', '#e9e6df']; // la prima è la maglia della squadra, con stampa
const CAPELLI = ['#5b3f2b', '#2a1b13'];

// Pelle della mano: pieghe delle dita, linee del palmo e grana calcolate nello shader (nessuna texture)
function pelleMano() {
  const m = new T.MeshPhongMaterial({ vertexColors: true, shininess: 16, specular: 0x1e1613 });
  m.onBeforeCompile = h => {
    h.vertexShader = 'attribute float piega,zona,lato;varying vec3 vR;varying float vJ,vZ,vP;\n' + h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=vec3(position.x*lato,position.yz);vJ=piega;vZ=zona;vP=normal.z;');
    h.fragmentShader = `varying vec3 vR;varying float vJ,vZ,vP;
      float hh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float gr(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
      float ln(float d,float w){d/=w;return exp(-d*d);}
      ` + h.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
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
  constructor(lato, passo = .0034, nuda = false) { // nuda: senza polsino, per i personaggi in maniche corte
    const s = lato ? 1 : -1, P = [], dita = [[.0300, .090, .085, [.041, .025, .0195], .0092], [.0100, .0945, .02, [.045, .029, .0205], .0094], [-.0098, .0905, -.045, [.042, .027, .0200], .0089], [-.0280, .081, -.13, [.033, .020, .0180], .0079]];
    const gi = [[0, 0, 0]], pad = [-1];
    // palmo pieno: quattro metacarpi, eminenze di pollice e mignolo, nocche, polso
    [[.0150, .0300], [.0055, .0100], [-.0050, -.0098], [-.0125, -.0275]].forEach(([x0, x1], i) => { const y = dita[i][1]; P.push({ a: [s * x0, .010, 0], b: [s * x1, y - .005, 0], r: [.0165, i === 3 ? .0112 : .0126], o: 0, k: .012 }); P.push({ a: [s * x1, y - .003, -.0062], b: [s * x1, y + .001, -.0050], r: [.0078, .0076], o: 0, k: .006 }); });
    P.push({ a: [s * .001, .028, .002], b: [s * .001, .074, .001], r: [.0155, .0135], o: 0, k: .012 }, { a: [s * (nuda ? .0145 : .017), nuda ? .022 : .016, nuda ? .0075 : .0095], b: [s * .034, .046, .0105], r: [.0165, .0125], o: 0, k: .012 }, { a: [-s * (nuda ? .0140 : .0165), nuda ? .024 : .019, nuda ? .0050 : .0070], b: [-s * .0265, .058, .0055], r: [.0140, .0110], o: 0, k: .012 }, { a: [s * .036, .050, .006], b: [s * .031, .074, .002], r: [.0095, .0085], o: 0, k: .010 }, nuda ? { a: [0, -.022, 0], b: [0, .012, 0], r: [.0200, .0226], f: .86, o: 0, k: .016 } : { a: [0, -.075, 0], b: [0, .008, 0], r: [.0275, .0235], f: .80, o: 0, k: .012 });
    for (const [x, y, an, l, r] of dita) { let p = [s * x, y, 0]; l.forEach((q, j) => { const b = [p[0] + s * Math.sin(an) * q, p[1] + Math.cos(an) * q, p[2] + .001 * j]; const o = gi.length; gi.push(p); pad.push(j ? o - 1 : 0); P.push({ a: p, b, r: [r * [1, .93, .87][j], r * [.93, .87, .76][j]], o, k: j ? .0022 : .0052 }); p = b; }); }
    const t0 = [s * .032, .034, .010], t1 = [s * .057, .062, .018], t2 = [s * .068, .088, .02]; gi.push(t0); pad.push(0); P.push({ a: t0, b: t1, r: [.0128, .0104], o: 13, k: .009 }); gi.push(t1); pad.push(13); P.push({ a: t1, b: t2, r: [.0104, .0084], o: 14, k: .0024 });
    const g = superficie(P, passo, .007, .0095, (q, x, y) => !nuda && y < -.028 ? 1 : 0); this.dettagli(g, P, gi, s);
    this.ossa = gi.map(() => new T.Bone()); gi.forEach((p, i) => { const q = pad[i] < 0 ? [0, 0, 0] : gi[pad[i]]; this.ossa[i].position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (pad[i] >= 0) this.ossa[pad[i]].add(this.ossa[i]); });
    this.mat = pelleMano(); this.mesh = new T.SkinnedMesh(g, this.mat); this.mesh.add(this.ossa[0]); this.mesh.updateMatrixWorld(true); this.mesh.bind(new T.Skeleton(this.ossa)); this.mesh.frustumCulled = false; this.s = s; this.curl = 0; this.gesso = -1;
  }
  // unghie (piccole toppe curve, rigide con l'ultima falange) e distanza dalle pieghe delle dita
  dettagli(g, P, gi, s) {
    const pos = Array.from(g.attributes.position.array), nor = Array.from(g.attributes.normal.array), si = Array.from(g.attributes.skinIndex.array), sw = Array.from(g.attributes.skinWeight.array), col = Array.from(g.attributes.color.array), idx = Array.from(g.index.array), z = g.userData.zone, N = z.length, pie = new Float32Array(N).fill(1);
    const ossa = [[1, 2, 3], [4, 5, 6], [7, 8, 9], [10, 11, 12], [13, 14]];
    for (let i = 0; i < N; i++) { const y = pos[i * 3 + 1], x = pos[i * 3]; let b = 1; for (const D of ossa) D.forEach((o, j) => { const q = P.find(p => p.o === o), dx = q.b[0] - q.a[0], dy = q.b[1] - q.a[1], L = Math.hypot(dx, dy), t = ((x - q.a[0]) * dx + (y - q.a[1]) * dy) / L, lat = Math.abs((x - q.a[0]) * dy - (y - q.a[1]) * dx) / L; if (lat > .0125 || t < -.012 || t > L + .012) return; const v = t - (j ? 0 : D.length === 3 ? .016 : 99); if (Math.abs(v) < Math.abs(b)) b = v; }); pie[i] = b; }
    const pp = Array.from(pie);
    for (const D of ossa) {
      const o = D[D.length - 1], q = P.find(p => p.o === o), poll = D.length === 2, d = V(q.b[0] - q.a[0], q.b[1] - q.a[1], q.b[2] - q.a[2]), L = d.length(); d.normalize(); const dor = poll ? V(s * .62, -.1, -.78) : V(0, 0, -1); dor.addScaledVector(d, -dor.dot(d)).normalize(); const lat = d.clone().cross(dor), R = q.r[1] * 1.07, b0 = pos.length / 3, nu = 6, nv = 5;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu * 2 - 1, v = j / nv, a = u * .98 * (1 - .16 * Math.pow(Math.abs(v * 2 - 1), 3)), t = L * (.52 + .62 * v) - (Math.abs(u) ** 3) * L * .10 * (v > .5 ? 1 : -1), cu = v > .62 ? (v - .62) * .55 : 0, rr = (q.r[0] + (q.r[1] - q.r[0]) * Math.min(1, t / L)) * 1.075 * (1 - cu * .55), n = dor.clone().multiplyScalar(Math.cos(a)).addScaledVector(lat, Math.sin(a)); const p = V(q.a[0], q.a[1], q.a[2]).addScaledVector(d, t).addScaledVector(n, rr); pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); si.push(o, 0, 0, 0); sw.push(1, 0, 0, 0); col.push(1, 1, 1); z.push(v > .86 ? 3 : 2); pp.push(1); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b0 + j * (nu + 1) + i, c = a + nu + 1; idx.push(a, a + 1, c + 1, a, c + 1, c); }
    }
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('skinIndex', new T.Uint8BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('piega', new T.Float32BufferAttribute(pp, 1)); g.setAttribute('zona', new T.Float32BufferAttribute(z.map(v => v), 1)); g.setAttribute('lato', new T.Float32BufferAttribute(new Float32Array(z.length).fill(s), 1)); g.setIndex(idx);
  }
  colora(pelle, maglia, gesso) {
    const ung = new T.Color(pelle).lerp(new T.Color('#f3b9a8'), .55), lun = new T.Color(pelle).lerp(new T.Color('#fff4ea'), .75), ros = new T.Color(pelle).multiply(new T.Color('#ffb49a'));
    const g = this.mesh.geometry, c = g.attributes.color, z = g.userData.zone, p = new T.Color(pelle), m = new T.Color('#24262a'), b = new T.Color('#f3f1ec'), pos = g.attributes.position, nz = g.attributes.normal, k = new T.Color();
    for (let i = 0; i < c.count; i++) {
      if (z[i] === 1) k.copy(m); else if (z[i] > 1) k.copy(z[i] === 3 ? lun : ung).lerp(b, gesso * .3); else {                       // polsino scuro, magnesite soprattutto su dita e palmo
        const palmo = Math.max(0, nz.getZ(i)) * .55 + Math.min(1, Math.max(0, (pos.getY(i) - .02) / .1)) * .55 + .12, gr = .85 + .3 * Math.abs(Math.sin(pos.getX(i) * 390) * Math.sin(pos.getY(i) * 310 + pos.getZ(i) * 270));
        k.copy(p).lerp(ros, .17 * Math.max(0, nz.getZ(i)) + .17 * Math.min(1, Math.max(0, (pos.getY(i) - .11) / .06)) + (nz.getZ(i) < -.3 && Math.abs(pos.getY(i) - .092) < .012 ? .14 : 0)).lerp(b, Math.min(.93, gesso * palmo * gr * 1.15)); }
      c.setXYZ(i, k.r, k.g, k.b);
    }
    c.needsUpdate = true;
  }
  // forma della mano per tipo di presa: [nocche, falange media, falange distale, pollice, opposizione]
  forma(tipo, k, dt) {
    const F = Mano.F, t = tipo ? F[tipo] || F.giuga : null, v = this.v || (this.v = [.12, .15, .1, .1, 0]), q = 1 - Math.exp(-dt * 16); let mosso = 0;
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
const G = { bac: [0, .95, 0], pet: [0, 1.30, 0], tes: [0, 1.49, 0] };
export const L1 = .28, L2 = .25, G1 = .45, G2 = .41;
export class Corpo {
  constructor(donna, st = {}) {      // st = aspetto dei personaggi di contorno
    this.capelli = st.capelli || CAPELLI[donna ? 1 : 0]; const d = donna, sp = d ? .168 : .19, an = .09, P = [], cap = (a, b, r0, r1, o, z, f) => P.push({ a, b, r: [r0, r1], o, z, f });
    this.sp = sp; this.an = an;
    cap([-.055, .955, 0], [.055, .955, 0], d ? .114 : .115, d ? .114 : .115, 0, 'pant', .82); cap([0, 1.0, 0], [0, 1.16, 0], d ? .108 : .125, d ? .108 : .13, 0, 'magl', .78);
    cap([-.07, 1.29, 0], [.07, 1.29, 0], d ? .115 : .135, d ? .115 : .135, 1, 'magl', .78); if (d) cap([-.045, 1.275, -.036], [.045, 1.275, -.036], .038, .038, 1, 'magl'); cap([-sp + .03, 1.40, .01], [sp - .03, 1.40, .01], .062, .062, 1, 'magl');
    cap([0, 1.42, 0], [0, 1.53, -.01], .05, .046, 2, 'pelle'); cap([0, 1.60, -.012], [0, 1.665, .004], .078, .095, 2, 'pelle'); cap([0, 1.575, -.045], [0, 1.60, -.04], .045, .055, 2, 'pelle'); cap([0, 1.625, -.105], [0, 1.605, -.115], .011, .016, 2, 'pelle');
    cap([-(d ? .09 : .1), 1.612, .012], [-(d ? .09 : .103), 1.645, .016], .015, .021, 2, 'pelle'); cap([(d ? .09 : .1), 1.612, .012], [(d ? .09 : .103), 1.645, .016], .015, .021, 2, 'pelle');
    if (d) cap([0, 1.67, .028], [0, 1.695, -.012], .099, .092, 2, 'cap'); else { cap([0, 1.692, .020], [0, 1.708, -.03], .096, .087, 2, 'cap'); cap([0, 1.655, .036], [0, 1.590, .034], .083, .060, 2, 'cap'); } if (st.lunghi) { cap([0, 1.68, .045], [0, 1.17, .115], .088, .066, 2, 'cap', .62); for (const s of [-1, 1]) { cap([s * .072, 1.68, .03], [s * .088, 1.20, .09], .045, .036, 2, 'cap', .7); cap([s * .088, 1.66, -.01], [s * .104, 1.24, -.05], .025, .017, 2, 'cap'); } } else if (d) { cap([0, 1.70, .12], [0, 1.68, .15], .032, .035, 2, 'cap'); cap([0, 1.68, .155], [0, 1.50, .165], .036, .014, 2, 'cap'); }
    for (const s of [-1, 1]) { const o = s < 0 ? 0 : 1;
      cap([s * (sp - .01), 1.415, 0], [s * (sp + .12), 1.415, 0], .062, d ? .05 : .058, 3 + o, 'magl'); cap([s * (sp + .1), 1.415, 0], [s * (sp + L1), 1.415, 0], d ? .042 : .05, d ? .034 : .04, 3 + o, 'pelle'); cap([s * (sp + L1), 1.415, 0], [s * (sp + L1 + .09), 1.415, 0], d ? .034 : .043, d ? .033 : .043, 5 + o, 'pelle'); cap([s * (sp + L1 + .09), 1.415, 0], [s * (sp + L1 + L2 + .0), 1.415, 0], d ? .033 : .043, d ? .0195 : .0232, 5 + o, 'pelle');
      cap([s * an, .92, 0], [s * an, .52, 0], d ? .092 : .09, .064, 7 + o, 'pant'); cap([s * an, .50, 0], [s * an, .38, .012], .062, .064, 9 + o, 'pant'); cap([s * an, .38, .012], [s * an, .17, 0], .064, .047, 9 + o, 'pant'); cap([s * an, .17, 0], [s * an, .09, 0], .036, .034, 9 + o, 'pelle');
      cap([s * an, .065, .035], [s * an, .05, -.05], .043, .044, 11 + o, 'scar'); cap([s * an, .05, -.05], [s * an, .035, -.125], .044, .027, 11 + o, 'scar'); }
    for (const s of [-1, 1]) { const o = s < 0 ? 0 : 1, u = d ? .85 : 1;      // masse muscolari principali
      cap([s * .035, 1.47, .012], [s * (sp - .045), 1.425, .018], .036 * u, .038 * u, 1, 'magl'); cap([s * (sp + .012), 1.42, 0], [s * (sp + .075), 1.408, 0], .068 * u, .05 * u, 3 + o, 'magl');   // trapezio, deltoide
      cap([s * .105, 1.33, .035], [s * .072, 1.17, .03], .062 * u, .045 * u, 1, 'magl', .8); cap([s * .06, .945, .052], [s * .075, .88, .042], d ? .070 : .082, d ? .060 : .07, 0, 'pant');                              // gran dorsale, gluteo
      cap([s * an, .82, -.018], [s * an, .60, -.012], .078, .056, 7 + o, 'pant'); cap([s * an, .43, .022], [s * an, .31, .02], .052, .046, 9 + o, 'pant'); }                                     // quadricipite, polpaccio
    if (st.barba) { cap([-.045, 1.575, -.062], [.045, 1.575, -.062], .040, .040, 2, 'cap'); } 
    // confini netti tra maglia, pelle e pantaloni
    const conf = (q, x, y) => { const ax = Math.abs(x); if (q.o === 0) return y > 1.012 ? 'magl' : 'pant'; if (q.o === 3 || q.o === 4) return ax > sp + .135 ? 'pelle' : 'magl'; if (q.o === 1) return ax < .078 && y > 1.452 ? 'pelle' : 'magl'; if (q.o === 2 && q.z === 'pelle') return y < 1.452 ? 'magl' : 'pelle'; if (q.o === 9 || q.o === 10) return y > .155 ? 'pant' : 'pelle'; return q.z; };
    const g = superficie(P, st.passo || .0158, .035, .07, conf);
    this.gi = [G.bac, G.pet, G.tes, [-sp, 1.415, 0], [sp, 1.415, 0], [-sp - L1, 1.415, 0], [sp + L1, 1.415, 0], [-an, .95, 0], [an, .95, 0], [-an, .5, 0], [an, .5, 0], [-an, .09, 0], [an, .09, 0]].map(a => V(...a));
    this.ossa = this.gi.map(() => { const b = new T.Bone(); b.matrixAutoUpdate = false; b.matrixWorldAutoUpdate = false; return b; });
    this.mat = new T.MeshPhongMaterial({ vertexColors: true, shininess: 6, specular: 0x111111 });
    this.mesh = new T.SkinnedMesh(g, this.mat); this.mesh.bind(new T.Skeleton(this.ossa, this.gi.map(p => new T.Matrix4().makeTranslation(-p.x, -p.y, -p.z))), new T.Matrix4()); this.mesh.frustumCulled = false; this.mesh.visible = false;
    // sacchetto della magnesite, occhi: piccoli oggetti rigidi
    this.sacco = new T.Group(); const mS = new T.MeshPhongMaterial({ color: '#1b8f83', shininess: 4 }), mB = new T.MeshPhongMaterial({ color: '#f3f1ec', shininess: 2 });
    const s1 = new T.Mesh(new T.CylinderGeometry(.062, .05, .13, 14), mS), s2 = new T.Mesh(new T.CylinderGeometry(.054, .054, .012, 14), mB); s2.position.y = .064; this.sacco.add(s1, s2); this.sacco.matrixAutoUpdate = false; this.sacco.visible = false;
    this.donna = d; this.pantaloni = st.pantaloni; if (!d) { this.ciuffi = new T.Mesh(this.geoCiuffi(), new T.MeshPhongMaterial({ vertexColors: true, shininess: 14, specular: 0x1a120c, side: T.DoubleSide })); this.ciuffi.matrixAutoUpdate = false; this.ciuffi.visible = false; }
    this.stampa = this.toppa(stampaMaglia(), 1.325, d ? .235 : .27, d ? .16 : .184, .004); this.pett = this.toppa(null, d ? 1.135 : 1.13, d ? .19 : .21, .15, .007);
    this.occhi = new T.Mesh(this.geoOcchi(), new T.MeshBasicMaterial({ color: '#1d1512' })); this.occhi.matrixAutoUpdate = false; this.occhi.visible = false;
  }
  // Ciuffi corti e mossi sulla parte alta della testa (coordinate rispetto all'osso della testa)
  geoCiuffi() {
    const P = [], N = [], C = []; let s = 77; const r = () => (s = s * 16807 % 2147483647) / 2147483647, base = new T.Color(this.capelli), c = new T.Color();
    for (let i = 0; i < 210; i++) {
      const an = r() * Math.PI * 2, el = Math.acos(1 - r() * .78), d = V(Math.sin(el) * Math.cos(an), Math.cos(el), Math.sin(el) * Math.sin(an)), o = V(0, .205, -.002).add(V(d.x * .093, d.y * .098, d.z * .112));
      const dir = V((r() - .5) * .9 + .25, 0, -.8 + (r() - .5) * .5); dir.addScaledVector(d, -dir.dot(d)).normalize().addScaledVector(d, .16 + r() * .22).normalize(); const l = .03 + r() * .02, w = .010 + r() * .006, la = d.clone().cross(dir).normalize().multiplyScalar(w), g = dir.clone().cross(la).normalize().multiplyScalar(w * .45), pu = o.clone().addScaledVector(dir, l); o.addScaledVector(d, -.008);
      const q = [o.clone().add(la), o.clone().sub(la), o.clone().add(g)]; c.copy(base).multiplyScalar(.85 + r() * .45);
      for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) for (const v of [q[a], q[b], pu]) { P.push(v.x, v.y, v.z); N.push(d.x, d.y, d.z); C.push(c.r, c.g, c.b); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g;
  }
  // Toppa che aderisce alla schiena e si piega con il corpo (stampa della maglia, pettorale)
  toppa(tex, y, w, h, fuori) {
    const g = this.mesh.geometry, st = new T.Mesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide })), rc = new T.Raycaster(), nx = 14, ny = 9, P = [], N = [], U = [], SI = [], SW = [], I = [], dir = V(0, 0, -1), pa = g.attributes;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const x = (i / nx - .5) * w, yy = y + (j / ny - .5) * h; rc.set(V(x, yy, .5), dir); const c = rc.intersectObject(st)[0], n = c ? c.face.normal : V(0, 0, 1), k = c ? c.face.a : 0;
      P.push(x, yy, (c ? c.point.z : .08) + fuori); N.push(n.x, n.y, n.z); U.push(i / nx, j / ny); for (let q = 0; q < 4; q++) { SI.push(pa.skinIndex.array[k * 4 + q]); SW.push(pa.skinWeight.array[k * 4 + q]); }
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = j * (nx + 1) + i; I.push(q, q + 1, q + nx + 2, q, q + nx + 2, q + nx + 1); }
    const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); o.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); o.setAttribute('skinIndex', new T.Uint8BufferAttribute(SI, 4)); o.setAttribute('skinWeight', new T.Float32BufferAttribute(SW, 4)); o.setIndex(I); o.computeVertexNormals();
    const m = new T.SkinnedMesh(o, new T.MeshPhongMaterial({ map: tex, transparent: true, shininess: 4, specular: 0x080808, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.bind(this.mesh.skeleton, new T.Matrix4()); m.frustumCulled = false; m.visible = false; return m;
  }
  // Numero di gara: resta spento, lo accenderà la modalità gara (fase 3)
  gara(attiva, numero = this.numero || 27) {
    if (attiva && numero !== this.numero) { this.numero = numero; this.pett.material.map?.dispose(); this.pett.material.map = tela(512, 400, (x, W, H) => { x.fillStyle = '#f7f5f0'; x.beginPath(); x.roundRect(4, 4, W - 8, H - 8, 26); x.fill(); x.fillStyle = '#16181a'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 230px Arial,sans-serif'; x.fillText(numero, W / 2, H / 2 + 34); x.font = '600 40px Arial,sans-serif'; x.fillText('BOULDER', W / 2, 52); }); this.pett.material.needsUpdate = true; }
    this.inGara = attiva; this.pett.visible = attiva && this.mesh.visible;
  }
  geoOcchi() { const a = new T.SphereGeometry(.0115, 8, 6), b = a.clone(); a.translate(-.034, .148, -.097); b.translate(.034, .148, -.097); const g = new T.BufferGeometry(), n = a.attributes.position.count; g.setAttribute('position', new T.Float32BufferAttribute([...a.attributes.position.array, ...b.attributes.position.array], 3)); g.setIndex([...a.index.array, ...Array.from(b.index.array, i => i + n)]); return g; }
  colora(pelle, maglia) {
    const c = { pelle, magl: maglia, cap: this.capelli, pant: this.pantaloni || '#2b3038', scar: '#c8281f' }, k = {}; for (const i in c) k[i] = new T.Color(c[i]);
    this.squadra = maglia === MAGLIE[0]; this.stampa.visible = this.squadra && this.mesh.visible;
    const a = this.mesh.geometry.attributes.color, z = this.mesh.geometry.userData.zone, p = this.mesh.geometry.attributes.position, t = new T.Color();
    for (let i = 0; i < a.count; i++) { let q = k[z[i]]; if (z[i] === 'cap' && !this.donna && p.getZ(i) > -.02) q = t.copy(q).lerp(k.pelle, Math.min(.42, Math.max(0, (1.625 - p.getY(i)) * 5))); /* nuca sfumata */ a.setXYZ(i, q.r, q.g, q.b); } a.needsUpdate = true;
  }
  mostra(v) { this.mesh.visible = this.sacco.visible = this.occhi.visible = v; if (this.ciuffi) this.ciuffi.visible = v; this.stampa.visible = v && !!this.squadra; this.pett.visible = v && !!this.inGara; }
  get parti() { return [this.mesh, this.sacco, this.occhi, this.stampa, this.pett, ...(this.ciuffi ? [this.ciuffi] : [])]; }

  // Posa: p = {bacino, petto, dx (asse destra), su, testaDir, polsi[2], gomiti pole, caviglie[2], punte[2]}
  posa(p) {
    const { m, a, b, c } = tmp, O = this.ossa, base = (o, pos, x, y) => { c.crossVectors(x, y).normalize(); a.crossVectors(y, c).normalize(); m.makeBasis(a, y, c).setPosition(pos); O[o].matrixWorld.copy(m); };
    base(0, p.bacino, p.dxB, p.suB); base(1, p.petto, p.dx, p.su);
    const M0 = O[0].matrixWorld, M1 = O[1].matrixWorld;
    const te = tmp.te.set(0, .19, 0).applyMatrix4(M1);                       // testa: guarda verso p.sguardo
    const av = tmp.av.copy(p.sguardo).sub(te).normalize().negate(); { const b1 = tmp.v3.setFromMatrixColumn(M1, 2), q = av.dot(b1); if (q < .3) av.addScaledVector(b1, .3 - q + .25).normalize(); } // il collo non ruota oltre 70 gradi circa
     const lim = tmp.v1.copy(p.su); av.addScaledVector(lim, 0); tmp.v2.crossVectors(lim, av); if (tmp.v2.lengthSq() < .02) tmp.v2.copy(p.dx); tmp.v2.normalize(); tmp.v3.crossVectors(av, tmp.v2).normalize(); m.makeBasis(tmp.v2, tmp.v3, av).setPosition(te); O[2].matrixWorld.copy(m);
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1, sp = tmp.sp.copy(p.spalle[i]), el = tmp.el;
      tmp.po.copy(p.su).multiplyScalar(-.9).addScaledVector(p.dx, s * .42).addScaledVector(tmp.v1.setFromMatrixColumn(M1, 2), .32); libera(sp, p.polsi[i], L1, L2, tmp.po, el, p.w, .055);
      osso(O[3 + i], sp, el, tmp.v1.subVectors(sp, el), s, 0); osso(O[5 + i], el, p.polsi[i], tmp.v1.subVectors(sp, el), s, 0);
      const an = tmp.sp.set(s * this.an, 0, 0).applyMatrix4(M0), gi = tmp.el;
      const lat = p.terra ? .22 : .95 - 1.35 * Math.min(1, Math.max(0, p.tors * s)); tmp.po.setFromMatrixColumn(M0, 2).multiplyScalar(p.terra ? -1 : -.4).addScaledVector(p.dxB, s * lat).addScaledVector(p.suB, .3); libera(an, p.caviglie[i], G1, G2, tmp.po, gi, p.w, .075); // ginocchio verso fuori, oppure verso l'interno se l'anca ruota
      osso(O[7 + i], an, gi, tmp.po, 0, 1); osso(O[9 + i], gi, p.caviglie[i], tmp.po, 0, 1);
      // piede: guarda verso la punta
      const z = tmp.v1.subVectors(p.caviglie[i], p.punte[i]).normalize(), y = tmp.v2.copy(UP).addScaledVector(z, -UP.dot(z)).normalize(), x = tmp.v3.crossVectors(y, z); m.makeBasis(x, y, z).setPosition(p.caviglie[i]); O[11 + i].matrixWorld.copy(m);
    }
    this.sacco.matrix.copy(M0).multiply(tmp.m2.makeRotationX(.12).setPosition(0, .03, .16)); this.sacco.matrixWorldNeedsUpdate = true;
    if (this.ciuffi) { this.ciuffi.matrix.copy(O[2].matrixWorld); this.ciuffi.matrixWorldNeedsUpdate = true; }
    if (p.senzaTesta) O[2].matrixWorld.multiply(tmp.m2.makeScale(.001, .001, .001)); // prima persona al computer: si vede il corpo, non la testa
    this.occhi.matrix.copy(O[2].matrixWorld); this.occhi.matrixWorldNeedsUpdate = true;
  }
}
const UP = V(0, 1, 0), tmp = { m: new T.Matrix4(), m2: new T.Matrix4() }; for (const k of ['a', 'b', 'c', 'te', 'av', 'v1', 'v2', 'v3', 'sp', 'el', 'po', 'd', 'e', 'f']) tmp[k] = V();
// articolazione intermedia (gomito o ginocchio)
const _d = V(), _p = V();
function due(A, B, l1, l2, pole, out) {
  _d.subVectors(B, A); const L = Math.min(l1 + l2 - .002, Math.max(.08, _d.length())); _d.normalize();
  const c = (l1 * l1 + L * L - l2 * l2) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - c * c)); _p.copy(pole).addScaledVector(_d, -pole.dot(_d)).normalize(); out.copy(A).addScaledVector(_d, c).addScaledVector(_p, h);
}
// come sopra, ma gomito e ginocchio non entrano nella parete
const _n = V(), _u = V();
function libera(A, B, l1, l2, pole, out, w, r) { due(A, B, l1, l2, pole, out); if (!w) return; for (let k = 0; k < 4; k++) { const D = distParete(w, out, _n); if (D >= r) return; pole.normalize().addScaledVector(_n, .55); due(A, B, l1, l2, pole, out); } }
const _x = V(), _y = V(), _z = V();
function osso(o, A, B, aux, s, gamba) {
  if (gamba) { _y.subVectors(A, B).normalize(); _z.copy(aux).multiplyScalar(-1).addScaledVector(_y, aux.dot(_y)).normalize(); _x.crossVectors(_y, _z); }
  else { _x.subVectors(B, A).normalize().multiplyScalar(s); _y.copy(tmp.po).multiplyScalar(-1); _y.addScaledVector(_x, -_y.dot(_x)).normalize(); _z.crossVectors(_x, _y); }
  o.matrixWorld.makeBasis(_x, _y, _z).setPosition(A);
}
