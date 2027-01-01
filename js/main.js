// PIETRO ARRAMPICA COSE · fase 1 · avvio, comandi, viste, ciclo di gioco
import * as T from '../lib/three.module.min.js?v=19';
import { creaMondo, PARETI, BLOCCHI, ALLESTIMENTI, COLORI, SCALA, SALA, distParete, sporgenza, puntoParete, tDaH, pavimentoY, export_ostacoli as OST, ostacoliSopra as OSU, SOP, sullaScala, MAT_H, ARENA, inArena } from './mondo.js?v=19';
import { Mano, Corpo, PELLI, MAGLIE, TAGLIO, SFUMA } from './corpo.js?v=19';
import { Arrampicatore, quatMano } from './arrampicatore.js?v=19';
import { Biliardino } from './biliardino.js?v=19';
import { Comparsa, Ombre } from './comparse.js?v=19';
import { Gara } from './gara.js?v=19';
import { Carriera } from './carriera.js?v=19';
import { Schermo40 } from './schermo40.js?v=19';
import { Preparatore } from './allenatore.js?v=19';
import { Audio2 } from './audio.js?v=19';
import { Opzioni, cruscottoWeb, carrieraWeb, Pannello } from './cruscotto.js?v=19';
import { Telefono, TOCCO, VISORE, arrivo, indirizzo } from './telefono.js?v=19';
import { disegnaQR } from './qr.js?v=19';
import { LOGO } from './logo.js?v=19';
import * as conto from './conto.js?v=19';
import { Lezione } from './lezione.js?v=19';
import { Frasi } from './frasi.js?v=19';
import { Arena } from './arena.js?v=19';
import { MONDIALI } from './mondiali.js?v=19';
import { Giocatori, finestraGiocatori, pulisciNome } from './giocatori.js?v=19';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0), $ = i => document.getElementById(i);
const op = new Opzioni(), audio = new Audio2(), car = new Carriera(() => op.val('crescita'), () => op.val('stanco') === 1), gio = new Giocatori(op, car); audio.donna = () => gio.donna;
// chi gioca è una donna: le poche frasi che cambiano
const FEM = [[/\bBravo\b/g, 'Brava'], [/\bPronto\?/g, 'Pronta?'], [/\bstanco\b/g, 'stanca'], [/\bfresco\b/g, 'fresca'], [/\briuscito\b/g, 'riuscita']], suoTesto = s => { s = s.replace('Pietro è più forte', `${gio.nome} è più forte`); if (gio.donna) for (const [a_, b_] of FEM) s = s.replace(a_, b_); return s; };
let gara = null, tel = null, arenaSu = false; const inGara = () => !!gara?.attiva, telDice = (...x) => S.tel && tel.evento(...x);          // S.tel = si gioca dal telefono: gli eventi passano prima da lì
// comandi di gara e riposo, gli stessi per la pagina web e per il pannello nel visore
const azGara = { attiva: inGara, inizia: (k, p) => conGioco(() => gara.inizia(k, p)), riprendi: () => conGioco(() => gara.riprendi()), esci: b => { chiudiFinestre(); chiudiMenu(); gara.esci(b); }, torna: () => { chiudiFinestre(); chiudiMenu(); blocca(); }, mondo: k => conGioco(() => vaiArena(k)), palestra: () => vaiPalestra(), arena: () => arenaSu, dormi: () => { chiudiFinestre(); S.pronto && (giocaPC() || renderer.xr.isPresenting) ? dormi() : car.dormi(); } };
const chiudiFinestre = () => { for (const k of ['cruscotto', 'carriera']) if ($(k).open) $(k).close(); }, webCr = cruscottoWeb($('opzioni'), op, car, azGara);
function conGioco(f) { if (!S.pronto) return; audio.avvia(); chiudiFinestre(); if (!renderer.xr.isPresenting && !corpoP.classList.contains('gioca')) { corpoP.classList.add('gioca'); occhiPC(true, true); statoPC(); posaBlocco(0); } chiudiMenu(); blocca(); f(); }
const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.setSize(innerWidth, innerHeight); renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); $('scena').append(renderer.domElement);
const scene = new T.Scene(), rigG = new T.Group(), camera = new T.PerspectiveCamera(62, innerWidth / innerHeight, .05, 40); scene.add(rigG); rigG.add(camera); camera.position.y = 1.65;

// ---------------------------------------------------------------- stato
// occhi: prima persona al computer. Usa lo stesso motore della vista allenatore, con la camera nella testa dell'atleta
const S = { tel: false, occhi: false, lucchetto: false, lucchettoOk: false, senzaLucchetto: false, vista: 'allenatore', menu: false, aria: false, vel: V(), tAria: 0, terra: true, vig: 0, buio: 0, buioA: 0, dopo: null, storia: [], fpsN: 0, fpsT: 0, yawTesta: 0, pronto: false, girato: false, avvisoG: 0, ris: 1, sc: 1, vera: 1.75, tVera: 0 };   // sc = quanto è ingrandito il giocatore nel visore, vera = altezza misurata dal visore
const rig = { p: V(-.8, 0, .9), y: Math.PI / 2 };
const C = [0, 1].map(i => ({ i, ok: false, gl: V(), gq: new T.Quaternion(), rl: V(), rq: new T.Quaternion(), pw: V(), qw: new T.Quaternion(), ro: V(), rd: V(), tr: 0, tp: 0, giu: false, su: false, tG: -9, P: false, Pg: false, Ps: false, tieni: false, v: V(), pp: V(), vOk: false, ult: null, tU: -9, ax: [0, 0], b: [], bp: [], gp: null }));
const sgu = V(), testaL = V(0, 1.65, 0), testaQ = new T.Quaternion(), testaW = V(), qy = new T.Quaternion(), a = V(), b = V(), c = V(), q = new T.Quaternion();
const AIUTO_PC = $('aiuto').textContent; let bil, schermo, prep, ultCons = -99, comparse = [], mondo, atl, mani, corpi, pan, ora = 0;
const RIDOTTO = matchMedia('(prefers-reduced-motion: reduce)').matches;

// vibrazione del controller
const vibra = (i, f, ms) => { const g = C[i].gp; if (!renderer.xr.isPresenting || !g) return; const h = g.hapticActuators?.[0] || g.vibrationActuator; try { h?.pulse ? h.pulse(f, ms) : h?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: f, weakMagnitude: f }); } catch {} };

// ---------------------------------------------------------------- velo per comfort (bordi scuri + dissolvenza)
const velo = new T.Mesh(new T.SphereGeometry(.4, 24, 16), new T.ShaderMaterial({
  side: T.BackSide, transparent: true, depthTest: false, depthWrite: false, uniforms: { v: { value: 0 }, n: { value: 0 } },
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec3 d;uniform float v,n;void main(){float a=acos(clamp(-normalize(d).z,-1.,1.));float r=mix(1.15,.42,v);gl_FragColor=vec4(0.,0.,0.,max(n,smoothstep(r,r+.22,a)*min(1.,v*3.)));}' }));
velo.renderOrder = 100; velo.frustumCulled = false; velo.visible = false; camera.add(velo);
const dissolvi = f => { S.dopo = f; S.buioA = 1; };

// ---------------------------------------------------------------- messaggi davanti agli occhi
const msg = (() => {
  const k = document.createElement('canvas'); k.width = 1024; k.height = 300; const x = k.getContext('2d', { willReadFrequently: true }), t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.PlaneGeometry(.9, .264), new T.MeshBasicMaterial({ map: t, transparent: true, depthTest: false })); m.renderOrder = 60; m.visible = false; scene.add(m); let fine = 0;
  return { m, via() { fine = 0; }, di(s, sec = 3.5) { s = suoTesto(s); $('messaggio').textContent = s; $('messaggio').hidden = false; x.clearRect(0, 0, 1024, 300); let z = 50, R = [s]; const larga = () => Math.max(...R.map(r => x.measureText(r).width));          // una riga finché si legge, poi si va a capo
    const capo = m => { const L = ['']; for (const p of z > 38 ? [s] : s.split(' ')) { const r = L[L.length - 1], u = r ? r + ' ' + p : p; if (r && x.measureText(u).width > m) L.push(p); else L[L.length - 1] = u; } return L; };
    for (; z > 24; z -= 2) { x.font = `600 ${z}px Arial,sans-serif`; R = capo(900); if (R.length < 4 && larga() <= 940) break; } if (R.length > 1) for (let m = 860; m > 300; m -= 40) { const L = capo(m); if (L.length > R.length) break; R = L; }
    const w = larga() + 70, i = z * 1.24, h = R.length * i + 54; x.fillStyle = 'rgba(18,20,21,.88)'; x.beginPath(); x.roundRect(512 - w / 2, 150 - h / 2, w, h, 26); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; R.forEach((r, k) => x.fillText(r, 512, 152 + (k - (R.length - 1) / 2) * i)); t.needsUpdate = true; m.visible = true; fine = ora + sec; },
    agg(dt) { if (!m.visible) return; if (S.menu && renderer.xr.isPresenting) { m.scale.setScalar(.0001); return; } if (ora > fine) { m.visible = false; $('messaggio').hidden = true; return; } if (!renderer.xr.isPresenting) { m.visible = true; m.scale.setScalar(.0001); return; } m.scale.setScalar(1); a.set(0, -.30, -1.15).applyQuaternion(q.copy(qy).multiply(testaQ)).add(testaW); m.position.lerp(a, m.userData.n ? 1 - Math.exp(-dt * 6) : 1); m.userData.n = 1; m.lookAt(testaW); } };
})();
const frasi = new Frasi({ op, audio, msg, donna: () => gio.donna, muro: () => atl?.w === PARETI[2], inGioco: () => S.tel ? tel.s.foglio.hidden && tel.modo !== 'menu' : document.body.classList.contains('gioca') || renderer.xr.isPresenting });
const fpsP = (() => { const k = document.createElement('canvas'); k.width = 256; k.height = 64; const x = k.getContext('2d', { willReadFrequently: true }), t = new T.CanvasTexture(k), m = new T.Mesh(new T.PlaneGeometry(.16, .04), new T.MeshBasicMaterial({ map: t, transparent: true, depthTest: false })); m.position.set(.22, .24, -.8); m.renderOrder = 61; m.visible = false; camera.add(m); return { m, scrivi(s) { x.clearRect(0, 0, 256, 64); x.fillStyle = 'rgba(0,0,0,.65)'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#9dffb0'; x.font = '700 38px monospace'; x.textBaseline = 'middle'; x.fillText(s, 14, 34); t.needsUpdate = true; } }; })();

// ---------------------------------------------------------------- misuratori: tenuta (verde) e magnesite (bianca)
const mis = [0, 1].map(() => { const g = new T.Group(), P = (w, h, col, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: col, side: T.DoubleSide })); m.position.z = z; g.add(m); return m; }; P(.05, .024, 0x111314, 0); const f = P(.044, .009, 0x46d36a, .0008), k = P(.044, .005, 0xf4f2ec, .0008); f.position.y = .0045; k.position.y = -.0065; g.userData = { f, k }; scene.add(g); g.visible = false; return g; });
function aggMis(dt) {
  const fp = S.vista === 'prima';
  mis.forEach((g, i) => {
    const H = atl.H[i]; g.visible = S.pronto && !S.menu && !S.occhi && !S.tel && (fp ? renderer.xr.isPresenting : atl.modo !== 'terra'); if (!g.visible) return; const { f, k } = g.userData, m = mani[i].mesh;
    f.scale.x = Math.max(.001, H.forza); f.position.x = -.022 * (1 - H.forza); k.scale.x = Math.max(.001, H.gesso); k.position.x = -.022 * (1 - H.gesso); f.material.color.setHSL(H.forza * .36, .78, .52);
    if (!i && gara) { const z = gara.tab.polso; z.visible = fp && inGara() && ['prepara', 'arrampica', 'raduno'].includes(gara.s?.fase); if (z.visible) { z.position.set(0, -.045, -.0275 - .012).applyQuaternion(m.quaternion).add(m.position); q.setFromAxisAngle(UP, Math.PI); z.quaternion.copy(m.quaternion).multiply(q); z.position.addScaledVector(a.set(0, -.034, 0).applyQuaternion(m.quaternion), 1); } }
    if (fp) { g.scale.setScalar(1); g.position.set(0, -.045, -.027).applyQuaternion(m.quaternion).add(m.position); q.setFromAxisAngle(UP, Math.PI); g.quaternion.copy(m.quaternion).multiply(q); }
    else { g.scale.setScalar(4.2); g.position.copy(m.position).addScaledVector(atl.dx, (i ? 1 : -1) * .22).addScaledVector(UP, .1); a.copy(testaW).sub(g.position); g.position.addScaledVector(a.normalize(), .15); g.lookAt(testaW); }
  });
}

// ---------------------------------------------------------------- nuvoletta di magnesite
const NP = 90, nuv = (() => { const g = new T.BufferGeometry(), p = new Float32Array(NP * 3).fill(-50), e = new Float32Array(NP); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('e', new T.BufferAttribute(e, 1)); const v = Array.from({ length: NP }, () => V()); const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'attribute float e;varying float o;void main(){o=e;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=(1.5-e)*projectionMatrix[1][1]*62./max(.2,-p.z);}', fragmentShader: 'varying float o;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(.96,.95,.93,o*o*.38*smoothstep(1.,.0,d));}' })); m.frustumCulled = false; m.visible = false; scene.add(m); let n = 0;
  return { sbuffa(o, q2 = 40) { m.visible = true; for (let i = 0; i < q2; i++) { const k = n = (n + 1) % NP; p[k * 3] = o.x; p[k * 3 + 1] = o.y; p[k * 3 + 2] = o.z; e[k] = .75 + Math.random() * .25; v[k].set(Math.random() - .5, Math.random() * .7 - .1, Math.random() - .5).multiplyScalar(.9); } }, agg(dt) { if (!m.visible) return; let viva = false; for (let i = 0; i < NP; i++) if (e[i] > 0) { viva = true; e[i] = Math.max(0, e[i] - dt * .75); v[i].multiplyScalar(Math.exp(-dt * 3.2)); p[i * 3] += v[i].x * dt; p[i * 3 + 1] += (v[i].y - .05) * dt; p[i * 3 + 2] += v[i].z * dt; } g.attributes.position.needsUpdate = g.attributes.e.needsUpdate = true; m.visible = viva; } }; })();

// ---------------------------------------------------------------- raggi e anello di selezione
const anVic = new T.RingGeometry(.945, 1, 48), anLon = new T.RingGeometry(.86, 1, 36);          // cerchietto sottile per la prima persona, più marcato da lontano
const raggi = [0, 1].map(i => { const g = new T.BufferGeometry().setFromPoints([V(), V(0, 0, -1)]), l = new T.Line(g, new T.LineBasicMaterial({ color: i ? 0xffd23a : 0x54d6c6, transparent: true, opacity: .85 })); l.visible = false; l.frustumCulled = false; scene.add(l); const an = new T.Mesh(anLon, new T.MeshBasicMaterial({ color: i ? 0xffd23a : 0x54d6c6, side: T.DoubleSide, depthTest: false, transparent: true })); an.visible = false; an.renderOrder = 20; scene.add(an); return { l, an, h: null }; });
// segni S e D sugli appoggi scelti dall'allenatore
const segni = [0, 1].map(i => { const k = document.createElement('canvas'); k.width = k.height = 128; const x = k.getContext('2d', { willReadFrequently: true }), col = i ? '#ffd23a' : '#54d6c6'; x.fillStyle = '#121415'; x.beginPath(); x.arc(64, 64, 60, 0, 7); x.fill(); x.lineWidth = 10; x.strokeStyle = col; x.beginPath(); x.arc(64, 64, 55, 0, 7); x.stroke(); x.fillStyle = col; x.font = '800 78px Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(i ? 'D' : 'S', 64, 69); const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.PlaneGeometry(.1, .1), new T.MeshBasicMaterial({ map: t, transparent: true, depthTest: false })); m.visible = false; m.renderOrder = 21; scene.add(m); return m; });
const ombraA = new T.Mesh(new T.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { o: { value: .5 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float o;void main(){gl_FragColor=vec4(0.,0.,0.,o*smoothstep(1.,.1,length(u)));}' })); ombraA.visible = false; scene.add(ombraA); const omb = new Ombre(scene);
function cercaPresa(o, d) { let m = null, mp = 1e9; for (const h of mondo.prese) { a.subVectors(h.pos, o); const t = a.dot(d); if (t < .1 || t > 12) continue; const r = Math.sqrt(Math.max(0, a.lengthSq() - t * t)), lim = Math.max((h.rv || h.r) * 1.15, .035) + t * .008; if (r > lim) continue; b.copy(d); if ((h.rn || h.n).dot(b) > .25) continue; const v = r / lim + t * .25; if (v < mp) { mp = v; m = h; } } return m; }

// ---------------------------------------------------------------- eventi
let ultMag = -99, ultCede = -99, cadute = 0, tops = 0;
const blk = n => n === 99 ? { nome: mondo.muro?.nome || 'Blocco' } : BLOCCHI[n];
const coriandoli = n => { const B = mondo.arena.attiva && BLOCCHI[n]; if (B) mondo.arena.festa(PARETI[B.w].o.x + ARENA.L / 2); };
const eventi = {
  presa(i, h) { if (telDice('presa', i, h)) return; if (h.campus) { const o = atl.H[1 - i].presa?.campus; if (o && h.campus.n > o.n) car.stimola(.08, .16 * (h.campus.n - o.n), 0); } else if (h.blocco === 99) car.stimola(.3, .12, .05); if (!inGara() && h.arena && h.zona && atl.via !== null && atl.valida && !S.zonaA) { S.zonaA = true; audio.zona(); mondo.arena.esulta(1.3); if (!mondo.arena.dove) { audio.applausi(1.4); audio.coro(1, 1, .035); } msg.di('Zona presa: 10 punti', 2.5); } audio.presa(); vibra(i, .65, 55); if (S.vista === 'prima' && atl.H[i].gesso > .12) nuv.sbuffa(atl.H[i].presa.pos, 5); }, lascia() { audio.lascia(); }, piede() { audio.piede(); }, passo() { audio.passo(); },
  scivola(i, h, lancio) {
    if (telDice('scivola', i, h)) return;
    C[i].tieni = false; audio.scivola(); vibra(i, 1, 260); msg.di(lancio ? 'Lancio mancato: riprova' : 'La mano è scivolata');
    if (h && !h.campus && !h.arena && ora - ultCons > 25 && car.livello(h.q, Math.max(0, -h.n.y)) < .8) { ultCons = ora; const c = car.consiglio(h); if (!frasi.accese) audio.parla('cons_' + c, true); msg.di({ dita: 'Servono dita più forti: allenati sulla parete a 40 gradi', potenza: 'Serve più potenza: allenati al campus board', resistenza: 'Serve più resistenza: fai più blocchi facili', riposo: 'Sei stanco: riposa prima di riprovare' }[c], 5); }
  },
  solo() {}, slancio() { audio.slancio(); vibra(0, .5, 60); vibra(1, .5, 60); },
  via(n) { if (telDice('via', n) || gara?.evento('via', n)) return; S.zonaA = false; audio.parla('via', true); msg.di(`${blk(n).nome}: ${blk(n).corsa ? 'via con la rincorsa' : 'partenza valida'}`); }, altroColore() { audio.no(); if (gara?.evento('altro')) return; audio.parla('altro_colore', true); msg.di('Presa di un altro colore: la salita non vale'); },
  top(n) { coriandoli(n); if (telDice('top', n)) { if (tel.g) conto.top(); for (const H of atl.H) if (H.presa) nuv.sbuffa(H.presa.pos, 24); return; } if (gara?.evento('top', n)) { if (gara.valido) conto.top(); car.stimola(.8, .8, 1); vibra(0, .8, 400); vibra(1, .8, 400); for (const H of atl.H) if (H.presa) nuv.sbuffa(H.presa.pos, 24); return; } conto.top(); audio.festa(); audio.parla(tops++ % 2 ? 'top2' : 'top', true); msg.di(mondo.arena.attiva && n !== 99 ? `Top! Blocco ${blk(n).num}, ${blk(n).nome}` : `Top! ${blk(n).nome} completato`, 5); if (mondo.arena.attiva) { mondo.arena.esulta(3); if (!mondo.arena.dove) { audio.applausi(3); audio.coro(1, 2.2, .06); } } n === 99 ? car.topMuro(mondo.muro) : mondo.arena.attiva ? car.topSala('M-' + BLOCCHI[n].num, 7) : car.topSala(`${mondo.n + 1}-${BLOCCHI[n].num}`, 1 + Object.keys(SCALA).indexOf(BLOCCHI[n].col)); vibra(0, .8, 400); vibra(1, .8, 400); nuv.sbuffa(atl.H[0].presa.pos, 30); nuv.sbuffa(atl.H[1].presa.pos, 30); },
  atterra(k) { telDice('atterra', k); audio.tonfo(.5 + .5 * k); if (atl.vera && mondo.arena.attiva && !mondo.arena.dove) audio.coro(0, 1.1, .035); vibra(0, .8, 180); vibra(1, .8, 180); if (atl.vera && !tel?.es && frasi.caduta()) return; if (k > .3) audio.parla(cadute++ % 2 ? 'caduta2' : 'caduta'); },
  gesso(i, p) { audio.polvere(); vibra(i, .4, 120); nuv.sbuffa(p); }, rifiuto(r, i, h) { if (!telDice('rifiuto', r, i, h)) rifiuta(r); },
  piedeStaccato(i) { audio.lascia(); msg.di(`Piede ${i ? 'destro' : 'sinistro'} staccato: di’ dove rimetterlo`, 2.5); },
};
const rifiuta = r => { audio.no(); if (r === 'attendi') return; const pp = { corta: 'Il braccio non ci arriva: alza prima un piede', corta_piedi: 'Non ci arrivi con questi piedi: spostane uno più in alto', girata: 'Da qui il polso non può girarsi così: prova con l’altra mano', incrocio: 'Le braccia si incrociano troppo: avvicina prima l’altra mano', g_aspetta: 'Aspetta il segnale di partenza', g_solo_partenza: 'In osservazione si toccano solo le prese START', g_isolamento: 'Sei in isolamento: aspetta il tuo turno', g_gia_top: 'Hai già fatto top su questo blocco', g_tentativi: 'Su questo blocco hai finito i tentativi', in_gara: 'Sei in gara: per uscire apri il cruscotto, pagina Gara', prima_mani: 'Prima metti le mani sulle prese, poi i piedi', piede_lontano: 'Il piede non ci arriva: scegli un appoggio più vicino', piede_alto: 'Appoggio troppo alto per il piede', piede_scomodo: 'Da qui la gamba non ci sta: sposta prima l’altro piede o una mano', occupata: 'Presa già occupata: scegline un’altra', solo_mani: 'Al campus si sale solo con le mani', una_mano: 'Qui c’è posto per una mano sola: per l’altra scegli una seconda presa', lontana_due: 'Troppo lontana anche con due mani: avvicinati prima', larghe_due: 'Le due prese sono troppo lontane tra loro: scegline due più vicine', pareti_due: 'Le due prese sono su pareti diverse', scomode_due: 'Con queste due prese le braccia non ci stanno: scegline altre' }[r]; if (pp) { audio.parla(r); msg.di(pp, 4); return; } audio.parla('lontana'); msg.di(r === 'alta' ? 'Troppo in alto da terra: parti da una presa più bassa' : 'Troppo lontana: scegli una presa più vicina'); };

// ---------------------------------------------------------------- opzioni
// cambio dell'allestimento: si smontano le prese e si montano quelle nuove, a schermo buio
function pulsantiBlocchi() { const g = $('blocchi'), ar = arenaSu = mondo.arena.attiva && !inGara() && !(S.tel && tel?.g); g.textContent = ''; g.setAttribute('aria-label', ar ? 'Blocchi da Coppa del Mondo' : 'Blocchi'); (ar ? MONDIALI : BLOCCHI).forEach((b, i) => { const x = document.createElement('button'), q = document.createElement('i'); q.style.background = COLORI[b.col]; x.append(q, `${b.num}`); x.title = `${b.nome} · ${b.liv || 'Coppa del Mondo'} · ${b.stile}`; x.setAttribute('aria-label', x.title); x.onclick = () => { audio.avvia(); vaiBlocco(i); }; g.append(x); }); $('allest').value = op.val('allest'); $('bPalestra').hidden = !ar; $('allest').closest('.gruppo').hidden = ar; webCr.aggiorna(); }
function cambiaAllestimento() {
  const n = op.val('allest'); if (n === mondo.n || inGara()) return; dissolvi(() => {
    for (const r of raggi) r.h = null; atl.lascia(0); atl.lascia(1); atl.mossa = atl.coda = atl.meta = atl.gessoT = null; for (const p of atl.piedi) { p.presa = null; p.tipo = 'terra'; } atl.modo = 'terra'; atl.att = null; atl.aTerra(); S.aria = false; S.vel.set(0, 0, 0);
    mondo.allestisci(n); atl.mondo = mondo; pulsantiBlocchi(); if (S.menu) pan.disegna(); posaBlocco(0); audio.parla('allest_' + (n + 1), true); msg.di(`Allestimento ${n + 1}: ${ALLESTIMENTI[n].nome}`);
  });
}
// altezza del corpo: nella vista dall'esterno è quella scelta; nel visore, in prima persona, quella scelta oppure la propria
const altezza = () => renderer.xr.isPresenting && S.vista === 'prima' && !op.val('altVR') ? S.vera : Math.max(S.minH || 0, op.val('altezza') / 100);          // sui blocchi da Coppa del Mondo almeno 1,55 m, altrimenti le prese sono fuori portata
function terraSubito() { atl.volo = atl.corsa = atl.dond = null; for (const k of C) { k.tieni = false; k.vic = null; } S.piediGiu = false; S.corsa = S.liscia = null; atl.lascia(0); atl.lascia(1); atl.mossa = atl.coda = atl.meta = atl.gessoT = atl.att = null; atl.modo = 'terra'; atl.aTerra(); for (const p of atl.piedi) { p.presa = null; p.tipo = 'terra'; p.t = 1; } S.aria = false; S.vel.set(0, 0, 0); S.terra = true; }
function statura(n) {
  const H = altezza(), sc = renderer.xr.isPresenting && S.vista === 'prima' ? Math.min(1.9, Math.max(.55, H / S.vera)) : 1; if (Math.abs(atl.D.H - H) > .001 && atl.modo !== 'terra') { terraSubito(); if (atl.w) atl.pos.addScaledVector(atl.w.n, .35); atl.pos.y = pavimentoY(atl.pos.x, atl.pos.z); }
  if (Math.abs(sc - S.sc) > .0005) { const p = V().copy(testaW), y = rig.p.y; S.sc = sc; mondoCoord(); rig.p.x += p.x - testaW.x; rig.p.z += p.z - testaW.z; rig.p.y = y; mondoCoord(); }
  const diversa = Math.abs(atl.D.H - H) > .001; atl.statura(H, corpi[n].sp); corpi.forEach(k => k.statura(H)); mani.forEach(m => m.mesh.scale.setScalar((n ? .93 : 1) * atl.D.km)); if (diversa && atl.modo === 'terra') atl.assesta();
}
function applica(id) {
  if (!S.pronto) return; if (id === 'atleta' && inGara()) corpi.forEach(k => k.gara(true, gara.s.pett)); if (id === 'allest') return cambiaAllestimento(); if (id === 'arena') { if (mondo.arena.attiva && !S.tel && !inGara()) vaiArena(S.nA); return; } const n = op.val('atleta'), pe = PELLI[op.val('pelle')], ma = MAGLIE[op.val('maglia')];
  if (['altezza', 'altVR'].includes(id)) return statura(op.val('atleta')); if (['atleta', 'pelle', 'maglia', 'sopra', 'sotto', undefined].includes(id)) { corpi[n].vesti(op.val('sopra'), op.val('sotto')); corpi.forEach((k, i) => { k.mostra(i === n && S.vista === 'allenatore', S.occhi); if (i === n) k.colora(pe, ma); }); statura(n); const vis = S.vista === 'prima'; TAGLIO.value = vis ? .115 : .034; SFUMA.value = vis ? .05 : .002; mani.forEach(m => m.gesso = -1); }
  mondo.insegne.forEach((m, i) => m.visible = i === op.val('bar')); atl.fatica = op.val('fatica'); atl.soloOrdini = !!op.val('piedi') && S.vista === 'allenatore'; if (id === 'piedi') { if (atl.soloOrdini) { for (const P of atl.piedi) if (P.tipo === 'presa' && P.t >= 1) P.fisso = true; } else if (S.vista === 'allenatore') atl.liberaPiedi(); if (renderer.xr.isPresenting) msg.di(!op.val('piedi') ? 'I piedi si sistemano da soli' : S.vista === 'prima' ? 'Passa alla vista allenatore con il pulsante A: lì i piedi li decidi tu' : 'L’allenatore sei tu: i pulsanti laterali muovono i piedi', 5); } if (id === 'piedi' || id === undefined) $('bPiedi').textContent = op.val('piedi') ? 'Piedi: decide l’allenatore' : 'Piedi: automatici'; audio.volumi(op.val('suoni'), op.val('voce')); fpsP.m.visible = !!op.val('fps'); renderer.xr.setFoveation(op.val('bordi'));
  if (id === 'frasi' || id === undefined) { const n = frasi.accese; $('bFrasi').setAttribute('aria-checked', n); if (n) frasi.prepara(); if (id && n) audio.avvia().then(() => frasi.prova()); }
  if (id === 'hz' || id === undefined) { const s = renderer.xr.getSession(), h = op.val('hz'); if (s?.updateTargetFrameRate && s.supportedFrameRates && [...s.supportedFrameRates].includes(h)) s.updateTargetFrameRate(h).catch(() => {}); }
  if (id === 'ris' && renderer.xr.isPresenting) msg.di('Risoluzione salvata: esci e rientra per vederla');
}
op.asc.push(applica);
const FIS = () => [{ g: 9.8, vmax: 6 }, { g: 6.4, vmax: 2.7 }, { g: 5.5, vmax: 2.2 }][op.val('comfort')];

// ---------------------------------------------------------------- viste
const verso = (p, t) => Math.atan2(p.x - t.x, p.z - t.z); // yaw che fa guardare da p verso t
const yawLocale = () => { a.set(0, 0, -1).applyQuaternion(testaQ); return Math.atan2(-a.x, -a.z); };
// dopo lo spostamento testa e mani vanno ricalcolate subito: chi cambia la scala della sala (statura) riparte da testaW
function mettiTesta(p, yaw, quota) { rig.y = yaw - yawLocale(); qy.setFromAxisAngle(UP, rig.y); a.copy(testaL).multiplyScalar(S.sc).applyQuaternion(qy); rig.p.set(p.x - a.x, quota ?? (p.y - a.y), p.z - a.z); precOk = false; mondoCoord(); for (const k of C) k.vOk = false; }
function vaiAllenatore(subito) {
  bil?.lascia();
  const f = () => {
    if (S.aria) { atl.cadi(); }
    if (atl.attaccato) { atl.modo = 'parete'; for (const H of atl.H) H.blocco = !!H.presa; } else { atl.modo = 'terra'; const y = pavimentoY(testaW.x, testaW.z, rig.p.y);
      if (y < 1.2 && !sullaScala(testaW.x, testaW.z)) { atl.pos.set(testaW.x, y, testaW.z); const w = pareteVicina(atl.pos); if (w) { atl.w = w; atl.dir.copy(w.n); } else { const g = yawLocale() + rig.y; atl.dir.set(Math.sin(g), 0, Math.cos(g)); } }
      else atl.pos.y = pavimentoY(atl.pos.x, atl.pos.z); }          // dal soppalco o dalla scala: l'atleta resta davanti all'ultima parete
    S.vista = 'allenatore'; S.aria = false; atl.mossa = atl.coda = atl.meta = atl.gessoT = null; for (const p of atl.piedi) p.t = 1; applica('atleta'); atl.assesta(); posizionaAllenatore(); if (!subito) { audio.parla('allenatore2', true); msg.di('Grilletti: mani. Pulsanti laterali: piedi', 5); }
  };
  subito ? f() : dissolvi(f);
}
function posizionaAllenatore() {
  if (S.occhi) { mouse.y = Math.atan2(atl.dir.x, atl.dir.z); mouse.x = .12; testaOcchi(1); return; }
  const p = atl.modo === 'terra' ? atl.pos : atl.bacino, t = postoAllenatore(p, atl.modo === 'terra' ? atl.dir : (atl.w || PARETI[0]).n, atl.w?.campus && atl.modo !== 'terra' ? 2.6 : 3.4);
  mettiTesta(t, verso(t, p), t.y); if (!renderer.xr.isPresenting) { mouse.y = verso(t, p); mouse.x = -.16; rig.y = 0; }
}
// il posto da cui guardare l'atleta: alle sue spalle e un po' di lato, a 2,5-3,9 metri, dentro la sala e con la vista libera
function postoAllenatore(p, dir, d0) {
  if (inArena(p.x)) { const t = V(Math.min(ARENA.x1 - .8, Math.max(ARENA.x0 + .8, p.x + .9)), 0, Math.min(ARENA.zP - .5, Math.max(p.z + d0, 4.4))); t.y = pavimentoY(t.x, t.z); return t; }
  const n = V(dir.x, 0, dir.z).normalize(), L = [...OST, { x: 3.45, z: 4.6, hx: .36, hz: .24 }]; let m = null, mc = 1e9;
  for (const g of [15, -15, 0, 30, -30, 45, -45, 65, -65, 90, -90, 120, -120, 150, 180]) for (const d of [d0, d0 + .5, d0 - .5, d0 - .9]) {
    const an = g * Math.PI / 180, t = V().copy(n).applyAxisAngle(UP, an).multiplyScalar(d).add(p), v = t.clone(); t.x = Math.min(SALA.x1 - .6, Math.max(SALA.x0 + .6, t.x)); t.z = Math.min(12.4, Math.max(SALA.z0 + .6, t.z)); fuoriOstacoli(t, .4, L);
    t.y = pavimentoY(t.x, t.z); const D = Math.hypot(t.x - p.x, t.z - p.z); let c = Math.abs(d - d0) * .8 + Math.abs(g - 15) / 45 + 3 * Math.hypot(t.x - v.x, t.z - v.z) + 12 * Math.max(0, 2.5 - D) + (sullaScala(t.x, t.z) || (t.x < -3.8 && t.z > 11) ? 8 : 0);
    for (const w of PARETI) { a.set(t.x, t.y + 1.3, t.z); const q = distParete(w, a); if (q < .7) c += 8 * (.7 - q); a.set(t.x, t.y + 1.65, t.z); const q2 = distParete(w, a); if (q2 < .5) c += 8 * (.5 - q2); }
    for (const o of L) for (let k = 1; k < 12; k++) { const f = k / 12; if (Math.abs(p.x + (t.x - p.x) * f - o.x) < o.hx + .12 && Math.abs(p.z + (t.z - p.z) * f - o.z) < o.hz + .12) { c += f > .7 ? 2.4 : 1; break; } }          // qualcosa in mezzo
    if (c < mc) { mc = c; m = t; }
  }
  return m;
}
// parete davanti a cui si trova p, se ce n'è una vicina
function pareteVicina(p, max = 2.6) { let m = null, mp = max; for (const w of PARETI) { a.copy(p); a.y += 1.2; const D = distParete(w, a); if (D < mp && D > -.4) { mp = D; m = w; } } return m; }
function vaiPrima() {
  if (!renderer.xr.isPresenting) return occhiPC(true);
  dissolvi(() => {
    if (atl.modo === 'aria') { atl.modo = 'terra'; atl.pos.y = pavimentoY(atl.pos.x, atl.pos.z); }
    atl.mossa = atl.coda = atl.meta = atl.gessoT = null; S.vista = 'prima'; S.aria = false; S.vel.set(0, 0, 0); atl.liberaPiedi(); applica('atleta');          // prima la scala della sala, poi il posto della testa
    for (const k of C) { k.tieni = false; k.vic = null; } S.piediGiu = atl.attaccato && atl.piedi.every(p => p.tipo === 'terra'); S.base = null;
    if (atl.attaccato) { atl.modo = 'parete'; atl.testa(b); b.addScaledVector(atl.w.n, .14); mettiTesta(b, verso(V().copy(b).add(atl.w.n), b)); const pv = pavimentoY(testaW.x, testaW.z); if (rig.p.y < pv) { rig.p.y = pv; mondoCoord(); } for (const H of atl.H) H.blocco = !!H.presa; S.terra = false; audio.parla('prima_persona', true); msg.di('Premi grilletto o pulsante laterale per riprendere le prese', 5); }
    else { atl.modo = 'terra'; S.terra = true; mettiTesta(atl.pos, verso(V().copy(atl.pos).add(atl.dir), atl.pos), pavimentoY(atl.pos.x, atl.pos.z)); audio.parla('prima_terra', true); }
  });
}
const cambiaVista = () => { if (S.dopo || !S.pronto) return; if (!renderer.xr.isPresenting) return occhiPC(!S.occhi); S.vista === 'prima' ? vaiAllenatore() : vaiPrima(); };
function posaBlocco(n, dietro = 0) { const B = BLOCCHI[n]; if (!B) return; const w = PARETI[B.w]; atl.w = w; atl.dir.copy(w.n); const p = V().copy(B.punto).addScaledVector(w.n, .28 + .34 * atl.D.s + dietro + sporgenza(w, B.prese[0][0], 1.6)); if (B.da) p.copy(w.o).addScaledVector(w.u, B.da[0]).addScaledVector(w.n, B.da[1] + (S.vista === 'prima' ? .25 : 0)); p.y = pavimentoY(p.x, p.z); atl.pos.copy(p); atl.att = null; if (S.occhi) { atl.pos.addScaledVector(w.n, .45); atl.libero.yaw = Math.atan2(w.n.x, w.n.z); } atl.assesta(); if (S.vista === 'prima') mettiTesta(p, B.da ? verso(p, B.lista[0].pos) : verso(V().copy(p).add(w.n), p), p.y); else posizionaAllenatore(); if (S.occhi && B.da) { atl.libero.yaw = mouse.y = verso(atl.pos, B.lista[0].pos); mouse.x = .10; testaOcchi(1); } for (const H of atl.H) { H.forza = 1; H.gesso = Math.max(.7, H.gesso); } }
// ---------------------------------------------------------------- ARENA: blocchi da Coppa del Mondo, sul palco o in palestra
function montaArena(k) { const dove = op.val('arena'), A = mondo.arena; if (!A.attiva || A.dove !== dove || (dove && A.solo !== k)) A.monta(MONDIALI, { dove, solo: k, tinta: A.attiva ? A.nT : undefined }); S.nA = k; S.zonaA = false; audio.folla(!dove); atl.mondo = mondo; S.minH = 1.55; statura(op.val('atleta')); for (const r of raggi) r.h = null; pulsantiBlocchi(); return dove ? 0 : k; }
// gara in stile Coppa del Mondo: i blocchi del turno sul palco, oppure quello di adesso sulla parete da gara in palestra
function montaGara(g) { const dove = op.val('arena'); mondo.arena.monta(g.dati, { dove, solo: 0, tinta: g.tinta, titolo: g.titolo, scena: g.scena }); S.zonaA = false; audio.folla(!dove); atl.mondo = mondo; S.minH = 1.55; statura(op.val('atleta')); pulsantiBlocchi(); if (S.menu) pan.disegna(); }
// si torna in palestra: spariscono palco e volumi e si rimontano le prese dell'allestimento
function fuoriArena() { if (!mondo.arena.attiva) return; audio.folla(false); mondo.allestisci(op.val('allest')); atl.mondo = mondo; for (const r of raggi) r.h = null; pulsantiBlocchi(); }
function vaiArena(k) {
  if (inGara()) return rifiuta('in_gara'); chiudiMenu(); dissolvi(() => { bil?.lascia(); terraSubito(); atl.aTerra(); precOk = false; const n = montaArena(k), B = BLOCCHI[n]; posaBlocco(n); mondoCoord(); if (!mondo.arena.dove) audio.applausi(1.6); mondo.arena.esulta(1.2); msg.di(`${B.num}. ${B.nome} · ${B.stile}. ${B.corsa ? S.vista === 'prima' ? 'Sul cerchio START tieni premuti i grilletti e alza di scatto le braccia: parte la rincorsa' : 'Punta la presa rossa con il 10: parte la rincorsa' : B.testo || ''}`, B.corsa && S.vista === 'prima' ? 9 : 6); if (S.menu) pan.disegna(); });
}
function vaiPalestra() { if (!mondo.arena.attiva) return; chiudiMenu(); chiudiFinestre(); dissolvi(() => { fuoriArena(); terraSubito(); posaBlocco(0); }); blocca(); }
$('bPalestra').onclick = vaiPalestra;
function vaiBlocco(n) {
  if (mondo.arena.attiva && !inGara()) return MONDIALI[n] && vaiArena(n); if (!BLOCCHI[n]) return; if (inGara() && (gara.s.fase !== 'raduno' || gara.tent || atl.modo !== 'terra' || gara.occupato)) return rifiuta('in_gara');
  chiudiMenu(); dissolvi(() => {
    atl.lascia(0); atl.lascia(1); atl.mossa = atl.coda = atl.meta = atl.gessoT = null; atl.modo = 'terra'; atl.aTerra(); S.aria = false; S.vel.set(0, 0, 0); S.terra = true; if (inGara()) { gara.davanti(n); return; } posaBlocco(n); const B = BLOCCHI[n]; audio.parla('col_' + B.col, true); msg.di(`${B.nome} · ${B.liv} · ${B.stile}`);
  });
}
// mette il giocatore in p rivolto verso t, in qualunque vista
function mettiGiocatore(p, t) {
  precOk = false; p.y = pavimentoY(p.x, p.z); terraSubito(); atl.pos.copy(p); atl.dir.set(p.x - t.x, 0, p.z - t.z).normalize(); if (S.occhi) { atl.libero.yaw = mouse.y = verso(p, t); mouse.x = 0; } atl.assesta(); if (S.occhi) return testaOcchi(1); if (S.vista === 'prima') return mettiTesta(p, verso(p, t), p.y);
  const c1 = V().copy(p).addScaledVector(atl.dir, 1.5); c1.x += atl.dir.z * .9; c1.z -= atl.dir.x * .9; mettiTesta(c1, verso(c1, t), pavimentoY(c1.x, c1.z)); if (!renderer.xr.isPresenting) { mouse.y = verso(c1, t); mouse.x = -.05; rig.y = 0; }
}
// ---------------------------------------------------------------- quello che la gara chiede al gioco
let giu = null; const VUOTO = { dati: [], nome: '' };
const garaIO = () => ({
  scene, op, car, atl: () => atl, mondo: () => mondo, blocchi: () => BLOCCHI, pareti: () => PARETI, pav: pavimentoY, donna: () => gio.donna, nome: () => gio.nome, fis: FIS, punto: (wi, s2, h) => puntoParete(PARETI[wi], s2, tDaH(PARETI[wi], s2, h)),
  corre: () => !!S.corsa && S.vista === 'prima', spazio: p => { if (inArena(p.x)) return Math.min(p.x - ARENA.x0, ARENA.x1 - p.x, ARENA.zM - p.z) - .5; let m = Math.min(p.x - SALA.x0, SALA.x1 - p.x, p.z - SALA.z0, 7 - p.z) - .5; for (const w of PARETI) m = Math.min(m, Math.abs(distParete(w, a.copy(p).setY(1.2))) - .7); for (const o of OST) if (Math.abs(p.x - o.x) < o.hx + .7 && Math.abs(p.z - o.z) < o.hz + .7) m = Math.min(m, -.5); return m; },
  voce: (id, f) => audio.parla(id, f), di: (t, n) => msg.di(t, n), festa: () => { audio.festa(); audio.applausi(); if (mondo.arena.attiva) { mondo.arena.esulta(3); coriandoli(0); if (!mondo.arena.dove) audio.coro(1, 2.2, .06); } }, zona: () => audio.zona(), suono: t => ({ via: () => audio.segnale(), minuto: () => audio.minuto(), fine: () => audio.fineTempo(), tic: () => audio.tic() })[t](),
  dissolvi, terra: terraSubito, libera: () => { atl.soloParete = false; atl.recTerra = .05; }, riposa: () => { for (const H of atl.H) { H.forza = 1; H.gesso = Math.max(.7, H.gesso); } }, prima: () => S.vista === 'prima', giu: () => { atl.soloParete = false; for (const k of C) { k.tieni = false; k.vic = null; }          // il gioco ti ha fatto mollare: per riprendere riapri la mano e richiudila
    if (S.vista === 'prima') { atl.lascia(0); atl.lascia(1); if (!S.terra) stacca(false); } else atl.cadi(); },
  monta: g => { for (const q of raggi) q.h = null; if (g?.arena) { montaGara(g); return; } mondo.allestisci(op.val('allest'), g || undefined); atl.mondo = mondo; pulsantiBlocchi(); if (S.menu) pan.disegna(); }, davanti: (bi, d) => posaBlocco(bi, d), giocatore: mettiGiocatore,
  giudice: (p, y) => { if (!p) { if (giu) { giu.att = giu.vis = false; for (const m of giu.parti) m.visible = false; } return; } if (!giu) giu = new Comparsa(scene, { id: 'giudice', pos: V(), yaw0: 0, giro: .9, raggio: 0, donna: true, pelle: 0, maglia: '#23272b', aspetto: { capelli: '#7a6a55', pantaloni: '#39424a', passo: .021, volto: .0088, braccia: .80, polso: .80 } }); giu.pos.copy(p); giu.yaw = giu.yaw0 = y; giu.primo = giu.att = true; }, alza: t => { if (giu) giu.alza = t; },
  pettorale: (on, n) => corpi.forEach(k => k.gara(on, n)), stato: () => { corpoP.classList.toggle('inGara', inGara()); corpoP.classList.toggle('raduno', inGara() && gara.s?.fase === 'raduno'); webCr.aggiorna(); if (!inGara()) atl.recTerra = .4; if (S.menu) pan.disegna(); }, finita: () => { posaBlocco(0); },
  hud: o => { corpoP.classList.toggle('raduno', inGara() && gara.s?.fase === 'raduno'); const h = $('hudGara'); h.hidden = !o; if (!o) return; const q = h.children; q[0].textContent = o.nome; q[1].textContent = o.tempo; q[1].classList.toggle('stretto', !!o.stretto); q[2].textContent = o.info; q[3].textContent = o.tasto; q[3].hidden = !o.tasto; } });
// schermi che si usano puntandoli: tabellone di gara e parete a 40 gradi
function puntaSchermi(o, d) { let m = null; for (const k of [gara?.tab, schermo]) { const h = k?.punta(o, d); if (h && (!m || h.distance < m.distance)) { m = h; m.di = k; } } return m; }
function apriMenu() { if (S.menu || !S.pronto) return; if (!renderer.xr.isPresenting) { sblocca(); $('cruscotto').showModal(); return; } S.menu = true; bil?.lascia(); for (const H of atl.H) if (H.presa) H.blocco = true; a.set(0, 0, -1).applyQuaternion(q.copy(qy).multiply(testaQ)).setY(0).normalize(); b.copy(testaW).addScaledVector(a, 1.15); b.y -= .12; q.setFromAxisAngle(UP, Math.atan2(-a.x, -a.z)); pan.apri(b, q); audio.tic(); }
function chiudiMenu() { if ($('cruscotto').open) $('cruscotto').close(); if (!S.menu) return; S.menu = false; pan.chiudi(); if (S.vista === 'prima' && atl.attaccato) msg.di('Premi grilletto o pulsante laterale per riprendere le prese'); }

// ---------------------------------------------------------------- lettura controller
const assi = { ax: 0, ay: 0, gx: 0 };
function leggi(frame) {
  const s = renderer.xr.getSession(), rs = renderer.xr.getReferenceSpace(); if (!s || !frame) return; const vp = frame.getViewerPose(rs); if (vp) { testaL.copy(vp.transform.position); testaQ.copy(vp.transform.orientation); }
  for (const sr of s.inputSources) {
    const i = sr.handedness === 'left' ? 0 : sr.handedness === 'right' ? 1 : -1; if (i < 0 || !sr.gripSpace || !sr.gamepad) continue; const k = C[i], g = frame.getPose(sr.gripSpace, rs), r = frame.getPose(sr.targetRaySpace, rs); k.gp = sr.gamepad; if (g) { k.gl.copy(g.transform.position); k.gq.copy(g.transform.orientation); k.ok = true; } if (r) { k.rl.copy(r.transform.position); k.rq.copy(r.transform.orientation); }
    k.tp = k.tr; k.tr = sr.gamepad.buttons[0]?.value || 0; const pr = k.pr; k.pr = k.pr ? k.tr > .3 : k.tr > .5; k.giu = k.pr && !pr; k.su = !k.pr && pr; if (k.giu) k.tG = ora; const lp = k.lat; k.lat = lp ? (sr.gamepad.buttons[1]?.value || 0) > .3 : (sr.gamepad.buttons[1]?.value || 0) > .6; k.piede = k.lat && !lp; const pP = k.P; k.P = k.pr || k.lat; k.Pg = k.giu || k.piede; k.Ps = pP && !k.P; if (k.Pg) k.tieni = true; /* P: mano chiusa, con uno qualunque dei due tasti */ k.ax[0] = sr.gamepad.axes[2] || 0; k.ax[1] = sr.gamepad.axes[3] || 0; for (let j = 3; j < 6; j++) { k.bp[j] = k.b[j]; k.b[j] = !!sr.gamepad.buttons[j]?.pressed; }
  }
}
const premuto = (i, j) => C[i].b[j] && !C[i].bp[j];
function mondoCoord() { const sc = S.sc; qy.setFromAxisAngle(UP, rig.y); testaW.copy(testaL).multiplyScalar(sc).applyQuaternion(qy).add(rig.p); for (const k of C) { k.pw.copy(k.gl).multiplyScalar(sc).applyQuaternion(qy).add(rig.p); k.qw.copy(qy).multiply(k.gq); k.ro.copy(k.rl).multiplyScalar(sc).applyQuaternion(qy).add(rig.p); k.rd.set(0, 0, -1).applyQuaternion(k.rq).applyQuaternion(qy); } }
function ruota(g) { a.copy(testaL).multiplyScalar(S.sc).applyQuaternion(qy); rig.p.add(a); rig.y += g; qy.setFromAxisAngle(UP, rig.y); a.copy(testaL).multiplyScalar(S.sc).applyQuaternion(qy); rig.p.sub(a); mondoCoord(); for (let i = 0; i < 2; i++) { const H = atl.H[i]; if (H.presa && !H.blocco) H.off.subVectors(C[i].pw, H.presa.pos); } }
function fuoriOstacoli(p, r = .22, L = OST) { for (const o of L) { const dx = p.x - o.x, dz = p.z - o.z, px = o.hx + r - Math.abs(dx), pz = o.hz + r - Math.abs(dz); if (px > 0 && pz > 0) px < pz ? p.x += Math.sign(dx || 1) * px : p.z += Math.sign(dz || 1) * pz; } }
function cammina(dt, vel) {
  const x = C[0].ax[0], y = C[0].ax[1], L = Math.hypot(x, y); if (L < .15) return 0; a.set(x, 0, y).applyQuaternion(q.copy(testaQ)); const yaw = yawLocale() + rig.y; a.set(x, 0, y).applyAxisAngle(UP, yaw).multiplyScalar(vel * dt * Math.min(1, L)); rig.p.add(a); return Math.min(1, L);
}
const passoGara = () => inGara() ? gara.k || 1 : S.tel && tel?.g ? tel.kT || 1 : 1;          // a terra, in gara, le braccia recuperano alla velocità scelta per il tempo
const prec = V(); let precOk = false;
// sul palco: dentro i materassi e il bordo, fuori da parete e volumi
function contieniPalco() { mondoCoord(); b.copy(testaW); b.x = Math.min(ARENA.x1 - .3, Math.max(ARENA.x0 + .3, b.x)); b.z = Math.min(ARENA.zP - .35, Math.max(ARENA.z + .3, b.z)); for (let k = 0; k < 2; k++) for (const w of PARETI) { if (w.spenta) continue; for (const y of [.75, 1.25, testaW.y]) { a.copy(b).setY(y); const D = distParete(w, a, c); if (D < .32) { c.setY(0); if (c.lengthSq() > .02) b.addScaledVector(c.normalize(), .32 - D); } } } prec.copy(b); precOk = true; b.sub(testaW).setY(0); rig.p.add(b); mondoCoord(); }
function contieni() { if (inArena(testaW.x)) return contieniPalco(); // resta dentro la sala, fuori da pareti e arredi, sulla scala o sul soppalco
  mondoCoord(); b.copy(testaW); b.x = Math.min(SALA.x1 - .3, Math.max(SALA.x0 + .3, b.x)); b.z = Math.min(SALA.z1 - .35, Math.max(SALA.z0 + .3, b.z)); const K = SOP.scala, su = rig.p.y > 1.9;
  if (!precOk || prec.distanceTo(testaW) > .8) { prec.copy(testaW); precOk = true; }
  if (sullaScala(prec.x, prec.z)) { b.x = Math.min(K.x1 - .22, Math.max(K.x0 + .22, b.x)); if (b.z < K.z0 && rig.p.y > .5) b.z = prec.z; }          // tra i corrimano
  else if (su) {
    const inScala = b.x < K.x1 + .3 && b.z > 11.2 - .28 && b.z < K.z1; if (inScala) { const daSopra = prec.z >= K.z1 - .02 && b.x > K.x0 + .15 && b.x < K.x1 - .15; if (!daSopra) { if (prec.z >= K.z1 - .02) b.z = K.z1 + .01; else if (prec.x > K.x1 + .2) b.x = K.x1 + .3; else b.z = 11.2 - .28; } }
    if (b.x < 3.6 + .28 && b.z < SOP.z0 + .28) { if (prec.z < SOP.z0 + .28) b.x = 3.6 + .28; else b.z = SOP.z0 + .28; } b.z = Math.max(6.6 + .28, b.z); fuoriOstacoli(b, .2, OSU);
  } else {
    if (b.x < K.x1 + .25 && b.z > K.z0) { const daSotto = prec.z <= K.z0 + .02 && b.x > K.x0 + .1 && b.x < K.x1 - .1; if (!daSotto) { if (prec.x > K.x1 + .15) b.x = K.x1 + .25; else b.z = K.z0 - .01; } } else b.z = Math.min(b.z, 12.85); fuoriOstacoli(b);
  }
  if (!su && b.z < 6.9) for (const w of PARETI) { if (w.spenta || w.arena) continue; a.subVectors(b, w.o); const s = a.dot(w.u), o = a.dot(w.n), hh = testaW.y, m = Math.max(sporgenza(w, s, .9), sporgenza(w, s, hh)) + .34; if (o < m && s > 0 && s < w.L && !(w.libera && o < -.02)) b.addScaledVector(w.n, m - o); }
  if (!su && b.z < 0 && mondo.arena.dove && mondo.arena.attiva) for (const w of PARETI) { if (!w.arena || w.spenta) continue; for (const y of [.75, 1.25, testaW.y]) { a.copy(b).setY(y); const D = distParete(w, a, c); if (D < .32) { c.setY(0); if (c.lengthSq() > .02) b.addScaledVector(c.normalize(), .32 - D); } } }
  prec.copy(b); b.sub(testaW).setY(0); rig.p.add(b); mondoCoord();
}
// cosa dicono i personaggi quando ti avvicini
function saluta(k) { const bib = op.val('bar'), id = k.id === 'ingresso' ? 'ingresso' : bib ? 'aranciata' : 'birra', t = { ingresso: 'Buongiorno, anche oggi hai voglia di fare finta di arrampicare?', birra: 'Vuoi una birra?', aranciata: 'Vuoi un’aranciata?' }[id]; audio.parla(id, true); msg.di(t, k.id === 'ingresso' ? 5 : 3); return k.id === 'ingresso' ? 4.2 : 1.3; }
// salire sul soppalco con un comando, per chi non vuole fare la scala
function vaiSoppalco() {
  if (inGara()) return rifiuta('in_gara'); chiudiMenu(); dissolvi(() => { fuoriArena(); if (S.vista === 'prima') { atl.lascia(0); atl.lascia(1); atl.modo = 'terra'; atl.aTerra(); S.aria = false; S.vel.set(0, 0, 0); S.terra = true; } precOk = false; const p = V(2.9, SOP.y, 15.6), t = V(5.20, 0, 15.88); if (S.occhi) { atl.lascia(0); atl.lascia(1); atl.mossa = atl.coda = atl.meta = atl.gessoT = null; atl.modo = 'terra'; atl.aTerra(); atl.pos.copy(p); mouse.y = verso(p, t); mouse.x = -.05; atl.libero.yaw = mouse.y; atl.assesta(); testaOcchi(1); return; } mettiTesta(p, verso(p, t), SOP.y); if (!renderer.xr.isPresenting) { mouse.y = verso(p, t); mouse.x = -.05; rig.y = 0; } });
}

// ---------------------------------------------------------------- PRIMA PERSONA
const PALMO = .07; let distP = 0;
// Presa più vicina alla mano. Si misura dal palmo fino alla punta delle dita, un attimo avanti nella direzione in cui la mano si muove;
// nel visore il muro non ferma il braccio, quindi una mano finita un po' oltre la parete conta lo stesso. L'aiuto si sceglie dal cruscotto.
const DITA = .105, OLTRE = .06, pVic = V(), aiuto = () => op.val('aiuto') * Math.max(1, S.sc);
function vicina(i, tol, tenuto) {
  const k = C[i], kd = DITA * atl.D.km, g = inGara(), via = atl.via !== null && atl.valida && !atl.fatto; let m = null, mx = 1e9; F1.set(0, -1, 0).applyQuaternion(k.qw);
  for (const h of mondo.prese) {
    const R = (h.rv || h.r) + h.d + tol + .5; if (Math.abs(h.pos.x - k.pw.x) > R || Math.abs(h.pos.y - k.pw.y) > R || Math.abs(h.pos.z - k.pw.z) > R) continue; let D = 9, x;
    for (let e = 0; e < 3; e++) { pVic.copy(k.pw).addScaledVector(F1, kd * e * .5).addScaledVector(k.v, .035).sub(h.pos); const n = pVic.dot(h.n); if (n < -.45) continue; const lat = Math.sqrt(Math.max(0, pVic.lengthSq() - n * n)); D = Math.min(D, Math.hypot(Math.max(0, lat - (h.rv || h.r)), n > h.d ? n - h.d : n < -OLTRE ? (-OLTRE - n) * .55 : 0)); }
    if (D >= tol || (tenuto && S.aria && S.mira && h !== S.mira && h !== S.mira.coppia)) continue; x = .45 * pVic.copy(k.pw).addScaledVector(F1, kd * .45).addScaledVector(k.v, .035).sub(h.pos).addScaledVector(h.n, -h.d * .6).length();          // tra più prese a portata vince quella più centrata nella mano
    if (h === k.ult && ora - k.tU < (S.aria ? .35 : 1)) { if (tenuto || k.v.dot(pVic.subVectors(k.pw, h.pos).normalize()) > .35) continue; x += .3 * tol; }          // la stai lasciando: non la riprende
    if (via) x += h.blocco === atl.via ? -.3 * tol : atl.neutra(h) ? 0 : .2 * tol; else if (h.start && !atl.attaccato) x -= .3 * tol;          // tra due prese attaccate vince quella del tuo blocco
    if (h === k.vic && h !== k.ult) x -= .1 * tol;          // tra due prese quasi pari resta quella già segnata dall'anello
    if (g && (tenuto || !k.Pg ? gara.permette(h) || (tenuto && !h.start && !(S.aria && (S.mira || atl.via !== null)) && (!atl.attaccato || (S.piediGiu && atl.via === null))) : 0)) continue; if (g && gara.permette(h)) x += 1;
    if (D + x < mx) { mx = D + x; m = h; }
  }
  return m;
}
function prendi(i, h) {
  const k = C[i], H = atl.H[i]; if (!h) return false; if (inGara()) { const no = gara.permette(h); if (no) { rifiuta(no); k.tieni = false; return true; } }
  if (S.aria && ora - (S.lancio || -9) < 1.6 && h.arena && (h.grande || h.coppia) && !atl.H[1 - i].presa) S.liscia = { i, h, t: ora }; S.mira = null;
  if (!atl.attaccato) { S.piediGiu = S.terra && !h.campus; S.base = null; }          // parte da terra o si aggrappa in volo? Al campus board ci si appende subito
  atl.afferra(i, h); H.blocco = false; H.off.subVectors(k.pw, h.pos); H.lim = Math.max(.75, H.off.length() + .35); if (S.aria && ora - (S.lancio || -9) < 1.8) { S.tVolo = ora; S.scia = !atl.H[1 - i].presa && S.vel.y > .4 ? { i, t: ora, v: S.vel.clone() } : null; } S.aria = false; S.terra = false; atl.w = h.w; S.storia.length = 0; k.tG = -9; k.vic = null; return true;
}
function dietroSchiena(i) { a.subVectors(C[i].pw, testaW); const yaw = S.yawTesta; const x = a.x * Math.cos(yaw) - a.z * Math.sin(yaw), z = a.x * Math.sin(yaw) + a.z * Math.cos(yaw); const e = S.sc; return z > .06 * e && Math.abs(x) < .38 * e && a.y < -.25 * e && a.y > -1.05 * e; }
const saltoVicino = () => { const h = mondo.arena.attiva && atl.modo === 'terra' && BLOCCHI.find(B => B.corsa)?.lista[0]; if (!h) return null; const p = atl.puntoVia(h); return Math.hypot(p.x - testaW.x, p.z - testaW.z) < .8 ? h : null; };
function rincorsaPrima(dt) {
  const R = S.corsa; R.t += dt; const L = R.P; let k = 0; while (k < L.length - 1 && R.t > L[k].t) k++; const A = k ? L[k - 1] : { t: 0, p: R.da }, B = L[k], f = Math.min(1, (R.t - A.t) / (B.t - A.t)); a.lerpVectors(A.p, B.p, f); a.y += .05 * Math.sin(Math.PI * f); b.copy(testaW); rig.p.add(a.sub(b)); mondoCoord(); if (k !== R.k) { R.k = k; if (k) audio.passo(); }
  if (R.t >= R.T) { audio.passo(); S.corsa = null; S.aria = true; S.terra = false; S.tAria = 0; S.cade = true; S.vel.copy(R.v); S.lancio = ora; S.mira = R.h; atl.modo = 'aria'; atl.via = R.h.blocco; atl.valida = true; atl.fatto = false; atl.soloParete = true; for (const q of C) if (q.P) q.tieni = true; } return .75;
}
// chi in volo afferra con una mano sola una presa grande e liscia ha un attimo per mettere anche l'altra, poi scivola
function presaLiscia() { const Q = S.liscia; if (!Q) return; const H = atl.H; if (H[Q.i].presa !== Q.h || H[1 - Q.i].presa) { S.liscia = null; return; } if (ora - Q.t > 1.1) { S.liscia = null; eventi.scivola(Q.i); atl.lascia(Q.i); msg.di('Presa liscia: qui servono due mani', 4); } }
function primaPersona(dt) {
  if (S.corsa) { contaYaw(dt); for (const k of C) { k.pp.copy(k.pw); k.v.set(0, 0, 0); } return S.menu ? 0 : rincorsaPrima(dt); }
  const F = FIS(), H = atl.H, era = atl.attaccato; contaYaw(dt); let vig = 0;
  for (const k of C) { if (k.vOk && dt > .002) { a.subVectors(k.pw, k.pp).multiplyScalar(1 / dt); if (a.lengthSq() > 25) a.setLength(5); k.v.lerp(a, .45); } else k.v.set(0, 0, 0); k.vOk = true; }
  if (!S.menu) {
    for (let i = 0; i < 2; i++) {
      const k = C[i], volo = S.aria || ora - (S.tVolo || -9) < .5; if (!k.ok) continue; if (!era && !atl.attaccato && bil?.mano(i, k, dt)) { k.vic = null; continue; }
      const o = H[i].presa; k.vic = o && !H[i].blocco ? null : vicina(i, aiuto());
      // la mano era rimasta sulla sua presa mentre eri nel cruscotto o nell'altra vista: la riprende, a meno che tu non sia ormai su un'altra
      if (o && H[i].blocco && !(k.vic && k.vic !== o && k.pw.distanceTo(o.pos) > .45 * S.sc + o.r && H[1 - i].presa)) k.vic = o;
      if (k.Pg && o && H[i].blocco) {
        if (k.vic !== o) { const h = k.vic; atl.lascia(i); prendi(i, h); } else { H[i].blocco = false; H[i].off.subVectors(k.pw, o.pos); H[i].lim = Math.max(.75, H[i].off.length() + .4); audio.presa(); vibra(i, .4, 40); S.storia.length = 0; k.tG = -9; }
      } else if (k.Pg && !o) { if (!prendi(i, k.vic) && dietroSchiena(i) && H[i].gesso < .97) { H[i].gesso = 1; eventi.gesso(i, k.pw); k.tG = -9; k.tieni = false; } }
      else if (k.P && k.tieni && !o && (volo || k.v.length() < 1.6 * S.sc)) prendi(i, vicina(i, aiuto() * (volo ? 1 : .7), true));     // tasto tenuto premuto: la mano si aggancia appena arriva su una presa. In un lancio vale anche per la seconda mano, che può arrivare su una presa diversa un attimo dopo
      if (k.Ps && H[i].presa && !H[i].blocco) { k.ult = H[i].presa; k.tU = ora; atl.lascia(i); }
    }
    if (Math.abs(C[1].ax[0]) > .65) { if (!S.girato) { S.girato = true; ruota(-Math.sign(C[1].ax[0]) * op.val('rot') * Math.PI / 180); } } else if (Math.abs(C[1].ax[0]) < .3) S.girato = false;
  }
  if (era && !atl.attaccato) stacca();                // ho lasciato l'ultima presa in questo istante
  const attive = [0, 1].filter(i => H[i].presa && !H[i].blocco && C[i].ok), attesa = H.some(h => h.presa && h.blocco), prima = c.copy(rig.p).clone();
  if (atl.attaccato) {
    // lancio a due mani su due prese: la prima mano è arrivata, ma il corpo continua a salire ancora un attimo, così anche l'altra raggiunge la sua
    if (S.scia && !S.menu) { const Q = S.scia, Z = H[Q.i], k = C[1 - Q.i]; Q.v.y -= F.g * dt; a.copy(Q.v).multiplyScalar(dt); if (ora - Q.t > .45 || Q.v.y < .1 || !Z.presa || Z.blocco || H[1 - Q.i].presa || !((k.P && k.tieni) || (!k.P && k.pw.y > testaW.y - .1 * S.sc)) || Z.off.length() + a.length() > .48 * S.sc) S.scia = null; else { Z.off.add(a); Z.lim = Math.max(Z.lim, Z.off.length() + .35); } }
    if (S.menu) { /* pausa */ } else if (attive.length) {
      a.set(0, 0, 0); for (const i of attive) a.add(b.copy(H[i].presa.pos).add(H[i].off).sub(C[i].pw)); a.multiplyScalar(1 / attive.length); rig.p.add(a); mv.copy(a); mondoCoord();
      // la testa non entra nella parete; i piedi non vanno sotto il pavimento. Sotto uno strapiombo chi tira in giù scivola lungo la parete verso l'esterno, invece di restare bloccato
      for (const w of PARETI) {
        const D = distParete(w, testaW, b), ra = .17 * S.sc; if (D >= ra) continue; const ny = b.y; tg.copy(UP).addScaledVector(b, -ny); let l = tg.length(); if (l < .05) { tg.copy(w.n); l = 1; } b.multiplyScalar(ra - D);
        if (S.piediGiu && ny < -.5) b.set(0, -Math.min(-b.y, Math.max(0, rig.p.y - pavimentoY(testaW.x, testaW.z, rig.p.y) - (S.base || 0))), 0);          // in piedi, il tetto ferma solo chi si tira su
        if (ny < -.35 && mv.y > 0) b.addScaledVector(tg, mv.y * (1 - Math.min(.95, tg.length())) / l); rig.p.add(b); for (const i of attive) { H[i].off.add(b); H[i].lim = Math.min(1.35, H[i].lim + b.length()); } mondoCoord();          // se è la parete a spostarti, la mano non scivola per questo
      }
      if (testaW.y > 5.2) { const u = 5.2 - testaW.y; rig.p.y += u; for (const i of attive) H[i].off.y += u; mondoCoord(); }
      const pv = pavimentoY(testaW.x, testaW.z, rig.p.y); if (rig.p.y < pv) { const u = pv - rig.p.y; rig.p.y = pv; for (const i of attive) H[i].off.y += u; mondoCoord(); }
      for (const i of attive) if (b.copy(H[i].presa.pos).add(H[i].off).distanceTo(C[i].pw) > .5 || H[i].off.length() > H[i].lim) { eventi.scivola(i); atl.lascia(i); }
    }
    S.storia.push([ora, rig.p.x, rig.p.y, rig.p.z]); while (S.storia.length > 2 && ora - S.storia[0][0] > .11) S.storia.shift();
    if (!S.menu) { atl.stanca(dt); presaLiscia(); } atl.regole(dt);
    for (let i = 0; i < 2; i++) if (H[i].presa && H[i].forza < .28 && !H[i].blocco) { if (Math.floor(ora * 6) !== S['r' + i]) { S['r' + i] = Math.floor(ora * 6); vibra(i, .5 * (1 - H[i].forza * 2.5), 70); } if (ora - ultCede > 9) { ultCede = ora; audio.parla('presa_cede'); msg.di('La presa sta cedendo!'); } }
    if (H[0].gesso + H[1].gesso < .2 && ora - ultMag > 45) { ultMag = ora; audio.parla('magnesite'); msg.di('Poca magnesite: chiudi la mano dietro la schiena', 5); }
    if (!atl.attaccato) stacca();
  } else if (S.aria) {
    S.tAria += dt; S.vel.y = Math.max(-F.vmax, S.vel.y - F.g * dt); rig.p.addScaledVector(S.vel, dt); S.vel.x *= Math.exp(-dt * .5); S.vel.z *= Math.exp(-dt * .5); mondoCoord();
    for (const w of PARETI) { const D = distParete(w, testaW, b); if (D < .16) { rig.p.addScaledVector(b, .16 - D); mondoCoord(); } } b.copy(testaW); if (inArena(b.x)) { b.x = Math.min(ARENA.x1 - .3, Math.max(ARENA.x0 + .3, b.x)); b.z = Math.min(ARENA.zP - .4, Math.max(ARENA.z + .3, b.z)); } else { b.x = Math.min(SALA.x1 - .3, Math.max(SALA.x0 + .3, b.x)); b.z = Math.min(SALA.z1 - .4, Math.max(SALA.z0 + .3, b.z)); } rig.p.add(b.sub(testaW).setY(0)); mondoCoord();
    vig = S.vel.y < 0 ? Math.min(1, .35 + S.tAria) : .4; const pv = pavimentoY(testaW.x, testaW.z, rig.p.y);
    if (op.val('comfort') === 2 && S.vel.y < -1.2 && !S.dopo) dissolvi(() => { if (S.aria) { rig.p.y = pv; terra(.6); } });
    if (rig.p.y <= pv) terra(Math.min(1, -S.vel.y / 2.6));
  } else {
    atl.modo = 'terra'; const pv = pavimentoY(testaW.x, testaW.z, rig.p.y); rig.p.y += (pv + S.molla - rig.p.y) * (1 - Math.exp(-dt * 10)); S.molla *= Math.exp(-dt * 6);
    if (!S.menu) { const L = cammina(dt, 1.7 * Math.sqrt(S.sc)); vig = L * .55; distP += L * dt * 1.7; if (distP > .7) { distP = 0; audio.passo(); } const hs = saltoVicino(), su2 = hs && C[0].ok && C[1].ok && C[0].v.y > 1.5 && C[1].v.y > 1.5 && C[0].pw.y > testaW.y - .75 * S.sc; if (hs && (su2 || premuto(0, 4))) { const R = atl.percorsoTesta(hs, F.g, Math.max(1, testaW.y - rig.p.y)); S.corsa = { ...R, t: 0, k: 0, h: hs, da: testaW.clone() }; eventi.via(hs.blocco); for (const q of C) q.tieni = q.P; } else if (premuto(0, 4)) { S.cade = false; S.aria = true; S.terra = false; S.tAria = 0; S.vel.set(0, F.g * .32, 0); atl.modo = 'aria'; } } contieni(); atl.stanca(dt * passoGara()); if (atl.via !== null) atl.aTerra();
  }
  for (const k of C) k.pp.copy(k.pw);
  // corpo invisibile: serve per piedi, fatica e cambio vista
  atl.tempo += dt; if (atl.attaccato) { atl.modo = 'parete'; const w = atl.corpoAppeso(dt, false, testaW); if (w) piediPrima(dt, w); }
  vig += Math.min(.5, prima.distanceTo(rig.p) / Math.max(dt, .004) * .09); return vig;
}
S.molla = 0; S.piediGiu = false; S.base = null; const mv = V(), tg = V();
// In prima persona i piedi sono quelli di chi gioca: restano a terra finché non si tira su davvero, oppure finché da una partenza valida non passa alla presa dopo.
// Con una mano sola sulla parete, o in osservazione, abbassare un po' il braccio non basta per dire che si è staccato
function piediPrima(dt, w) {
  if (S.piediGiu) {
    const su = rig.p.y - pavimentoY(testaW.x, testaW.z, rig.p.y); if (S.base === null) S.base = Math.max(0, su);          // da dove si parte: conta solo quanto ci si alza da qui
    const alto = su - S.base, calmo = atl.via === null || (inGara() && gara.s.fase === 'osserva'), oltre = atl.via !== null && atl.H.some(h => h.presa && !h.blocco && !(h.presa.start && h.presa.blocco === atl.via));
    if (alto > (calmo ? .30 : .18) * S.sc || (oltre && !calmo)) { S.piediGiu = false; atl.staccaPiede(0, 1); atl.staccaPiede(1, 1); atl.tPiano = 0; }
  }
  if (S.piediGiu) atl.piediSotto(w); else atl.piediInParete(dt, w);
}
function contaYaw(dt) { const y = yawLocale() + rig.y; let d = y - S.yawTesta; d = Math.atan2(Math.sin(d), Math.cos(d)); S.yawTesta += Math.abs(d) > .7 ? d * (1 - Math.exp(-dt * 6)) : d * (1 - Math.exp(-dt * 1.5)); }
function stacca(vera = true) { // rilascio: lancio oppure caduta. vera = non l'ha chiesto il menu o il giudice
  S.cade = vera;
  const s = S.storia, n = s.length; S.vel.set(0, 0, 0); if (n > 1 && ora - s[n - 1][0] < .12) { const p = s[0], u = s[n - 1], t = Math.max(.02, u[0] - p[0]); S.vel.set(u[1] - p[1], u[2] - p[2], u[3] - p[3]).multiplyScalar(1 / t); } const v = S.vel.length(), due = Math.abs(C[0].tU - C[1].tU) < .22; if (v < .7) S.vel.multiplyScalar(.3); else S.vel.setLength(Math.min(due ? 4.5 : 3.7, v * ((due ? 1.18 : .98) + .22 * car.d.potenza / 100))); S.lancio = v < .7 ? 0 : ora; // lanci un po' facilitati: tirando con due mani si va più lontano
  const pv = pavimentoY(testaW.x, testaW.z, rig.p.y); if (rig.p.y <= pv + .04 && S.vel.y < .5) { S.terra = true; S.aria = false; atl.modo = 'terra'; atl.aTerra(); return; } S.aria = true; S.tAria = 0; atl.modo = 'aria'; if (atl.w && v < .7) S.vel.addScaledVector(atl.w.n, .3);
}
function terra(k) { S.mira = null; atl.vera = S.cade && S.tAria > .35 && !atl.fatto; rig.p.y = pavimentoY(testaW.x, testaW.z, rig.p.y); S.aria = false; S.terra = true; S.molla = op.val('comfort') === 2 ? 0 : -.1 * k; S.vel.set(0, 0, 0); eventi.atterra(S.tAria > .75 ? k : .1); atl.modo = 'terra'; atl.aTerra(); mondoCoord(); }

// mani virtuali in prima persona
const F1 = V(), P1 = V(), Pp = V(), Qp = new T.Quaternion();
function maniPrima(dt) {
  atl.polsiSuPrese(dt);
  for (let i = 0; i < 2; i++) { const H = atl.H[i], k = C[i]; if (H.presa) continue; H.forma = null; const bi = bil?.posa(i, F1, P1, Pp, S.sc); if (!bi) { F1.set(0, -1, 0).applyQuaternion(k.qw); P1.set(i ? -1 : 1, 0, 0).applyQuaternion(k.qw); Pp.copy(k.pw); } quatMano(F1, P1, Qp); Pp.addScaledVector(F1, -PALMO * S.sc); H.polso.copy(Pp); H.quat.copy(Qp); H.dita = null; atl.B[i].libero(atl.Tp, atl.spalla(i), Pp, null, dt, false, Qp); H.gomito.copy(atl.B[i].E); H.pieg += ((bi ? .92 : .15 + .75 * k.tr) - H.pieg) * Math.min(1, dt * 22); }
}
// direzione dell'avambraccio visibile: mai oltre il limite del polso
const fAv = V(), yAv = V(); function limAv(q2, f) { yAv.set(0, 1, 0).applyQuaternion(q2); const an = yAv.angleTo(f), mx = 1.05; return an > mx ? f.lerp(yAv, (an - mx) / an).normalize() : f; }
function aggMani(dt) { for (let i = 0; i < 2; i++) { const H = atl.H[i], M = mani[i], m = M.mesh, s = H.presa && S.vista === 'prima' ? 1 - Math.exp(-dt * 28) : 1; m.position.lerp(H.polso, s); m.quaternion.slerp(H.quat, s); if (H.presa && H.forza < .28) m.position.x += Math.sin(ora * 70 + i) * .0022 * (1 - H.forza * 3); M.forma(H.dita || H.forma, H.pieg, dt); fAv.subVectors(m.position, H.gomito); if (fAv.lengthSq() > 1e-6) M.avambraccio(limAv(m.quaternion, fAv.normalize())); if (Math.abs(M.gesso - H.gesso) > .045) { M.gesso = H.gesso; M.colora(PELLI[op.val('pelle')], 0, H.gesso); } } }

// ---------------------------------------------------------------- ALLENATORE
// al computer, in prima persona, si raggiungono solo le prese davanti a Pietro
const fuoriPortata = h => S.occhi && !h.salto && atl.modo === 'terra' && (atl.pos.y > 1.5 || Math.hypot(h.pos.x - atl.pos.x, h.pos.z - atl.pos.z) > 3.2);
function ordina(i, h) { if (!h) return; if (inGara()) { const no = gara.permette(h); if (no) return rifiuta(no); } if (fuoriPortata(h)) { rifiuta('lontana'); return; } const r = atl.ordina(i, h); if (r) rifiuta(r); else { audio.tic(); audio.parla(i ? 'mano_dx' : 'mano_sx'); vibra(i, .3, 30); } }
// due mani insieme: si arriva più lontano e si tengono anche le prese grandi e lisce. h2 = seconda presa, se le mani vanno in due posti. lati = h è per la sinistra e h2 per la destra
function ordinaDue(h, h2, lati) {
  if (!h) return; if (inGara()) for (const q of [h, h2]) { const no = q && gara.permette(q); if (no) return rifiuta(no); }
  if (atl.modo === 'terra' && !h.salto && !h2?.salto) { const B = BLOCCHI[h.blocco]; if (h.start && B) { ordina(0, B.lista[0]); ordina(1, B.lista[1]); } else if (h2 && h2 !== h) { const [x, y] = h.s <= h2.s ? [h, h2] : [h2, h]; ordina(0, x); ordina(1, y); } else ordina(1, h); return; }
  const r = atl.ordinaDue(h, undefined, h2, lati); if (r) rifiuta(r); else { audio.tic(); vibra(0, .4, 40); vibra(1, .4, 40); if (h2 && h2 !== h) S.nDue = (S.nDue || 0) + 1; }
}
// per questa presa serve un lancio? allora si aspetta un attimo il secondo tasto, per capire se si va con una mano o con due
const serveLancio = (i, h) => { if (atl.modo === 'terra') return !!h.salto; if (atl.modo !== 'parete' || !h.arena && !h.muro && !h.campus && h.blocco === null) return false; const Q = atl.portata(i, h); return !Q || Q.lancio; };
function ordinaPiede(i, h) { if (!h) return; if (inGara()) { const no = gara.permette(h, true); if (no) return rifiuta(no); } const r = atl.ordinaPiede(i, h); if (r) rifiuta(r); else { audio.tic(); audio.parla(i ? 'piede_dx' : 'piede_sx'); vibra(i, .3, 30); } }
const INSIEME = .24;          // entro quanto tempo due tasti premuti valgono come uno solo (secondi)
function allenatore(dt) {
  if (renderer.xr.isPresenting && !S.menu) {
    if (Math.abs(C[1].ax[0]) > .65) { if (!S.girato) { S.girato = true; ruota(-Math.sign(C[1].ax[0]) * op.val('rot') * Math.PI / 180); } } else if (Math.abs(C[1].ax[0]) < .3) S.girato = false;
    const L = cammina(dt, 1.9); S.vig = Math.max(S.vig, L * .5); if (premuto(0, 4)) gessoAtleta(); if (premuto(0, 5)) atl.cadi();
    for (let i = 0; i < 2; i++) { // un grilletto: una mano. I due grilletti insieme: due mani, sulla stessa presa o una per presa
      const r = raggi[i], z = raggi[1 - i].ul; r.h = C[i].ok && !r.s ? cercaPresa(C[i].ro, C[i].rd) : null;
      if (C[i].giu) { if (!r.h) audio.no(); else if (z && ora - z.t < INSIEME && (atl.modo === 'parete' || r.h.salto || z.h.salto)) { for (const q of raggi) q.att = q.ul = null; i ? ordinaDue(z.h, r.h, true) : ordinaDue(r.h, z.h, true); } else { r.ul = { h: r.h, t: ora }; if (atl.mossa || serveLancio(i, r.h)) r.att = r.ul; else ordina(i, r.h); } }
      if (C[i].piede) { if (r.h) ordinaPiede(i, r.h); else audio.no(); }
    }
    for (let i = 0; i < 2; i++) { const q = raggi[i].att; if (q && (ora - q.t > INSIEME || C[i].su)) { raggi[i].att = null; ordina(i, q.h); } }
  }
  if (!S.occhi && (renderer.xr.isPresenting || tasti.size)) { const pv = pavimentoY(testaW.x, testaW.z, rig.p.y); contieni(); rig.p.y += (pv - rig.p.y) * (1 - Math.exp(-dt * 10)); }
  if (S.menu || S.pausa) return; if (S.occhi && atl.modo === 'terra' && !atl.meta && !atl.att && !atl.gessoT && atl.w && atl.pos.y < 1.5 && !tasti.size) { const D = distParete(atl.w, a.copy(atl.pos).setY(atl.pos.y + 1.2), b); if (D < .85 && D > -.3) { atl.pos.addScaledVector(atl.w.n, Math.min(.9 * dt, .86 - D)); atl.libero.muove = true; } }
  if (atl.modo === 'parete') atl.stanca(dt, atl.mossa || atl.coda?.length ? 1 : .3);   /* mentre l'allenatore pensa, la fatica rallenta */ else if (atl.modo === 'terra') atl.stanca(dt * passoGara()); atl.regole(dt); atl.aggiornaAllenatore(dt, FIS());
}
function gessoAtleta() { if (atl.prendiGesso()) audio.tic(); }
const puntata = V(), tmpP = { polsi: [], caviglie: [], punte: [], qmani: [], gomiti: [], cer: [], ginocchia: [], gin: [] };
// ombre sotto le scarpe di tutti: atleta, comparse, giudice e avversario in gara
function ombreTerra() {
  omb.via(); if (corpi[op.val('atleta')].mesh.visible) omb.corpo(tmpP, pavimentoY(atl.bacino.x, atl.bacino.z, atl.pos.y), atl.D?.s || 1); for (const k of comparse) if (k.vis) omb.corpo(k.p, k.pos.y, 1, true); if (giu?.att && giu.vis) omb.corpo(giu.p, giu.pos.y, 1, true);
  const R = gara?.rivale; if (R?.attivo) omb.corpo(R.p, pavimentoY(R.atl.bacino.x, R.atl.bacino.z), R.atl.D?.s || 1, true); omb.fine();
}
function disegnaAtleta() { const k = corpi[op.val('atleta')]; if (!k.mesh.visible) return; tmpP.bacino = atl.bacino; tmpP.petto = atl.petto; tmpP.dx = atl.dx; tmpP.su = atl.su; tmpP.dxB = atl.dxB; tmpP.suB = atl.suB; tmpP.tors = atl.tors; tmpP.terra = atl.modo !== 'parete'; tmpP.w = atl.w; tmpP.spalle = atl.spalle; for (let i = 0; i < 2; i++) atl.spalle[i].copy(atl.B[i].S); tmpP.sguardo = atl.sguardo; for (let i = 0; i < 2; i++) { tmpP.polsi[i] = atl.H[i].polso; tmpP.caviglie[i] = atl.piedi[i].pos; tmpP.punte[i] = atl.piedi[i].punta; tmpP.qmani[i] = atl.H[i].quat; tmpP.gomiti[i] = atl.H[i].gomito; tmpP.cer[i] = atl.B[i].cer; tmpP.ginocchia[i] = atl.Gb[i].K; tmpP.gin[i] = atl.Gb[i].g; } atl.libera(tmpP, 1 / 72); k.posa(tmpP); const y = pavimentoY(atl.bacino.x, atl.bacino.z), h = atl.bacino.y - y; ombraA.position.set(atl.bacino.x, y + .008, atl.bacino.z); ombraA.scale.setScalar(1 + h * .35); ombraA.material.uniforms.o.value = Math.max(.12, .6 - h * .16); }
function disegnaSegni() { segni.forEach((m, i) => { const P = atl.piedi[i]; m.visible = S.vista === 'allenatore' && !!P.fisso && !!P.presa && !S.menu; if (m.visible) { m.position.copy(P.presa.pos).addScaledVector(P.presa.n, .05).addScaledVector(UP, -.11 - P.presa.r * .6); m.lookAt(testaW); } }); }
// lo schermo della parete a 40 gradi si usa puntandolo, in entrambe le viste
function toccaSchermo() {
  let z = -1, chi = null; for (let i = 0; i < 2; i++) { const r = raggi[i], k = C[i]; r.s = !S.menu && k.ok && !(S.vista === 'prima' && atl.attaccato) ? puntaSchermi(k.ro, k.rd) : null; if (!r.s) continue; if (r.s.zona >= 0) { z = r.s.zona; chi = r.s.di; } if (k.giu) { k.giu = k.Pg = k.tieni = false; k.tG = -9; if (r.s.di.premi(r.s)) { audio.tic(); vibra(i, .3, 30); } } const y = k.ax[1]; if (Math.abs(y) > .6) { if (ora - (k.tS || 0) > .28) { k.tS = ora; r.s.di.scorri(Math.sign(y)); } } }
  schermo.evidenzia(chi === schermo ? z : -1); gara?.tab.evidenzia(chi === gara?.tab ? z : -1);
}
// davanti al biliardino, dalla parte dei rossi
function vaiBiliardino() {
  if (inGara()) return rifiuta('in_gara'); chiudiMenu(); dissolvi(() => { fuoriArena(); terraSubito(); atl.att = null; precOk = false; const p = V(2.6, SOP.y, 13.2), t = V(2.6, 0, 12.3); if (S.occhi) { atl.pos.copy(p); mouse.y = verso(p, t); mouse.x = -.74; atl.libero.yaw = mouse.y; atl.assesta(); testaOcchi(1); return; } mettiTesta(p, verso(p, t), SOP.y); if (!renderer.xr.isPresenting) { mouse.y = verso(p, t); mouse.x = -.74; rig.y = 0; } else if (S.vista !== 'prima') { S.vista = 'prima'; applica('atleta'); mettiTesta(p, verso(p, t), SOP.y); } });
}
function accendi(b) { if (atl.attaccato) { msg.di('Prima scendi dalla parete'); return; } mondo.accendi(b); if (b) { audio.presa(); msg.di(`${b.nome}: prese accese sulla parete`, 3); } }
function vaiLuogo(q) {
  if (inGara()) return rifiuta('in_gara'); chiudiMenu(); dissolvi(() => { fuoriArena();
    atl.lascia(0); atl.lascia(1); atl.mossa = atl.coda = atl.meta = atl.gessoT = null; atl.modo = 'terra'; atl.aTerra(); atl.att = null; S.aria = false; S.vel.set(0, 0, 0); S.terra = true; precOk = false; const cam = q === 'campus', w = PARETI[cam ? 3 : 2], p = cam ? V(4.0, MAT_H, 5.75) : V(3.35, MAT_H, 2.95), t = cam ? V(6, 0, 5.75) : V(4.0, 0, 4.6);
    atl.w = w; atl.dir.copy(w.n); atl.pos.copy(cam ? V(4.55, MAT_H, 5.75) : V(3.6, MAT_H, 2.6)); if (S.occhi) { atl.pos.copy(p); atl.libero.yaw = mouse.y = verso(p, t); mouse.x = cam ? .12 : -.02; } atl.assesta(); if (S.occhi) testaOcchi(1); else if (S.vista === 'prima') mettiTesta(p, verso(p, t), MAT_H); else { const c1 = cam ? V(2.3, 0, 5.3) : V(1.9, 0, 2.2), t1 = cam ? V(5, 0, 5.7) : V(4.0, 0, 3.7); fuoriOstacoli(c1); mettiTesta(c1, verso(c1, t1), pavimentoY(c1.x, c1.z)); if (!renderer.xr.isPresenting) { mouse.y = verso(c1, t1); mouse.x = -.02; rig.y = 0; } } for (const H of atl.H) { H.forza = 1; H.gesso = Math.max(.7, H.gesso); }
    if (!cam) { audio.parla('muro_scegli', true); msg.di('Apri lo schermo e scegli un blocco', 4); }
  });
}
function dormi() { if (inGara()) return rifiuta('in_gara'); chiudiMenu(); dissolvi(() => { terraSubito(); if (atl.w && atl.pos.y < 1.5) { atl.pos.y = pavimentoY(atl.pos.x, atl.pos.z); atl.assesta(); } car.dormi(); for (const H of atl.H) { H.forza = 1; H.gesso = 1; } audio.parla('dormi', true); msg.di(`Buongiorno: giorno ${car.d.giorno}. Braccia fresche${car.stanco() ? `, stanchezza ${Math.round(car.d.stanchezza)} su 100` : ''}`, 5); }); }
// la manopola a portata di mano si segna come una presa
const manop = [0, 1].map(() => ({ pos: V(), n: V(), d: .064, r: .028 })); function anelloBil(r, i) { if (!(r >= 0)) return null; const m = manop[i]; bil.manopola(r, m.pos); m.n.set(0, 0, bil.campo.st[r].sq); return m; }
function disegnaRaggi() {
  const vr = renderer.xr.isPresenting; for (let i = 0; i < 2; i++) { const r = raggi[i], k = C[i], on = vr && k.ok && (S.menu || S.vista === 'allenatore' || !!r.s); r.l.visible = on; let L = 6; if (S.menu && on) { const h = pan.punta(k.ro, k.rd); L = h ? h.distance : 2; r.zona = h ? h.zona : -1; r.pt = h; r.an.visible = false; } else { const h = S.vista === 'allenatore' ? r.h : k.ok && op.val('aiuto') > .12 ? k.vic || anelloBil(bil?.h[i].vic ?? -1, i) : null; r.an.visible = !!h && !S.menu; if (r.s) L = r.s.distance; if (h) { if (on) L = h.pos.distanceTo(k.ro); r.an.position.copy(h.pos).addScaledVector(h.n, h.d + .01); r.an.quaternion.setFromUnitVectors(a.set(0, 0, 1), h.n); const io = S.vista === 'prima'; r.an.geometry = io ? anVic : anLon; r.an.material.opacity = io ? .8 : 1; r.an.scale.setScalar((h.rv || h.r) * (io ? 1.18 : 1.35) * (i ? 1 : io ? 1.07 : 1.12)); } } if (on) { r.l.position.copy(k.ro); r.l.quaternion.setFromUnitVectors(a.set(0, 0, -1), k.rd); r.l.scale.setScalar(L); } }
  if (S.menu) { const z = raggi[1].zona >= 0 ? raggi[1].zona : raggi[0].zona; pan.evidenzia(z ?? -1); for (let i = 0; i < 2; i++) if (C[i].giu && raggi[i].zona >= 0) { audio.tic(); vibra(i, .3, 30); C[i].giu = C[i].Pg = C[i].tieni = false; pan.zone[raggi[i].zona].fn(raggi[i].pt || {}); break; } }
}

// ---------------------------------------------------------------- GIOCO AL COMPUTER (mouse e tastiera, due viste)
const mouse = { x: .12, y: Math.PI / 2, giu: null, mosso: 0, nx: 0, ny: 0 }, tasti = new Set(), dom = renderer.domElement, corpoP = document.body; dom.addEventListener('contextmenu', e => e.preventDefault());
const FOV = () => S.occhi ? 78 : 62, rayM = new T.Raycaster(), giocaPC = () => corpoP.classList.contains('gioca') && S.pronto && !renderer.xr.isPresenting;
const finestra = () => $('cruscotto').open || $('carriera').open, inPausa = () => giocaPC() && (finestra() || (S.occhi && !S.senzaLucchetto && !S.lucchetto));
// il mouse resta "dentro" il gioco finché non premi Esc; se il browser non lo permette si trascina per guardare
function blocca(forza) {
  if (!(S.occhi || forza) || S.lucchetto || S.senzaLucchetto || renderer.xr.isPresenting) return; const no = () => { if (!S.lucchettoOk) { S.senzaLucchetto = true; statoPC(); } };
  if (!dom.requestPointerLock || mouse.tocco) return no(); try { dom.requestPointerLock()?.catch?.(no); } catch { no(); }
}
function sblocca() { if (document.pointerLockElement) document.exitPointerLock(); }
document.addEventListener('pointerlockerror', () => { if (!S.lucchettoOk) { S.senzaLucchetto = true; statoPC(); } });
document.addEventListener('pointerlockchange', () => { S.lucchetto = document.pointerLockElement === dom; if (S.lucchetto) { S.lucchettoOk = true; S.senzaLucchetto = false; mouse.nx = mouse.ny = 0; mouse.giu = null; } else { tasti.clear(); bil?.su(); annulla1(); } statoPC(); });
function statoPC() {
  corpoP.classList.toggle('occhi', S.occhi); corpoP.classList.toggle('dentro', S.occhi && S.lucchetto); corpoP.classList.toggle('trascina', S.occhi && S.senzaLucchetto); $('bVista').textContent = S.occhi ? 'Vista allenatore' : 'Prima persona';
}
// testa dell'atleta: la camera la segue, lo sguardo resta quello del mouse
function testaOcchi(k) {
  const e = atl.D.s; atl.testa(a); if (atl.modo === 'parete' && atl.w) a.addScaledVector(atl.w.n, .06 + .14 * e), a.y += .05 * e; else a.x -= Math.sin(mouse.y) * .07 * e, a.z -= Math.cos(mouse.y) * .07 * e; for (const w of PARETI) { const D = distParete(w, a, b); if (D < .15) a.addScaledVector(b, .15 - D); }
  a.y -= 1.65; k >= 1 || rig.p.distanceTo(a) > 1.5 ? rig.p.copy(a) : rig.p.lerp(a, k); rig.y = 0;
}
function occhiPC(si, subito) {
  const f = () => {
    S.occhi = si; precOk = false; atl.libero = si ? { yaw: mouse.y, muove: false } : null; camera.fov = FOV(); camera.updateProjectionMatrix();
    if (si) { if (atl.modo !== 'parete' && atl.w && atl.pos.y < 1.5) { mouse.y = Math.atan2(atl.dir.x, atl.dir.z); mouse.x = .12; } else if (atl.modo === 'parete' && atl.w) { mouse.y = Math.atan2(atl.w.n.x, atl.w.n.z); mouse.x = .2; } atl.libero.yaw = mouse.y; testaOcchi(1); }
    else { sblocca(); if (atl.pos.y > 1.5 && atl.modo === 'terra') { atl.modo = 'terra'; posaBlocco(0); } posizionaAllenatore(); }
    applica('atleta'); statoPC(); if (!subito) msg.di(si ? 'Tasto sinistro: mano sinistra. Tasto destro: mano destra' : 'Vista allenatore: scegli che cosa muovere e clicca una presa', 5);
  };
  subito ? f() : dissolvi(f); if (si && !subito) blocca(true);
}
const puntaMouse = e => { if (S.lucchetto) { mouse.nx = mouse.ny = 0; return; } mouse.nx = e.clientX / innerWidth * 2 - 1; mouse.ny = 1 - e.clientY / innerHeight * 2; };
const guarda = (e, k) => { mouse.y -= e.movementX * k; mouse.x = Math.min(1.45, Math.max(-1.35, mouse.x - e.movementY * k)); };
function raggioMouse() { rayM.setFromCamera({ x: mouse.nx, y: mouse.ny }, camera); return rayM.ray; }
const presaMouse = () => { const r = raggioMouse(); return cercaPresa(r.origin, r.direction); };
function comanda(i, piede) { const r = raggioMouse(), sc = !atl.attaccato || !S.occhi ? puntaSchermi(r.origin, r.direction) : null; if (sc) { if (sc.di.premi(sc)) audio.tic(); return; } const h = presaMouse(); if (!h) return; (piede ? ordinaPiede : ordina)(i, h); }
// Al computer si preme su una presa e si rilascia: ci va quella mano. Se intanto si preme anche l'altro tasto partono tutte e due insieme: sulla stessa presa,
// oppure una per presa, tenendo premuto il primo tasto mentre ci si sposta sulla seconda. Vale per i tasti del mouse e per Q ed E
let prima1 = null, detto1 = 0; const annulla1 = () => { clearTimeout(prima1?.k); prima1 = null; };
function premiMano(i) {
  const q = prima1, r = raggioMouse(); if (!q && (!atl.attaccato || !S.occhi) && puntaSchermi(r.origin, r.direction)) return comanda(i); const h = presaMouse();
  if (q && q.i !== i) { annulla1(); if (q.i === 9) mouse.fatto = true; return !h || h === q.h ? ordinaDue(q.h) : i ? ordinaDue(q.h, h, true) : ordinaDue(h, q.h, true); } if (h && !q) prima1 = { i, h, t: performance.now() };
}
function lasciaMano(i) {
  const q = prima1; if (!q || q.i !== i || q.su) return; const t = performance.now() - q.t; if (t > 350 && presaMouse() !== q.h) return annulla1();          // si è spostato e poi ha lasciato: ci ha ripensato
  const vai = () => { if (prima1 === q) { prima1 = null; ordina(i, q.h); } }; if (t < 170 && serveLancio(i, q.h)) { q.su = true; q.k = setTimeout(vai, 170 - t); } else vai();
}
const bilGiu = e => { if (!bil || !giocaPC() || S.pausa && S.lucchetto) return false; const r = raggioMouse(); return bil.giu(e.button, r.origin, r.direction); };
dom.addEventListener('pointerdown', e => {
  if (S.tel) return; audio.avvia(); mouse.tocco = e.pointerType === 'touch'; if (S.occhi && !S.senzaLucchetto && !S.lucchetto && !renderer.xr.isPresenting) { blocca(); return; }
  if (S.lucchetto) { if (bilGiu(e)) return; if (e.button < 2 || e.button === 2) e.shiftKey ? comanda(e.button === 2 ? 1 : 0, true) : premiMano(e.button === 2 ? 1 : 0); return; } puntaMouse(e); dom.setPointerCapture(e.pointerId); if (bilGiu(e)) return; mouse.giu = e.button; mouse.mosso = 0; mouse.fatto = false;
  mouse.h = !S.occhi && !mouse.tocco && !e.shiftKey && atl.modo === 'parete' && arto[0] === 'm' ? presaMouse() : null; if (mouse.h) prima1 = { i: 9, h: mouse.h, t: performance.now() }; });          // dalla vista allenatore chi preme su una presa la sceglie, chi preme altrove gira la vista
// con il mouse bloccato il secondo tasto, premuto insieme al primo, arriva solo come mousedown
dom.addEventListener('mousedown', e => { if (S.tel || bil?.pc) return; if (S.lucchetto && e.buttons !== 1 && e.buttons !== 2 && e.buttons !== 4) e.shiftKey ? comanda(e.button === 2 ? 1 : 0, true) : premiMano(e.button === 2 ? 1 : 0); else if (!S.lucchetto && e.buttons === 3 && mouse.giu !== null && !mouse.fatto) { puntaMouse(e); const h = presaMouse(), h1 = mouse.h || h; mouse.fatto = true; annulla1(); if (h1) ordinaDue(h1, h && h !== h1 ? h : undefined); } });
addEventListener('mouseup', e => { if (S.lucchetto && !S.tel && e.button !== 1) lasciaMano(e.button === 2 ? 1 : 0); });
dom.addEventListener('pointermove', e => {
  if (S.tel) return; mouse.tocco = e.pointerType === 'touch'; if (bil?.pc) { if (Math.abs(e.movementX) < 400 && Math.abs(e.movementY) < 400) bil.muovi(e.movementX, e.movementY); return; } if (S.lucchetto) { if (Math.abs(e.movementX) < 400 && Math.abs(e.movementY) < 400) guarda(e, .0022); return; } puntaMouse(e);
  if (mouse.giu !== null) { mouse.mosso += Math.abs(e.movementX) + Math.abs(e.movementY); if (mouse.mosso > 6 && !mouse.h) guarda(e, S.occhi ? -.0042 : -.0035); } });
dom.addEventListener('pointerup', e => { if (S.tel) return; if (bil?.pc) { bil.su(); mouse.giu = null; return; } if (S.lucchetto) return; puntaMouse(e); if (prima1?.i === 9) annulla1(); if (mouse.giu !== null && !mouse.fatto && (mouse.mosso <= 6 || (mouse.h && presaMouse() === mouse.h)) && S.pronto && !renderer.xr.isPresenting) { const [parte, lato] = arto.split('_'), i = mouse.giu === 2 ? 1 : +lato; comanda(i, e.shiftKey || parte === 'piede'); } mouse.giu = mouse.h = null; mouse.fatto = false; });
dom.addEventListener('pointercancel', () => { mouse.giu = mouse.h = null; mouse.fatto = false; annulla1(); });
dom.addEventListener('wheel', e => { if (!giocaPC()) return; e.preventDefault(); const r = raggioMouse(); if (schermo.punta(r.origin, r.direction)) schermo.scorri(Math.sign(e.deltaY)); }, { passive: false });
addEventListener('keydown', e => {
  if (!giocaPC() || finestra() || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('select,input')) return; const k = e.key.toLowerCase(); if (e.target.closest?.('button') && (k === ' ' || k === 'enter' || k === 'tab')) return;
  if ('wasd'.includes(k) || k.startsWith('arrow')) { tasti.add(k); if (k.startsWith('arrow')) e.preventDefault(); return; } if (e.repeat) return; if (S.pausa && !'vb12345678'.includes(k)) return;
  if (k === 'q') premiMano(0); else if (k === 'e') premiMano(1); else if (k === 'z') comanda(0, true); else if (k === 'c') comanda(1, true); else if (k === 'x') gessoAtleta(); else if (k === 'y' || k === ' ') { e.preventDefault(); atl.cadi(); } else if (k === 'n') { if (inGara()) gara.avanti(); } else if (k === 'b') apriMenu(); else if (k === 'v') cambiaVista(); else if (k === 'p') cambiaPiedi(); else if ('12'.includes(k) && inGara() && gara.s?.fase === 'intro') { gara.scegli(+k - 1); audio.tic(); } else if ('12345678'.includes(k)) { vaiBlocco(+k - 1); blocca(); }
});
addEventListener('keyup', e => { const k = e.key.toLowerCase(); tasti.delete(k); if (k === 'q' || k === 'e') lasciaMano(k === 'e' ? 1 : 0); }); addEventListener('blur', () => { tasti.clear(); annulla1(); });
// tenuta e magnesite delle due mani, solo in prima persona
let hudT = 0; const hud = [0, 1].map(i => [$('ten' + i), $('mag' + i)]);
function pcHud() { if (!S.occhi || ora - hudT < .08) return; hudT = ora; atl.H.forEach((H, i) => { const [t, m] = hud[i]; t.style.transform = `scaleX(${H.forza.toFixed(3)})`; t.style.background = `hsl(${H.forza * 130},78%,46%)`; m.style.transform = `scaleX(${H.gesso.toFixed(3)})`; }); }
$('bFrasi').onclick = () => { audio.avvia(); op.metti('frasi', frasi.accese ? 0 : 1); };
// piedi: da soli oppure decisi da chi gioca
function cambiaPiedi() { const n = op.val('piedi') ? 0 : 1; op.metti('piedi', n); audio.tic(); msg.di(n ? 'L’allenatore sei tu: Maiusc + clic sull’appoggio, oppure Z e C' : 'I piedi si sistemano da soli', 5); }
$('bPiedi').onclick = cambiaPiedi;
let arto = 'mano_0'; const arti = document.querySelectorAll('[data-arto]'); arti.forEach(x => x.onclick = () => { arto = x.dataset.arto; arti.forEach(y => y.setAttribute('aria-pressed', x === y)); });
$('bGesso').onclick = () => gessoAtleta(); $('bScendi').onclick = () => atl.cadi(); $('bMenu').onclick = apriMenu; $('bSop').onclick = vaiSoppalco; $('bGara').onclick = () => { sblocca(); $('cruscotto').showModal(); $('opzioni').querySelector('.secGara').scrollIntoView(); }; $('bAvanti').onclick = () => gara?.avanti(); $('bMuro').onclick = () => vaiLuogo('muro'); $('bCampus').onclick = () => vaiLuogo('campus'); $('bBil').onclick = vaiBiliardino; $('bCarr').onclick = () => { sblocca(); $('carriera').showModal(); }; $('chiudiC').onclick = () => $('carriera').close(); $('apriCarr').onclick = () => $('carriera').showModal(); carrieraWeb($('carriera'), car, op, azGara.dormi, t => importaFile(t), () => gio.nome); $('chiudi').onclick = () => $('cruscotto').close(); $('apriOpz').onclick = () => $('cruscotto').showModal(); ALLESTIMENTI.forEach((x, i) => $('allest').add(new Option(`${i + 1} · ${x.nome}`, i))); $('allest').onchange = e => { audio.avvia(); op.metti('allest', +e.target.value); e.target.blur(); };
$('prova').onclick = () => TOCCO ? altrove('pc') : conChi(partiPC); const partiPC = () => { audio.avvia(); corpoP.classList.add('gioca'); occhiPC(true, true); statoPC(); posaBlocco(0); blocca(); audio.parla('pc', true); msg.di('Clicca le prese PARTENZA: sinistro mano sinistra, destro mano destra', 8); };
$('torna').onclick = () => { sblocca(); corpoP.classList.remove('gioca'); tasti.clear(); conto.aggiorna(); }; $('bVista').onclick = cambiaVista;
// dopo un comando della barra il mouse torna nel gioco
$('barra').addEventListener('click', e => { const x = e.target.closest('button'); if (!x) return; x.blur(); if (!['bMenu', 'bCarr', 'torna', 'bVista', 'bGara'].includes(x.id)) blocca(); });
const q1su = () => prima1.su || performance.now() - prima1.t < 130;          // un clic svelto non accende l'anello
function pcCamera(dt) {
  if (S.tel && tel.modo !== 'giro') { tel.camera(dt); rigG.position.copy(rig.p); rigG.rotation.y = 0; rigG.updateMatrixWorld(true); raggi[0].an.visible = raggi[1].an.visible = false; return; }
  camera.rotation.set(mouse.x, mouse.y, 0, 'YXZ'); const t = (x, y) => tasti.has(x) || tasti.has(y) ? 1 : 0, v = S.tel ? tel.cammina(dt) : V(t('d', 'arrowright') - t('a', 'arrowleft'), 0, t('s', 'arrowdown') - t('w', 'arrowup')), va = v.lengthSq() > 0; if (va) { if (!S.tel) v.normalize(); v.applyAxisAngle(UP, mouse.y); }
  testaL.set(0, 1.65, 0); testaQ.copy(camera.quaternion); camera.position.copy(testaL); rig.y = 0;
  if (S.occhi) {
    const L = atl.libero, puo = va && !S.pausa && !S.dopo && atl.modo === 'terra' && !atl.att && !atl.gessoT; L.yaw = mouse.y; L.muove = puo;
    if (puo) { atl.meta = atl.coda = null; const y = rig.p.y, x = rig.p.x, z = rig.p.z; rig.p.copy(atl.pos).addScaledVector(v, dt * (S.tel ? 2.3 : 1.7)); contieni(); atl.pos.x = testaW.x; atl.pos.z = testaW.z; rig.p.set(x, y, z); }
  } else if (va && !S.pausa) rig.p.addScaledVector(v, dt * 2.4);
  rigG.position.copy(rig.p); rigG.rotation.y = 0; rigG.updateMatrixWorld(true);
  const attivo = giocaPC() && !mouse.tocco && !S.pausa, ry = attivo ? raggioMouse() : null, sc = ry && !(S.occhi && atl.attaccato) ? puntaSchermi(ry.origin, ry.direction) : null, h = ry && !sc ? cercaPresa(ry.origin, ry.direction) : null, r = raggi[0]; for (const k of [schermo, gara?.tab]) k?.evidenzia(sc?.di === k ? sc.zona : -1);
  { const q = attivo && prima1 && !q1su() ? prima1 : null, z = raggi[1].an; z.visible = !!q; if (q) { z.position.copy(q.h.pos).addScaledVector(q.h.n, q.h.d + .012); z.quaternion.setFromUnitVectors(a.set(0, 0, 1), q.h.n); z.scale.setScalar((q.h.rv || q.h.r) * (1.75 + .15 * Math.sin(ora * 9))); if (performance.now() - q.t > 550 && detto1 < 2 && !q.detto) { q.detto = true; detto1++; msg.di('Prima presa scelta. Spostati sulla seconda e premi l’altro tasto: le mani partono insieme', 4); } } }
  const mb = attivo && bil && !bil.pc && !h && !sc ? bil.punta(ry.origin, ry.direction) : -1; if (mb >= 0) { r.an.visible = true; bil.manopola(mb, r.an.position); r.an.position.z += bil.campo.st[mb].sq * .075; r.an.quaternion.identity(); r.an.scale.setScalar(.034); return; }
  r.an.visible = !!h; if (h) { r.an.position.copy(h.pos).addScaledVector(h.n, h.d + .01); r.an.quaternion.setFromUnitVectors(a.set(0, 0, 1), h.n); r.an.scale.setScalar((h.rv || h.r) * 1.4); }
}

// al computer la mano destra va sulla manopola
function manoStecca(dt) { const H = atl.H[1], e = atl.D.s, l = bil.pc.l; if (atl.attaccato) return; bil.impugna(bil.pc.r, 1, bil.pc.phi, F1, P1, Pp, e); quatMano(F1, P1, H.quat); H.polso.copy(Pp).addScaledVector(F1, -PALMO * e); H.gomito.copy(H.polso).add(a.set(.10 * l, .16, .19 * l)); H.forma = null; H.dita = null; H.pieg = .92; }

// ---------------------------------------------------------------- CICLO
let tPrec = 0;
function ciclo(t, frame) {
  if (S.tel && t - tPrec < 11) return;          // telefoni a 120 Hz: bastano 60 immagini al secondo, la batteria ringrazia
  const dt = Math.min(.05, Math.max(.001, (t - tPrec) / 1000)); tPrec = t; ora = t / 1000; if (!S.pronto) { renderer.render(scene, camera); return; } passo(dt, frame);
}
// chi gira la palestra dal telefono arriva in p, girato di yaw
function porta(p, yaw, su = 0) { precOk = false; terraSubito(); atl.pos.copy(p); atl.libero.yaw = mouse.y = yaw; mouse.x = su; atl.dir.set(Math.sin(yaw), 0, Math.cos(yaw)); atl.assesta(); testaOcchi(1); mondoCoord(); }
// pagina iniziale: l'inquadratura si sposta e Pietro resta nella parte libera dal pannello
let casaK = '-';
function casa(vr) {
  const on = !vr && !S.tel && !corpoP.classList.contains('gioca'), W = innerWidth, H = innerHeight, k = on ? `${W}x${H}` : ''; if (k === casaK) return; casaK = k; if (!on) { camera.clearViewOffset(); return; }
  if (TOCCO) { const y = $('intro').querySelector('h1').getBoundingClientRect().bottom + 14, z = Math.min(1.5, Math.max(1, .42 * H / Math.max(60, $('telefono').getBoundingClientRect().top - 8 - y))); camera.setViewOffset(W, H, (1 - z) / 2 * W, .257 * H - y * z, W * z, H * z); }
  else { const w = $('intro').offsetWidth; camera.setViewOffset(W, H, w < W * .8 ? -w / 2 : 0, 0, W, H); }
}
function passo(dt, frame) {
  const vr = renderer.xr.isPresenting; S.vig *= Math.exp(-dt * 7); S.pausa = !vr && (S.tel ? tel.pausa : inPausa()); if (vr) { leggi(frame); if (S.tVera < 25) { S.tVera += dt; const v = Math.min(2.2, testaL.y + .115); if (v > S.vera + .02 && S.terra && S.vista === 'prima') { S.vera = v; statura(op.val('atleta')); } } } else pcCamera(dt); casa(vr); mondoCoord();
  if (vr) toccaSchermo(); if (vr) { if (premuto(1, 4) && !S.menu) cambiaVista(); if (premuto(1, 5)) S.menu ? chiudiMenu() : apriMenu(); if (inGara() && !S.menu && S.vista === 'prima' && premuto(0, 5)) gara.avanti(); }
  if (S.dopo) { S.buio = Math.min(1, S.buio + dt / .18); if (S.buio >= 1) { const f = S.dopo; S.dopo = null; f(); mondoCoord(); } } else S.buio = Math.max(0, S.buio - dt / .28);
  if (S.vista === 'prima') { const v = primaPersona(dt); S.vig = Math.max(S.vig, v); maniPrima(dt); } else allenatore(dt); if (S.tel) tel.aggiorna(dt); if (bil) { bil.aggiorna(dt, S.tel ? tel.testa() : testaW, !(S.menu || S.pausa || S.buio > .6) && (S.vista === 'prima' || !vr)); if (bil.pc && S.occhi) manoStecca(dt); }
  if (S.occhi) { testaOcchi(1 - Math.exp(-dt * 18)); mondoCoord(); }
  if (!vr) pcHud(); lez.aggiorna(dt);
  if (vr) disegnaRaggi(); disegnaSegni();
  sgu.set(0, 0, -1).applyQuaternion(renderer.xr.isPresenting ? q.copy(qy).multiply(testaQ) : camera.quaternion); if (!renderer.xr.isPresenting) sgu.applyQuaternion(rigG.quaternion); if (!S.tel || tel.modo === 'giro') for (const k of comparse) k.aggiorna(dt, testaW, ora, saluta, sgu); aggMani(dt); if (atl.modo === 'parete') { car.stimola(atl.H[0].presa?.campus ? .05 * dt : 0, 0, .03 * dt); } car.aggiorna(dt); atl.potenza = (mondo.arena.attiva && !BLOCCHI[0]?.dati?.forza ? car.mondo : car.d).potenza / 100; if (gara) { gara.aggiorna(dt, S.menu || S.pausa || S.buio > .6); if (giu?.att) giu.aggiorna(dt, atl.petto, ora, () => 0); } if (!S.menu && !S.pausa && !S.tel && !inGara()) prep.aggiorna(dt, testaW); schermo.aggiorna(); mondo.arena.aggiorna(dt); disegnaAtleta(); ombraA.visible = S.vista === 'allenatore' && atl.pos.y < 2; ombreTerra(); aggMis(dt); nuv.agg(dt); msg.agg(dt);
  const co = op.val('comfort'); velo.material.uniforms.v.value = vr ? Math.min(1, S.vig) * [.25, .8, 1][co] : 0; velo.material.uniforms.n.value = S.buio; velo.visible = S.buio > .001 || velo.material.uniforms.v.value > .03;
  rigG.position.copy(rig.p); rigG.rotation.y = rig.y; rigG.scale.setScalar(S.sc); S.fpsN++; S.fpsT += dt; if (S.fpsT > .5) { S.fps = Math.round(S.fpsN / S.fpsT); if (fpsP.m.visible) fpsP.scrivi(`${S.fps} fps`); S.fpsN = S.fpsT = 0; }
  if (!S.tel || tel.disegnare()) renderer.render(scene, camera);
}

// ---------------------------------------------------------------- INGRESSO IN VR
let sess = null;
async function entra() {
  try {
    if (S.occhi) occhiPC(false, true); audio.avvia(); renderer.xr.setFramebufferScaleFactor(op.val('ris')); sess = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'] }); sess.addEventListener('end', fineVR); await renderer.xr.setSession(sess); S.ris = op.val('ris'); applica();
    S.vera = 0; S.tVera = 0; let n = 0; const att = () => { if (n++ < 12) return setTimeout(att, 50); S.vera = Math.min(2.2, Math.max(1, testaL.y + .115)); S.vista = 'prima'; const B = BLOCCHI[0], w = PARETI[B.w]; atl.lascia(0); atl.lascia(1); atl.modo = 'terra'; atl.w = w; atl.aTerra(); S.aria = false; const p = V().copy(B.punto).addScaledVector(w.n, 1.5); mettiTesta(p, verso(V().copy(p).add(w.n), p), pavimentoY(p.x, p.z)); applica('atleta'); audio.parla('benvenuto', true); msg.di('Afferra le due prese PARTENZA e tieni premuto: grilletto o pulsante laterale', 7); }; att();
  } catch (e) { $('stato').textContent = `Non riesco ad avviare la VR (${e.message}). Ricarica la pagina e riprova.`; }
}
function fineVR() { conto.aggiorna(); bil?.lascia(); S.menu = false; pan.chiudi(); S.vista = 'allenatore'; for (const r of raggi) r.l.visible = r.an.visible = false; msg.m.visible = false; rig.y = 0; S.sc = 1; rigG.scale.setScalar(1); atl.mossa = atl.coda = null; if (S.aria) { S.aria = false; atl.modo = 'terra'; } else if (!atl.attaccato) atl.modo = 'terra'; atl.assesta(); posizionaAllenatore(); applica('atleta'); velo.visible = false; document.body.classList.remove('gioca'); }
// chi gioca: la prima volta si chiede nome e uomo o donna, poi si cambia dal tasto «Giocatore»
const importaFile = t => { const s = JSON.parse(t); if (!s || s.v !== 1) throw new Error('file non riconosciuto'); return gio.accogli(s.chi, () => car.importa(t)); };
const finG = finestraGiocatori($('finGioc'), gio, () => inGara() ? 'Prima esci dalla gara' : ''), conChi = f => gio.noto ? f() : finG.apri(f), nomi = () => { document.querySelectorAll('.nomeG').forEach(e => e.textContent = gio.nome); $('chiT').textContent = gio.noto ? `come ${gio.nome}` : ''; if (S.tel) tel.disegna(); };
gio.asc.push(nomi); nomi(); conto.avvia($('totMondo'), () => gio.saliti()); $('giocatore').onclick = () => finG.apri(); $('cambiaG').onclick = () => { $('carriera').close(); finG.apri(); };
// come si gioca: la lezione adatta a questo dispositivo
const lez = new Lezione($('lezione'), { S, mouse, testaW, get atl() { return atl; }, get tel() { return tel; }, get nome() { return gio.nome; }, vr: () => renderer.xr.isPresenting, pc: () => corpoP.classList.contains('gioca'), finestra: () => $('cruscotto').open, ferma: () => S.menu || (S.tel ? tel.pausa || !tel.s.foglio.hidden || tel.modo === 'menu' || !tel.s.gira.hidden : finestra()), di: (t, s) => msg.di(t, s), bravo: () => gio.donna ? 'Brava!' : 'Bravo!', suona: () => audio.zona(), due: () => S.tel ? tel.nDue : S.nDue || 0, coppie: () => { const B = BLOCCHI[atl.via ?? 0]; return atl.haCoppie(S.tel ? tel.M : B ? B.lista.slice(0, B.mani) : []); }, davanti: () => dissolvi(() => { terraSubito(); posaBlocco(0); }), finita: () => applica() });
$('imparo').onclick = () => conChi(() => { audio.avvia(); if (TOCCO) { tel.entra(true); lez.avvia('tel', .8); } else if (VISORE) { op.metti('allest', 0); entra().then(() => lez.avvia('vr', 6)); } else { op.metti('allest', 0); partiPC(); msg.via(); lez.avvia('pc', .6); } });
$('entra').onclick = () => TOCCO ? altrove('vr') : conChi(entra);
// il tasto del telefono: sul telefono si gioca, sul computer mostra il codice da inquadrare
let invito = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); invito = e; if (tel) tel.invito = e; });
const finestraTel = $('finTel'), codiceTel = () => { const c = $('conCarr').checked ? car.codice() : ''; disegnaQR($('qr'), indirizzo(c), c ? 5 : 8); $('indTel').textContent = indirizzo('').replace(/^https?:\/\//, ''); };
if (TOCCO) { document.body.classList.add('tocco'); $('apriCarr').addEventListener('click', e => { if (!tel) return; e.stopImmediatePropagation(); $('carriera').close?.(); conChi(() => { tel.entra(); tel.a_scheda({ k: 'pietro' }); }); }, true); }
$('telefono').onclick = () => { if (TOCCO) return conChi(() => tel?.entra()); codiceTel(); finestraTel.showModal(); }; $('conCarr').onchange = codiceTel; $('chiudiTel').onclick = () => finestraTel.close();
function altrove(q) { $('altTit').textContent = q === 'vr' ? 'Per il visore' : 'Per il computer'; $('altTesto').textContent = q === 'vr' ? 'Apri questa pagina dal browser del Meta Quest 3 e premi «Entra in VR».' : 'Apri questa pagina da un computer con Chrome, Edge o Firefox e premi «Gioca dal PC».'; $('altInd').textContent = indirizzo('').replace(/^https?:\/\//, ''); $('finAltro').showModal(); }
$('chiudiAlt').onclick = () => $('finAltro').close();
arrivo(car, (n, fatto) => {
  const c = n.chi, nome = pulisciNome(c?.[0]) || gio.nome, r = x => Math.round((x.dita + x.potenza + x.resistenza) / 3), d = car.d, j = gio.trova(nome), nuovo = gio.vergine || j < 0; $('arrTit').textContent = nuovo ? `Vuoi aggiungere ${nome}?` : `Vuoi aggiornare ${nome}?`;
  $('arrTesto').textContent = nuovo ? `Il codice porta la carriera di ${nome}: giorno ${n.giorno}, forza media ${r(n)}.` : `Il codice porta giorno ${n.giorno} e forza media ${r(n)}. Qui ${nome} è${j === gio.i ? ` al giorno ${d.giorno}, forza media ${r(d)}` : `: ${gio.riassunto(j).split(' · ').slice(1).join(', ')}`}. Se prendi quella del codice, questa si perde.`;
  $('arrSi').textContent = nuovo ? 'Aggiungi e gioca' : 'Usa quella del codice'; $('arrNo').textContent = nuovo ? 'No, grazie' : 'Tengo la mia'; $('arrSi').onclick = () => { $('finArrivo').close(); fatto(m => gio.accogli(c || [nome, gio.donna], m)); }; $('arrNo').onclick = () => { $('finArrivo').close(); fatto(null); }; $('finArrivo').showModal();
});
addEventListener('resize', () => { if (renderer.xr.isPresenting) return; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

(async () => {
  const av = async s => { $('stato').textContent = s + '…'; await new Promise(r => setTimeout(r, 20)); };
  try {
    await av('Carico la sala'); await LOGO.pronto; mondo = await creaMondo(scene, renderer, av); mondo.arena = new Arena(mondo, scene); mondo.arena.alSmonta = () => { if (S.minH) { S.minH = 0; statura(op.val('atleta')); } audio.folla(false); arenaSu = false; $('bPalestra').hidden = true; $('allest').closest('.gruppo').hidden = false; }; mondo.allestisci(op.val('allest')); pulsantiBlocchi(); await av('Preparo l’atleta'); mani = [new Mano(0), new Mano(1)]; corpi = [new Corpo(false), new Corpo(true)]; mani.forEach(m => { m.colora(PELLI[1], 0, .3); scene.add(m.mesh); }); corpi.forEach(k => scene.add(...k.parti));
    comparse = [new Comparsa(scene, { id: 'barista', pos: V(5.5, SOP.y, 12.3), yaw0: -Math.PI / 2, giro: .7, raggio: 2.9, banco: true, bicchiere: true, donna: false, pelle: 1, maglia: '#2c4a3b', aspetto: { capelli: '#1c1614', passo: .018, volto: .0084 } }), new Comparsa(scene, { id: 'ingresso', pos: V(5.20, SOP.y, 15.88), yaw0: -Math.PI / 2, giro: .45, raggio: 3.2, banco: .885, donna: true, pelle: 0, maglia: '#ece7dc', aspetto: { capelli: '#6a4326', lunghi: true, pantaloni: '#31507e', passo: .0155, volto: .0078, braccia: .80, polso: .80 } })];
    const mister = new Comparsa(scene, { id: 'mister', pos: V(4.75, 0, 6.98), yaw0: Math.PI, giro: 1.1, raggio: 0, donna: false, pelle: 0, maglia: '#b3262a', aspetto: { capelli: '#5a4c40', passo: .018, volto: .0088 } }); comparse.push(mister); bil = new Biliardino(scene, mondo.bil, { audio, op, vibra, di: (t, s) => msg.di(t, s), vr: () => renderer.xr.isPresenting, vicino: v => { $('aiuto').textContent = v ? 'Tieni premuto e muovi il mouse · Sinistro: stecca puntata · Destro: la più vicina alla pallina · WASD: cammina · Esc: menu' : AIUTO_PC; } });
    schermo = new Schermo40(scene, car, { accendi, accesa: () => mondo.muro }); prep = new Preparatore(scene, { car, audio, msg, mondo, npc: mister, atl: () => atl, vista: () => S.vista });
    atl = new Arrampicatore(mondo, eventi); atl.preparazione = h => car.fatica(h) * (S.tel ? tel.durezza : S.vista === 'prima' && gara ? gara.durezza : 1);   /* in prima persona e sul telefono le gare più importanti stancano di più */ atl.w = PARETI[0];
    gara = new Gara(garaIO()); pan = new Pannello(op, [['Riprendi', chiudiMenu], ['Scendi dalla parete', () => { chiudiMenu(); S.vista === 'prima' ? (atl.lascia(0), atl.lascia(1), stacca(false)) : atl.cadi(); }], ['Vai all’ingresso', vaiSoppalco], ['Esci dalla VR', () => renderer.xr.getSession()?.end()], ['Parete 40°', () => vaiLuogo('muro')], ['Campus', () => vaiLuogo('campus')], ['Biliardino', vaiBiliardino]], vaiBlocco, car, azGara); pan.gio = gio; scene.add(pan.mesh);
    tel = new Telefono({ S, op, car, audio, msg, renderer, scene, camera, rig, testaL, testaQ, dom, dissolvi, terraSubito, posaBlocco, rifiuta, applica, BLOCCHI, MAT_H, MONDIALI, montaArena, montaGara, fuoriArena, mouse, testaW, porta, gio, chiGioca: () => finG.apri(), importaFile, aCasa: () => conto.aggiorna(), raggio: (x, y) => { rayM.setFromCamera({ x: x / innerWidth * 2 - 1, y: 1 - y / innerHeight * 2 }, camera); return rayM.ray; }, get corpi() { return corpi; }, get atl() { return atl; }, get mondo() { return mondo; }, get bil() { return bil; }, get comparse() { return comparse; } }); tel.invito = invito;
    const B = BLOCCHI[0]; atl.pos.copy(B.punto).addScaledVector(PARETI[0].n, .65); atl.dir.copy(PARETI[0].n); S.pronto = true; atl.assesta(); applica(); posizionaAllenatore(); renderer.compile(scene, camera);
    const ok = await navigator.xr?.isSessionSupported('immersive-vr').catch(() => false); $('telefono').disabled = $('imparo').disabled = false; if (TOCCO) { $('entra').disabled = $('prova').disabled = false; $('stato').textContent = ''; return; } $('entra').disabled = !ok; $('prova').disabled = false; $('stato').textContent = ok ? 'Pronto. Premi “Entra in VR” con il visore, oppure “Gioca dal PC”.' : 'Pronto. Premi “Gioca dal PC”. Per la VR apri questa pagina dal browser del Quest 3.'; $('entra').classList.toggle('primo', !!ok); $('prova').classList.toggle('primo', !ok); if (!ok) $('entra').before($('prova'));
  } catch (e) { console.error(e); $('stato').textContent = `Errore nel caricamento: ${e.message}`; }
})();
renderer.setAnimationLoop(ciclo);
window.__gioco = { gio, MONDIALI, vaiArena, fuoriArena, montaArena, ordina, ordinaDue, premiMano, lasciaMano, get prima1() { return prima1; }, presaMouse, FIS, get lez() { return lez; }, get tel() { return tel; }, get bil() { return bil; }, vaiBiliardino, get gara() { return gara; }, get giudice() { return giu; }, azGara, dormi, car, vaiLuogo, accendi, get schermo() { return schermo; }, get prep() { return prep; }, pav: pavimentoY, get comparse() { return comparse; }, vaiSoppalco, contieni, occhiPC, comanda, tasti, raggi, S, C, rig, op, renderer, scene, camera, get atl() { return atl; }, get mondo() { return mondo; }, get mani() { return mani; }, get corpi() { return corpi; }, get pan() { return pan; }, BLOCCHI, passo, vaiBlocco, vaiAllenatore, vaiPrima, apriMenu, mouse, testaW };
