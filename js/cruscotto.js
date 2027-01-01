// CRUSCOTTO: opzioni condivise tra la pagina web e il pannello nel visore.
import * as T from '../lib/three.module.min.js?v=19';
import { NOMI } from './carriera.js?v=19';
import { ALLESTIMENTI } from './allestimenti.js?v=19';
import { BLOCCHI, COLORI } from './mondo.js?v=19';
import { PELLI, MAGLIE } from './corpo.js?v=19';
import { GARE, FORMATI, TAPPE, ANNO, LIVELLI, LIMITI } from './regole.js?v=19';
import { MONDIALI } from './mondiali.js?v=19';
// pag = pagina del cruscotto: gioca, gara, atleta, opzioni, carriera
export const OPZ = [
  { id: 'allest', pag: 'gioca', nome: 'Allestimento', v: ALLESTIMENTI.map((a, i) => [`${i + 1}`, i]), titoli: ALLESTIMENTI.map(a => a.nome), def: 0 },
  { id: 'fatica', pag: 'gioca', nome: 'Fatica', v: [['Leggera', .6], ['Normale', 1], ['Dura', 1.5]], def: 1 },
  { id: 'stanco', pag: 'gioca', nome: 'Stanchezza tra i giorni', v: [['No', 0], ['Sì', 1]], def: 0, nota: 'con “Sì” allenarsi stanca e si recupera andando a dormire' },
  { id: 'piedi', pag: 'gioca', nome: 'Piedi', v: [['Automatici', 0], ['Decide l’allenatore', 1]], def: 0, nota: 'l’allenatore sei tu. In prima persona nel visore vanno sempre da soli' },
  { id: 'aiuto', pag: 'gioca', nome: 'Aiuto alla presa (visore)', v: [['Preciso', .115], ['Normale', .18], ['Forte', .28]], def: 1, nota: 'quanto vicino deve arrivare la mano perché si agganci' },
  { id: 'arena', pag: 'gara', nome: 'Arena', v: [['Palco da Coppa del Mondo', 0], ['Parete da gara in palestra', 1]], def: 0, nota: 'vale per tutte le gare dopo il regionale e per i blocchi di prova' },
  { id: 'veloce', pag: 'gara', nome: 'Velocità del tempo', v: [['x1', 1], ['x2', 2], ['x5', 5], ['x10', 10], ['x20', 20]], def: 0, nota: 'per attese, tempo a terra e avversari; in parete e nell’ultimo minuto è sempre x1' },
  { id: 'tempi', pag: 'gara', nome: 'Tempi di gara', v: [['Recuperi brevi', 0], ['Tutto a tempi veri', 1]], def: 0, nota: 'riposo, osservazione e raduno di chi gioca a tempo; le attese si possono saltare' },
  { id: 'rivali', pag: 'gara', nome: 'Avversari', v: [['A: in finale li vedo', 0], ['B: solo classifica', 1], ['C: solo i miei punti', 2]], def: 0 },
  { id: 'atleta', pag: 'atleta', nome: 'Atleta', v: [['Uomo', 0], ['Donna', 1]], def: 0 },
  { id: 'altezza', pag: 'atleta', nome: 'Altezza', cursore: true, v: Array.from({ length: 19 }, (_, i) => [`${((120 + i * 5) / 100).toFixed(2).replace('.', ',')} m`, 120 + i * 5]), def: 12, nota: 'braccia, gambe, busto, mani e testa cambiano in proporzione' },
  { id: 'altVR', pag: 'atleta', nome: 'Altezza nel visore', v: [['Quella scelta', 1], ['La mia vera', 0]], def: 0, nota: 'solo in prima persona: la sala si vede dall’altezza scelta' },
  { id: 'pelle', pag: 'atleta', nome: 'Pelle', v: PELLI.map((c, i) => [`Pelle ${i + 1}`, i]), col: PELLI, def: 1 },
  { id: 'sopra', pag: 'atleta', nome: 'Sopra', v: [['Maglietta', 0], ['Canottiera', 1]], def: 0 }, { id: 'sotto', pag: 'atleta', nome: 'Pantaloni', v: [['Lunghi', 0], ['Corti', 1]], def: 0 },
  { id: 'maglia', pag: 'atleta', nome: 'Colore', v: MAGLIE.map((c, i) => [['Squadra', 'Arancio', 'Verde', 'Giallo', 'Bianco'][i], i]), col: MAGLIE, def: 0 },
  { id: 'crescita', pag: 'atleta', nome: 'Crescita', v: [['Equilibrata', 0], ['Veloce', 1], ['Realistica', 2]], def: 0, nota: 'con “Realistica” si migliora solo dormendo' },
  { id: 'ris', pag: 'opzioni', nome: 'Risoluzione', v: [['Molto bassa', .6], ['Bassa', .8], ['Media', 1], ['Alta', 1.2], ['Massima', 1.4]], def: 2, nota: 'cambia al prossimo ingresso in VR' },
  { id: 'bordi', pag: 'opzioni', nome: 'Nitidezza ai bordi', v: [['Leggera', 1], ['Media', .6], ['Piena', 0]], def: 1 },
  { id: 'hz', pag: 'opzioni', nome: 'Fluidità', v: [['72 fps', 72], ['90 fps', 90]], def: 0 },
  { id: 'fps', pag: 'opzioni', nome: 'Contatore fps', v: [['Nascosto', 0], ['Visibile', 1]], def: 0 },
  { id: 'comfort', pag: 'opzioni', nome: 'Protezione nausea', v: [['Alta', 2], ['Media', 1], ['Bassa', 0]], def: 1 },
  { id: 'rot', pag: 'opzioni', nome: 'Rotazione a scatti', v: [['30°', 30], ['45°', 45]], def: 0 },
  { id: 'suoni', pag: 'opzioni', nome: 'Suoni', v: [['Spenti', 0], ['Bassi', .4], ['Alti', .9]], def: 2 },
  { id: 'voce', pag: 'opzioni', nome: 'Voce', v: [['Spenta', 0], ['Accesa', 1]], def: 1 },
  { id: 'frasi', pag: 'opzioni', nome: 'Frasi motivazionali', v: [['Spente', 0], ['Accese', 1]], def: 0, nota: 'quando cadi l’allenatore dice la sua, con scritta e voce' },
  { id: 'bil', pag: 'opzioni', nome: 'Biliardino', v: [['Da soli', 0], ['Facile', 1], ['Normale', 2], ['Forte', 3]], def: 1, nota: 'contro chi giochi: con “Da soli” muovi tu tutte le stecche' },
  { id: 'bar', pag: 'opzioni', nome: 'Angolo bar', v: [['Birra', 0], ['Aranciata', 1]], def: 0 },
];
const K = 'pietro-arrampica-cose-opzioni', PAGINE = [['gioca', 'Gioca'], ['gara', 'Gara'], ['atleta', 'Atleta'], ['opzioni', 'Opzioni'], ['carriera', 'Carriera']];
export class Opzioni {
  constructor() { this.i = {}; let s = {}; try { s = JSON.parse(localStorage.getItem(K)) || {}; } catch {} for (const o of OPZ) this.i[o.id] = Number.isInteger(s[o.id]) && o.v[s[o.id]] ? s[o.id] : o.def; this.asc = []; }
  val(id) { return OPZ.find(o => o.id === id).v[this.i[id]][1]; }
  metti(id, i) { this.i[id] = i; try { localStorage.setItem(K, JSON.stringify(this.i)); } catch {} this.asc.forEach(f => f(id)); }
}
const posto = p => p ? `${p}° posto` : 'mai fatta';
// che cosa si può fare nella pagina gara: stesso elenco per il visore e per la pagina web
export function scelteGara(car, az) {
  const g = car.d.gare, a = az.attiva(), c = g.corso, t = TAPPE[g.tappa], L = { testo: [], tappe: [], pulsanti: [], libere: [], mondo: [] };
  if (a) { L.testo.push('Sei in gara. Il tempo si ferma finché questo pannello è aperto.'); L.pulsanti.push(['Torna in gara', az.torna, true], ['Esci e riprendi più tardi', () => az.esci(false)], ['Ritirati', () => az.esci(true)]); return L; }
  if (az.arena?.()) L.pulsanti.push(['Torna in palestra', az.palestra, true]); if (c) L.pulsanti.push([`Riprendi: ${GARE[c.gara].nome}, ${FORMATI[GARE[c.gara].formato].turni[c.turno].nome.toLowerCase()}`, az.riprendi, true]);
  L.tappe = TAPPE.map((q, i) => [`${i + 1}. ${GARE[q.gara].nome}`, i < g.tappa ? 'superata' : i === g.tappa ? 'da fare' : 'bloccata', i < g.tappa ? 2 : i === g.tappa ? 1 : 0]); if (t) L.pulsanti.push([`Gioca la tappa ${g.tappa + 1}: ${GARE[t.gara].nome}`, () => az.inizia(t.gara, true), !c]); L.testo.push(t ? `${t.testo}.` : 'Percorso completato! Puoi rifare le gare quando vuoi.');
  L.libere = [['regionale', 'Regionale'], ['giovanile', 'Giovanile'], ['coppa', 'Coppa Italia'], ['campionato', 'Campionato'], ['mondiale', 'Coppa del Mondo']].map(([k, n]) => [n, () => az.inizia(k, false), [LIVELLI[GARE[k].liv], posto(g.migliori[k])].filter(Boolean).join(', ')]); L.medaglie = g.medaglie; if (az.mondo) L.mondo = MONDIALI.map((m, i) => [`${m.num}. ${m.nome}`, () => az.mondo(i), car.d.sala['M-' + m.num] ? `${m.stile}, salito` : m.stile]); return L;
}
// ---------------------------------------------------------------- PAGINA WEB
export function cruscottoWeb(el, op, car, az) {
  const E = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }, B = (t, fn, on, c) => { const b = E('button', c, t); b.type = 'button'; if (on) b.classList.add('primo'); b.onclick = fn; return b; }, campi = [];
  const campo = (o, dove) => {
    const f = E('fieldset'), l = E('legend', '', o.nome); f.append(l); if (o.cursore) { const q = E('div', 'cursore'), i = E('input'), u = E('output'); i.type = 'range'; i.min = 0; i.max = o.v.length - 1; i.step = 1; i.setAttribute('aria-label', o.nome); const v = () => { i.value = op.i[o.id]; u.textContent = o.v[op.i[o.id]][0]; i.setAttribute('aria-valuetext', u.textContent); }; i.oninput = () => { u.textContent = o.v[+i.value][0]; }; i.onchange = () => op.metti(o.id, +i.value); v(); q.append(i, u); f.append(q); campi.push(v); }
    else { const r = E('div', 'scelte'); o.v.forEach(([t], i) => { const b = B(o.col ? '' : o.titoli ? `${t} · ${o.titoli[i]}` : t, () => op.metti(o.id, i)); if (o.col) { b.className = 'tinta'; b.style.background = o.col[i]; b.setAttribute('aria-label', t); } r.append(b); }); const v = () => [...r.children].forEach((b, i) => b.setAttribute('aria-pressed', op.i[o.id] === i)); v(); f.append(r); campi.push(v); }
    if (o.nota) f.append(E('p', 'nota', o.nota)); dove.append(f);
  };
  // in alto: gara e riposo
  const alto = E('div', 'alto'), bG = B('Modalità gara', () => { sg.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, true), bD = B('Vai a dormire', () => az.dormi()), st = E('p', 'statoG'); alto.append(bG, bD, st); el.append(alto);
  const sg = E('section', 'secGara'); let conf = 0;
  const gara = () => { const L = scelteGara(car, az); sg.textContent = ''; sg.append(E('h3', '', 'Modalità gara')); for (const t of L.testo) sg.append(E('p', '', t)); if (L.tappe.length) { const o = E('ol', 'tappe'); for (const [t, q, k] of L.tappe) { const l = E('li', 'k' + k, t.slice(3)); l.append(E('small', '', q)); o.append(l); } sg.append(o); } const p = E('div', 'scelte'); for (const [t, fn, on] of L.pulsanti) p.append(B(t, t === 'Ritirati' ? e => { if (Date.now() - conf < 5000) { conf = 0; fn(); } else { conf = Date.now(); e.target.textContent = 'Confermi il ritiro? Premi ancora'; } } : fn, on)); sg.append(p); if (L.libere.length) { sg.append(E('h4', '', 'Gara libera')); const q = E('div', 'scelte libere'); for (const [t, fn, m] of L.libere) { const b = B(t, fn); b.append(E('small', '', m)); q.append(b); } sg.append(q); if (L.medaglie.some(x => x)) sg.append(E('p', '', `Medaglie: ${['oro', 'argento', 'bronzo'].map((n, i) => `${L.medaglie[i]} ${n}`).join(', ')}`)); } if (L.libere.length) sg.append(E('p', 'nota', `Prima di ogni gara scegli: a tempo (${LIMITI.note[0]}) o a tentativi (${LIMITI.note[1]}).`)); sg.append(E('p', 'nota', `Regolamento FASI ${ANNO}: top 25 punti, zona 10, meno 0,1 per ogni tentativo fallito.`)); if (L.mondo.length) { sg.append(E('h4', '', 'Blocchi di prova da Coppa del Mondo')); const q = E('div', 'scelte libere'); for (const [t, fn, m] of L.mondo) { const b = B(t, fn); b.append(E('small', '', m)); q.append(b); } sg.append(q); } for (const o of OPZ) if (o.pag === 'gara') campo(o, sg); };
  const stato = () => { const d = car.d; st.textContent = `Giorno ${d.giorno}${car.stanco() ? ` · stanchezza ${Math.round(d.stanchezza)} su 100` : ''}`; campi.forEach(f => f()); };
  for (const [p, t] of PAGINE) { if (p === 'gara') { el.append(sg); gara(); continue; } if (p === 'carriera') continue; const s = E('section'); s.append(E('h3', '', t)); for (const o of OPZ) if (o.pag === p) campo(o, s); el.append(s); } stato(); op.asc.push(stato); car.asc.push(stato); return { aggiorna() { gara(); stato(); } };
}
// nome del file con i progressi: solo lettere semplici
export const nomeFile = n => `carriera-${n.normalize('NFD').replace(/[^A-Za-z0-9]+/g, '').toLowerCase() || 'pietro'}.json`;
// sezione carriera della pagina web
export function carrieraWeb(el, car, op, dormi, carica, nome) {
  const dis = () => { const d = car.d; el.querySelector('.livello').textContent = car.grado(); el.querySelector('.giorno').textContent = `Giorno ${d.giorno} · campus: ${d.sedute} sedute · parete 40°: ${Object.keys(d.muro).length} blocchi · sala: ${Object.keys(d.sala).length} blocchi`; const b = el.querySelector('.barre'); b.textContent = ''; for (const [n, v] of [...['dita', 'potenza', 'resistenza'].map(k => [NOMI[k], d[k]]), ...(car.stanco() ? [['Stanchezza', d.stanchezza]] : [])]) { const l = document.createElement('label'), m = document.createElement('meter'), o = document.createElement('output'); m.max = 100; m.value = v; o.textContent = Math.round(v); l.append(n, m, o); b.append(l); } };
  car.asc.push(dis); op.asc.push(dis); dis(); const st = el.querySelector('.esito'), di = t => st.textContent = t;
  el.querySelector('#dormi').onclick = dormi; el.querySelector('#esporta').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([car.esporta()], { type: 'application/json' })); a.download = nomeFile(nome()); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); di('File salvato tra i download.'); };
  const f = el.querySelector('#fileImporta'); el.querySelector('#importa').onclick = () => f.click(); f.onchange = async () => { try { di(`Progressi caricati: adesso giochi come ${carica(await f.files[0].text())}.`); } catch { di('Questo file non contiene progressi validi.'); } f.value = ''; };
  let conf = 0; const az = el.querySelector('#azzera'); az.onclick = () => { if (Date.now() - conf < 5000) { car.azzera(); az.textContent = 'Azzera'; di('Progressi azzerati.'); conf = 0; } else { conf = Date.now(); az.textContent = 'Confermi? Premi ancora'; setTimeout(() => az.textContent = 'Azzera', 5000); } };
}
// ---------------------------------------------------------------- VISORE: un pannello disegnato, a pagine
const W = 1280, H = 1120;
export class Pannello {
  constructor(op, azioni, vai, car, gara) {
    this.car = car; this.gara = gara; this.pag = 'gioca'; car.asc.push(() => this.mesh?.visible && this.disegna()); this.vai = vai; this.op = op; this.az = azioni; this.c = document.createElement('canvas'); this.c.width = W; this.c.height = H; this.x = this.c.getContext('2d', { willReadFrequently: true }); this.t = new T.CanvasTexture(this.c); this.t.colorSpace = T.SRGBColorSpace; this.t.generateMipmaps = false; this.t.minFilter = T.LinearFilter;
    this.mesh = new T.Mesh(new T.PlaneGeometry(W / 1000, H / 1000), new T.MeshBasicMaterial({ map: this.t, transparent: true, depthTest: false })); this.mesh.renderOrder = 50; this.mesh.visible = false; this.zone = []; this.su = -1; op.asc.push(() => this.mesh.visible && this.disegna()); this.ray = new T.Raycaster();
  }
  f(s, w = 400) { this.x.font = `${w} ${s}px Arial,sans-serif`; }
  tx(t, px, py, s = 30, col = '#e9eae6', al = 'left', w = 400, mx) { this.f(s, w); this.x.fillStyle = col; this.x.textAlign = al; this.x.fillText(t, px, py, mx); }
  // o: { on, col, s }; t resta nella zona, così le prove trovano il pulsante per nome
  bot(bx, by, bw, bh, t, fn, o = {}) { const x = this.x, i = this.zone.length, h = this.su === i; x.fillStyle = o.col || (o.on ? '#f2c20c' : h ? '#4d5458' : o.bg || '#30363a'); x.beginPath(); x.roundRect(bx, by, bw, bh, 12); x.fill(); if (o.col ? o.on || h : h) { x.lineWidth = o.on ? 7 : 4; x.strokeStyle = '#fff'; x.stroke(); } if (!o.col) this.tx(t, bx + bw / 2, by + bh / 2 + 1, o.s || 25, o.on ? '#16181a' : '#f1f1ee', 'center', o.on || o.s > 28 ? 700 : 400, bw - 14); this.zone.push({ bx, by, bw, bh, fn, t }); }
  riga(o, y) { // una opzione: nome a sinistra, scelte a destra
    this.tx(o.nome, 44, y + 25, 27, '#d3d6d4', 'left', 400, 330); const i0 = this.op.i[o.id];
    if (o.cursore) { const n = o.v.length - 1; this.bot(390, y, 90, 50, '–', () => this.op.metti(o.id, Math.max(0, this.op.i[o.id] - 1)), { s: 38 }); this.x.fillStyle = '#30363a'; this.x.beginPath(); this.x.roundRect(500, y + 17, 420, 16, 8); this.x.fill(); this.x.fillStyle = '#f2c20c'; this.x.beginPath(); this.x.arc(508 + 404 * i0 / n, y + 25, 17, 0, 7); this.x.fill(); this.zone.push({ bx: 500, by: y, bw: 420, bh: 50, t: o.nome, fn: h => { const k = Math.round((h.px - 508) / 404 * n); this.op.metti(o.id, Math.max(0, Math.min(n, k))); } }); this.bot(940, y, 90, 50, '+', () => this.op.metti(o.id, Math.min(n, this.op.i[o.id] + 1)), { s: 38 }); this.tx(o.v[i0][0], W - 44, y + 26, 36, '#fff', 'right', 700); }
    else { const n = o.v.length, tot = W - 390 - 44, bw = Math.min(n === 2 ? 300 : 276, (tot - (n - 1) * 10) / n); o.v.forEach(([t], i) => this.bot(390 + i * (bw + 10), y, bw, 50, t, () => this.op.metti(o.id, i), { on: i0 === i, col: o.col && o.col[i] })); }
    y += 58; const nt = o.nota || (o.titoli && o.titoli[i0]); if (nt) { this.tx(nt, 390, y + 6, 20, '#a4a9a6'); y += 24; } return y + 6;
  }
  disegna() {
    const x = this.x; this.zone = []; x.clearRect(0, 0, W, H); x.fillStyle = 'rgba(20,22,23,.97)'; x.beginPath(); x.roundRect(0, 0, W, H, 34); x.fill(); x.textBaseline = 'middle'; const p = this.pag, bw = (W - 88 - 40) / 5; PAGINE.forEach(([k, t], i) => this.bot(44 + i * (bw + 10), 26, bw, 62, t, () => { this.pag = k; this.disegna(); }, { on: p === k, s: 29 }));
    let y = 116; if (p === 'gara') y = this.pagGara(y); else if (p === 'carriera') this.pagCarriera(y); else if (p === 'gioca') this.pagGioca(y); if (p === 'atleta' || p === 'opzioni' || p === 'gara') { y += p === 'gara' ? 0 : 10; if (p === 'atleta') y = this.chiGioca(y); for (const o of OPZ) if (o.pag === p) y = this.riga(o, y); } this.t.needsUpdate = true;
  }
  // chi gioca: si cambia tra i giocatori che ci sono, i nomi nuovi si scrivono nella pagina iniziale
  chiGioca(y) { const g = this.gio; if (!g) return y; const L = g.lista.map((x, i) => [x, i]).filter(([, i]) => i === g.i || g.lista.length < 5 || i < 3).slice(0, 4), tot = W - 390 - 44, bw = Math.min(300, (tot - (L.length - 1) * 10) / L.length); this.tx('Chi gioca', 44, y + 25, 27, '#d3d6d4', 'left', 400, 330); L.forEach(([x, i], k) => this.bot(390 + k * (bw + 10), y, bw, 50, x.nome, () => { if (!this.gara.attiva()) g.cambia(i); }, { on: i === g.i })); this.tx('nomi nuovi: dalla pagina iniziale, tasto «Giocatore»', 390, y + 64, 20, '#a4a9a6'); return y + 88; }
  pagGioca(y) {
    const d = this.car.d, l = (W - 88 - 14) / 2; this.bot(44, y, l, 84, this.gara.attiva() ? 'Sei in gara' : 'Modalità gara', () => { this.pag = 'gara'; this.disegna(); }, { s: 36, bg: '#1b6b63' }); this.bot(44 + l + 14, y, l, 84, 'Vai a dormire', () => this.gara.dormi(), { s: 36, bg: '#33507a' }); y += 106; this.tx(`Giorno ${d.giorno}${this.car.stanco() ? ` · stanchezza ${Math.round(d.stanchezza)} su 100` : ''} · livello ${this.car.grado()}`, W - 44, y, 24, '#a4a9a6', 'right'); y += 22;
    y = this.riga(OPZ[0], y); const b4 = (W - 88 - 30) / 4; BLOCCHI.forEach((b, i) => { const bx = 44 + (i % 4) * (b4 + 10), by = y + Math.floor(i / 4) * 60; this.bot(bx, by, b4, 52, `     ${b.num} ${b.liv}`, () => this.vai(i)); this.x.fillStyle = COLORI[b.col]; this.x.beginPath(); this.x.roundRect(bx + 8, by + 9, 34, 34, 8); this.x.fill(); this.x.lineWidth = 2; this.x.strokeStyle = '#9ba09d'; this.x.stroke(); }); y += 134;
    const b3 = (W - 88 - 20) / 3; this.az.forEach(([t, fn], i) => this.bot(44 + (i % 3) * (b3 + 10), y + Math.floor(i / 3) * 62, b3, 54, t, fn)); y += Math.ceil(this.az.length / 3) * 62 + 16; for (const o of OPZ) if (o.pag === 'gioca' && o.id !== 'allest') y = this.riga(o, y);
  }
  pagGara(y) {
    const L = scelteGara(this.car, this.gara), x = this.x; y += 12; if (L.tappe.length) { this.tx('Percorso a tappe', 44, y + 8, 30, '#fff', 'left', 700); y += 38; const l = (W - 88 - 42) / 4; L.tappe.forEach(([t, q, k], i) => { const bx = 44 + i * (l + 14); x.fillStyle = ['#23282b', '#6b5608', '#1b6b45'][k]; x.beginPath(); x.roundRect(bx, y, l, 84, 14); x.fill(); this.tx(t, bx + l / 2, y + 30, 26, '#fff', 'center', 700, l - 20); this.tx(q, bx + l / 2, y + 62, 22, '#d9dcd8', 'center'); }); y += 100; }
    for (const t of L.testo) { this.tx(t, 44, y + 12, 25, '#d3d6d4', 'left', 400, W - 88); y += 36; } y += 6; const due = L.libere.length && L.pulsanti.length > 1, lp = due ? (W - 98) / 2 : W - 88; L.pulsanti.forEach(([t, fn, on], ip) => { this.bot(due && ip % 2 ? 54 + lp : 44, y, lp, 66, t === 'Ritirati' && this.rit > Date.now() ? 'Confermi il ritiro? Premi ancora' : t, t === 'Ritirati' ? () => { if (this.rit > Date.now()) { this.rit = 0; fn(); } else { this.rit = Date.now() + 5000; this.disegna(); } } : fn, { on, s: due ? 26 : 31 }); if (!due || ip % 2 || ip === L.pulsanti.length - 1) y += 78; });
    if (L.libere.length) { y += 6; this.tx('Gara libera', 44, y + 12, 30, '#fff', 'left', 700); if (L.medaglie.some(q => q)) this.tx(`Medaglie: ${['oro', 'argento', 'bronzo'].map((n, i) => `${L.medaglie[i]} ${n}`).join(', ')}`, W - 44, y + 12, 24, '#e4cf8a', 'right'); y += 40; const l = (W - 88 - 40) / 5; L.libere.forEach(([t, fn, m], i) => { this.bot(44 + i * (l + 10), y, l, 62, t, fn, { s: 23 }); this.tx(m, 44 + i * (l + 10) + l / 2, y + 82, 21, '#c9cdca', 'center', 500, l); }); y += 112; } if (L.mondo.length) { this.tx('Blocchi di prova da Coppa del Mondo', 44, y + 8, 30, '#fff', 'left', 700); y += 34; const l = (W - 88 - 30) / 4; L.mondo.forEach(([t, fn, m], i) => { this.bot(44 + i * (l + 10), y, l, 60, t, fn, { s: 24, bg: '#5a3a8c' }); this.tx(m, 44 + i * (l + 10) + l / 2, y + 79, 21, '#c9cdca', 'center', 500, l); }); y += 104; } this.tx(`Regolamento FASI ${ANNO}: top 25, zona 10, meno 0,1 per tentativo fallito.${L.libere.length ? ' Prima di cominciare scegli: a tempo o a tentativi.' : ''}`, 44, y + 6, 22, '#a4a9a6', 'left', 400, W - 88); return y + 30;
  }
  pagCarriera(y) {
    const c = this.car, d = c.d, x = this.x; x.fillStyle = '#1b6b63'; x.beginPath(); x.roundRect(44, y, W - 88, 120, 20); x.fill(); this.tx(`${this.gio?.nome || 'Pietro'}, livello su strapiombo`, 76, y + 62, 36); this.tx(c.grado(), W - 80, y + 64, 76, '#fff', 'right', 800); y += 176;
    const bar = (n, v, col, att = 0) => { this.tx(n, 44, y, 31); x.fillStyle = '#30363a'; x.fillRect(420, y - 20, 680, 40); if (att > .05) { x.fillStyle = '#7d6a1c'; x.fillRect(420, y - 20, 6.8 * Math.min(100, v + att), 40); } x.fillStyle = col; x.fillRect(420, y - 20, 6.8 * v, 40); this.tx(Math.round(v), W - 44, y, 36, '#fff', 'right', 700); y += 70; }; for (const k of ['dita', 'potenza', 'resistenza']) bar(NOMI[k], d[k], '#f2c20c', d.attesa[k]); if (c.stanco()) bar('Stanchezza', d.stanchezza, '#d8452a'); y += 6;
    this.tx(['Migliori a ogni allenamento: blocchi neri dopo circa 15-20 sedute.', 'Migliori in fretta: blocchi neri dopo 5-8 sedute.', 'Migliori solo riposando. Allenarsi da stanchi serve poco.'][this.op.i.crescita], 44, y, 26, '#a4a9a6'); y += 62;
    const nm = Object.keys(d.muro).length, ns = Object.keys(d.sala).length; this.tx(`Giorno ${d.giorno}`, 44, y, 30, '#fff', 'left', 700); this.tx(`Parete 40°: ${nm} blocchi saliti`, 330, y, 30); this.tx(`Sala: ${ns} blocchi saliti`, 800, y, 30); y += 50; this.tx(`Campus: ${d.sedute} sedute, ${d.ripetizioni} ripetizioni`, 330, y, 30); y += 62; this.tx('Campus: soprattutto potenza. Parete 40°: soprattutto dita. Sala: resistenza.', 44, y, 26, '#a4a9a6'); y += 46; this.bot(44, y, 560, 78, 'Vai a dormire', () => this.gara.dormi(), { s: 34, bg: '#33507a' });
  }
  apri(pos, quat, pag) { this.pag = pag || (this.gara.attiva() ? 'gara' : 'gioca'); this.mesh.position.copy(pos); this.mesh.quaternion.copy(quat); this.mesh.visible = true; this.su = -1; this.disegna(); this.mesh.updateMatrixWorld(); }
  chiudi() { this.mesh.visible = false; }
  punta(o, d) { this.ray.set(o, d); const h = this.ray.intersectObject(this.mesh)[0]; if (!h) return null; const px = h.px = h.uv.x * W, py = h.py = (1 - h.uv.y) * H; h.zona = this.zone.findIndex(z => px >= z.bx && px <= z.bx + z.bw && py >= z.by && py <= z.by + z.bh); return h; }
  evidenzia(i) { if (i !== this.su) { this.su = i; this.disegna(); } }
}
