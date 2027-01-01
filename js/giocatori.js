// GIOCATORI: nome, uomo o donna, aspetto. Ognuno ha la sua carriera, salvata a parte sullo stesso dispositivo
import { OPZ } from './cruscotto.js?v=19';
const K = 'pietro-giocatori', SUOI = ['atleta', 'altezza', 'pelle', 'maglia', 'sopra', 'sotto', 'piedi'], MAX = 8, chiave = id => id === '0' ? 'pietro-carriera' : 'pietro-carriera-' + id;
export const pulisciNome = t => String(t || '').normalize('NFC').replace(/[^\p{L}\p{N} .'’-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14).trim();
const uguali = (a, b) => a.toLocaleLowerCase('it') === b.toLocaleLowerCase('it');
export class Giocatori {
  constructor(op, car) {
    this.op = op; this.car = car; this.asc = []; let s = null; try { s = JSON.parse(localStorage.getItem(K)); } catch {}
    const L = (Array.isArray(s?.lista) ? s.lista : []).slice(0, MAX).filter(x => x && /^[a-z0-9]{1,12}$/.test(x.id)).map(x => ({ id: x.id, nome: pulisciNome(x.nome) || 'Pietro', op: x.op && typeof x.op === 'object' ? x.op : null }));
    this.noto = L.length > 0; this.lista = L.length ? L : [{ id: '0', nome: 'Pietro', op: null }]; this.i = Math.max(0, this.lista.findIndex(x => x.id === s?.attivo)); car.chi = () => [this.nome, op.i.atleta, op.i.altezza]; if (this.chi.id !== '0') car.apri(chiave(this.chi.id));
    op.asc.push(id => { if (!this.muto && SUOI.includes(id)) { this.salva(); this.asc.forEach(f => f()); } });
  }
  get chi() { return this.lista[this.i]; }
  get nome() { return this.chi.nome; }
  get donna() { return !!this.op.val('atleta'); }
  // qui non ha ancora giocato nessuno
  get vergine() { const d = this.car.d; return !this.noto && d.giorno === 1 && !Object.keys(d.sala).length && !Object.keys(d.muro).length && !d.sedute && !d.veloce.fatte && !Object.keys(d.gare.migliori).length; }
  presenti() { return Object.fromEntries(SUOI.map(k => [k, this.op.i[k]])); }
  salva() { this.chi.op = this.presenti(); if (!this.noto) return; try { localStorage.setItem(K, JSON.stringify({ attivo: this.chi.id, lista: this.lista })); } catch {} }
  vesti(o) { this.muto = true; for (const k of SUOI) { const q = OPZ.find(x => x.id === k), i = o && Number.isInteger(o[k]) && q.v[o[k]] ? o[k] : q.def; if (this.op.i[k] !== i) this.op.metti(k, i); } this.muto = false; }
  trova(nome) { return this.lista.findIndex(x => uguali(x.nome, nome)); }
  fine() { this.salva(); this.asc.forEach(f => f()); }
  cambia(i) { if (!this.lista[i] || i === this.i) return; this.salva(); this.i = i; this.vesti(this.chi.op); this.car.apri(chiave(this.chi.id)); this.fine(); }
  aspetto(donna, alt) { return { ...this.presenti(), atleta: donna ? 1 : 0, altezza: Number.isInteger(alt) ? alt : donna ? 9 : 12, maglia: 0 }; }
  // il primo che si presenta tiene la carriera che c'è già
  presenta(nome, donna) { this.noto = true; this.chi.nome = nome; const o = this.presenti(), d = donna ? 1 : 0; this.vesti(o.atleta === d ? o : { ...o, atleta: d, altezza: o.altezza === (d ? 12 : 9) ? (d ? 9 : 12) : o.altezza }); this.fine(); }
  nuovo(nome, donna, alt) { if (this.lista.length >= MAX) return false; this.noto = true; let id; do id = Math.random().toString(36).slice(2, 10); while (!id || this.lista.some(x => x.id === id)); try { localStorage.removeItem(chiave(id)); } catch {} this.lista.push({ id, nome, op: this.aspetto(donna, alt) }); this.cambia(this.lista.length - 1); return true; }
  elimina(i) { if (this.lista.length < 2) return; const id = this.lista[i].id; if (i === this.i) this.cambia(i ? 0 : 1); const att = this.chi; this.lista.splice(i, 1); this.i = this.lista.indexOf(att); try { localStorage.removeItem(chiave(id)); } catch {} this.fine(); }
  riassunto(i) { const x = this.lista[i]; let d = this.car.d; if (i !== this.i) { d = {}; try { d = JSON.parse(localStorage.getItem(chiave(x.id))) || {}; } catch {} } const f = Math.round(((+d.dita || 12) + (+d.potenza || 10) + (+d.resistenza || 16)) / 3), donna = i === this.i ? this.donna : !!x.op?.atleta; return `${donna ? 'Donna' : 'Uomo'} · giorno ${Math.floor(+d.giorno || 1)} · forza ${f}`; }
  // quanti TOP hanno già fatto su questo dispositivo tutti i giocatori, in sala e sulla parete a 40 gradi
  saliti() { const conta = o => Object.values(o && typeof o === 'object' ? o : {}).reduce((a, v) => a + (Number.isFinite(+v) ? Math.max(0, Math.min(999, Math.floor(+v))) : 0), 0); return this.lista.reduce((n, x, i) => { let d = this.car.d; if (i !== this.i) { d = {}; try { d = JSON.parse(localStorage.getItem(chiave(x.id))) || {}; } catch {} } return n + conta(d.sala) + conta(d.muro); }, 0); }
  // carriera che arriva da un altro dispositivo, con codice QR o con un file: va al giocatore con quel nome, che se non c'è si aggiunge
  accogli(c, metti) { const nome = pulisciNome(c?.[0]); if (nome) { const j = this.trova(nome), don = !!c[1], alt = Number.isInteger(c[2]) ? c[2] : undefined; if (this.vergine) { this.presenta(nome, don); if (alt !== undefined) this.vesti({ ...this.presenti(), altezza: alt }); } else if (j >= 0) { this.noto = true; this.cambia(j); } else if (!this.nuovo(nome, don, alt)) throw new Error('troppi giocatori'); } metti(); this.fine(); return this.nome; }
}
// ---------------------------------------------------------------- FINESTRA: chi gioca, nuovo giocatore, modifica. occupato() = motivo per cui adesso non si cambia
export function finestraGiocatori(d, gio, occupato = () => '') {
  const q = s => d.querySelector(s), tit = q('h2'), lista = q('.gLista'), form = q('form'), nome = q('input'), err = q('.gErr'), ok = q('[type=submit]'), via = q('.gVia'), piu = q('.gPiu'), mod = q('.gMod'); let sesso = 0, modo = '', dopo = null, conf = 0;
  const sessi = [...d.querySelectorAll('[data-s]')], segna = s => { sesso = s; sessi.forEach(b => b.setAttribute('aria-pressed', +b.dataset.s === s)); }; for (const b of sessi) b.onclick = () => segna(+b.dataset.s);
  const mostra = m => {
    modo = m; err.textContent = ''; const f = m !== 'scegli'; form.hidden = !f; lista.hidden = piu.hidden = mod.hidden = f; via.hidden = m !== 'modifica' || gio.lista.length < 2; via.textContent = 'Elimina'; conf = 0; tit.textContent = { primo: 'Chi gioca?', scegli: 'Chi gioca?', nuovo: 'Nuovo giocatore', modifica: 'Modifica giocatore' }[m]; ok.textContent = { primo: 'Comincia', nuovo: 'Crea e gioca', modifica: 'Salva' }[m] || '';
    if (f) { nome.value = m === 'nuovo' ? '' : gio.nome; segna(m === 'nuovo' ? 0 : gio.donna ? 1 : 0); return; }
    lista.textContent = ''; gio.lista.forEach((x, i) => { const b = document.createElement('button'), t = document.createElement('b'), s = document.createElement('small'); b.type = 'button'; b.setAttribute('aria-pressed', i === gio.i); t.textContent = x.nome; s.textContent = gio.riassunto(i); b.append(t, s); b.onclick = () => { const o = i !== gio.i && occupato(); if (o) { err.textContent = o; return; } gio.cambia(i); chiudi(); }; lista.append(b); }); piu.hidden = gio.lista.length >= MAX;
  };
  const chiudi = () => { d.close(); const f = dopo; dopo = null; f?.(); }; q('.gChiudi').onclick = () => { if (modo !== 'scegli' && modo !== 'primo') return mostra('scegli'); dopo = null; d.close(); }; d.addEventListener('cancel', () => { dopo = null; });
  piu.onclick = () => { const o = occupato(); if (o) { err.textContent = o; return; } mostra('nuovo'); }; mod.onclick = () => mostra('modifica');
  form.onsubmit = e => {
    e.preventDefault(); const n = pulisciNome(nome.value); if (!n) { err.textContent = 'Scrivi un nome, bastano le lettere'; nome.focus(); return; } const j = gio.trova(n); if (j >= 0 && (modo === 'nuovo' || j !== gio.i)) { err.textContent = `C’è già un giocatore che si chiama ${gio.lista[j].nome}`; nome.focus(); return; }
    nome.blur(); if (modo === 'nuovo') gio.nuovo(n, sesso); else gio.presenta(n, sesso); chiudi();
  };
  via.onclick = () => { if (Date.now() - conf > 5000) { conf = Date.now(); via.textContent = 'Confermi? La carriera si perde'; return; } const o = occupato(); if (o) { err.textContent = o; return; } gio.elimina(gio.i); mostra('scegli'); };
  return { apri(f, m) { dopo = f || null; mostra(m || (gio.noto ? 'scegli' : 'primo')); if (!d.open) d.showModal(); } };
}
