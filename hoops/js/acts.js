// What a body does in each moment of a game, written once and used by the match, the dunk lab and the movement lab. Each one returns options for Mover.pose in anim.js.
import { V3, clamp, lerp } from './core.js';
import { bounce, moveInfo, HELD, BALL } from './anim.js';
const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, warp = (t, L) => { for (let i = 1; i < L.length; i++) if (t < L[i][0]) { const [a, b] = L[i - 1], [c, d] = L[i]; return b + (d - b) * clamp((t - a) / (c - a)); } const n = L.length - 1; return L[n][1] + t - L[n][0]; };
const SIDE = { 1: V3(.92, .12, .22), '-1': V3(-.92, .12, .22) }, UPF = V3(0, .8, .5), both = (key, at, x = {}) => ({ key, at, 1: { side: SIDE[1], F: UPF, mf: .35, lead: 1, ...x }, '-1': { side: SIDE[-1], F: UPF, mf: .35, lead: 1, ...x } });
export const carry = (at = V3(0, 1.02, .34)) => both('two', at, { mix: .8 }); // the ball in both hands

// ---------- dribble moves. m: a row of MOVES, k: 0 to 1 through it, h: the hand it starts in, d: its length in seconds ----------
const V = (x, y, z) => V3(x, y, z);
function swap(k, h, d, a, mid, b, key) { // out of one hand, off the floor, into the other
  const A = V(-h * a[0], a[1], a[2]), B = V(h * b[0], b[1], b[2]), c0 = .22, c1 = .80, T = d * (c1 - c0) / (1 - HELD), u = clamp((k - c0) / (c1 - c0)), y = lerp(a[1], b[1], u), P = V(0, 0, 0), free = k > c0 && k < c1; let hv = 0;
  if (free) { const r = bounce(HELD + u * (1 - HELD), y, T); P.y = r.y; hv = r.hand; const s = u < .45 ? u / .45 : (u - .45) / .55; if (u < .45) P.set(lerp(A.x, mid[0] * h, s), P.y, lerp(A.z, mid[1], s)); else P.set(lerp(mid[0] * h, B.x, s), P.y, lerp(mid[1], B.z, s)); }
  else if (k <= c0) { P.copy(A); P.y += Math.sin(k / c0 * Math.PI) * .05; } else { P.copy(B); P.y += Math.sin((k - c1) / (1 - c1) * Math.PI * .5) * .05; }
  const o = { key, at: P }, N0 = V(h * .62, -.85, mid[1] > 0 ? .18 : -.35), N1 = V(-h * .55, -.9, .05), fw = mid[1] < 0 ? -.25 : 1;
  if (k < .62) o[h] = { off: free ? A.clone().addScaledVector(V(h * .5, -.7, 0), .10 * ss(c0, .5, k)).sub(P).setY(Math.max(A.y - .07 * ss(c0, .45, k), P.y) - P.y) : null, N: N0, F: V(h * .5, -.45, fw), key: key + 'a' };
  if (k > .16) o[-h] = { abs: 1, off: k < c1 ? B.clone().sub(P).setY(Math.max(P.y, P.y + hv, B.y - .05 * (1 - u))- P.y) : null, N: N1, F: V(-h * .35, -.2, fw < 0 ? .2 : 1), key: key + 'b' }; return o;
}
export function moveAct(m, k, h, dir, d = m.d) {
  k = clamp(k); const low = .60, o = { crouch: .75, wide: 1, side: -dir * .2, quick: 20, look: 0 };
  if (m.spin && m.swap) { const u = k; if (u < .42) o.hold = { key: 'spin', at: V(-h * .26, .80 - .28 * u, .30), [h]: { N: V(h * .75, -.5, -.42), F: V(h * .35, -.1, 1) } }; else o.hold = swap((u - .42) / .58 * .85 + .15, h, d * .68, [.26, .68, .30], [0, .34], [.34, .64, .30], 'spin2'); o.spin = -dir * m.spin * Math.PI * 2 * (m.back ? Math.sin(k * Math.PI) : ss(0, .9, k)); o.crouch = .6; o.act = { n: 'handle', at: .5, k: 'mv' }; return o; }
  if (m.dbl) { const f = k < .5, u = f ? k * 2 : k * 2 - 1, g = f ? h : -h; o.hold = swap(u, g, d / 2, [.30, low, .30], [0, m.z], [.30, low, .30], 'dbl' + f); o.act = { n: 'cross', at: (g > 0 ? 0 : 0) + u * .6, mirror: g < 0, k: 'mv' + g }; o.side = -g * -.16; return o; }
  if (m.swap) { const back = m.z < 0, legs = Math.abs(m.z) < .15; o.hold = swap(k, h, d, back ? [.36, .66, -.02] : legs ? [.36, .62, .24] : [.36, low, .32], [0, back ? m.z * .75 : legs ? .02 : Math.min(.62, m.z)], back ? [.34, .64, .02] : legs ? [.30, .60, .04] : [.34, low, .32], 'sw' + (back ? 'b' : legs ? 'l' : 'c')); o.act = { n: 'cross', at: k * .62, mirror: h < 0, k: 'mv' }; if (legs) o.wide = 2.2; return o; }
  o.drib = { side: h, y: m.stop && k < .45 ? .9 : m.hop ? .74 : low + .06, T: Math.max(.34, d * .95), out: .38 - (m.fake ? Math.sin(k * Math.PI) * .32 : 0), ahead: m.fwd < 0 ? .26 : .36, key: 'm' }; if (m.spin) { o.spin = -dir * m.spin * Math.PI * 2 * (m.back ? Math.sin(k * Math.PI) : k); } if (m.fwd < 0) { o.act = { n: 'hop', at: .35 + k * d * 1.1, k: 'hop' }; o.lean = -.10; o.crouch = .55; } else if (m.stop || m.hop || !m.side) { o.crouch = k < .5 ? .25 : .8; o.lean = k < .5 ? -.05 : .16; o.side = 0; } return o;
}

// ---------- shooting. t: seconds since it began, id: the ideal release, rel: when it really left the hand, or 0 ----------
const TOP = { side: V3(-.13, -.03, -.01), head: V3(0, .06, -.20), push: V3(.03, -.13, .10) };
const GATHER = V3(-.06, 1.12, .38);
export function shotAct(js, t, id, rel, deep) {
  const j = js || {}, n = deep ? 'three' : 'jumper', I = moveInfo(n), off = id * .3, land = id * 1.74, a0 = I.off - .34, pre = [[0, a0], [off, I.off], [id, I.rel - .02], [id + .4, I.rel]]; let at;
  if (!rel) at = warp(Math.min(t, id + .39), pre); else { const c = warp(Math.min(rel, id + .39), pre), l = Math.max(land, rel + .22); at = warp(t, [[rel, c], [rel + .07, Math.max(c, I.rel) + .05], [l, I.land], [l + .3, I.land + .34]]); }
  const o = { act: { n, at, k: 'shot', whole: 1, kick: j.legs === 'kick' ? ss(off, id, t) : 0, tuck: j.legs === 'tuck' ? ss(off, id, t) * (1 - ss(id, land, t)) : 0 }, air: 0, lean: j.base === 'fade' && t > off ? -.24 * (1 - ss(id, land, t)) : 0, side: j.legs === 'kick' ? -.08 * ss(off, id, t) : 0, quick: 20, still: 1 };
  const u = ss(off, id, t); if (!rel) o.hold = { key: 'shot', at: 'clip', from: GATHER, k: ss(.02, id * .72, t), add: TOP[j.rel] ? TOP[j.rel].clone().multiplyScalar(ss(off * .6, id * .9, t)) : null, 1: { side: SIDE[1], lead: 1, N: V3(.16, lerp(.75, .42, u), lerp(.35, .9, u)).normalize(), F: V3(.05, 1, lerp(-.5, -.1, u)) }, '-1': { side: SIDE[-1], N: V3(-.96, lerp(.15, -.05, u), .12), F: V3(0, 1, lerp(.5, .05, u)) } };
  else if (j.fin === 'point') { o.rh = V3(-.1, 2.1, .1); o.lh = V3(.3, 1.15, .2); } else if (j.fin === 'wave') o.rh = V3(-.12 + Math.sin((t - rel) * 22) * .1, 2.04, .36); return o;
}
// A layup. k: 0 to 1 through the flight, C: when it leaves the hand, left: finishing hand
export function layAct(k, C, fired, left) { const I = moveInfo('layup'), u = ss(.14, C * .7, k), cup = s => ({ N: V3(s * .7 * (1 - u), .3 + .7 * u, .25), F: V3(0, .5 * (1 - u) + .15, 1) }), at = warp(k, [[0, I.off - .42], [.16, I.off - .06], [C, I.rel - .02], [1, I.land + .05], [2, I.land + .3]]), o = { act: { n: 'layup', at, mirror: !left, k: 'lay', whole: 1 }, quick: 14, still: 1 }; if (!fired) o.hold = { key: 'lay', at: 'clip', who: 'clip', 1: { side: SIDE[1], lead: 1, ...cup(1) }, '-1': { side: SIDE[-1], lead: 1, ...cup(-1) } }; return o; }
export const passAct = (t, back) => { const n = back ? 'behind' : 'pass', I = moveInfo(n); return { act: { n, at: I.rel + t, k: 'pass' }, quick: 18 }; }; // the arms after it has gone
export function contestAct(f) { const I = moveInfo('block'); return { act: { n: 'block', at: warp(f, [[0, I.off - .08], [.5, I.top], [1, I.land]]), k: 'up', whole: 1 }, quick: 20, still: 1 }; } // f: 0 leaving the floor, 1 back on it
export const TRIP = 1.5, tripAct = t => ({ act: { n: 'trip', at: Math.min(t, TRIP), k: 'trip', whole: 1 }, quick: 20, still: 1 }); // clipped on the run: over the front foot, down on the hands, sliding out flat
export const reboundAct = f => ({ act: { n: 'leap', at: lerp(.38, .98, clamp(f)), k: 'up', whole: 1 }, quick: 20, still: 1 }); // both hands up through the ball
export const guardAct = (near, big) => ({ guard: 1, crouch: near ? .45 : .15, wide: near ? .8 : .3, ...(big ? { rh: V3(-.42, 1.75, .28), lh: V3(.42, 1.75, .28) } : {}) });
// Two hands going to meet a pass, palms open to it. b: the ball in body space, eta: seconds until it arrives. near: the real ball, so no finger ends up inside it
export function catchAct(b, eta, near, v) { if (eta > .5) return { near }; const at = V3(clamp(b.x * .5, -.3, .3), clamp(b.y, .95, 1.75), .44), open = .03 + .05 * ss(0, .2, eta), h = s => ({ off: V3(-s * open, 0, 0), N: V3(s * .8, .05, .6), F: V3(-s * .12, 1, .25) }); return { ...(v ? { act: { n: 'snag', at: .42 - eta, k: 'snag' } } : { crouch: .25 }), near, quick: 14, hold: { key: 'meet', ghost: 1, at, 1: h(1), '-1': h(-1) } }; }

// ---------- the same moments off the court: practice gyms, menus, contests ----------
// b: a body, ball: the ball mesh's position. Each returns false for the old bodies, so the scene can fall back to its own pose
export const shootAt = (b, dt, js, t, id, rel, ball) => !!b.want && (b.pose(dt, t < 0 ? { hold: carry(), crouch: .2, ball } : { ...shotAct(js, t, id, rel), ball: rel ? null : ball, near: rel ? ball : null }), true);
export const holdAt = (b, dt, ball, x = {}, at) => !!b.want && (b.pose(dt, { hold: carry(at), ball, ...x }), true);
export const dribAt = (b, dt, ball, x = {}, side = 1) => !!b.want && (b.pose(dt, { drib: { side, ...x.drib }, ball, ...x, ...(x.drib ? { drib: { side, ...x.drib } } : {}) }), true);
