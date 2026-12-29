// Low-poly player built from primitives, posed every frame with two-bone IK.
import { THREE, V3, mat, mesh, box, canvasTex, clamp, damp, lerp } from './core.js';
import { MOCAP } from './mocap.js';
import { celBody, express, tattoo } from './cel.js';
const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 2, 7);
const G = {
  up: cap(.062, .2), fore: cap(.052, .2), hand: new THREE.IcosahedronGeometry(.072, 0), thigh: cap(.085, .3), shin: cap(.065, .3),
  leg: new THREE.CylinderGeometry(.115, .14, .34, 7), shoe: new THREE.BoxGeometry(.15, .1, .3), sole: new THREE.BoxGeometry(.16, .035, .32), sock: new THREE.CylinderGeometry(.079, .074, .12, 7),
  torso: new THREE.CylinderGeometry(.29, .195, .52, 8), hips: new THREE.CylinderGeometry(.205, .235, .2, 8), head: new THREE.IcosahedronGeometry(.19, 1), neck: new THREE.CylinderGeometry(.07, .08, .12, 6),
  belt: new THREE.CylinderGeometry(.212, .212, .035, 8), collar: new THREE.CylinderGeometry(.115, .15, .035, 8), cuff: new THREE.CylinderGeometry(.094, .096, .028, 7), hem: new THREE.CylinderGeometry(.142, .144, .03, 7), wrist: new THREE.CylinderGeometry(.064, .064, .05, 7), pad: new THREE.CylinderGeometry(.092, .086, .15, 7),
  eye: new THREE.BoxGeometry(.034, .05, .02), brow: new THREE.BoxGeometry(.07, .018, .02), sleeve: new THREE.CylinderGeometry(.085, .09, .12, 7)
};
const VC = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
const INK = { material: { color: new THREE.Color('#0b0e14') } };
function hull(k, w = .011) { // dark outline: the same shape pushed out a little and turned inside out, baked in so it costs no extra draws
  const p = k.attributes.position, q = k.attributes.normal, m = new Map(), key = i => `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { const c = key(i); if (!m.has(c)) m.set(c, V3()); m.get(c).add(v.fromBufferAttribute(q, i)); } for (const x of m.values()) x.normalize();
  const P = new Float32Array(p.count * 3), N = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const o = i - i % 3 + (2 - i % 3), d = m.get(key(o)); P.set([p.getX(o) + d.x * w, p.getY(o) + d.y * w, p.getZ(o) + d.z * w], i * 3); N.set([-d.x, -d.y, -d.z], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return g;
}
const trim = m => { m.userData.trim = 1; return m; };
export function bake(g, M = VC, w) { // merge a joint's solid pieces into one mesh, so a player costs about 14 draws instead of 45
  const ms = g.children.filter(o => o.isMesh && !o.material.map); if (!ms.length) return; let n = 0; const gs = ms.map(o => { o.updateMatrix(); const k = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix); n += k.attributes.position.count; return k; });
  gs.slice().forEach((k, j) => { k.computeBoundingSphere(); if (k.boundingSphere.radius < .062 || ms[j].userData.trim) return; const h = hull(k, w); gs.push(h); ms.push(INK); n += h.attributes.position.count; });
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let i = 0; gs.forEach((k, j) => { P.set(k.attributes.position.array, i * 3); N.set(k.attributes.normal.array, i * 3); const c = ms[j].material.color; for (let v = 0; v < k.attributes.position.count; v++) c.toArray(C, (i + v) * 3); i += k.attributes.position.count; k.dispose(); });
  const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(P, 3)); b.setAttribute('normal', new THREE.BufferAttribute(N, 3)); b.setAttribute('color', new THREE.BufferAttribute(C, 3)); ms.forEach(o => o.isMesh && g.remove(o)); mesh(b, M, 0, 0, 0, g);
}
const DOWN = V3(0, -1, 0), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), X = V3(1, 0, 0), t = V3(), d = V3();
const LEG = .47, ARM = .3, UP = V3(0, 1, 0), FWD = V3(0, 0, 1), FLAT = V3(0, .35, 0), cQ1 = new THREE.Quaternion(), cQ2 = new THREE.Quaternion();
export class Baller {
  constructor(look = {}) {
    this.root = new THREE.Group(); this.s = 1; this.phase = Math.random() * 6; this.yaw = 0; this.hipY = .9; this.lean = 0; this.side = 0; this.build(look);
    this.hp = { 1: V3(-.32, .9, .1), '-1': V3(.32, .9, .1) };
  }
  build(k) { // wingspan is stored as inches over height; 3 is ordinary. Both halves of the arm share the difference
    const o = this.make(k), w = this.aw = 1 + ((this.look.ws ?? 3) - 3) * .024; if (w !== 1) for (const s of [1, -1]) { const { u, f } = this.arm[s]; for (const c of u.children) if (c !== f) { c.position.y *= w; c.scale.y *= w; } f.position.y = -ARM * w; f.scale.y = w; } return o;
  }
  make(k) {
    k = this.look = { skin: '#8d5a3b', hair: '#1b1512', style: 'fade', c1: '#e4432d', c2: '#ffffff', shoe: '#ffffff', num: 7, h: 1, cel: 2, ...k }; if (k.fit === 'suit') k.band = 0; if (k.cap) { k.band = 0; if (k.style !== 'long' && k.style !== 'locs') k.style = 'bald'; }
    this.root.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); }); this.root.clear(); this.fx = null; this.s = 1.08 * k.h; this.root.scale.setScalar(this.s); if (k.cel && !k.low) return celBody(this, k, bake, trim);
    const skin = mat(k.skin), c1 = mat(k.c1), c2 = mat(k.c2), warm = k.fit === 'warm', suit = k.fit === 'suit', dress = suit || k.fit === 'polo' || k.fit === 'tee', arm = warm || suit ? c1 : skin, pant = mat(k.pants || k.c1), leg = k.fit ? pant : skin; // fit: warm-up suit, suit and tie, polo or T-shirt; none is a uniform
    const b = this.body = new THREE.Group(), W = clamp((1 + (k.h - 1) * 1.5) * (k.bulk || 1), .86, 1.24); this.root.add(b); // guards run lean, centers run wide
    mesh(G.hips, k.fit ? pant : c1, 0, .04, 0, b).scale.set(W, 1, .72); trim(mesh(G.belt, dress ? '#1b1f27' : c2, 0, .135, 0, b)).scale.set(W, 1, .72);
    const to = mesh(G.torso, c1, 0, .36, 0, b); to.scale.set(W, 1, .64);
    if (!dress) for (const x of [-1, 1]) { const o = trim(box(.03, .47, .2, c2, x * .238 * W, .36, 0, b)); o.rotation.z = -x * .18; } this.wear(k, b, W); trim(mesh(G.collar, c2, 0, .615, 0, b)).scale.set(1, 1, .8);
    if (k.num !== null) {
      const tx = canvasTex(128, 128, g => { g.fillStyle = k.c2; g.font = '800 132px "Sofia Sans Extra Condensed",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(k.num, 64, 72); });
      const m = new THREE.MeshBasicMaterial({ map: tx, transparent: true });
      for (const f of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(.29, .29), m); p.position.set(0, .39, f * .193); p.rotation.x = f * -.1; if (f < 0) p.rotation.y = Math.PI; b.add(p); }
    }
    mesh(G.neck, skin, 0, .65, 0, b);
    const h = this.head = new THREE.Group(); h.position.set(0, .885, .01); h.scale.setScalar(1.2); b.add(h);
    mesh(G.head, skin, 0, 0, 0, h).scale.set(.95, 1.1, 1);
    for (const x of [-.07, .07]) { mesh(G.eye, '#15121a', x, .02, .178, h); mesh(G.brow, k.hair, x, .075, .178, h); }
    box(.07, .015, .02, '#5b2b22', 0, -.085, .172, h);
    const hr = mat(k.hair), hs = (r, y, z, sy = 1) => { const o = mesh(new THREE.SphereGeometry(r, 8, 5, 0, 7, 0, 1.55), hr, 0, y, z, h); o.scale.y = sy; return o; };
    if (['fade', 'buzz', 'curls', 'braids', 'wrap'].includes(k.style)) hs(.2, .06, -.015, .85);
    if (k.style === 'afro') mesh(new THREE.IcosahedronGeometry(.29, 1), hr, 0, .15, -.06, h);
    if (k.style === 'flat') { box(.33, .2, .32, hr, 0, .2, -.02, h); }
    if (k.style === 'bun') { hs(.2, .05, -.02); mesh(new THREE.IcosahedronGeometry(.09, 0), hr, 0, .27, -.08, h); }
    if (k.style === 'locs') { hs(.21, .05, -.02); for (let i = 0; i < 9; i++) { const a = Math.PI + .1 + i * .37 - .15; mesh(cap(.028, .2), hr, Math.cos(a) * .19, -.05, Math.sin(a) * .17, h); } }
    if (k.style === 'long') { hs(.21, .05, -.02); box(.32, .34, .1, hr, 0, -.06, -.15, h); }
    if (k.style === 'mohawk') for (let i = 0; i < 5; i++) box(.06, .14, .09, hr, 0, .2 - Math.abs(i - 2) * .02, .12 - i * .07, h);
    if (k.style === 'twists' || k.style === 'spiky') { hs(.2, .06, -.015, .9); const sp = k.style === 'spiky'; for (let i = 0; i < 12; i++) { const a = i * 2.4, r = .06 + (i % 4) * .035, o = mesh(new THREE.ConeGeometry(sp ? .06 : .035, sp ? .2 : .11, 5), hr, Math.cos(a) * r, .25 - r * .45, Math.sin(a) * r - .02, h); o.rotation.set(Math.sin(a) * r * 5 - (sp ? .3 : 0), 0, -Math.cos(a) * r * 5); } }
    if (k.beard && k.beard.length === undefined) { const o = mesh(new THREE.SphereGeometry(.17, 7, 4, 0, 7, 1.7, 1.2), hr, 0, -.02, .03, h); o.scale.set(1, 1.1, 1); }
    if (k.band) mesh(new THREE.CylinderGeometry(.198, .198, .055, 10), k.band, 0, .1, 0, h);
    if (k.goggles) { trim(box(.3, .07, .03, '#10141b', 0, .02, .185, h)); for (const x of [-.075, .075]) trim(box(.1, .045, .02, '#9fc4d4', x, .02, .2, h)); }
    this.hat(k, h); this.arm = {}; this.leg = {};
    for (const s of [1, -1]) { // 1 = right hand, which sits at -x because the model faces +z
      const u = new THREE.Group(); u.position.set(-s * .3 * W, .55, 0); b.add(u); mesh(G.sleeve, c1, 0, -.03, 0, u); if (!warm && !suit) trim(mesh(G.cuff, c2, 0, -.09, 0, u)); mesh(G.up, arm, 0, -.15, 0, u);
      const f = new THREE.Group(); f.position.y = -ARM; u.add(f); mesh(G.fore, k.sleeve && s > 0 && !k.fit ? mat(k.sleeve) : arm, 0, -.13, 0, f); mesh(G.hand, skin, 0, -.3, 0, f); if (k.wrist) trim(mesh(G.wrist, k.wrist, 0, -.225, 0, f));
      if (warm || suit) trim(mesh(G.wrist, c2, 0, -.235, 0, f)); if (k.board && s < 0) { trim(box(.24, .32, .02, '#8a6446', -.06, -.36, .05, f)).rotation.x = 1.1; trim(box(.2, .26, .022, '#f2efe9', -.06, -.36, .065, f)).rotation.x = 1.1; } if (k.phone && s > 0) trim(box(.075, .14, .02, '#12161d', 0, -.4, .02, f));
      if (k.tat && s < 0 && !k.fit) tattoo(k, u, f, .066, .058); this.arm[s] = { u, f };
      const l = new THREE.Group(); this.root.add(l); const th = mesh(G.leg, k.fit ? pant : c1, 0, -.15, 0, l); if (k.fit) th.scale.set(.78, 1, .78); if (!dress) trim(box(.02, .33, .09, c2, -s * .128, -.15, 0, l)); if (!k.fit) trim(mesh(G.hem, c2, 0, -.305, 0, l)); mesh(G.thigh, k.tights && s > 0 && !k.fit ? mat(k.tights) : leg, 0, -.26, 0, l);
      const n = new THREE.Group(); n.position.y = -LEG; l.add(n); const sh = mesh(G.shin, k.tights && s > 0 && !k.fit ? mat(k.tights) : leg, 0, -.2, 0, n); if (k.fit) sh.scale.set(1.18, 1, 1.18); if (k.pads && !k.fit) mesh(G.pad, k.pads, 0, -.01, .01, n); mesh(G.sock, '#ffffff', 0, -.32, 0, n);
      const ft = new THREE.Group(); ft.position.y = -LEG + .06; n.add(ft); mesh(G.shoe, k.shoe, 0, 0, .06, ft); mesh(G.sole, k.sole || '#ffffff', 0, -.05, .06, ft);
      this.leg[s] = { u: l, f: n, ft };
    }
    const gs = []; this.root.traverse(o => { if (o.isGroup) gs.push(o); }); gs.forEach(g => bake(g)); this.root.traverse(o => { if (o.isMesh) o.castShadow = !o.material.map; });
  }
  express(dt, talk, mood) { express(this, dt, talk, mood); }
  wear(k, b, W) { // shirt and tie, jacket zip, towel, lanyard, headset, cap, laptop
    const f = (w, h, d, c, x, y, z, rx = -.1, rz = 0) => { const o = trim(box(w, h, d, c, x, y, z, b)); o.rotation.set(rx, 0, rz); return o; };
    if (k.fit === 'suit') { f(.17, .3, .02, k.c2, 0, .47, .178); for (const x of [-1, 1]) f(.07, .34, .03, k.c1, x * .095, .46, .186, -.1, x * -.24); if (k.tie) f(.055, .27, .02, k.tie, 0, .46, .196); }
    if (k.fit === 'warm') f(.022, .44, .02, k.c2, 0, .39, .184); if (k.fit === 'polo') f(.09, .13, .02, k.c2, 0, .55, .175);
    if (k.lan) { for (const x of [-1, 1]) f(.016, .3, .02, '#3a7cb8', x * .06, .48, .19, -.1, x * -.3); f(.09, .11, .02, '#f2efe9', 0, .3, .182); }
    if (k.tow) { for (const x of [-1, 1]) f(.13, .36, .05, '#f2efe9', x * .16, .46, .17, -.1, x * -.08); f(.44, .1, .2, '#f2efe9', 0, .63, -.06, 0); }
    if (k.camera) { const o = this.root, y = k.camera === 2 ? 1.1 : 1.36; trim(box(.24, .16, .12, '#12161d', 0, y, .5, o)); trim(mesh(new THREE.CylinderGeometry(.055, .06, .2, 10), '#262b35', 0, y, .64, o)).rotation.x = Math.PI / 2; trim(box(.1, .07, .06, '#e9e6e0', 0, y + .12, .5, o)); }
    if (k.lap) { const o = trim(box(.34, .02, .24, '#aab2bf', 0, .72, .36, this.root)), p = trim(box(.34, .23, .02, '#aab2bf', 0, .84, .5, this.root)); p.rotation.x = .3; }
  }
  hat(k, h) {
    if (k.set) { trim(mesh(new THREE.TorusGeometry(.215, .018, 5, 12, Math.PI), '#12161d', 0, .03, 0, h)); for (const x of [-1, 1]) { const e = trim(mesh(new THREE.CylinderGeometry(.07, .07, .05, 9), '#12161d', x * .2, -.01, 0, h)); e.rotation.z = Math.PI / 2; } trim(box(.016, .016, .2, '#12161d', -.17, -.1, .1, h)).rotation.set(.2, -.5, 0); trim(box(.04, .035, .04, '#12161d', -.1, -.12, .19, h)); }
    if (k.cap) { const o = mesh(new THREE.SphereGeometry(.215, 8, 4, 0, 7, 0, 1.45), mat(k.cap), 0, .06, -.005, h); o.scale.y = .9; trim(box(.24, .025, .17, k.cap, 0, .085, k.capb ? -.25 : .25, h)); }
  }
  hands(rh, lh) { q2.copy(this.body.quaternion).invert(); [[1, rh], [-1, lh]].forEach(([k, h]) => { if (!h) return; this.hp[k].copy(h); t.copy(h).sub(this.body.position).applyQuaternion(q2).sub(this.arm[k].u.position); this.ik(this.arm[k], t, ARM * this.aw, 1); }); } // puts the hands somewhere after a clip has posed the rest
  toLocal(w, o = V3()) { const r = this.root.position, c = Math.cos(-this.yaw), s = Math.sin(-this.yaw), x = w.x - r.x, z = w.z - r.z; return o.set((x * c + z * s) / this.s, (w.y - r.y) / this.s, (-x * s + z * c) / this.s); }
  toWorld(l, o = V3()) { const r = this.root.position, c = Math.cos(this.yaw), s = Math.sin(this.yaw); return o.set((l.x * c + l.z * s) * this.s + r.x, l.y * this.s + r.y, (-l.x * s + l.z * c) * this.s + r.z); }
  // vx, vz: world velocity. rh, lh: hand targets in local space (null = natural swing)
  pose(dt, { vx = 0, vz = 0, crouch = 0, air = 0, lean = 0, side = 0, rh, lh, tuck = 0, fall = 0, snap = 14, nod = 0, spin = 0, wide = 0, kick = 0 } = {}) {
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
      if (air) { fx = -k * .03; fy = tuck * (k > 0 ? .5 : .22) + .03; fz = -tuck * (k > 0 ? -.25 : .4) - .06; if (kick && k > 0) { fy = .16; fz = .4; } }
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
  static dur(name) { return MOCAP[name].d; }
  place(x, y, z, yaw) { this.root.position.set(x, y, z); if (yaw !== undefined) this.yaw = yaw; this.root.rotation.y = this.yaw; return this; }
}
let ballT;
export function makeBall() {
  ballT ??= 1; const tx = canvasTex(128, 64, g => { g.fillStyle = '#d9692c'; g.fillRect(0, 0, 128, 64); g.strokeStyle = '#1c100a'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 32); g.lineTo(128, 32); for (const x of [2, 34, 66, 98]) { g.moveTo(x, 0); g.lineTo(x, 64); } g.stroke(); });
  const m = new THREE.Mesh(new THREE.SphereGeometry(.15, 18, 13), new THREE.MeshLambertMaterial({ map: tx })); m.castShadow = false; return m; // its shadow is a separate blob straight below, see ballShadow
}
// Arm, body and spin targets for each dunk. k runs 0..1 from take-off to contact, then stays at 1 while hanging.
export function dunkPose(id, k) {
  const e = clamp(k), up = V3(-.14, 2.08, .3), low = V3(-.25, 1.15, .4), L = (a, b, u) => a.clone().lerp(b, clamp(u)); let rh = L(low, up, e * 1.7), lh = V3(.4, 1.3, .15), spin = 0, tuck = .7, lean = 0, ball = 1;
  if (id === 'two') { rh = L(V3(-.12, 1, .4), V3(-.12, 2.06, .3), e * 1.5); lh = rh.clone(); lh.x = .12; }
  if (id === 'toma') { rh = e < .7 ? L(low, V3(-.2, 1.95, -.32), e * 2) : L(V3(-.2, 1.95, -.32), up, (e - .7) * 3.6); lean = -.25; }
  if (id === 'rev') { spin = Math.PI * clamp(e * 1.25); rh = L(low, V3(-.14, 2.06, -.3), e * 1.4); }
  if (id === 'wind' || id === 'line') { const a = id === 'wind' ? e * Math.PI * 2 : 0; rh = id === 'wind' && e < .9 ? V3(-.38, 1.5 + Math.cos(a) * .56, .1 + Math.sin(-a) * .5) : L(low, up, e * 1.2); tuck = 1; }
  if (id === 'dbl') { rh = e < .35 ? L(low, up, e * 2.8) : e < .68 ? L(up, V3(-.1, .95, .42), (e - .35) * 3.4) : L(V3(-.1, .95, .42), up, (e - .68) * 3.6); lh = rh.clone(); lh.x += .24; }
  if (id === 'spin') { spin = Math.PI * 2 * clamp(e * 1.12); rh = L(V3(-.2, 1, .3), up, e * 1.25); }
  if (id === 'legs') { if (e < .3) rh = L(low, V3(-.18, .85, .3), e * 3.3); else if (e < .62) { rh = L(V3(-.18, .85, .3), V3(-.4, 1.2, .2), (e - .45) * 6); lh = V3(.1, .72, .3); ball = -1; } else { lh = L(V3(.1, .72, .3), V3(.14, 2.08, .3), (e - .62) * 3.2); rh = V3(-.42, 1.3, .1); ball = -1; } tuck = e < .62 ? 1.2 : .6; }
  return { rh, lh, spin, tuck, lean, ball, air: 1, snap: 34 };
}

// Jump shot animation. t seconds since the start, id the ideal release moment. Returns height, ball spot and pose.
export function jumpPose(js, t, id, rel, hop) {
  const j = js || {}, y = Math.max(0, Math.sin(clamp((t - id * .3) / (id * 1.44)) * Math.PI)) * hop, k = clamp(t / (id * .52)), air = y > .02 ? 1 : 0;
  const top = { high: V3(-.05, 2, .3), side: V3(-.24, 1.96, .28), head: V3(-.05, 2.04, .02), push: V3(-.02, 1.84, .46) }[j.rel] || V3(-.05, 2, .3), o = V3(-.05, 1, .42).lerp(top, k), p = { air, crouch: t < id * .36 ? .7 : 0, snap: 30, tuck: j.legs === 'tuck' ? 1.1 : 0, side: j.legs === 'kick' && air ? -.14 : 0, lean: j.base === 'fade' && air ? -.3 : 0, kick: j.legs === 'kick' ? 1 : 0 };
  if (!rel) { p.rh = o.clone().add(V3(-.07, -.06, -.04)); p.lh = o.clone().add(V3(.13, -.02, 0)); }
  else { const w = j.fin === 'wave' ? Math.sin((t - id) * 22) * .1 : 0; p.rh = j.fin === 'point' ? V3(-.1, 2.08, .1) : V3(-.12 + w, 2.02, .38); p.lh = j.fin === 'point' ? V3(.3, 1.15, .2) : V3(.16, 1.9, .28); p.snap = 20; }
  return { y, o, p };
}
