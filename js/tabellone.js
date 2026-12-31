// TABELLONE di gara (si usa puntandolo), orologio sulla parete e orologio al polso
import * as T from '../lib/three.module.min.js?v=151';
const W = 1200, H = 800;
export const mmss = t => { t = Math.max(0, Math.ceil(t)); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = String(t % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`; };
const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.minFilter = T.LinearFilter; t.generateMipmaps = false; return { c, x: c.getContext('2d', { willReadFrequently: true }), t }; };
export class Tabellone {
  constructor(scene) {
    const k = tela(W, H); this.c = k.c; this.x = k.x; this.t = k.t; this.t.anisotropy = 4; this.g = new T.Group(); this.mesh = new T.Mesh(new T.PlaneGeometry(1.5, 1), new T.MeshBasicMaterial({ map: this.t })); this.mesh.position.set(0, 1.5, .026); const nero = new T.MeshPhongMaterial({ color: '#17191b', shininess: 30 }), sc = new T.Mesh(new T.BoxGeometry(1.58, 1.08, .045), nero), p1 = new T.Mesh(new T.BoxGeometry(.06, 1.0, .05), nero), p2 = p1.clone(), b1 = new T.Mesh(new T.BoxGeometry(.08, .03, .5), nero), b2 = b1.clone(); sc.position.y = 1.5; p1.position.set(-.55, .5, -.01); p2.position.set(.55, .5, -.01); b1.position.set(-.55, .015, 0); b2.position.set(.55, .015, 0); this.g.add(this.mesh, sc, p1, p2, b1, b2); this.g.visible = false; scene.add(this.g);
    this.ray = new T.Raycaster(); this.zone = []; this.su = -1; this.dis = false; this.d = null;
    // orologio appeso alla parete vicino al blocco
    const o = tela(384, 128); this.o = o; this.oro = new T.Mesh(new T.PlaneGeometry(.60, .20), new T.MeshBasicMaterial({ map: o.t })); this.oro.visible = false; scene.add(this.oro); this.oT = '';
    // orologio al polso, solo nel visore
    const p = tela(256, 96); this.p = p; this.polso = new T.Mesh(new T.PlaneGeometry(.062, .0233), new T.MeshBasicMaterial({ map: p.t, side: T.DoubleSide })); this.polso.visible = false; scene.add(this.polso);
  }
  metti(pos, yaw) { this.g.position.copy(pos); this.g.rotation.y = yaw; this.g.visible = true; this.g.updateMatrixWorld(true); }
  via() { this.g.visible = this.oro.visible = this.polso.visible = false; }
  appendi(P, n, su) { const x = su.clone().cross(n).normalize(); this.oro.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, su, n)); this.oro.position.copy(P).addScaledVector(n, .05); this.oro.visible = true; }
  // tempo grande: bianco, giallo nell'ultimo minuto, rosso negli ultimi 10 secondi
  passo(v) { if (v !== this.ve) { this.ve = v; this.oT = ''; this.dis = true; } }          // velocità del tempo scelta nel cruscotto
  tempo(t, testo) { const s = testo || mmss(t); if (s === this.oT) return; this.oT = s; const col = testo ? '#ffd84a' : t <= 10 ? '#ff5a4a' : t <= 60 ? '#ffd84a' : '#f4f4ef'; for (const [k, w, h, f] of [[this.o, 384, 128, 104], [this.p, 256, 96, 76]]) { const x = k.x; x.fillStyle = '#0d0f10'; x.fillRect(0, 0, w, h); x.font = `700 ${testo ? f * .55 : f}px "Arial Narrow",Arial,sans-serif`; x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; if (this.ve) { const q = h * .30; x.fillText(s, (w - q * 1.5) / 2, h / 2 + 5, w - 24 - q * 1.5); x.font = `700 ${q}px Arial,sans-serif`; x.fillStyle = '#7fd6c8'; x.fillText(this.ve, w - q * .95, h / 2 + 5, q * 1.7); } else x.fillText(s, w / 2, h / 2 + 5, w - 16); k.t.needsUpdate = true; } this.col = col; this.dis = true; }
  punta(o, d) { if (!this.g.visible) return null; this.ray.set(o, d); const h = this.ray.intersectObject(this.mesh)[0]; if (!h || h.distance > 5 || h.face.normal.clone().transformDirection(this.mesh.matrixWorld).dot(d) > 0) return null; h.px = h.uv.x * W; h.py = (1 - h.uv.y) * H; h.zona = this.zone.findIndex(z => h.px >= z[0] && h.px <= z[0] + z[2] && h.py >= z[1] && h.py <= z[1] + z[3]); return h; }
  evidenzia(i) { if (i !== this.su) { this.su = i; this.dis = true; } }
  premi(h) { const z = this.zone[h.zona]; if (z) { z[4](h); this.dis = true; return true; } return false; }
  scorri() {}
  mostra(d) { this.d = d; this.dis = true; }
  aggiorna() { if (this.dis && this.g.visible) { this.dis = false; this.disegna(); } }
  tx(s, c, t, px, py, al = 'left', w = 400, mx) { const x = this.x; x.font = `${w} ${s}px Arial,sans-serif`; x.fillStyle = c; x.textAlign = al; x.textBaseline = 'middle'; x.fillText(t, px, py, mx); }
  bt(bx, by, bw, bh, t, fn, o = {}) { const x = this.x, i = this.zone.length, h = this.su === i; x.fillStyle = o.on ? '#f2c20c' : h ? '#4b5357' : '#2c3235'; x.beginPath(); x.roundRect(bx, by, bw, bh, 14); x.fill(); if (h) { x.lineWidth = 4; x.strokeStyle = '#fff'; x.stroke(); } this.tx(o.s || 30, o.on ? '#15171a' : '#f4f4f0', t, bx + bw / 2, by + bh / 2 + 1, 'center', 700, bw - 16); this.zone.push([bx, by, bw, bh, fn]); }
  // caselle dei blocchi: T = top, Z = zona, con i tentativi
  caselle(e, n, px, py, l, att = -1) { for (let i = 0; i < n; i++) { const q = e?.[i], x = this.x, bx = px + i * (l + 8), t = q?.top, z = q?.zona; x.fillStyle = t ? '#1f8a4c' : z ? '#b88a0b' : q ? '#4a2c2a' : '#23282b'; x.beginPath(); x.roundRect(bx, py, l, l * 1.05, 9); x.fill(); if (i === att) { x.lineWidth = 4; x.strokeStyle = '#fff'; x.stroke(); } this.tx(l * .26, '#dfe3e0', `${i + 1}`, bx + l * .5, py + l * .22, 'center'); this.tx(l * .36, '#fff', t ? `T${t}` : z ? `Z${z}` : q ? '–' : '', bx + l / 2, py + l * .66, 'center', 700); } }
  disegna() {
    const x = this.x, d = this.d; this.zone = []; x.fillStyle = '#141617'; x.fillRect(0, 0, W, H); if (!d) { this.t.needsUpdate = true; return; }
    x.fillStyle = '#1b6b63'; x.fillRect(0, 0, W, 116); this.tx(44, '#fff', d.titolo, 36, 44, 'left', 800, 800); this.tx(29, '#d6ebe7', d.sotto || '', 36, 88, 'left', 400, 800); if (d.ora) { this.tx(78, this.col || '#fff', this.oT, W - 36, 60, 'right', 700); const l = this.x.measureText(this.oT).width; if (this.ve) this.tx(36, '#9ff0e3', this.ve, W - 56 - l, 64, 'right', 700); } else if (this.ve) this.tx(36, '#9ff0e3', `tempo ${this.ve}`, W - 36, 60, 'right', 700);
    let y = 146; if (d.testo) for (const t of d.testo) { this.tx(29, '#e9eae6', t, 36, y + 10, 'left', 400, W - 72); y += 42; }
    if (d.caselle) { const l = Math.min(92, (W - 72) / d.caselle.n - 8); y += 6; this.caselle(d.caselle.e, d.caselle.n, 36, y, l, d.caselle.att); if (d.punti !== undefined) this.tx(60, '#fff', `${d.punti.toFixed(1).replace('.', ',')}`, W - 36, y + l * .42, 'right', 800), this.tx(24, '#a9aeaa', 'punti', W - 36, y + l * .92, 'right'); y += l * 1.05 + 26; }
    if (d.righe) { const yb = H - 118, n = Math.min(d.righe.length, Math.floor((yb - y) / 43)); d.righe.slice(0, n).forEach((r, i) => { const yy = y + i * 43; if (r.io) { x.fillStyle = '#6b5608'; x.fillRect(24, yy - 2, W - 48, 41); } else if (r.linea) { x.fillStyle = '#f2c20c'; x.fillRect(24, yy - 5, W - 48, 3); } this.tx(28, '#c4c8c5', r.pos, 84, yy + 19, 'right', 700); this.tx(28, '#fff', r.nome, 112, yy + 19, 'left', r.io ? 800 : 400, 470); this.tx(25, '#a9d9b9', r.top, 690, yy + 19, 'center'); this.tx(25, '#e4cf8a', r.zone, 850, yy + 19, 'center'); this.tx(30, '#fff', r.punti, W - 48, yy + 19, 'right', 700); }); }
    const B = d.bottoni || []; const bw = (W - 72 - (B.length - 1) * 14) / Math.max(1, B.length); B.forEach(([t, fn, on], i) => this.bt(36 + i * (bw + 14), H - 98, bw, 72, t, fn, { on })); this.t.needsUpdate = true;
  }
}
