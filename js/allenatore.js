// ALLENATORE del campus board: sceglie gli esercizi in base al livello di Pietro, conta, corregge, fa recuperare
import * as T from '../lib/three.module.min.js?v=6';
// k: corsia (0 listelli piccoli, 1 medi, 2 cilindri); seq: listelli da toccare; min: livello minimo
const ES = [
  { id: 'sosp_c', min: 0, nome: 'Sospensione sui cilindri', k: 2, tieni: 5, rip: 3, rec: 14, dice: 'Appeso ai cilindri, cinque secondi' },
  { id: 'coppia', min: 0, nome: 'Salita accoppiata', k: 2, tipo: 'coppia', seq: [1, 2, 3], rip: 3, rec: 16, dice: 'Una mano sale, l’altra la raggiunge: cilindri 1, 2, 3' },
  { id: 'sosp_m', min: 20, nome: 'Sospensione sui listelli medi', k: 1, tieni: 6, rip: 3, rec: 16, dice: 'Appeso ai listelli medi, sei secondi' },
  { id: 'scala_c', min: 26, nome: 'Scaletta sui cilindri', k: 2, seq: [1, 2, 3, 4, 5], rip: 3, rec: 18, dice: 'Mani alternate sui cilindri, dall’1 al 5' },
  { id: 'scala_m', min: 42, nome: 'Scaletta sui listelli medi', k: 1, seq: [1, 2, 3, 4, 5], rip: 3, rec: 20, dice: 'Mani alternate sui listelli medi, dall’1 al 5' },
  { id: 'salto_m', min: 55, nome: 'Salto di un listello', k: 1, seq: [1, 3, 5, 7], rip: 3, rec: 22, dice: 'Uno sì e uno no: 1, 3, 5, 7' },
  { id: 'uno47', min: 68, nome: 'Uno, quattro, sette', k: 1, seq: [1, 4, 7], rip: 3, rec: 24, dice: 'Movimenti lunghi: 1, 4, 7' },
  { id: 'scala_p', min: 76, nome: 'Scaletta sui listelli piccoli', k: 0, seq: [1, 2, 3, 4, 5], rip: 3, rec: 24, dice: 'Mani alternate sui listelli piccoli, dall’1 al 5' },
  { id: 'doppi', min: 84, nome: 'Lanci doppi', k: 2, tipo: 'doppio', seq: [1, 2, 3], rip: 3, rec: 26, soloPrima: true, dice: 'Le due mani insieme: 1, 2, 3' },
  { id: 'uno47p', min: 92, nome: 'Uno, quattro, sette sui piccoli', k: 0, seq: [1, 4, 7], rip: 3, rec: 26, dice: 'Listelli piccoli: 1, 4, 7' }];
export class Preparatore {
  constructor(scene, o) { Object.assign(this, o); this.st = 'via'; this.t = 0; this.barra = new T.Mesh(new T.BoxGeometry(.48, .075, .012), new T.MeshBasicMaterial({ color: '#ffd23a', transparent: true, opacity: .8 })); this.barra.visible = false; scene.add(this.barra); this.centro = new T.Vector3(4.7, 0, 5.7); this.tac = 0; }
  get lv() { return this.car.d.potenza * .6 + this.car.d.dita * .4; }
  di(voce, testo, sec = 4) { const d = this.audio.parla(voce, true) || 1.6; if (testo) this.msg.di(testo, sec); this.npc.parla = d; this.npc.gesto = d + .6; return d; }
  programma() { const p = ES.filter(e => e.min <= this.lv && !(e.soloPrima && this.vista() !== 'prima')), s = p.filter(e => e.tieni), d = p.filter(e => !e.tieni); this.lista = [s[Math.max(0, s.length - 2)], ...(d.length > 1 ? [d[d.length - 2], d[d.length - 1]] : [d[0]])]; this.n = 0; }
  segna(k, n) { this.barra.visible = !!n; if (!n) return; const h = this.mondo.prese.filter(q => q.campus && q.campus.k === k && q.campus.n === n); this.barra.position.copy(h[0].pos).add(h[1].pos).multiplyScalar(.5).addScaledVector(h[0].n, h[0].d + .014).addScaledVector(h[0].su, k === 2 ? -.005 : 0); const M = new T.Matrix4().makeBasis(h[0].su.clone().cross(h[0].n), h[0].su, h[0].n); this.barra.quaternion.setFromRotationMatrix(M); }
  spiega() { this.e = this.lista[this.n]; this.r = 0; this.err = 0; this.st = 'spiega'; this.t = this.di('es_' + this.e.id, `Esercizio ${this.n + 1} di ${this.lista.length}: ${this.e.nome}. ${this.e.dice}`, 8) + .6; this.segna(this.e.k, 1); }
  attendi() { this.st = 'attendi'; this.i = 1; this.t = 0; this.su = 0; this.segna(this.e.k, 1); }
  smetti() { this.st = 'via'; this.barra.visible = false; }
  aggiorna(dt, testa) {
    const lon = Math.hypot(testa.x - this.centro.x, testa.z - this.centro.z), atl = this.atl(), H = atl.H, pr = H.map(h => h.presa?.campus || null), qui = lon < (this.vista() === 'prima' ? 2.6 : 7) && testa.y < 4.6 && (this.vista() === 'prima' || Math.hypot(atl.pos.x - 4.7, atl.pos.z - 5.7) < 1.7); this.t -= dt;
    if (this.st === 'via') { if (qui) { this.fuori = 0; if (this.finita && this.finita > 0) { this.finita -= dt; return; } if (this.car.modo === 2 && this.car.d.stanchezza > 80) { this.di('all_stop', 'Sei troppo stanco: riposa, i muscoli crescono nel recupero', 6); this.finita = 40; return; } this.programma(); this.st = 'saluto'; this.t = this.di('all_ciao', 'Ciao! Oggi lavoriamo al campus: ti dico io cosa fare', 5) + .3; } return; }
    if (!qui && !atl.attaccato) { this.fuori = (this.fuori || 0) + dt; if (this.fuori > 4) return this.smetti(); } else this.fuori = 0; this.barra.material.opacity = .55 + .35 * Math.sin((this.tac += dt) * 5);
    const e = this.e, due = n => pr[0] && pr[1] && pr[0].n === n && pr[1].n === n && pr[0].k === e.k && pr[1].k === e.k, una = n => pr.some(p => p && p.n === n && p.k === e.k);
    switch (this.st) {
      case 'saluto': if (this.t < 0) this.spiega(); break;
      case 'spiega': if (this.t < 0) { this.attendi(); if (!atl.attaccato) this.di('all_pronto', 'Due mani sul listello illuminato, poi parti', 5); } break;
      case 'attendi': if (due(1)) { this.st = 'esegui'; this.su = 0; this.i = 1; this.passo(); if (e.tieni) this.detto = 0; } break;
      case 'esegui':
        if (atl.modo === 'terra' && !atl.attaccato) { this.err++; this.car.stimola(.1, .2, 0); if (this.err >= 2 && this.lista[this.n].min > 0) { const g = ES.filter(q => q.min < e.min && !!q.tieni === !!e.tieni).pop(); if (g) { this.lista[this.n] = g; this.st = 'cambio'; this.t = this.di('all_facile', 'Facciamo un passo indietro: esercizio più semplice', 4) + .4; this.dopo = () => this.spiega(); return; } } this.recupera(this.di('all_riprova', 'Niente paura: riposa e riprova', 3), e.rec * .7); return; }
        if (e.tieni) { if (pr[0] && pr[1]) { this.su += dt; this.car.stimola(.16 * dt, .06 * dt, .03 * dt); const s = Math.floor(this.su); if (s > this.detto && s < e.tieni) { this.detto = s; this.audio.parla('n' + s, true); this.msg.di(`${s} di ${e.tieni}`, 1); } if (this.su >= e.tieni) this.fatta(); } }
        else if (this.i < e.seq.length) { const n = e.seq[this.i]; if (e.tipo ? due(n) : una(n)) { this.car.stimola(.12, .3 * (n - e.seq[this.i - 1]) * (e.tipo === 'doppio' ? 1.6 : 1), 0); this.i++; this.passo(); } }
        else if (due(e.seq[e.seq.length - 1])) { this.su += dt; if (this.su > .35) this.fatta(); } break;
      case 'recupero': { const s = Math.ceil(this.t); if (s !== this.sec && s > 0 && !atl.attaccato) { this.sec = s; if (s % 5 === 0 || s <= 3) this.msg.di(`Recupero: ${s} secondi. Scuoti le braccia`, 1.6); } if (atl.attaccato && this.t < 1) this.t = 1; if (this.t < 0) { if (this.r >= e.rip) { this.n++; if (this.n >= this.lista.length) return this.chiudi(); this.st = 'cambio'; this.t = this.di('all_cambio', 'Passiamo al prossimo esercizio', 3) + .3; this.dopo = () => this.spiega(); } else { this.di(this.r === e.rip - 1 ? 'all_ultima' : 'all_ancora', this.r === e.rip - 1 ? 'Ultima ripetizione!' : 'Pronto? Un’altra', 3); this.attendi(); } } break; }
      case 'cambio': if (this.t < 0 && !atl.attaccato) this.dopo(); break;
    }
  }
  passo() { const e = this.e; if (e.tieni) return this.segna(e.k, 0); const n = e.seq[Math.min(this.i, e.seq.length - 1)]; this.segna(e.k, n); if (this.i > 1) this.audio.tic(); if (this.i === e.seq.length && !e.tipo) this.msg.di('Unisci le mani sull’ultimo listello', 2); }
  fatta() { this.r++; this.car.d.ripetizioni++; this.car.stimola(.35, .5, .1); this.segna(0, 0); const d = this.di(['all_bene', 'all_ottimo', 'all_spalle'][this.r % 3], `Fatta! ${this.r} di ${this.e.rip}. Scendi e riposa`, 3); this.recupera(d, this.e.rec); }
  recupera(d, s) { this.st = 'recupero'; this.t = d + s; this.sec = 99; this.segna(0, 0); if (this.car.modo === 2 && this.car.d.stanchezza > 85) { this.st = 'cambio'; this.t = 2.5; this.dopo = () => { this.di('all_stop', 'Basta così per oggi: adesso serve riposo', 6); this.finita = 60; this.smetti(); }; } }
  chiudi() { this.car.d.sedute++; this.car.cambia(); this.audio.festa(); this.di('all_fine', `Seduta finita! ${this.car.modo === 2 ? 'Dormi bene: domani sarai più forte' : 'Pietro è più forte'}`, 6); this.finita = 25; this.smetti(); }
}
