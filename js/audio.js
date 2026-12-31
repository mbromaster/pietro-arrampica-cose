// SUONI creati dal codice + VOCE italiana (file mp3 inclusi)
// tutte le voci stanno in audio/voci.bin: lunghezza dell'indice, indice JSON [nome, byte], poi gli mp3 uno dopo l'altro
export class Audio2 {
  constructor() {
    this.voci = {}; this.dati = {};
    fetch('audio/voci.bin?v=151').then(r => r.arrayBuffer()).then(b => { const n = new DataView(b).getUint32(0, true); let p = 4 + n; for (const [f, l] of JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)))) { this.dati[f] = b.slice(p, p + l); p += l; } if (this.c) this.decodifica(); }).catch(() => {});
  }
  decodifica() { for (const f in this.dati) if (!this.voci[f]) this.c.decodeAudioData(this.dati[f].slice(0)).then(b => this.voci[f] = b).catch(() => {}); }
  async avvia() {
    if (this.c) return this.c.resume();
    const c = this.c = new (window.AudioContext || window.webkitAudioContext)(); this.vS = c.createGain(); this.vV = c.createGain(); this.vS.connect(c.destination); this.vV.connect(c.destination); this.applica();
    const n = c.sampleRate, b = this.rum = c.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; f.type = 'lowpass'; f.frequency.value = 170; g.gain.value = .035; s.connect(f).connect(g).connect(this.vS); s.start(); // ventilazione
    this.decodifica();
  }
  volumi(s, v) { this.gs = s; this.gv = v; this.applica(); }
  applica() { if (this.c) { this.vS.gain.value = this.gs ?? .8; this.vV.gain.value = this.gv ?? 1; } }
  parla(id, forza) {
    if (this.donna?.() && this.voci[id + '_d']) id += '_d';          // le frasi che al femminile cambiano
    if (!this.c || !this.voci[id] || !(this.gv ?? 1)) return; const t = this.c.currentTime;
    if (this.fine > t) { if (!forza) return; try { this.src.stop(); } catch {} }
    const s = this.src = this.c.createBufferSource(); s.buffer = this.voci[id]; s.connect(this.vV); s.start(); this.fine = t + s.buffer.duration + .1; return s.buffer.duration;
  }
  // una registrazione fuori dal pacchetto delle voci (frasi motivazionali): si prepara al momento e parte un attimo dopo il tonfo
  async frase(b, rit = .35) {
    if (!this.c || !b || !(this.gv ?? 1)) return; const t0 = this.c.currentTime; let q; try { q = await this.c.decodeAudioData(b.slice(0)); } catch { return; } const t = Math.max(this.c.currentTime, t0 + rit); if (this.fine > this.c.currentTime) try { this.src.stop(); } catch {}
    const s = this.src = this.c.createBufferSource(); s.buffer = q; s.connect(this.vV); s.start(t); this.fine = t + q.duration + .1;
  }
  soffio(freq, q, dur, vol, tipo = 'bandpass', att = .005, fine) {
    if (!this.c) return; const c = this.c, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.rum; f.type = tipo; f.frequency.setValueAtTime(freq, t); if (fine) f.frequency.exponentialRampToValueAtTime(fine, t + dur); f.Q.value = q;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(f).connect(g).connect(this.vS); s.start(t, Math.random() * .4, dur + .05);
  }
  nota(f, dur, vol, tipo = 'sine', rit = 0, fine) { if (!this.c) return; const c = this.c, t = c.currentTime + rit, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (fine) o.frequency.exponentialRampToValueAtTime(fine, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0006, t + dur); o.connect(g).connect(this.vS); o.start(t); o.stop(t + dur + .02); }
  presa() { this.soffio(900, 1, .07, .5); this.nota(150, .08, .35, 'sine', 0, 80); }
  lascia() { this.soffio(1700, 1.5, .09, .16); }
  slancio() { this.soffio(620, .9, .34, .34, 'bandpass', .05, 210); }          // aria smossa da un salto
  // brusio del pubblico attorno al palco: c'è solo quando si è lì
  folla(on) {
    if (!this.c) return; const c = this.c, t = c.currentTime; if (!this.fo && on) { const s = c.createBufferSource(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); s.buffer = this.rum; s.loop = true; s.playbackRate.value = .62; for (const [f, q, v] of [[330, .9, 1], [620, 1.1, .7], [1150, 1.4, .28]]) { const b = c.createBiquadFilter(), h = c.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; h.gain.value = v; s.connect(b).connect(h).connect(g); } g.gain.value = 0; l.frequency.value = .17; lg.gain.value = .006; l.connect(lg).connect(g.gain); g.connect(this.vS); s.start(); l.start(); this.fo = { s, g, l }; }
    if (this.fo) { const F = this.fo; F.g.gain.cancelScheduledValues(t); F.g.gain.setTargetAtTime(on ? .028 : 0, t, .6); if (!on) { this.fo = null; setTimeout(() => { try { F.s.stop(); F.l.stop(); F.g.disconnect(); } catch {} }, 3500); } }
  }
  // voci del pubblico tutte insieme: salgono per un top, scendono per una caduta
  coro(su, d = 1.5, vol = .05) {
    if (!this.c) return; const c = this.c, t = c.currentTime, g = c.createGain(), f = c.createBiquadFilter(), f2 = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(su ? 620 : 560, t); f.frequency.linearRampToValueAtTime(su ? 1050 : 380, t + d * .6); f2.type = 'lowpass'; f2.frequency.value = 1900; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + (su ? .22 : .12)); g.gain.setTargetAtTime(0, t + d * .5, d * .22); f.connect(f2).connect(g).connect(this.vS);
    for (let i = 0; i < 16; i++) { const o = c.createOscillator(), p = 130 * Math.pow(2, Math.random() * 1.5), q = t + Math.random() * .22, h = c.createGain(); h.gain.value = .10; o.type = 'sawtooth'; o.frequency.setValueAtTime(p, q); o.frequency.linearRampToValueAtTime(p * (su ? 1.35 + Math.random() * .25 : .72), q + d * .7); o.detune.value = Math.random() * 60 - 30; o.connect(h).connect(f); o.start(q); o.stop(t + d * 1.6); }
  }
  scivola() { this.soffio(1300, 1.2, .3, .5, 'bandpass', .01, 420); }
  piede() { this.soffio(420, 1, .08, .22); }
  passo() { this.soffio(260, .8, .1, .16, 'lowpass'); }
  tonfo(k = 1) { this.nota(95, .28, .7 * k, 'sine', 0, 38); this.soffio(300, .6, .4, .55 * k, 'lowpass'); this.soffio(1500, .7, .5, .1 * k, 'bandpass', .05); }
  polvere() { this.soffio(3800, .7, .32, .28, 'bandpass', .03); this.soffio(2600, .8, .2, .22, 'bandpass', .01); }
  tic() { this.nota(720, .05, .14, 'triangle'); }
  segnale() { this.nota(880, .9, .30, 'square'); this.nota(1320, .9, .10, 'sine'); }
  minuto() { for (const t of [0, .28]) this.nota(660, .2, .26, 'square', t); }
  fineTempo() { this.nota(440, 1.5, .32, 'square'); this.nota(330, 1.5, .16, 'square'); }
  zona() { [660, 880].forEach((f, i) => this.nota(f, .3, .18, 'triangle', i * .1)); }
  applausi(d = 2.2) { if (!this.c) return; const c = this.c, t = c.currentTime; for (let i = 0; i < 70; i++) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), q = t + Math.random() * d, v = .10 * Math.min(1, (t + d - q) / (d * .6)); s.buffer = this.rum; f.type = 'bandpass'; f.frequency.value = 900 + Math.random() * 1500; f.Q.value = 1.4; g.gain.setValueAtTime(Math.max(.001, v), q); g.gain.exponentialRampToValueAtTime(.0006, q + .05); s.connect(f).connect(g).connect(this.vS); s.start(q, Math.random() * .8, .06); } }
  palla(v) { const k = Math.min(1, .22 + v * .32); this.nota(1350 + Math.random() * 500, .035, .15 * k, 'triangle', 0, 620); this.soffio(2700, 1.2, .035, .30 * k); }          // piede di plastica contro pallina
  sponda(v) { const k = Math.min(1, .18 + v * .32); this.nota(320, .055, .24 * k, 'triangle', 0, 170); this.soffio(850, 1, .05, .30 * k); }
  buca() { this.nota(115, .24, .5, 'sine', 0, 58); this.soffio(420, .8, .18, .4, 'lowpass'); for (let i = 0; i < 5; i++) this.nota(260 - i * 22, .05, .15 - i * .02, 'triangle', .12 + i * .075); }
  no() { this.nota(190, .14, .22, 'triangle', 0, 140); }
  festa() { [523, 659, 784, 1047].forEach((f, i) => { this.nota(f, .5, .2, 'triangle', i * .11); this.nota(f * 2, .4, .05, 'sine', i * .11); }); }
}
