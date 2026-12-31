// FORME: volumi e macro prese da gara, disegnati dal codice. Coordinate locali: x a destra, y in su, z verso la sala; la base sta sulla parete (z = 0)
import * as T from '../lib/three.module.min.js?v=151';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
// ogni forma è una lista di triangoli { p: [V, V, V], n: [V, V, V] | null (piatto), c: ruolo del colore (0 principale, 1 secondario, 2 terzo) }
const tri = (a, b, c, col = 0, n = null) => ({ p: [a, b, c], n, c: col });
function superficie(nu, nv, f, col = () => 0, chiusa = false) {          // superficie liscia: f(u, v) con u, v da 0 a 1
  const P = [], N = [], T_ = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(f(i / nu, j / nv));
  const at = (i, j) => P[j * (nu + 1) + (chiusa ? (i + nu) % nu : Math.min(nu, Math.max(0, i)))];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = at(i + 1, j).clone().sub(at(i - 1, j)), b = P[Math.min(nv, j + 1) * (nu + 1) + i].clone().sub(P[Math.max(0, j - 1) * (nu + 1) + i]), n = a.cross(b); N.push(n.lengthSq() < 1e-14 ? null : n.normalize()); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const k = [j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i], c = col((i + .5) / nu, (j + .5) / nv);
    for (const [a, b, d] of [[k[0], k[1], k[2]], [k[0], k[2], k[3]]]) { const e1 = P[b].clone().sub(P[a]), e2 = P[d].clone().sub(P[a]), fn = e1.cross(e2); if (fn.lengthSq() < 1e-14) continue; fn.normalize(); T_.push(tri(P[a], P[b], P[d], c, [a, b, d].map(q => N[q] || fn))); }
  }
  let vol = 0; const x = V(); for (const t of T_) vol += t.p[0].dot(x.crossVectors(t.p[1], t.p[2])); if (vol < 0) for (const t of T_) { [t.p[1], t.p[2]] = [t.p[2], t.p[1]]; [t.n[1], t.n[2]] = [t.n[2], t.n[1]]; }          // facce verso l'esterno
  const f1 = V(), e1 = V(), e2 = V(); let g = 0; for (const t of T_) { f1.crossVectors(e1.subVectors(t.p[1], t.p[0]), e2.subVectors(t.p[2], t.p[0])); g += f1.dot(t.n[0]); } if (g < 0) { const fatti = new Set(); for (const t of T_) for (const n of t.n) if (!fatti.has(n)) { fatti.add(n); n.negate(); } } return T_;
}
export const FORME = {
  // disco bombato, con anello o centro di un altro colore
  cupola: ({ r = .4, d = .26, anello = 0, foro = 0 }) => { const q = [[0, 1], [.35, .985], [.62, .92], [.82, .76], [.94, .5], [1, .2], [1, 0]]; const L = v => { const x = v * (q.length - 1), i = Math.min(q.length - 2, Math.floor(x)), f = x - i; return [q[i][0] + (q[i + 1][0] - q[i][0]) * f, q[i][1] + (q[i + 1][1] - q[i][1]) * f]; };
    return superficie(32, 14, (u, v) => { const [a, z] = L(v), w = u * Math.PI * 2, giu = foro ? Math.max(0, 1 - (a * r / foro) ** 2) * d * .55 : 0; return V(Math.cos(w) * a * r, Math.sin(w) * a * r, z * d - giu); }, (u, v) => { const a = L(v)[0]; return foro && a * r < foro ? 1 : anello && Math.abs(a - .72) < anello ? 1 : 0; }, true); },
  // mezzaluna: labbro in alto da tenere, corpo che sporge
  luna: ({ R = .62, a = .95, g = .15, d = .24, c = 0 }) => superficie(30, 12, (u, v) => { const f = (u - .5) * 2 * a, sp = g * Math.pow(Math.max(0, Math.cos((u - .5) * Math.PI)), .55) + .006, w = v * Math.PI, y0 = R - Math.cos(f) * R, x0 = Math.sin(f) * R, k = Math.cos(w); return V(x0 - Math.sin(f) * sp * -k * -1, y0 + Math.cos(f) * sp * k, Math.sin(w) * d * Math.pow(sp / g, .7) * (1 + .22 * Math.max(0, k))); }, (u, v) => c && v < .3 ? 1 : 0),
  // pillola lunga
  pillola: ({ l = .5, g = .08, d = .11 }) => superficie(28, 10, (u, v) => { const x = (u - .5) * l, e = Math.max(0, Math.abs(x) - (l / 2 - g)) / g, sp = g * Math.sqrt(Math.max(0, 1 - e * e)), w = v * Math.PI; return V(x, Math.cos(w) * sp, Math.sin(w) * d * (sp / g)); }),
  // goccia o fagiolo: ellissoide schiacciato e piegato
  goccia: ({ a = .34, b = .22, d = .24, piega = .5, punta = .25 }) => superficie(30, 12, (u, v) => { const w = u * Math.PI * 2, r = Math.sin(v * Math.PI / 2), x = Math.cos(w) * r, y = Math.sin(w) * r, z = Math.cos(v * Math.PI / 2), k = 1 - punta * x; return V(x * a, y * b * k + piega * (x * x - .3) * b, Math.pow(z, .72) * d * k); }, (u, v) => v < .34 ? 1 : 0, true),
  // piramide: base a piacere e una cima
  piramide: ({ base, cima }) => { const B = base.map(([x, y]) => V(x, y, 0)), C = V(...cima), T_ = []; for (let i = 0; i < B.length; i++) T_.push(tri(B[i], B[(i + 1) % B.length], C, 0)); return T_; },
  // prisma: base e coperchio con lo stesso numero di lati, coperchio inclinato a piacere
  prisma: ({ base, cima }) => { const B = base.map(([x, y]) => V(x, y, 0)), C = cima.map(q => V(...q)), n = B.length, T_ = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n; T_.push(tri(B[i], B[j], C[j]), tri(B[i], C[j], C[i])); } for (let i = 1; i < n - 1; i++) T_.push(tri(C[0], C[i], C[i + 1], 2)); return T_; },
};
// taglia un triangolo piatto con un piano: tiene la parte dove v·n > d
function mezzo(P, n, d) { const O = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], da = a.dot(n) - d, db = b.dot(n) - d; if (da >= 0) O.push(a); if ((da > 0 && db < 0) || (da < 0 && db > 0)) O.push(a.clone().lerp(b, da / (da - db))); } return O; }
// strisce oblique sui volumi piatti: ruolo 0 e 1 alternati
export function righe(T_, ang = .8, passo = .14, da = 0, tutto = false) {
  const n = V(Math.cos(ang), Math.sin(ang), .35).normalize(), O = []; for (const t of T_) { if (t.n || (t.c === 2 && !tutto)) { O.push(t); continue; } const v = t.p.map(p => p.dot(n)), a = Math.floor(Math.min(...v) / passo), b = Math.ceil(Math.max(...v) / passo); for (let k = a; k < b; k++) { let P = mezzo(t.p, n, k * passo); if (P.length < 3) continue; P = mezzo(P, n.clone().negate(), -(k + 1) * passo); for (let i = 1; i < P.length - 1; i++) O.push(tri(P[0], P[i], P[i + 1], (((k + da) % 2) + 2) % 2)); } } return O;
}
