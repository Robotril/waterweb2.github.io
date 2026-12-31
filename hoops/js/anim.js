// How a body moves. Every frame goes through the same steps, in this order:
// 1 pick captured motion for what the player is doing, 2 add what physics asks for (leaning into a turn, bending the knees), 3 carry over momentum from whatever came before, so nothing ever snaps,
// 4 keep planted feet planted, 5 put the ball where the ball should be, 6 solve the hands onto its surface. The hand follows the ball, never the other way round, and it can not go inside it.
import { THREE, V3, clamp, damp, lerp } from './core.js';
import { Baller } from './baller.js';
const Q = () => new THREE.Quaternion(), DOWN = V3(0, -1, 0), AX = V3(1, 0, 0), AY = V3(0, 1, 0), AZ = V3(0, 0, 1), ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const BALL = .136, G = 9.8; // the ball's radius and gravity in body units (a body is scaled by about 1.1)
const GRIP = {}; // grips already worked out, by hand size
const BN = ['pelvis', 'body', 'head', 'u1', 'f1', 'h1', 't1', 'k1', 'a1', 'u-1', 'f-1', 'h-1', 't-1', 'k-1', 'a-1'], LOW = new Set(['pelvis', 't1', 'k1', 'a1', 't-1', 'k-1', 'a-1']), SOLE = [V3(0, -.05, -.10), V3(-.045, -.05, .19), V3(.045, -.05, .19), V3(0, -.05, .235)];

// ---------- captured motion ----------
const MV = {}; export const loadMoves = async b => { const [j, d] = await Promise.all([fetch(b + 'moves.json').then(r => r.json()), fetch(b + 'moves.bin').then(r => r.arrayBuffer())]); Object.assign(MV, j, { d: new Int16Array(d) }); for (const n in j.c) { const [o, F, , rel, v] = j.c[n], air = i => MV.d[o + i * j.w + j.w - 1] / 8000; let a = -1, z = -1, top = 0; for (let i = 0; i < F; i++) { if (air(i) > .035) { if (a < 0) a = i; z = i; } if (air(i) > air(top)) top = i; } j.c[n].at = { off: a / j.fps, top: top / j.fps, land: z / j.fps, rel: rel / j.fps, dur: F / j.fps, v: v ? Math.hypot(...v) : 0 }; } };
export const travel = (n, at, dt) => { const [o, F] = MV.c[n], g = (t, c) => { const u = clamp(t * MV.fps, 0, F - 1), i = Math.floor(u), j = Math.min(F - 1, i + 1); return lerp(MV.d[o + i * MV.w + c], MV.d[o + j * MV.w + c], u - i) / 8000; }; return [(g(at, 0) - g(at - dt, 0)) / dt, (g(at, 2) - g(at - dt, 2)) / dt]; }; // how fast a capture carries the body, sideways and forward
export const moveInfo = n => { const c = MV.c[n]; return { ...c.at, loop: c[2] }; };
// Straight-line blend of two turns, and the turn from one to the other: written out in plain numbers because they run a few thousand times a frame
const nl = (o, b, k) => { const j = o._x * b._x + o._y * b._y + o._z * b._z + o._w * b._w < 0 ? -k : k, i = 1 - k, x = o._x * i + b._x * j, y = o._y * i + b._y * j, z = o._z * i + b._z * j, w = o._w * i + b._w * j, l = 1 / Math.sqrt(x * x + y * y + z * z + w * w); o._x = x * l; o._y = y * l; o._z = z * l; o._w = w * l; return o; };
const rel = (o, a, b) => { const p = -a._x, q = -a._y, r = -a._z, s = a._w, x = b._x, y = b._y, z = b._z, w = b._w; o._x = s * x + p * w + q * z - r * y; o._y = s * y + q * w + r * x - p * z; o._z = s * z + r * w + p * y - q * x; o._w = s * w - p * x - q * y - r * z; return o; }; // a's inverse times b
const mb = Q(), mc = Q(), L0 = [Q(), Q(), Q()], L1 = [Q(), Q(), Q()], R0 = { body: Q(), pelvis: Q() }, CH = [['pelvis'], ['body'], ['head'], ...['1', '-1'].flatMap(s => [['u' + s, 'f' + s, 'h' + s], ['t' + s, 'k' + s, 'a' + s]])];
export class Pose {
  constructor() { this.q = Object.fromEntries(BN.map(n => [n, Q()])); this.hip = V3(0, .9, 0); this.c1 = this['c-1'] = .3; this.air = 0; this.hold = 0; this.ball = V3(); }
  copy(p) { for (const n of BN) this.q[n].copy(p.q[n]); this.hip.copy(p.hip); this.c1 = p.c1; this['c-1'] = p['c-1']; this.air = p.air; this.hold = p.hold; this.ball.copy(p.ball); return this; }
  mix(p, k, only) { // limbs are blended joint by joint, from the trunk out, so an arm can never take the long way round
    if (k <= 0) return this; const q = this.q, P = p.q; for (const c of CH) { if (only && only === 'low' !== LOW.has(c[0])) continue; let a, b; for (let i = 0; i < c.length; i++) { const n = c[i], A = L0[i].copy(q[n]), B = L1[i].copy(P[n]), out = q[n]; if (i) { rel(mb, L0[i - 1], A); rel(mc, L1[i - 1], B); nl(mb, mc, k); out.copy(q[c[i - 1]]).multiply(mb); } else if (n[0] === 'u' || n[0] === 't') { const r = n[0] === 'u' ? 'body' : 'pelvis'; rel(mb, R0[r], A); rel(mc, P[r], B); nl(mb, mc, k); out.copy(q[r]).multiply(mb); } else { if (R0[n]) R0[n].copy(A); nl(out, B, k); } } } if (only !== 'up') { this.hip.lerp(p.hip, k); this.air = lerp(this.air, p.air, k); } if (only !== 'low') { this.c1 = lerp(this.c1, p.c1, k); this['c-1'] = lerp(this['c-1'], p['c-1'], k); } return this; }
}
const SW = n => /1$/.test(n) ? n[0] + (n.endsWith('-1') ? '1' : '-1') : n;
const LOOKS = {}, SWP = BN.map(SW), TIP = BN.filter(n => n[0] !== 'a'); // the same joints seen in a mirror, and those that tip with the body
// One instant of a captured move. at: seconds, or a fraction of the loop when frac is set
export function sample(o, name, at, { mirror = 0, frac = 0, walk = 0 } = {}) {
  const [off, F, loop] = MV.c[name], W = MV.w, D = MV.d, f = frac ? at * F : at * MV.fps, u = loop ? (f % F + F) % F : clamp(f, 0, F - 1), i = Math.floor(u), j = loop ? (i + 1) % F : Math.min(F - 1, i + 1), k = u - i, A = off + i * W, B = off + j * W, sx = mirror ? -1 : 1, v = (c, s = 8000) => (D[A + c] * (1 - k) + D[B + c] * k) / s;
  for (let x = 0; x < BN.length; x++) { const c = A + 3 + x * 4, e = B + 3 + x * 4, q = o.q[mirror ? SWP[x] : BN[x]], m = D[c] * D[e] + D[c + 1] * D[e + 1] + D[c + 2] * D[e + 2] + D[c + 3] * D[e + 3] < 0 ? -k : k, h = 1 - k, X = D[c] * h + D[e] * m, Y = (D[c + 1] * h + D[e + 1] * m) * sx, Z = (D[c + 2] * h + D[e + 2] * m) * sx, V = D[c + 3] * h + D[e + 3] * m, l = 1 / Math.sqrt(X * X + Y * Y + Z * Z + V * V); q._x = X * l; q._y = Y * l; q._z = Z * l; q._w = V * l; }
  o.air = v(W - 1); o.hip.set(walk ? v(0) * sx : 0, v(1) - o.air, walk ? v(2) : 0); o[mirror ? 'c-1' : 'c1'] = v(63); o[mirror ? 'c1' : 'c-1'] = v(64); const h = D[A + W - 2] / 100; o.hold = mirror && (h === 1 || h === 2) ? 3 - h : h; const kk = h && !D[B + W - 2] ? 0 : k, bv = c => (D[A + c] * (1 - kk) + D[B + c] * kk) / 8000; o.ball.set(bv(65) * sx - (walk ? 0 : v(0) * sx), bv(66) - o.air, bv(67) - (walk ? 0 : v(2))); // never blended with a frame where the ball has already gone
  const G = LOOKS[name] ??= /handle|cross|pass|behind|triple|hop/.test(name) ? 1 : 2; if (name === 'stand') { o.q.body.slerp(mb.identity(), .5); o.q.head.slerp(mb.identity(), .75); } if (G < 2) o.q.head.slerp(mb.copy(o.q.body).slerp(Q(), .7), .6); return o; // eyes up, not on the ball
}

// ---------- the dribble ----------
// y: how high the hand works, T: seconds for one bounce. A third of it the ball is in the hand: the hand gives as the ball comes up, then pushes it down. The rest is free flight under gravity.
export const HELD = .34;
export function bounce(ph, y, T, R = BALL) {
  const Tc = HELD * T, Tf = T - Tc, td = Tf * .45, tu = Tf * .55, d = y - R, v0 = (d - .5 * G * td * td) / td, v1 = d / tu - .5 * G * tu; // v0 leaves the hand going down, v1 comes back into it going up
  if (ph < HELD) { const u = ph / HELD, a = u * (1 - u) ** 2, b = u * u * (1 - u); return { y: y + Tc * (v1 * a + v0 * b), hand: 0, held: 1 }; } // v0 is downwards, so the end slope is -v0
  const t = (ph - HELD) * T, e = Tf - t; let b; if (t < td) b = y - v0 * t - .5 * G * t * t; else { const s = t - td, vb = d / tu + .5 * G * tu; b = R + vb * s - .5 * G * s * s; }
  return { y: b, hand: Math.max(b, y - v0 * t * Math.exp(-t / .055) - v1 * e * Math.exp(-e / .06)) - b, held: 0 }; // the hand slows down after the push and comes to meet the ball; it always stays above it
}

const E0 = new THREE.Euler(), TMP = new Pose(), T2 = new Pose(), a1 = V3(), a2 = V3(), a3 = V3(), a4 = V3(), a5 = V3(), a6 = V3(), n1 = V3(), n2 = V3(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), q1 = Q(), q2 = Q(), q3 = Q(), q4 = Q();
const basis = (o, x, n) => { a5.copy(x).normalize(); a6.copy(n).addScaledVector(a5, -n.dot(a5)).normalize(); m2.makeBasis(a5, a6, n2.crossVectors(a5, a6)); return o.setFromRotationMatrix(m2); }, B1 = Q(), B2 = Q();
// Two bones reaching for a point. Keeps the way the limb was already bent, unless a pole says otherwise, and keeps its twist. S is the root, T the target; U and F are the turns of the two bones
export function reach(S, U, F, l1, l2, T, pole, wp, mem, mk) {
  const e = a1.copy(DOWN).applyQuaternion(U).multiplyScalar(l1), w = a2.copy(DOWN).applyQuaternion(F).multiplyScalar(l2).add(e), to = a3.copy(T).sub(S), d = clamp(to.length(), Math.abs(l1 - l2) + .03, (l1 + l2) * .997); to.normalize(); const was = a4.copy(w).normalize();
  const p0 = V3().copy(e).addScaledVector(was, -e.dot(was)); let L = p0.length(); if (L < .02) { p0.lerp(V3().copy(pole).addScaledVector(was, -pole.dot(was)).normalize(), 1 - L / .02).normalize(); } else p0.divideScalar(L);
  const p1 = p0.clone().applyQuaternion(q1.setFromUnitVectors(was, to)); if (wp) p1.lerp(V3().copy(pole).normalize(), wp); p1.addScaledVector(to, -p1.dot(to)); if (p1.lengthSq() < 1e-6) p1.copy(pole); p1.normalize(); if (mem) { if (mem.lengthSq() < .1) mem.copy(p1); mem.lerp(p1, mk); p1.copy(mem).addScaledVector(to, -mem.dot(to)); if (p1.lengthSq() < 1e-3) p1.copy(pole); p1.normalize(); mem.copy(p1); } // the elbow swings round, it never flips
  const n0 = V3().crossVectors(was, p0), nn = V3().crossVectors(to, p1), A = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - A * A)), E = V3().copy(to).multiplyScalar(A).addScaledVector(p1, h), W = V3().copy(to).multiplyScalar(d);
  basis(B1, e, n0); basis(B2, E, nn); U.premultiply(B1.invert()).premultiply(B2); basis(B1, V3().copy(w).sub(e), n0); basis(B2, W.clone().sub(E), nn); F.premultiply(B1.invert()).premultiply(B2); return W.add(S);
}
// A spring that lets go of a difference without a jerk: starts with the speed the body already had
const spring = (x, v, w, dt) => { const e = Math.exp(-w * dt), t = n1.copy(v).addScaledVector(x, w); a1.copy(x).addScaledVector(t, dt).multiplyScalar(e); v.addScaledVector(t, -w * dt).multiplyScalar(e); x.copy(a1); };
const toV = (o, q) => { if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const s = Math.sqrt(1 - Math.min(1, q.w * q.w)), a = 2 * Math.acos(Math.min(1, q.w)); return s < 1e-5 ? o.set(q.x * 2, q.y * 2, q.z * 2) : o.set(q.x, q.y, q.z).multiplyScalar(a / s); }, toQ = (o, v) => { const a = v.length(); return a < 1e-6 ? o.identity() : o.setFromAxisAngle(n2.copy(v).divideScalar(a), a); };
class Flow { // carries a value across a change of source
  constructor() { this.o = V3(); this.v = V3(); this.last = V3(); this.lv = V3(); this.pt = V3(); this.on = 0; }
  step(x, dt, cut, w) { // x: where the new source wants it. Returns where to show it
    if (!this.on) { this.on = 1; this.last.copy(x); this.pt.copy(x); this.o.set(0, 0, 0); this.v.set(0, 0, 0); this.lv.set(0, 0, 0); return x; }
    if (cut) { this.o.copy(this.last).sub(x); this.v.set(0, 0, 0); this.pend = this.lv.clone(); this.w = Math.max(8, Math.min(w, 17 / Math.max(.01, this.o.length()))); } else if (this.pend) { this.v.copy(this.pend).addScaledVector(a2.copy(x).sub(this.pt), -1 / Math.max(dt, .004)).clampLength(0, 9); this.pend = null; }
    this.pt.copy(x); if (this.o.lengthSq() > 1e-8 || this.v.lengthSq() > 1e-6) spring(this.o, this.v, this.w || w, dt); x.add(this.o); if (dt > .001) this.lv.copy(x).sub(this.last).divideScalar(dt); this.last.copy(x); return x;
  }
}
class Turn { // the same for a rotation
  constructor() { this.o = V3(); this.v = V3(); this.last = Q(); this.lv = V3(); this.pt = Q(); this.on = 0; }
  step(x, dt, cut, w) {
    if (!this.on) { this.on = 1; this.last.copy(x); this.pt.copy(x); this.o.set(0, 0, 0); this.v.set(0, 0, 0); this.lv.set(0, 0, 0); return x; }
    if (cut) { toV(this.o, q3.copy(x).invert().premultiply(this.last)); this.v.set(0, 0, 0); this.pend = this.lv.clone(); this.w = Math.max(8, Math.min(w, 30 / Math.max(.01, this.o.length()))); } else if (this.pend) { toV(a2, q3.copy(this.pt).invert().premultiply(x)); this.v.copy(this.pend).addScaledVector(a2, -1 / Math.max(dt, .004)).clampLength(0, 14); this.pend = null; }
    this.pt.copy(x); if (this.o.lengthSq() > 1e-8 || this.v.lengthSq() > 1e-6) { spring(this.o, this.v, this.w || w, dt); x.premultiply(toQ(q3, this.o)); } if (dt > .001) toV(this.lv, q3.copy(this.last).invert().premultiply(x)).divideScalar(dt); this.last.copy(x); return x;
  }
}
const LEGS = { two: [[0, .34, -.3], [0, .3, -.34]], jack: [[-.28, .2, .1], [.28, .16, -.16]], bike: [[-.02, .6, .22], [.02, .06, -.16]], str: [[0, .04, .02], [0, .02, -.04]], split: [[-.12, .42, .42], [.12, .26, -.46]], swing: [[-.04, .3, .42], [.04, .26, .4]] }; // feet in the air: right, left

// When each foot carries the weight in a captured stride: the stretch in which it travels backwards as fast as the ground does. Worked out once from the clip itself.
const GAIT = {}, legAt = (b, W, k, o) => { const F = V3(0, -.41, 0).applyQuaternion(W.q['k' + k]).add(V3(0, -.47, 0).applyQuaternion(W.q['t' + k])).add(V3().copy(b.thr[k]).applyQuaternion(W.q.pelvis)).add(W.hip); let lo = 9; for (const v of SOLE) lo = Math.min(lo, a1.copy(v).applyQuaternion(W.q['a' + k]).y + F.y); o.lo = lo; o.x = F.x; o.z = F.z; return o; };
function gait(b, n) {
  if (GAIT[n]) return GAIT[n]; const N = 48, P = new Pose(), I = MV.c[n].at, g = { sink: 0 }, ax = n === 'slide' ? 'x' : 'z', dir = n === 'back' ? 1 : -1, step = I.v * I.dur / N; let sum = 0, cnt = 0;
  for (const k of [1, -1]) { const L = Array.from({ length: N }, (_, i) => { sample(P, n, i / N, { frac: 1 }); return legAt(b, P, k, {}); }), on = L.map((x, i) => { const v = (L[(i + 1) % N][ax] - L[(i + N - 1) % N][ax]) / 2 * dir / step; return v > .55; }); let best = [0, 0]; for (let i = 0; i < N; i++) if (on[i] && !on[(i + N - 1) % N]) { let l = 0; while (l < N && on[(i + l) % N]) l++; if (l > best[1]) best = [i, l]; } let a = best[0] / N, len = best[1] / N; if (k > 0 && a > .5) a -= 1; const lo = L[best[0]].lo; for (let i = 0; i < best[1]; i++) { sum += L[(best[0] + i) % N].lo; cnt++; } g[k] = [a, len, lo]; }
  g.sink = Math.max(0, sum / Math.max(1, cnt)); g[1][2] -= g.sink; g[-1][2] -= g.sink; return GAIT[n] = g;
}
export { SOLE, MV, GAIT };
export class Mover extends Baller {
  setup() { this.want = new Pose(); this.tf = {}; for (const n of BN) this.tf[n] = new Turn(); this.hf = new Flow(); this.bf = new Flow(); this.wf = { 1: new Flow(), '-1': new Flow() }; this.wt = { 1: new Turn(), '-1': new Turn() }; this.key = ''; this.hk = { 1: '', '-1': '' }; this.bk = ''; this.st = Math.random(); this.idle = Math.random() * 6; this.acc = V3(); this.lvx = this.lvz = 0; this.go = 0; this.ft = { 1: { g: V3(), o: V3(), on: 0 }, '-1': { g: V3(), o: V3(), on: 0 } }; this.ar = { 1: 0, '-1': 0 }; this.pw3 = { 1: V3(), '-1': V3() }; this.pw = { 1: 0, '-1': 0 }; this.kd = { 1: V3(), '-1': V3() }; this.ed = { 1: V3(), '-1': V3() }; this.cr = 0; this.tw = 0; this.wh = 0; this.dr = { ph: 0, y: .8, x: .4, z: .3 }; }
  reset() { for (const f of [this.hf, this.bf, this.wf[1], this.wf[-1], this.wt[1], this.wt[-1], ...Object.values(this.tf)]) f.on = 0; this.ft[1].on = this.ft[-1].on = 0; this.kd[1].set(0, 0, 0); this.kd[-1].set(0, 0, 0); this.ed[1].set(0, 0, 0); this.ed[-1].set(0, 0, 0); this.key = this.bk = ''; this.sv?.set(0, 0, 0); }

  freeze() { // remember everything that is in motion; returns a function that puts it back, for when a body is posed only to measure something
    const L = [], see = (o, d = 0) => { for (const k in o) { const x = o[k]; if (typeof x === 'number' || typeof x === 'string' || typeof x === 'boolean' || x === undefined || x === null) L.push(() => o[k] = x); else if (x.isVector3 || x.isQuaternion) { const c = x.clone(); L.push(() => { x.copy(c); o[k] = x; }); } else if (d < 3) see(x, d + 1); } }, N = ['tf', 'hf', 'bf', 'wf', 'wt', 'hk', 'ft', 'ar', 'pw', 'pw3', 'ed', 'kd', 'dr', 'curl', 'hp']; for (const n of N) see(this[n]); for (const n of ['acc', 'sv']) { const v = this[n], c = v?.clone(); if (v) L.push(() => v.copy(c)); }
    for (const n of ['key', 'bk', 'st', 'idle', 'lvx', 'lvz', 'go', 'cr', 'tw', 'wh', 'tx', 'tz', 'sdv', 'phase', 'gu', 'spn', 'at', 'dk']) { const x = this[n]; L.push(() => this[n] = x); } see(this.w8); const bn = this.bf.on, ry = this.root.rotation.y; L.push(() => { this.bf.on = bn; this.root.rotation.y = ry; });
    for (const o of [this.body, this.pelvis, this.head, this.neck, ...[1, -1].flatMap(k => [this.arm[k].u, this.arm[k].f, this.hand[k], this.fing[k], this.leg[k].u, this.leg[k].f, this.leg[k].ft])]) { const v = o.position.clone(), q = o.quaternion.clone(); L.push(() => { o.position.copy(v); o.quaternion.copy(q); }); } return () => L.forEach(f => f());
  }

  // ---------- step 1: the captured base ----------
  // Legs that match the ground speed. Forward, back and sideways strides are blended by where the body is really going, and played at the speed that keeps the feet from sliding
  stride(o, lx, lz, dt, guard) {
    const sp = Math.hypot(lx, lz), a = Math.atan2(lx, lz), aa = Math.abs(a), w8 = this.w8 ??= { s: 0, b: 0, r: 0, q: 0 }, ease = (k, x) => w8[k] = this.go < .05 ? x : damp(w8[k], x, 11, dt), side0 = guard ? ss(.55, 1.05, aa) * (1 - ss(2.1, 2.6, aa)) : ss(.95, 1.3, aa) * (1 - ss(1.9, 2.3, aa)), side = ease('s', side0), bk = ease('b', aa > 1.6 ? 1 - side0 : 0), fw = Math.max(0, 1 - side - bk); let D = 0; const I = n => MV.c[n].at, use = [];
    if (fw > 0) { const k1 = ease('r', ss(1.6, 2.5, sp)), k2 = ease('q', ss(2.9, 4.4, sp)); use.push(['walk', fw * (1 - k1)], ['run', fw * k1 * (1 - k2)], ['sprint', fw * k1 * k2]); } if (bk > .01) use.push(['back', bk]); if (side > .01) use.push(['slide', side]);
    let W = 0; const wn = this.win ??= { 1: [0, 0, 0], '-1': [0, 0, 0] }; let sink = 0; wn[1].fill(0); wn[-1].fill(0); for (const [n, w] of use) if (w > .001) { const i = I(n), g = gait(this, n), m = n === 'slide' && lx < 0 ? -1 : 1; sink += g.sink * w; for (const k of [1, -1]) { const e = g[k * m]; let a = e[0]; if (m < 0) a -= k > 0 ? .5 : -.5; for (let j = 0; j < 3; j++) wn[k][j] += (j ? e[j] : a) * w; } D += w * i.v * i.dur; sample(TMP, n, this.st + (n === 'slide' && lx < 0 ? 0 : 0), { frac: 1, mirror: n === 'slide' && lx < 0 }); W += w; if (W === w) o.copy(TMP); else o.mix(TMP, w / W); }
    { const q = fw + bk + side || 1; for (const k of [1, -1]) for (let j = 0; j < 3; j++) wn[k][j] /= q; o.hip.y -= sink / q; } this.gt = 1; this.st = (this.st + dt * sp / Math.max(.6, D * clamp(this.go, .38, 1))) % 1; // shorter steps when slow, never slower legs
     const tw = side > .5 ? 0 : aa > 1.6 ? a - Math.sign(a) * Math.PI : a; this.tw = damp(this.tw, clamp(tw, -1, 1) * (1 - side), 12, dt); if (Math.abs(this.tw) > .01) { q1.setFromAxisAngle(AY, this.tw); q2.setFromAxisAngle(AY, this.tw * .35); for (const n of BN) o.q[n].premultiply(LOW.has(n) ? q1 : n === 'head' ? Q() : q2); } return o;
  }

  // ---------- the whole frame ----------
  pose(dt, o = {}) {
    if (!this.want) return; let vx = o.vx || 0, vz = o.vz || 0; { const R = this.root.position, L = this.lr ??= R.clone(), x = dt > .001 ? (R.x - L.x) / dt : 0, z = dt > .001 ? (R.z - L.z) / dt : 0, d = Math.hypot(x, z); if (d > .05 && d < 11 && Math.hypot(x - vx, z - vz) < 4) { vx = x; vz = z; } L.copy(R); } // the legs follow where the body really went, bumps included
    const c = Math.cos(-this.yaw), s = Math.sin(-this.yaw), lx = (vx * c + vz * s) / this.s, lz = (-vx * s + vz * c) / this.s, sp = Math.hypot(lx, lz), W = this.want, air = o.air, L = o.act; this.idle += dt; this.phase += dt * (sp > .3 ? 5 + sp * 1.75 : 0);
    if (dt > .001) { const k = 1 - Math.exp(-7 * dt), m = V3((lx - this.lvx) / dt, 0, (lz - this.lvz) / dt).clampLength(0, 16); this.acc.lerp(air ? V3() : m, k); this.lvx = lx; this.lvz = lz; }
    const gl = this.sv ??= V3(); gl.set(damp(gl.x, air ? 0 : lx, 17, dt), 0, damp(gl.z, air ? 0 : lz, 17, dt)); { const g = ss(.15, 1.2, gl.length()); this.go = damp(this.go, g, g < this.go ? 22 : 12, dt); this.gu = damp(this.gu || 0, this.go, 10, dt); } let key; // legs follow a slightly smoothed velocity, so turning back passes through standing
    if (L) { sample(W, L.n, L.at, L); key = L.k || L.n + (L.mirror ? 'm' : ''); W.hip.y += L.lift || 0; if (L.kick) for (const n of ['t1', 'k1', 'a1']) W.q[n].premultiply(q1.setFromAxisAngle(AX, -.75 * L.kick)); if (L.tuck) for (const n of ['k1', 'a1', 'k-1', 'a-1']) W.q[n].premultiply(q1.setFromAxisAngle(AX, .9 * L.tuck)); if (this.go > .02 && !air && !L.whole) { this.stride(T2, gl.x, gl.z, dt, o.guard); W.mix(T2, this.go, 'low'); } }
    else { const rest = o.drib ? 'handle' : o.guard ? 'guard' : o.ready ? 'triple' : 'stand'; key = rest;
      if (o.drib) { const S = [0, .9, 1.8][this.dr.n % 3 | 0] + this.dr.ph * .9; sample(W, 'handle', S, { mirror: o.drib.side < 0 }); } else sample(W, rest, this.idle * (o.guard ? 1.15 : 1));
      if (rest === 'stand' && this.calm) W.mix(this.easy(TMP), this.calm);
      if (o.alert) { sample(TMP, 'guard', this.idle * .8); W.mix(TMP, o.alert); }
      if (this.go > .004 || this.gu > .004) { this.stride(T2, gl.x, gl.z, dt, o.guard); if (o.guard) { W.mix(T2, this.go, 'low'); } else { W.mix(T2, this.go, 'low'); W.mix(T2, this.gu * (o.drib ? .72 : 1), 'up'); } } }
    if (air) key = 'air' + (L ? key : o.legs || ''); if (o.key) key = o.key;
    // step 2: what the moment adds
    this.cr = damp(this.cr, clamp(o.crouch || 0) * (L ? .6 : 1), 12, dt); const run = clamp(sp / 5), ln = o.lean || 0, sd = o.side || 0;
    if (!air && !o.still) { const tz = clamp(this.acc.z / G * .55, -.26, .24), tx = clamp(this.acc.x / G * .55, -.24, .24); this.tz = damp(this.tz || 0, tz, 10, dt); this.tx = damp(this.tx || 0, tx, 10, dt); } else { this.tz = damp(this.tz || 0, 0, 8, dt); this.tx = damp(this.tx || 0, 0, 8, dt); }
    q1.setFromEuler(new THREE.Euler(this.tz, 0, -this.tx)); for (const n of TIP) W.q[n].premultiply(n === 'head' ? q2.copy(q1).slerp(Q(), .7) : q1); W.hip.x += this.tx * .55; W.hip.z += this.tz * .5; // the whole body tips into the push, from the feet
    this.wh = damp(this.wh, ln + this.cr * .24 * (1 - this.go * .5), 12, dt); this.sdv = damp(this.sdv || 0, sd, 12, dt); q1.setFromEuler(new THREE.Euler(this.wh, 0, this.sdv)); q2.copy(q1).slerp(Q(), .5); for (const n of BN) if (!LOW.has(n) && n !== 'head') W.q[n].premultiply(q1); W.q.pelvis.premultiply(q2); if (o.nod) W.q.head.multiply(q3.setFromAxisAngle(AX, o.nod));
    if (o.look) W.q.head.premultiply(q3.setFromAxisAngle(AY, clamp(o.look, -1.1, 1.1) * .8)); W.hip.y -= this.cr * .17 + (o.fall || 0) * .6; W.hip.x -= this.sdv * .12;
    if (air && !L) this.flying(W, o);
    // step 3: momentum across changes
    this.show(W, dt, key, o.quick || 15); this.root.rotation.set(0, this.yaw + (o.spin || 0), 0);
    this.feet(dt, air || o.fall || L?.whole ? 1 : 0, sp, o); this.solve(dt, o);
  }
  // Standing around like anybody does: weight on one leg and then the other, arms hanging, breathing
  easy(W) {
    const t = this.idle * .55 + this.sd0, sh = Math.tanh(Math.sin(t) * 2.4), br = Math.sin(this.idle * 1.7); W.hip.set(sh * .026, .893, -.004); W.q.pelvis.setFromEuler(E0.set(.02, .05 * sh, sh * .045)); W.q.body.setFromEuler(E0.set(.025 + br * .008, -.04 * sh, -sh * .03)); W.q.head.setFromEuler(E0.set(.02, Math.sin(this.idle * .37 + this.sd0) * .13, sh * .02)); W.air = W.hold = 0;
    for (const k of [1, -1]) { const w = -k * sh, S = V3().copy(this.thr[k]).applyQuaternion(W.q.pelvis).add(W.hip), T = V3(-k * .115 - k * (w < 0 ? .02 : 0), .055, w < 0 ? .05 : -.012); W.q['t' + k].identity(); W.q['k' + k].identity(); reach(S, W.q['t' + k], W.q['k' + k], .47, .41, T, V3(-k * .22, 0, 1), 1); W.q['a' + k].setFromAxisAngle(AY, -k * .22);
      const U = V3(-k * (.15 + this.wd0), -1, -.05 + br * .006), F = V3(-k * .03, -1, .16); W.q['u' + k].setFromUnitVectors(DOWN, U.normalize()); W.q['f' + k].setFromUnitVectors(DOWN, F.normalize()); this.facing(k, W.q['h' + k], V3(k, -.1, -.22), V3(k * .05, -1, .16)); W['c' + k] = .34; }
    return W;
  }
  // Joints from the wanted pose, with what is left of the last one
  show(W, dt, key, w) { const cut = key !== this.key; this.key = key; for (const n of BN) this.tf[n].step(W.q[n], dt, cut, w); this.hf.step(W.hip, dt, cut, w); }
  flying(W, o) { // legs in the air, on their way to a shape
    const tk = o.tuck || 0, sh = LEGS[o.legs]; for (const k of [1, -1]) { const g = sh?.[k > 0 ? 0 : 1], q = .4 + tk * .6; const f = g ? V3(-k * .1 + g[0] * q, .06 + g[1] * q, g[2] * q) : o.kick && k > 0 ? V3(-k * .09, .2, .36) : V3(-k * .09, .06 + tk * (k > 0 ? .42 : .20), -tk * (k > 0 ? -.2 : .34) - .05), S = this.thr[k].clone().applyQuaternion(W.q.pelvis).add(W.hip); f.y += W.hip.y - .92; reach(S, W.q['t' + k], W.q['k' + k], .47, .41, f, V3(-k * .15, 0, 1), .6); W.q['a' + k].copy(W.q['k' + k]).multiply(q3.setFromAxisAngle(AX, .42)); }
  }

  // ---------- step 4: feet ----------
  feet(dt, free, sp, o) {
    const W = this.want, c = Math.cos(this.yaw), s = Math.sin(this.yaw), R = this.root.position;
    const gw = !free && this.gt ? ss(.05, .45, this.go) : 0, J = {}; this.gt = 0; let need = 0;
    for (const k of [1, -1]) {
      const F = this.ft[k], S = V3().copy(this.thr[k]).applyQuaternion(W.q.pelvis).add(W.hip), K = V3(0, -.47, 0).applyQuaternion(W.q['t' + k]).add(S), A = V3(0, -.41, 0).applyQuaternion(W.q['k' + k]).add(K), qf = W.q['a' + k], T = A.clone(); if (o.wide) T.x -= k * o.wide * .07 * (1 - this.go);
      let lo = 9, li = 0; SOLE.forEach((v, i) => { const y = a1.copy(v).applyQuaternion(qf).y + T.y; if (y < lo) { lo = y; li = i; } }); if (F.on && F.i !== undefined && a1.copy(SOLE[F.i]).applyQuaternion(qf).y + T.y < lo + .006) li = F.i; const cp = V3().copy(SOLE[li]).applyQuaternion(qf); // cp: the part of the shoe that is touching
      let stance = 0, dy = -Math.min(lo, 0); if (gw) { const [a, len, ls] = this.win[k], x = ((this.st - a) % 1 + 1) % 1; stance = x < len; let y; if (stance) { y = -lo; F.le = lo; } else { const u = (x - len) / (1 - len), e = u * u * (3 - 2 * u); y = Math.max(lo - lerp(F.le ?? ls, ls, e), Math.pow(Math.sin(u * Math.PI), .6) * (.035 + .02 * this.go)) - lo; } dy = lerp(dy, y, gw); }
      if (free) { F.on = F.sp = 0; F.o.multiplyScalar(Math.exp(-14 * dt)); T.add(F.o); if (lo < 0 && R.y < .05) T.y -= lo; }
      else { // on the floor it stays where it landed, until the stride lifts it or the body has moved too far
        const other = this.ft[-k], step = F.sp > 0, down = !step && (gw > .4 ? stance : lo < .035 + this.cr * .1), w = a1.set(((T.x + cp.x) * c + (T.z + cp.z) * s) * this.s + R.x, 0, (-(T.x + cp.x) * s + (T.z + cp.z) * c) * this.s + R.z); if (down && (!F.on || li !== F.i)) { F.i = li; // heel, then the ball of the foot: each part stays put while it carries the weight
          F.on = 1; F.g.copy(w); F.g.x += (F.o.x * c + F.o.z * s) * this.s; F.g.z += (-F.o.x * s + F.o.z * c) * this.s; }
        if (F.on) { const x = (F.g.x - w.x) / this.s, z = (F.g.z - w.z) / this.s; F.o.set(x * c - z * s, 0, x * s + z * c); const e = Math.hypot(x, z), m = (sp > .4 ? .17 : .10) + (other.sp > 0 ? .09 : 0); if (!down || e > m) { if (e > .7) F.o.set(0, 0, 0); else if (e > m) { F.o.multiplyScalar(m / e); F.sp = 1; F.o0 = (F.o0 || V3()).copy(F.o); } F.on = 0; } } else if (F.sp > 0) { F.sp = Math.max(0, F.sp - dt / lerp(.17, .11, this.go)); const u = F.sp; F.o.copy(F.o0).multiplyScalar(u * u * (3 - 2 * u)); dy = Math.max(dy, -lo + Math.sin(u * Math.PI) * .055); } else F.o.multiplyScalar(Math.exp(-13 * dt)); // out of reach: a quick step under the body, never a drag
        T.x += F.o.x; T.z += F.o.z; T.y += dy; if (down && lo > 0 && sp < .5 && !gw) T.y -= lo * .9;
        if (down) { const h = Math.hypot(T.x - S.x, T.z - S.z), v = Math.sqrt(Math.max(.2, .876 * .876 - h * h)); need = Math.max(need, S.y - T.y - v); }
      } J[k] = [S, T, qf];
    }
    this.hd = damp(this.hd || 0, clamp(need, 0, .12), need > (this.hd || 0) ? 30 : 9, dt); W.hip.y -= this.hd; // the hips come down far enough for the leg to reach the floor
    for (const k of [1, -1]) { const [S, T, qf] = J[k]; S.y -= this.hd;
      reach(S, W.q['t' + k], W.q['k' + k], .47, .41, T, V3(-k * .12, 0, 1), .15, this.kd[k], 1 - Math.exp(-24 * dt)); const l = this.leg[k]; l.u.position.copy(S); l.u.quaternion.copy(W.q['t' + k]); l.f.quaternion.copy(q1.copy(W.q['t' + k]).invert().multiply(W.q['k' + k])); l.ft.quaternion.copy(q1.copy(W.q['k' + k]).invert().multiply(qf));
    }
  }

  // ---------- steps 5 and 6: arms, ball, hands ----------
  shoulder(k, o) { return o.copy(this.arm[k].u.position).applyQuaternion(this.want.q.body).add(this.want.hip); }
  // How this very hand holds a ball: tried on its real skin, with the fingers opened a little more or less, until the palm, the thumb and as many fingers as possible lie on it. Worked out once per body
  grip(k) {
    if (this.gp?.[k]) return this.gp[k]; const R = .15 / this.s, N = this.np[k], X = V3().crossVectors(N, DOWN), fi = this.fing[k].position, S = this.skin[k], n0 = S.length / 4; let sum = 0; for (let i = 0; i < S.length; i += 7) sum += S[i] * (i % 11 + 1); const key = [k, R.toFixed(4), n0, sum.toFixed(3)].join(); if (GRIP[key]) return (this.gp ??= {})[k] = GRIP[key];
    const top = new Map(), v = V3(); for (let i = 0; i < n0; i++) { v.fromArray(S, i * 4); const f = S[i * 4 + 3], a = v.dot(DOWN), b = v.dot(X) * k, n = v.dot(N), c = Math.round(a / .007) * 99 + Math.round(b / .007), t = a > .14 && f > .5 ? clamp(Math.floor((b + .07) / .035), 0, 3) + 1 : b < -.07 ? 0 : 5, o = top.get(c); if (!o || n > o[3]) top.set(c, [v.clone(), f, t, n]); } // the palm side only: thumb, four stretches of finger, palm
    const P = [...top.values()], m = P.length, A = new Float64Array(m), B = new Float64Array(m), C = new Float64Array(m), near = new Float64Array(6); let best = null;
    for (let c = -.7; c < .75; c += .1) { q3.setFromAxisAngle(AZ, k * c); P.forEach(([p, f], i) => { v.copy(p); if (f) v.lerp(a1.copy(p).sub(fi).applyQuaternion(q3).add(fi), f); A[i] = v.dot(DOWN); B[i] = v.dot(X) * k; C[i] = v.dot(N); }); for (const d of [.08, .095, .11, .125, .14]) for (const x of [-.07, -.05, -.03, -.01, .01]) { let h = 0; for (let i = 0; i < m; i++) { const r = (A[i] - d) * (A[i] - d) + (B[i] - x) * (B[i] - x); if (r < R * R) { const y = C[i] + Math.sqrt(R * R - r); if (y > h) h = y; } } near.fill(1); for (let i = 0; i < m; i++) { const g = Math.sqrt((A[i] - d) * (A[i] - d) + (B[i] - x) * (B[i] - x) + (C[i] - h) * (C[i] - h)) - R, t = P[i][2]; if (g < near[t]) near[t] = g; } let q = 0; for (let t = 0; t < 6; t++) q += (t === 5 ? 1.5 : t ? 1 : .5) * Math.exp(-near[t] / .009); if (!best || q > best.q) best = { q, c, at: V3().addScaledVector(DOWN, d).addScaledVector(X, x * k).addScaledVector(N, h) }; } }
    return (this.gp ??= {})[k] = GRIP[key] = best;
  }
  seat(k) { return this.grip(k).at; }
  wrist(k, o, P, qh) { return o.copy(this.seat(k)).negate().applyQuaternion(qh).add(P); } // the wrist that puts this palm against a ball at P
  touch(k, o, W, qh) { return o.copy(this.seat(k)).applyQuaternion(qh).add(W); } // and the ball that sits in this palm
  facing(k, o, N, F) { basis(B1, N, F); basis(q4, this.np[k], DOWN); return o.copy(B1).multiply(q4.invert()); } // a hand whose palm looks along N with the fingers toward F
  solve(dt, o) {
    const W = this.want, b = this.body, A = this.aw * .3; b.position.copy(W.hip); b.quaternion.copy(W.q.body); this.hipY = W.hip.y; this.pelvis.position.copy(W.hip); this.pelvis.quaternion.copy(W.q.pelvis); this.head.quaternion.copy(q1.copy(W.q.body).invert().multiply(W.q.head)); this.neck.quaternion.identity().slerp(this.head.quaternion, .5);
    const H = o.hold || o.drib && this.dribble(dt, o.drib) || null; let P = null; if (H?.ghost) { P = V3().copy(H.at); this.bk = ''; } else if (H) { P = V3().copy(H.at === 'clip' ? W.ball : H.at); if (H.at === 'clip') P.y *= this.ky || 1; if (H.from) P.lerp(H.from, 1 - H.k); if (H.add) P.add(H.add); if (H.key !== this.bk || !this.bf.on) { const w = o.ball && o.ball.y > .05 ? this.local(o.ball, o.spin) : null; if (w && w.distanceTo(P) < 2.4) { this.bf.on = 1; this.bf.last.copy(w); if (!this.bk) this.bf.lv.set(0, 0, 0); } else if (w) this.bf.on = 0; else if (!w) this.bf.on = 0; this.bf.step(P, dt, !!w, 17); this.bk = H.key; } else this.bf.step(P, dt, 0, 17); if (P.y < .15 / this.s) P.y = .15 / this.s; } else this.bk = '';
    if (H && !H.ghost && !H[this.ldr]) this.ldr = H[1] ? 1 : H[-1] ? -1 : 0; const ld = this.ldr || 1; // one hand carries the ball and goes first, the other fits itself around it
    for (const k of [ld, -ld]) {
      const S = this.shoulder(k, V3()), U = W.q['u' + k], F = W.q['f' + k], qh = W.q['h' + k], T = V3(0, -A, 0).applyQuaternion(U).add(S).add(a1.set(0, -A, 0).applyQuaternion(F)), want = k > 0 ? o.rh : o.lh, h = H && (H.who !== 'clip' || W.hold === 3 || W.hold === (k > 0 ? 1 : 2)) && H[k]; let hk = 'free', hx = null, cl = W['c' + k];
      this.ar[k] = damp(this.ar[k], want && !h ? 1 : 0, 13, dt); if (want) this.hp[k].copy(want); if (this.ar[k] > .01) { const t = a1.copy(this.hp[k]).addScaledVector(DOWN, 0); t.sub(S); const l = t.length(); t.multiplyScalar(Math.max(.1, l - .1) / l).add(S); T.lerp(t, this.ar[k]); if (!h) { hk = 'aim'; q1.setFromUnitVectors(n1.copy(DOWN).applyQuaternion(qh), n2.copy(T).sub(S).normalize().lerp(a2.set(0, .5, .6), .25).normalize()); qh.slerp(q2.copy(qh).premultiply(q1), this.ar[k] * .7); } }
      if (h) { hk = h.key || H.key; const at = h.off ? P.clone().add(h.off) : P.clone(), fly = h.off && h.abs ? 1 : ss(.07, .22, this.bf.o.length()); if (fly) at.addScaledVector(this.bf.o, -fly); if (h.N) this.facing(k, qh, h.N, h.F); else this.cling(k, qh, at, T, h); cl = h.curl ?? this.grip(k).c; hx = at; }
      const cut = hk !== this.hk[k] || !!want && !h && this.pw3[k].distanceTo(want) > .12; if (want) this.pw3[k].copy(want); this.hk[k] = hk; this.wt[k].step(qh, dt, cut, 20); if (hx) this.wrist(k, T, hx, qh); this.wf[k].step(T, dt, cut, 20); // a hand on the ball turns first and slides round the surface with it
      const nr = o.near || this.near, X = !H?.ghost && P || nr && this.local(nr, o.spin); if (X) { this.clear(k, T, qh, X); for (let i = h?.lead && k === ld ? 4 : 0; i < 4 && T.distanceTo(S) > A * 1.994; i++) { T.sub(S).setLength(A * 1.99).add(S); this.clear(k, T, qh, X); } /* at full stretch it slides round the ball instead of through it */ if (!h && X.distanceToSquared(T) < .2) cl = this.grip(k).c; } // whatever the hand is doing, it stays outside the ball
      const got = reach(S, U, F, A, A, T, V3(-k * .55, -.8, -.35), this.pw[k] = damp(this.pw[k], h ? .35 : this.ar[k] * .3, 12, dt), this.ed[k], 1 - Math.exp(-15 * dt)); // got: where the wrist really ended up
      q1.copy(F).invert().multiply(qh); const tw = 2 * Math.atan2(q1.y, q1.w), t2 = Math.atan2(Math.sin(tw), Math.cos(tw)); F.multiply(q2.setFromAxisAngle(AY, clamp(t2, -1.9, 1.9) * .55)); // the forearm shares the twist of the hand
      if (h?.lead && P && !H.ghost && k === ld) { const d = this.touch(k, a3, got, qh).distanceTo(P); const w = this.bf.o.length() < .07 ? 1 : 1 - ss(.05, .11, d); if (d > .002) P.lerp(a3, w); if (this.at && this.hoK === this.bk) { const l = P.distanceTo(this.at), m = 15 * dt; if (l > m) P.lerp(this.at, 1 - m / l); } /* from hand to hand it may be quick, but it never blinks across */ this.hoK = this.bk; } /* a ball this close settles into the hand */ this.got ??= {}; (this.got[k] ??= V3()).copy(got); this.curl[k] = damp(this.curl[k], cl, 16, dt);
      const a = this.arm[k]; a.u.quaternion.copy(q1.copy(W.q.body).invert().multiply(U)); a.f.quaternion.copy(q1.copy(U).invert().multiply(F)); this.hand[k].quaternion.copy(q1.copy(F).invert().multiply(qh)); this.fing[k].rotation.set(0, 0, k * this.curl[k]); if (!want || h) this.hp[k].copy(got);
    }
    this.spn = o.spin || 0; this.soft2?.(); this.at = H?.ghost ? null : P; if (this.at && o.ball) { this.toWorld(P, o.ball); if (o.spin) { const c = Math.cos(o.spin), s = Math.sin(o.spin), x = o.ball.x - this.root.position.x, z = o.ball.z - this.root.position.z; o.ball.x = x * c + z * s + this.root.position.x; o.ball.z = -x * s + z * c + this.root.position.z; } }
  }
  held(o) { return this.toWorld(this.spn ? this.at.clone().applyAxisAngle(AY, this.spn) : this.at, o); } // where the ball in these hands is, in the world
  local(v, spin) { const p = this.toLocal(v); return spin ? p.applyAxisAngle(AY, -spin) : p; }
  // A palm laid on the ball from wherever the arm already is
  cling(k, qh, P, T, h) { const pal = a1.set(0, 0, 0).addScaledVector(DOWN, .09).applyQuaternion(qh).add(T), N = V3().copy(P).sub(pal), l = N.length(); N.divideScalar(l || 1); N.lerp(h.side || V3(k, .1, .15).normalize(), clamp(1 - l / .1) * .9 + (h.mix || 0)).normalize(); const F = V3().copy(DOWN).applyQuaternion(qh); if (h.F) F.lerp(h.F, h.mf ?? .5); return this.facing(k, qh, N, F); }
  // Push a hand out if any part of it would be inside the ball
  clear(k, T, qh, P) {
    if (T.distanceToSquared(P) > .16) return; const f0 = this.fing[k].position, S = this.skin[k], R = .1502 / this.s, c = Math.cos(k * this.curl[k]), z = Math.sin(k * this.curl[k]), p = a1.copy(P).sub(T).applyQuaternion(q3.copy(qh).invert()); let mx = 0, my = 0, mz = 0; // worked out in the space of the hand
    for (let i = 0; i < 8; i++) { let l2 = R * R, X = 0, Y = 0, Z = 0, hit = 0; for (let j = 0; j < S.length; j += 4) { let x = S[j], y = S[j + 1]; const f = S[j + 3]; if (f) { const u = x - f0.x, w = y - f0.y; x += (u * c - w * z + f0.x - x) * f; y += (u * z + w * c + f0.y - y) * f; } x += mx - p.x; y += my - p.y; const w = S[j + 2] + mz - p.z, d = x * x + y * y + w * w; if (d < l2) { l2 = d; X = x; Y = y; Z = w; hit = 1; } } if (!hit) break; const l = Math.sqrt(l2); if (l < 1e-4) { my += R; continue; } const m = (R - l) / l; mx += X * m; my += Y * m; mz += Z * m; }
    if (mx || my || mz) T.add(a1.set(mx, my, mz).applyQuaternion(qh));
  }
  // The ball under a dribbling hand. side: 1 right. y: working height, ahead: metres in front, out: beside the hip
  dribble(dt, o) {
    const D = this.dr, k = o.side, l = this.bf.last; if (this.bf.on && this.bk && !this.bk.startsWith('drib')) { D.x = clamp(-k * l.x, .2, .6); D.y = clamp(l.y, .5, 1.1); D.z = clamp(l.z, -.1, .7); D.ph = .1; D.T = 0; } const run = this.go * clamp(Math.hypot(this.lvx, this.lvz) / 5); if (D.side !== k) { D.side = k; } D.y = damp(D.y, (o.y ?? lerp(.80, .86, run)) - this.cr * .16, 7, dt); D.x = damp(D.x, o.out ?? lerp(.37, .40, run), 7, dt); D.z = damp(D.z, o.ahead ?? lerp(.30, .46, run), 7, dt); const T0 = o.T ?? lerp(.68, .60, run) * (D.y + .5) / 1.3, T = D.T = D.T ? damp(D.T, T0, 6, dt) : T0, was = D.ph; D.ph += dt / T * (o.fast || 1); if (D.ph >= 1) { D.ph -= Math.floor(D.ph); D.n = (D.n || 0) + 1; }
    const f = HELD + (1 - HELD) * .45; if (was < f && D.ph >= f) o.hit?.(); const B = bounce(D.ph, D.y, T, .15 / this.s), u = D.ph < HELD ? 0 : (D.ph - HELD) / (1 - HELD), m = u < .45 ? u / .45 : 1 - (u - .45) / .55, vz = .05 * run + .03, at = V3(-k * (D.x + .03 * m), B.y, D.z + vz * m), w = Math.cos((D.ph - HELD - .05) * 6.283);
    return { key: 'drib' + k, at, [k]: { off: V3(k * .03 * m, B.hand, -vz * m), N: V3(k * (.16 + .06 * w), -1, .10 + .16 * w), F: V3(k * .22, -.12 - .34 * w, 1), curl: this.grip(k).c + (B.held ? 0 : .12) } };
  }
  // Legacy captured clips (sitting, falling, clapping) still play; what they leave behind is picked up smoothly
  clip(name, at, dt, o = {}) { super.clip(name, at, dt, o); if (name.startsWith('sit')) { q1.copy(this.body.quaternion); this.body.quaternion.slerp(mb.identity(), .62); q2.copy(this.body.quaternion).invert().multiply(q1); this.head.quaternion.premultiply(q2.slerp(mb.identity(), .6)); } this.pelvis.position.copy(this.body.position); this.pelvis.quaternion.identity().slerp(this.body.quaternion, .5); this.neck.quaternion.identity().slerp(this.head.quaternion, .5); for (const s of [1, -1]) { this.leg[s].u.position.copy(this.thr[s]).applyQuaternion(this.pelvis.quaternion).add(this.body.position); this.hand[s].quaternion.slerp(mb.identity(), 1 - Math.exp(-10 * dt)); this.curl[s] = damp(this.curl[s], .3, 8, dt); this.fing[s].rotation.set(0, 0, s * this.curl[s]); } this.soft2?.(); this.read(dt); }
  off(v, by = .002) { // once everything has been placed: a ball going past does not go through a hand
    const X = this.toLocal(v), bq = this.body.quaternion, A = this.aw * .3; for (const k of [1, -1]) { const a = this.arm[k], U = Q().copy(bq).multiply(a.u.quaternion), F = U.clone().multiply(a.f.quaternion), h = F.clone().multiply(this.hand[k].quaternion), T = this.where(k, V3()), t = T.clone(); this.clear(k, T, h, X); if (T.distanceTo(t) < by) continue; reach(a.u.position.clone().applyQuaternion(bq).add(this.body.position), U, F, A, A, T, V3(-k * .55, -.8, -.35), .1); a.u.quaternion.copy(bq).invert().multiply(U); a.f.quaternion.copy(U).invert().multiply(F); this.hand[k].quaternion.copy(F).invert().multiply(h); }
  }
  read(dt) { // remember the pose on screen, so the next one can start from it
    const g = (n, q) => { const t = this.tf[n]; t.last.copy(q); t.lv.set(0, 0, 0); t.o.set(0, 0, 0); t.v.set(0, 0, 0); t.on = 1; }, bq = this.body.quaternion; g('body', bq); g('pelvis', this.pelvis.quaternion); g('head', q1.copy(bq).multiply(this.head.quaternion)); for (const k of [1, -1]) { const a = this.arm[k], l = this.leg[k]; g('u' + k, q1.copy(bq).multiply(a.u.quaternion)); g('f' + k, q1.multiply(a.f.quaternion)); g('h' + k, q1.multiply(this.hand[k].quaternion)); this.wt[k].last.copy(q1); this.wt[k].lv.set(0, 0, 0); this.wt[k].on = 1; g('t' + k, q1.copy(l.u.quaternion)); g('k' + k, q1.multiply(l.f.quaternion)); g('a' + k, q1.multiply(l.ft.quaternion)); this.where(k, this.wf[k].last); this.wf[k].lv.set(0, 0, 0); this.wf[k].on = 1; this.hk[k] = 'clip'; this.ft[k].on = 0; } this.hf.last.copy(this.body.position); this.hf.lv.set(0, 0, 0); this.hf.on = 1; this.key = 'clip'; this.bk = '';
  }
  where(k, o) { const A = this.aw * .3, bq = this.body.quaternion, a = this.arm[k]; o.set(0, -A, 0).applyQuaternion(a.f.quaternion).add(a1.set(0, -A, 0)).applyQuaternion(a.u.quaternion).add(a.u.position); return o.applyQuaternion(bq).add(this.body.position); } // a wrist, from the joints
  palm(k, o = V3()) { const a = this.arm[k]; q2.copy(this.body.quaternion).multiply(a.u.quaternion).multiply(a.f.quaternion).multiply(this.hand[k].quaternion); this.touch(k, o, this.where(k, V3()), q2); return o.applyAxisAngle(AY, this.root.rotation.y).multiplyScalar(this.s).add(this.root.position); } // where a ball sits against this palm, in the world
  hands(rh, lh) { // place the hands after a clip has posed the rest
    const bq = this.body.quaternion, A = this.aw * .3; [[1, rh], [-1, lh]].forEach(([k, h]) => { if (!h) return; this.hp[k].copy(h); const a = this.arm[k], U = q1.clone().copy(bq).multiply(a.u.quaternion), F = U.clone().multiply(a.f.quaternion), S = a.u.position.clone().applyQuaternion(bq).add(this.body.position), T = h.clone(); if (this.body.position.y < .7) { T.y -= .07; T.z += .03; } T.sub(S); T.multiplyScalar(Math.max(.1, T.length() - .1) / T.length()).add(S); reach(S, U, F, A, A, T, V3(-k * .55, -.8, -.35), .5); a.u.quaternion.copy(bq).invert().multiply(U); a.f.quaternion.copy(U).invert().multiply(F); const dn = 1 - ss(.9, 1.12, h.y); const hq = Q(); this.facing(k, hq, V3(k * (1 - dn * .8), -dn, -.15), V3(k * .3, h.y > 1.1 ? .5 : -.12, 1)); this.hand[k].quaternion.copy(F).invert().multiply(hq); this.fing[k].rotation.set(0, 0, k * (this.curl[k] = .22)); }); this.soft2?.();
  }
}
