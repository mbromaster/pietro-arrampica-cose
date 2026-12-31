// ARREDI DELL'INGRESSO, ripresi dalle foto: poltrone e divano in intreccio scuro, biliardino da bar. Misure vere in metri.
// La luce si legge una volta per arredo; ombre, riflessi e trame sono già dipinti: nessuna luce in più da calcolare nel visore.
import * as T from '../lib/three.module.min.js?v=151';
import { STECCHE, MIS } from './biliardino.js?v=151';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0), RIF = V(.22, .94, .26).normalize();

// scatola con gli spigoli tondi: le facce restano piatte, il bordo prende il riflesso. Coordinate della trama in metri
function tonda(sx, sy, sz, r) {
  const g = new T.BoxGeometry(sx, sy, sz, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, s = [sx / 2, sy / 2, sz / 2];
  for (let i = 0; i < p.count; i++) {
    const c = [p.getX(i), p.getY(i), p.getZ(i)].map((v, k) => Math.sign(v) * (Math.abs(v) > s[k] * .9 ? s[k] : s[k] - r)), d = c.map((v, k) => v - Math.max(r - s[k], Math.min(s[k] - r, v))), L = Math.hypot(...d), f = Math.floor(i / 32);
    p.setXYZ(i, ...c.map((v, k) => v - d[k] + d[k] / L * r)); n.setXYZ(i, ...d.map(v => v / L)); uv.setXY(i, f === 0 ? p.getZ(i) : p.getX(i), f === 1 ? p.getZ(i) : p.getY(i));
  }
  return g;
}
// tronco di prisma con le facce piatte: base e cima = [x0, x1, z0, z1]
function cuneo(b, c, y0, y1) {
  const P = [[b[0], y0, b[2]], [b[1], y0, b[2]], [b[1], y0, b[3]], [b[0], y0, b[3]], [c[0], y1, c[2]], [c[1], y1, c[2]], [c[1], y1, c[3]], [c[0], y1, c[3]]], q = [];
  for (const [i, j, k, l] of [[0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0], [4, 7, 6, 5], [0, 1, 2, 3]]) for (const h of [i, j, k, i, k, l]) q.push(...P[h]);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(q, 3)); g.computeVertexNormals(); return g;
}
const cil = (r1, r2, h, s, tappo) => { const g = new T.CylinderGeometry(r1, r2, h, s, 1, !tappo); return g; };

export function creaArredi({ g, a, Lotto, luce, tela, os2, Y }) {
  const trama = new Lotto(), ombre = new Lotto(), banco = new Lotto(), q = V(), k = V(), l = V(), S = new T.Matrix4(), Z = new T.Matrix4(); let Lu = [1, 1, 1], R = new T.Matrix4();
  // versa una geometria in un lotto. luc = riflesso sugli spigoli, met = tondino di metallo, buio = ombra dipinta
  const metti = (D, geo, M, c, { luc = 0, met = 0, buio, uvs = 1 } = {}) => {
    const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv, nm = new T.Matrix3().getNormalMatrix(M), b0 = D.p.length / 3;
    for (let i = 0; i < p.count; i++) {
      l.fromBufferAttribute(p, i); q.copy(l).applyMatrix4(M); k.fromBufferAttribute(n, i).applyMatrix3(nm).normalize();
      const f = (met ? .42 + .62 * Math.max(0, k.y) ** 2 + .14 * Math.max(0, -k.y) : .72 + .30 * k.y + .07 * k.x) * (buio ? buio(l, q) : 1), s = luc * Math.max(0, k.dot(RIF)) ** 12;
      D.v(q, k, c.map((v, j) => (v * f + s) * Lu[j]), uv ? uv.getX(i) / uvs : 0, uv ? uv.getY(i) / uvs : 0);
    }
    if (geo.index) for (const j of geo.index.array) D.i.push(b0 + j); else for (let j = 0; j < p.count; j++) D.i.push(b0 + j);
  };
  const loc = (x, y, z, rx = 0, rz = 0) => { S.makeRotationX(rx); if (rz) S.premultiply(Z.makeRotationZ(rz)); return S.setPosition(x, y, z).premultiply(R); };
  // ombra morbida a terra sotto l'arredo
  const ombra = (hx, hz, f = 1) => { const b0 = ombre.p.length / 3; for (const [u, w] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) ombre.v(q.set(u * hx, .004, w * hz).applyMatrix4(R), UP, [f, f, f], (u + 1) / 2, (w + 1) / 2); ombre.i.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3); };

  // ---------------------------------------------------------------- POLTRONA (posti 1) E DIVANO (posti 2)
  // verso = dove guarda chi si siede: 0 verso il ponte dei blocchi (-z), PI/2 verso la scala (-x), -PI/2 verso il bancone (+x)
  const poltrona = (x, z, verso, posti = 1) => {
    const w = posti > 1 ? 1.36 : .74, d = .68, al = .115, dentro = w - 2 * al, c = [.30, .30, .34], fr = V(-Math.sin(verso), 0, -Math.cos(verso)); R = new T.Matrix4().makeRotationY(verso).setPosition(x, Y, z); Lu = luce(V(x, Y + .6, z).addScaledVector(fr, .3), UP, .6);
    const terra = (l, q) => Math.min(1, .5 + (q.y - Y) * 1.7), pezzo = (u, v, k, sx, sy, sz, r, buio = terra, inc = 0) => metti(trama, tonda(sx, sy, sz, r), loc(u, v, k, inc), c, { luc: .10, uvs: .09, buio });
    for (const s of [-1, 1]) { pezzo(s * (w - al) / 2, .335, 0, al, .53, d, .014); for (const t of [-1, 1]) metti(trama, cuneo([-.038, .038, -.038, .038], [-.043, .043, -.043, .043], -.036, .036), loc(s * (w / 2 - .05), .036, t * (d / 2 - .05)), c.map(v => v * .8), { buio: terra }); }
    pezzo(0, .505, d / 2 - .10, dentro - .004, .58, .09, .034, l => .62 + .38 * Math.min(1, (l.y + .29) / .42), .11);                       // schienale, un po' reclinato
    pezzo(0, .36, -.035, dentro - .004, .06, d - .11, .016, l => l.z > .1 ? .58 : 1); pezzo(0, .19, -d / 2 + .05, dentro - .004, .25, .05, .01, terra); metti(trama, new T.BoxGeometry(dentro, .52, .03), loc(0, .33, d / 2 - .03), c.map(v => v * .7), { buio: terra });
    ombra(w / 2 + .10, d / 2 + .10); const c1 = Math.abs(Math.cos(verso)) > .5; os2(x, z, c1 ? w / 2 : d / 2, c1 ? d / 2 : w / 2);
  };

  // ---------------------------------------------------------------- BILIARDINO DA BAR
  const biliardino = (x, z) => {
    const hu = .71, hw = .38, B = .56, C = .92, F = .775, fu = .58, fw = .35, As = F + .080, nero = [.028, .028, .032], all = [.60, .61, .63], RS = [.62, .035, .03], BL = [.035, .12, .52]; R = new T.Matrix4().setPosition(x, Y, z); Lu = luce(V(x, Y + 1.3, z), UP, .6);
    const pz = (geo, u, v, w, c, o, rx, rz) => metti(a, geo, loc(u, v, w, rx, rz), c, o);
    // foglio unico con campo, fianchi, testate e piani: una sola immagine per tutto il mobile
    const im = tela(1024, 1024, t => {
      t.fillStyle = '#17181b'; t.fillRect(0, 0, 1024, 1024);
      // campo: sponde chiare, tappeto azzurro, righe bianche consumate
      t.fillStyle = '#e4ecec'; t.fillRect(0, 0, 1024, 618); const X = u => (u + fu) / (2 * fu) * 1024, W = w => (w + fw) / (2 * fw) * 618, r = v => v / (2 * fu) * 1024;
      const gr = t.createRadialGradient(512, 309, 60, 512, 309, 560); gr.addColorStop(0, '#46b6e2'); gr.addColorStop(1, '#2b93c4'); t.fillStyle = gr; t.beginPath(); const ax = X(-.545), bx = X(.545), ay = W(-.30), by = W(.30), sm = r(.075); t.moveTo(ax + sm, ay); t.lineTo(bx - sm, ay); t.lineTo(bx, ay + sm); t.lineTo(bx, by - sm); t.lineTo(bx - sm, by); t.lineTo(ax + sm, by); t.lineTo(ax, by - sm); t.lineTo(ax, ay + sm); t.closePath(); t.fill();
      t.strokeStyle = 'rgba(255,255,255,.92)'; t.lineWidth = 4.5; const ret = (u0, u1, w1) => t.strokeRect(X(u0), W(-w1), X(u1) - X(u0), W(w1) - W(-w1)); ret(-.50, .50, .27); ret(-.50, -.34, .18); ret(.34, .50, .18); ret(-.50, -.43, .115); ret(.43, .50, .115);
      t.beginPath(); t.moveTo(512, W(-.27)); t.lineTo(512, W(.27)); t.stroke(); t.beginPath(); t.arc(512, 309, r(.092), 0, 7); t.stroke(); t.beginPath(); t.arc(X(-.34), 309, r(.05), -1.1, 1.1); t.stroke(); t.beginPath(); t.arc(X(.34), 309, r(.05), 2.04, 4.24); t.stroke(); t.fillStyle = '#fff'; for (const u of [-.385, 0, .385]) { t.beginPath(); t.arc(X(u), 309, 6, 0, 7); t.fill(); }
      let s = 7; const ca = () => (s = (s * 16807) % 2147483647) / 2147483647; t.lineWidth = 1.5; for (let i = 0; i < 150; i++) { t.strokeStyle = `rgba(255,255,255,${.05 + ca() * .10})`; const u = X(-.525 + Math.floor(ca() * 8) * .15) + (ca() - .5) * 70, w = 40 + ca() * 540; t.beginPath(); t.moveTo(u - 14 - ca() * 22, w); t.quadraticCurveTo(u, w + (ca() - .5) * 8, u + 14 + ca() * 22, w + (ca() - .5) * 10); t.stroke(); }
      // fianco lungo: laminato nero, bulloncini accanto alle aste, fascia
      const fi = (px, py, w, h) => { const q = t.createLinearGradient(0, py, 0, py + h); q.addColorStop(0, '#2a2c30'); q.addColorStop(.12, '#1d1e22'); q.addColorStop(1, '#141518'); t.fillStyle = q; t.fillRect(px, py, w, h); for (let i = 0; i < w * .5; i++) { t.fillStyle = `rgba(255,255,255,${ca() * .025})`; t.fillRect(px + ca() * w, py + ca() * h, 1 + ca() * 40, 1); } }, bul = (px, py, r = 4.5) => { t.fillStyle = '#6c7076'; t.beginPath(); t.arc(px, py, r, 0, 7); t.fill(); t.fillStyle = '#b9bec4'; t.beginPath(); t.arc(px - r * .25, py - r * .3, r * .5, 0, 7); t.fill(); };
      fi(0, 626, 1024, 256); const k1 = 1024 / 1.42; for (let i = 0; i < 8; i++) { const u = 512 + (-.525 + i * .15) * k1, v = 626 + (C - As) * k1; for (const e of [-1, 1]) bul(u + e * 25, v + 17); } t.fillStyle = '#e8641b'; t.fillRect(0, 836, 1024, 5); t.fillStyle = '#cfd3d6'; t.fillRect(0, 845, 1024, 2);
      // testata con lo sportello delle palline e la gettoniera
      fi(0, 890, 548, 128); t.fillStyle = '#e8641b'; t.fillRect(0, 995, 548, 3); t.fillStyle = '#cfd3d6'; t.fillRect(0, 1000, 548, 1); t.fillStyle = '#8d9298'; t.fillRect(196, 938, 156, 42); t.fillStyle = '#050506'; t.fillRect(201, 942, 146, 34); t.fillStyle = '#3a3d42'; t.fillRect(64, 926, 58, 58); t.strokeStyle = '#9da2a8'; t.lineWidth = 2; t.strokeRect(65, 927, 56, 56); t.fillStyle = '#050506'; t.fillRect(90, 934, 5, 20); for (const [u, v] of [[70, 932], [116, 932], [70, 978], [116, 978]]) bul(u, v, 2.6);
      // piano di testa: lastra trasparente grigia con il riflesso dei neon
      { const q = t.createLinearGradient(556, 890, 776, 1018); q.addColorStop(0, '#8b949b'); q.addColorStop(.35, '#a9b2b8'); q.addColorStop(.42, '#dfe5e8'); q.addColorStop(.5, '#aab3b9'); q.addColorStop(1, '#7d868d'); t.fillStyle = q; t.fillRect(556, 890, 220, 128); t.strokeStyle = '#17181b'; t.lineWidth = 8; t.strokeRect(560, 894, 212, 120); for (const [u, v] of [[576, 910], [756, 910], [576, 998], [756, 998]]) bul(u, v, 5); }
      // sponda interna chiara, segnata dalle palline
      { const q = t.createLinearGradient(0, 890, 0, 950); q.addColorStop(0, '#c4d3d8'); q.addColorStop(1, '#dfe8ea'); t.fillStyle = q; t.fillRect(784, 890, 240, 60); for (let i = 0; i < 60; i++) { t.fillStyle = `rgba(90,110,120,${ca() * .16})`; t.fillRect(784 + ca() * 236, 915 + ca() * 34, 3 + ca() * 16, 1.5); } }
      t.fillStyle = '#060607'; t.fillRect(784, 958, 240, 62);
    });
    const Q = { campo: [0, 0, 1024, 618], lato: [0, 626, 1024, 256], testa: [0, 890, 548, 128], piano: [556, 890, 220, 128], sponda: [788, 892, 232, 56], buio: [800, 970, 200, 40] };
    const faccia = (o, eu, ev, [px, py, pw, ph], om = () => 1, nu = 1, nv = 1) => { const n = eu.clone().cross(ev).normalize(), b0 = banco.p.length / 3, f0 = .72 + .30 * n.y + .07 * n.x; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const s = i / nu, t = j / nv, f = f0 * om(s, t); banco.v(q.copy(o).addScaledVector(eu, s).addScaledVector(ev, t).applyMatrix4(R), n, Lu.map(v => v * f), (px + s * pw) / 1024, 1 - (py + ph - t * ph) / 1024); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const h = b0 + j * (nu + 1) + i; banco.i.push(h, h + 1, h + nu + 2, h, h + nu + 2, h + nu + 1); } };
    // mobile: fianchi, testate, sponde interne con la porta aperta, campo
    for (const e of [1, -1]) {
      faccia(V(-e * hu, B, e * hw), V(e * 2 * hu, 0, 0), V(0, C - B, 0), Q.lato, (s, t) => .8 + .2 * t); faccia(V(e * hu, B, e * hw), V(0, 0, -e * 2 * hw), V(0, C - B, 0), Q.testa, (s, t) => .8 + .2 * t);
      faccia(V(-e * fu, F, -e * fw), V(e * 2 * fu, 0, 0), V(0, C - F, 0), Q.sponda, (s, t) => 1.0 + .25 * t); const pw = .105, ph = .082, om = (s, t) => .95 + .25 * t;                 // sponda lunga
      for (const c of [1, -1]) faccia(V(e * fu, F, e * (c > 0 ? -fw : pw)), V(0, 0, e * (fw - pw)), V(0, C - F, 0), Q.sponda, om); faccia(V(e * fu, F + ph, -e * pw), V(0, 0, e * 2 * pw), V(0, C - F - ph, 0), Q.sponda, om);
      const p = .085; faccia(V(e * fu, F, -e * pw), V(e * p, 0, 0), V(0, ph, 0), Q.buio); faccia(V(e * (fu + p), F, e * pw), V(-e * p, 0, 0), V(0, ph, 0), Q.buio); faccia(V(e * (fu + p), F, -e * pw), V(0, 0, e * 2 * pw), V(0, ph, 0), Q.buio); faccia(V(e > 0 ? fu : -fu - p, F, pw), V(p, 0, 0), V(0, 0, -2 * pw), Q.buio); faccia(V(e > 0 ? fu : -fu - p, F + ph, -pw), V(p, 0, 0), V(0, 0, 2 * pw), Q.buio);
      faccia(V(e * (fu + .072), C + .0125, 0).add(V(-e * .055, 0, 0)).add(V(0, 0, -e * .345)), V(0, 0, e * .69), V(e * .11, 0, 0), Q.piano, () => .95);                                          // lastra di testa
      pz(tonda(.137, .022, 2 * hw + .012, .007), e * (fu + .066), C, 0, nero, { luc: .22 }); pz(tonda(2 * fu + .03, .022, .042, .008), 0, C, e * (fw + .017), nero, { luc: .22 });                      // bordo superiore
      // porta: cornice rossa di plastica
      pz(tonda(.034, .022, .262, .008), e * (fu - .006), F + ph + .006, 0, RS, { luc: .20 }); for (const c of [1, -1]) pz(tonda(.030, ph, .022, .008), e * (fu - .006), F + ph / 2, c * (pw + .012), RS, { luc: .20 });
      // angolari in alluminio, zampe, piedini
      for (const c of [1, -1]) {
        pz(tonda(.036, C - B - .012, .036, .006), e * (hu - .015), (B + C) / 2 - .008, c * (hw - .015), all, { luc: .30 });
        const A1 = V(e * .505, B - .02, c * .275), B1 = V(e * .555, .018, c * .315), dd = A1.clone().sub(B1), m = A1.clone().add(B1).multiplyScalar(.5); { const M = new T.Matrix4().compose(m, new T.Quaternion().setFromUnitVectors(UP, dd.clone().normalize()), V(1, 1, 1)).premultiply(R), h = dd.length() / 2; metti(a, cuneo([-.028, .028, -.028, .028], [-.036, .036, -.036, .036], -h, h), M, nero.map(v => v * 1.35), { buio: l => .75 + .25 * (l.y + h) / (2 * h) }); }
        pz(cil(.030, .034, .02, 10, true), e * .556, .011, c * .316, [.05, .05, .055]);
      }
      const pt = (v) => { const t = (B - .02 - v) / (B - .038); return [.505 + .05 * t, .275 + .04 * t]; }; { const [u, w] = pt(.31); pz(tonda(.034, .034, 2 * w - .05, .005), e * u, .31, 0, nero, { luc: .05 }); } { const [u, w] = pt(.24); pz(tonda(2 * u - .05, .034, .034, .005), 0, .24, e * w, nero, { luc: .05 }); }
    }
    faccia(V(-fu, F, fw), V(2 * fu, 0, 0), V(0, 0, -2 * fw), Q.campo, (s, t) => .98 - .22 * Math.max(Math.abs(s - .5) * 2, Math.abs(t - .5) * 2) ** 3, 6, 4);
    pz(tonda(2 * hu - .03, .034, 2 * hw - .03, .008), 0, B - .010, 0, [.42, .27, .12], { luc: .06 });                                                                             // listello chiaro sotto il mobile
    // ometti: un solo stampo di plastica colorata, come nelle foto
    const busto = new T.LatheGeometry([[.0045, .025], [.0118, .017], [.0140, .005], [.0124, -.012], [.0100, -.026], [.0106, -.036]].map(p => new T.Vector2(...p)).reverse(), 7), testa = new T.SphereGeometry(.0128, 7, 5), collare = cil(.0128, .0128, .036, 8, true); busto.scale(.86, 1, 1.34); testa.translate(.001, .0345, 0); collare.rotateX(Math.PI / 2);
    const uomo = [busto, testa, collare, cuneo([-.0052, .0062, -.0088, .0088], [-.0072, .0076, -.0104, .0104], -.0625, -.034), cuneo([-.0070, .0150, -.0118, .0118], [-.0058, .0078, -.0092, .0092], -.0755, -.0600)], N = new T.Matrix4(), g180 = new T.Matrix4().makeRotationY(Math.PI);
    const manico = new T.LatheGeometry([[0, .122], [.0095, .1205], [.0150, .112], [.0168, .098], [.0160, .092], [.0176, .080], [.0166, .072], [.0176, .058], [.0162, .050], [.0165, .036], [.0125, .020], [.0118, .012], [.0185, .009], [.0190, .002], [.0082, 0]].map(p => new T.Vector2(...p)).reverse(), 8);
    // stecche, omini, manopole e pallina: una maglia sola che si muove. Ogni vertice sa a quale stecca appartiene (0-7, 8 = pallina); qui le misure partono dall'asse
    const mob = new Lotto(), chi = [], T0 = R, segna = i => { while (chi.length < mob.p.length / 3) chi.push(i); }, qui = (geo, w, c, o) => metti(mob, geo, loc(0, 0, w), c, o); R = new T.Matrix4();
    STECCHE.forEach(([sq, n, passo, corsa], i) => {
      const c = sq > 0 ? RS : BL, m0 = MIS.man - .065, asta = cil(.008, .008, 2 * m0 + .012, 7); asta.rotateX(Math.PI / 2); qui(asta, 0, [.66, .67, .69], { met: 1 });          // il manico sta dal lato della squadra
      metti(mob, manico, new T.Matrix4().makeRotationX(sq * Math.PI / 2).setPosition(0, 0, sq * m0), [.030, .030, .034], { luc: .30 }); { const t = cil(.0115, .0115, .03, 6, true); t.rotateX(Math.PI / 2); qui(t, -sq * m0, nero, { luc: .1 }); }
      for (const e of [1, -1]) { const b3 = cil(.0145, .0145, .022, 8, true); b3.rotateX(Math.PI / 2); qui(b3, e * (fw - .013 - corsa), c, { luc: .16 }); }
      for (let j = 0; j < n; j++) { N.identity(); if (sq < 0) N.multiply(g180); N.setPosition(0, 0, (j - (n - 1) / 2) * passo); for (const p of uomo) metti(mob, p, N, c, { luc: .20 }); } segna(i);
    });
    { const p = new T.SphereGeometry(MIS.R, 12, 9); qui(p, 0, [.95, .94, .88], { luc: .25 }); segna(8); } R = T0;
    // boccole ferme nei fianchi
    for (let i = 0; i < 8; i++) for (const e of [1, -1]) { const u = -.525 + i * .15, b1 = cil(.022, .024, .014, 9, true); b1.rotateX(e * Math.PI / 2); pz(b1, u, As, e * (hw + .006), nero, { luc: .18 }); const b2 = cil(.014, .016, .012, 8, true); b2.rotateX(-e * Math.PI / 2); pz(new T.BoxGeometry(.06, .05, .005), u, As, e * (fw - .002), nero); pz(b2, u, As, e * (fw - .008), [.40, .41, .43], { luc: .2 }); }
    pz(new T.CylinderGeometry(.006, .006, .03, 6).rotateZ(Math.PI / 2), -hu - .014, .765, -.24, all, { luc: .3 }); pz(new T.SphereGeometry(.011, 8, 6), -hu - .032, .765, -.24, nero, { luc: .3 });
    ombra(.80, .47, .9); os2(x, z, .72, .66);
    const m = new T.Mesh(banco.geo(), new T.MeshBasicMaterial({ map: im, vertexColors: true })); m.name = 'biliardino'; g.add(m);
    const geo = mob.geo(); geo.setAttribute('stecca', new T.Float32BufferAttribute(chi, 1)); geo.boundingSphere = new T.Sphere(V(0, As, 0), 1.15); return { x, Y, z, geo };
  };

  // chiude i lotti condivisi: intreccio delle poltrone e ombre a terra
  const chiudi = () => {
    const im = tela(128, 128, t => { t.fillStyle = '#3c3c40'; t.fillRect(0, 0, 128, 128); for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) { const px = (i + (j % 2) * .5) * 32, py = j * 16, q = t.createLinearGradient(0, py, 0, py + 16); q.addColorStop(0, '#54545a'); q.addColorStop(.35, '#a2a2aa'); q.addColorStop(.75, '#6a6a71'); q.addColorStop(1, '#2c2c30'); t.fillStyle = q; t.beginPath(); t.ellipse(px + 16, py + 8, 15, 7, 0, 0, 7); t.fill(); } }); im.wrapS = im.wrapT = T.RepeatWrapping;
    const m = new T.Mesh(trama.geo(), new T.MeshBasicMaterial({ map: im, vertexColors: true })); m.name = 'poltrone'; g.add(m);
    const im2 = tela(64, 64, (t, W) => { const d = t.createImageData(W, W); for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const f = v => { const x = Math.min(1, Math.min(v + .5, W - v - .5) / 15); return x * x * (3 - 2 * x); }; d.data[(j * W + i) * 4 + 3] = 150 * f(i) * f(j); } t.putImageData(d, 0, 0); });
    const o = new T.Mesh(ombre.geo(), new T.MeshBasicMaterial({ map: im2, transparent: true, depthWrite: false })); o.name = 'ombre arredi'; o.renderOrder = 1; g.add(o);
  };
  return { poltrona, biliardino, chiudi };
}
