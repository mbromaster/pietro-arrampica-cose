// PIETRO ARRAMPICA COSE · fase 1 · avvio, comandi, viste, ciclo di gioco
import * as T from '../lib/three.module.min.js?v=7';
import { creaMondo, PARETI, BLOCCHI, ALLESTIMENTI, COLORI, SCALA, SALA, distParete, sporgenza, pavimentoY, export_ostacoli as OST, ostacoliSopra as OSU, SOP, sullaScala, MAT_H } from './mondo.js?v=7';
import { Mano, Corpo, PELLI, MAGLIE } from './corpo.js?v=7';
import { Arrampicatore, quatMano } from './arrampicatore.js?v=7';
import { Comparsa } from './comparse.js?v=7';
import { Carriera } from './carriera.js?v=7';
import { Schermo40 } from './schermo40.js?v=7';
import { Preparatore } from './allenatore.js?v=7';
import { Audio2 } from './audio.js?v=7';
import { Opzioni, cruscottoWeb, carrieraWeb, Pannello } from './cruscotto.js?v=7';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0), $ = i => document.getElementById(i);
const op = new Opzioni(), audio = new Audio2(); cruscottoWeb($('opzioni'), op); const car = new Carriera(() => op.val('crescita'));
const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.setSize(innerWidth, innerHeight); renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); $('scena').append(renderer.domElement);
const scene = new T.Scene(), rigG = new T.Group(), camera = new T.PerspectiveCamera(62, innerWidth / innerHeight, .05, 40); scene.add(rigG); rigG.add(camera); camera.position.y = 1.65;

// ---------------------------------------------------------------- stato
// occhi: prima persona al computer. Usa lo stesso motore della vista allenatore, con la camera nella testa dell'atleta
const S = { occhi: false, lucchetto: false, lucchettoOk: false, senzaLucchetto: false, vista: 'allenatore', menu: false, aria: false, vel: V(), tAria: 0, terra: true, vig: 0, buio: 0, buioA: 0, dopo: null, storia: [], fpsN: 0, fpsT: 0, yawTesta: 0, pronto: false, girato: false, avvisoG: 0, ris: 1 };
const rig = { p: V(-.8, 0, .9), y: Math.PI / 2 };
const C = [0, 1].map(i => ({ i, ok: false, gl: V(), gq: new T.Quaternion(), rl: V(), rq: new T.Quaternion(), pw: V(), qw: new T.Quaternion(), ro: V(), rd: V(), tr: 0, tp: 0, giu: false, su: false, tG: -9, ax: [0, 0], b: [], bp: [], gp: null }));
const testaL = V(0, 1.65, 0), testaQ = new T.Quaternion(), testaW = V(), qy = new T.Quaternion(), a = V(), b = V(), c = V(), q = new T.Quaternion();
let schermo, prep, ultCons = -99, comparse = [], mondo, atl, mani, corpi, pan, ora = 0;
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
  const k = document.createElement('canvas'); k.width = 1024; k.height = 160; const x = k.getContext('2d'), t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.PlaneGeometry(.9, .14), new T.MeshBasicMaterial({ map: t, transparent: true, depthTest: false })); m.renderOrder = 60; m.visible = false; scene.add(m); let fine = 0;
  return { m, di(s, sec = 3.5) { $('messaggio').textContent = s; $('messaggio').hidden = false; x.clearRect(0, 0, 1024, 160); let z = 50; do { x.font = `600 ${z}px Arial,sans-serif`; z -= 2; } while (x.measureText(s).width > 940); const w = x.measureText(s).width + 70; x.fillStyle = 'rgba(18,20,21,.88)'; x.beginPath(); x.roundRect(512 - w / 2, 22, w, 116, 26); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 512, 82); t.needsUpdate = true; m.visible = true; fine = ora + sec; },
    agg(dt) { if (!m.visible) return; if (S.menu && renderer.xr.isPresenting) { m.scale.setScalar(.0001); return; } if (ora > fine) { m.visible = false; $('messaggio').hidden = true; return; } if (!renderer.xr.isPresenting) { m.visible = true; m.scale.setScalar(.0001); return; } m.scale.setScalar(1); a.set(0, -.30, -1.15).applyQuaternion(q.copy(qy).multiply(testaQ)).add(testaW); m.position.lerp(a, m.userData.n ? 1 - Math.exp(-dt * 6) : 1); m.userData.n = 1; m.lookAt(testaW); } };
})();
const fpsP = (() => { const k = document.createElement('canvas'); k.width = 256; k.height = 64; const x = k.getContext('2d'), t = new T.CanvasTexture(k), m = new T.Mesh(new T.PlaneGeometry(.16, .04), new T.MeshBasicMaterial({ map: t, transparent: true, depthTest: false })); m.position.set(.22, .24, -.8); m.renderOrder = 61; m.visible = false; camera.add(m); return { m, scrivi(s) { x.clearRect(0, 0, 256, 64); x.fillStyle = 'rgba(0,0,0,.65)'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#9dffb0'; x.font = '700 38px monospace'; x.textBaseline = 'middle'; x.fillText(s, 14, 34); t.needsUpdate = true; } }; })();

// ---------------------------------------------------------------- misuratori: tenuta (verde) e magnesite (bianca)
const mis = [0, 1].map(() => { const g = new T.Group(), P = (w, h, col, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: col, side: T.DoubleSide })); m.position.z = z; g.add(m); return m; }; P(.05, .024, 0x111314, 0); const f = P(.044, .009, 0x46d36a, .0008), k = P(.044, .005, 0xf4f2ec, .0008); f.position.y = .0045; k.position.y = -.0065; g.userData = { f, k }; scene.add(g); g.visible = false; return g; });
function aggMis(dt) {
  const fp = S.vista === 'prima';
  mis.forEach((g, i) => {
    const H = atl.H[i]; g.visible = S.pronto && !S.menu && !S.occhi && (fp ? renderer.xr.isPresenting : atl.modo !== 'terra'); if (!g.visible) return; const { f, k } = g.userData, m = mani[i].mesh;
    f.scale.x = Math.max(.001, H.forza); f.position.x = -.022 * (1 - H.forza); k.scale.x = Math.max(.001, H.gesso); k.position.x = -.022 * (1 - H.gesso); f.material.color.setHSL(H.forza * .36, .78, .52);
    if (fp) { g.scale.setScalar(1); g.position.set(0, -.045, -.027).applyQuaternion(m.quaternion).add(m.position); q.setFromAxisAngle(UP, Math.PI); g.quaternion.copy(m.quaternion).multiply(q); }
    else { g.scale.setScalar(4.2); g.position.copy(m.position).addScaledVector(atl.dx, (i ? 1 : -1) * .22).addScaledVector(UP, .1); a.copy(testaW).sub(g.position); g.position.addScaledVector(a.normalize(), .15); g.lookAt(testaW); }
  });
}

// ---------------------------------------------------------------- nuvoletta di magnesite
const NP = 90, nuv = (() => { const g = new T.BufferGeometry(), p = new Float32Array(NP * 3).fill(-50), e = new Float32Array(NP); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('e', new T.BufferAttribute(e, 1)); const v = Array.from({ length: NP }, () => V()); const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'attribute float e;varying float o;void main(){o=e;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=(1.5-e)*projectionMatrix[1][1]*62./max(.2,-p.z);}', fragmentShader: 'varying float o;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(.96,.95,.93,o*o*.38*smoothstep(1.,.0,d));}' })); m.frustumCulled = false; m.visible = false; scene.add(m); let n = 0;
  return { sbuffa(o, q2 = 40) { m.visible = true; for (let i = 0; i < q2; i++) { const k = n = (n + 1) % NP; p[k * 3] = o.x; p[k * 3 + 1] = o.y; p[k * 3 + 2] = o.z; e[k] = .75 + Math.random() * .25; v[k].set(Math.random() - .5, Math.random() * .7 - .1, Math.random() - .5).multiplyScalar(.9); } }, agg(dt) { if (!m.visible) return; let viva = false; for (let i = 0; i < NP; i++) if (e[i] > 0) { viva = true; e[i] = Math.max(0, e[i] - dt * .75); v[i].multiplyScalar(Math.exp(-dt * 3.2)); p[i * 3] += v[i].x * dt; p[i * 3 + 1] += (v[i].y - .05) * dt; p[i * 3 + 2] += v[i].z * dt; } g.attributes.position.needsUpdate = g.attributes.e.needsUpdate = true; m.visible = viva; } }; })();

// ---------------------------------------------------------------- raggi e anello di selezione
const raggi = [0, 1].map(i => { const g = new T.BufferGeometry().setFromPoints([V(), V(0, 0, -1)]), l = new T.Line(g, new T.LineBasicMaterial({ color: i ? 0xffd23a : 0x54d6c6, transparent: true, opacity: .85 })); l.visible = false; l.frustumCulled = false; scene.add(l); const an = new T.Mesh(new T.RingGeometry(.86, 1, 36), new T.MeshBasicMaterial({ color: i ? 0xffd23a : 0x54d6c6, side: T.DoubleSide, depthTest: false, transparent: true })); an.visible = false; an.renderOrder = 20; scene.add(an); return { l, an, h: null }; });
// segni S e D sugli appoggi scelti dall'allenatore
const segni = [0, 1].map(i => { const k = document.createElement('canvas'); k.width = k.height = 128; const x = k.getContext('2d'), col = i ? '#ffd23a' : '#54d6c6'; x.fillStyle = '#121415'; x.beginPath(); x.arc(64, 64, 60, 0, 7); x.fill(); x.lineWidth = 10; x.strokeStyle = col; x.beginPath(); x.arc(64, 64, 55, 0, 7); x.stroke(); x.fillStyle = col; x.font = '800 78px Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(i ? 'D' : 'S', 64, 69); const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.PlaneGeometry(.1, .1), new T.MeshBasicMaterial({ map: t, transparent: true, depthTest: false })); m.visible = false; m.renderOrder = 21; scene.add(m); return m; });
const ombraA = new T.Mesh(new T.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { o: { value: .5 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float o;void main(){gl_FragColor=vec4(0.,0.,0.,o*smoothstep(1.,.1,length(u)));}' })); ombraA.visible = false; scene.add(ombraA);
function cercaPresa(o, d) { let m = null, mp = 1e9; for (const h of mondo.prese) { a.subVectors(h.pos, o); const t = a.dot(d); if (t < .1 || t > 12) continue; const r = Math.sqrt(Math.max(0, a.lengthSq() - t * t)), lim = Math.max(h.r * 1.15, .035) + t * .008; if (r > lim) continue; b.copy(d); if (h.n.dot(b) > .25) continue; const v = r / lim + t * .25; if (v < mp) { mp = v; m = h; } } return m; }

// ---------------------------------------------------------------- eventi
let ultMag = -99, ultCede = -99, cadute = 0, tops = 0;
const blk = n => n === 99 ? { nome: mondo.muro?.nome || 'Blocco' } : BLOCCHI[n];
const eventi = {
  presa(i, h) { if (h.campus) { const o = atl.H[1 - i].presa?.campus; if (o && h.campus.n > o.n) car.stimola(.08, .16 * (h.campus.n - o.n), 0); } else if (h.blocco === 99) car.stimola(.3, .12, .05); audio.presa(); vibra(i, .65, 55); if (S.vista === 'prima' && atl.H[i].gesso > .12) nuv.sbuffa(atl.H[i].presa.pos, 5); }, lascia() { audio.lascia(); }, piede() { audio.piede(); }, passo() { audio.passo(); },
  scivola(i, h) {
    audio.scivola(); vibra(i, 1, 260); msg.di('La mano è scivolata');
    if (h && !h.campus && ora - ultCons > 25 && car.livello(h.q, Math.max(0, -h.n.y)) < .8) { ultCons = ora; const c = car.consiglio(h); audio.parla('cons_' + c, true); msg.di({ dita: 'Servono dita più forti: allenati sulla parete a 40 gradi', potenza: 'Serve più potenza: allenati al campus board', resistenza: 'Serve più resistenza: fai più blocchi facili', riposo: 'Sei stanco: riposa prima di riprovare' }[c], 5); }
  },
  solo() {},
  via(n) { audio.parla('via', true); msg.di(`${blk(n).nome}: partenza valida`); }, altroColore() { audio.no(); audio.parla('altro_colore', true); msg.di('Presa di un altro colore: la salita non vale'); },
  top(n) { audio.festa(); audio.parla(tops++ % 2 ? 'top2' : 'top', true); msg.di(`Top! ${blk(n).nome} completato`, 5); n === 99 ? car.topMuro(mondo.muro) : car.topSala(`${mondo.n + 1}-${BLOCCHI[n].num}`, 1 + Object.keys(SCALA).indexOf(BLOCCHI[n].col)); vibra(0, .8, 400); vibra(1, .8, 400); nuv.sbuffa(atl.H[0].presa.pos, 30); nuv.sbuffa(atl.H[1].presa.pos, 30); },
  atterra(k) { audio.tonfo(.5 + .5 * k); vibra(0, .8, 180); vibra(1, .8, 180); if (k > .3) audio.parla(cadute++ % 2 ? 'caduta2' : 'caduta'); },
  gesso(i, p) { audio.polvere(); vibra(i, .4, 120); nuv.sbuffa(p); }, rifiuto(r) { rifiuta(r); },
  piedeStaccato(i) { audio.lascia(); msg.di(`Piede ${i ? 'destro' : 'sinistro'} staccato: di’ dove rimetterlo`, 2.5); },
};
const rifiuta = r => { audio.no(); if (r === 'attendi') return; const pp = { prima_mani: 'Prima metti le mani sulle prese, poi i piedi', piede_lontano: 'Il piede non ci arriva: scegli un appoggio più vicino', piede_alto: 'Appoggio troppo alto per il piede', occupata: 'Presa già occupata: scegline un’altra', solo_mani: 'Al campus si sale solo con le mani' }[r]; if (pp) { audio.parla(r); msg.di(pp); return; } audio.parla('lontana'); msg.di(r === 'alta' ? 'Troppo in alto da terra: parti da una presa più bassa' : 'Troppo lontana: scegli una presa più vicina'); };

// ---------------------------------------------------------------- opzioni
// cambio dell'allestimento: si smontano le prese e si montano quelle nuove, a schermo buio
function pulsantiBlocchi() { const g = $('blocchi'); g.textContent = ''; BLOCCHI.forEach((b, i) => { const x = document.createElement('button'), q = document.createElement('i'); q.style.background = COLORI[b.col]; x.append(q, `${b.num}`); x.title = `${b.nome} · ${b.liv} · ${b.stile}`; x.setAttribute('aria-label', x.title); x.onclick = () => { audio.avvia(); vaiBlocco(i); }; g.append(x); }); $('allest').value = op.val('allest'); }
function cambiaAllestimento() {
  const n = op.val('allest'); if (n === mondo.n) return; dissolvi(() => {
    for (const r of raggi) r.h = null; atl.lascia(0); atl.lascia(1); atl.mossa = atl.coda = atl.meta = atl.gessoT = null; for (const p of atl.piedi) { p.presa = null; p.tipo = 'terra'; } atl.modo = 'terra'; atl.att = null; atl.aTerra(); S.aria = false; S.vel.set(0, 0, 0);
    mondo.allestisci(n); atl.mondo = mondo; pulsantiBlocchi(); if (S.menu) pan.disegna(); posaBlocco(0); audio.parla('allest_' + (n + 1), true); msg.di(`Allestimento ${n + 1}: ${ALLESTIMENTI[n].nome}`);
  });
}
function applica(id) {
  if (!S.pronto) return; if (id === 'allest') return cambiaAllestimento(); const n = op.val('atleta'), pe = PELLI[op.val('pelle')], ma = MAGLIE[op.val('maglia')];
  if (['atleta', 'pelle', 'maglia', undefined].includes(id)) { corpi.forEach((k, i) => { k.mostra(i === n && S.vista === 'allenatore'); if (S.occhi) { k.occhi.visible = false; if (k.ciuffi) k.ciuffi.visible = false; } if (i === n) k.colora(pe, ma); }); atl.sp = corpi[n].sp; atl.an = corpi[n].an; mani.forEach(m => { m.gesso = -1; m.mesh.scale.setScalar(n ? .93 : 1); }); }
  mondo.insegne.forEach((m, i) => m.visible = i === op.val('bar')); atl.fatica = op.val('fatica'); atl.soloOrdini = !!op.val('piedi') && S.vista === 'allenatore'; audio.volumi(op.val('suoni'), op.val('voce')); fpsP.m.visible = !!op.val('fps'); renderer.xr.setFoveation(op.val('bordi'));
  if (id === 'hz' || id === undefined) { const s = renderer.xr.getSession(), h = op.val('hz'); if (s?.updateTargetFrameRate && s.supportedFrameRates && [...s.supportedFrameRates].includes(h)) s.updateTargetFrameRate(h).catch(() => {}); }
  if (id === 'ris' && renderer.xr.isPresenting) msg.di('Risoluzione salvata: esci e rientra per vederla');
}
op.asc.push(applica);
const FIS = () => [{ g: 9.8, vmax: 6 }, { g: 6.4, vmax: 2.7 }, { g: 5.5, vmax: 2.2 }][op.val('comfort')];

// ---------------------------------------------------------------- viste
const verso = (p, t) => Math.atan2(p.x - t.x, p.z - t.z); // yaw che fa guardare da p verso t
const yawLocale = () => { a.set(0, 0, -1).applyQuaternion(testaQ); return Math.atan2(-a.x, -a.z); };
function mettiTesta(p, yaw, quota) { rig.y = yaw - yawLocale(); qy.setFromAxisAngle(UP, rig.y); a.copy(testaL).applyQuaternion(qy); rig.p.set(p.x - a.x, quota ?? (p.y - a.y), p.z - a.z); }
function vaiAllenatore(subito) {
  const f = () => {
    if (S.aria) { atl.cadi(); }
    if (atl.attaccato) { atl.modo = 'parete'; for (const H of atl.H) H.blocco = !!H.presa; } else { atl.modo = 'terra'; atl.pos.set(testaW.x, pavimentoY(testaW.x, testaW.z, rig.p.y), testaW.z); if (atl.w) atl.dir.copy(atl.w.n); else atl.dir.set(1, 0, 0); }
    S.vista = 'allenatore'; S.aria = false; atl.mossa = atl.coda = atl.meta = atl.gessoT = null; for (const p of atl.piedi) p.t = 1; atl.assesta(); posizionaAllenatore(); applica('atleta'); if (!subito) { audio.parla('allenatore2', true); msg.di('Grilletti: mani. Pulsanti laterali: piedi', 5); }
  };
  subito ? f() : dissolvi(f);
}
function posizionaAllenatore() {
  if (S.occhi) { mouse.y = Math.atan2(atl.dir.x, atl.dir.z); mouse.x = .12; testaOcchi(1); return; }
  const w = atl.w || PARETI[0], p = atl.modo === 'terra' ? atl.pos : atl.bacino, t = V().copy(p).addScaledVector(w.n, w.campus ? 2.3 : 3.3).addScaledVector(w.u, .9); t.x = Math.min(SALA.x1 - .8, Math.max(SALA.x0 + .8, t.x)); t.z = Math.min(7.6, Math.max(SALA.z0 + .8, t.z)); fuoriOstacoli(t);
  mettiTesta(t, verso(t, p), pavimentoY(t.x, t.z)); if (!renderer.xr.isPresenting) { mouse.y = verso(t, p); mouse.x = -.16; rig.y = 0; }
}
function vaiPrima() {
  if (!renderer.xr.isPresenting) return occhiPC(true);
  dissolvi(() => {
    if (atl.modo === 'aria') { atl.modo = 'terra'; atl.pos.y = pavimentoY(atl.pos.x, atl.pos.z); }
    atl.mossa = atl.coda = atl.meta = atl.gessoT = null; S.vista = 'prima'; S.aria = false; S.vel.set(0, 0, 0); atl.liberaPiedi();
    if (atl.attaccato) { atl.modo = 'parete'; atl.testa(b); b.addScaledVector(atl.w.n, .14); mettiTesta(b, verso(V().copy(b).add(atl.w.n), b)); for (const H of atl.H) H.blocco = !!H.presa; S.terra = false; audio.parla('prima_persona', true); msg.di('Premi i grilletti per riprendere le prese', 5); }
    else { atl.modo = 'terra'; S.terra = true; mettiTesta(atl.pos, verso(V().copy(atl.pos).add(atl.dir), atl.pos), pavimentoY(atl.pos.x, atl.pos.z)); audio.parla('prima_terra', true); }
    applica('atleta');
  });
}
const cambiaVista = () => { if (S.dopo || !S.pronto) return; if (!renderer.xr.isPresenting) return occhiPC(!S.occhi); S.vista === 'prima' ? vaiAllenatore() : vaiPrima(); };
function posaBlocco(n) { const B = BLOCCHI[n], w = PARETI[B.w]; atl.w = w; atl.dir.copy(w.n); const p = V().copy(B.punto).addScaledVector(w.n, .62 + sporgenza(w, B.prese[0][0], 1.6)); p.y = pavimentoY(p.x, p.z); atl.pos.copy(p); atl.att = null; if (S.occhi) { atl.pos.addScaledVector(w.n, .45); atl.libero.yaw = Math.atan2(w.n.x, w.n.z); } atl.assesta(); if (S.vista === 'prima') mettiTesta(p, verso(V().copy(p).add(w.n), p), p.y); else posizionaAllenatore(); for (const H of atl.H) { H.forza = 1; H.gesso = Math.max(.7, H.gesso); } }
function vaiBlocco(n) {
  if (!BLOCCHI[n]) return;
  chiudiMenu(); dissolvi(() => {
    atl.lascia(0); atl.lascia(1); atl.mossa = atl.coda = atl.meta = atl.gessoT = null; atl.modo = 'terra'; atl.aTerra(); S.aria = false; S.vel.set(0, 0, 0); S.terra = true; posaBlocco(n); const B = BLOCCHI[n]; audio.parla('col_' + B.col, true); msg.di(`${B.nome} · ${B.liv} · ${B.stile}`);
  });
}
function apriMenu() { if (S.menu || !S.pronto) return; if (!renderer.xr.isPresenting) { sblocca(); $('cruscotto').showModal(); return; } S.menu = true; for (const H of atl.H) if (H.presa) H.blocco = true; a.set(0, 0, -1).applyQuaternion(q.copy(qy).multiply(testaQ)).setY(0).normalize(); b.copy(testaW).addScaledVector(a, 1.15); b.y -= .12; q.setFromAxisAngle(UP, Math.atan2(-a.x, -a.z)); pan.apri(b, q); audio.tic(); }
function chiudiMenu() { if ($('cruscotto').open) $('cruscotto').close(); if (!S.menu) return; S.menu = false; pan.chiudi(); if (S.vista === 'prima' && atl.attaccato) msg.di('Premi i grilletti per riprendere le prese'); }

// ---------------------------------------------------------------- lettura controller
const assi = { ax: 0, ay: 0, gx: 0 };
function leggi(frame) {
  const s = renderer.xr.getSession(), rs = renderer.xr.getReferenceSpace(); if (!s || !frame) return; const vp = frame.getViewerPose(rs); if (vp) { testaL.copy(vp.transform.position); testaQ.copy(vp.transform.orientation); }
  for (const sr of s.inputSources) {
    const i = sr.handedness === 'left' ? 0 : sr.handedness === 'right' ? 1 : -1; if (i < 0 || !sr.gripSpace || !sr.gamepad) continue; const k = C[i], g = frame.getPose(sr.gripSpace, rs), r = frame.getPose(sr.targetRaySpace, rs); k.gp = sr.gamepad; if (g) { k.gl.copy(g.transform.position); k.gq.copy(g.transform.orientation); k.ok = true; } if (r) { k.rl.copy(r.transform.position); k.rq.copy(r.transform.orientation); }
    k.tp = k.tr; k.tr = sr.gamepad.buttons[0]?.value || 0; const pr = k.pr; k.pr = k.pr ? k.tr > .3 : k.tr > .5; k.giu = k.pr && !pr; k.su = !k.pr && pr; if (k.giu) k.tG = ora; const lp = k.lat; k.lat = lp ? (sr.gamepad.buttons[1]?.value || 0) > .3 : (sr.gamepad.buttons[1]?.value || 0) > .6; k.piede = k.lat && !lp; k.ax[0] = sr.gamepad.axes[2] || 0; k.ax[1] = sr.gamepad.axes[3] || 0; for (let j = 3; j < 6; j++) { k.bp[j] = k.b[j]; k.b[j] = !!sr.gamepad.buttons[j]?.pressed; }
  }
}
const premuto = (i, j) => C[i].b[j] && !C[i].bp[j];
function mondoCoord() { qy.setFromAxisAngle(UP, rig.y); testaW.copy(testaL).applyQuaternion(qy).add(rig.p); for (const k of C) { k.pw.copy(k.gl).applyQuaternion(qy).add(rig.p); k.qw.copy(qy).multiply(k.gq); k.ro.copy(k.rl).applyQuaternion(qy).add(rig.p); k.rd.set(0, 0, -1).applyQuaternion(k.rq).applyQuaternion(qy); } }
function ruota(g) { a.copy(testaL).applyQuaternion(qy); rig.p.add(a); rig.y += g; qy.setFromAxisAngle(UP, rig.y); a.copy(testaL).applyQuaternion(qy); rig.p.sub(a); mondoCoord(); for (let i = 0; i < 2; i++) { const H = atl.H[i]; if (H.presa && !H.blocco) H.off.subVectors(C[i].pw, H.presa.pos); } }
function fuoriOstacoli(p, r = .22, L = OST) { for (const o of L) { const dx = p.x - o.x, dz = p.z - o.z, px = o.hx + r - Math.abs(dx), pz = o.hz + r - Math.abs(dz); if (px > 0 && pz > 0) px < pz ? p.x += Math.sign(dx || 1) * px : p.z += Math.sign(dz || 1) * pz; } }
function cammina(dt, vel) {
  const x = C[0].ax[0], y = C[0].ax[1], L = Math.hypot(x, y); if (L < .15) return 0; a.set(x, 0, y).applyQuaternion(q.copy(testaQ)); const yaw = yawLocale() + rig.y; a.set(x, 0, y).applyAxisAngle(UP, yaw).multiplyScalar(vel * dt * Math.min(1, L)); rig.p.add(a); return Math.min(1, L);
}
const prec = V(); let precOk = false;
function contieni() { // resta dentro la sala, fuori da pareti e arredi, sulla scala o sul soppalco
  mondoCoord(); b.copy(testaW); b.x = Math.min(SALA.x1 - .3, Math.max(SALA.x0 + .3, b.x)); b.z = Math.min(SALA.z1 - .35, Math.max(SALA.z0 + .3, b.z)); const K = SOP.scala, su = rig.p.y > 1.9;
  if (!precOk || prec.distanceTo(testaW) > .8) { prec.copy(testaW); precOk = true; }
  if (sullaScala(prec.x, prec.z)) { b.x = Math.min(K.x1 - .22, Math.max(K.x0 + .22, b.x)); if (b.z < K.z0 && rig.p.y > .5) b.z = prec.z; }          // tra i corrimano
  else if (su) {
    const inScala = b.x < K.x1 + .3 && b.z > 11.2 - .28 && b.z < K.z1; if (inScala) { const daSopra = prec.z >= K.z1 - .02 && b.x > K.x0 + .15 && b.x < K.x1 - .15; if (!daSopra) { if (prec.z >= K.z1 - .02) b.z = K.z1 + .01; else if (prec.x > K.x1 + .2) b.x = K.x1 + .3; else b.z = 11.2 - .28; } }
    if (b.x < 3.6 + .28 && b.z < SOP.z0 + .28) { if (prec.z < SOP.z0 + .28) b.x = 3.6 + .28; else b.z = SOP.z0 + .28; } b.z = Math.max(6.6 + .28, b.z); fuoriOstacoli(b, .2, OSU);
  } else {
    if (b.x < K.x1 + .25 && b.z > K.z0) { const daSotto = prec.z <= K.z0 + .02 && b.x > K.x0 + .1 && b.x < K.x1 - .1; if (!daSotto) { if (prec.x > K.x1 + .15) b.x = K.x1 + .25; else b.z = K.z0 - .01; } } else b.z = Math.min(b.z, 12.85); fuoriOstacoli(b);
  }
  if (!su && b.z < 6.9) for (const w of PARETI) { a.subVectors(b, w.o); const s = a.dot(w.u), o = a.dot(w.n), hh = testaW.y, m = Math.max(sporgenza(w, s, .9), sporgenza(w, s, hh)) + .34; if (o < m && s > 0 && s < w.L && !(w.libera && o < -.02)) b.addScaledVector(w.n, m - o); }
  prec.copy(b); b.sub(testaW).setY(0); rig.p.add(b); mondoCoord();
}
// cosa dicono i personaggi quando ti avvicini
function saluta(k) { const bib = op.val('bar'), id = k.id === 'ingresso' ? 'ingresso' : bib ? 'aranciata' : 'birra', t = { ingresso: 'Buongiorno, anche oggi hai voglia di fare finta di arrampicare?', birra: 'Vuoi una birra?', aranciata: 'Vuoi un’aranciata?' }[id]; audio.parla(id, true); msg.di(t, k.id === 'ingresso' ? 5 : 3); return k.id === 'ingresso' ? 4.2 : 1.3; }
// salire sul soppalco con un comando, per chi non vuole fare la scala
function vaiSoppalco() {
  chiudiMenu(); dissolvi(() => { if (S.vista === 'prima') { atl.lascia(0); atl.lascia(1); atl.modo = 'terra'; atl.aTerra(); S.aria = false; S.vel.set(0, 0, 0); S.terra = true; } precOk = false; const p = V(2.9, SOP.y, 15.6), t = V(4.75, 0, 17.05); if (S.occhi) { atl.lascia(0); atl.lascia(1); atl.mossa = atl.coda = atl.meta = atl.gessoT = null; atl.modo = 'terra'; atl.aTerra(); atl.pos.copy(p); mouse.y = verso(p, t); mouse.x = -.05; atl.libero.yaw = mouse.y; atl.assesta(); testaOcchi(1); return; } mettiTesta(p, verso(p, t), SOP.y); if (!renderer.xr.isPresenting) { mouse.y = verso(p, t); mouse.x = -.05; rig.y = 0; } });
}

// ---------------------------------------------------------------- PRIMA PERSONA
const PALMO = .07; let distP = 0;
function vicina(i) { // presa più vicina alla mano
  const p = C[i].pw; let m = null, mp = 1e9; for (const h of mondo.prese) { const dx = h.pos.x - p.x; if (dx > .4 || dx < -.4) continue; c.subVectors(p, h.pos); const n = c.dot(h.n); if (n < -.12) continue; const lat = Math.sqrt(Math.max(0, c.lengthSq() - n * n)), D = Math.max(0, lat - h.r) + Math.max(0, Math.abs(n) - h.d) * .8; if (D < .115 && D < mp) { mp = D; m = h; } } return m;
}
function prendi(i) { const h = vicina(i); if (!h) return false; const H = atl.H[i]; atl.afferra(i, h); H.blocco = false; H.off.subVectors(C[i].pw, h.pos); H.lim = .75; S.aria = false; S.terra = false; atl.w = h.w; S.storia.length = 0; C[i].tG = -9; return true; }
function dietroSchiena(i) { a.subVectors(C[i].pw, testaW); const yaw = S.yawTesta; const x = a.x * Math.cos(yaw) - a.z * Math.sin(yaw), z = a.x * Math.sin(yaw) + a.z * Math.cos(yaw); return z > .06 && Math.abs(x) < .38 && a.y < -.25 && a.y > -1.05; }
function primaPersona(dt) {
  const F = FIS(), H = atl.H, era = atl.attaccato; contaYaw(dt); let vig = 0;
  if (!S.menu) {
    for (let i = 0; i < 2; i++) {
      const k = C[i]; if (!k.ok) continue;
      if (k.giu) { if (H[i].presa && H[i].blocco) { H[i].blocco = false; H[i].off.subVectors(k.pw, H[i].presa.pos); H[i].lim = Math.max(.75, H[i].off.length() + .4); audio.presa(); vibra(i, .4, 40); k.tG = -9; S.storia.length = 0; } else if (!prendi(i) && dietroSchiena(i) && H[i].gesso < .97) { H[i].gesso = 1; eventi.gesso(i, k.pw); k.tG = -9; } }
      else if (k.pr && !H[i].presa && ora - k.tG < (S.aria ? .9 : .45)) prendi(i);     // presa "al volo" durante i lanci
      if (k.su && H[i].presa && !H[i].blocco) atl.lascia(i);
    }
    if (Math.abs(C[1].ax[0]) > .65) { if (!S.girato) { S.girato = true; ruota(-Math.sign(C[1].ax[0]) * op.val('rot') * Math.PI / 180); } } else if (Math.abs(C[1].ax[0]) < .3) S.girato = false;
  }
  if (era && !atl.attaccato) stacca();                // ho lasciato l'ultima presa in questo istante
  const attive = [0, 1].filter(i => H[i].presa && !H[i].blocco && C[i].ok), attesa = H.some(h => h.presa && h.blocco), prima = c.copy(rig.p).clone();
  if (atl.attaccato) {
    if (S.menu) { /* pausa */ } else if (attive.length) {
      a.set(0, 0, 0); for (const i of attive) a.add(b.copy(H[i].presa.pos).add(H[i].off).sub(C[i].pw)); a.multiplyScalar(1 / attive.length); rig.p.add(a); mondoCoord();
      // la testa non entra nella parete; i piedi non vanno sotto il pavimento
      for (const w of PARETI) { const D = distParete(w, testaW, b); if (D < .17) { b.multiplyScalar(.17 - D); rig.p.add(b); for (const i of attive) H[i].off.add(b); mondoCoord(); } }
      if (testaW.y > 5.2) { const u = 5.2 - testaW.y; rig.p.y += u; for (const i of attive) H[i].off.y += u; mondoCoord(); }
      const pv = pavimentoY(testaW.x, testaW.z, rig.p.y); if (rig.p.y < pv) { const u = pv - rig.p.y; rig.p.y = pv; for (const i of attive) H[i].off.y += u; mondoCoord(); }
      for (const i of attive) if (b.copy(H[i].presa.pos).add(H[i].off).distanceTo(C[i].pw) > .5 || H[i].off.length() > H[i].lim) { eventi.scivola(i); atl.lascia(i); }
    }
    S.storia.push([ora, rig.p.x, rig.p.y, rig.p.z]); while (S.storia.length > 2 && ora - S.storia[0][0] > .11) S.storia.shift();
    if (!S.menu) atl.stanca(dt); atl.regole(dt);
    for (let i = 0; i < 2; i++) if (H[i].presa && H[i].forza < .28 && !H[i].blocco) { if (Math.floor(ora * 6) !== S['r' + i]) { S['r' + i] = Math.floor(ora * 6); vibra(i, .5 * (1 - H[i].forza * 2.5), 70); } if (ora - ultCede > 9) { ultCede = ora; audio.parla('presa_cede'); msg.di('La presa sta cedendo!'); } }
    if (H[0].gesso + H[1].gesso < .2 && ora - ultMag > 45) { ultMag = ora; audio.parla('magnesite'); msg.di('Poca magnesite: mano dietro la schiena + grilletto', 5); }
    if (!atl.attaccato) stacca();
  } else if (S.aria) {
    S.tAria += dt; S.vel.y = Math.max(-F.vmax, S.vel.y - F.g * dt); rig.p.addScaledVector(S.vel, dt); S.vel.x *= Math.exp(-dt * .5); S.vel.z *= Math.exp(-dt * .5); mondoCoord();
    for (const w of PARETI) { const D = distParete(w, testaW, b); if (D < .16) { rig.p.addScaledVector(b, .16 - D); mondoCoord(); } } b.copy(testaW); b.x = Math.min(SALA.x1 - .3, Math.max(SALA.x0 + .3, b.x)); b.z = Math.min(SALA.z1 - .4, Math.max(SALA.z0 + .3, b.z)); rig.p.add(b.sub(testaW).setY(0)); mondoCoord();
    vig = S.vel.y < 0 ? Math.min(1, .35 + S.tAria) : .4; const pv = pavimentoY(testaW.x, testaW.z, rig.p.y);
    if (op.val('comfort') === 2 && S.vel.y < -1.2 && !S.dopo) dissolvi(() => { if (S.aria) { rig.p.y = pv; terra(.6); } });
    if (rig.p.y <= pv) terra(Math.min(1, -S.vel.y / 2.6));
  } else {
    atl.modo = 'terra'; const pv = pavimentoY(testaW.x, testaW.z, rig.p.y); rig.p.y += (pv + S.molla - rig.p.y) * (1 - Math.exp(-dt * 10)); S.molla *= Math.exp(-dt * 6);
    if (!S.menu) { const L = cammina(dt, 1.7); vig = L * .55; distP += L * dt * 1.7; if (distP > .7) { distP = 0; audio.passo(); } if (premuto(0, 4)) { S.aria = true; S.terra = false; S.tAria = 0; S.vel.set(0, F.g * .32, 0); atl.modo = 'aria'; } } contieni(); atl.stanca(dt); if (atl.via !== null) atl.aTerra();
  }
  // corpo invisibile: serve per piedi, fatica e cambio vista
  atl.tempo += dt; if (atl.attaccato) { atl.modo = 'parete'; const w = atl.corpoAppeso(dt, false, testaW); if (w) { atl.piediInParete(dt, w); } }
  vig += Math.min(.5, prima.distanceTo(rig.p) / Math.max(dt, .004) * .09); return vig;
}
S.molla = 0;
function contaYaw(dt) { const y = yawLocale() + rig.y; let d = y - S.yawTesta; d = Math.atan2(Math.sin(d), Math.cos(d)); S.yawTesta += Math.abs(d) > .7 ? d * (1 - Math.exp(-dt * 6)) : d * (1 - Math.exp(-dt * 1.5)); }
function stacca() { // rilascio: lancio oppure caduta
  const s = S.storia, n = s.length; S.vel.set(0, 0, 0); if (n > 1 && ora - s[n - 1][0] < .12) { const p = s[0], u = s[n - 1], t = Math.max(.02, u[0] - p[0]); S.vel.set(u[1] - p[1], u[2] - p[2], u[3] - p[3]).multiplyScalar(1 / t); } const v = S.vel.length(); if (v < .7) S.vel.multiplyScalar(.3); else S.vel.setLength(Math.min(4.3, v * (1.12 + .22 * car.d.potenza / 100))); // lanci un po' facilitati
  const pv = pavimentoY(testaW.x, testaW.z, rig.p.y); if (rig.p.y <= pv + .04 && S.vel.y < .5) { S.terra = true; S.aria = false; atl.modo = 'terra'; atl.aTerra(); return; } S.aria = true; S.tAria = 0; atl.modo = 'aria'; if (atl.w && v < .7) S.vel.addScaledVector(atl.w.n, .3);
}
function terra(k) { rig.p.y = pavimentoY(testaW.x, testaW.z, rig.p.y); S.aria = false; S.terra = true; S.molla = op.val('comfort') === 2 ? 0 : -.1 * k; S.vel.set(0, 0, 0); eventi.atterra(S.tAria > .75 ? k : .1); atl.modo = 'terra'; atl.aTerra(); mondoCoord(); }

// mani virtuali in prima persona
const F1 = V(), P1 = V(), Pp = V(), Qp = new T.Quaternion();
function maniPrima(dt) {
  atl.polsiSuPrese();
  for (let i = 0; i < 2; i++) { const H = atl.H[i], k = C[i]; if (H.presa) continue; H.forma = null; F1.set(0, -1, 0).applyQuaternion(k.qw); P1.set(i ? -1 : 1, 0, 0).applyQuaternion(k.qw); quatMano(F1, P1, Qp); Pp.copy(k.pw).addScaledVector(F1, -PALMO); H.polso.copy(Pp); H.quat.copy(Qp); H.pieg += (.15 + .75 * k.tr - H.pieg) * Math.min(1, dt * 22); }
}
function aggMani(dt) { for (let i = 0; i < 2; i++) { const H = atl.H[i], M = mani[i], m = M.mesh, s = H.presa && S.vista === 'prima' ? 1 - Math.exp(-dt * 28) : 1; m.position.lerp(H.polso, s); m.quaternion.slerp(H.quat, s); if (H.presa && H.forza < .28) m.position.x += Math.sin(ora * 70 + i) * .0022 * (1 - H.forza * 3); M.forma(H.forma, H.pieg, dt); if (Math.abs(M.gesso - H.gesso) > .045) { M.gesso = H.gesso; M.colora(PELLI[op.val('pelle')], 0, H.gesso); } } }

// ---------------------------------------------------------------- ALLENATORE
// al computer, in prima persona, si raggiungono solo le prese davanti a Pietro
const fuoriPortata = h => S.occhi && atl.modo === 'terra' && (atl.pos.y > 1.5 || Math.hypot(h.pos.x - atl.pos.x, h.pos.z - atl.pos.z) > 3.2);
function ordina(i, h) { if (!h) return; if (fuoriPortata(h)) { rifiuta('lontana'); return; } const r = atl.ordina(i, h); if (r) rifiuta(r); else { audio.tic(); audio.parla(i ? 'mano_dx' : 'mano_sx'); vibra(i, .3, 30); } }
function ordinaPiede(i, h) { if (!h) return; const r = atl.ordinaPiede(i, h); if (r) rifiuta(r); else { audio.tic(); audio.parla(i ? 'piede_dx' : 'piede_sx'); vibra(i, .3, 30); } }
function allenatore(dt) {
  if (renderer.xr.isPresenting && !S.menu) {
    if (Math.abs(C[1].ax[0]) > .65) { if (!S.girato) { S.girato = true; ruota(-Math.sign(C[1].ax[0]) * op.val('rot') * Math.PI / 180); } } else if (Math.abs(C[1].ax[0]) < .3) S.girato = false;
    const L = cammina(dt, 1.9); S.vig = Math.max(S.vig, L * .5); if (premuto(0, 4)) gessoAtleta(); if (premuto(0, 5)) atl.cadi();
    for (let i = 0; i < 2; i++) { const r = raggi[i]; r.h = C[i].ok && !r.s ? cercaPresa(C[i].ro, C[i].rd) : null; if (C[i].giu) { if (r.h) ordina(i, r.h); else audio.no(); } if (C[i].piede) { if (r.h) ordinaPiede(i, r.h); else audio.no(); } }
  }
  if (!S.occhi && (renderer.xr.isPresenting || tasti.size)) { const pv = pavimentoY(testaW.x, testaW.z, rig.p.y); contieni(); rig.p.y += (pv - rig.p.y) * (1 - Math.exp(-dt * 10)); }
  if (S.menu || S.pausa) return; if (atl.modo === 'parete') atl.stanca(dt, atl.mossa || atl.coda?.length ? 1 : .3);   /* mentre l'allenatore pensa, la fatica rallenta */ else if (atl.modo === 'terra') atl.stanca(dt); atl.regole(dt); atl.aggiornaAllenatore(dt, FIS());
}
function gessoAtleta() { if (atl.prendiGesso()) audio.tic(); }
const puntata = V(), tmpP = { polsi: [], caviglie: [], punte: [] };
function disegnaAtleta() { const k = corpi[op.val('atleta')]; if (!k.mesh.visible) return; tmpP.bacino = atl.bacino; tmpP.petto = atl.petto; tmpP.dx = atl.dx; tmpP.su = atl.su; tmpP.dxB = atl.dxB; tmpP.suB = atl.suB; tmpP.tors = atl.tors; tmpP.terra = atl.modo !== 'parete'; tmpP.w = atl.w; tmpP.spalle = atl.spalle; atl.spalla(0); atl.spalla(1); tmpP.sguardo = atl.sguardo; tmpP.senzaTesta = S.occhi; for (let i = 0; i < 2; i++) { tmpP.polsi[i] = atl.H[i].polso; tmpP.caviglie[i] = atl.piedi[i].pos; tmpP.punte[i] = atl.piedi[i].punta; } k.posa(tmpP); const y = pavimentoY(atl.bacino.x, atl.bacino.z), h = atl.bacino.y - y; ombraA.position.set(atl.bacino.x, y + .008, atl.bacino.z); ombraA.scale.setScalar(1 + h * .35); ombraA.material.uniforms.o.value = Math.max(.12, .6 - h * .16); }
function disegnaSegni() { segni.forEach((m, i) => { const P = atl.piedi[i]; m.visible = S.vista === 'allenatore' && !!P.fisso && !!P.presa && !S.menu; if (m.visible) { m.position.copy(P.presa.pos).addScaledVector(P.presa.n, .05).addScaledVector(UP, -.11 - P.presa.r * .6); m.lookAt(testaW); } }); }
// lo schermo della parete a 40 gradi si usa puntandolo, in entrambe le viste
function toccaSchermo() {
  let z = -1; for (let i = 0; i < 2; i++) { const r = raggi[i], k = C[i]; r.s = !S.menu && k.ok && !(S.vista === 'prima' && atl.attaccato) ? schermo.punta(k.ro, k.rd) : null; if (!r.s) continue; if (r.s.zona >= 0) z = r.s.zona; if (k.giu) { k.giu = false; k.tG = -9; if (schermo.premi(r.s)) { audio.tic(); vibra(i, .3, 30); } } const y = k.ax[1]; if (Math.abs(y) > .6) { if (ora - (k.tS || 0) > .28) { k.tS = ora; schermo.scorri(Math.sign(y)); } } }
  schermo.evidenzia(z);
}
function accendi(b) { if (atl.attaccato) { msg.di('Prima scendi dalla parete'); return; } mondo.accendi(b); if (b) { audio.presa(); msg.di(`${b.nome}: prese accese sulla parete`, 3); } }
function vaiLuogo(q) {
  chiudiMenu(); dissolvi(() => {
    atl.lascia(0); atl.lascia(1); atl.mossa = atl.coda = atl.meta = atl.gessoT = null; atl.modo = 'terra'; atl.aTerra(); atl.att = null; S.aria = false; S.vel.set(0, 0, 0); S.terra = true; precOk = false; const cam = q === 'campus', w = PARETI[cam ? 3 : 2], p = cam ? V(4.0, MAT_H, 5.75) : V(3.35, MAT_H, 2.95), t = cam ? V(6, 0, 5.75) : V(4.0, 0, 4.6);
    atl.w = w; atl.dir.copy(w.n); atl.pos.copy(cam ? V(4.55, MAT_H, 5.75) : V(3.6, MAT_H, 2.6)); if (S.occhi) { atl.pos.copy(p); atl.libero.yaw = mouse.y = verso(p, t); mouse.x = cam ? .12 : -.02; } atl.assesta(); if (S.occhi) testaOcchi(1); else if (S.vista === 'prima') mettiTesta(p, verso(p, t), MAT_H); else { const c1 = cam ? V(2.3, 0, 5.3) : V(1.9, 0, 2.2), t1 = cam ? V(5, 0, 5.7) : V(4.0, 0, 3.7); fuoriOstacoli(c1); mettiTesta(c1, verso(c1, t1), pavimentoY(c1.x, c1.z)); if (!renderer.xr.isPresenting) { mouse.y = verso(c1, t1); mouse.x = -.02; rig.y = 0; } } for (const H of atl.H) { H.forza = 1; H.gesso = Math.max(.7, H.gesso); }
    if (!cam) { audio.parla('muro_scegli', true); msg.di('Apri lo schermo e scegli un blocco', 4); }
  });
}
function dormi() { chiudiMenu(); dissolvi(() => { car.dormi(); audio.parla('dormi', true); msg.di(`Buongiorno: giorno ${car.d.giorno}. Pietro ha recuperato`, 5); }); }
function disegnaRaggi() {
  const vr = renderer.xr.isPresenting; for (let i = 0; i < 2; i++) { const r = raggi[i], k = C[i], on = vr && k.ok && (S.menu || S.vista === 'allenatore' || !!r.s); r.l.visible = on; let L = 6; if (S.menu && on) { const h = pan.punta(k.ro, k.rd); L = h ? h.distance : 2; r.zona = h ? h.zona : -1; r.an.visible = false; } else { const h = S.vista === 'allenatore' ? r.h : null; r.an.visible = !!h && !S.menu; if (r.s) L = r.s.distance; if (h) { L = h.pos.distanceTo(k.ro); r.an.position.copy(h.pos).addScaledVector(h.n, h.d + .01); r.an.quaternion.setFromUnitVectors(a.set(0, 0, 1), h.n); r.an.scale.setScalar(h.r * 1.35 * (i ? 1 : 1.12)); } } if (on) { r.l.position.copy(k.ro); r.l.quaternion.setFromUnitVectors(a.set(0, 0, -1), k.rd); r.l.scale.setScalar(L); } }
  if (S.menu) { const z = raggi[1].zona >= 0 ? raggi[1].zona : raggi[0].zona; pan.evidenzia(z ?? -1); for (let i = 0; i < 2; i++) if (C[i].giu && raggi[i].zona >= 0) { audio.tic(); vibra(i, .3, 30); C[i].giu = false; pan.zone[raggi[i].zona].fn(); break; } }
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
document.addEventListener('pointerlockchange', () => { S.lucchetto = document.pointerLockElement === dom; if (S.lucchetto) { S.lucchettoOk = true; S.senzaLucchetto = false; mouse.nx = mouse.ny = 0; mouse.giu = null; } else tasti.clear(); statoPC(); });
function statoPC() {
  corpoP.classList.toggle('occhi', S.occhi); corpoP.classList.toggle('dentro', S.occhi && S.lucchetto); corpoP.classList.toggle('trascina', S.occhi && S.senzaLucchetto); $('bVista').textContent = S.occhi ? 'Vista allenatore' : 'Prima persona';
}
// testa dell'atleta: la camera la segue, lo sguardo resta quello del mouse
function testaOcchi(k) {
  atl.testa(a); if (atl.modo === 'parete' && atl.w) a.addScaledVector(atl.w.n, .20), a.y += .05; else a.x -= Math.sin(mouse.y) * .07, a.z -= Math.cos(mouse.y) * .07; for (const w of PARETI) { const D = distParete(w, a, b); if (D < .15) a.addScaledVector(b, .15 - D); }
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
function comanda(i, piede) { const r = raggioMouse(), sc = !atl.attaccato || !S.occhi ? schermo.punta(r.origin, r.direction) : null; if (sc) { if (schermo.premi(sc)) audio.tic(); return; } const h = presaMouse(); if (!h) return; (piede ? ordinaPiede : ordina)(i, h); }
dom.addEventListener('pointerdown', e => {
  audio.avvia(); mouse.tocco = e.pointerType === 'touch'; if (S.occhi && !S.senzaLucchetto && !S.lucchetto && !renderer.xr.isPresenting) { blocca(); return; }
  if (S.lucchetto) { if (e.button < 2 || e.button === 2) comanda(e.button === 2 ? 1 : 0, e.shiftKey); return; } mouse.giu = e.button; mouse.mosso = 0; dom.setPointerCapture(e.pointerId); });
// con il mouse bloccato il secondo tasto, premuto insieme al primo, arriva solo come mousedown
dom.addEventListener('mousedown', e => { if (S.lucchetto && e.buttons !== 1 && e.buttons !== 2 && e.buttons !== 4) comanda(e.button === 2 ? 1 : 0, e.shiftKey); });
dom.addEventListener('pointermove', e => {
  mouse.tocco = e.pointerType === 'touch'; if (S.lucchetto) { if (Math.abs(e.movementX) < 400 && Math.abs(e.movementY) < 400) guarda(e, .0022); return; } puntaMouse(e);
  if (mouse.giu !== null) { mouse.mosso += Math.abs(e.movementX) + Math.abs(e.movementY); if (mouse.mosso > 6) guarda(e, S.occhi ? -.0042 : -.0035); } });
dom.addEventListener('pointerup', e => { if (S.lucchetto) return; puntaMouse(e); if (mouse.giu !== null && mouse.mosso <= 6 && S.pronto && !renderer.xr.isPresenting) { const [parte, lato] = arto.split('_'), i = mouse.giu === 2 ? 1 : +lato; comanda(i, e.shiftKey || parte === 'piede'); } mouse.giu = null; });
dom.addEventListener('wheel', e => { if (!giocaPC()) return; e.preventDefault(); const r = raggioMouse(); if (schermo.punta(r.origin, r.direction)) schermo.scorri(Math.sign(e.deltaY)); }, { passive: false });
addEventListener('keydown', e => {
  if (!giocaPC() || finestra() || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('select,input')) return; const k = e.key.toLowerCase(); if (e.target.closest?.('button') && (k === ' ' || k === 'enter' || k === 'tab')) return;
  if ('wasd'.includes(k) || k.startsWith('arrow')) { tasti.add(k); if (k.startsWith('arrow')) e.preventDefault(); return; } if (e.repeat) return; if (S.pausa && !'vb12345678'.includes(k)) return;
  if (k === 'q') comanda(0); else if (k === 'e') comanda(1); else if (k === 'z') comanda(0, true); else if (k === 'c') comanda(1, true); else if (k === 'x') gessoAtleta(); else if (k === 'y' || k === ' ') { e.preventDefault(); atl.cadi(); } else if (k === 'b') apriMenu(); else if (k === 'v') cambiaVista(); else if ('12345678'.includes(k)) { vaiBlocco(+k - 1); blocca(); }
});
addEventListener('keyup', e => tasti.delete(e.key.toLowerCase())); addEventListener('blur', () => tasti.clear());
// tenuta e magnesite delle due mani, solo in prima persona
let hudT = 0; const hud = [0, 1].map(i => [$('ten' + i), $('mag' + i)]);
function pcHud() { if (!S.occhi || ora - hudT < .08) return; hudT = ora; atl.H.forEach((H, i) => { const [t, m] = hud[i]; t.style.transform = `scaleX(${H.forza.toFixed(3)})`; t.style.background = `hsl(${H.forza * 130},78%,46%)`; m.style.transform = `scaleX(${H.gesso.toFixed(3)})`; }); }
let arto = 'mano_0'; const arti = document.querySelectorAll('[data-arto]'); arti.forEach(x => x.onclick = () => { arto = x.dataset.arto; arti.forEach(y => y.setAttribute('aria-pressed', x === y)); });
$('bGesso').onclick = () => gessoAtleta(); $('bScendi').onclick = () => atl.cadi(); $('bMenu').onclick = apriMenu; $('bSop').onclick = vaiSoppalco; $('bMuro').onclick = () => vaiLuogo('muro'); $('bCampus').onclick = () => vaiLuogo('campus'); $('bCarr').onclick = () => { sblocca(); $('carriera').showModal(); }; $('chiudiC').onclick = () => $('carriera').close(); $('apriCarr').onclick = () => $('carriera').showModal(); carrieraWeb($('carriera'), car, op, () => { $('carriera').close(); S.pronto ? dormi() : car.dormi(); }); $('chiudi').onclick = () => $('cruscotto').close(); $('apriOpz').onclick = () => $('cruscotto').showModal(); ALLESTIMENTI.forEach((x, i) => $('allest').add(new Option(`${i + 1} · ${x.nome}`, i))); $('allest').onchange = e => { audio.avvia(); op.metti('allest', +e.target.value); e.target.blur(); };
$('prova').onclick = () => { audio.avvia(); corpoP.classList.add('gioca'); occhiPC(true, true); statoPC(); posaBlocco(0); blocca(); audio.parla('pc', true); msg.di('Clicca le prese PARTENZA: sinistro mano sinistra, destro mano destra', 8); };
$('torna').onclick = () => { sblocca(); corpoP.classList.remove('gioca'); tasti.clear(); }; $('bVista').onclick = cambiaVista;
// dopo un comando della barra il mouse torna nel gioco
$('barra').addEventListener('click', e => { const x = e.target.closest('button'); if (!x) return; x.blur(); if (!['bMenu', 'bCarr', 'torna', 'bVista'].includes(x.id)) blocca(); });
function pcCamera(dt) {
  camera.rotation.set(mouse.x, mouse.y, 0, 'YXZ'); const t = (x, y) => tasti.has(x) || tasti.has(y) ? 1 : 0, v = V(t('d', 'arrowright') - t('a', 'arrowleft'), 0, t('s', 'arrowdown') - t('w', 'arrowup')), va = v.lengthSq() > 0; if (va) v.normalize().applyAxisAngle(UP, mouse.y);
  testaL.set(0, 1.65, 0); testaQ.copy(camera.quaternion); camera.position.copy(testaL); rig.y = 0;
  if (S.occhi) {
    const L = atl.libero, puo = va && !S.pausa && !S.dopo && atl.modo === 'terra' && !atl.att && !atl.gessoT; L.yaw = mouse.y; L.muove = puo;
    if (puo) { atl.meta = atl.coda = null; const y = rig.p.y, x = rig.p.x, z = rig.p.z; rig.p.copy(atl.pos).addScaledVector(v, dt * 1.7); contieni(); atl.pos.x = testaW.x; atl.pos.z = testaW.z; rig.p.set(x, y, z); }
  } else if (va && !S.pausa) rig.p.addScaledVector(v, dt * 2.4);
  rigG.position.copy(rig.p); rigG.rotation.y = 0; rigG.updateMatrixWorld(true);
  const attivo = giocaPC() && !mouse.tocco && !S.pausa, ry = attivo ? raggioMouse() : null, sc = ry && !(S.occhi && atl.attaccato) ? schermo.punta(ry.origin, ry.direction) : null, h = ry && !sc ? cercaPresa(ry.origin, ry.direction) : null, r = raggi[0]; schermo.evidenzia(sc ? sc.zona : -1);
  r.an.visible = !!h; if (h) { r.an.position.copy(h.pos).addScaledVector(h.n, h.d + .01); r.an.quaternion.setFromUnitVectors(a.set(0, 0, 1), h.n); r.an.scale.setScalar(h.r * 1.4); }
}

// ---------------------------------------------------------------- CICLO
let tPrec = 0;
function ciclo(t, frame) {
  const dt = Math.min(.05, Math.max(.001, (t - tPrec) / 1000)); tPrec = t; ora = t / 1000; if (!S.pronto) { renderer.render(scene, camera); return; } passo(dt, frame);
}
function passo(dt, frame) {
  const vr = renderer.xr.isPresenting; S.vig *= Math.exp(-dt * 7); S.pausa = !vr && inPausa(); if (vr) leggi(frame); else pcCamera(dt); mondoCoord();
  if (vr) toccaSchermo(); if (vr) { if (premuto(1, 4) && !S.menu) cambiaVista(); if (premuto(1, 5)) S.menu ? chiudiMenu() : apriMenu(); }
  if (S.dopo) { S.buio = Math.min(1, S.buio + dt / .18); if (S.buio >= 1) { const f = S.dopo; S.dopo = null; f(); mondoCoord(); } } else S.buio = Math.max(0, S.buio - dt / .28);
  if (S.vista === 'prima') { const v = primaPersona(dt); S.vig = Math.max(S.vig, v); maniPrima(dt); } else allenatore(dt);
  if (S.occhi) { testaOcchi(1 - Math.exp(-dt * 18)); mondoCoord(); }
  if (!vr) pcHud();
  if (vr) disegnaRaggi(); disegnaSegni();
  for (const k of comparse) k.aggiorna(dt, testaW, ora, saluta); aggMani(dt); if (atl.modo === 'parete') { car.stimola(atl.H[0].presa?.campus ? .05 * dt : 0, 0, .03 * dt); } car.aggiorna(dt); atl.potenza = car.d.potenza / 100; if (!S.menu && !S.pausa) prep.aggiorna(dt, testaW); schermo.aggiorna(); disegnaAtleta(); ombraA.visible = S.vista === 'allenatore' && atl.pos.y < 2; aggMis(dt); nuv.agg(dt); msg.agg(dt);
  const co = op.val('comfort'); velo.material.uniforms.v.value = vr ? Math.min(1, S.vig) * [.25, .8, 1][co] : 0; velo.material.uniforms.n.value = S.buio; velo.visible = S.buio > .001 || velo.material.uniforms.v.value > .03;
  rigG.position.copy(rig.p); rigG.rotation.y = rig.y; S.fpsN++; S.fpsT += dt; if (S.fpsT > .5) { S.fps = Math.round(S.fpsN / S.fpsT); if (fpsP.m.visible) fpsP.scrivi(`${S.fps} fps`); S.fpsN = S.fpsT = 0; }
  renderer.render(scene, camera);
}

// ---------------------------------------------------------------- INGRESSO IN VR
let sess = null;
async function entra() {
  try {
    if (S.occhi) occhiPC(false, true); audio.avvia(); renderer.xr.setFramebufferScaleFactor(op.val('ris')); sess = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'] }); sess.addEventListener('end', fineVR); await renderer.xr.setSession(sess); S.ris = op.val('ris'); applica();
    let n = 0; const att = () => { if (n++ < 12) return setTimeout(att, 50); S.vista = 'prima'; const B = BLOCCHI[0], w = PARETI[B.w]; atl.lascia(0); atl.lascia(1); atl.modo = 'terra'; atl.w = w; atl.aTerra(); S.aria = false; const p = V().copy(B.punto).addScaledVector(w.n, 1.5); mettiTesta(p, verso(V().copy(p).add(w.n), p), pavimentoY(p.x, p.z)); applica('atleta'); audio.parla('benvenuto', true); msg.di('Afferra le due prese PARTENZA tenendo premuti i grilletti', 7); }; att();
  } catch (e) { $('stato').textContent = `Non riesco ad avviare la VR (${e.message}). Ricarica la pagina e riprova.`; }
}
function fineVR() { S.menu = false; pan.chiudi(); S.vista = 'allenatore'; for (const r of raggi) r.l.visible = r.an.visible = false; msg.m.visible = false; rig.y = 0; atl.mossa = atl.coda = null; if (S.aria) { S.aria = false; atl.modo = 'terra'; } else if (!atl.attaccato) atl.modo = 'terra'; atl.assesta(); posizionaAllenatore(); applica('atleta'); velo.visible = false; document.body.classList.remove('gioca'); }
$('entra').onclick = entra;
addEventListener('resize', () => { if (renderer.xr.isPresenting) return; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

(async () => {
  const av = async s => { $('stato').textContent = s + '…'; await new Promise(r => setTimeout(r, 20)); };
  try {
    await av('Carico la sala'); mondo = await creaMondo(scene, renderer, av); mondo.allestisci(op.val('allest')); pulsantiBlocchi(); await av('Preparo l’atleta'); mani = [new Mano(0), new Mano(1)]; corpi = [new Corpo(false), new Corpo(true)]; mani.forEach(m => { m.colora(PELLI[1], 0, .3); scene.add(m.mesh); }); corpi.forEach(k => scene.add(...k.parti));
    comparse = [new Comparsa(scene, { id: 'barista', pos: V(5.5, SOP.y, 12.3), yaw0: -Math.PI / 2, giro: .7, raggio: 2.9, banco: true, bicchiere: true, donna: false, pelle: 1, maglia: '#2c4a3b', aspetto: { capelli: '#1c1614', passo: .018 } }), new Comparsa(scene, { id: 'ingresso', pos: V(4.75, SOP.y, 17.05), yaw0: -2.5, giro: .9, raggio: 3.2, donna: true, pelle: 0, maglia: '#ece7dc', aspetto: { capelli: '#6a4326', lunghi: true, pantaloni: '#31507e', passo: .0155 } })];
    const mister = new Comparsa(scene, { id: 'mister', pos: V(4.75, 0, 6.98), yaw0: Math.PI, giro: 1.1, raggio: 0, donna: false, pelle: 0, maglia: '#b3262a', aspetto: { capelli: '#5a4c40', passo: .018 } }); comparse.push(mister);
    schermo = new Schermo40(scene, car, { accendi, accesa: () => mondo.muro }); prep = new Preparatore(scene, { car, audio, msg, mondo, npc: mister, atl: () => atl, vista: () => S.vista });
    atl = new Arrampicatore(mondo, eventi); atl.preparazione = h => car.fatica(h); atl.w = PARETI[0];
    pan = new Pannello(op, [['Riprendi', chiudiMenu], ['Scendi dalla parete', () => { chiudiMenu(); S.vista === 'prima' ? (atl.lascia(0), atl.lascia(1), stacca()) : atl.cadi(); }], ['Vai all’ingresso', vaiSoppalco], ['Esci dalla VR', () => renderer.xr.getSession()?.end()], ['Parete 40°', () => vaiLuogo('muro')], ['Campus', () => vaiLuogo('campus')], ['Carriera', () => { pan.pag = 'carriera'; pan.disegna(); }]], vaiBlocco, car); pan.dormi = dormi; scene.add(pan.mesh);
    const B = BLOCCHI[0]; atl.pos.copy(B.punto).addScaledVector(PARETI[0].n, .65); atl.dir.copy(PARETI[0].n); S.pronto = true; atl.assesta(); applica(); posizionaAllenatore(); renderer.compile(scene, camera);
    const ok = await navigator.xr?.isSessionSupported('immersive-vr').catch(() => false); $('entra').disabled = !ok; $('prova').disabled = false; $('stato').textContent = ok ? 'Pronto. Premi “Entra in VR” con il visore, oppure “Gioca dal PC”.' : 'Pronto. Premi “Gioca dal PC”. Per la VR apri questa pagina dal browser del Quest 3.'; $('entra').classList.toggle('primo', !!ok); $('prova').classList.toggle('primo', !ok); if (!ok) $('entra').before($('prova'));
  } catch (e) { console.error(e); $('stato').textContent = `Errore nel caricamento: ${e.message}`; }
})();
renderer.setAnimationLoop(ciclo);
window.__gioco = { car, vaiLuogo, accendi, get schermo() { return schermo; }, get prep() { return prep; }, pav: pavimentoY, get comparse() { return comparse; }, vaiSoppalco, contieni, occhiPC, comanda, tasti, raggi, S, C, rig, op, renderer, scene, camera, get atl() { return atl; }, get mondo() { return mondo; }, get mani() { return mani; }, get corpi() { return corpi; }, get pan() { return pan; }, BLOCCHI, passo, vaiBlocco, vaiAllenatore, vaiPrima, apriMenu, mouse, testaW };
