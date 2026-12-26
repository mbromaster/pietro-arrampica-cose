// SUONI creati dal codice + VOCE italiana (file mp3 inclusi)
const FRASI = ['benvenuto', 'via', 'ingresso', 'birra', 'aranciata', ...['bianco', 'giallo', 'verde', 'blu', 'rosso', 'nero'].map(c => 'col_' + c), ...Array.from({ length: 11 }, (_, i) => 'allest_' + (i + 1)), 'top', 'top2', 'caduta', 'caduta2', 'presa_cede', 'magnesite', 'allenatore2', 'mano_sx', 'mano_dx', 'piede_sx', 'piede_dx', 'prima_mani', 'piede_lontano', 'piede_alto', 'prima_persona', 'prima_terra', 'lontana', 'altro_colore'];
export class Audio2 {
  constructor() { this.voci = {}; this.dati = {}; for (const f of FRASI) fetch(`audio/${f}.mp3`).then(r => r.arrayBuffer()).then(b => this.dati[f] = b).catch(() => {}); }
  async avvia() {
    if (this.c) return this.c.resume();
    const c = this.c = new (window.AudioContext || window.webkitAudioContext)(); this.vS = c.createGain(); this.vV = c.createGain(); this.vS.connect(c.destination); this.vV.connect(c.destination); this.applica();
    const n = c.sampleRate, b = this.rum = c.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; f.type = 'lowpass'; f.frequency.value = 170; g.gain.value = .035; s.connect(f).connect(g).connect(this.vS); s.start(); // ventilazione
    for (const f of FRASI) if (this.dati[f]) c.decodeAudioData(this.dati[f].slice(0)).then(b => this.voci[f] = b).catch(() => {});
  }
  volumi(s, v) { this.gs = s; this.gv = v; this.applica(); }
  applica() { if (this.c) { this.vS.gain.value = this.gs ?? .8; this.vV.gain.value = this.gv ?? 1; } }
  parla(id, forza) {
    if (!this.c || !this.voci[id] || !(this.gv ?? 1)) return; const t = this.c.currentTime;
    if (this.fine > t) { if (!forza) return; try { this.src.stop(); } catch {} }
    const s = this.src = this.c.createBufferSource(); s.buffer = this.voci[id]; s.connect(this.vV); s.start(); this.fine = t + s.buffer.duration + .1;
  }
  soffio(freq, q, dur, vol, tipo = 'bandpass', att = .005, fine) {
    if (!this.c) return; const c = this.c, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.rum; f.type = tipo; f.frequency.setValueAtTime(freq, t); if (fine) f.frequency.exponentialRampToValueAtTime(fine, t + dur); f.Q.value = q;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(f).connect(g).connect(this.vS); s.start(t, Math.random() * .4, dur + .05);
  }
  nota(f, dur, vol, tipo = 'sine', rit = 0, fine) { if (!this.c) return; const c = this.c, t = c.currentTime + rit, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (fine) o.frequency.exponentialRampToValueAtTime(fine, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0006, t + dur); o.connect(g).connect(this.vS); o.start(t); o.stop(t + dur + .02); }
  presa() { this.soffio(900, 1, .07, .5); this.nota(150, .08, .35, 'sine', 0, 80); }
  lascia() { this.soffio(1700, 1.5, .09, .16); }
  scivola() { this.soffio(1300, 1.2, .3, .5, 'bandpass', .01, 420); }
  piede() { this.soffio(420, 1, .08, .22); }
  passo() { this.soffio(260, .8, .1, .16, 'lowpass'); }
  tonfo(k = 1) { this.nota(95, .28, .7 * k, 'sine', 0, 38); this.soffio(300, .6, .4, .55 * k, 'lowpass'); this.soffio(1500, .7, .5, .1 * k, 'bandpass', .05); }
  polvere() { this.soffio(3800, .7, .32, .28, 'bandpass', .03); this.soffio(2600, .8, .2, .22, 'bandpass', .01); }
  tic() { this.nota(720, .05, .14, 'triangle'); }
  no() { this.nota(190, .14, .22, 'triangle', 0, 140); }
  festa() { [523, 659, 784, 1047].forEach((f, i) => { this.nota(f, .5, .2, 'triangle', i * .11); this.nota(f * 2, .4, .05, 'sine', i * .11); }); }
}
