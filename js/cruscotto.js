// CRUSCOTTO: opzioni condivise tra la pagina web e il pannello nel visore.
import * as T from '../lib/three.module.min.js?v=7';
import { NOMI } from './carriera.js?v=7';
import { ALLESTIMENTI } from './allestimenti.js?v=7';
import { BLOCCHI, COLORI } from './mondo.js?v=7';
import { PELLI, MAGLIE } from './corpo.js?v=7';
export const OPZ = [
  { id: 'allest', nome: 'Allestimento', v: ALLESTIMENTI.map((a, i) => [`${i + 1}`, i]), titoli: ALLESTIMENTI.map(a => a.nome), def: 0 },
  { id: 'ris', nome: 'Risoluzione', v: [['Molto bassa', .6], ['Bassa', .8], ['Media', 1], ['Alta', 1.2], ['Massima', 1.4]], def: 2, nota: 'cambia al prossimo ingresso in VR' },
  { id: 'bordi', nome: 'Nitidezza ai bordi', v: [['Leggera', 1], ['Media', .6], ['Piena', 0]], def: 1 },
  { id: 'hz', nome: 'Fluidità', v: [['72 fps', 72], ['90 fps', 90]], def: 0 },
  { id: 'fps', nome: 'Contatore fps', v: [['Nascosto', 0], ['Visibile', 1]], def: 0 },
  { id: 'comfort', nome: 'Protezione nausea', v: [['Alta', 2], ['Media', 1], ['Bassa', 0]], def: 1 },
  { id: 'rot', nome: 'Rotazione a scatti', v: [['30°', 30], ['45°', 45]], def: 0 },
  { id: 'fatica', nome: 'Fatica', v: [['Leggera', .6], ['Normale', 1], ['Dura', 1.5]], def: 1 },
  { id: 'piedi', nome: 'Piedi (allenatore)', v: [['Automatici + ordini', 0], ['Solo ordini', 1]], def: 0 },
  { id: 'bar', nome: 'Angolo bar', v: [['Birra', 0], ['Aranciata', 1]], def: 0 },
  { id: 'crescita', nome: 'Crescita', pag: 'carriera', v: [['Equilibrata', 0], ['Veloce', 1], ['Realistica', 2]], def: 0 },
  { id: 'suoni', nome: 'Suoni', v: [['Spenti', 0], ['Bassi', .4], ['Alti', .9]], def: 2 },
  { id: 'voce', nome: 'Voce', v: [['Spenta', 0], ['Accesa', 1]], def: 1 },
  { id: 'atleta', nome: 'Atleta', v: [['Pietro', 0], ['Donna', 1]], def: 0 },
  { id: 'pelle', nome: 'Pelle', v: PELLI.map((c, i) => [`Pelle ${i + 1}`, i]), col: PELLI, def: 1 },
  { id: 'maglia', nome: 'Maglia', v: MAGLIE.map((c, i) => [i ? `Maglia ${i + 1}` : 'Maglia della squadra', i]), col: MAGLIE, def: 0 },
];
const K = 'pietro-arrampica-cose-opzioni';
export class Opzioni {
  constructor() { this.i = {}; let s = {}; try { s = JSON.parse(localStorage.getItem(K)) || {}; } catch {} for (const o of OPZ) this.i[o.id] = Number.isInteger(s[o.id]) && o.v[s[o.id]] ? s[o.id] : o.def; this.asc = []; }
  val(id) { return OPZ.find(o => o.id === id).v[this.i[id]][1]; }
  metti(id, i) { this.i[id] = i; try { localStorage.setItem(K, JSON.stringify(this.i)); } catch {} this.asc.forEach(f => f(id)); }
}
// versione per la pagina web
export function cruscottoWeb(el, op) {
  const dis = () => { el.textContent = ''; for (const o of OPZ) {
    const f = document.createElement('fieldset'), l = document.createElement('legend'); l.textContent = o.nome; f.append(l); const r = document.createElement('div'); r.className = 'scelte'; f.append(r);
    o.v.forEach(([t], i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', op.i[o.id] === i); if (o.col) { b.className = 'tinta'; b.style.background = o.col[i]; b.setAttribute('aria-label', t); } else b.textContent = o.titoli ? `${t} · ${o.titoli[i]}` : t; b.onclick = () => op.metti(o.id, i); r.append(b); }); el.append(f); } };
  dis(); op.asc.push(() => el.querySelectorAll('fieldset').forEach((f, k) => f.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', op.i[OPZ[k].id] === i))));
}
// sezione carriera della pagina web
export function carrieraWeb(el, car, op, dormi) {
  const dis = () => { const d = car.d; el.querySelector('.livello').textContent = car.grado(); el.querySelector('.giorno').textContent = `Giorno ${d.giorno} · campus: ${d.sedute} sedute · parete 40°: ${Object.keys(d.muro).length} blocchi · sala: ${Object.keys(d.sala).length} blocchi`; const b = el.querySelector('.barre'); b.textContent = ''; for (const [n, v] of [...['dita', 'potenza', 'resistenza'].map(k => [NOMI[k], d[k]]), ...(car.modo === 2 ? [['Stanchezza', d.stanchezza]] : [])]) { const l = document.createElement('label'), m = document.createElement('meter'), o = document.createElement('output'); m.max = 100; m.value = v; o.textContent = Math.round(v); l.append(n, m, o); b.append(l); } el.querySelector('#dormi').hidden = car.modo !== 2; };
  car.asc.push(dis); op.asc.push(dis); dis(); const st = el.querySelector('.esito'), di = t => st.textContent = t;
  el.querySelector('#dormi').onclick = dormi; el.querySelector('#esporta').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([car.esporta()], { type: 'application/json' })); a.download = 'pietro-carriera.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); di('File salvato tra i download.'); };
  const f = el.querySelector('#fileImporta'); el.querySelector('#importa').onclick = () => f.click(); f.onchange = async () => { try { car.importa(await f.files[0].text()); di('Progressi caricati.'); } catch { di('Questo file non contiene progressi validi.'); } f.value = ''; };
  let conf = 0; const az = el.querySelector('#azzera'); az.onclick = () => { if (Date.now() - conf < 5000) { car.azzera(); az.textContent = 'Azzera'; di('Progressi azzerati.'); conf = 0; } else { conf = Date.now(); az.textContent = 'Confermi? Premi ancora'; setTimeout(() => az.textContent = 'Azzera', 5000); } };
}
// versione nel visore: un pannello disegnato
const W = 1280, H = 1252;
export class Pannello {
  constructor(op, azioni, vai, car) {
    this.car = car; this.pag = ''; car.asc.push(() => this.mesh?.visible && this.disegna()); this.vai = vai; this.op = op; this.az = azioni; this.c = document.createElement('canvas'); this.c.width = W; this.c.height = H; this.x = this.c.getContext('2d'); this.t = new T.CanvasTexture(this.c); this.t.colorSpace = T.SRGBColorSpace; this.t.generateMipmaps = false; this.t.minFilter = T.LinearFilter;
    this.mesh = new T.Mesh(new T.PlaneGeometry(1.28, 1.252), new T.MeshBasicMaterial({ map: this.t, transparent: true, depthTest: false })); this.mesh.renderOrder = 50; this.mesh.visible = false; this.zone = []; this.su = -1; op.asc.push(() => this.mesh.visible && this.disegna()); this.ray = new T.Raycaster();
  }
  disegna() {
    const x = this.x; this.zone = []; x.clearRect(0, 0, W, H); x.fillStyle = 'rgba(20,22,23,.97)'; x.beginPath(); x.roundRect(0, 0, W, H, 34); x.fill(); x.textBaseline = 'middle';
    const f = (s, w = 400) => x.font = `${w} ${s}px Arial,sans-serif`; f(44, 700); x.fillStyle = '#fff'; x.textAlign = 'left'; x.fillText(this.pag ? 'Carriera di Pietro' : 'Cruscotto', 44, 58);
    const bot = (bx, by, bw, bh, t, on, fn, col) => { const i = this.zone.length, h = this.su === i; x.fillStyle = col || (on ? '#f2c20c' : h ? '#4d5458' : '#30363a'); x.beginPath(); x.roundRect(bx, by, bw, bh, 12); x.fill(); if (col ? on || h : h) { x.lineWidth = on ? 7 : 4; x.strokeStyle = '#fff'; x.stroke(); } if (!col) { x.fillStyle = on ? '#16181a' : '#f1f1ee'; f(25, on ? 700 : 400); x.textAlign = 'center'; x.fillText(t, bx + bw / 2, by + bh / 2 + 1); } this.zone.push({ bx, by, bw, bh, fn }); };
    if (this.pag) return this.carriera(x, f, bot); let y = 98; for (const o of OPZ) { if (o.pag) continue; x.textAlign = 'left'; f(27); x.fillStyle = '#d3d6d4'; x.fillText(o.nome, 44, y + 23); const n = o.v.length, tot = W - 380 - 40, bw = Math.min(n === 2 ? 270 : 210, (tot - (n - 1) * 10) / n); o.v.forEach(([t], i) => bot(380 + i * (bw + 10), y, bw, 44, t, this.op.i[o.id] === i, () => this.op.metti(o.id, i), o.col && o.col[i])); y += 52; const nt = o.nota || (o.titoli && o.titoli[this.op.i[o.id]]); if (nt) { f(20); x.fillStyle = '#a4a9a6'; x.textAlign = 'left'; x.fillText(nt, 380, y + 5); y += 20; } }
    y += 6; x.fillStyle = '#474d50'; x.fillRect(44, y, W - 88, 2); y += 18; const b4 = (W - 88 - 30) / 4; BLOCCHI.forEach((b, i) => { const bx = 44 + (i % 4) * (b4 + 10), by = y + Math.floor(i / 4) * 58; bot(bx, by, b4, 50, `     ${b.num} ${b.liv}`, false, () => this.vai(i)); x.fillStyle = COLORI[b.col]; x.beginPath(); x.roundRect(bx + 8, by + 8, 34, 34, 8); x.fill(); x.lineWidth = 2; x.strokeStyle = '#9ba09d'; x.stroke(); }); y += 124; const bw = (W - 88 - 30) / 4; this.az.forEach(([t, fn], i) => bot(44 + (i % 4) * (bw + 10), y + Math.floor(i / 4) * 62, bw, 52, t, false, fn)); this.t.needsUpdate = true;
  }
  carriera(x, f, bot) {
    const c = this.car, d = c.d, T2 = (t, px, py, s = 30, col = '#e9eae6', al = 'left', w = 400) => { f(s, w); x.fillStyle = col; x.textAlign = al; x.fillText(t, px, py); }; T2(`Giorno ${d.giorno}`, W - 44, 58, 32, '#c4c8c5', 'right');
    x.fillStyle = '#1b6b63'; x.beginPath(); x.roundRect(44, 110, W - 88, 130, 20); x.fill(); T2('Livello attuale su strapiombo', 76, 175, 36); T2(c.grado(), W - 80, 177, 80, '#fff', 'right', 800);
    let y = 300; for (const k of ['dita', 'potenza', 'resistenza']) { T2(NOMI[k], 44, y, 32); x.fillStyle = '#30363a'; x.fillRect(420, y - 20, 680, 40); if (d.attesa[k] > .05) { x.fillStyle = '#7d6a1c'; x.fillRect(420, y - 20, 6.8 * Math.min(100, d[k] + d.attesa[k]), 40); } x.fillStyle = '#f2c20c'; x.fillRect(420, y - 20, 6.8 * d[k], 40); T2(Math.round(d[k]), W - 44, y, 36, '#fff', 'right', 700); y += 78; }
    if (c.modo === 2) { T2('Stanchezza', 44, y, 32); x.fillStyle = '#30363a'; x.fillRect(420, y - 20, 680, 40); x.fillStyle = '#d8452a'; x.fillRect(420, y - 20, 6.8 * d.stanchezza, 40); T2(Math.round(d.stanchezza), W - 44, y, 36, '#fff', 'right', 700); } else T2('Il riposo serve solo con la crescita realistica.', 44, y, 26, '#a4a9a6'); y += 82;
    const o = OPZ.find(q => q.id === 'crescita'); T2(o.nome, 44, y + 28, 32); o.v.forEach(([t], i) => bot(420 + i * 230, y, 220, 56, t, this.op.i.crescita === i, () => this.op.metti('crescita', i))); y += 96;
    T2(['Migliori a ogni allenamento: blocchi neri dopo circa 15-20 sedute.', 'Migliori in fretta: blocchi neri dopo 5-8 sedute.', 'Migliori solo riposando. Allenarsi da stanchi serve poco.'][this.op.i.crescita], 44, y, 26, '#a4a9a6'); y += 70;
    const nm = Object.keys(d.muro).length, ns = Object.keys(d.sala).length; T2(`Parete 40°: ${nm} blocchi saliti`, 44, y, 30); T2(`Sala: ${ns} blocchi saliti`, 660, y, 30); y += 52; T2(`Campus: ${d.sedute} sedute, ${d.ripetizioni} ripetizioni`, 44, y, 30); y += 74;
    T2('Campus: soprattutto potenza. Parete 40°: soprattutto dita. Sala: resistenza.', 44, y, 26, '#a4a9a6'); y += 60; if (c.modo === 2) bot(44, y, 560, 78, 'Vai a dormire', false, this.dormi); bot(c.modo === 2 ? 624 : 44, y, 560, 78, 'Torna al cruscotto', false, () => { this.pag = ''; this.disegna(); }); this.t.needsUpdate = true;
  }
  apri(pos, quat) { this.pag = ''; this.mesh.position.copy(pos); this.mesh.quaternion.copy(quat); this.mesh.visible = true; this.su = -1; this.disegna(); this.mesh.updateMatrixWorld(); }
  chiudi() { this.mesh.visible = false; }
  punta(o, d) { this.ray.set(o, d); const h = this.ray.intersectObject(this.mesh)[0]; if (!h) return null; const px = h.uv.x * W, py = (1 - h.uv.y) * H; h.zona = this.zone.findIndex(z => px >= z.bx && px <= z.bx + z.bw && py >= z.by && py <= z.by + z.bh); return h; }
  evidenzia(i) { if (i !== this.su) { this.su = i; this.disegna(); } }
}
