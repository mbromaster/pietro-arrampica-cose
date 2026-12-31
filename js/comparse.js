// PERSONAGGI DI CONTORNO (inventati): il barista dell'angolo birra e la ragazza all'ingresso
import * as T from '../lib/three.module.min.js?v=151';
import { Corpo, Mano, PELLI } from './corpo.js?v=151';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0), a = V(), b = V(), f = V(), F = V(), P = V();
export class Comparsa {
  constructor(scene, o) {
    Object.assign(this, o); this.k = new Corpo(o.donna, o.aspetto); this.k.colora(PELLI[o.pelle], o.maglia); this.mani = [new Mano(0, .0042), new Mano(1, .0042)]; for (const m of this.mani) { m.colora(PELLI[o.pelle], 0, 0); if (o.donna) m.mesh.scale.set(.82, .93, .84); scene.add(m.mesh); }
    this.bocca = new T.Mesh(new T.SphereGeometry(.0165, 12, 8), new T.MeshBasicMaterial({ color: '#7a2f2a' })); this.bocca.matrixAutoUpdate = false; scene.add(this.k.mesh, this.k.testa, this.bocca); this.k.mesh.visible = this.k.testa.visible = true;
    if (o.bicchiere) { const g = new T.Group(), c = (r, h, y, col) => { const m = new T.Mesh(new T.CylinderGeometry(r, r * .9, h, 14), new T.MeshPhongMaterial({ color: col, shininess: 60 })); m.position.y = y; g.add(m); }; c(.036, .13, 0, '#eda21c'); c(.038, .028, .078, '#f7f2e6'); scene.add(g); this.bic = g; }
    this.yaw = this.yaw0; this.t = Math.random() * 5; this.parla = 0; this.gesto = 0; this.pronto = true; this.ult = -99; this.sg = V().copy(this.pos).setY(this.pos.y + 1.5); this.p = { bacino: V(), petto: V(), su: V(0, 1, 0), suB: V(0, 1, 0), dx: V(), dxB: V(), tors: 0, terra: true, w: null, sguardo: this.sg, spalle: [V(), V()], polsi: [V(), V()], palmi: [V(), V()], fless: [-6, -6], caviglie: [V(), V()], punte: [V(), V()] }; this.primo = true;
  }
  get parti() { return [this.k.mesh, this.k.testa, this.bocca, ...this.mani.map(m => m.mesh), ...(this.bic ? [this.bic] : [])]; }
  // fw = direzione dello sguardo: chi è alle spalle non si disegna (guardando molto in alto o in basso si vede tutt'intorno)
  aggiorna(dt, testa, ora, di, fw) {
    const d = Math.hypot(testa.x - this.pos.x, testa.z - this.pos.z), qui = Math.abs(testa.y - this.pos.y - 1.55) < 1.3, vis = d < 15 && (!fw || d < 2 || Math.abs(fw.y) > .72 || (this.pos.x - testa.x) * fw.x + (this.pos.z - testa.z) * fw.z > -.12 * d); if (vis !== this.vis) { this.vis = vis; for (const m of this.parti) m.visible = vis; } if (!vis) return; this.t += dt;
    if (d > this.raggio + 1.2 || !qui) this.pronto = true; if (this.pronto && qui && d < this.raggio && ora - this.ult > 12) { this.pronto = false; this.ult = ora; this.parla = di(this); this.gesto = this.parla + .8; }
    this.parla = Math.max(0, this.parla - dt); this.gesto = Math.max(0, this.gesto - dt); const g = Math.min(1, this.gesto * 2.5); this.g = (this.g || 0) + (g - (this.g || 0)) * (1 - Math.exp(-dt * 6));
    let y = Math.atan2(testa.x - this.pos.x, testa.z - this.pos.z) - this.yaw0; y = Math.atan2(Math.sin(y), Math.cos(y)); const vede = qui && d < 6 && Math.abs(y) < 2, tg = this.yaw0 + (vede ? Math.max(-this.giro, Math.min(this.giro, y)) : 0); this.yaw += (tg - this.yaw) * (1 - Math.exp(-dt * 2.5));
    f.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); const p = this.p, on = Math.sin(this.t * .7) * .012, re = Math.sin(this.t * 1.7) * .004; p.dx.crossVectors(f, UP).normalize(); p.dxB.copy(p.dx); p.bacino.copy(this.pos).addScaledVector(p.dx, on * 1.6); p.bacino.y += .935; p.su.copy(UP).addScaledVector(p.dx, -on * 1.2).normalize(); p.petto.copy(p.bacino).addScaledVector(p.su, .35 + re);
    if (vede) a.copy(testa); else a.copy(this.pos).addScaledVector(f, 2).addScaledVector(p.dx, Math.sin(this.t * .3)).setY(this.pos.y + 1.5); this.sg.lerp(a, this.primo ? 1 : 1 - Math.exp(-dt * 4));
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1, sp = p.spalle[i].copy(p.petto).addScaledVector(p.dx, s * this.k.sp).addScaledVector(p.su, .115); if (this.banco > 0 && this.banco !== true) a.copy(p.petto).addScaledVector(p.dx, s * .19).addScaledVector(f, .30).setY(this.pos.y + this.banco + .045); else if (this.banco) a.copy(p.petto).addScaledVector(p.dx, s * .23).addScaledVector(UP, -.17).addScaledVector(f, .33); else a.copy(p.petto).addScaledVector(p.dx, s * (this.k.sp + .06)).addScaledVector(UP, -.37).addScaledVector(f, .05);
      let salu = 0; P.copy(p.dx).multiplyScalar(-s); p.fless[i] = -6; if (this.banco) { P.copy(UP).negate(); p.fless[i] = -18; }
      if (i) { if (this.bic) { b.copy(p.petto).addScaledVector(p.dx, .13).addScaledVector(UP, -.02).addScaledVector(f, .36); a.lerp(b, this.g); if (this.g > .3) { P.copy(p.dx).negate(); p.fless[1] = -10; } } else { b.copy(p.petto).addScaledVector(p.dx, .31 + .045 * Math.sin(this.t * 9) * this.g).addScaledVector(UP, .20).addScaledVector(f, .17); a.lerp(b, this.g); salu = this.g; if (salu > .3) { P.copy(f); p.fless[1] = -12; } } }
      if (i && this.alza > 0) { this.alza -= dt; a.copy(p.petto).addScaledVector(p.dx, .20).addScaledVector(UP, .58).addScaledVector(f, .10); P.copy(f); p.fless[1] = -8; }
      p.palmi[i].copy(P); p.polsi[i].lerp(a, this.primo ? 1 : 1 - Math.exp(-dt * 9));
      p.punte[i].copy(this.pos).addScaledVector(p.dx, s * .115).addScaledVector(f, .10); p.punte[i].y += .035; p.caviglie[i].copy(p.punte[i]).addScaledVector(f, -.122); p.caviglie[i].y += .058;
    }
    p.dt = dt; this.k.posa(p); for (let i = 0; i < 2; i++) { const m = this.mani[i], G2 = p.qmani[i]; m.mesh.position.copy(p.polsi[i]); m.mesh.quaternion.copy(G2); m.avambraccio(F.subVectors(p.polsi[i], p.gomiti[i]).normalize()); m.forma(this.bic && i && this.g > .3 ? 'anello' : null, i && !this.bic && this.g > .3 ? .04 : .2, dt); if (this.bic && i) { this.bic.visible = this.g > .15; this.bic.position.copy(p.polsi[1]).addScaledVector(b.set(0, 1, 0).applyQuaternion(G2), .085).addScaledVector(b.set(0, 0, 1).applyQuaternion(G2), .045); } }
    this.primo = false; const te = this.k.ossa[2].matrixWorld, ap = this.parla > 0 ? .5 + .5 * Math.abs(Math.sin(this.t * 11) * Math.sin(this.t * 6.3)) : .16; this.bocca.matrix.copy(te).multiply(M.makeScale(1, ap * .55, .45).setPosition(0, .0406, -.0896)); this.bocca.matrixWorldNeedsUpdate = true;
  }
}
const M = new T.Matrix4();
// OMBRE DI CONTATTO: una macchia sfumata ripetuta sotto scarpe e corpi, con un solo disegno per tutti i personaggi
export class Ombre {
  constructor(scene, n = 32) {
    const g = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); this.f = new T.InstancedBufferAttribute(new Float32Array(n), 1); g.setAttribute('forza', this.f); this.n = n; this.k = 0;
    this.m = new T.InstancedMesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'attribute float forza;varying vec3 u;void main(){u=vec3(uv*2.-1.,forza);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 u;void main(){gl_FragColor=vec4(0.,0.,0.,u.z*smoothstep(1.,.1,length(u.xy)));}' }), n); this.m.frustumCulled = false; this.m.count = 0; this.m.renderOrder = 1; scene.add(this.m);
  }
  via() { this.k = 0; }
  metti(x, y, z, lx, lz, yaw, f) { if (this.k >= this.n || f < .02) return; M.makeRotationY(yaw).scale(b.set(lx, 1, lz)).setPosition(x, y, z); this.m.setMatrixAt(this.k, M); this.f.setX(this.k++, f); }
  // p = posa del corpo, y = altezza del pavimento, s = scala; largo = anche l'ombra grande sotto il bacino
  corpo(p, y, s = 1, largo) {
    if (!p.bacino || !p.caviglie[1] || !p.punte[1]) return;          // posa non ancora calcolata
    if (largo) { const h = p.bacino.y - y; this.metti(p.bacino.x, y + .007, p.bacino.z, (.75 + h * .3) * s, (.75 + h * .3) * s, 0, Math.max(0, .46 - h * .13)); }
    for (let i = 0; i < 2; i++) { const c = p.caviglie[i], t = p.punte[i], h = Math.max(0, Math.min(t.y - .025 * s, c.y - .085 * s) - y); if (h > .16) continue; a.copy(c).lerp(t, .40); this.metti(a.x, y + .009, a.z, .17 * s, .36 * s, Math.atan2(t.x - c.x, t.z - c.z), .72 * (1 - h / .16)); }
  }
  fine() { this.m.count = this.k; this.m.instanceMatrix.needsUpdate = true; this.f.needsUpdate = true; }
}
