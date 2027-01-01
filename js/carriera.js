// CARRIERA: forza delle dita, potenza, resistenza, stanchezza e salvataggio dei progressi
import { GARE_NUOVE, pulisciGare } from './gara.js?v=19';
import { ALLESTIMENTI } from './allestimenti.js?v=19';
import { MURO } from './muro40.js?v=19';
import { MONDIALI } from './mondiali.js?v=19';
import { GARE, LIMITI } from './regole.js?v=19';
const K = 'pietro-carriera', GRADI = ['5a', '5b', '5c', '6a', '6a+', '6b', '6b+', '6c', '6c+', '7a', '7a+', '7b', '7b+', '7c', '7c+', '8a', '8a+', '8b', '8b+'];
const NUOVA = () => ({ v: 1, dita: 12, potenza: 10, resistenza: 16, stanchezza: 0, attesa: { dita: 0, potenza: 0, resistenza: 0 }, giorno: 1, ultimo: Date.now(), muro: {}, preferiti: [], miei: [], sala: {}, ripetizioni: 0, sedute: 0, gare: GARE_NUOVE(), veloce: { migliori: {}, fatte: 0, corso: null }, lampo: { g: 0, n: 0, campus: 0, dita: 0 }, bil: [0, 0] });
// ordine fisso dei blocchi, per scrivere i progressi in poco spazio (codice QR)
const ID_SALA = [...ALLESTIMENTI.flatMap((a, i) => a.blocchi.map(b => `${i + 1}-${b[6]}`)), ...MONDIALI.map(b => 'M-' + b.num)], ID_MURO = MURO.blocchi.map(b => b.id), B64 = s => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), D64 = s => atob(s.replace(/-/g, '+').replace(/_/g, '/'));
const segni = (L, o) => { const u = new Uint8Array(Math.ceil(L.length / 8)); L.forEach((k, i) => { if (o[k]) u[i >> 3] |= 1 << (i & 7); }); return B64(String.fromCharCode(...u)); }, letti = (L, t) => { const s = D64(String(t || '')), o = {}; L.forEach((k, i) => { if (s.charCodeAt(i >> 3) >> (i & 7) & 1) o[k] = 1; }); return o; };
// quota di miglioramento per una seduta piena (12 punti di stimolo)
const VEL = [.080, .22, .045];                       // equilibrata, veloce, realistica
export const NOMI = { dita: 'Forza delle dita', potenza: 'Potenza', resistenza: 'Resistenza' };
// gara veloce lasciata a metà: livello, seme degli avversari, blocchi [edizione, gruppo, numero] ed esiti. Se qualcosa non torna si ricomincia
function corsoVeloce(c) { if (!c || !GARE[c.k] || !Array.isArray(c.b) || c.b.length !== 4) return null; const e = x => x ? { top: Math.min(99, Math.max(0, x.top | 0)), zona: Math.min(99, Math.max(0, x.zona | 0)), tent: Math.min(99, Math.max(0, x.tent | 0)) } : null; return { k: c.k, seme: Math.max(1, Math.floor(+c.seme) || 1), b: c.b.map(x => [x[0] | 0, String(x[1]).slice(0, 2), x[2] | 0]), n: Math.min(3, Math.max(0, c.n | 0)), e: (Array.isArray(c.e) ? c.e : []).slice(0, 4).map(e), t: Math.min(99, Math.max(0, c.t | 0)), z: Math.min(99, Math.max(0, c.z | 0)), lim: c.lim === 0 ? 0 : 1, s: Math.min(LIMITI.tempo, Math.max(1, Math.round(+c.s) || LIMITI.tempo)) }; }          // lim: 0 a tempo, 1 a tentativi (così erano tutte le gare fino alla versione 17). s: secondi rimasti sul blocco
export class Carriera {
  constructor(vel, stanco = () => false) { this.vel = vel; this.stanco = stanco; this.k = K; this.asc = []; this.t = 0; this.carica(); }
  carica() { this.d = NUOVA(); try { const s = JSON.parse(localStorage.getItem(this.k)); if (s && s.v === 1) this.d = this.pulisci(s); } catch {} this.riposoVero(); }
  apri(k) { if (this.sporco) { this.sporco = false; this.salva(); } this.k = k; this.carica(); this.asc.forEach(f => f()); }          // un altro giocatore: la sua carriera
  pulisci(s) {
    const n = NUOVA(), q = (x, a, b, z) => Number.isFinite(+x) ? Math.max(a, Math.min(b, +x)) : z; for (const k of ['dita', 'potenza', 'resistenza', 'stanchezza']) n[k] = q(s[k], 0, 100, n[k]); for (const k of ['dita', 'potenza', 'resistenza']) n.attesa[k] = q(s.attesa?.[k], 0, 60, 0);
    n.giorno = q(s.giorno, 1, 1e6, 1); n.ultimo = Math.min(Date.now(), q(s.ultimo, 0, 9e15, Date.now())); n.ripetizioni = q(s.ripetizioni, 0, 1e9, 0); n.sedute = q(s.sedute, 0, 1e9, 0);
    const cont = o => { const r = {}; if (o && typeof o === 'object') for (const k of Object.keys(o).slice(0, 2000)) r[String(k).slice(0, 40)] = q(o[k], 0, 1e6, 0); return r; }; n.muro = cont(s.muro); n.sala = cont(s.sala); n.gare = pulisciGare(s.gare); for (const k in GARE) if (s.veloce?.migliori?.[k]) n.veloce.migliori[k] = q(s.veloce.migliori[k], 1, 99, 99); n.veloce.fatte = q(s.veloce?.fatte, 0, 1e6, 0); n.veloce.corso = corsoVeloce(s.veloce?.corso); for (const k in n.lampo) n.lampo[k] = q(s.lampo?.[k], 0, 1e6, 0); n.bil = [0, 1].map(i => q(s.bil?.[i], 0, 1e6, 0)); if (Array.isArray(s.preferiti)) n.preferiti = s.preferiti.slice(0, 500).map(x => String(x).slice(0, 40));
    if (Array.isArray(s.miei)) n.miei = s.miei.slice(0, 200).filter(b => b && Array.isArray(b.p)).map(b => ({ id: String(b.id).slice(0, 40), nome: String(b.nome).slice(0, 40), g: q(b.g, 4, 18, 6), p: b.p.slice(0, 40).filter(z => Array.isArray(z)).map(z => [q(z[0], 0, 10, 0) | 0, q(z[1], 0, 18, 1) | 0, q(z[2], 0, 2, 1) | 0]) })); return n;
  }
  salva() { this.d.ultimo = Date.now(); try { localStorage.setItem(this.k, JSON.stringify(this.d)); } catch {} }
  cambia() { this.salva(); this.asc.forEach(f => f()); }
  get modo() { return this.vel(); }                   // 0 equilibrata, 1 veloce, 2 realistica
  // sui blocchi da Coppa del Mondo la forza conta almeno 75: si possono provare anche a inizio carriera
  get mondo() { const d = this.d, m = k => Math.max(75, d[k]); return { dita: m('dita'), potenza: m('potenza'), resistenza: m('resistenza') }; }
  livello(q = 1, strap = .3, d = this.d) {            // quanto è pronto Pietro per questa presa (0-1)
    const dq = Math.max(0, Math.min(1, (q - .55) / 1.1)), a = .30 + .45 * dq, b = .15 + .60 * Math.min(1, strap * 1.4), c = .30; return (d.dita * a + d.potenza * b + d.resistenza * c) / (a + b + c) / 100;
  }
  fatica(h) { return (h.muro ? 2.95 : 3.3) * Math.exp((h.muro ? -1.46 : -1.5) * this.livello(h.q, Math.max(0, -h.n.y), h.arena && !h.fr ? this.mondo : this.d)) * (h.dur || 1) * (this.stanco() ? 1 + Math.max(0, this.d.stanchezza - 40) / 100 : 1); }
  grado() { return GRADI[Math.max(0, Math.min(18, Math.round(this.livello(1.1, .5) * 19 - .8)))]; }
  consiglio(h) { const d = this.d, st = Math.max(0, -h.n.y); if (this.stanco() && d.stanchezza > 75) return 'riposo'; const v = { dita: d.dita - (h.q > 1 ? 15 : 0), potenza: d.potenza - (st > .3 ? 18 : 0), resistenza: d.resistenza }; return Object.keys(v).sort((a, b) => v[a] - v[b])[0]; }
  stimola(dita, potenza, resistenza) {
    const d = this.d, s = { dita, potenza, resistenza }, m = this.modo; let eff = 1;
    if (this.stanco()) { eff = d.stanchezza > 85 ? .1 : d.stanchezza > 60 ? .45 : 1; d.stanchezza = Math.min(100, d.stanchezza + (dita + potenza + resistenza * .6) * 2.3); }
    for (const k in s) { const g = (100 - d[k]) * VEL[m] * s[k] / 12 * eff; if (m === 2) d.attesa[k] = Math.min(12, d.attesa[k] + g); else d[k] = Math.min(100, d[k] + g); } this.sporco = true;
  }
  recupera(quota) { const d = this.d; for (const k of ['dita', 'potenza', 'resistenza']) { const g = d.attesa[k] * quota; d[k] = Math.min(100, d[k] + g); d.attesa[k] -= g; } d.stanchezza = Math.max(0, d.stanchezza - 65 * quota); }
  riposoVero() { const ore = (Date.now() - this.d.ultimo) / 36e5; if (ore >= 6) { this.recupera(Math.min(1, ore / 20)); for (let g = 1; g < Math.min(5, ore / 24); g++) this.recupera(1); this.d.giorno += Math.max(1, Math.floor(ore / 24)); this.salva(); } }
  dormi() { this.recupera(1); this.d.giorno++; this.cambia(); }
  aggiorna(dt) { this.t += dt; if (this.sporco && this.t > 4) { this.t = 0; this.sporco = false; this.cambia(); } }
  topMuro(b) { this.d.muro[b.id] = (this.d.muro[b.id] || 0) + 1; this.stimola(1.2 + b.g * .16, .5 + b.g * .07, .3); this.cambia(); }
  topSala(id, liv) { this.d.sala[id] = (this.d.sala[id] || 0) + 1; this.stimola(.25 * liv, .25 * liv, 1.2); this.cambia(); }
  preferito(id) { const p = this.d.preferiti, i = p.indexOf(id); i < 0 ? p.push(id) : p.splice(i, 1); this.cambia(); }
  esporta() { return JSON.stringify({ ...this.d, chi: this.chi?.() }); }
  // tel = file salvato dal telefono, che non conosce i blocchi creati da te sulla parete a 40 gradi: quelli di questo dispositivo restano
  importa(t) { const s = JSON.parse(t); if (!s || s.v !== 1) throw new Error('file non riconosciuto'); const n = this.pulisci(s), d = this.d; if (s.tel) { if (!n.miei.length) n.miei = d.miei; if (!n.preferiti.length) n.preferiti = d.preferiti; } this.d = n; this.cambia(); }
  // i progressi in un testo breve, per passarli a un altro dispositivo con un codice QR
  codice() { const d = this.d, u = x => Math.round(x * 10) / 10, g = d.gare; return B64(JSON.stringify([1, u(d.dita), u(d.potenza), u(d.resistenza), u(d.stanchezza), d.giorno, segni(ID_SALA, d.sala), segni(ID_MURO, d.muro), [g.tappa, g.migliori, g.fatte, g.medaglie], [d.veloce.migliori, d.veloce.fatte], d.bil, Math.floor(Date.now() / 6e4), this.chi ? this.chi().map((x, i) => i ? x : encodeURIComponent(x)) : 0])); }
  leggiCodice(t) { const a = JSON.parse(D64(t)); if (!Array.isArray(a) || a[0] !== 1) throw new Error('codice non riconosciuto'); const n = this.pulisci({ dita: a[1], potenza: a[2], resistenza: a[3], stanchezza: a[4], giorno: a[5], sala: letti(ID_SALA, a[6]), muro: letti(ID_MURO, a[7]), gare: { tappa: a[8]?.[0], migliori: a[8]?.[1], fatte: a[8]?.[2], medaglie: a[8]?.[3] }, veloce: { migliori: a[9]?.[0], fatte: a[9]?.[1] }, bil: a[10], ultimo: Date.now() }); try { n.chi = Array.isArray(a[12]) ? [decodeURIComponent(String(a[12][0])), a[12][1], a[12][2]] : null; } catch { n.chi = null; } return n; }
  usa(n) { delete n.chi; const d = this.d; n.miei = d.miei; n.preferiti = d.preferiti; this.d = n; this.cambia(); }
  azzera() { this.d = NUOVA(); this.cambia(); }
}
export { GRADI };
