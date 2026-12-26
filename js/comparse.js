// PERSONAGGI DI CONTORNO (inventati): il barista dell'angolo birra e la ragazza all'ingresso
import * as T from '../lib/three.module.min.js?v=6';
import { Corpo, Mano, PELLI } from './corpo.js?v=6';
import { quatMano } from './arrampicatore.js?v=6';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0), a = V(), b = V(), f = V(), F = V(), P = V(), G = V();
export class Comparsa {
  constructor(scene, o) {
    Object.assign(this, o); this.k = new Corpo(o.donna, o.aspetto); this.k.colora(PELLI[o.pelle], o.maglia); this.mani = [new Mano(0, .0040, true), new Mano(1, .0040, true)]; for (const m of this.mani) { m.colora(PELLI[o.pelle], 0, 0); if (o.donna) m.mesh.scale.set(.82, .93, .84); scene.add(m.mesh); }
    this.bocca = new T.Mesh(new T.SphereGeometry(.021, 10, 8), new T.MeshBasicMaterial({ color: '#7a2f2a' })); this.bocca.matrixAutoUpdate = false; scene.add(this.k.mesh, this.k.occhi, ...(this.k.ciuffi ? [this.k.ciuffi] : []), this.bocca);
    if (o.bicchiere) { const g = new T.Group(), c = (r, h, y, col) => { const m = new T.Mesh(new T.CylinderGeometry(r, r * .9, h, 14), new T.MeshPhongMaterial({ color: col, shininess: 60 })); m.position.y = y; g.add(m); }; c(.036, .13, 0, '#eda21c'); c(.038, .028, .078, '#f7f2e6'); scene.add(g); this.bic = g; }
    this.yaw = this.yaw0; this.t = Math.random() * 5; this.parla = 0; this.gesto = 0; this.pronto = true; this.ult = -99; this.sg = V().copy(this.pos).setY(this.pos.y + 1.5); this.p = { bacino: V(), petto: V(), su: V(0, 1, 0), suB: V(0, 1, 0), dx: V(), dxB: V(), tors: 0, terra: true, w: null, sguardo: this.sg, spalle: [V(), V()], polsi: [V(), V()], caviglie: [V(), V()], punte: [V(), V()] }; this.primo = true;
  }
  get parti() { return [this.k.mesh, this.k.occhi, this.bocca, ...(this.k.ciuffi ? [this.k.ciuffi] : []), ...this.mani.map(m => m.mesh), ...(this.bic ? [this.bic] : [])]; }
  aggiorna(dt, testa, ora, di) {
    const d = Math.hypot(testa.x - this.pos.x, testa.z - this.pos.z), qui = Math.abs(testa.y - this.pos.y - 1.55) < 1.3, vis = d < 15; if (vis !== this.vis) { this.vis = vis; for (const m of this.parti) m.visible = vis; } if (!vis) return; this.t += dt;
    if (d > this.raggio + 1.2 || !qui) this.pronto = true; if (this.pronto && qui && d < this.raggio && ora - this.ult > 12) { this.pronto = false; this.ult = ora; this.parla = di(this); this.gesto = this.parla + .8; }
    this.parla = Math.max(0, this.parla - dt); this.gesto = Math.max(0, this.gesto - dt); const g = Math.min(1, this.gesto * 2.5); this.g = (this.g || 0) + (g - (this.g || 0)) * (1 - Math.exp(-dt * 6));
    let y = Math.atan2(testa.x - this.pos.x, testa.z - this.pos.z) - this.yaw0; y = Math.atan2(Math.sin(y), Math.cos(y)); const vede = qui && d < 6 && Math.abs(y) < 2, tg = this.yaw0 + (vede ? Math.max(-this.giro, Math.min(this.giro, y)) : 0); this.yaw += (tg - this.yaw) * (1 - Math.exp(-dt * 2.5));
    f.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); const p = this.p, on = Math.sin(this.t * .7) * .012, re = Math.sin(this.t * 1.7) * .004; p.dx.crossVectors(f, UP).normalize(); p.dxB.copy(p.dx); p.bacino.copy(this.pos).addScaledVector(p.dx, on * 1.6); p.bacino.y += .935; p.su.copy(UP).addScaledVector(p.dx, -on * 1.2).normalize(); p.petto.copy(p.bacino).addScaledVector(p.su, .35 + re);
    if (vede) a.copy(testa); else a.copy(this.pos).addScaledVector(f, 2).addScaledVector(p.dx, Math.sin(this.t * .3)).setY(this.pos.y + 1.5); this.sg.lerp(a, this.primo ? 1 : 1 - Math.exp(-dt * 4));
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1, sp = p.spalle[i].copy(p.petto).addScaledVector(p.dx, s * this.k.sp).addScaledVector(p.su, .115); if (this.banco) a.copy(p.petto).addScaledVector(p.dx, s * .23).addScaledVector(UP, -.17).addScaledVector(f, .33); else a.copy(p.petto).addScaledVector(p.dx, s * (this.k.sp + .06)).addScaledVector(UP, -.37).addScaledVector(f, .05);
      let salu = 0; if (i) { if (this.bic) { b.copy(p.petto).addScaledVector(p.dx, .12).addScaledVector(UP, .02).addScaledVector(f, .42); a.lerp(b, this.g); } else { b.copy(p.petto).addScaledVector(p.dx, .30 + .05 * Math.sin(this.t * 9) * this.g).addScaledVector(UP, .27).addScaledVector(f, .20); a.lerp(b, this.g); salu = this.g; } }
      p.polsi[i].lerp(a, this.primo ? 1 : 1 - Math.exp(-dt * 9)); G.setFromMatrixPosition(this.k.ossa[5 + i].matrixWorld); if (this.primo) G.copy(sp); F.subVectors(p.polsi[i], G).normalize(); if (!this.banco && salu <= .3) F.addScaledVector(UP, -.45).normalize(); P.copy(p.dx).multiplyScalar(-s); if (salu > .3) { F.addScaledVector(UP, .45).addScaledVector(p.dx, .10 * Math.sin(this.t * 9)).normalize(); P.copy(f); } else if (this.banco && !(i && this.g > .3)) { F.copy(f); P.copy(UP).negate(); } else if (this.bic && i) F.copy(f).addScaledVector(p.dx, -.2).normalize();
      P.addScaledVector(F, -P.dot(F)).normalize(); const m = this.mani[i]; quatMano(F, P, m.mesh.quaternion); m.mesh.position.copy(p.polsi[i]); m.forma(this.bic && i && this.g > .3 ? 'anello' : null, salu > .3 ? .04 : .2, dt);
      if (this.bic && i) { this.bic.visible = this.g > .15; this.bic.position.copy(p.polsi[1]).addScaledVector(F, .085).addScaledVector(P, .045); }
      p.punte[i].copy(this.pos).addScaledVector(p.dx, s * .115).addScaledVector(f, .10); p.punte[i].y += .035; p.caviglie[i].copy(p.punte[i]).addScaledVector(f, -.122); p.caviglie[i].y += .058;
    }
    this.primo = false; this.k.posa(p); const te = this.k.ossa[2].matrixWorld, ap = this.parla > 0 ? .5 + .5 * Math.abs(Math.sin(this.t * 11) * Math.sin(this.t * 6.3)) : .16; this.bocca.matrix.copy(te).multiply(M.makeScale(1, ap * .55, .45).setPosition(0, .088, this.aspetto?.barba ? -.108 : -.098)); this.bocca.matrixWorldNeedsUpdate = true;
  }
}
const M = new T.Matrix4();
