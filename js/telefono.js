// TELEFONO: si gioca in piedi e con un dito, sempre dalla vista allenatore. Tutto quello che serve solo al telefono sta qui: PC e visore non lo usano.
import * as T from '../lib/three.module.min.js?v=14';
import { ALLESTIMENTI } from './allestimenti.js?v=14';
import { BLOCCHI_GARA } from './gareblocchi.js?v=14';
import { GARE, LIVELLI, punti, classifica, creaAvversari, provaBlocco, caso } from './regole.js?v=14';
import { NOMI } from './carriera.js?v=14';
import { COLORI, SCALA, PARETI, SOP } from './mondo.js?v=14';
import { OPZ, nomeFile } from './cruscotto.js?v=14';
import { disegnaQR } from './qr.js?v=14';

const UA = navigator.userAgent, IPAD = /Macintosh/.test(UA) && navigator.maxTouchPoints > 1, PROVA = new URLSearchParams(location.search).has('telefono');
export const VISORE = /OculusBrowser|Quest|PicoBrowser|Wolvic/i.test(UA);
export const IOS = /iPhone|iPod|iPad/.test(UA) || IPAD;
export const TOCCO = PROVA || (!VISORE && (IOS || /Android/.test(UA) || (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches)));
const DAICONA = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true;

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), lim = (x, a, b) => Math.max(a, Math.min(b, x)), virg = x => String(x).replace('.', ','), v1 = V(), v2 = V(), v3 = V(), q1 = new T.Quaternion(), UP = V(0, 1, 0);
const K_VERDE = .78, GIRO = 1.15, PASSO = { fermo: 0, lancio: 1, piede: 2 }, FORZA_PODIO = { regionale: 45, giovanile: 60, coppa: 75, campionato: 87 }, SIGLA = { regionale: 'R', giovanile: 'G', coppa: 'C', campionato: 'I' };
const RESA = [1, .7, .5, .35, .2];          // gli esercizi lampo rendono sempre meno finché non si dorme

// posti in cui si può andare con un tocco: nome, dove si arriva, verso dove si guarda, inclinazione dello sguardo
const LUOGHI = [['Sala boulder', [1.6, 0, 4.2], [.2, 0], .06], ['Parete 40°', [2.6, 0, 1.6], [4.6, 4.4], .1], ['Campus', [2.9, 0, 5.5], [6, 5.8], .12], ['Biliardino', [2.6, 2.9, 13.3], [2.6, 12.3], -.7], ['Angolo bar', [3.9, 2.9, 12.6], [5.5, 12.3], -.05], ['Ingresso', [2.9, 2.9, 15.6], [5.2, 15.88], -.05]];
const voce = id => OPZ.find(o => o.id === id);
const ico = d => `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const SCHEDE = [['blocchi', 'Palestra', '<circle cx="7" cy="18" r="2.6"/><circle cx="16" cy="13" r="2.6"/><circle cx="8" cy="7" r="2.6"/><path d="m9.4 15.8 4.4-1.6M10.4 8.3l3.6 2.8"/>'], ['gara', 'Gara', '<path d="M4 20v-6h5v6M9 20V8h6v12M15 20v-8h5v8M3 20h18"/>'], ['allenati', 'Allenati', '<path d="M6 8v8M3.5 10v4M18 8v8M20.5 10v4M6 12h12"/>'], ['biliardino', 'Biliardino', '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 12h16M10 3v2.4h4V3M10 21v-2.4h4V21"/><circle cx="12" cy="12" r="1.7"/>'], ['pietro', 'Carriera', '<circle cx="12" cy="7.5" r="3.6"/><path d="M5 20.5c.6-4.4 3.3-6.4 7-6.4s6.4 2 7 6.4"/>']];
const SECCHIO = '<svg viewBox="0 0 26 26" width="26" height="26" aria-hidden="true"><path d="M5 9h16l-2 14H7z" fill="#1f8f7a"/><ellipse cx="13" cy="9" rx="8" ry="4" fill="#fff"/></svg>';
const mano = (i, n) => `<button data-a="mano${i}" class="t-mano" aria-pressed="false"><b>${n}</b><i><u></u></i><i class="g"><u></u></i><small></small></button>`;
const PIE = '<svg viewBox="0 0 26 20" width="30" height="23" aria-hidden="true"><path d="M3 4h8l3 5 7 2.4c1.6.5 2.3 1.5 2.3 3V17H3z" fill="currentColor"/><path d="M3 17.8h20.3" stroke="#ff9a2e" stroke-width="2.2"/></svg>', piede = (i, n) => `<button data-a="piede${i}" class="t-piede" aria-pressed="false">${PIE}<span><b>${n}</b><small></small></span></button>`;
const CASA = `
<section class="t-menu" hidden><header><img src="img/logo-largo.webp" alt="Pietro arrampica cose" width="1428" height="420"><button data-a="esci">Esci</button></header><main tabindex="-1"></main><nav aria-label="Sezioni">${SCHEDE.map(([k, n, d]) => `<button data-a="scheda" data-k="${k}" aria-pressed="false">${ico(d)}<span>${n}</span></button>`).join('')}</nav></section>
<section class="t-giro" hidden><div class="t-su"><button data-a="menuGiro">Menu</button><p class="t-tit"><b></b><span></span></p><button data-a="luoghi">Vai a</button></div><div class="t-carta" hidden><i></i><span><b></b><small></small></span><button data-a="usa" class="t-giallo"></button></div><div class="t-leva" aria-hidden="true"><b></b><i></i></div></section>
<section class="t-sala" hidden><div class="t-su"><button data-a="pausa" aria-label="Pausa">${ico('<path d="M8 5v14M16 5v14" stroke-width="3.4"/>')}</button><p class="t-tit"><b></b><span></span></p><button data-a="scendi">Scendi</button></div>
<div class="t-giu t-terra"><div class="t-fila t-modo" role="group" aria-label="Piedi"><span>Piedi</span><button data-a="piedi0">Automatici</button><button data-a="piedi1">Decide l’allenatore</button></div><div class="t-fila"><button data-a="prima" aria-label="Blocco precedente">${ico('<path d="m15 5-7 7 7 7"/>')}</button><button data-a="parti" class="t-giallo">Parti</button><button data-a="dopo" aria-label="Blocco successivo">${ico('<path d="m9 5 7 7-7 7"/>')}</button></div></div>
<div class="t-giu t-parete" hidden><div class="t-fila">${mano(0, 'Sinistra')}<button data-a="gesso" class="t-gesso">${SECCHIO}<span>Magnesite</span></button>${mano(1, 'Destra')}</div><div class="t-fila t-piedi" hidden>${piede(0, 'Piede sinistro')}${piede(1, 'Piede destro')}</div></div></section>
<section class="t-ese" hidden><div class="t-su"><button data-a="esciEse" aria-label="Chiudi">${ico('<path d="M6 6l12 12M18 6 6 18"/>')}</button><p class="t-tit"><b></b><span></span></p><output class="t-conto"></output></div><div class="t-giu t-tasti"><div class="t-fila"><button data-a="tasto0">Sinistra</button><button data-a="tasto1">Destra</button></div></div><div class="t-cerchio" hidden></div></section>
<section class="t-bil" hidden><div class="t-su"><button data-a="esciBil" aria-label="Chiudi">${ico('<path d="M6 6l12 12M18 6 6 18"/>')}</button><p class="t-punti"><b class="r">0</b><span>a</span><b class="b">0</b></p><button data-a="auto" aria-pressed="true">Auto</button></div><p class="t-dritta"></p></section>
<svg class="t-carica" viewBox="-70 -70 140 140" hidden aria-hidden="true"><g transform="rotate(-90)" fill="none"><circle r="54" stroke="#16181ae0" stroke-width="15"/><circle class="v" r="54" stroke="#23d13c" stroke-width="15" pathLength="100"/><circle class="p" r="54" stroke="#ffd63d" stroke-width="7" pathLength="100" stroke-linecap="round"/></g></svg>
<section class="t-foglio" hidden role="dialog" aria-modal="true" aria-label="Avviso"><div></div></section>
<section class="t-gira" hidden><div>${ico('<rect x="7" y="2.5" width="10" height="19" rx="2"/>')}<b>Gira il telefono in verticale</b><span>I blocchi sono alti: in piedi le prese si toccano meglio.</span><button data-a="menu">Torna indietro</button></div></section>`;

export class Telefono {
  constructor(io) {
    this.io = io; this.modo = ''; this.scheda = 'blocchi'; this.pausa = false; this.dita = new Map(); this.car = null; this.prenota = null; this.prova = null; this.forzata = -1; this.zoom = 1; this.pan = { x: 0, y: 0 }; this.cam = { p: V(), d: 5, g: .1, u: V(0, 0, 1), ok: false }; this.su = 100; this.giu = 150; this.tH = 0; this.tA = 0; this.fermo = 0; this.fatti = []; this.nLanci = 0; this.pr = 0; this.fr = { n: 0, t: 0, giu: 0 };
    const r = this.r = document.createElement('div'); r.id = 'tel'; r.hidden = true; r.innerHTML = CASA; document.body.append(r); const S = this.s = {}; for (const k of ['menu', 'giro', 'sala', 'ese', 'bil', 'foglio', 'gira', 'carica', 'cerchio', 'leva', 'carta']) S[k] = r.querySelector('.t-' + k); this.tit = S.sala.querySelector('.t-tit').children; this.titG = S.giro.querySelector('.t-tit').children; this.casa = 'menu'; this.lv = { x: 0, y: 0, id: -1 }; this.main = S.menu.querySelector('main');
    this.ma = [0, 1].map(i => { const b = r.querySelector(`[data-a=mano${i}]`), u = b.querySelectorAll('u'); return { b, f: u[0], g: u[1], t: b.querySelector('small') }; }); this.pi = [0, 1].map(i => { const b = r.querySelector(`[data-a=piede${i}]`); return { b, t: b.querySelector('small') }; });
    r.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; this.io.audio.avvia(); const f = this['a_' + b.dataset.a.replace(/\d$/, '')]; if (f) { this.io.audio.tic(); f.call(this, b.dataset, +(b.dataset.a.match(/\d$/)?.[0] ?? -1), b); } });
    r.addEventListener('change', e => { const x = e.target; if (x.dataset.o) { this.io.op.metti(x.dataset.o, +x.value); this.disegna(); } });
    // anelli sulle prese: pieno = ci arriva, a tratti = serve un lancio
    const tratti = () => { const L = []; for (let k = 0; k < 10; k++) L.push(new T.RingGeometry(.84, 1, 5, 1, k * Math.PI / 5, Math.PI / 5 * .62)); const p = [], ix = []; for (const g of L) { const o = p.length / 3; p.push(...g.attributes.position.array); ix.push(...[...g.index.array].map(i => i + o)); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g; };
    const geo = [new T.RingGeometry(.86, 1, 40), tratti(), new T.RingGeometry(.80, 1, 40)], mat = ['#4fd8c8', '#ffd63d', '#ff9a2e'].map(c => new T.MeshBasicMaterial({ color: c, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); this.anelli = Array.from({ length: 14 }, () => { const m = new T.Mesh(geo[0], mat[0]); m.visible = false; m.renderOrder = 30; io.scene.add(m); return m; }); this.geo = geo; this.mat = mat;
    const d = io.dom; d.addEventListener('pointerdown', e => this.giuDito(e)); d.addEventListener('pointermove', e => this.muoviDito(e)); for (const k of ['pointerup', 'pointercancel']) d.addEventListener(k, e => this.suDito(e, k === 'pointercancel'));
    const ce = S.cerchio; ce.addEventListener('pointerdown', e => { ce.setPointerCapture(e.pointerId); this.dito = { x: e.clientX, y: e.clientY }; }); ce.addEventListener('pointermove', e => { if (this.dito) this.dito = { x: e.clientX, y: e.clientY }; }); for (const k of ['pointerup', 'pointercancel']) ce.addEventListener(k, () => { this.dito = null; });
    this.preparaLeva(S.leva); const an = new T.Mesh(new T.RingGeometry(.11, .16, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#4fd8c8', transparent: true, opacity: .9, depthWrite: false, toneMapped: false })); an.visible = false; an.renderOrder = 5; io.scene.add(an); this.segno = an;
    document.addEventListener('visibilitychange', () => { if (!document.hidden && this.io.S.tel) this.sveglio(true); if (document.hidden && this.io.S.tel && !this.pausa && ['giro', 'sala', 'bil', 'ese'].includes(this.modo) && this.s.foglio.hidden) this.a_pausa(); }); addEventListener('resize', () => this.misura()); d.addEventListener('webglcontextlost', e => { if (this.io.S.tel) { e.preventDefault(); this.foglio('<h2>La grafica si è fermata</h2><p>Il telefono ha chiuso il gioco per liberare memoria. I progressi sono salvi.</p><button data-a="ricarica" class="t-giallo">Riparti</button>'); } });
  }
  a_ricarica() { location.reload(); }
  // i piedi li decide chi gioca?
  get manuale() { return !!this.io.op.val('piedi'); }
  get durezza() { return this.g ? GARE[this.g.k].dur : 1; }

  // ---------------------------------------------------------- INGRESSO E USCITA
  entra(lezione) {
    const io = this.io, S = io.S; if (!S.pronto || S.tel) return; io.audio.avvia(); S.tel = true; S.occhi = false; S.vista = 'allenatore'; document.body.classList.remove('gioca', 'occhi', 'dentro', 'trascina'); document.body.classList.add('tel'); this.r.hidden = false; io.applica('atleta'); io.camera.fov = 50;
    if (!IOS && !DAICONA && !PROVA) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('portrait').catch(() => {})).catch(() => {});
    this.nascondi(); if (io.bil) io.bil.dito = true; this.pr = Math.min(devicePixelRatio || 1, 2); this.risoluzione(); this.misura(); this.na = lim(io.op.val('allest'), 0, ALLESTIMENTI.length - 1); this.k = 0; this.monta(); this.sveglio(true); this.vai('menu'); this.disegna(); if (!lezione) return this.benvenuto(); this.na = 0; io.dissolvi(() => this.entraGiro({ b: 0, d: 1.4 }));
  }
  a_esci() { this.esci(); }
  esci() {
    const io = this.io, S = io.S; this.chiudiFoglio(); this.sveglio(false); this.vai(''); S.tel = false; this.pausa = false; document.body.classList.remove('tel', 'giro', 'storto'); this.r.hidden = true; for (const m of this.anelli) m.visible = false; io.bil?.lascia(); if (io.bil) io.bil.dito = false; io.camera.near = .05; io.camera.fov = 62; io.camera.updateProjectionMatrix(); io.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); io.renderer.setSize(innerWidth, innerHeight);
    io.mondo.allestisci(io.op.val('allest')); io.atl.mondo = io.mondo; io.terraSubito(); io.posaBlocco(0); if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  }
  risoluzione() { const R = this.io.renderer; R.setPixelRatio(this.pr); R.setSize(innerWidth, innerHeight); }
  misura() {
    if (!this.io.S.tel) return; const w = innerWidth, h = innerHeight; this.s.gira.hidden = !(w > h && h < 520 && ['sala', 'ese', 'bil'].includes(this.modo)); document.body.classList.toggle('storto', !this.s.gira.hidden); const y = e => e && !e.closest('[hidden]') ? e.getBoundingClientRect() : null, s = this.s[['ese', 'bil', 'giro'].includes(this.modo) ? this.modo : 'sala'], a = y(s.querySelector('.t-su')), b = [...s.querySelectorAll('.t-giu')].map(y).find(r => r && r.height); this.su = a ? a.bottom + 6 : 20; { const c = document.body.classList, z = this.modo === 'sala' && c.contains('piedi') && c.contains('lezione') ? document.getElementById('lezione').getBoundingClientRect() : null; if (z?.height) this.su = z.bottom + 6; }          // lezione con i piedi da decidere: il riquadro sta in alto e l'inquadratura ne tiene conto
    this.giu = b ? h - b.top + 4 : 20; if (this.modo === 'giro') { this.giu = this.s.carta.hidden ? 20 : h - this.s.carta.getBoundingClientRect().top + 4; const c = this.io.camera; c.near = .05; c.fov = w > h ? 64 : 80; c.updateProjectionMatrix(); } document.body.style.setProperty('--giu', this.giu + 'px'); document.body.style.setProperty('--su', this.su + 'px'); document.body.classList.toggle('giro', this.modo === 'giro'); if (this.modo !== 'sala') { document.body.classList.remove('piedi'); this.pTerra = null; }
  }
  vai(m) {
    if (m !== 'giro') this.fuoriGiro(); if (m === 'menu') this.casa = 'menu'; const o = screen.orientation; try { m === 'giro' || m === 'menu' ? o?.unlock?.() : o?.lock?.('portrait')?.catch?.(() => {}); } catch {} const nudo = m === 'bil'; if (nudo !== !!this.nudo) { this.nudo = nudo; nudo ? this.io.corpi.forEach(k => k.mostra(false)) : this.io.applica('atleta'); }
    this.modo = m; for (const k of ['menu', 'giro', 'sala', 'ese', 'bil']) this.s[k].hidden = k !== m; this.car = null; this.dita.clear(); this.s.carica.setAttribute('hidden', ''); this.s.cerchio.hidden = true; this.cam.ok = this.cam.ok && m !== 'bil'; for (const a of this.anelli) a.visible = false; document.getElementById('messaggio').hidden = true; this.misura();
  }
  benvenuto() {
    if (DAICONA || PROVA) return; let v = 0; try { v = +localStorage.getItem('pietro-icona') || 0; } catch {} if (v > 1) return; try { localStorage.setItem('pietro-icona', v + 1); } catch {}
    if (IOS) { const c = this.io.car.codice(); try { localStorage.setItem('pietro-codice', c); } catch {} history.replaceState(null, '', '#c=' + c); }          // l'icona della schermata Home ha una memoria sua: la carriera la segue nell'indirizzo
    if (IOS) this.foglio(`<h2>Mettilo sulla schermata Home</h2><p>Da lì si apre a tutto schermo e la carriera non si perde. Conviene farlo adesso, prima di cominciare.</p><ol><li>Tocca <b>Condividi</b> ${ico('<path d="M12 15V3m-4 4 4-4 4 4M6 11H5v10h14V11h-1"/>')} nel browser</li><li>Scegli <b>Aggiungi alla schermata Home</b></li><li>Apri il gioco dalla nuova icona</li></ol><button data-a="chiudi" class="t-giallo">Ho capito</button>`);
    else if (this.invito) this.foglio('<h2>Vuoi l’icona sul telefono?</h2><p>Il gioco si apre a tutto schermo, come un’app. Non occupa quasi spazio.</p><button data-a="installa" class="t-giallo">Aggiungi l’icona</button><button data-a="chiudi">Non adesso</button>');
  }
  a_installa() { this.chiudiFoglio(); this.invito?.prompt?.(); this.invito = null; }

  // ---------------------------------------------------------- FOGLIO DAL BASSO
  foglio(h, cl = '') { const f = this.s.foglio; f.className = 't-foglio ' + cl; f.firstElementChild.innerHTML = h; f.hidden = false; document.getElementById('messaggio').hidden = true; this.car = null; this.s.carica.setAttribute('hidden', ''); f.querySelector('button')?.focus?.({ preventScroll: true }); }
  chiudiFoglio() { this.s.foglio.hidden = true; }
  a_chiudi() { this.chiudiFoglio(); this.pausa = false; }
  a_pausa() { this.pausa = true; const g = this.g, m = this.modo; this.foglio(`<h2>In pausa</h2><button data-a="chiudi" class="t-giallo">Riprendi</button>${m === 'sala' ? (g ? '<button data-a="passa">Passa al blocco dopo</button><button data-a="menu">Smetti e riprendi dopo</button>' : `<button data-a="menu">${this.casa === 'giro' ? 'Torna in palestra' : 'Torna ai blocchi'}</button>`) : m === 'giro' ? '<button data-a="menuGiro">Torna al menu</button>' : `<button data-a="menu">${this.casa === 'giro' ? 'Torna in palestra' : 'Torna al menu'}</button>`}${m === 'sala' ? `<button data-a="cambiaPiedi">Piedi: ${this.io.op.val('piedi') ? 'decide l’allenatore' : 'automatici'}</button>` : ''}${['sala', 'giro'].includes(m) ? `<button data-a="frasi">Frasi motivazionali: ${this.io.op.val('frasi') ? 'accese' : 'spente'}</button>` : ''}<button data-a="audio">${this.io.op.val('suoni') ? 'Togli l’audio' : 'Rimetti l’audio'}</button>`); }
  a_frasi() { this.io.op.metti('frasi', this.io.op.val('frasi') ? 0 : 1); this.a_pausa(); }
  a_cambiaPiedi() { this.a_piedi({}, this.io.op.val('piedi') ? 0 : 1); this.a_pausa(); }
  a_audio() { const o = this.io.op, on = o.val('suoni') > 0; for (const k of ['suoni', 'voce']) o.metti(k, on ? 0 : voce(k).def); if (!this.s.foglio.hidden) this.a_pausa(); else this.disegna(); }
  a_menu() { this.chiudiFoglio(); this.pausa = false; if (this.casa === 'giro' && this.modo !== 'giro') return this.tornaGiro(); const da = this.modo; if (this.g) { this.salvaGara(); this.g = null; this.scheda = 'gara'; } this.io.bil?.lascia(); this.es = null; this.io.dissolvi(() => { if (da !== 'sala' || this.dg || this.io.mondo.solo < 0) this.monta(); else { this.io.terraSubito(); this.io.posaBlocco(0); this.riposa(); this.tent = 0; this.aperto = false; this.finito = 0; } this.vai('menu'); this.disegna(); }); }

  // ---------------------------------------------------------- MENU
  a_scheda(d) { this.scheda = d.k; this.disegna(); this.main.scrollTop = 0; }
  disegna() {
    if (this.modo !== 'menu') return; const k = this.scheda; for (const b of this.s.menu.querySelectorAll('nav button')) b.setAttribute('aria-pressed', b.dataset.k === k); this.main.innerHTML = this['p_' + k]();
  }
  p_blocchi() {
    const a = ALLESTIMENTI[this.na], sala = this.io.car.d.sala, n = a.blocchi.filter(b => sala[`${this.na + 1}-${b[6]}`]).length;
    return `<button data-a="giro" class="t-giallo t-largo t-passi">${ico('<path d="M8.2 3.2c1.7 0 2.6 1.7 2.4 4-.2 1.9-.7 3-1 4.6H6.3C5.6 9.7 5 8.5 5 6.7c0-2 1.3-3.5 3.2-3.5ZM6.6 14.3h3c0 1.8-.5 2.9-1.6 2.9s-1.5-1.2-1.4-2.9ZM15.8 7.2c1.9 0 3.2 1.5 3.2 3.5 0 1.8-.6 3-1.3 5.1h-3.3c-.3-1.6-.8-2.7-1-4.6-.2-2.3.7-4 2.4-4ZM14.4 18.3h3c.1 1.7-.3 2.9-1.4 2.9s-1.6-1.1-1.6-2.9Z"/>')}<span><b>Gira la palestra</b>Cammina dove vuoi e scegli i blocchi</span></button><div class="t-capo"><button data-a="allest0" aria-label="Allestimento precedente">${ico('<path d="m15 5-7 7 7 7"/>')}</button><h2>${a.nome}<small>Allestimento ${this.na + 1} di ${ALLESTIMENTI.length} · ${n} di ${a.blocchi.length} saliti</small></h2><button data-a="allest1" aria-label="Allestimento successivo">${ico('<path d="m9 5 7 7-7 7"/>')}</button></div><div class="t-lista">${a.blocchi.map((b, i) => { const f = sala[`${this.na + 1}-${b[6]}`]; return `<button data-a="blocco" data-k="${i}" class="t-bl"><i style="background:${COLORI[b[0]]};color:${['bianco', 'giallo'].includes(b[0]) ? '#16181a' : '#fff'}">${b[6]}</i><span><b>${SCALA[b[0]]}</b>${b[2]}</span>${f ? `<em aria-label="Già salito">${ico('<path d="m5 12.5 4.5 4.5L19 7.5" stroke-width="3"/>')}</em>` : ''}</button>`; }).join('')}</div>`;
  }
  a_allest(d, i) { this.na = (this.na + (i ? 1 : -1) + ALLESTIMENTI.length) % ALLESTIMENTI.length; this.k = 0; this.disegna(); this.io.dissolvi(() => this.monta()); }
  a_blocco(d) { this.apri(this.na, +d.k); }
  p_gara() {
    const v = this.io.car.d.veloce, c = v.corso; return `<h2>Gara veloce<small>4 blocchi, 5 tentativi l’uno, classifica subito</small></h2>${c ? `<button data-a="riprendi" class="t-giallo t-largo">Riprendi: ${GARE[c.k].nome}, blocco ${c.n + 1} di 4</button>` : ''}<div class="t-righe">${Object.keys(GARE).map(k => { const m = v.migliori[k]; return `<button data-a="gara" data-k="${k}" class="t-riga"><span><b>${GARE[k].nome}</b>${LIVELLI[GARE[k].liv]} · per il podio forza ${FORZA_PODIO[k]}</span><em>${m ? `${m}°<small>il migliore</small>` : '<small>mai fatta</small>'}</em></button>`; }).join('')}</div><p class="t-nota">Punti come da regolamento FASI: top 25, zona 10, meno 0,1 per ogni tentativo fallito. Le gare lunghe con raduno e finali sono su PC e visore.</p>`;
  }
  p_allenati() {
    const d = this.io.car.d, l = d.lampo, n = l.g === d.giorno ? l.n : 0, r = Math.round(RESA[Math.min(4, n)] * 100); return `<h2>Esercizi lampo<small>30 secondi l’uno</small></h2><div class="t-righe"><button data-a="campus" class="t-riga"><span><b>Campus</b>Potenza. Tocca il lato che si accende</span><em>${l.campus || 0}<small>record</small></em></button><button data-a="tacca" class="t-riga"><span><b>Tieni la tacca</b>Dita. Segui il cerchio con il dito</span><em>${l.dita || 0} s<small>record</small></em></button></div><p class="t-nota">${n ? `Oggi ne hai fatti ${n}: il prossimo rende il ${r}%. Dormendo si torna al 100%.` : 'Il primo esercizio del giorno rende di più. Poi conviene dormire.'}</p><button data-a="dormi" class="t-largo">Vai a dormire (giorno ${d.giorno})</button>`;
  }
  p_biliardino() { const v = this.io.op.val('bil') || 1, b = this.io.car.d.bil; return `<h2>Biliardino<small>Si vince a 5 gol. Tu sei i rossi</small></h2><div class="t-scelta" role="group" aria-label="Avversario">${['Facile', 'Normale', 'Forte'].map((n, i) => `<button data-a="livbil${i + 1}" aria-pressed="${v === i + 1}">${n}</button>`).join('')}</div><button data-a="bil" class="t-giallo t-largo">Gioca</button><p class="t-nota">Trascina il dito di lato per far scorrere la stecca. Uno scatto verso l’alto tira.${b[0] + b[1] ? ` Partite vinte ${b[0]}, perse ${b[1]}.` : ''}</p>`; }
  a_livbil(d, i) { this.io.op.metti('bil', i); this.disegna(); }
  p_pietro() {
    const io = this.io, d = io.car.d, o = io.op, bar = (n, x) => `<label>${n}<meter max="100" value="${x}"></meter><output>${Math.round(x)}</output></label>`, scelta = (id, n) => { const q = voce(id); return `<div class="t-opz"><h3>${n}</h3><div class="t-scelta" role="group" aria-label="${n}">${q.v.map((x, i) => `<button data-a="opz" data-o="${id}" data-i="${i}" aria-pressed="${o.i[id] === i}">${x[0]}</button>`).join('')}</div></div>`; }, al = voce('altezza');
    return `<div class="t-chi"><h2>${io.gio.nome}<small>Giorno ${d.giorno} · livello su strapiombo ${io.car.grado()}</small></h2><button data-a="gioc">Giocatori</button></div><div class="t-barre">${['dita', 'potenza', 'resistenza'].map(k => bar(NOMI[k], d[k])).join('')}</div><button data-a="dormi" class="t-largo">Vai a dormire</button>${scelta('piedi', 'Piedi')}<p class="t-nota">Con «Decide l’allenatore» scegli tu dove va ogni piede. L’allenatore sei tu.</p>${scelta('fatica', 'Fatica')}<div class="t-opz"><h3>Altezza</h3><label class="t-cur"><input type="range" min="0" max="${al.v.length - 1}" value="${o.i.altezza}" data-o="altezza" aria-label="Altezza"><output>${al.v[o.i.altezza][0]}</output></label></div>${scelta('frasi', 'Frasi motivazionali')}<p class="t-nota">Quando cadi l’allenatore dice la sua: leggi la frase e senti la voce.</p><div class="t-opz"><h3>Audio</h3><div class="t-scelta" role="group" aria-label="Audio"><button data-a="audio" aria-pressed="${o.val('suoni') > 0}">${o.val('suoni') > 0 ? 'Acceso' : 'Spento'}</button></div></div><div class="t-opz"><h3>Carriera</h3><p class="t-nota">Ogni giocatore ha la sua, salvata su questo telefono. Per portarla su un altro telefono mostra il codice, per il PC manda il file.</p><div class="t-scelta"><button data-a="codice">Mostra il codice</button><button data-a="manda">Manda il file</button><button data-a="carica">Carica un file</button></div></div>`;
  }
  a_gioc() { this.io.chiGioca(); }
  a_opz(d) { this.io.op.metti(d.o, +d.i); this.disegna(); }
  a_dormi() { const io = this.io; io.car.dormi(); for (const H of io.atl.H) { H.forza = 1; H.gesso = 1; } io.audio.parla('dormi', true); this.disegna(); this.foglio(`<h2>Buongiorno: giorno ${io.car.d.giorno}</h2><p>Braccia fresche. Gli esercizi lampo rendono di nuovo al massimo.</p><button data-a="chiudi" class="t-giallo">Bene</button>`); }
  a_codice() { this.foglio('<h2>La tua carriera in un codice</h2><canvas class="t-qr" aria-label="Codice QR"></canvas><p>Inquadralo con la fotocamera dell’altro telefono: il gioco si apre con questa carriera.</p><button data-a="chiudi" class="t-giallo">Chiudi</button>'); disegnaQR(this.s.foglio.querySelector('canvas'), indirizzo(this.io.car.codice()), 4); }
  async a_manda() { const f = new File([JSON.stringify({ ...JSON.parse(this.io.car.esporta()), tel: 1 })], nomeFile(this.io.gio.nome), { type: 'application/json' }); try { if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f], title: `Carriera di ${this.io.gio.nome}` }); return; } } catch (e) { if (e.name === 'AbortError') return; } const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  a_carica() { const x = document.createElement('input'); x.type = 'file'; x.accept = '.json,application/json'; x.onchange = async () => { try { const n = this.io.importaFile(await x.files[0].text()); this.foglio(`<h2>Carriera caricata</h2><p>Adesso giochi come ${n}.</p><button data-a="chiudi" class="t-giallo">Bene</button>`); } catch { this.foglio('<h2>File non valido</h2><p>Questo file non contiene una carriera.</p><button data-a="chiudi" class="t-giallo">Chiudi</button>'); } this.disegna(); }; x.click(); }

  // ---------------------------------------------------------- GIRARE LA PALESTRA: leva a sinistra per camminare, l'altro dito per guardare, un tocco per scegliere
  a_giro() { this.io.dissolvi(() => this.entraGiro()); }
  entraGiro(posto) {
    const io = this.io, A = io.atl; if (this.modo === 'menu' || !this.posto) this.chiudiFoglio(); this.g = null; this.es = null; io.mondo.allestisci(this.na); A.mondo = io.mondo; io.terraSubito(); this.dg = null; this.vai('giro'); this.casa = 'giro'; io.S.occhi = true; A.libero = { yaw: 0, muove: false }; for (const k of io.comparse) k.vis = undefined; io.applica('atleta'); this.scelto = null; this.meta = null; this.lv.x = this.lv.y = 0; this.tV = 0; this.carta(null);
    if (posto?.b >= 0 && io.BLOCCHI[posto.b]) { io.posaBlocco(posto.b); const n = PARETI[io.BLOCCHI[posto.b].w].n; io.porta(A.pos.clone().addScaledVector(v1.copy(n).setY(0).normalize(), posto.d || 1.1), Math.atan2(n.x, n.z), .12); } else if (posto?.p) io.porta(posto.p, posto.y, posto.x); else io.porta(V(1.6, 0, 4.2), .42, .06); this.misura(); let v = 0; try { v = +localStorage.getItem('pietro-giro') || 0; localStorage.setItem('pietro-giro', v + 1); } catch {} if (v < 3 && !posto) io.msg.di('Leva a sinistra per camminare. Trascina per guardarti intorno. Tocca un blocco per sceglierlo', 7);
  }
  tornaGiro() { const m = this.modo, p = m === 'sala' && !this.dg ? { b: this.k } : this.posto; this.io.bil?.lascia(); this.es = null; this.io.dissolvi(() => this.entraGiro(p || { b: 0 })); }
  fuoriGiro() { const io = this.io; if (!io.S.occhi) return; this.posto = { p: io.atl.pos.clone(), y: io.mouse.y, x: io.mouse.x }; io.S.occhi = false; io.atl.libero = null; this.segno.visible = false; this.meta = null; this.nascondi(); io.applica('atleta'); }
  nascondi() { for (const k of this.io.comparse) { k.vis = false; for (const m of k.parti) m.visible = false; } }
  a_menuGiro() { this.chiudiFoglio(); this.pausa = false; this.casa = 'menu'; this.scheda = 'blocchi'; this.a_menu(); }
  // la leva: si appoggia dove metti il pollice
  preparaLeva(z) {
    const L = this.lv, b = z.querySelector('b'), k = z.querySelector('i'), R = 54, metti = (x, y) => { b.style.transform = k.style.transform = ''; b.style.left = k.style.left = x + 'px'; b.style.top = k.style.top = y + 'px'; L.cx = x; L.cy = y; }, casa = () => { b.style.left = b.style.top = k.style.left = k.style.top = k.style.transform = ''; z.classList.remove('viva'); L.x = L.y = 0; L.id = -1; };
    z.addEventListener('pointerdown', e => { if (L.id >= 0 || this.pausa) return; this.io.audio.avvia(); try { z.setPointerCapture(e.pointerId); } catch {} const r = z.getBoundingClientRect(); L.id = e.pointerId; L.t = e.timeStamp; L.x0 = e.clientX; L.y0 = e.clientY; L.max = 0; metti(lim(e.clientX - r.left, 62, r.width - 10), lim(e.clientY - r.top, 20, r.height - 62)); L.ox = r.left; L.oy = r.top; z.classList.add('viva'); });
    z.addEventListener('pointermove', e => { if (e.pointerId !== L.id) return; let x = e.clientX - L.ox - L.cx, y = e.clientY - L.oy - L.cy; const d = Math.hypot(x, y), q = Math.min(1, d / R); L.max = Math.max(L.max, Math.hypot(e.clientX - L.x0, e.clientY - L.y0)); if (d > R) { x *= R / d; y *= R / d; } k.style.transform = `translate(${x}px,${y}px)`; const f = q < .14 ? 0 : (q - .14) / .86; L.x = d ? x / Math.min(d, R) * f : 0; L.y = d ? y / Math.min(d, R) * f : 0; });
    for (const n of ['pointerup', 'pointercancel']) z.addEventListener(n, e => { if (e.pointerId !== L.id) return; const tocco = n === 'pointerup' && L.max < 10 && e.timeStamp - L.t < 260; casa(); if (tocco) this.toccaGiro(e.clientX, e.clientY); });
  }
  // passo di questo istante, nel sistema di chi guarda: x a destra, z indietro
  cammina(dt) {
    const L = this.lv, o = V(); if (this.pausa || this.modo !== 'giro') return o; if (L.x || L.y) { this.meta = null; this.segno.visible = false; return o.set(L.x, 0, L.y); } const m = this.meta; if (!m) return o; const p = this.io.atl.pos; o.subVectors(m.p, p).setY(0); const d = o.length(); m.t += dt; if (d < .22 || m.t > 12) { this.meta = null; this.segno.visible = false; return o.set(0, 0, 0); } if ((m.c += dt) > .5) { if (m.d - d < .12) { this.meta = null; this.segno.visible = false; return o.set(0, 0, 0); } m.c = 0; m.d = d; } return o.multiplyScalar(Math.min(1, d * 1.6 + .25) / d).applyAxisAngle(UP, -this.io.mouse.y);
  }
  occhioGiu(e) { if (this.oc) return; try { this.io.dom.setPointerCapture(e.pointerId); } catch {} this.oc = { id: e.pointerId, x: e.clientX, y: e.clientY, m: 0, t: e.timeStamp }; }
  occhioMuovi(e) { const o = this.oc; if (!o || o.id !== e.pointerId) return; const dx = e.clientX - o.x, dy = e.clientY - o.y, k = 2.3 / Math.min(560, innerWidth, innerHeight * 1.3), M = this.io.mouse; o.x = e.clientX; o.y = e.clientY; o.m += Math.abs(dx) + Math.abs(dy); if (o.m < 8) return; M.y -= dx * k; M.x = lim(M.x - dy * k, -1.3, 1.4); }
  occhioSu(e, via) { const o = this.oc; if (!o || o.id !== e.pointerId) return; this.oc = null; if (!via && o.m < 10 && e.timeStamp - o.t < 600) this.toccaGiro(e.clientX, e.clientY); }
  // che cosa c'è sotto il dito: biliardino, una presa (e quindi il suo blocco), oppure il pavimento
  toccaGiro(x, y) {
    const io = this.io, c = io.camera, r = io.raggio(x, y), W = innerWidth, H = innerHeight; if (io.bil.punta(r.origin, r.direction) >= 0) return this.scegli({ t: 'bil' }); let m = null, mc = 1e9; v3.copy(r.origin); const pav = r.direction.y < -.03 ? (io.atl.pos.y - v3.y) / r.direction.y : 99; for (const h of io.mondo.prese) { if (h.zoccolo || h.blocco == null && !h.campus && !h.muro) continue; v2.subVectors(h.pos, v3); const d = v2.length(); if (d > 11 || v2.dot(h.n) > 0) continue; v1.copy(h.pos).project(c); if (v1.z > 1) continue; const D = Math.hypot((v1.x + 1) / 2 * W - x, (1 - v1.y) / 2 * H - y); if (D < (d > pav + .4 ? 16 : 46) && D + d * 5 < mc) { mc = D + d * 5; m = h; } }
    if (m && this.libera(v3, m)) return this.scegli(m.campus ? { t: 'campus' } : m.muro ? { t: 'muro' } : { t: 'blocco', b: m.blocco }); const d = io.raggio(x, y), y0 = io.atl.pos.y; if (d.direction.y < -.03) { const t = Math.min(9, (y0 + .01 - d.origin.y) / d.direction.y); if (t > 0) { const p = V().copy(d.origin).addScaledVector(d.direction, t); this.meta = { p, t: 0, c: 0, d: Math.hypot(p.x - io.atl.pos.x, p.z - io.atl.pos.z) }; this.segno.position.set(p.x, y0 + .025, p.z); this.segno.visible = true; this.scelto = null; } }
  }
  // tra gli occhi e la presa c'è un'altra parete o il pavimento del soppalco?
  libera(o, h) { if (o.y > SOP.y && h.pos.y < SOP.y && o.z > SOP.z0 + .3 && h.pos.z < SOP.z0) { const t = (SOP.y - o.y) / (h.pos.y - o.y); if (o.z + (h.pos.z - o.z) * t > SOP.z0) return false; } return true; }
  scegli(q) { this.scelto = { ...q, scade: 9 }; this.carta(q); this.io.audio.tic(); this.vibra(10); }
  // che cosa c'è vicino e davanti
  davanti() {
    const io = this.io, p = io.atl.pos, y = io.mouse.y, fx = -Math.sin(y), fz = -Math.cos(y), vede = (x, z, r, k) => { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); return d < r && (d < .6 || (dx * fx + dz * fz) / d > k) ? d : 0; }; if (p.y > 1.5) return vede(io.bil.q.x, io.bil.q.z, 1.9, .3) ? { t: 'bil' } : null; if (vede(5.7, 5.75, 2.3, .55)) return { t: 'campus' }; let m = null, md = 9; io.BLOCCHI.forEach((B, i) => { const h = B.lista[0], d = vede(h.pos.x, h.pos.z, 2.7, .72); if (d && d < md) { md = d; m = { t: 'blocco', b: i }; } }); if (!m && vede(4.1, 4.3, 2.4, .6)) return { t: 'muro' }; return m;
  }
  carta(q) {
    const s = this.s.carta, k = q ? q.t + (q.b ?? '') : ''; if (k === this.kCarta && s.hidden === !q) return; this.kCarta = k; this.cq = q; s.hidden = !q; if (q) { const [i, sp, bt] = s.children, [t, n] = sp.children; i.style.background = '#23292c'; i.style.color = '#f2c20c'; bt.hidden = false;
      if (q.t === 'blocco') { const B = this.io.BLOCCHI[q.b]; i.textContent = B.num; i.style.background = COLORI[B.col]; i.style.color = ['bianco', 'giallo'].includes(B.col) ? '#16181a' : '#fff'; t.textContent = B.liv; n.textContent = this.io.car.d.sala[`${this.na + 1}-${B.num}`] ? `${B.stile} · già salito` : B.stile; bt.textContent = 'Arrampica'; }
      else { const [a, b, c, ic] = { bil: ['Biliardino', `${this.io.car.d.bil[0]} vinte, ${this.io.car.d.bil[1]} perse`, 'Gioca', SCHEDE[3][2]], campus: ['Campus', 'Esercizi da 30 secondi', 'Allenati', SCHEDE[2][2]], muro: ['Parete 40°', 'Si scala dal PC e dal visore', '', SCHEDE[0][2]] }[q.t]; i.innerHTML = ico(ic); t.textContent = a; n.textContent = b; bt.textContent = c; bt.hidden = !c; } } this.misura();
  }
  a_usa() { const q = this.cq; if (!q) return; this.scelto = null; if (q.t === 'blocco') this.apri(this.na, q.b); else if (q.t === 'bil') this.a_bil(); else this.foglio('<h2>Campus<small>Un esercizio dura 30 secondi</small></h2><button data-a="campus" class="t-giallo">Campus: potenza</button><button data-a="tacca">Tieni la tacca: dita</button><button data-a="chiudi">Chiudi</button>'); }
  a_luoghi() { this.foglio(`<h2>Dove vuoi andare?</h2><div class="t-luoghi">${LUOGHI.map(([n], i) => `<button data-a="vai" data-i="${i}">${n}</button>`).join('')}</div><button data-a="montati">Cambia i blocchi montati</button><button data-a="chiudi">Resto qui</button>`); }
  a_montati() { this.foglio(`<h2>Quale allestimento?<small>8 blocchi per volta, facili e difficili</small></h2><div class="t-luoghi">${ALLESTIMENTI.map((a, i) => `<button data-a="rimonta" data-i="${i}" aria-pressed="${i === this.na}">${a.nome}</button>`).join('')}</div><button data-a="chiudi">Lascio questo</button>`); }
  a_rimonta(d) { this.chiudiFoglio(); if (+d.i === this.na) return; this.na = +d.i; this.k = 0; const A = this.io.atl, M = this.io.mouse, p = { p: A.pos.clone(), y: M.y, x: M.x }; this.io.audio.parla('allest_' + (this.na + 1), true); this.io.dissolvi(() => this.entraGiro(p)); }
  a_vai(d) { const [, p, t, x] = LUOGHI[+d.i], io = this.io; this.chiudiFoglio(); this.scelto = null; this.meta = null; this.segno.visible = false; io.dissolvi(() => io.porta(V(...p), Math.atan2(p[0] - t[0], p[2] - t[1]), x)); }
  aggGiro(dt) {
    this.tA += dt; for (let k = 0; k < 2; k++) { const m = this.anelli[k], h = this.cq?.t === 'blocco' && this.io.BLOCCHI[this.cq.b]?.lista[k]; m.visible = !!h && h.pos.distanceTo(this.io.testaW) > 1.3; if (!m.visible) continue; m.geometry = this.geo[0]; m.material = this.mat[0]; m.position.copy(h.pos).addScaledVector(h.n, h.d + .02); m.quaternion.copy(this.io.camera.quaternion); m.scale.setScalar(Math.max(.1, h.r * 1.45) * (1 + .12 * Math.sin(this.tA * 5))); }          // le due prese di partenza del blocco scelto
    const io = this.io, p = io.atl.pos; if (this.scelto && (this.scelto.scade -= dt) < 0) this.scelto = null; if (this.segno.visible) this.segno.scale.setScalar(1 + .12 * Math.sin(this.tA * 8)); if ((this.tV -= dt) > 0) return; this.tV = .15; this.carta(this.scelto || this.davanti()); const S_ = SOP.scala, z = p.y > 1.5 ? (p.x > 3.2 && p.z < 14 ? 'Angolo bar' : p.x > 1 && p.z > 14.2 ? 'Ingresso' : 'Soppalco') : p.x > S_.x0 && p.x < S_.x1 && p.z > S_.z0 && p.z < S_.z1 ? 'Scala' : p.z > 4.8 ? 'Sotto il soppalco' : 'Sala boulder'; if (this.titG[0].textContent !== z) this.titG[0].textContent = z; const n = ALLESTIMENTI[this.na].nome; if (this.titG[1].textContent !== n) this.titG[1].textContent = n;
  }

  // ---------------------------------------------------------- BLOCCHI: si monta un blocco solo, così sullo schermo piccolo si legge bene
  monta(dg) { this.fuoriGiro(); const io = this.io, m = io.mondo; this.dg = dg || null; dg ? m.allestisci(0, { dati: [dg.d], nome: 'Gara veloce', sigla: '' }) : m.allestisci(this.na, null, this.k); io.atl.mondo = m; io.terraSubito(); io.posaBlocco(0); this.nuovo(); }
  nuovo() {
    const B = this.B = this.io.BLOCCHI[0]; this.L = B.lista; this.M = B.lista.slice(0, B.mani); this.w = PARETI[B.w]; const s = this.L.map(h => h.s), y = this.L.map(h => h.pos.y); this.box = { s0: Math.min(...s), s1: Math.max(...s), y0: Math.min(...y), y1: Math.max(...y) }; this.cen = V(); for (const h of this.L) this.cen.add(h.pos); this.cen.multiplyScalar(1 / this.L.length); this.cen.y = (this.box.y0 + this.box.y1) / 2; this.ult = -1; this.tent = this.g?.t || 0; this.zona = this.g?.z || 0; if (this.g) this.g.t = this.g.z = 0; this.topT = 0; this.finito = 0; this.aperto = false; this.riposa(); this.cam.ok = false; this.titolo();
  }
  riposa() { this.ult = -1; this.forzata = -1; this.prenota = this.prova = this.car = this.daFare = this.provaP = this.daFareP = null; this.vuole = false; this.zoom = 1; this.pan.x = this.pan.y = 0; this.fermo = 0; }
  titolo() {
    const B = this.B, g = this.g; if (!B) return; this.tit[0].textContent = g ? `Blocco ${g.n + 1} di 4` : `${ALLESTIMENTI[this.na].nome} · ${B.num}`; this.tit[1].textContent = g ? (this.tent ? `Tentativo ${Math.min(5, this.tent + (this.aperto ? 0 : 1))} di 5` : `${GARE[g.k].nome}, ${LIVELLI[GARE[g.k].liv]}`) + (this.zona ? ' · zona' : '') : `${B.liv} · ${B.stile}`;
    for (const k of ['prima', 'dopo']) this.s.sala.querySelector(`[data-a=${k}]`).hidden = !!g;
  }
  apri(na, k) { this.na = na; this.k = k; this.g = null; this.io.dissolvi(() => { this.monta(); this.vai('sala'); this.titolo(); this.pannello(); this.io.audio.parla('col_' + this.B.col, true); this.aiuto1(); }); }
  aiuto1() { let v = 0; try { v = +localStorage.getItem('pietro-aiuto') || 0; localStorage.setItem('pietro-aiuto', v + 1); } catch {} if (v < 3) this.io.msg.di('Premi «Parti», poi tocca le prese una alla volta', 6); }
  a_prima() { this.salta(-1); } a_dopo() { this.salta(1); }
  salta(d) { let k = this.k + d, na = this.na; const n = ALLESTIMENTI.length; if (k < 0) { na = (na - 1 + n) % n; k = ALLESTIMENTI[na].blocchi.length - 1; } else if (k >= ALLESTIMENTI[na].blocchi.length) { na = (na + 1) % n; k = 0; } this.chiudiFoglio(); this.apri(na, k); }
  // sotto: a terra «Parti», in parete le due mani
  pannello() { const t = this.io.atl.modo === 'terra' && !this.io.atl.meta && !this.vuole, s = this.s.sala, p = this.manuale; if (this.pTerra === t && this.pPiedi === p) return; this.pTerra = t; this.pPiedi = p; document.body.classList.toggle('piedi', p && !t); s.querySelector('.t-piedi').hidden = !p; s.querySelectorAll('.t-modo button').forEach((b, i) => b.setAttribute('aria-pressed', i === +p)); s.querySelector('.t-terra').hidden = !t; s.querySelector('.t-parete').hidden = t; s.querySelector('[data-a=scendi]').textContent = !t ? 'Scendi' : this.g ? 'Esci' : this.casa === 'giro' ? 'Palestra' : 'Blocchi'; this.misura(); }
  a_parti() { if (this.finito) return; this.vuole = true; this.chiudiFoglio(); this.parti(); this.pannello(); }
  parti() { // prima un po' di magnesite, poi le due prese di partenza
    const A = this.io.atl; if (A.modo !== 'terra' || A.att || A.meta || A.gessoT) return; if (Math.min(A.H[0].gesso, A.H[1].gesso) < .5) { A.prendiGesso(); return; } this.vuole = false; this.riposa(); A.ordina(0, this.M[0]); A.ordina(1, this.M[1]);
  }
  a_scendi() { const A = this.io.atl; if (this.finito) return; if (A.modo === 'parete') A.cadi(); else if (A.modo === 'terra' && !this.vuole && !A.meta) return this.a_menu(); this.vuole = false; if (A.meta) A.meta = A.coda = null; }
  a_gesso() { if (!this.io.atl.prendiGesso()) this.io.audio.no(); }
  a_mano(d, i) { this.forzata = this.forzata === i ? -1 : i; }
  a_piede(d, i) { this.forzata = this.forzata === 2 + i ? -1 : 2 + i; }
  a_piedi(d, i) { const o = this.io.op; if (o.i.piedi === i) return; o.metti('piedi', i); if (this.forzata > 1) this.forzata = -1; this.pannello(); this.io.msg.di(i ? 'L’allenatore sei tu: tocca un appoggio in basso e il piede ci va' : 'I piedi si sistemano da soli', 4); }
  aiutoPiedi() { if (document.body.classList.contains('lezione')) return; let v = 0; try { v = +localStorage.getItem('pietro-aiuto-piedi') || 0; localStorage.setItem('pietro-aiuto-piedi', v + 1); } catch {} if (v < 4) this.io.msg.di('Cerchi arancioni: tocca dove mettere i piedi. Cerchi azzurri: le mani', 6); }

  // ---------------------------------------------------------- QUALE MANO, E SE CI ARRIVA
  prevista(k) { return k < 2 ? Math.max(0, k) : (this.B.prima + k) % 2; }
  scelta(h) {
    const A = this.io.atl, k = this.M.indexOf(h); if (A.modo === 'terra') return h.start ? { i: k === 1 ? 1 : 0, tipo: 'fermo', pr: 1 } : null; let m = null;
    for (const i of this.forzata < 0 || this.forzata > 1 ? [0, 1] : [this.forzata]) {
      if (A.H[i].presa === h) continue; const p = A.portata(i, h); if (!p) continue; const O = A.H[1 - i].presa, s = i ? 1 : -1, X = A.H[i].presa; let c = p.lancio ? 1.1 + (1 - p.pr) * .6 : p.dist * .25;
      if (O) { const dx = (h.s - O.s) * s; if (dx < -.06) c += .25 + Math.min(.9, -dx * 1.6); } if (k === this.ult + 1 && this.prevista(k) === i) c -= .55; if (X && O && X.pos.y > O.pos.y + .12) c += .28; if (!X) c -= .6; if (O && O.top && h !== O) c += 1; if (!m || c < m.c) m = { i, tipo: p.lancio ? 'lancio' : 'fermo', pr: p.pr, c };
    } return m;
  }
  // ---------------------------------------------------------- PIEDI DECISI DA CHI GIOCA
  // una presa bassa, o un appoggio piccolo, è per i piedi; le altre per le mani
  perPiedi(h) { const A = this.io.atl; return h.tipo === 'piede' || !this.M.includes(h) || h.pos.y < Math.min(...A.H.map(H => H.presa ? H.presa.pos.y : 9)) - .38 * A.D.s; }
  // quanto costa mettere lì il piede i: null = non ci arriva
  costoPiede(i, h) {
    const A = this.io.atl, P = A.piedi[i], O = A.piedi[1 - i], s = i ? 1 : -1; if (h.w !== A.w || P.presa === h || O.presa === h || A.mp?.h === h || A.mp2?.h === h || A.H.some(H => H.presa === h) || h.pos.y > A.bacino.y + .30 * A.D.s) return null; A.puntaSu(h, v1); const L = v1.distanceTo(A.anca(i, v2)); if (L > 1.014 * A.D.kl) return null;          // un po' più lungo della gamba: il bacino può abbassarsi
    const x = v1.sub(A.bacino).dot(A.w.u) * s; return Math.abs(x - .2 * A.D.s) * 1.2 + (x < -.1 ? .5 : 0) - (P.tipo === 'presa' ? 0 : .35) + (P.tipo === 'presa' ? lim((P.punta.y - O.punta.y) * .5, -.2, .4) : 0) + (A.mp?.i === i ? .6 : 0) + L * .1;
  }
  qualePiede(h) { const c = [0, 1].map(i => this.costoPiede(i, h)); return c[0] === null ? (c[1] === null ? -1 : 1) : c[1] === null ? 0 : c[0] <= c[1] ? 0 : 1; }
  mandaPiede(i, h, scelto) {
    const A = this.io.atl; if (i < 0) { this.io.audio.no(); this.io.msg.di('Il piede non ci arriva: scegli un appoggio più vicino', 2.5); return; } const no = A.ordinaPiede(i, h); if (no) { if (!scelto && this.costoPiede(1 - i, h) !== null && !A.ordinaPiede(1 - i, h)) { this.provaP = { h, i: 1 - i, altra: true }; this.io.audio.tic(); } else this.io.rifiuta(no); } else { this.io.audio.tic(); this.vibra(8); this.provaP = { h, i, altra: !!scelto }; } this.forzata = -1; this.pan.x = this.pan.y = 0;
  }
  // presa sotto il dito: la più vicina sullo schermo, entro un polpastrello abbondante
  sotto(x, y) { const c = this.io.camera, W = innerWidth, H = innerHeight; let m = null, md = 54; for (const h of this.manuale ? this.L : this.M) { v1.copy(h.pos).project(c); if (v1.z > 1) continue; const D = Math.hypot((v1.x + 1) / 2 * W - x, (1 - v1.y) / 2 * H - y); if (D < md) { md = D; m = h; } } return m; }
  tocca(h) {
    const A = this.io.atl; if (!h || A.modo === 'aria' || A.att || this.finito) return; this.fermo = 0; if (A.modo === 'terra') { if (h.start) { this.vuole = true; this.parti(); this.pannello(); } else this.io.msg.di('Si parte dalle due prese START: premi «Parti»', 3); return; }
    if (A.mossa || A.meta || A.gessoT || A.coda?.length) { this.prenota = h; return; } if (this.manuale && (this.forzata > 1 || (this.forzata < 0 && this.perPiedi(h)))) { if (A.piedi.some(P => P.presa === h && P.tipo === 'presa')) { this.io.msg.di('Qui c’è già un piede', 2); return; } return this.mandaPiede(this.forzata > 1 ? this.forzata - 2 : this.qualePiede(h), h, this.forzata > 1); } if (this.forzata < 0 && !h.top && A.H.some(H => H.presa === h)) return; const c = this.scelta(h); if (!c) { this.io.audio.no(); this.io.msg.di('Troppo lontana: prima un’altra presa', 2.5); return; } if (c.tipo === 'lancio') { this.io.msg.di('È lontana: tieni premuto e rilascia nel verde', 3); return; } this.manda(c, h);
  }
  manda(c, h, esito) { const A = this.io.atl, r = A.ordina(c.i, h, esito); if (r) { this.io.rifiuta(r); return; } this.io.audio.tic(); this.prova = { h, i: c.i, esito, altra: this.forzata >= 0, lancio: c.tipo === 'lancio' }; this.forzata = -1; this.pan.x = this.pan.y = 0; }

  // ---------------------------------------------------------- DITA
  giuDito(e) {
    if (!this.io.S.tel || this.pausa || !this.s.foglio.hidden) return; this.io.audio.avvia(); if (this.modo === 'giro') return this.occhioGiu(e); if (this.modo === 'bil') return this.bilGiu(e); if (this.modo !== 'sala') return; try { this.io.dom.setPointerCapture(e.pointerId); } catch {} const D = this.dita; D.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), mosso: false });
    if (D.size === 2) { this.annulla(); const [a, b] = D.values(); a.mosso = b.mosso = true; this.piz = { d: Math.hypot(a.x - b.x, a.y - b.y), z: this.zoom }; return; } if (D.size > 2) return;
    const h = this.sotto(e.clientX, e.clientY), A = this.io.atl; if (!h || A.modo !== 'parete' || A.mossa || A.gessoT || (this.manuale && (this.forzata > 1 || (this.forzata < 0 && this.perPiedi(h))))) return; const c = this.scelta(h); if (c?.tipo === 'lancio') { this.car = { ...c, h, id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), w: .15 + .22 * c.pr }; const s = this.s.carica; s.style.left = lim(e.clientX, 80, innerWidth - 80) + 'px'; s.style.top = Math.max(e.clientY, this.su + 76) + 'px'; s.querySelector('.v').style.strokeDasharray = `${this.car.w * 100} 200`; s.querySelector('.v').style.strokeDashoffset = -(K_VERDE - this.car.w / 2) * 100; s.removeAttribute('hidden'); this.vibra(8); }
  }
  muoviDito(e) {
    if (!this.io.S.tel) return; if (this.modo === 'giro') return this.occhioMuovi(e); if (this.modo === 'bil') return this.bilMuovi(e); const d = this.dita.get(e.pointerId); if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY; const T_ = Math.hypot(d.x - d.x0, d.y - d.y0);
    if (this.dita.size === 2 && this.piz) { const [a, b] = this.dita.values(); this.zoom = lim(this.piz.z * Math.hypot(a.x - b.x, a.y - b.y) / Math.max(30, this.piz.d), .62, 1.5); return; } if (this.car) { if (T_ > 60) this.annulla(); return; } if (T_ > 14) d.mosso = true; if (d.mosso) { const k = this.mpp || .005; this.pan.x = lim(this.pan.x - dx * k, -2, 2); this.pan.y = lim(this.pan.y + dy * k, -2, 2); }
  }
  suDito(e, via) {
    if (!this.io.S.tel) return; if (this.modo === 'giro') return this.occhioSu(e, via); if (this.modo === 'bil') return this.bilSu(e); const d = this.dita.get(e.pointerId); if (!d) return; this.dita.delete(e.pointerId); if (this.dita.size < 2) this.piz = null; if (via) return this.annulla(); if (this.car && this.car.id === e.pointerId) return this.rilascia(e); if (!d.mosso) this.tocca(this.sotto(d.x, d.y));
  }
  annulla() { this.car = null; this.s.carica.setAttribute('hidden', ''); }
  livello(q = performance.now()) { const x = Math.max(0, q - this.car.t) / 1000 / GIRO % 2; return x > 1 ? 2 - x : x; }
  rilascia(e) { // vale il momento in cui il dito si è staccato, non quello in cui il telefono se ne accorge
    const c = this.car, q = performance.now(), ora = e?.timeStamp > c.t && e.timeStamp < q ? e.timeStamp : q, t = ora - c.t, p = this.livello(ora); this.annulla(); if (t < 230) { this.io.msg.di('È lontana: tieni premuto e rilascia nel verde', 3); return; } const f = Math.abs(p - K_VERDE), ok = f <= c.w / 2 + .012; this.vibra(ok ? 30 : 12); this.nLanci++; this.manda(c, c.h, ok); this.lancio = ok ? 1 : p < K_VERDE ? 2 : 3; if (ok) this.io.msg.di(f < c.w * .16 ? 'Perfetto!' : 'Bel lancio', 1.6);
  }
  vibra(ms) { try { navigator.vibrate?.(ms); } catch {} }

  // ---------------------------------------------------------- QUELLO CHE SUCCEDE A PIETRO. Vero = ci pensa il telefono, il gioco non fa altro
  evento(n, a, b, c) {
    const io = this.io, A = io.atl, E = this.es; if (E) return this.eventoEse(n, a, b, c);
    if (n === 'via') { this.tent++; this.aperto = true; this.titolo(); if (this.manuale) this.aiutoPiedi(); return true; }
    if (n === 'presa') { const k = this.M?.indexOf(b) ?? -1; if (k > this.ult) this.ult = k; this.vibra(12); this.fermo = 0; this.lancio = 0; if (b.zona && A.via !== null && !this.zona) { this.zona = this.tent; this.titolo(); if (this.g) { io.audio.zona(); io.msg.di('Zona presa: 10 punti', 2.5); } } return false; }
    if (n === 'scivola') { if (this.lancio > 1) { io.audio.scivola(); io.msg.di(this.lancio === 2 ? 'Lancio troppo corto: rilascia più tardi' : 'Lancio troppo lungo: rilascia prima', 3.5); this.lancio = 0; return true; } this.vibra(60); return false; }
    if (n === 'rifiuto' && this.provaP?.h === c && /^piede_/.test(a)) { const q = this.provaP; if (q.altra || this.costoPiede(1 - q.i, c) === null) { this.provaP = null; return false; } q.altra = true; q.i = 1 - q.i; q.no = a; this.daFareP = q; return true; }
    if (n === 'rifiuto') { const P = this.prova; if (P && P.h === c && !P.altra && ['girata', 'incrocio', 'corta', 'corta_piedi', 'lontana'].includes(a)) { P.altra = true; const j = 1 - b, p = A.portata(j, c); if (p && A.H[j].presa !== c && (!p.lancio || P.lancio)) { this.daFare = () => { const r = A.ordina(j, c, P.esito); if (r) io.rifiuta(a); }; return true; } } return false; }
    if (n === 'atterra') { if (this.aperto) { this.aperto = false; if (!this.finito) this.caduto(); } this.riposa(); return false; }
    if (n === 'top') { this.finito = 1.5; this.topT = this.tent; this.vibra(80); if (this.g) { io.car.stimola(.8, .8, 1); io.audio.festa(); io.audio.parla('g_top', true); io.msg.di(`Top al ${this.tent}° tentativo`, 3); return true; } this.prime = !io.car.d.sala[`${this.na + 1}-${this.B.num}`]; return false; }
    return false;
  }
  caduto() { this.titolo(); if (!this.g) return; this.salvaGara(); if (this.tent >= 5) this.finito = this.io.op.val('frasi') ? 2.8 : 1.0; }
  // salita finita: foglio con il risultato
  chiudi() {
    if (this.g) return this.chiudiBlocco(); const B = this.B; this.foglio(`<h2>TOP!</h2><p>${this.prime ? 'È la prima volta che lo sali.' : 'Salito di nuovo.'} ${this.tent === 1 ? 'Al primo tentativo.' : `Al ${this.tent}° tentativo.`}</p><button data-a="dopo" class="t-giallo">Prossimo blocco</button><button data-a="rifai">Rifallo</button><button data-a="menu">${this.casa === 'giro' ? 'Torna in palestra' : 'Tutti i blocchi'}</button>`, 't-top');
  }
  a_rifai() { this.chiudiFoglio(); this.apri(this.na, this.k); }

  // ---------------------------------------------------------- GARA VELOCE: 4 blocchi via via più duri, scelti a caso tra quelli del livello
  a_gara(d) { const c = this.io.car.d.veloce.corso; if (c && !this.conf) { this.conf = d.k; this.foglio(`<h2>Hai una gara a metà</h2><p>${GARE[c.k].nome}, blocco ${c.n + 1} di 4. Se ne cominci un’altra la perdi.</p><button data-a="riprendi" class="t-giallo">Riprendi quella</button><button data-a="nuova">Comincia la nuova</button>`); return; } this.iniziaGara(d.k); }
  a_nuova() { const k = this.conf; this.conf = null; this.chiudiFoglio(); this.iniziaGara(k); }
  a_riprendi() { this.conf = null; this.chiudiFoglio(); const c = this.io.car.d.veloce.corso; if (!c) return; this.g = { ...c, e: c.e.slice() }; this.avversari(); this.bloccoGara(); }
  iniziaGara(k) {
    this.conf = null; const seme = 1 + Math.floor(Math.random() * 2e9), r = caso(seme), T_ = []; BLOCCHI_GARA.forEach((E, ed) => { for (const s in E) if (s[0] === SIGLA[k]) E[s].forEach((d, i) => T_.push([ed, s, i, d[8]])); }); T_.sort((a, b) => a[3] - b[3]); const b = [0, 1, 2, 3].map(q => { const L = T_.slice(Math.floor(q * T_.length / 4), Math.floor((q + 1) * T_.length / 4)); return L[Math.floor(r() * L.length)].slice(0, 3); });
    this.g = { k, seme, b, n: 0, e: [] }; this.avversari(); this.salvaGara(); this.bloccoGara();
  }
  dato(j) { const [ed, s, i] = this.g.b[j]; return BLOCCHI_GARA[ed]?.[s]?.[i] || BLOCCHI_GARA[0].R1[0]; }
  avversari() { const g = this.g, r = caso(g.seme + 17); g.a = creaAvversari(15, GARE[g.k].forza, !!this.io.op.val('atleta'), r, 1); for (const a of g.a) a.tutti = [0, 1, 2, 3].map(j => { const d = this.dato(j); return provaBlocco(a, { dt: d[8], dz: d[9] }, r, { massimo: 5 }); }); }
  salvaGara() { const g = this.g, v = this.io.car.d.veloce; v.corso = g && g.n < 4 ? { k: g.k, seme: g.seme, b: g.b, n: g.n, e: g.e, t: this.dg ? this.tent : 0, z: this.dg ? this.zona : 0 } : null; this.io.car.cambia(); }
  bloccoGara() { this.io.dissolvi(() => { this.monta({ d: this.dato(this.g.n) }); this.vai('sala'); this.titolo(); this.pTerra = null; this.pannello(); this.io.msg.di(this.g.n ? `Blocco ${this.g.n + 1} di 4` : 'Zona 10 punti, top 25. Hai 5 tentativi', 3.5); }); }
  a_passa() { this.chiudiFoglio(); this.pausa = false; if (this.aperto) this.aperto = false; this.chiudiBlocco(true); }
  graduatoria(n) { const g = this.g, io_ = { nome: this.io.gio.nome, io: true, esiti: [g.e.slice(0, n)] }; return classifica([...g.a.map(a => ({ nome: a.nome, esiti: [a.tutti.slice(0, n)] })), io_], 0); }
  chiudiBlocco() {
    const g = this.g, top = this.topT, e = { top, zona: this.zona || top, tent: this.tent }; g.e[g.n] = e; g.n++; const fine = g.n >= 4, L = this.graduatoria(g.n), me = L.findIndex(x => x.a.io), p = L[me].pos, v = this.io.car.d.veloce; this.tent = this.zona = this.topT = 0;
    if (fine) { v.fatte++; v.migliori[g.k] = Math.min(v.migliori[g.k] || 99, p); if (p <= 3) { this.io.audio.applausi(2.6); this.io.audio.parla('g_medaglia' + p, true); } } this.salvaGara();
    const vis = new Set([0, 1, 2, me - 1, me, me + 1]), R = L.map((x, i) => [x, i]).filter(([, i]) => vis.has(i) || (L.length && i < 7 && me < 7)); let ult = -1; const righe = R.map(([x, i]) => { const s = i > ult + 1 && ult >= 0 ? '<tr class="t-salto"><td colspan="3">…</td></tr>' : ''; ult = i; return `${s}<tr${x.a.io ? ' class="io"' : ''}><td>${x.pos}</td><td>${x.a.nome}</td><td>${virg(x.s.punti.toFixed(1))}</td></tr>`; }).join('');
    this.foglio(`<p class="t-sopra">${GARE[g.k].nome}, ${LIVELLI[GARE[g.k].liv]}</p><h2>${fine ? (p === 1 ? 'Hai vinto!' : p <= 3 ? `${p}° posto: sei sul podio` : `Sei arrivat${this.io.gio.donna ? `a ${p}ª` : `o ${p}°`}`) : `Blocco ${g.n} di 4: ${e.top ? 'TOP' : e.zona ? 'zona' : 'niente punti'}`}</h2><div class="t-tris">${fine ? `<p><b>${virg(L[me].s.punti.toFixed(1))}</b>punti in tutto</p><p><b>${g.e.filter(x => x.top).length}</b>top su 4</p>` : `<p><b>${virg(punti(e).toFixed(1))}</b>punti del blocco</p><p><b>${e.top ? e.top + '°' : e.tent}</b>${e.top ? 'tentativo buono' : e.tent === 1 ? 'tentativo' : 'tentativi'}</p>`}<p><b>${p}°</b>${fine ? `su ${L.length}` : 'in classifica'}</p></div><table>${righe}</table>${fine ? `<button data-a="ancora" class="t-giallo">Un’altra gara</button><button data-a="menu">Torna al menu</button>` : '<button data-a="avanti" class="t-giallo">Prossimo blocco</button><button data-a="menu">Smetti e riprendi dopo</button>'}`, 't-alto');
    this.io.terraSubito(); this.io.posaBlocco(0); if (fine) this.k0 = g.k;
  }
  a_avanti() { this.chiudiFoglio(); this.bloccoGara(); }
  a_ancora() { this.chiudiFoglio(); this.iniziaGara(this.k0 || 'regionale'); }

  // ---------------------------------------------------------- ESERCIZI LAMPO
  resa() { const d = this.io.car.d, l = d.lampo; if (l.g !== d.giorno) { l.g = d.giorno; l.n = 0; } return RESA[Math.min(4, l.n)]; }
  a_campus() { this.iniziaEse('campus'); } a_tacca() { this.iniziaEse('dita'); }
  listello(n, lato) { const k = this.es.k; return this.io.mondo.prese.find(h => h.campus && h.campus.k === k && h.campus.n === n && h.campus.lato === lato); }
  iniziaEse(tipo) {
    const io = this.io; io.dissolvi(() => { const w = PARETI[3], A = io.atl; io.terraSubito(); A.w = w; A.dir.copy(w.n); A.pos.set(4.55, io.MAT_H, 5.75); A.assesta(); for (const H of A.H) { H.forza = 1; H.gesso = 1; } this.es = { tipo, k: 1, fase: 'sale', t: 30, n: 0, need: 0, su: 1, liv: [1, 1], tC: 3.2, ang: Math.random() * 6, forza: 1, fuori: 0 }; if (tipo === 'dita') this.es.k = 0; this.vai('ese'); this.cam.ok = false; const s = this.s.ese; s.querySelector('.t-tasti').hidden = tipo !== 'campus'; const t = s.querySelector('.t-tit').children; t[0].textContent = tipo === 'campus' ? 'Campus' : 'Tieni la tacca'; t[1].textContent = 'Preparati'; s.querySelector('.t-conto').textContent = '30'; this.misura(); A.ordina(0, this.listello(1, 0)); A.ordina(1, this.listello(1, 1)); io.msg.di(tipo === 'campus' ? 'Tocca il lato che si accende, il più in fretta possibile' : 'Metti il dito sul cerchio e seguilo senza staccarti', 4); });
  }
  eventoEse(n, a, b) { const E = this.es; if (n === 'presa') { this.vibra(12); this.io.audio.presa(); if (E.tipo === 'campus' && E.fase === 'via') { if (b.campus.n > E.liv[a]) this.io.car.stimola(.08 * E.resa, .30 * E.resa, 0); E.liv[a] = b.campus.n; E.n++; E.need = 1 - a; const m = Math.max(...E.liv), mi = Math.min(...E.liv); if (E.su > 0 && m >= 8) E.su = -1; else if (E.su < 0 && mi <= 2) E.su = 1; } return true; } if (n === 'atterra') return false; if (n === 'rifiuto') return true; return n === 'via' || n === 'top'; }
  a_tasto(d, i) { const E = this.es, A = this.io.atl; if (!E || E.fase !== 'via' || A.mossa) return; if (i !== E.need) { E.t = Math.max(0, E.t - .5); this.io.audio.no(); this.vibra(50); return; } let n = lim(E.liv[1 - i] + E.su, 1, 9); if (n === E.liv[i]) n = lim(n + E.su, 1, 9); const h = this.listello(n, i); if (h && !A.ordina(i, h, true)) { this.io.audio.tic(); const M = A.mossa; if (M) { M.dur0 = .02; M.dur2 = .09; M.dur = .34; } } }          // sul campus si va svelti
  a_esciEse() { this.fineEse(true); }
  fineEse(via) {
    const E = this.es, io = this.io, l = io.car.d.lampo; if (!E || E.fase === 'fine') return; E.fase = 'fine'; const n = E.tipo === 'campus' ? E.n : Math.round(E.fatti || 0), rec = !via && n > (l[E.tipo] || 0); if (!via) { if (E.tipo === 'dita') io.car.stimola(n * .13 * E.resa, n * .03 * E.resa, .02 * n * E.resa); if (rec) l[E.tipo] = n; l.n++; io.car.d.sedute++; io.car.cambia(); }
    io.atl.cadi(); this.s.cerchio.hidden = true; this.es = null; if (via) { this.scheda = 'allenati'; this.a_menu(); return; } this.scheda = 'allenati'; this.ripeti = E.tipo; io.audio.fineTempo(); this.foglio(`<h2>${E.tipo === 'campus' ? `${n} listelli` : `${n} secondi`}</h2><p>${rec ? 'È il tuo record.' : `Il tuo record è ${l[E.tipo]}.`} ${E.tipo === 'campus' ? 'La potenza cresce.' : 'Le dita diventano più forti.'} Il prossimo esercizio rende il ${Math.round(this.resa() * 100)}%.</p><button data-a="ripeti" class="t-giallo">Ancora</button><button data-a="menu">${this.casa === 'giro' ? 'Torna in palestra' : 'Torna al menu'}</button>`);
  }
  a_ripeti() { this.chiudiFoglio(); this.iniziaEse(this.ripeti); }
  aggEse(dt) {
    const E = this.es, A = this.io.atl, s = this.s.ese; if (!E) return; for (const H of A.H) H.forza = Math.max(H.forza, .4); const su = A.H[0].presa && A.H[1].presa && !A.mossa;
    if (E.fase === 'sale') { if (su) { E.fase = 'conta'; E.resa = this.resa(); } else if (A.modo === 'terra' && !A.meta && !A.att && !A.mossa && (E.att = (E.att || 0) + dt) > 1.5) { E.att = 0; A.ordina(0, this.listello(1, 0)); A.ordina(1, this.listello(1, 1)); } return; }
    if (E.fase === 'conta') { const a = Math.ceil(E.tC); E.tC -= dt; const b = Math.ceil(E.tC); if (b !== a && b > 0 && b < 4) { this.io.audio.parla('n' + b, true); s.querySelector('.t-tit').children[1].textContent = `Si parte tra ${b}`; } if (E.tipo === 'dita') this.cerchio(dt, true); if (E.tC <= 0) { E.fase = 'via'; this.io.audio.segnale(); } return; }
    if (E.fase !== 'via') return; E.t -= dt; s.querySelector('.t-conto').textContent = Math.max(0, Math.ceil(E.t)); if (E.tipo === 'campus') { s.querySelector('.t-tit').children[1].textContent = `${E.n} listelli`; s.querySelectorAll('.t-tasti button').forEach((b, i) => b.classList.toggle('t-giallo', i === E.need && !A.mossa)); if (A.modo !== 'parete') return this.fineEse(); } else { this.cerchio(dt); E.fatti = 30 - E.t; s.querySelector('.t-tit').children[1].textContent = `Presa ${Math.round(E.forza * 100)}%`; if (E.forza <= 0) return this.fineEse(); } if (E.t <= 0) this.fineEse();
  }
  // il cerchio si muove sempre più in fretta: fuori dal cerchio la presa cede
  cerchio(dt, fermo) {
    const E = this.es, c = this.s.cerchio, f = fermo ? 0 : 1 - E.t / 30, W = innerWidth, y0 = this.su + 90, y1 = innerHeight - 110, R = 52 - 12 * f; E.ang += dt * (fermo ? 0 : .55 + .65 * f); const x = W / 2 + Math.sin(E.ang) * (W / 2 - 74) * Math.min(1, .25 + f * 2.5), y = (y0 + y1) / 2 + Math.sin(E.ang * 1.37 + 1) * (y1 - y0) / 2 * Math.min(.9, .15 + f * 2);
    c.hidden = false; c.style.transform = `translate(${x - 90}px,${y - 90}px)`; c.style.setProperty('--r', R * 2 + 'px'); const d = this.dito, dentro = !!d && Math.hypot(d.x - x, d.y - y) < R + 8; c.classList.toggle('dentro', dentro); if (!fermo) E.forza = lim(E.forza + dt * (dentro ? .05 : -.62), 0, 1); c.style.setProperty('--f', E.forza);
  }

  // ---------------------------------------------------------- BILIARDINO CON LE DITA: il campo è in piedi, la tua porta in basso
  a_bil() { const io = this.io, B = io.bil; if (!io.op.val('bil')) io.op.metti('bil', 1); io.dissolvi(() => { io.terraSubito(); B.lascia(); B.campo.azzera(); B.campo.finita = false;  B.campo.servi(); this.bg = { auto: this.bg?.auto ?? true, r: new Map(), r5: 0, visto: -1, t: 0 }; this.vai('bil'); this.s.bil.querySelector('[data-a=auto]').setAttribute('aria-pressed', this.bg.auto); this.dritta(); }); }
  dritta() { this.s.bil.querySelector('.t-dritta').textContent = this.bg.auto ? 'Tieni il dito dove vuoi: muovi la stecca più vicina alla pallina' : 'Tocca la stecca rossa da muovere. Puoi usarne due insieme'; }
  a_auto(d, i, b) { this.bg.auto = !this.bg.auto; b.setAttribute('aria-pressed', this.bg.auto); this.bilLascia(); this.dritta(); }
  a_esciBil() { this.scheda = 'biliardino'; this.a_menu(); }
  bilPiano(x, y) { const c = this.io.camera, B = this.io.bil, q = B.q; v1.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, .5).unproject(c); v2.setFromMatrixPosition(c.matrixWorld); v1.sub(v2); const t = (q.Y + .84 - v2.y) / v1.y; return { u: v2.x + v1.x * t - q.x, w: v2.z + v1.z * t - q.z }; }
  bilScegli(u, tieni = -1) { const c = this.io.bil.campo; let m = -1, md = 9; for (const r of c.st) { if (r.sq !== 1 || [...this.bg.r.values()].some(p => p.r === r.i && p.r !== tieni)) continue; const D = Math.abs(r.u - u) - (r.i === tieni ? .045 : 0); if (D < md) { md = D; m = r.i; } } return m; }
  bilGiu(e) { const B = this.io.bil, g = this.bg; if (!g || g.r.size > 1 || (g.auto && g.r.size)) return; try { this.io.dom.setPointerCapture(e.pointerId); } catch {} const p = this.bilPiano(e.clientX, e.clientY), r = this.bilScegli(g.auto ? B.campo.b.u : p.u); if (r < 0) return; g.r.set(e.pointerId, { r, x: e.clientX, y: e.clientY, u: p.u, w: p.w, t: 0 }); B.prendi(r); }
  bilMuovi(e) { const g = this.bg, p = g?.r.get(e.pointerId); if (!p) return; const c = this.io.bil.campo, r = c.st[p.r], n = this.bilPiano(e.clientX, e.clientY), dy = p.y - e.clientY; c.muovi(p.r, lim(dy * .030, -1.1, 1.1), r.s + (n.w - p.w) * 1.15); c.norma(r); p.x = e.clientX; p.y = e.clientY; p.w = n.w; p.u = n.u; p.t = 0; }
  bilSu(e) { const g = this.bg, p = g?.r.get(e.pointerId); if (!p) return; const r = this.io.bil.campo.st[p.r]; r.mano = false; r.lib = r.om; g.r.delete(e.pointerId); }
  bilLascia() { for (const p of this.bg?.r.values() || []) { const r = this.io.bil.campo.st[p.r]; r.mano = false; r.lib = r.om; } this.bg?.r.clear(); }
  aggBil(dt) {
    const B = this.io.bil, c = B.campo, g = this.bg, P = c.punti; if (!g) return; B.caldo = 12; c.mia = 1; g.t += dt; if (g.t > 7) this.s.bil.querySelector('.t-dritta').textContent = '';
    for (const p of g.r.values()) { p.t += dt; const r = c.st[p.r]; if (p.t > .10) r.th *= Math.exp(-dt * 7); if (g.auto) { const m = this.bilScegli(c.b.u, p.r); if (m >= 0 && m !== p.r) { r.mano = false; r.lib = r.om; p.r = m; const n = c.st[m]; n.mano = true; n.fase = 0; c.norma(n); } } }
    const k = P[1] * 100 + P[-1]; if (k !== g.visto) { if (g.visto >= 0 && k) this.vibra(P[1] * 100 > g.visto - 99 ? 40 : 20); g.visto = k; const [r, b] = this.s.bil.querySelectorAll('.t-punti b'); r.textContent = P[1]; b.textContent = P[-1]; if (Math.max(P[1], P[-1]) >= 5 && !g.fine) { g.fine = true; const v = P[1] > P[-1], d = this.io.car.d.bil; d[v ? 0 : 1]++; this.io.car.cambia(); this.bilLascia(); this.finBil = { t: 1.8, v, s: `${P[1]} a ${P[-1]}` }; } }
    if (this.finBil && (this.finBil.t -= dt) <= 0) { const f = this.finBil; this.finBil = null; this.pausa = true; this.foglio(`<h2>${f.v ? 'Hai vinto' : 'Hai perso'} ${f.s}</h2><button data-a="rivincita" class="t-giallo">${f.v ? 'Ancora' : 'Rivincita'}</button><button data-a="menu">${this.casa === 'giro' ? 'Torna in palestra' : 'Torna al menu'}</button>`); }
  }
  a_rivincita() { this.chiudiFoglio(); this.pausa = false; this.a_bil(); }

  // da dove il biliardino pensa di essere guardato
  testa() { const q = this.io.bil.q; if (this.modo === 'giro') return this.io.testaW; return this.modo === 'bil' ? v2.set(q.x - .6, q.Y + 1.6, q.z) : v2.set(0, -50, 0); }

  // ---------------------------------------------------------- CICLO E CAMERA
  aggiorna(dt) {
    const io = this.io, A = io.atl; this.passoFps(dt); if (this.pausa || io.S.buio > .6) return; if (this.modo === 'bil') return this.aggBil(dt); if (this.modo === 'ese') return this.aggEse(dt); if (this.modo === 'giro') return this.aggGiro(dt); if (this.modo !== 'sala') return;
    if (this.finito && (this.finito -= dt) <= 0) { this.finito = 0; this.chiudi(); return; } if (this.daFare && !A.mossa) { const f = this.daFare; this.daFare = null; f(); } if (this.vuole && A.modo === 'terra' && !A.att && !A.gessoT && !A.meta) this.parti();
    if (this.prenota && A.modo === 'parete' && !A.mossa && !A.gessoT && !A.coda?.length) { const h = this.prenota; this.prenota = null; this.tocca(h); } if (this.daFareP && !A.mp && !A.mossa) { const q = this.daFareP; this.daFareP = null; if (A.ordinaPiede(q.i, q.h)) io.rifiuta(q.no); } this.pannello(); this.fermo += dt; if (this.manuale && document.body.classList.contains('lezione') !== !!this.conLez) { this.conLez = !this.conLez; this.misura(); } else if (this.conLez && this.manuale && (this.tLez = (this.tLez || 0) - dt) < 0) { this.tLez = .4; this.misura(); }
    // una mano è sul top: se non la tocchi tu, l'altra ci arriva da sola
    const O = A.H.findIndex(H => H.presa?.top); if (O >= 0 && !A.H[1 - O].presa?.top && !A.mossa && A.via !== null && !this.finito) { if ((this.tTop += dt) > .55) { this.tTop = -2.5; const h = A.H[O].presa, p = A.portata(1 - O, h); if (p && !p.lancio) this.manda({ i: 1 - O, tipo: 'fermo', pr: p.pr }, h); } } else this.tTop = 0;
    if (this.car) { const s = this.s.carica, p = this.livello(); s.querySelector('.p').style.strokeDasharray = `${Math.max(.5, p * 100)} 200`; s.classList.toggle('verde', Math.abs(p - K_VERDE) <= this.car.w / 2); if (A.modo !== 'parete' || A.mossa) this.annulla(); }
    if ((this.tH -= dt) < 0) { this.tH = .1; const pro = this.forzata > 1 ? -1 : this.forzata >= 0 ? this.forzata : A.modo === 'parete' && this.ult + 1 < this.M.length ? this.prevista(this.ult + 1) : this.ult === this.M.length - 1 ? (A.H[0].presa?.top ? 1 : 0) : -1; A.H.forEach((H, i) => { const m = this.ma[i]; m.f.style.transform = `scaleX(${H.forza.toFixed(3)})`; m.f.style.background = `hsl(${H.forza * 130},78%,46%)`; m.g.style.transform = `scaleX(${H.gesso.toFixed(3)})`; m.b.setAttribute('aria-pressed', this.forzata === i); m.b.classList.toggle('t-lei', pro === i); m.t.textContent = this.forzata === i ? 'scelta da te' : A.modo === 'parete' && !H.presa && !A.mossa ? 'è libera' : pro === i ? 'tocca a lei' : ''; }); this.vicine(); if (this.manuale) A.piedi.forEach((P, i) => { const m = this.pi[i], su = P.tipo === 'presa'; m.b.setAttribute('aria-pressed', this.forzata === 2 + i); m.b.classList.toggle('t-lei', !su && A.modo === 'parete' && this.forzata !== 2 + i); m.t.textContent = this.forzata === 2 + i ? 'tocca un appoggio' : su ? 'appoggiato' : P.tipo === 'terra' ? 'a terra' : 'nel vuoto'; }); }
    this.ruotaAnelli(dt);
  }
  // le prese che si possono toccare adesso
  vicine() {
    const A = this.io.atl; this.fatti.length = 0; if (this.vuole || A.mossa || A.modo === 'aria' || A.att || this.finito) return; const y = A.modo === 'parete' ? Math.min(...A.H.map(H => H.presa ? H.presa.pos.y : 9)) - .3 : -9; const man = this.manuale && A.modo === 'parete', fp = this.forzata > 1; if (!fp) for (const h of this.M) { if (h.pos.y < y || (A.H[0].presa === h || A.H[1].presa === h) && !h.top || man && this.forzata < 0 && this.perPiedi(h)) continue; if (A.H[0].presa === h && A.H[1].presa === h) continue; const c = this.scelta(h); if (c) this.fatti.push([h, c.tipo]); } if (this.fatti.length > 9) this.fatti.length = 9; if (man && (fp || this.forzata < 0)) { const L = []; for (const h of this.L) { if (!fp && (!this.perPiedi(h) || h.pos.y > A.bacino.y + .05 * A.D.s)) continue; const c = (fp ? [this.forzata - 2] : [0, 1]).map(i => this.costoPiede(i, h)).filter(x => x !== null); if (c.length) L.push([Math.min(...c), h]); } L.sort((a, b) => a[0] - b[0]); for (const [, h] of L.slice(0, 14 - this.fatti.length)) this.fatti.push([h, 'piede']); }
  }
  ruotaAnelli(dt) {
    this.tA += dt; const L = this.fatti, c = this.io.camera, pro = this.M[this.ult + 1], sug = this.fermo > 4.5; this.anelli.forEach((m, k) => { const q = L[k]; m.visible = !!q && !(this.car && this.car.h === q[0]); if (!m.visible) return; const [h, t] = q, j = PASSO[t]; m.geometry = this.geo[j]; m.material = this.mat[j]; m.position.copy(h.pos).addScaledVector(h.n, h.d + .02); m.quaternion.copy(c.quaternion); const b = sug && h === pro ? .5 + .5 * Math.sin(this.tA * 7) : 0; m.scale.setScalar(Math.max(.095, h.r * 1.45) * (1 + .28 * b)); });
  }
  // camera: guarda la parete di fronte, tiene Pietro nella parte bassa e sotto gli strapiombi si abbassa
  camera(dt) {
    const io = this.io, A = io.atl, c = io.camera, C = this.cam, H = innerHeight, W = innerWidth, tg = Math.tan(25 * Math.PI / 180), P = v1, m = this.modo; let D, inc = 0, n = v2;
    if (m === 'bil') { const q = io.bil.q, zu = Math.max(1.42 / (2 * tg) * H / Math.max(200, H - this.su - 40), .86 / (2 * tg * W / H)); P.set(q.x - .02, q.Y + .84, q.z); n.set(-.36, .93, 0).normalize(); D = zu; }
    else if (m === 'ese') { n.set(-1, 0, 0); const ut = lim((H - this.su - this.giu) / H, .4, 1); P.set(5.45, io.MAT_H + 2.35, this.es ? this.listello(1, 0).pos.z / 2 + this.listello(1, 1).pos.z / 2 : C.p.z); D = 3.3 / ut / (2 * tg); if (this.es?.tipo === 'dita') { P.y = io.MAT_H + 1.75; D = 2.5 / ut / (2 * tg); } }
    else {
      const w = this.w || PARETI[0], ut = lim((H - this.su - this.giu) / H, .4, 1), su = A.modo === 'parete' || A.modo === 'aria'; n.copy(w.n).setY(0).normalize(); let Vv; if (m === 'menu') { P.copy(this.cen); Vv = 4.4; } else if (!su) { P.copy(this.cen); P.y = (Math.min(.25, this.box.y0) + this.box.y1 + .35) / 2; Vv = this.box.y1 + .35 - Math.min(.1, this.box.y0) + .1; Vv = Math.min(6.4, Math.max(Vv, (this.box.s1 - this.box.s0 + .7) * H / W * ut)); } else { const man = m === 'sala' && this.manuale; P.copy(A.petto); P.y += man ? .42 : .50; Vv = man ? 3.6 : 3.2;          // con i piedi da decidere devono vedersi anche gli appoggi in basso
        const s = this.M[this.ult + 1] || this.M[this.M.length - 1]; if (s) { v3.subVectors(s.pos, P).setY(0); P.addScaledVector(v3, .30); } P.y = Math.min(Math.max(P.y, 1.55), Math.max(1.55, this.box.y1 + .42 - Vv / 2)); }
      Vv /= this.zoom; D = Vv / ut / (2 * tg); P.addScaledVector(w.u, this.pan.x); P.y += this.pan.y; const L = (this.L || []).filter(h => su ? Math.abs(h.pos.y - P.y) < 1.3 : true); let ny = 0; for (const h of L) ny += h.n.y; if (L.length) ny /= L.length; inc = lim((-ny - .12) * .85, 0, .62); n.multiplyScalar(Math.cos(inc)); n.y = -Math.sin(inc);
      this.mpp = 2 * tg * D / H; P.y += (this.su - this.giu) / 2 * this.mpp; }
    const k = C.ok && io.S.buio < .9 ? 1 - Math.exp(-dt * 3.4) : 1; C.ok = true; C.p.lerp(P, k); C.d += (D - C.d) * k; C.u.lerp(n, k).normalize(); let y = C.p.y + C.u.y * C.d; const pos = v3.copy(C.p).addScaledVector(C.u, C.d); const pv = m === 'bil' ? -9 : .32; if (pos.y < pv) pos.y = pv; n.subVectors(pos, C.p).normalize(); const near = m === 'bil' ? Math.max(.2, C.d - .9) : m === 'ese' ? Math.max(.1, C.d - 2.2) : Math.max(.1, C.d - 2.9); if (Math.abs(c.near - near) > .02 || c.fov !== 50) { c.near = near; c.fov = 50; c.updateProjectionMatrix(); }
    c.rotation.set(-Math.asin(lim(n.y, -1, 1)), Math.atan2(n.x, n.z), 0, 'YXZ'); io.testaL.set(0, 1.65, 0); io.testaQ.copy(c.quaternion); c.position.copy(io.testaL); io.rig.y = 0; io.rig.p.copy(pos); io.rig.p.y -= 1.65;
  }
  // con il menu o un foglio davanti la sala si ridisegna di rado: meno batteria e meno calore
  disegnare() { const f = this.modo === 'menu' && this.io.S.buio < .02 && !this.io.S.dopo || this.pausa; this.nD = (this.nD || 0) + 1; return !f || this.nD % 6 === 0; }
  // lo schermo non si spegne mentre si gioca
  async sveglio(si) { try { if (si && !this.veglia && document.visibilityState === 'visible') { this.veglia = await navigator.wakeLock?.request('screen'); this.veglia?.addEventListener('release', () => { this.veglia = null; }); } else if (!si) { this.veglia?.release(); this.veglia = null; } } catch { this.veglia = null; } }
  // se il telefono fatica si abbassa un po' la risoluzione, se è comodo si rialza
  passoFps(dt) { const f = this.fr; f.t += dt; if (++f.n < 75) return; const ms = f.t / f.n * 1000; f.n = f.t = 0; if (ms > 21 && this.pr > .8) { if (++f.giu >= 2) { this.pr = Math.max(.8, this.pr * .84); f.giu = 0; this.risoluzione(); } } else f.giu = 0; this.ms = ms; }
}

// ---------------------------------------------------------- PAGINA INIZIALE
export const indirizzo = c => location.origin + location.pathname.replace(/index\.html$/, '') + (c ? '#c=' + c : '');
// carriera arrivata con il codice QR: si chiede prima di sostituire quella che c'è. L'icona della schermata Home si porta dietro il codice, quindi uno già usato non si ripropone
export function arrivo(car, chiedi) {
  const m = /[#&]c=([\w-]+)/.exec(location.hash); if (!m) return; let visto = ''; try { visto = localStorage.getItem('pietro-codice') || ''; } catch {} if (visto === m[1]) return; let n; try { n = car.leggiCodice(m[1]); } catch { return; }
  chiedi(n, si => { try { localStorage.setItem('pietro-codice', m[1]); } catch {} if (si) si(() => car.usa(n)); if (!IOS || DAICONA) history.replaceState(null, '', location.pathname + location.search); });
}
