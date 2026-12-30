// GARA: turni, tempi, tentativi, giudice e classifiche. I numeri del regolamento sono in regole.js
import * as T from '../lib/three.module.min.js?v=12';
import { FORMATI, GARE, TAPPE, BREVI, ANNO, punti, somma, classifica, qualificati, creaAvversari, provaBlocco, caso, LIVELLI } from './regole.js?v=12';
import { BLOCCHI_GARA } from './gareblocchi.js?v=12';
import { Tabellone, mmss } from './tabellone.js?v=12';
import { Rivale } from './rivale.js?v=12';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0), virg = x => x.toFixed(1).replace('.', ',');
const ORD = ['', 'Primo', 'Secondo', 'Terzo'];
export const GARE_NUOVE = () => ({ fatte: {}, migliori: {}, medaglie: [0, 0, 0], tappa: 0, corso: null });
// controlla i dati salvati o importati: se una gara a metà non torna, si butta via solo quella
export function pulisciGare(s) {
  const n = GARE_NUOVE(), q = (x, a, b, z) => Number.isFinite(+x) ? Math.max(a, Math.min(b, Math.round(+x))) : z; if (!s || typeof s !== 'object') return n; for (const k in GARE) { n.fatte[k] = q(s.fatte?.[k], 0, 1e5, 0); if (s.migliori?.[k]) n.migliori[k] = q(s.migliori[k], 1, 99, 99); } n.medaglie = [0, 1, 2].map(i => q(s.medaglie?.[i], 0, 1e5, 0)); n.tappa = q(s.tappa, 0, TAPPE.length, 0);
  const c = s.corso; try { if (c && c.v === 1 && GARE[c.gara] && Array.isArray(c.avv) && c.avv.length === FORMATI[GARE[c.gara].formato].atleti - 1 && Array.isArray(c.miei) && Array.isArray(c.vivi)) { const ese = e => e && typeof e === 'object' ? { top: q(e.top, 0, 99, 0), zona: q(e.zona, 0, 99, 0), tent: q(e.tent, 0, 99, 0) } : null, gi = l => Array.isArray(l) ? l.slice(0, 3).map(t => Array.isArray(t) ? t.slice(0, 10).map(ese) : []) : [];
    n.corso = { v: 1, gara: c.gara, percorso: !!c.percorso, ed: q(c.ed, 0, 1, 0), pett: q(c.pett, 1, 99, 27), seme: q(c.seme, 1, 2e9, 1), turno: q(c.turno, 0, 2, 0), fase: ['intro', 'riposo', 'classifica', 'osserva', 'raduno'].includes(c.fase) ? c.fase : 'intro', b: q(c.b, 0, 9, 0), sett: q(c.sett, 0, 1, 0), resta: q(c.resta, 0, 7200, 0), gialli: c.sana ? q(c.gialli, 0, 1, 0) : 0, sana: 1, miei: gi(c.miei).map(t => t.map(e => e && !c.sana && !e.top && !e.zona ? { ...e, tent: 0 } : e)), vivi: c.vivi.slice(0, 3).map(v => v.slice(0, 60).map(x => q(x, 0, 60, 0))), pos: (Array.isArray(c.pos) ? c.pos : []).slice(0, 3).map(p => Object.fromEntries(Object.entries(p || {}).slice(0, 60).map(([k, v]) => [q(k, -1, 60, 0), q(v, 1, 99, 99)]))), ord: (Array.isArray(c.ord) ? c.ord : []).slice(0, 12).map(x => q(x, -1, 60, 0)), avv: c.avv.map(a => ({ nome: String(a.nome).slice(0, 40), pett: q(a.pett, 1, 99, 1), forza: q(a.forza, 0, 100, 40), alt: Math.max(1.5, Math.min(1.95, +a.alt || 1.75)), tinta: q(a.tinta, 0, 4, 0), capelli: q(a.capelli, 0, 4, 0), esiti: gi(a.esiti) })) }; } } catch { n.corso = null; } return n;
}
export class Gara {
  constructor(io) { this.io = io; this.tab = new Tabellone(io.scene); this.s = null; this.attiva = false; this.tent = null; this.t = 0; this.conf = 0; this.lato = 1; }
  get durezza() { return this.attiva && this.s ? GARE[this.s.gara].dur : 1; }
  get F() { return FORMATI[GARE[this.s.gara].formato]; } get turno() { return this.F.turni[this.s.turno]; } get brevi() { return this.io.op.val('tempi') === 0; } get modo() { return this.io.op.val('rivali'); }   // 0 li vedo in finale, 1 classifica in diretta, 2 solo il mio punteggio
  get nome() { return this.io.donna() ? 'Tu' : 'Pietro'; }
  dati(k = this.s.turno) { return GARE[this.s.gara].set[k].split('+').flatMap(n => BLOCCHI_GARA[this.s.ed][n]); }
  get io_() { return { nome: this.nome, pett: this.s.pett, esiti: this.s.miei, id: -1, io: true }; }
  atleti(k = this.s.turno) { return [...(this.s.vivi[k] || []).map(i => Object.assign(this.s.avv[i], { id: i })), this.io_]; }
  ordine(k = this.s.turno) { const p = this.s.pos[k - 1], f = this.F.turni[k]; return classifica(this.atleti(k), k, { prec: p ? a => p[a.id] ?? 99 : null, giovanile: GARE[this.s.gara].formato === 'giovanile', finale: f.id === 'finale' }); }
  // ---------------------------------------------------------- INIZIO E FINE
  inizia(gara, percorso) {
    const r = caso(Date.now() % 1e9 + 17), F = FORMATI[GARE[gara].formato], g = this.io.car.d.gare, mio = 1 + Math.floor(r() * 98);
    this.s = { v: 1, sana: 1, gara, percorso: !!percorso, ed: (g.fatte[gara] || 0) % 2, pett: mio, seme: Math.floor(r() * 1e9) + 1, turno: 0, fase: 'intro', b: 0, sett: 0, resta: 0, gialli: 0, miei: [], pos: [], ord: [], avv: creaAvversari(F.atleti - 1, GARE[gara].forza, this.io.donna(), r, mio), vivi: [Array.from({ length: F.atleti - 1 }, (_, i) => i)] }; this.entra(null);
  }
  riprendi() { const c = this.io.car.d.gare.corso; if (!c) return; this.s = JSON.parse(JSON.stringify(c)); this.entra(c.fase === 'intro' ? null : c.fase); }
  entra(fase) {
    this.attiva = true; this.io.stato(); this.passaggio(() => { this.io.pettorale(true, this.s.pett); this.isola(); this.ripresa = fase; this.vai('intro'); });
  }
  salva() { this.io.car.d.gare.corso = JSON.parse(JSON.stringify(this.s)); this.io.car.salva(); }
  // esce dalla gara: butta = rinuncia, altrimenti resta salvata e si può riprendere
  esci(butta) { if (!this.attiva) return; if (butta) this.io.car.d.gare.corso = null; this.io.car.cambia(); this.passaggio(() => { this.pulisci(); this.attiva = false; this.s = null; this.tab.via(); this.io.pettorale(false); this.io.giudice(null); this.rivale?.vis(false); this.io.monta(null); this.io.hud(null); this.io.stato(); this.io.finita(); }); }
  pulisci() { this.tent = null; this.io.atl().soloTerra = false; this.io.libera(); this.tSu = 0; this.chiude = 0; this.deveTerra = false; this.minuto = false; this.conf = 0; }
  passaggio(f) { if (this.occupato) return; this.occupato = true; this.io.dissolvi(() => { this.io.terra(); f(); this.occupato = false; this.mostra(); }); }
  vai(fase, t) { const s = this.s; s.fase = fase; this.k = 0; this.io.atl().soloTerra = fase === 'osserva'; this.t = t ?? 0; this.conta = t !== undefined; this.minuto = false; this.conf = 0; if (fase === 'intro') this.dopoPosti = null; if (['riposo', 'classifica'].includes(fase) || (fase === 'intro' && !this.ripresa)) this.salva(); if (fase === 'intro') { this.io.voce('g_' + s.gara); this.io.di(`${GARE[s.gara].nome}: pettorale ${s.pett}`, 5); } this.mostra(); }
  isola() { this.io.giudice(null); this.rivale?.vis(false); this.io.monta({ dati: [], nome: 'vuoto' }); this.tab.oro.visible = false; this.tab.metti(V(-.3, 0, -.55), 0); this.io.giocatore(V(-.3, 0, 1.35), V(-.3, 1.5, -.55)); }
  // ---------------------------------------------------------- TURNI
  avviaTurno(k) {
    const s = this.s; s.turno = k; s.b = 0; s.miei[k] = []; for (const i of s.vivi[k]) s.avv[i].esiti[k] = []; const T_ = this.turno; if (T_.modo === 'raduno') { s.resta = this.brevi ? BREVI.raduno : T_.tempo; s.miei[k] = Array(T_.blocchi).fill(null); this.settore(0, false, true); this.io.voce('g_raduno'); }
    else if (T_.modo === 'finale') { const p = s.pos[k - 1]; s.ord = [...s.vivi[k], -1].sort((a, b) => p[b] - p[a] || a - b); this.osserva(0); } else { this.prepara(0); this.io.voce('g_' + T_.id, true); }
  }
  monta(b) { const d = this.dati(); this.io.monta({ dati: [d[b]], nome: `${this.turno.nome}`, sigla: this.turno.id === 'finale' ? 'F' : this.turno.id === 'semifinale' ? 'S' : '' }); }
  // un blocco: 15 secondi di preparazione, poi il segnale
  prepara(b) { this.passaggio(() => { this.s.b = b; this.pulisci(); this.rivale?.vis(false); this.monta(b); this.davanti(0); this.vai('prepara', this.turno.prepara); }); }
  davanti(bi, dietro = 0) { // giocatore, tabellone, giudice e orologio attorno al blocco bi
    const B = this.io.blocchi()[bi], w = this.io.pareti()[B.w], P = B.punto, su = q => V().copy(P).addScaledVector(w.n, q[0]).addScaledVector(w.u, q[1]); let m = 1, mv = -9; for (const l of [1, -1]) { const q = su([2.0, l * 1.95]), v = this.io.spazio(q); if (v > mv) { mv = v; m = l; } } this.lato = m; const T1 = su([2.05, m * 1.95]), c = su([.9 + dietro, 0]); this.tab.metti(T1.setY(this.io.pav(T1.x, T1.z)), Math.atan2(c.x - T1.x, c.z - T1.z));
    const G = su([1.5, -m * 1.45]), g2 = su([.3, 0]); this.io.giudice(G.setY(this.io.pav(G.x, G.z)), Math.atan2(g2.x - G.x, g2.z - G.z)); const L = B.lista, um = L.map(h => h.s), a = Math.min(...um), z = Math.max(...um); let s0 = z + .52; if (s0 > w.L - .4 || (a > .95 && m < 0)) s0 = a - .52; if (s0 < .4) s0 = z + .52; const Q = this.io.punto(B.w, Math.max(.35, Math.min(w.L - .35, s0)), 2.35); this.tab.appendi(Q.pos, Q.n, Q.su); this.io.davanti(bi, dietro);
  }
  settore(k, riprende, primo) { this.passaggio(() => { const s = this.s; this.pulisci(); s.sett = k; s.fase = 'raduno'; this.io.monta({ dati: this.dati().slice(k * 5, k * 5 + 5), nome: 'Raduno', sigla: '' }); let b = [0, 1, 2, 3, 4].find(i => !this.chiuso(k * 5 + i)) ?? 0; this.davanti(b); this.conta = true; this.t = s.resta; this.minuto = this.t < 60; this.fermo = primo ? this.turno.prepara : 0; if (!primo) this.io.di(`Settore ${k + 1}: blocchi ${k * 5 + 1}-${k * 5 + 5}`, 3); this.salva(); }); }
  osserva(b, riprende) { this.passaggio(() => { this.s.b = b; this.pulisci(); this.monta(b); this.davanti(0, 1.3); this.vai('osserva', this.brevi ? BREVI.osserva : this.turno.osserva); this.s.fase = 'osserva'; if (!b) { this.salva(); this.io.voce('g_osserva'); } }); }
  chiuso(b) { const e = this.s.miei[this.s.turno]?.[b]; return !!e && (!!e.top || (this.turno.tentativi && e.tent >= this.turno.tentativi)); }
  indice(bi) { return this.turno.modo === 'raduno' ? this.s.sett * 5 + bi : this.s.b; }
  esito(bi) { const l = this.s.miei[this.s.turno], i = this.indice(bi); return l[i] || (l[i] = { top: 0, zona: 0, tent: 0 }); }
  // tutti gli altri provano gli stessi blocchi
  simula(k, bl) { const d = this.dati(k), T_ = this.F.turni[k], r = caso(this.s.seme + k * 100003 + (bl[0] + 1) * 7919); for (const i of this.s.vivi[k]) { const a = this.s.avv[i]; a.esiti[k] = a.esiti[k] || []; for (const b of bl) a.esiti[k][b] = provaBlocco(a, { dt: d[b][8], dz: d[b][9] }, r, { massimo: T_.tentativi || (T_.modo === 'finale' ? 4 : 5) }); } }
  finito() { // il blocco è chiuso: si passa al riposo, agli altri finalisti o alla classifica
    const s = this.s, T_ = this.turno; if (!s.miei[s.turno][s.b]) s.miei[s.turno][s.b] = { top: 0, zona: 0, tent: 0 }; this.simula(s.turno, [s.b]); this.io.riposa(); s.b++;
    if (T_.modo === 'finale' && this.modo === 0) return this.guarda(0); this.dopoBlocco();
  }
  dopoBlocco() { this.passaggio(() => { this.pulisci(); this.isola(); if (this.s.b >= this.turno.blocchi) this.finisceTurno(); else this.vai('riposo', this.brevi ? BREVI.riposo : this.turno.riposo || 300); }); }
  // ---------------------------------------------------------- FINALE: gli altri arrampicano davanti a te
  guarda(g) {
    const s = this.s, l = s.ord.filter(i => i >= 0); if (g >= l.length) return this.dopoBlocco(); this.passaggio(() => {
      this.pulisci(); s.b--; if (!g) { this.monta(s.b); } const B = this.io.blocchi()[0], w = this.io.pareti()[B.w]; if (!g) { this.davanti(0, 3.0); this.io.giudice(null); } if (!this.rivale || this.rivale.donna !== this.io.donna()) this.rivale = new Rivale(this.io.scene, this.io.mondo(), this.io.donna()); const a = s.avv[l[g]]; this.rivale.mondo = this.io.mondo(); this.rivale.prepara(a, B, 0, a.esiti[s.turno][s.b]); s.b++; this.g = g; this.gl = l; s.fase = 'guarda'; this.conta = false; this.io.di(`Tocca a ${a.nome}, pettorale ${a.pett}`, 3); });
  }
  // ---------------------------------------------------------- CLASSIFICA E PASSAGGIO DEL TURNO
  finisceTurno() {
    const s = this.s, k = s.turno, T_ = this.turno; if (T_.modo === 'raduno') this.simula(k, [...Array(T_.blocchi).keys()]); const L = this.ordine(k); s.pos[k] = Object.fromEntries(L.map(x => [x.a.id, x.pos])); this.L = L; const mio = L.find(x => x.a.io); this.mia = mio.pos;
    if (T_.passano) { const Q = qualificati(L, T_); s.vivi[k + 1] = Q.filter(x => !x.a.io).map(x => x.a.id); this.passa = Q.some(x => x.a.io); this.quanti = Q.length; this.io.voce(this.passa ? 'g_passi' : 'g_fuori'); } else { this.passa = false; this.quanti = 0; } this.vai('classifica'); if (!T_.passano) this.chiudi();
  }
  // gara finita per me: si completa per gli altri, si registra il risultato
  chiudi() {
    const s = this.s, car = this.io.car, g = car.d.gare; let L = this.L; for (let k = s.turno + 1; k < this.F.turni.length; k++) { s.miei[k] = []; this.simula(k, [...Array(this.F.turni[k].blocchi).keys()]); const p = s.pos[k - 1]; const M = classifica(s.vivi[k].map(i => Object.assign(s.avv[i], { id: i })), k, { prec: a => p[a.id] }); s.pos[k] = Object.fromEntries(M.map(x => [x.a.id, x.pos])); if (this.F.turni[k].passano) s.vivi[k + 1] = qualificati(M, this.F.turni[k]).map(x => x.a.id); L = M; } this.podio = L.slice(0, 3).map(x => x.a.nome);
    g.fatte[s.gara] = (g.fatte[s.gara] || 0) + 1; g.migliori[s.gara] = Math.min(g.migliori[s.gara] || 99, this.mia); if (s.turno === this.F.turni.length - 1 && this.mia <= 3) g.medaglie[this.mia - 1]++; this.nuova = 0;
    if (s.percorso && TAPPE[g.tappa]?.gara === s.gara && this.mia <= TAPPE[g.tappa].serve) { g.tappa++; this.nuova = g.tappa; } g.corso = null; car.cambia(); s.fase = 'fine'; this.conta = false; if (s.turno === this.F.turni.length - 1) this.io.voce(this.mia <= 3 ? 'g_medaglia' + this.mia : 'g_finita'); if (this.mia <= 3) this.io.festa(); this.mostra();
  }
  // ---------------------------------------------------------- PULSANTE "AVANTI"
  avanti(cosa) {
    if (this.occupato || !this.attiva) return; const s = this.s, f = s.fase; if (cosa === 'tutti') return this.dopoBlocco(); if (f === 'intro') { const q = this.ripresa; this.ripresa = null; if (q === 'riposo') return this.vai('riposo', 20); if (q === 'classifica') return this.passaggio(() => this.finisceTurno()); if (q === 'raduno') return this.settore(s.sett); return this.avviaTurno(s.turno); } if (f === 'riposo') return this.prepara(s.b); if (f === 'prepara') { this.t = Math.min(this.t, 3); return; }
    if (f === 'osserva') return s.b + 1 < this.turno.blocchi ? this.osserva(s.b + 1) : this.inizioFinale(); if (f === 'guarda') return this.guarda(this.g + 1);
    if (f === 'classifica') { if (this.passa) return this.avviaTurno(s.turno + 1); return this.chiudi(); } if (f === 'fine') return this.esci();
    if (f === 'arrampica' || f === 'raduno') { if (this.conf > 0) { this.conf = 0; if (this.tent) this.chiudiTent('ritiro'); f === 'raduno' ? this.passaggio(() => { this.pulisci(); this.isola(); this.finisceTurno(); }) : this.finito(); } else { this.conf = 4; this.io.di(f === 'raduno' ? 'Consegni il cartellino? Premi ancora per confermare' : 'Chiudi questo blocco? Premi ancora per confermare', 4); this.mostra(); } }
  }
  inizioFinale() { this.passaggio(() => { this.pulisci(); this.isola(); this.s.b = 0; this.vai('riposo', this.brevi ? 20 : 120); this.io.voce('g_isolamento'); }); }
  // ---------------------------------------------------------- CHE COSA SI PUÒ TOCCARE
  permette(h, piede) {
    if (!this.attiva) return null; const f = this.s.fase; if (this.occupato) return 'attendi'; if (f === 'prepara' || (f === 'raduno' && this.fermo > 0)) return 'g_aspetta'; if (f === 'osserva') return h.start && !piede ? null : 'g_solo_partenza'; if (f !== 'arrampica' && f !== 'raduno') return 'g_isolamento'; if (this.chiude || this.deveTerra) return 'attendi';
    if (h.blocco !== null && h.blocco !== undefined && !this.tent && this.chiuso(this.indice(h.blocco))) return this.esito(h.blocco).top ? 'g_gia_top' : 'g_tentativi'; return null;
  }
  // ---------------------------------------------------------- TENTATIVI
  segui(dt) {
    if (this.chiude) return; const a = this.io.atl(), s = this.s, su = a.modo === 'parete' && a.attaccato, aria = su && a.piedi.every(p => p.tipo !== 'terra'); this.tSu = aria ? (this.tSu || 0) + dt : 0; if (this.deveTerra) { if (!a.attaccato && a.modo === 'terra') { this.deveTerra = false; a.soloParete = false; } return; }
    if (s.fase === 'osserva') { if (this.tSu > .3 && this.io.prima()) { this.tSu = 0; this.giallo(); } return; } /* solo in prima persona: altrimenti i piedi li muove il gioco, non sarebbe colpa tua */ let q = this.tent;
    if (!q) { if (this.tSu < .12) return; let b = a.via; if (b === null) { const M = a.H.filter(h => h.presa); if (M.every(h => h.presa.start)) return; b = M[0].presa.blocco ?? null; } /* finché tocchi solo le START si aspetta l'altra mano: niente tentativo */ if (b === null || b === undefined) return; const e = this.esito(b); e.tent++; q = this.tent = { b, n: e.tent, ok: a.via !== null && a.valida, z: 0, terra: 0 }; a.soloParete = true; if (!q.ok) return this.chiudiTent('partenza'); this.mostra(); return; }
    const e = this.esito(q.b); if (q.ok && !a.valida) return this.chiudiTent('altro'); if (q.ok && !e.zona) { q.z = a.H.some(h => h.presa?.zona && h.presa.blocco === q.b && !h.blocco) ? q.z + dt : 0; if (q.z > .55) { e.zona = q.n; this.io.voce('g_zona', true); this.io.zona(); this.io.di(`Zona presa al tentativo ${q.n}: ${virg(punti(e))} punti`, 3); this.mostra(); } }
    q.terra = su && a.piedi.some(p => p.tipo === 'terra' && p.t >= 1) ? q.terra + dt : 0; if (q.terra > .4) return this.chiudiTent('tocco'); if (!a.attaccato && a.modo === 'terra') this.chiudiTent(null);
  }
  chiudiTent(m) {
    const q = this.tent; this.tent = null; const e = this.esito(q.b); if (m) { this.deveTerra = true; this.io.giu(); const t = { partenza: ['g_partenza', 'Partenza non valida: mani sulle due prese START, poi stacca i piedi'], altro: ['g_altro', 'Presa di un altro blocco: tentativo finito'], tocco: ['g_tocco', 'Hai toccato il materasso: tentativo finito'], tempo: ['g_tempo', 'Tempo scaduto'] }[m]; if (t) { this.io.voce(t[0], true); this.io.di(t[1], 4); } } else this.io.atl().soloParete = false;
    if (!e.top && this.turno.tentativi && e.tent >= this.turno.tentativi) { this.io.voce('g_tentativi'); this.io.di(`Blocco ${this.indice(q.b) + 1}: hai finito i ${this.turno.tentativi} tentativi`, 4); } if (this.turno.modo === 'raduno') this.salva(); this.mostra();
  }
  giallo() { const s = this.s; s.gialli++; this.deveTerra = true; this.io.giu(); if (s.gialli >= 2) { this.io.voce('g_rosso', true); this.io.di('Secondo cartellino giallo: rosso. Sei fuori dalla gara', 6); this.squalifica(); } else { this.io.voce('g_giallo', true); this.io.di('Cartellino giallo: in osservazione i piedi restano a terra. Al secondo sei fuori', 6); } }
  squalifica() { const s = this.s; this.L = this.ordine(s.turno); this.mia = this.L.length; this.passaggio(() => { this.pulisci(); this.isola(); s.miei[s.turno] = []; const k = s.turno; this.simula(k, [...Array(this.turno.blocchi).keys()]); const L = this.ordine(k); s.pos[k] = Object.fromEntries(L.map(x => [x.a.id, x.pos])); this.L = L; this.mia = L.length; this.rosso = true; if (this.turno.passano) s.vivi[k + 1] = qualificati(L.filter(x => !x.a.io), this.turno).map(x => x.a.id); this.chiudi(); }); }
  // eventi dell'arrampicatore. Torna true se ci pensa la gara
  evento(n, b) {
    if (!this.attiva) return false; const s = this.s, f = s.fase; if (n === 'via') { if (f === 'arrampica' || f === 'raduno') this.io.di(this.turno.modo === 'raduno' ? `Blocco ${this.indice(b) + 1}: partenza valida` : 'Partenza valida', 2); return true; } if (n === 'altro') return true;
    if (n === 'top') { const q = this.tent; if (!q || !q.ok || q.b !== b || !(f === 'arrampica' || f === 'raduno')) return true; const e = this.esito(b); e.top = q.n; if (!e.zona) e.zona = q.n; this.io.alza(2.6); this.io.festa(); this.io.voce('g_top', true); this.io.di(`Top al tentativo ${q.n}: ${virg(punti(e))} punti`, 5); this.chiude = 2.8; this.tent = null; this.mostra(); return true; } return false;
  }
  // ---------------------------------------------------------- CICLO
  // quanto corre il tempo: la velocità scelta nel cruscotto, ma normale appena si va in parete, durante un tentativo e nell'ultimo minuto di un blocco
  get arrampica() { const a = this.io.atl(); return a.attaccato || a.modo !== 'terra' || !!(a.att || a.meta || a.mossa || this.tent || this.chiude || this.deveTerra); }
  get stretto() { const f = this.s.fase; return f === 'arrampica' || (f === 'raduno' && !(this.fermo > 0)); }
  velocita() { const v = this.io.op.val('veloce'), f = this.s.fase; return v === 1 || (f !== 'guarda' && this.arrampica) || (this.stretto && this.t <= 60) ? 1 : v; }
  aggiorna(dt, fermo) {
    if (!this.attiva) { this.k = 1; return; } this.tab.aggiorna(); if (fermo || this.occupato) return; const s = this.s, f = s.fase, k = this.velocita(), dv = dt * k; if (k !== this.k) { this.k = k; this.tab.passo(this.io.op.val('veloce') === 1 ? '' : 'x' + k); this.hud(); } if (this.conf > 0 && (this.conf -= dt) <= 0) this.mostra(); this.adesso = (this.adesso || 0) + dt; if (this.adesso > .5) { this.adesso = 0; this.hud(); }
    if (f === 'guarda') { const R = this.rivale; R.aggiorna(dt, this.io.fis(), k); if (R.fine && R.atl.modo === 'terra' && !R.atl.att && R.t > 1.2) this.guarda(this.g + 1); if (R.top && !this.gt) { this.gt = true; this.io.festa(); this.mostra(); } if (!R.top) this.gt = false; return; }
    if (f === 'raduno' && this.fermo > 0) { this.fermo -= dv; this.tab.tempo(this.fermo, mmss(this.fermo)); if (this.fermo <= 0) { this.segnale(); } return; }
    if (this.conta) { const p = this.t; this.t = Math.max(k > 1 && this.stretto && p > 60 ? 60 : 0, this.t - dv); this.tab.tempo(this.t); if (f === 'raduno') s.resta = this.t; const corre = f === 'arrampica' || f === 'raduno'; if (corre && !this.minuto && this.t <= 60 && p > 60) { this.minuto = true; this.io.suono('minuto'); this.io.voce('g_minuto', true); } if (corre && Math.ceil(this.t) !== Math.ceil(p) && this.t <= 5 && this.t > 0) this.io.suono('tic');
      if (this.t <= 0 && !this.chiude) { if (f === 'prepara') { this.segnale(); this.vai('arrampica', this.turno.tempo); } else if (f === 'arrampica') { this.io.suono('fine'); if (this.tent) this.chiudiTent('tempo'); else this.io.voce('g_tempo', true); return this.finito(); } else if (f === 'raduno') { this.io.suono('fine'); if (this.tent) this.chiudiTent('tempo'); return this.passaggio(() => { this.pulisci(); this.isola(); this.finisceTurno(); }); } else if (f === 'riposo') return this.prepara(s.b); else if (f === 'osserva') return this.avanti(); } }
    if (f === 'arrampica' || f === 'raduno' || f === 'osserva') this.segui(dt);
    if (this.chiude && (this.chiude -= dt) <= 0) { this.chiude = 0; if (f === 'arrampica') this.finito(); else { this.deveTerra = true; this.io.giu(); if (this.s.miei[s.turno].every((e, i) => this.chiuso(i))) this.passaggio(() => { this.pulisci(); this.isola(); this.finisceTurno(); }); else this.mostra(); } }
  }
  segnale() { this.io.suono('via'); this.io.voce('g_via', true); this.io.di('Via!', 1.5); }
  // ---------------------------------------------------------- COSA SI LEGGE
  righe(L, n = 10) { const i = L.findIndex(x => x.a.io), f = (x, linea) => ({ pos: x.pos, nome: `${x.a.nome}`, top: `${x.s.top} top (${x.s.tTop})`, zone: `${x.s.zone} zone (${x.s.tZona})`, punti: virg(x.s.punti), io: x.a.io, linea }); if (i < n || L.length <= n) return L.slice(0, n).map(x => f(x)); return [...L.slice(0, n - 3).map(x => f(x)), f(L[i - 1], true), f(L[i]), ...(L[i + 1] ? [f(L[i + 1])] : [])]; }
  mostra() {
    const s = this.s; if (!s || !this.attiva) return; const G = GARE[s.gara], T_ = this.turno, f = s.fase, d = { titolo: G.nome, sotto: `${this.F.nome} · regolamento ${ANNO}`, bottoni: [] }, av = (t, on = true) => d.bottoni.push([t, () => this.avanti(), on]), mio = s.miei[s.turno], cas = (att = -1) => { d.caselle = { e: mio, n: T_.blocchi, att }; d.punti = somma(mio).punti; }, C2 = this.modo === 2;
    if (f === 'intro') { d.testo = this.F.turni.map(t => `${t.nome}: ${t.blocchi} blocchi${t.modo === 'raduno' ? `, ordine libero, ${Math.round((this.brevi ? BREVI.raduno : t.tempo) / 60)} minuti, massimo ${t.tentativi} tentativi per blocco` : `, ${t.tempo / 60} minuti per blocco`}${t.passano ? `, passano in ${t.passano}` : ''}`); d.testo.push('', 'Top 25 punti, zona 10. Ogni tentativo fallito toglie 0,1 punti.', `Difficoltà: ${LIVELLI[G.liv]} (${G.liv} di 4). Atleti: ${this.F.atleti}. Il tuo pettorale è il ${s.pett}.`, ...(s.percorso ? [TAPPE.find(t => t.gara === s.gara).testo + '.'] : [])); av(this.ripresa && this.ripresa !== 'intro' ? 'Riprendi la gara' : s.turno ? 'Continua' : 'Comincia'); }
    else if (f === 'prepara' || f === 'arrampica') { d.ora = true; d.sotto = `${T_.nome}, blocco ${s.b + 1} di ${T_.blocchi}`; const e = mio?.[s.b]; d.testo = [f === 'prepara' ? 'Preparati: si parte al segnale' : `Tentativi: ${e?.tent || 0}   Zona: ${e?.zona ? 'sì' : 'no'}   Top: ${e?.top ? 'sì' : 'no'}`]; cas(s.b); if (f === 'arrampica') av(this.conf > 0 ? 'Confermi? Il blocco si chiude' : 'Ho finito questo blocco', this.conf > 0); }
    else if (f === 'raduno') { d.ora = true; d.sotto = `Raduno, settore ${s.sett + 1} di 2 (blocchi ${s.sett * 5 + 1}-${s.sett * 5 + 5})`; d.testo = ['Scegli tu l’ordine. Cinque tentativi per blocco.']; cas(this.tent ? this.indice(this.tent.b) : -1); if (!this.tent) { d.bottoni.push([`Vai al settore ${2 - s.sett}`, () => this.settore(1 - s.sett)]); av(this.conf > 0 ? 'Confermi? Il raduno finisce' : 'Consegna il cartellino', this.conf > 0); } }
    else if (f === 'osserva') { d.ora = true; d.sotto = `Osservazione, blocco ${s.b + 1} di ${T_.blocchi}`; d.testo = ['Studia il blocco. Puoi toccare solo le prese START, con i piedi a terra.']; av(s.b + 1 < T_.blocchi ? 'Blocco successivo' : 'Ho finito di osservare'); }
    else if (f === 'riposo') { d.ora = true; d.sotto = `${T_.nome}: riposo, poi blocco ${s.b + 1} di ${T_.blocchi}`; cas(); if (!C2 && s.b) d.righe = this.righe(this.ordine(), 7); else d.testo = [s.b ? 'Sei in isolamento: i blocchi sono coperti.' : 'Sei in isolamento. Tra poco tocca a te.']; av('Salta l’attesa'); }
    else if (f === 'guarda') { const a = s.avv[this.gl[this.g]], e = a.esiti[s.turno][s.b - 1]; d.sotto = `Finale, blocco ${s.b}: arrampica ${a.nome}`; d.testo = [`Pettorale ${a.pett}, alto ${a.alt.toFixed(2).replace('.', ',')} m`, this.rivale?.fine ? (e.top ? `Top al tentativo ${e.top}` : e.zona ? `Zona al tentativo ${e.zona}` : 'Nessuna zona') : 'In parete']; d.righe = this.righe(this.ordine(), 6); av('Prossimo atleta'); d.bottoni.push(['Salta tutti', () => this.avanti('tutti')]); }
    else if (f === 'classifica') { d.sotto = `${T_.nome}: classifica`; d.testo = [this.passa ? `Passi il turno${C2 ? '' : ` da ${this.mia}°`}: siete in ${this.quanti}.` : `Ti fermi qui${C2 ? '' : `: ${this.mia}° posto`}.`]; if (C2) cas(); else d.righe = this.righe(this.L, 10); av(this.passa ? `Vai alla ${this.F.turni[s.turno + 1].nome.toLowerCase()}` : 'Continua'); }
    else if (f === 'fine') { const g = this.io.car.d.gare; d.sotto = this.rosso ? 'Squalifica: due cartellini gialli' : 'Gara finita'; d.testo = [this.mia <= 3 && s.turno === this.F.turni.length - 1 ? `${ORD[this.mia]} posto! Medaglia ${['d’oro', 'd’argento', 'di bronzo'][this.mia - 1]}.` : `Il tuo posto: ${this.mia}° su ${this.F.atleti}.`, ...(this.mia > 1 && this.podio ? [`Podio: ${this.podio.join(', ')}.`] : []), ...(s.percorso ? [this.nuova ? (this.nuova < TAPPE.length ? `Tappa superata! La prossima è: ${GARE[TAPPE[this.nuova].gara].nome}.` : 'Percorso completato: sei sul podio del Campionato Italiano!') : `Tappa da riprovare. ${TAPPE.find(t => t.gara === s.gara).testo}.`] : [])]; if (!C2) d.righe = this.righe(this.L, 7); else cas(); av('Esci dalla gara'); }
    this.tab.mostra(d); this.hud();
  }
  hud() { // riga in alto al computer
    const s = this.s; if (!s || !this.attiva) return; const f = s.fase, T_ = this.turno, corre = ['prepara', 'arrampica', 'raduno', 'riposo', 'osserva'].includes(f), e = f === 'raduno' ? this.tent && this.esito(this.tent.b) : s.miei[s.turno]?.[s.b], nm = { intro: 'Presentazione', classifica: 'Classifica', fine: 'Gara finita', guarda: 'Finale: gli altri atleti', riposo: `Riposo, poi blocco ${s.b + 1} di ${T_.blocchi}`, osserva: `Osservazione, blocco ${s.b + 1} di ${T_.blocchi}` }[f] || `${T_.nome}, blocco ${f === 'raduno' ? (this.tent ? this.indice(this.tent.b) + 1 : 'a scelta') : `${s.b + 1} di ${T_.blocchi}`}`;
    const ve = this.io.op.val('veloce') === 1 ? '' : `x${this.k || 1}`; this.io.hud({ nome: nm, tempo: corre ? mmss(f === 'raduno' && this.fermo > 0 ? this.fermo : this.t) + (ve && ` · ${ve}`) : f === 'guarda' ? ve : '', stretto: this.t <= 60 && (f === 'arrampica' || f === 'raduno'), info: f === 'arrampica' || (f === 'raduno' && this.tent) ? `Tentativi ${e?.tent || 0}${e?.top ? ' · Top' : e?.zona ? ' · Zona presa' : ''}` : `${virg(somma(s.miei[s.turno]).punti)} punti`, tasto: { arrampica: this.conf > 0 ? 'N: confermi?' : 'N: ho finito', raduno: this.conf > 0 ? 'N: confermi?' : 'N: consegna', prepara: '', guarda: 'N: prossimo', intro: 'N: comincia', fine: 'N: esci' }[f] ?? 'N: avanti' });
  }
}
