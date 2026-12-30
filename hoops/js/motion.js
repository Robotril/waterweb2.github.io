// How bodies move and meet: getting up to speed, stopping, turning, tiring and bumping. Every number that shapes it is in TUNE.
import { clamp, lerp } from './core.js';
import { inches } from './data.js';
export const TUNE = {
  acc: { base: 5.2, spd: .055, hnd: .006, tall: .12, tired: .3 }, // how fast a player gets up to speed; tall is lost per inch over 6'6
  brake: { base: 8.4, spd: .02, str: .014 }, // how fast they stop
  turn: { at: 2.6, dot: -.15, soft: .55, lose: .5, t: .17, spd: .0009, hnd: .0004, gap: .42 }, // reversing at speed: plant, lose speed, go
  tired: { from: 60, top: .15, move: .15, shot: .08, win: .1, hands: .07, con: .12 }, // everything tired legs cost at worst. It fades in from `from`
  run: { cost: 11.5, at: 5, rest: 9, ball: 5, gas: 30 }, // energy a second at full sprint, what comes back, and what a half takes off the top
  body: { size: .66, str: 110, inch: .012, speed: .2, down: .5, screen: .1, push: 3.4, give: 16, bump: 2.3, gap: .5 }, // contact
  beat: { base: .68, spd: .0028, def: .0012, chase: .6 } // a beaten defender is a step behind for this long, and still running
};
export const fade = s => clamp((TUNE.tired.from - s) / TUNE.tired.from);
const tall = p => inches(p.src.look.h) - 78;
export const accel = (p, ball) => { const A = TUNE.acc; return (A.base + p.a.spd * A.spd + (ball ? p.a.hnd * A.hnd : .4) - tall(p) * A.tall) * (1 - A.tired * fade(p.stam)); };
export const brake = p => { const B = TUNE.brake; return (B.base + p.a.spd * B.spd + p.a.str * B.str) * (1 - .15 * fade(p.stam)); };
// Works out how hard a player can pull toward the speed they want (tx, tz). Reversing at speed plants a foot first. Returns [tx, tz, rate]
export function steer(m, p, tx, tz, ball, dt) {
  const v = Math.hypot(p.vel.x, p.vel.z), w = Math.hypot(tx, tz), T = TUNE.turn; if (p.plant > 0) { p.plant -= dt; return [tx * .12, tz * .12, 15]; }
  const dot = v > .1 && w > .1 ? (p.vel.x * tx + p.vel.z * tz) / v / w : 1; if (v > T.at && w > 1.2 && dot < T.dot && m.t - (p.pl0 ?? -9) > T.gap) { p.pl0 = m.t; p.plant = Math.max(.06, T.t + v * .008 - p.a.spd * T.spd - (ball ? p.a.hnd * T.hnd : 0)); p.pls = Math.sign(p.vel.x * Math.cos(p.b.yaw) - p.vel.z * Math.sin(p.b.yaw)) || 1; const k = 1 - T.lose * (1 - p.a.spd / 260); p.vel.x *= k; p.vel.z *= k; return [tx * .12, tz * .12, 15]; }
  if (v > T.at && dot < T.soft) { const k = lerp(.74, 1, clamp((dot - T.dot) / (T.soft - T.dot))); tx *= k; tz *= k; } return [tx, tz, w < v - .3 || dot < 0 ? brake(p) : accel(p, ball)];
}
export function tire(m, p, dt, ball) { // sprinting costs, standing pays back, and a long stretch on the floor lowers how much comes back
  const R = TUNE.run, v = Math.hypot(p.vel.x, p.vel.z), live = m.phase === 'live'; p.gas ??= 100; p.room = TUNE.body.push * dt; if (live) p.gas = Math.max(45, p.gas - dt * R.gas / Math.max(45, m.o.half) * (1.4 - p.a.stm / 160));
  const back = (ball ? R.ball : R.rest) * (.7 + p.a.stm / 200) * m.o.stam * (p.tm ? 1 : m.o.stamMe || 1), cost = live && v > 1.4 && p.st !== 'fly' ? R.cost * (v / R.at) ** 2 * (1.25 - p.a.stm / 250) : 0; p.stam = clamp(p.stam + (p.stam < p.gas || cost > back ? back - cost : 0) * dt, 0, 100);
}
export const rest = (p, n = 100) => { p.gas = Math.min(100, (p.gas ?? 100) + n); p.stam = Math.max(p.stam, p.gas); };
const mass = p => { const B = TUNE.body; return Math.max(.4, 1 + (p.a.str - 60) / B.str + tall(p) * B.inch) * (p.st === 'stun' ? B.down : 1) * (p.y > .1 ? .6 : 1) * (1 - .15 * fade(p.stam)); };
// Two bodies in the same place. Strength and momentum decide who gives ground. Called once a frame for every pair
export function bodies(m, p, q, dt) {
  const B = TUNE.body, dx = p.pos.x - q.pos.x, dz = p.pos.z - q.pos.z, l = Math.hypot(dx, dz); if (l >= B.size || l < .001 || q.fall || p.fall) return; const nx = dx / l, nz = dz / l, vp = -(p.vel.x * nx + p.vel.z * nz), vq = q.vel.x * nx + q.vel.z * nz; // speed of each toward the other
  const fp = mass(p) * (1 + B.speed * Math.max(0, vp)), fq = mass(q) * (1 + B.speed * Math.max(0, vq)), scr = p.cut === 2 && p.tm === m.off && p.tm !== q.tm ? 1 : q.cut === 2 && q.tm === m.off && p.tm !== q.tm ? -1 : 0; let a = clamp(fq / (fp + fq), .1, .9); if (scr) a = clamp(scr > 0 ? B.screen * fq / fp : 1 - B.screen * fp / fq, .04, .96); // a: how much of it p gives up. A set screen hardly moves
  const K = Math.min(B.size - l, B.push * dt, (p.room ?? 1) / a, (q.room ?? 1) / (1 - a)); p.room -= K * a; q.room -= K * (1 - a); p.pos.x += nx * K * a; p.pos.z += nz * K * a; q.pos.x -= nx * K * (1 - a); q.pos.z -= nz * K * (1 - a);
  const hit = vp + vq; if (hit > .3 && p.tm !== q.tm && m.phase === 'live') { const s = Math.min(1, dt * B.give), both = p.cut === 2 || q.cut === 2 ? 0 : ((1 - a) * vp - a * vq), P = (vp - both) * s, Q = (vq + both) * s; p.vel.x += nx * P; p.vel.z += nz * P; q.vel.x -= nx * Q; q.vel.z -= nz * Q; // they move on together, the way the heavier push was going
    if (hit > B.bump && m.t - Math.max(p.bT ?? -9, q.bT ?? -9) > B.gap) { p.bT = q.bT = m.t; p.bmp = q.bmp = .26; p.bk = a; q.bk = 1 - a; p.stam = Math.max(0, p.stam - 3 * a); q.stam = Math.max(0, q.stam - 3 * (1 - a)); m.thud?.(p, q, hit); } }
}
export const behind = p => Math.max(.3, TUNE.beat.base - p.a.spd * TUNE.beat.spd - p.a.def * TUNE.beat.def + .12 * fade(p.stam)); // seconds before a beaten defender is back in the play
