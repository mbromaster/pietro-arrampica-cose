// SCHERMO della parete a 40 gradi: elenco dei blocchi, prese cerchiate, preferiti, creazione
import * as T from '../lib/three.module.min.js?v=151';
import { MURO } from './muro40.js?v=151';
import { GRADI } from './carriera.js?v=151';
const W = 720, H = 1100, V = (x, y, z) => new T.Vector3(x, y, z), COL = ['#19c24a', '#2f7bff', '#ff2a22'], LET = 'ABCDEFGHIJK';
const PRESA = new Map(MURO.prese.map(h => [h[0] + '_' + h[1], h]));
export class Schermo40 {
  constructor(scene, car, az) {
    this.car = car; this.az = az; this.c = document.createElement('canvas'); this.c.width = W; this.c.height = H; this.x = this.c.getContext('2d', { willReadFrequently: true }); this.t = new T.CanvasTexture(this.c); this.t.colorSpace = T.SRGBColorSpace; this.t.anisotropy = 4; this.t.minFilter = T.LinearFilter; this.t.generateMipmaps = false;
    const n = V(-.42, .10, -.9).normalize(), x = V(0, 1, 0).cross(n).normalize(), y = n.clone().cross(x), p = V(3.42, 1.62, 4.62), M = new T.Matrix4().makeBasis(x, y, n); this.mesh = new T.Mesh(new T.PlaneGeometry(.64, .978), new T.MeshBasicMaterial({ map: this.t })); this.mesh.quaternion.setFromRotationMatrix(M); this.mesh.position.copy(p).addScaledVector(n, .022);
    const nero = new T.MeshPhongMaterial({ color: '#17191b', shininess: 30 }), sc = new T.Mesh(new T.BoxGeometry(.70, 1.04, .04), nero), pal = new T.Mesh(new T.CylinderGeometry(.03, .03, 1.0, 12), nero), ba = new T.Mesh(new T.CylinderGeometry(.22, .24, .03, 24), nero); sc.quaternion.copy(this.mesh.quaternion); sc.position.copy(p); pal.position.copy(p).addScaledVector(n, -.04).setY(.72); ba.position.set(pal.position.x, .335, pal.position.z); scene.add(this.mesh, sc, pal, ba); this.mesh.updateMatrixWorld();
    this.ray = new T.Raycaster(); this.pag = 'inizio'; this.zone = []; this.su = -1; this.filtro = -1; this.gruppo = 0; this.riga = 0; this.sel = null; this.nuovo = null; this.dis = true; car.asc.push(() => this.dis = true);
  }
  get tutti() { return [...MURO.blocchi, ...this.car.d.miei]; }
  elenco() { const d = this.car.d; return this.tutti.filter(b => (this.filtro < 0 || b.g === this.filtro) && [true, !d.muro[b.id], !!d.muro[b.id], d.preferiti.includes(b.id), b.id[0] === 'u'][this.gruppo]).sort((a, b) => a.g - b.g); }
  punta(o, d) { this.ray.set(o, d); const h = this.ray.intersectObject(this.mesh)[0]; if (!h || h.distance > 4.2 || h.face.normal.clone().applyQuaternion(this.mesh.quaternion).dot(d) > 0) return null; h.px = h.uv.x * W; h.py = (1 - h.uv.y) * H; h.zona = this.zone.findIndex(z => h.px >= z[0] && h.px <= z[0] + z[2] && h.py >= z[1] && h.py <= z[1] + z[3]); return h; }
  evidenzia(i) { if (i !== this.su) { this.su = i; this.dis = true; } }
  premi(h) { const z = this.zone[h.zona]; if (z) { z[4](h); this.dis = true; return true; } return false; }
  scorri(v) { if (this.pag !== 'lista') return; const n = this.elenco().length; this.riga = Math.max(0, Math.min(Math.max(0, n - 7), this.riga + v)); this.dis = true; }
  apri(b) { this.sel = b; this.pag = 'blocco'; this.az.accendi(b); this.dis = true; }
  passo(v) { const l = this.elenco(), i = l.findIndex(b => b.id === this.sel?.id); if (l.length) this.apri(l[(i + v + l.length) % l.length]); }
  aggiorna() { if (this.dis) { this.dis = false; this.disegna(); } }
  // ---- disegno
  tx(s, c, t, px, py, al = 'left', w = 400, mx) { const x = this.x; x.font = `${w} ${s}px Arial,sans-serif`; x.fillStyle = c; x.textAlign = al; x.textBaseline = 'middle'; x.fillText(t, px, py, mx); }
  bt(bx, by, bw, bh, t, fn, o = {}) { const x = this.x, i = this.zone.length, h = this.su === i; x.fillStyle = o.on ? '#f2c20c' : h ? '#4b5357' : o.c || '#2c3235'; x.beginPath(); x.roundRect(bx, by, bw, bh, 14); x.fill(); if (h) { x.lineWidth = 4; x.strokeStyle = '#fff'; x.stroke(); } if (t) this.tx(o.s || 28, o.on ? '#15171a' : '#f4f4f0', t, bx + bw / 2, by + bh / 2 + 1, 'center', 700, bw - 16); this.zone.push([bx, by, bw, bh, fn]); }
  tavola(px, py, larg, p, tocca) {
    const x = this.x, sc = larg / 12.2, alt = sc * 19.4 * .82, X = c => px + sc * (1.1 + c), Y = r => py + alt - sc * .82 * (r + .75); x.fillStyle = '#d2ab72'; x.beginPath(); x.roundRect(px, py, larg, alt, 12); x.fill(); x.fillStyle = 'rgba(90,55,20,.10)'; for (let i = 0; i < 9; i++) x.fillRect(px, py + i * alt / 9, larg, alt / 40);
    for (let c = 0; c < 11; c++) this.tx(15, '#4a3012', LET[c], X(c), py + 13, 'center', 700); for (let r = 1; r <= 18; r++) this.tx(14, '#4a3012', r, px + 13, Y(r), 'center', 700);
    for (const [c, r, tipo, k, rot, col] of MURO.prese) { const s = sc * .30 * k; x.save(); x.translate(X(c), Y(r)); x.rotate(-rot); x.fillStyle = r ? col === 'nero' ? '#25272a' : '#f3f1ea' : '#e8b80c'; x.beginPath(); if (tipo === 'pinza') x.ellipse(0, 0, s * .62, s * 1.15, 0, 0, 7); else if (tipo === 'tacca' || tipo === 'piede') x.ellipse(0, 0, s * 1.1, s * .5, 0, 0, 7); else x.ellipse(0, 0, s * 1.1, s * .85, 0, 0, 7); x.fill(); x.restore(); }
    for (const [c, r, ru] of p || []) { x.lineWidth = 5; x.strokeStyle = COL[ru]; x.beginPath(); x.arc(X(c), Y(r), sc * .5, 0, 7); x.stroke(); }
    if (tocca) this.zone.push([px, py, larg, alt, h => { let m = null, mv = sc * .6; for (const q of MURO.prese) { if (!q[1]) continue; const d = Math.hypot(X(q[0]) - h.px, Y(q[1]) - h.py); if (d < mv) { mv = d; m = q; } } if (m) tocca(m); }]); return alt;
  }
  disegna() {
    const x = this.x, d = this.car.d; this.zone = []; x.fillStyle = '#141617'; x.fillRect(0, 0, W, H);
    if (this.pag === 'inizio') {
      x.fillStyle = '#1b6b63'; x.fillRect(0, 0, W, 300); x.strokeStyle = '#efece4'; x.lineWidth = 26; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(210, 220); x.lineTo(300, 80); x.lineTo(372, 170); x.lineTo(510, 60); x.stroke(); this.tx(74, '#fff', 'Parete 40°', W / 2, 385, 'center', 800); this.tx(29, '#c4c8c5', 'Scegli un blocco: le prese si accendono', W / 2, 460, 'center'); this.tx(29, '#c4c8c5', 'anche sulla parete.', W / 2, 500, 'center');
      this.bt(110, 570, 500, 130, 'Apri i blocchi', () => { this.pag = 'lista'; }, { on: true, s: 46 }); [['partenza', 0], ['intermedie', 1], ['arrivo', 2]].forEach(([t, i]) => { x.lineWidth = 7; x.strokeStyle = COL[i]; x.beginPath(); x.arc(150 + i * 200, 800, 24, 0, 7); x.stroke(); this.tx(26, '#e8e8e4', t, 150 + i * 200, 856, 'center'); }); const f = MURO.blocchi.filter(b => d.muro[b.id]).length; this.tx(30, '#e8e8e4', `Saliti ${f} su ${MURO.blocchi.length}`, W / 2, 960, 'center', 700); this.tx(25, '#a9aeaa', 'Piedi: prese del blocco e appoggi gialli in basso', W / 2, 1010, 'center');
    } else if (this.pag === 'lista') {
      this.tx(40, '#fff', 'Blocchi', 34, 52, 'left', 800); this.bt(470, 20, 216, 62, '+ Crea', () => { this.nuovo = { p: [], g: 6 }; this.pag = 'crea'; }, { c: '#1b6b63' });
      ['Tutti', 'Da salire', 'Saliti', 'Preferiti', 'Miei'].forEach((t, i) => this.bt(20 + i * 137, 104, 131, 56, t, () => { this.gruppo = i; this.riga = 0; }, { on: this.gruppo === i, s: 23 }));
      this.bt(20, 176, 90, 64, '−', () => { this.filtro = this.filtro < 0 ? 18 : this.filtro === 4 ? -1 : this.filtro - 1; this.riga = 0; }, { s: 40 }); x.fillStyle = '#202426'; x.fillRect(118, 176, 484, 64); this.tx(28, '#fff', this.filtro < 0 ? 'Tutti i gradi' : `Grado ${GRADI[this.filtro]}`, 360, 209, 'center', 700); this.bt(610, 176, 90, 64, '+', () => { this.filtro = this.filtro < 0 ? 4 : this.filtro === 18 ? -1 : this.filtro + 1; this.riga = 0; }, { s: 40 });
      const l = this.elenco(); this.riga = Math.max(0, Math.min(this.riga, l.length - 7)); if (!l.length) this.tx(28, '#c4c8c5', this.gruppo === 4 ? 'Non hai ancora creato blocchi.' : 'Nessun blocco con questo filtro.', W / 2, 420, 'center');
      l.slice(this.riga, this.riga + 7).forEach((b, i) => { const y = 260 + i * 98; this.bt(20, y, 680, 88, '', () => this.apri(b), { c: this.sel?.id === b.id ? '#3a4a47' : '#212527' }); this.tx(34, '#f2c20c', GRADI[b.g], 48, y + 45, 'left', 800); this.tx(32, '#fff', b.nome, 168, y + 45, 'left', 600, 390); if (d.preferiti.includes(b.id)) this.tx(34, '#ff6a5e', '♥', 604, y + 46, 'center'); if (d.muro[b.id]) this.tx(36, '#35d46a', '✓', 660, y + 46, 'center', 800); });
      this.bt(20, 964, 220, 74, '▲ Su', () => this.scorri(-5)); this.bt(250, 964, 220, 74, '▼ Giù', () => this.scorri(5)); this.bt(480, 964, 220, 74, 'Chiudi', () => { this.pag = 'inizio'; }); this.tx(24, '#a9aeaa', `${l.length ? this.riga + 1 : 0}-${Math.min(l.length, this.riga + 7)} di ${l.length}`, W / 2, 1068, 'center');
    } else if (this.pag === 'blocco') {
      const b = this.sel, f = d.preferiti.includes(b.id); this.tx(42, '#fff', b.nome, W / 2, 44, 'center', 800, 660); this.tx(28, '#c4c8c5', `${GRADI[b.g]} · ${d.muro[b.id] ? `salito ${d.muro[b.id]} ${d.muro[b.id] === 1 ? 'volta' : 'volte'}` : 'da salire'}`, W / 2, 92, 'center'); const a = this.tavola(54, 122, 612, b.p);
      const y = 138 + a; this.bt(20, y, 130, 72, '◀', () => this.passo(-1), { s: 36 }); this.bt(160, y, 196, 72, f ? '♥ Tolgo' : '♡ Preferito', () => this.car.preferito(b.id), { s: 25 }); this.bt(366, y, 194, 72, this.az.accesa()?.id === b.id ? 'Spegni' : 'Accendi', () => this.az.accendi(this.az.accesa()?.id === b.id ? null : b), { on: this.az.accesa()?.id === b.id, s: 27 }); this.bt(570, y, 130, 72, '▶', () => this.passo(1), { s: 36 });
      const mio = b.id[0] === 'u'; this.bt(20, y + 84, mio ? 335 : 680, 66, 'Torna all’elenco', () => { this.pag = 'lista'; }); if (mio) this.bt(365, y + 84, 335, 66, 'Elimina', () => { d.miei = d.miei.filter(q => q.id !== b.id); this.az.accendi(null); this.pag = 'lista'; this.car.cambia(); }, { c: '#7a2a24' });
    } else {
      const n = this.nuovo, par = n.p.filter(q => q[2] === 0).length, arr = n.p.filter(q => q[2] === 2).length, ok = par === 2 && arr === 1 && n.p.length >= 4; this.tx(38, '#fff', 'Nuovo blocco', W / 2, 40, 'center', 800); this.tx(23, '#c4c8c5', 'Tocca una presa: verde, blu, rossa, spenta', W / 2, 84, 'center');
      const a = this.tavola(54, 112, 612, n.p, q => { const i = n.p.findIndex(z => z[0] === q[0] && z[1] === q[1]); if (i < 0) n.p.push([q[0], q[1], par < 2 ? 0 : 1]); else if (n.p[i][2] === 2) n.p.splice(i, 1); else n.p[i][2]++; }), y = 124 + a;
      this.tx(23, ok ? '#35d46a' : '#f2c20c', ok ? 'Pronto da salvare' : `Servono 2 verdi, 1 rossa e almeno 4 prese (ora ${par} · ${arr} · ${n.p.length})`, W / 2, y + 12, 'center', 700, 680);
      this.bt(20, y + 34, 90, 66, '−', () => { n.g = Math.max(4, n.g - 1); }, { s: 38 }); this.tx(32, '#fff', GRADI[n.g], 165, y + 68, 'center', 800); this.bt(220, y + 34, 90, 66, '+', () => { n.g = Math.min(18, n.g + 1); }, { s: 38 }); this.bt(330, y + 34, 175, 66, 'Annulla', () => { this.pag = 'lista'; }); this.bt(515, y + 34, 185, 66, 'Salva', () => { if (!ok) return; const num = 1 + Math.max(0, ...d.miei.map(q => parseInt(q.id.slice(1)) || 0)), b = { id: 'u' + num, nome: `Mio blocco ${num}`, g: n.g, p: n.p }; d.miei.push(b); this.car.cambia(); this.apri(b); }, { on: ok });
    }
    this.t.needsUpdate = true;
  }
}
