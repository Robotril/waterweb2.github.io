// The dunk lab: one player, one basket, and any dunk in the library on a loop, so a package can be seen before it is worn.
import { shootAt, holdAt, dribAt } from './acts.js';
import { THREE, V3, clamp, lerp, rnd, newScene, view, sfx, damp } from './core.js';
import { Baller, makeBall } from './baller.js';
import { HOOP, buildCourt } from './world.js';
import { DK, plan, step } from './dunks.js';
const SPOT = { front: [.5, 4.6], wing: [2.3, 4.1], base: [2.9, 1.9], under: [2.7, 2.1] };
export class DunkLab {
  constructor({ look, team, id, hang, swing }) {
    this.menu = true; this.scene = newScene('#0e1218', { sun: 2.9, hemi: 1.45, fog: [24, 48] }); this.camera = new THREE.PerspectiveCamera(40, view.w / view.h, .1, 120); this.court = buildCourt(this.scene, { c1: team.c1, c2: team.c2, id: team.id, logo: (team.name || 'BLACKTOP').toUpperCase() });
    this.b = new Baller({ ...look, c1: team.c1, c2: team.c2 }); this.scene.add(this.b.root); this.ball = makeBall(); this.scene.add(this.ball); this.hang = hang; this.swing = swing; this.set(id);
  }
  exit() { } set(id, hang, swing) { this.D = DK[id] || DK.one; if (hang !== undefined) { this.hang = hang; this.swing = swing; } this.t = 0; this.F = null; }
  spot() { const D = this.D; return D.ang === 'under' ? 'under' : D.ang === 'base' ? 'base' : D.still || D.put ? 'still' : 'front'; }
  update(dt) {
    this.court.update(dt); const { b, D, ball } = this, k = this.spot(), S = k === 'still' ? [.3, 2.75] : D.far > 1 ? [.2, 6.1] : SPOT[k]; this.t += dt; const run = k === 'still' ? .7 : 1, ang = Math.atan2(S[0] - HOOP.x, S[1] - HOOP.z), dir = k === 'under' ? V3(-1, 0, -.05).normalize() : V3(-Math.sin(ang), 0, -Math.cos(ang)), v = 5.4;
    if (this.t < run) { const back = k === 'still' ? 0 : (run - this.t) * v; b.root.position.set(S[0] - dir.x * back, 0, S[1] - dir.z * back); b.yaw = Math.atan2(dir.x, dir.z); const w = Math.abs(Math.cos(this.t * 7)); const nw = b.want && !D.oop; if (nw) k === 'still' ? holdAt(b, dt, ball.position, { crouch: .5 }) : dribAt(b, dt, ball.position, { vx: dir.x * v, vz: dir.z * v, crouch: .2 }); else b.pose(dt, k === 'still' || D.oop ? { crouch: k === 'still' ? .5 : 0, vx: k === 'still' ? 0 : dir.x * v, vz: k === 'still' ? 0 : dir.z * v, ...(D.oop ? {} : { rh: V3(-.14, 1.05, .37), lh: V3(.14, 1.05, .37) }) } : { vx: dir.x * v, vz: dir.z * v, rh: V3(-.4, Math.max(.7, .3 + w * .7), .45), crouch: .3 }); if (D.oop) ball.position.set(-3.6, 1.3, 7.4); else if (!nw) b.toWorld(k === 'still' ? V3(0, 1.1, .42) : V3(-.42, .15 + w * .78, .5), ball.position); this.hit = 0; }
    else {
      if (!this.F) { this.F = plan(b, D, b.root.position, HOOP, { yaw: b.yaw, side: k, hang: this.hang ?? .3, swing: this.swing }); this.bv = V3(); this.p0 = ball.position.clone(); } const F = this.F, t = this.t - run, ph = step(F, t, dt, ball), tc = D.oop ? F.g + F.rise * D.at : 0;
      if (D.oop && t < tc) { const u = clamp(t / tc), g = ball.position.clone(), gl = V3(.12, 3.62, HOOP.z - .24); if (D.glass) { if (u < .7) { const q = u / .7; ball.position.lerpVectors(this.p0, gl, q); ball.position.y += Math.sin(q * Math.PI) * 1.1; } else ball.position.lerpVectors(gl, g, (u - .7) / .3); } else { ball.position.lerpVectors(this.p0, g, u); ball.position.y += Math.sin(u * Math.PI) * 1.2; } }
      if (t >= F.hit) { if (!this.hit) { this.hit = 1; sfx.slam(); this.court.hoop.shake(1.4); this.court.hoop.swish(1); this.bv.set((HOOP.x - ball.position.x) * 9, -4, (HOOP.z - ball.position.z) * 9); } const B = ball.position; if (B.y > 2.5) { this.bv.x = (HOOP.x - B.x) * 18; this.bv.z = (HOOP.z - B.z) * 18; } this.bv.y -= 11 * dt; B.addScaledVector(this.bv, dt); if (B.y < .15) { B.y = .15; this.bv.y = Math.abs(this.bv.y) * .6; } }
      if (ph === 'done' && t > F.hit + F.hang + 1.3) { this.t = 0; this.F = null; }
    }
    const P = b.root.position, c = this.camera, side = k === 'under' ? 1 : -1; c.position.set(side * 3.7, 1.9, view.tall ? 7.4 : 5.6); c.lookAt(.1, 1.75 + P.y * .15, HOOP.z + .5); c.fov = view.tall ? 52 : 40; const g = document.querySelector('#screen.shell #fig'); if (g) { const r = g.getBoundingClientRect(), k = view.h / innerHeight; c.fov = 46; c.setViewOffset(view.w, view.h, view.w / 2 - (r.left + r.width / 2) * k, view.h / 2 - (r.top + r.height * .6) * k, view.w, view.h); c.updateProjectionMatrix(); return; } const e = document.querySelector('#screen:not([hidden]) .panel'), pw = e && !view.tall ? Math.min(view.w * .7, e.offsetWidth) : 0; pw ? c.setViewOffset(view.w, view.h, -pw / 2, 0, view.w, view.h) : view.tall && e ? c.setViewOffset(view.w, view.h, 0, view.h * .22, view.w, view.h) : c.clearViewOffset(); c.updateProjectionMatrix();
  }
}
