// Every person in the game, on the court and off it: the low-poly body from poly.js, posed every frame with two-bone IK.
import { THREE, V3, mat, mesh, box, canvasTex, clamp, damp, lerp } from './core.js';
import { MOCAP } from './mocap.js';
import { polyBody, express } from './poly.js';
import { outfit } from './wardrobe.js';
export function bake(g, M) { // merge a joint's solid pieces into one mesh, so a player costs about 14 draws instead of 45. Every face is flat
  const ms = g.children.filter(o => o.isMesh && !o.material.map); if (!ms.length) return; let n = 0; const gs = ms.map(o => { o.updateMatrix(); const k = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix); n += k.attributes.position.count; return k; });
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let i = 0; gs.forEach((k, j) => { P.set(k.attributes.position.array, i * 3); N.set(k.attributes.normal.array, i * 3); const c = ms[j].material.color; if (k.attributes.color) C.set(k.attributes.color.array, i * 3); else for (let v = 0; v < k.attributes.position.count; v++) c.toArray(C, (i + v) * 3); i += k.attributes.position.count; k.dispose(); });
  const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(P, 3)); b.setAttribute('normal', new THREE.BufferAttribute(N, 3)); b.setAttribute('color', new THREE.BufferAttribute(C, 3)); b.computeVertexNormals(); ms.forEach(o => o.isMesh && g.remove(o)); mesh(b, M, 0, 0, 0, g);
}
const DOWN = V3(0, -1, 0), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), X = V3(1, 0, 0), t = V3(), d = V3();
// feet in the air: [right, left] as x, y, z
const LEGS = { two: [[0, .34, -.3], [0, .3, -.34]], jack: [[-.28, .2, .1], [.28, .16, -.16]], bike: [[-.02, .6, .22], [.02, .06, -.16]], str: [[0, .04, .02], [0, .02, -.04]], split: [[-.12, .42, .42], [.12, .26, -.46]], swing: [[-.04, .3, .42], [.04, .26, .4]] };
const LEG = .47, ARM = .3, UP = V3(0, 1, 0), FWD = V3(0, 0, 1), FLAT = V3(0, .35, 0), cQ1 = new THREE.Quaternion(), cQ2 = new THREE.Quaternion();
export class Baller {
  constructor(look = {}) {
    if (new.target === Baller && Baller.make && !look.plain && !look.fit) return Baller.make(look); // the sculpted people, once they have loaded
    this.root = new THREE.Group(); this.s = 1; this.phase = Math.random() * 6; this.yaw = 0; this.hipY = .9; this.lean = 0; this.side = 0; this.build(look);
    this.hp = { 1: V3(-.32, .9, .1), '-1': V3(.32, .9, .1) };
  }
  build(k) { // wingspan is stored as inches over height; 3 is ordinary. Both halves of the arm share the difference
    const o = this.make(k), w = this.aw = 1 + ((this.look.ws ?? 3) - 3) * .024; if (w !== 1) for (const s of [1, -1]) { const { u, f } = this.arm[s]; for (const c of u.children) if (c !== f) { c.position.y *= w; c.scale.y *= w; } f.position.y = -ARM * w; f.scale.y = w; } return o;
  }
  make(k) {
    if (k.fit === 'suit' && !k.wr) k = { ...k, ...outfit(k, { jk: 'suit', jc: k.c1, tp: k.tie ? 'tie' : 'shirt', tc: k.c2 || '#f2efe9', t2: k.tie || '#c23b2e', pn: 'dress', pc: k.pants || '=', sh: 'drs', sc: k.shoe || '#14181f' }, { c1: k.c1, c2: k.c2 }) }; // a plain suit comes from the same closet
    k = this.look = { skin: '#8d5a3b', hair: '#1b1512', style: 'fade', c1: '#e4432d', c2: '#ffffff', shoe: '#ffffff', num: 7, h: 1, ...k }; if (k.cap) { k.band = 0; if (k.style !== 'long' && k.style !== 'locs') k.style = 'bald'; }
    this.root.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); }); this.root.clear(); this.fx = null; this.s = 1.08 * k.h; this.root.scale.setScalar(this.s); polyBody(this, k, bake);
  }
  express(dt, talk, mood) { express(this, dt, talk, mood); }
  wear(k, b, W) { // shirt and tie, jacket zip, camera, laptop
    const f = (w, h, d, c, x, y, z, rx = -.1, rz = 0) => { const o = (box(w, h, d, c, x, y, z, b)); o.rotation.set(rx, 0, rz); return o; };
    if (k.fit === 'warm') f(.022, .44, .02, k.c2, 0, .39, .184);
    if (k.camera) { const o = this.root, y = k.camera === 2 ? 1.1 : 1.36; box(.24, .16, .12, '#12161d', 0, y, .5, o); mesh(new THREE.CylinderGeometry(.055, .06, .2, 10), '#262b35', 0, y, .64, o).rotation.x = Math.PI / 2; box(.1, .07, .06, '#e9e6e0', 0, y + .12, .5, o); }
    if (k.lap) { const o = box(.34, .02, .24, '#aab2bf', 0, .72, .36, this.root), p = box(.34, .23, .02, '#aab2bf', 0, .84, .5, this.root); p.rotation.x = .3; }
  }
  hat(k, h) {
    if (k.set) { mesh(new THREE.TorusGeometry(.215, .018, 5, 12, Math.PI), '#12161d', 0, .03, 0, h); for (const x of [-1, 1]) { const e = mesh(new THREE.CylinderGeometry(.07, .07, .05, 9), '#12161d', x * .2, -.01, 0, h); e.rotation.z = Math.PI / 2; } box(.016, .016, .2, '#12161d', -.17, -.1, .1, h).rotation.set(.2, -.5, 0); box(.04, .035, .04, '#12161d', -.1, -.12, .19, h); }
    if (k.cap) { const o = mesh(new THREE.SphereGeometry(.215, 8, 4, 0, 7, 0, 1.45), mat(k.cap), 0, .06, -.005, h); o.scale.set(1.06, .98, 1.06); box(.24, .025, .17, k.cap, 0, .085, k.capb ? -.25 : .25, h); }
  }
  hands(rh, lh) { q2.copy(this.body.quaternion).invert(); [[1, rh], [-1, lh]].forEach(([k, h]) => { if (!h) return; this.hp[k].copy(h); t.copy(h).sub(this.body.position).applyQuaternion(q2).sub(this.arm[k].u.position); this.ik(this.arm[k], t, ARM * this.aw, 1); }); } // puts the hands somewhere after a clip has posed the rest
  toLocal(w, o = V3()) { const r = this.root.position, c = Math.cos(-this.yaw), s = Math.sin(-this.yaw), x = w.x - r.x, z = w.z - r.z; return o.set((x * c + z * s) / this.s, (w.y - r.y) / this.s, (-x * s + z * c) / this.s); }
  toWorld(l, o = V3()) { const r = this.root.position, c = Math.cos(this.yaw), s = Math.sin(this.yaw); return o.set((l.x * c + l.z * s) * this.s + r.x, l.y * this.s + r.y, (-l.x * s + l.z * c) * this.s + r.z); }
  // vx, vz: world velocity. rh, lh: hand targets in local space (null = natural swing)
  pose(dt, { vx = 0, vz = 0, crouch = 0, air = 0, lean = 0, side = 0, rh, lh, tuck = 0, fall = 0, snap = 14, nod = 0, spin = 0, wide = 0, kick = 0, legs = 0 } = {}) {
    const c = Math.cos(-this.yaw), s = Math.sin(-this.yaw), lx = (vx * c + vz * s), lz = (-vx * s + vz * c), sp = Math.hypot(lx, lz);
    this.root.rotation.set(0, this.yaw + spin, 0);
    this.phase += dt * (sp > .3 ? 5 + sp * 1.75 : 0); const run = clamp(sp / 5.5), ph = this.phase;
    const bob = air ? 0 : Math.abs(Math.sin(ph)) * .05 * run;
    this.hipY = damp(this.hipY, lerp(.93, .7, crouch) - run * .04 - fall * .6, 16, dt);
    this.lean = damp(this.lean, clamp(lean + clamp(lz / 6, -.5, 1) * .28 + crouch * .28 - fall * 1.0, -1.3, 1), 12, dt); this.side = damp(this.side, side - clamp(lx / 6, -1, 1) * .16, 12, dt);
    const b = this.body, hy = this.hipY + bob; b.position.set(0, hy, 0); b.rotation.set(this.lean, Math.sin(ph) * .12 * run, this.side); this.head.rotation.set(-this.lean * .75 + nod, 0, 0);
    const dx = sp > .1 ? lx / sp : 0, dz = sp > .1 ? lz / sp : 0, stride = Math.min(.5, .1 + sp * .075) * (sp > .3 ? 1 : 0);
    for (const k of [1, -1]) {
      const p = ph + (k > 0 ? 0 : Math.PI), sw = Math.sin(p) * stride, L = this.leg[k], hx = -k * .115, st = .03 + crouch * .12 + wide * .14;
      let fx = -k * st + dx * sw, fy = .01 + Math.max(0, Math.cos(p)) * (.05 + run * .3) * (sp > .3 ? 1 : 0), fz = dz * sw + (sp < .3 ? k * .05 : 0);
      if (air) { fx = -k * .03; fy = tuck * (k > 0 ? .5 : .22) + .03; fz = -tuck * (k > 0 ? -.25 : .4) - .06; if (kick && k > 0) { fy = .16; fz = .4; } if (legs && LEGS[legs]) { const g = LEGS[legs][k > 0 ? 0 : 1], q = .4 + tuck * .6; fx = -k * .1 + g[0] * q; fy = .03 + g[1] * q; fz = g[2] * q; } }
      if (!air && !fall && !spin) { // a foot on the floor stays where it landed until it is lifted again
        const dn = sp > .3 ? Math.cos(p) < 0 : 1; L.ex ??= 0; L.ez ??= 0; if (dn) { if (!L.dn) { this.toWorld(t.set(fx + L.ex, 0, fz + L.ez), L.g ??= V3()); L.dn = 1; } this.toLocal(L.g, t); L.ex = t.x - fx; L.ez = t.z - fz; const e = Math.hypot(L.ex, L.ez), m = sp > .3 ? .2 : .13; if (e > m) { if (e > .6) L.ex = L.ez = 0; else { L.ex *= m / e; L.ez *= m / e; } L.dn = 0; } } else { L.dn = 0; const f = Math.exp(-13 * dt); L.ex *= f; L.ez *= f; } fx += L.ex; fz += L.ez;
      } else L.dn = L.ex = L.ez = 0;
      if (fall) { fx = -k * .16; fy = .04; fz = .55 * fall; }
      L.u.position.set(hx, hy, 0); t.set(fx, fy - hy, fz); this.ik(L, t, LEG, -1); L.ft.rotation.set(-(L.u.rotation.x + L.f.rotation.x) * .8 + (air ? .5 : 0), 0, 0);
    }
    const tg = [rh || t.clone().set(-.33, .92 + run * .12, .06 + Math.sin(ph + Math.PI) * .3 * run), lh || t.clone().set(.33, .92 + run * .12, .06 + Math.sin(ph) * .3 * run)];
    q2.setFromEuler(b.rotation).invert();
    [1, -1].forEach((k, i) => { const h = this.hp[k], f = 1 - Math.exp(-snap * dt); h.lerp(tg[i], f); t.copy(h).sub(b.position).applyQuaternion(q2).sub(this.arm[k].u.position); this.ik(this.arm[k], t, ARM * this.aw, 1); });
  }
  flat(dt, k) { // laid out along the floor, arms reaching: a dive for a loose ball. k: 0 upright, 1 stretched out
    const b = this.body, w = 1 - Math.exp(-22 * dt), up = Math.sin(clamp(k) * Math.PI) * .22; this.root.rotation.set(0, this.yaw, 0); this.hipY = lerp(.9, .2, k) + up; b.position.set(0, this.hipY, lerp(0, .1, k)); q.setFromAxisAngle(X, lerp(.3, 1.5, k)); b.quaternion.slerp(q, w); this.lean = 1.4; this.head.rotation.set(-.85 * k, 0, 0);
    for (const s of [1, -1]) { const A = this.arm[s], L = this.leg[s]; A.u.quaternion.slerp(q.setFromUnitVectors(DOWN, d.set(-s * .16, 1, .18).normalize()), w); A.f.rotation.set(-.12, 0, 0); L.u.position.set(-s * .115, this.hipY, lerp(0, .1, k)); L.u.quaternion.slerp(q.setFromUnitVectors(DOWN, d.set(-s * .1, lerp(-1, s > 0 ? .06 : .3, k), -1).normalize()), w); L.f.rotation.set(s > 0 ? .15 : .55, 0, 0); L.ft.rotation.set(1.1, 0, 0); this.hp[s].set(-s * .2, this.hipY + .1, 1.2); }
  }
  ik(m, tg, L, bend) {
    const l = clamp(tg.length(), .08, L * 2 - .005), a = Math.acos(l / (2 * L)); d.copy(tg).normalize();
    m.u.quaternion.setFromUnitVectors(DOWN, d).multiply(q.setFromAxisAngle(X, a * bend)); m.f.rotation.set(-2 * a * bend, 0, 0);
  }
  // Plays a recorded motion instead of the procedural pose. at: seconds into the clip. travel strips the clip's own movement, because the game moves the player.
  clip(name, at, dt, { mirror = 0, loop = 1, snap = 14, still = 1, lift = 0 } = {}) {
    const M = MOCAP[name], n = M.f.length, u = loop ? ((at / M.d) % 1 + 1) % 1 * n : clamp(at / M.d) * (n - 1), i = Math.floor(u) % n, j = loop ? (i + 1) % n : Math.min(n - 1, i + 1), k = u - Math.floor(u), A = M.f[i], B = M.f[j], sx = mirror ? -1 : 1, w = 1 - Math.exp(-snap * dt), wrap = j < i;
    const v = o => t.set(lerp(A[o], B[o], k) * sx, lerp(A[o + 1], B[o + 1], k), lerp(A[o + 2], B[o + 2], k)); this.root.rotation.set(0, this.yaw, 0);
    q.set(A[3], A[4] * sx, A[5] * sx, A[6]).slerp(q2.set(B[3], B[4] * sx, B[5] * sx, B[6]), k); this.body.quaternion.slerp(q, w); d.set(still ? 0 : lerp(A[0], wrap ? A[0] : B[0], k) * sx, lerp(A[1], B[1], k) * .95 + lift, still ? 0 : lerp(A[2], wrap ? A[2] : B[2], k)); this.body.position.lerp(d, w); this.hipY = this.body.position.y; this.lean = this.body.rotation.x; this.side = this.body.rotation.z;
    const bi = cQ1.copy(this.body.quaternion).invert(), set = (g, par, dir, axis) => g.quaternion.slerp(q.setFromUnitVectors(axis || DOWN, d.copy(dir).normalize().applyQuaternion(par)), w); set(this.head, bi, v(7), UP);
    for (const s of [1, -1]) {
      const src = mirror ? -s : s, ao = src > 0 ? 10 : 16, lo = src > 0 ? 22 : 31, R = this.arm[s], L = this.leg[s]; set(R.u, bi, v(ao)); set(R.f, cQ2.copy(this.body.quaternion).multiply(R.u.quaternion).invert(), v(ao + 3));
      L.u.position.set(-s * .115, 0, 0).applyQuaternion(this.body.quaternion).add(this.body.position); set(L.u, cQ2.identity(), v(lo)); set(L.f, cQ2.copy(L.u.quaternion).invert(), v(lo + 3)); set(L.ft, cQ2.copy(L.u.quaternion).multiply(L.f.quaternion).invert(), v(lo + 6).add(FLAT), FWD);
      t.set(0, -.3 * this.aw, 0).applyQuaternion(R.f.quaternion).add(d.set(0, -ARM * this.aw, 0)).applyQuaternion(R.u.quaternion).add(R.u.position).applyQuaternion(this.body.quaternion).add(this.body.position); this.hp[s].copy(t); // where the hand ended up, so the next pose starts from here
    }
  }
  // The spot just off the palm of one hand, in the world: where a held ball belongs
  palm(k, o = V3()) { const A = this.arm[k]; o.set(0, -.42, .02).applyQuaternion(A.f.quaternion); t.set(0, -ARM * this.aw, 0); return o.add(t).applyQuaternion(A.u.quaternion).add(A.u.position).applyQuaternion(this.body.quaternion).add(this.body.position).applyAxisAngle(UP, this.root.rotation.y).multiplyScalar(this.s).add(this.root.position); }
  static dur(name) { return MOCAP[name].d; }
  place(x, y, z, yaw) { this.root.position.set(x, y, z); if (yaw !== undefined) this.yaw = yaw; this.root.rotation.y = this.yaw; return this; }
}
let ballT;
export function makeBall() {
  ballT ??= 1; const tx = canvasTex(128, 64, g => { g.fillStyle = '#d9692c'; g.fillRect(0, 0, 128, 64); g.strokeStyle = '#1c100a'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 32); g.lineTo(128, 32); for (const x of [2, 34, 66, 98]) { g.moveTo(x, 0); g.lineTo(x, 64); } g.stroke(); });
  const m = new THREE.Mesh(new THREE.SphereGeometry(.15, 18, 13), new THREE.MeshLambertMaterial({ map: tx })); m.castShadow = false; return m; // its shadow is a separate blob straight below, see ballShadow
}
// Jump shot animation. t seconds since the start, id the ideal release moment. Returns height, ball spot and pose.
export function jumpPose(js, t, id, rel, hop) {
  const j = js || {}, y = Math.max(0, Math.sin(clamp((t - id * .3) / (id * 1.44)) * Math.PI)) * hop, k = clamp(t / (id * .52)), air = y > .02 ? 1 : 0;
  const top = { high: V3(-.05, 2, .3), side: V3(-.24, 1.96, .28), head: V3(-.05, 2.04, .02), push: V3(-.02, 1.84, .46) }[j.rel] || V3(-.05, 2, .3), o = V3(-.05, 1, .42).lerp(top, k), p = { air, crouch: t < id * .36 ? .7 : 0, snap: 30, tuck: j.legs === 'tuck' ? 1.1 : 0, side: j.legs === 'kick' && air ? -.14 : 0, lean: j.base === 'fade' && air ? -.3 : 0, kick: j.legs === 'kick' ? 1 : 0 };
  if (!rel) { p.rh = o.clone().add(V3(-.07, -.06, -.04)); p.lh = o.clone().add(V3(.13, -.02, 0)); }
  else { const w = j.fin === 'wave' ? Math.sin((t - id) * 22) * .1 : 0; p.rh = j.fin === 'point' ? V3(-.1, 2.08, .1) : V3(-.12 + w, 2.02, .38); p.lh = j.fin === 'point' ? V3(.3, 1.15, .2) : V3(.16, 1.9, .28); p.snap = 20; }
  return { y, o, p };
}
