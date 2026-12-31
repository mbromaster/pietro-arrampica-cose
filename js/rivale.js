// RIVALE: un finalista che arrampica davvero, con lo stesso motore di Pietro. Un solo corpo, che cambia aspetto per ogni atleta
import * as T from '../lib/three.module.min.js?v=17';
import { Corpo, Mano, PELLI } from './corpo.js?v=17';
import { Arrampicatore } from './arrampicatore.js?v=17';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), MAG = ['#c0392b', '#2d7d46', '#e0a21a', '#6b4fa3', '#2b2f33'], CAP = ['#2a1b13', '#5b3f2b', '#8a6a3f', '#1a1512', '#b08a4e'], PAN = ['#3a3f45', '#5a4a3a', '#2f4858', '#444b3a', '#26292d'];
export class Rivale {
  constructor(scene, mondo, donna) {
    this.donna = donna; this.k = new Corpo(donna, { passo: .0165, volto: .0082 }); this.mani = [new Mano(0, .0042), new Mano(1, .0042)]; this.mondo = mondo; scene.add(...this.k.parti, ...this.mani.map(m => m.mesh)); this.f = V(); this.p = { polsi: [], caviglie: [], punte: [], qmani: [], gomiti: [], cer: [], ginocchia: [], gin: [], spalle: [V(), V()] }; const nul = () => {};
    this.atl = new Arrampicatore(mondo, new Proxy({}, { get: (_, n) => n === 'top' ? () => { this.fatto = true; } : nul })); this.atl.preparazione = () => .15; this.atl.recTerra = 1; this.vis(false);
  }
  vis(v) { this.attivo = v; this.k.mostra(v, false); this.k.stampa.visible = false; for (const m of this.mani) m.mesh.visible = v; }
  // B = blocco montato (BLOCCHI[i]), e = esito già deciso { top, zona, tent }
  prepara(a, B, bi, e) {
    const A = this.atl, w = this.mondo.pareti[B.w], pelle = PELLI[a.tinta % 2]; A.mondo = this.mondo; const alt = B.arena ? Math.max(1.57, a.alt) : a.alt; A.statura(alt, this.donna ? .168 : .19); this.k.statura(alt); this.k.capelli = CAP[a.capelli]; this.k.pantaloni = PAN[(a.tinta + a.capelli) % 5]; this.k.vesti(a.pett % 2, a.pett % 3 !== 1); this.k.colora(pelle, MAG[a.tinta]); this.k.gara(true, a.pett); this.mani.forEach(m => { m.colora(pelle, 0, .4); m.gesso = .4; m.mesh.scale.setScalar((this.donna ? .93 : 1) * A.D.km); });
    A.lascia(0); A.lascia(1); A.mossa = A.coda = A.meta = A.gessoT = A.att = null; A.modo = 'terra'; A.aTerra(); A.w = w; A.dir.copy(w.n); A.pos.copy(B.punto).addScaledVector(w.n, .95); if (B.da) A.pos.copy(w.o).addScaledVector(w.u, B.da[0]).addScaledVector(w.n, B.da[1]); A.pos.y = .32; A.volo = A.corsa = A.dond = null; A.assesta(); this.B = B; this.bi = bi; this.e = e; this.fatto = false;
    // si vedono al massimo due tentativi: uno fallito, se c'è, e l'ultimo
    this.prove = []; const f = p => Math.max(2, Math.min(B.mani - 2, p)), z = B.zona; if (e.top) { if (e.top > 1) this.prove.push(f(e.zona && e.zona < e.top ? z + 1 + (a.pett % 2) : z)); this.prove.push(99); } else if (e.zona) this.prove.push(f(z + 1 + (a.pett % 3))); else this.prove.push(f(z - (a.pett % 2))); this.n = 0; this.t = 0; this.passo = -1; this.vis(true); this.fine = false;
  }
  // k = velocità del tempo: più passi piccoli nello stesso fotogramma, poi si disegna una volta sola
  aggiorna(dt, vmax, k = 1) { if (!this.attivo) return; const tot = dt * k, n = Math.max(1, Math.ceil(tot / .042)), t0 = performance.now(); for (let j = 0; j < n; j++) { this.avanza(tot / n, vmax); if (performance.now() - t0 > 6) break; } this.disegna(dt); }
  avanza(dt, vmax) {
    const A = this.atl, B = this.B; this.t += dt; if (A.modo === 'parete') A.stanca(dt, .2); A.regole(dt); A.aggiornaAllenatore(dt, vmax);
    if (!this.fine) {
      if (this.passo < 0) { if (this.t > 1.1 && A.modo === 'terra' && !A.att) { this.passo = 0; const o = [[0, 0], [1, 1]]; let m = B.prima; if (B.arena) { const V_ = B.dati.via; if (V_[0][0] === 'corsa') o.length = 0; for (const v of V_) o.push([v[0], B.lista.indexOf(B.punti.get(v[v.length - 1])), v[1]]); } else { for (let k = 2; k < B.mani; k++) { o.push([m, k]); m = 1 - m; } o.push([m, B.mani - 1]); } this.ord = o; this.fatto = false; } }
      else if (A.modo === 'terra' && !A.meta && !A.mossa && this.passo > (B.corsa ? 0 : 1) && !A.att) { this.n++; this.passo = -1; this.t = -.6; if (this.n >= this.prove.length) this.fine = true; }
      else if (this.fatto) { this.fine = true; this.top = true; this.t = 0; }
      else if (!A.mossa && !A.volo && !A.corsa && !A.meta && !A.coda?.length && this.t > (B.arena ? .5 : .22)) { const lim = this.prove[this.n], q = this.ord[this.passo]; if (q && q[1] > lim && B.arena && (typeof q[0] === 'string' || A.portata(q[0], B.lista[q[1]])?.lancio)) { this.salta(q, false); this.passo++; this.t = 0; } else if (q && q[1] > lim) { if (this.t > .7) { A.cadi(); this.t = 0; } } else if (q) { const r = B.arena ? this.salta(q, true) : A.ordina(q[0], B.lista[q[1]]); this.passo++; this.t = 0; if (r) A.cadi(); } else if (this.t > 3) A.cadi(); }
      else if (A.mossa || A.meta || A.volo || A.corsa) this.t = Math.min(this.t, .1);
    } else if (this.top && this.t > 1.6 && A.modo === 'parete') { A.cadi(); this.top = false; }
  }
  salta(q, si) { const A = this.atl, h = this.B.lista[q[1]]; return q[0] === 'due' ? A.ordinaDue(h, si) : q[0] === 'corsa' ? A.ordinaCorsa(h, q[2] === 'due', q[2] === 'due' ? 1 : q[2], si) : A.ordina(q[0], h, si); }
  disegna(dt) {
    const A = this.atl, p = this.p; p.bacino = A.bacino; p.petto = A.petto; p.dx = A.dx; p.su = A.su; p.dxB = A.dxB; p.suB = A.suB; p.terra = A.modo !== 'parete'; p.w = A.w; p.sguardo = A.sguardo;
    for (let i = 0; i < 2; i++) { const H = A.H[i], m = this.mani[i]; p.spalle[i].copy(A.B[i].S); p.polsi[i] = H.polso; p.caviglie[i] = A.piedi[i].pos; p.punte[i] = A.piedi[i].punta; p.qmani[i] = H.quat; p.gomiti[i] = H.gomito; p.cer[i] = A.B[i].cer; p.ginocchia[i] = A.Gb[i].K; p.gin[i] = A.Gb[i].g; m.mesh.position.copy(H.polso); m.mesh.quaternion.copy(H.quat); m.forma(H.dita || H.forma, H.pieg, dt); this.f.subVectors(H.polso, H.gomito); if (this.f.lengthSq() > 1e-6) m.avambraccio(this.f.normalize()); } A.libera(p, dt); this.k.posa(p);
  }
}
