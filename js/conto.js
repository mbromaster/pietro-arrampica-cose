// BLOCCHI SALITI NEL MONDO: un numero solo per tutti quelli che giocano, in basso nella pagina iniziale.
// Lo tiene un contatore gratuito di Google (Firebase Realtime Database) che è di chi pubblica il gioco. Da qui parte solo «aggiungi 1» a ogni TOP: nessun nome, nessun dato di chi gioca.
// Senza internet i TOP aspettano sul dispositivo e partono appena si può. Se il contatore non risponde il gioco va avanti come sempre
const DOVE = 'https://pietro-arrampica-cose-default-rtdb.europe-west1.firebasedatabase.app';          // indirizzo del contatore, per esempio https://nome-default-rtdb.europe-west1.firebasedatabase.app
// le prove fatte sul proprio computer non contano: solo il gioco pubblicato
const ACCESO = !!DOVE && location.protocol === 'https:' && !/^(localhost|127\.)/.test(location.hostname), K = 'pietro-mondo', PASSO = 100;          // PASSO = quanti al massimo per volta: di più le regole del contatore non ne accettano
let mem = null, el = null, scritto = null, invio = null, tInvio = 0, tLetto = -1e9, viva = true, giro = 0;
// m = i TOP fatti prima di questa versione sono già in fila; q = TOP ancora da mandare; t = ultimo totale visto
const num = (x, mx) => Number.isFinite(+x) ? Math.max(0, Math.min(mx, Math.floor(+x))) : 0;
function carica() { let s = mem; try { s = JSON.parse(localStorage.getItem(K)) || s; } catch {} return { m: s?.m ? 1 : 0, q: num(s?.q, 1e5), t: Number.isFinite(s?.t) ? num(s.t, 1e12) : null }; }
function salva(s) { mem = s; try { localStorage.setItem(K, JSON.stringify(s)); } catch {} }
const attesa = ms => new Promise(r => setTimeout(r, ms));
async function chiama(corpo) {
  const c = new AbortController(), k = setTimeout(() => c.abort(), 9000), o = corpo === undefined ? { cache: 'no-store' } : { method: 'PUT', body: JSON.stringify(corpo), keepalive: viva };
  try { return await fetch(DOVE + '/blocchi.json', { ...o, signal: c.signal }); } finally { clearTimeout(k); }
}
async function leggi() { const r = await chiama(); if (!r.ok) return null; const v = await r.json(); return v === null ? 0 : Number.isFinite(v) ? Math.floor(v) : null; }
// torna il totale nuovo, -1 se è andata ma il totale non si sa, null se non è andata
async function aumenta(n) {
  const r = await chiama({ '.sv': { increment: n } }); if (r.ok) { const v = await r.json().catch(() => null); return Number.isFinite(v) ? Math.floor(v) : -1; } if (r.status < 400 || r.status > 403) return null;
  // se la somma non la può fare il contatore si legge e si riscrive. Le regole accettano solo un numero più grande di quello che c'è: due dispositivi nello stesso istante non si cancellano, il secondo ci riprova
  for (let k = 0; k < 4; k++) { const v = await leggi(); if (v === null) return null; if ((await chiama(v + n)).ok) return v + n; await attesa(120 + Math.random() * 500); } return null;
}
async function spedisci() {
  for (;;) {
    const s = carica(), n = Math.min(PASSO, s.q); if (!n) return true; s.q -= n; salva(s); let v = null; try { v = await aumenta(n); } catch (e) { if (viva && navigator.onLine && e instanceof TypeError) { viva = false; try { v = await aumenta(n); } catch { viva = true; } } }          // qualche browser vecchio non conosce keepalive
    const z = carica(); if (v === null) { z.q += n; salva(z); return false; } z.t = v < 0 ? (z.t || 0) + n : v; salva(z); mostra(z.t);
  }
}
const manda = () => invio ||= spedisci().catch(() => false).finally(() => { invio = null; });
const punti = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
// il numero sale da quello visto l'ultima volta a quello di adesso
function mostra(v) {
  if (!el || v === null || v === scritto) return; const b = el.querySelector('b'), da = scritto ?? v, t0 = performance.now(), g = ++giro; scritto = v; el.hidden = false;
  if (da === v || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) { b.textContent = punti(v); return; } const f = () => { if (g !== giro) return; const k = Math.min(1, (performance.now() - t0) / 1100), e = 1 - (1 - k) ** 3; b.textContent = punti(Math.round(da + (v - da) * e)); if (k < 1) requestAnimationFrame(f); }; f();
}
// un TOP vero: in palestra, sulla parete a 40 gradi, nei blocchi di prova o in gara
export function top() { if (!ACCESO) return; const s = carica(); s.q++; salva(s); clearTimeout(tInvio); tInvio = setTimeout(manda, 1500); }
// si rilegge il totale quando si apre la pagina iniziale o ci si torna, al massimo ogni 15 secondi
export async function aggiorna() { if (!ACCESO || Date.now() - tLetto < 15000) return; tLetto = Date.now(); await manda(); try { const v = await leggi(); if (v === null) return; const s = carica(); s.t = v; salva(s); mostra(v); } catch { tLetto = -1e9; } }
// vecchi = quanti TOP sono già salvati su questo dispositivo, di tutti i giocatori: entrano nel totale una volta sola
export function avvia(dove, vecchi) {
  if (!ACCESO) return; el = dove; const s = carica(); if (!s.m) { s.m = 1; s.q += num(vecchi(), 5000); salva(s); } mostra(s.t); aggiorna(); addEventListener('online', () => { tLetto = -1e9; aggiorna(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) aggiorna(); });
}
