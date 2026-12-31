// BILIARDINO GIOCABILE. Campo = stecche, pallina e avversario: solo conti, si prova anche senza visore. Biliardino = grafica, mani e mouse
import * as T from '../lib/three.module.min.js?v=151';
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), segno = x => x < 0 ? -1 : 1, caso = (a, b) => a + Math.random() * (b - a);
// misure in metri: F piano di gioco, A asse delle stecche, fu e fw mezzo campo, hw mezzo mobile, porta mezza porta, R raggio della pallina, P dall'asse alla punta del piede, man centro della manopola
export const MIS = { F: .775, A: .855, fu: .58, fw: .35, hw: .38, porta: .105, R: .017, P: .0755, man: .648, C: .92 };
// da sinistra, stando dalla parte dei rossi: [squadra, omini, distanza tra gli omini, corsa]. Rossi (1) attaccano a destra, blu (-1) a sinistra
export const STECCHE = [[1, 1, 0, .135], [1, 2, .24, .183], [-1, 3, .185, .118], [1, 5, .118, .067], [-1, 5, .118, .067], [1, 3, .185, .118], [-1, 2, .24, .183], [-1, 1, 0, .135]];
export const GOL = 5;          // si vince a 5
const { F, A, fu, fw, hw, porta, R, P } = MIS, CB = A - F - R, LP = .0085, LW = .0108;          // CB: dall'asse al centro della pallina; LP e LW: mezzo piede
// avversario: v velocità della stecca, err errore nel seguire la pallina, rit secondi di ritardo, om forza del tiro, mira errore del tiro, pausa tra un tiro e l'altro, vede quante traiettorie confronta
const LIV = [null, { v: .15, err: .045, rit: .50, om: 6.5, mira: .18, pausa: 3.2, vede: 1 }, { v: .30, err: .027, rit: .31, om: 12, mira: .09, pausa: 1.8, vede: 1 }, { v: .55, err: .015, rit: .20, om: 22, mira: .045, pausa: 1.0, vede: 4 }], AIUTO = { v: .34, err: .014, rit: .17 };

export class Campo {
  constructor(ev = {}) {
    this.ev = ev; this.st = STECCHE.map(([sq, n, passo, l], i) => ({ i, sq, n, passo, lim: l, u: -.525 + i * .15, s: caso(-.3, .3) * l, vs: 0, sp: 0, th: caso(-.1, .1), tp: 0, om: 0, mano: false, fase: 0, tf: 0, eT: 0, err: 0 }));
    for (const r of this.st) { r.sp = r.s; r.tp = r.th; } this.b = { u: .03, w: .02, y: 0, vu: 0, vw: 0, vy: 0 }; this.stato = 'gioco'; this.t = 0; this.punti = { 1: 0, [-1]: 0 }; this.mia = 1; this.liv = 1; this.gioca = true; this.ferma = 0; this.tr = Array.from({ length: 48 }, () => [0, 0, 0, 0]); this.kt = 0; this.dtm = 1 / 72;
  }
  // la mano gira (dth) e fa scorrere (s) la stecca i
  muovi(i, dth, s) { const r = this.st[i]; r.th += dth; if (s !== undefined) r.s = lim(s, -r.lim, r.lim); }
  // toglie i giri completi, senza muovere la stecca
  norma(r) { const k = Math.round(r.th / (2 * Math.PI)); if (k) { r.th -= k * 2 * Math.PI; r.tp -= k * 2 * Math.PI; } }
  servi() { Object.assign(this.b, { u: caso(-.015, .015), w: caso(-.05, .05), y: .26, vu: caso(-.10, .10), vw: segno(Math.random() - .5) * caso(.10, .30), vy: 0 }); this.stato = 'gioco'; this.ferma = 0; }
  azzera() { this.punti[1] = this.punti[-1] = 0; this.ev.punti?.(); }
  // la stecca r arriva sulla pallina?
  arriva(r) { const b = this.b; if (Math.abs(b.u - r.u) > .084) return false; for (let j = 0; j < r.n; j++) if (Math.abs(b.w - (j - (r.n - 1) / 2) * r.passo) < r.lim + LW + R * .6) return true; return false; }
  passo(dt) {
    dt = Math.min(dt, .05); const b = this.b; this.t += dt; this.ora = (this.ora || 0) + dt; this.dtm += (dt - this.dtm) * .05; { const q = this.tr[this.kt = (this.kt + 1) % 48]; q[0] = b.u; q[1] = b.w; q[2] = b.vu; q[3] = b.vw; }          // traccia della pallina: chi non è in mano reagisce in ritardo
    for (const r of this.st) {
      if (!r.mano) { const L = this.liv && r.sq !== this.mia ? LIV[this.liv] : null; if (L) this.computer(r, L, dt); else if (this.liv) this.aiuta(r, dt); else { r.s = lim(r.s + r.vs * dt, -r.lim, r.lim); r.vs *= Math.exp(-dt * 7); this.pendola(r, dt); } }
      r.om = (r.th - r.tp) / dt; if (r.mano || this.liv) r.vs = (r.s - r.sp) / dt; if (Math.abs(r.om) > 60) r.om = 60 * segno(r.om);
    }
    if (this.stato === 'mano') this.ferma = 0; else if (this.stato === 'gol') { b.y -= dt * .5; b.u += b.vu * dt; b.u = segno(b.u) * Math.min(Math.abs(b.u), fu + .062); if (this.t > 1.7) { if (this.finita) { this.finita = false; this.azzera(); } this.servi(); } }
    else {
      const v = Math.hypot(b.vu, b.vw); let g = 0; for (const r of this.st) if (Math.abs(r.u - b.u) < .11 + v * dt) g = Math.max(g, Math.abs(r.om) * P, Math.abs(r.vs)); const n = Math.min(28, Math.ceil(Math.max(v, g) * dt / .005) || 1), h = dt / n; this.colpo = 0; this.sponda = 0;
      for (let k = 1; k <= n && this.stato === 'gioco'; k++) this.sotto(h, k / n);
      if (this.colpo > .08) this.ev.colpo?.(this.colpo, this.chi); if (this.sponda > .10) this.ev.sponda?.(this.sponda);
      // ferma dove nessuno può colpirla: dopo un po' si rimette al centro
      if (v < .02 && b.y <= 0 && this.gioca) { this.ferma += dt; if (this.ferma > (this.liv ? 3.5 : 6)) { const ok = this.st.some(r => (this.liv || r.mano || r.sq === this.mia) && this.arriva(r)); if (!ok || (this.liv && this.ferma > 25)) { this.ev.ferma?.(); this.servi(); } } } else this.ferma = 0;
    }
    for (const r of this.st) { r.tp = r.th; r.sp = r.s; }
  }
  // stecca libera: gli omini tornano giù dondolando
  pendola(r, dt) { let o = r.lib ?? r.om; o += (-26 * Math.sin(r.th) - 2.6 * o) * dt; r.lib = o; r.th += o * dt; if (Math.abs(o) < .02 && Math.abs(Math.sin(r.th)) < .01) r.lib = 0; }
  sotto(h, f) {
    const b = this.b; b.u += b.vu * h; b.w += b.vw * h;
    if (b.y > 0 || b.vy > 0) { b.vy -= 9.8 * h; b.y += b.vy * h; if (b.y <= 0) { b.y = 0; this.sponda = Math.max(this.sponda, -b.vy * .5); b.vy = b.vy < -.35 ? -b.vy * .5 : 0; } }
    if (b.y < .03) for (const r of this.st) if (Math.abs(b.u - r.u) < .11) this.urto(r, r.tp + (r.th - r.tp) * f, r.sp + (r.s - r.sp) * f);
    // sponde lunghe e testate, con la porta aperta
    const lw = fw - R; if (Math.abs(b.w) > lw) { const s = segno(b.w); b.w = s * lw; if (b.vw * s > 0) { this.sponda = Math.max(this.sponda, Math.abs(b.vw)); b.vw *= -.70; b.vu *= .985; } }
    const su = segno(b.u), sw = segno(b.w), x = Math.abs(b.u), y = Math.abs(b.w);
    if (x > fu) { if (y > porta - R) { b.w = sw * (porta - R); b.vw *= -.4; } if (x > fu + .028) return this.gol(su); }
    else if (x > fu - R) { const py = Math.max(y, porta), dx = x - fu, dy = y - py, d = Math.hypot(dx, dy); if (d < R) { const nx = d > 1e-6 ? dx / d : -1, ny = d > 1e-6 ? dy / d : 0; b.u += su * nx * (R - d); b.w += sw * ny * (R - d); const vn = b.vu * su * nx + b.vw * sw * ny; if (vn < 0) { this.sponda = Math.max(this.sponda, -vn); b.vu -= 1.7 * vn * su * nx; b.vw -= 1.7 * vn * sw * ny; } } }
    // bordi e angoli un po' rialzati: la pallina rotola verso il gioco. Poi l'attrito
    if (b.y <= 0) { if (y > fw - .045) b.vw -= sw * .55 * h; if (x > fu - .05 && y > porta) b.vu -= su * .55 * h; { const q = ((b.u + .6) % .15 + .15) % .15 - .075; if (Math.abs(q) > .056 && x < .53) b.vu -= segno(q) * .22 * h; } if (x > .455 && y > .15) { b.vw -= sw * .50 * h; b.vu -= su * .18 * h; } const v = Math.hypot(b.vu, b.vw); if (v > 0) { const k = Math.max(0, v - (.07 + .22 * v) * h) / v * Math.min(1, 7 / v); b.vu *= k; b.vw *= k; } }
  }
  // piedi degli omini contro la pallina
  urto(r, th, s) {
    const c = Math.cos(th); if (c < .66) return;          // piedi alzati: la pallina passa sotto
    const b = this.b, sn = Math.sin(th), basso = P * c >= CB, hv = basso ? CB : P * c, xf = basso ? CB * sn / c : P * sn, alt = A - F - P * c, R1 = alt > R ? Math.sqrt(Math.max(1e-6, R * R - (alt - R) ** 2)) : R, du = b.u - r.u - xf - .002 * r.sq; if (Math.abs(du) > LP + R1) return;
    for (let j = 0; j < r.n; j++) {
      const dw = b.w - (j - (r.n - 1) / 2) * r.passo - s; if (Math.abs(dw) > LW + R1) continue; const ex = du - lim(du, -LP, LP), ew = dw - lim(dw, -LW, LW), d = Math.hypot(ex, ew); if (d >= R1) continue;
      let nu, nw, pen; if (d > 1e-6) { nu = ex / d; nw = ew / d; pen = R1 - d; } else { nu = segno(du); nw = 0; pen = LP - Math.abs(du) + R1; }
      b.u += nu * pen; b.w += nw * pen; const spinta = r.mano ? 1 + .55 * Math.min(1, Math.abs(r.om) / 14) : 1, pu = r.om * hv * spinta, rn = (b.vu - pu) * nu + (b.vw - r.vs) * nw;
      if (rn < 0) { b.vu -= 1.42 * rn * nu; b.vw -= 1.42 * rn * nw; const rt = -(b.vu - pu) * nw + (b.vw - r.vs) * nu; b.vu += .30 * rt * nw; b.vw -= .30 * rt * nu; if (r.fase === 2 && !r.mano) b.vw = lim((r.mira - b.w) * Math.abs(b.vu) / Math.max(.05, Math.abs(r.U - b.u)), -.9 * Math.abs(b.vu), .9 * Math.abs(b.vu)); if (-rn > this.colpo && (this.ora - (r.tc ?? -9) > .07 || -rn > .5)) { this.colpo = -rn; this.chi = r; } }          // pallina che resta appoggiata al piede: un colpo solo
      r.tc = this.ora;
      return;
    }
  }
  gol(su) { this.stato = 'gol'; this.t = 0; const b = this.b; b.vu = su * .35; b.vw = 0; this.punti[su]++; this.finita = this.punti[su] >= GOL; this.ev.gol?.(su, this.finita); }
  // mette l'omino più comodo davanti alla pallina, vista con un po' di ritardo
  segui(r, L, dt) {
    const b = this.b, [bu, bw, vu, vw] = this.tr[(this.kt + 96 - Math.min(47, Math.round(L.rit / this.dtm))) % 48], du = r.u - bu; let w = bw; if (Math.abs(vu) > .15 && du * vu > 0) { w += vw * Math.min(.5, du / vu); const l = fw - R; if (w > l) w = 2 * l - w; if (w < -l) w = -2 * l - w; } if (r.n === 1 && !(Math.abs(b.u - r.u) < .085 && Math.hypot(b.vu, b.vw) < .3)) w = lim(w * .62, -porta, porta);          // il portiere copre la porta, ma va a prendere la pallina ferma lì vicino
     if ((r.eT -= dt) < 0) { r.eT = caso(.25, .7); r.err = (Math.random() + Math.random() - 1) * 2 * L.err; }
    w = lim(w, -(fw - .062), fw - .062); let m = r.s, cm = 1e9; for (let j = 0; j < r.n; j++) { const wj = (j - (r.n - 1) / 2) * r.passo, q = lim(w + r.err - wj, -r.lim, r.lim), c = Math.abs(q - r.s) + 9 * Math.abs(w - wj - q); if (c < cm) { cm = c; m = q; } } if (this.stato !== 'gioco') m = 0;
    const d = m - r.s; r.s += lim(d * Math.min(1, dt * 14), -L.v * dt, L.v * dt);
  }
  // porta i piedi all'angolo t. Vero quando ci è arrivato
  porta(r, t, v, dt) { const q = t - r.th; r.th += lim(q, -v * dt, v * dt); return Math.abs(t - r.th) < .02; }
  // stecche tue che non hai in mano, quando giochi contro il computer: seguono piano la pallina e alzano i piedi se arriva da dietro
  aiuta(r, dt) { this.segui(r, AIUTO, dt); const b = this.b, d = (b.u - r.u) * r.sq; if (Math.abs(r.th) > Math.PI) r.th -= 2 * Math.PI * segno(r.th); if (d < 0 && d > -.17 && b.vu * r.sq > .25) { this.porta(r, r.sq * 1.35, 16, dt); r.lib = 0; } else this.pendola(r, dt); }
  // sceglie dove tirare: tra alcune traiettorie prende quella con più spazio tra gli omini avversari
  scegli(r, L) {
    const b = this.b, D = r.sq, avanti = r.n > 2, U = avanti ? D * fu : r.u + D * .5, W = avanti ? porta - R * 1.1 : .29; let m = 0, mg = -1; for (let k = 0; k < L.vede; k++) { const w = caso(-W, W); let g = 1; for (const q of this.st) { const f = (q.u - b.u) / (U - b.u); if (q.sq === D || f < .04 || f > 1) continue; const x = b.w + (w - b.w) * f; for (let j = 0; j < q.n; j++) g = Math.min(g, Math.abs(x - (j - (q.n - 1) / 2) * q.passo - q.s)); } if (g > mg) { mg = g; m = w; } }
    r.mira = m + (Math.random() + Math.random() - 1) * 2 * L.mira; r.U = U;
  }
  // avversario. Fasi: 0 guardia, 1 carica all'indietro, 2 tiro, 3 piedi alzati per far passare, 4 colpetto indietro, 5 giro completo per mettersi dietro la pallina, 6 pallina di fianco: alza i piedi e ci passa sopra
  computer(r, L, dt) {
    this.segui(r, L, dt); const b = this.b, D = r.sq, d = (b.u - r.u) * D, vd = b.vu * D; r.tf -= dt; r.lib = 0; let sotto = false; for (let j = 0; j < r.n; j++) if (Math.abs(b.w - (j - (r.n - 1) / 2) * r.passo - r.s) < LW + R * .55) sotto = true;
    if (r.fase !== 5 && Math.abs(r.th) > Math.PI) r.th -= 2 * Math.PI * segno(r.th); const gioco = this.stato === 'gioco' && b.y < .02;
    if (r.fase === 0) { this.porta(r, 0, 9, dt); if (gioco && r.tf < 0) { if (sotto && d > -.012 && d < .072 && Math.abs(vd) < 1.6) r.fase = 1; else if (!sotto && d > -.03 && d < .050 && Math.abs(vd) < .15 && Math.abs(b.vw) < .15 && this.arriva(r)) { r.fase = 6; r.t6 = 1.2; } else if (d < 0 && d > -.17 && vd > .12) r.fase = 3; else if (sotto && d < -.012 && d > -.075 && Math.abs(vd) < .3) r.fase = d > -.043 ? 5 : 4; } }
    else if (r.fase === 1) { if (this.porta(r, -D * .72, 9, dt)) { r.fase = 2; this.scegli(r, L); } }
    else if (r.fase === 2) { if (this.porta(r, D * 1.0, L.om, dt)) { r.fase = 0; r.tf = L.pausa * caso(.7, 1.3); } }
    else if (r.fase === 3) { this.porta(r, D * 1.35, 16, dt); if (d > .03 || d < -.20 || vd < .02) { r.fase = 0; r.tf = .1; } }
    else if (r.fase === 6) { this.porta(r, -D * 1.2, 9, dt); if ((r.t6 -= dt) < 0) { r.fase = 0; r.tf = .3; } else if (sotto && Math.cos(r.th) < .66) { r.fase = 2; this.scegli(r, L); } }
    else if (r.fase === 5) { if (this.porta(r, D * (2 * Math.PI - .80), 16, dt)) { r.th -= D * 2 * Math.PI; r.tp -= D * 2 * Math.PI; r.fase = 2; this.scegli(r, L); } }
    else if (this.porta(r, -D * .85, 5, dt)) { r.fase = 0; r.tf = L.pausa; }
  }
}

// ---------------------------------------------------------------- GRAFICA, MANI E MOUSE
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), ASSE = V(0, 0, 1), a = V(), dq = new T.Quaternion(), qi = new T.Quaternion(), nomi = { 1: 'Rossi', [-1]: 'Blu' };
export class Biliardino {
  // q = posto e maglia mobile, da arredi.js. io = { audio, di (messaggio), vibra, op, vr, vicino (vero quando ci si avvicina) }
  constructor(scene, q, io) {
    this.q = q; this.io = io; this.qui = false; this.caldo = 0; this.via = 99; this.detto = -1e6; this.saluto = false; this.t = 0; this.pc = null; this.h = [0, 1].map(() => ({ r: -1, vic: -1, q: new T.Quaternion(), off: 0, phi: 0, slip: 0, palla: false }));
    this.U = Array.from({ length: 9 }, () => new T.Vector4()); const mt = new T.MeshBasicMaterial({ vertexColors: true });
    // un solo disegno per stecche, omini e pallina: la scheda grafica gira e sposta ogni pezzo
    mt.onBeforeCompile = s => { s.uniforms.stecche = { value: this.U }; s.vertexShader = 'attribute float stecca;uniform vec4 stecche[9];\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 st=stecche[int(stecca+.5)];float sA=sin(st.w),cA=cos(st.w);transformed=vec3(transformed.x*cA-transformed.y*sA,transformed.x*sA+transformed.y*cA,transformed.z)+st.xyz;'); };
    this.m = new T.Mesh(q.geo, mt); this.m.name = 'stecche'; this.m.position.set(q.x, q.Y, q.z); scene.add(this.m);
    // punteggio sulle testate, leggibile da tutti e due i lati: rossi a sinistra, blu a destra (visti dai rossi)
    const k = document.createElement('canvas'); k.width = 256; k.height = 128; this.x = k.getContext('2d', { willReadFrequently: true }); this.tx = new T.CanvasTexture(k); this.tx.colorSpace = T.SRGBColorSpace; const p = [], uv = [], ix = [];
    for (const [e, u0] of [[-1, 0], [1, .5]]) for (const f of [1, -1]) { const b = p.length / 3, cx = e * (fu + .072), cz = f * .19; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(cx + f * i * .043, MIS.C + .0142, cz - f * j * .043); uv.push(u0 + (i + 1) / 4, (j + 1) / 2); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); this.n = new T.Mesh(g, new T.MeshBasicMaterial({ map: this.tx })); this.n.name = 'punti biliardino'; this.n.position.copy(this.m.position); scene.add(this.n);
    let tu = 0; const { audio } = io, dist = () => Math.max(.25, 1.25 - this.d * .35);
    this.campo = new Campo({
      colpo: (v, r) => { if (this.t - tu > .045) { tu = this.t; audio.palla(v * dist()); } this.h.forEach((h, i) => { if (h.r === r.i) io.vibra(i, Math.min(1, .2 + v * .3), 28); }); }, sponda: v => { if (this.t - tu > .045) { tu = this.t; audio.sponda(v * dist()); } }, ferma: () => io.di('Pallina ferma: si rimette al centro', 2.5), punti: () => this.scrivi(),
      gol: (sq, fine) => { const c = this.campo, io2 = !c.liv || sq === c.mia, P2 = c.punti; audio.buca(); this.scrivi(); for (let i = 0; i < 2; i++) if (this.h[i].r >= 0) io.vibra(i, .8, 160); if (fine) { audio.parla(io2 ? 'bil_vinto' : 'bil_perso', true); if (io2) audio.applausi(2.4); io.di(`Partita finita: ${sq > 0 ? 'vincono i rossi' : 'vincono i blu'} ${P2[sq]} a ${P2[-sq]}`, 5); } else { audio.parla(io2 ? 'gol' : 'gol_sub', true); io.di(`Gol! Rossi ${P2[1]}, blu ${P2[-1]}`, 3); } },
    }); this.scrivi(); this.posa3d();
  }
  scrivi() { const x = this.x, c = this.campo; [[1, '#c42a20'], [-1, '#1d4fb8']].forEach(([s, col], i) => { x.fillStyle = '#101214'; x.fillRect(i * 128, 0, 128, 128); x.fillStyle = col; x.beginPath(); x.roundRect(i * 128 + 8, 8, 112, 112, 18); x.fill(); x.fillStyle = '#fff'; x.font = '800 96px Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(c.punti[s], i * 128 + 64, 69); }); this.tx.needsUpdate = true; }
  posa3d() { const c = this.campo, b = c.b; c.st.forEach((r, i) => this.U[i].set(r.u, A, r.s, r.th)); this.U[8].set(b.u, F + R + b.y, b.w, 0); }
  manopola(i, out) { const r = this.campo.st[i], q = this.q; return out.set(q.x + r.u, q.Y + A, q.z + r.sq * MIS.man + r.s); }
  // manopola libera più vicina al punto p
  cerca(p, tol) { const q = this.q; let m = -1; for (const r of this.campo.st) { if (r.mano) continue; const D = Math.hypot(p.x - q.x - r.u, p.y - q.Y - A, Math.max(0, Math.abs((p.z - q.z - r.s) * r.sq - MIS.man) - .06)); if (D < tol) { tol = D; m = r.i; } } this.D = tol; return m; }
  prendi(r) { const c = this.campo, s = c.st[r]; s.mano = true; s.fase = 0; c.norma(s); c.mia = s.sq; if (this.caldo <= 0 && c.b.y <= 0 && c.stato === 'gioco' && !c.st.some(q => q.sq === s.sq && c.arriva(q))) c.servi(); this.caldo = 12; this.io.audio.presa(); }
  molla(i) { const h = this.h[i]; if (h.r >= 0) { const r = this.campo.st[h.r]; r.mano = false; r.lib = r.om; h.r = -1; } if (h.palla) { h.palla = false; const c = this.campo, b = c.b; if (Math.abs(b.u) < fu - R && Math.abs(b.w) < fw - R) { b.vu = lim(h.vx || 0, -2, 2); b.vw = lim(h.vz || 0, -2, 2); b.vy = 0; b.y = Math.max(0, b.y); c.stato = 'gioco'; c.ferma = 0; } else c.servi(); } }
  lascia() { this.molla(0); this.molla(1); this.su(); }
  // mano del visore. Vero se in questo fotogramma la mano serve al biliardino
  mano(i, k, dt) {
    const h = this.h[i], c = this.campo, q = this.q; h.vic = -1; if (!this.qui) { this.molla(i); return false; }
    if (h.palla) { if (!k.P) { this.molla(i); return true; } h.vx = k.v.x; h.vz = k.v.z; c.b.u = k.pw.x - q.x; c.b.w = k.pw.z - q.z; c.b.y = k.pw.y - .04 - q.Y - F - R; this.caldo = 12; return true; }
    if (h.r >= 0) {
      if (!k.P || k.pw.distanceTo(this.manopola(h.r, a)) > .45) { if (k.P) k.tieni = false; this.molla(i); return true; }
      dq.copy(k.qw).multiply(qi.copy(h.q).invert()); let g = 2 * Math.atan2(dq.z, dq.w); if (g > Math.PI) g -= 2 * Math.PI; if (g < -Math.PI) g += 2 * Math.PI; h.q.copy(k.qw); h.phi = lim(h.phi + g, -1.2, 1.2); this.caldo = 12;
      const vg = Math.abs(g) / Math.max(dt, .004), x = g * .8 * Math.min(1, vg / 10), t = vg < 3 ? h.slip * (1 - Math.exp(-dt * 7)) : 0; h.slip += x - t; c.muovi(h.r, g + x - t, k.pw.z - h.off); return true;          // un colpo di polso veloce fa girare la stecca di più, come quando la manopola scorre nella mano. Poi il giro in più si riassorbe: omini dritti = polso com'era quando hai afferrato
    }
    const tol = this.io.op.val('aiuto') * .75; h.vic = this.cerca(k.pw, tol); if (h.vic >= 0 && (k.Pg || (k.P && k.tieni && this.D < tol * .5))) { h.r = h.vic; h.vic = -1; h.q.copy(k.qw); h.off = k.pw.z - c.st[h.r].s; h.phi = 0; this.prendi(h.r); h.slip = c.st[h.r].th; this.io.vibra(i, .5, 45); return true; }
    if (k.Pg && c.stato === 'gioco' && a.set(q.x + c.b.u, q.Y + F + R, q.z + c.b.w).distanceTo(k.pw) < .085) { h.palla = true; c.stato = 'mano'; this.caldo = 12; this.io.audio.tic(); this.io.vibra(i, .4, 30); return true; }          // la pallina si può prendere con le dita e rimettere dove vuoi
    return false;
  }
  // mano disegnata sulla manopola: palmo verso l'interno, dita intorno, polso sopra e un po' indietro. W = centro del palmo
  posa(i, F1, P1, W, sc = 1) { const r = this.h[i].r; if (r < 0) return false; return this.impugna(r, i, this.h[i].phi, F1, P1, W, sc); }
  impugna(r, i, phi, F1, P1, W, sc) { const l = this.campo.st[r].sq; F1.set(0, -.80, -.60 * l).applyAxisAngle(ASSE, phi); P1.set(i ? -l : l, 0, 0).applyAxisAngle(ASSE, phi); this.manopola(r, W).addScaledVector(P1, -.030 * sc).addScaledVector(F1, -.012 * sc); return true; }
  // mouse: la stecca puntata dal raggio, dalla parte di chi guarda
  punta(o, d) { const q = this.q, t = (q.Y + A - o.y) / d.y; if (!this.qui || !(t > 0) || t > 2.4) return -1; const u = o.x + d.x * t - q.x, w = o.z + d.z * t - q.z; if (Math.abs(u) > .60 || Math.abs(w) > .88) return -1; const l = segno(o.z - q.z); let m = -1, mx = .16; for (const r of this.campo.st) if (r.sq === l && Math.abs(r.u - u) < mx) { mx = Math.abs(r.u - u); m = r.i; } return m; }
  scegli() { const c = this.campo; let m = -1, mx = 9; for (const r of c.st) { if (r.sq !== this.pc.l) continue; const D = Math.abs(r.u - c.b.u) - (r.i === this.pc.r ? .05 : 0); if (D < mx) { mx = D; m = r.i; } } return m; }
  // tasto sinistro: la stecca puntata. Tasto destro: sempre quella più vicina alla pallina
  giu(tasto, o, d) { if (this.pc) return true; const r = this.punta(o, d); if (r < 0) return false; this.pc = { r, auto: tasto === 2, l: segno(o.z - this.q.z), phi: 0 }; if (this.pc.auto) this.pc.r = this.scegli(); this.prendi(this.pc.r); return true; }
  muovi(mx, my) { const p = this.pc, r = this.campo.st[p.r]; this.caldo = 12; p.phi = lim(p.phi + mx * .006 * p.l, -.9, .9); this.campo.muovi(p.r, mx * .017 * p.l, r.s + my * .0013 * p.l); this.campo.norma(r); p.t = 0; }
  su() { if (!this.pc) return; const r = this.campo.st[this.pc.r]; r.mano = false; r.lib = r.om; this.pc = null; }
  aggiorna(dt, testa, attivo) {
    const q = this.q; this.d = Math.hypot(testa.x - q.x, testa.z - q.z); const qui = this.d < 2.6 && Math.abs(testa.y - q.Y - 1.2) < 1.35, c = this.campo; if (!qui) { if (this.qui) { this.lascia(); this.qui = false; this.io.vicino(false); } if ((this.via += dt) > 60 && c.punti[1] + c.punti[-1]) c.azzera(); return; }
    if (!this.qui) { this.qui = this.saluto = true; this.io.vicino(true); } this.via = 0; if (!attivo) return; this.t += dt;
    if (this.d < 1.7 && this.saluto && !this.dito) { this.saluto = false; const vr = this.io.vr(), o = performance.now(); if (o - this.detto > 9e4) { this.detto = o; this.io.audio.parla(vr ? 'bil_ciao' : 'bil_ciao_pc'); } this.io.di(vr ? 'Biliardino: afferra una manopola, gira il polso e falla scorrere' : 'Biliardino: tieni premuto il mouse su una stecca. Destra e sinistra la gira, avanti e indietro la fa scorrere', 7); }
    if (this.pc?.auto) { const m = this.scegli(); if (m !== this.pc.r) { const r = c.st[this.pc.r]; r.mano = false; r.lib = r.om; c.st[m].mano = true; c.st[m].fase = 0; this.pc.r = m; this.pc.phi = 0; } }
    if (this.pc && (this.pc.t = (this.pc.t || 0) + dt) > .15) { const r = c.st[this.pc.r]; r.th *= Math.exp(-dt * 4); this.pc.phi *= Math.exp(-dt * 4); }          // mouse fermo: gli omini tornano dritti
    // l'avversario gioca solo finché giochi tu: dopo 12 secondi senza mani sulle stecche si ferma
    if (this.h.some(h => h.r >= 0) || this.pc) this.caldo = 12; else this.caldo = Math.max(0, this.caldo - dt); c.liv = this.caldo > 0 ? this.io.op.val('bil') : 0; c.gioca = this.caldo > 0; c.passo(dt); this.posa3d();
  }
}
