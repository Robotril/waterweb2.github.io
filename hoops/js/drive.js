// From what a player is doing in the game to how the body does it. Called once a frame per player; the ball in a player's hands is placed by the body (anim.js), so hand and ball can not disagree.
import { V3, clamp, angDamp, sfx } from './core.js';
import { grip } from './dunks.js';
import * as A from './acts.js';
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), P0 = V3();
const AIR = 8.2; // speed lost between leaving the floor and landing
export function facing(m, p, yaw, sp, dt) { // people run where they are going and look at the ball; they only shuffle when they have to
  const has = m.h === p, def = !has && p.tm !== m.off && m.phase === 'live', near = def && m.h && flat(m.h.pos, p.pos) < 2.8, go = sp > (p.trv ? 2.4 : 3.1) && p.st === 'free' && !near && !(p.plant > 0) && !(p.back > m.t); p.trv = go; if (!go) return yaw;
  const v = Math.atan2(p.vel.x, p.vel.z), d = Math.atan2(Math.sin(yaw - v), Math.cos(yaw - v)); return has && Math.abs(d) < .5 ? yaw : v;
}
const loose = b => b.st === 'loose' || b.st === 'shot' || b.st === 'net' || b.st === 'pass' || b.st === 'lob';
export function drive(m, p, pose, dt, ref) {
  const b = m.b, B = m.ball.position, has = m.h === p && b.st === 'held', live = m.phase === 'live', sp = Math.hypot(p.vel.x, p.vel.z), left = p.pos.x * (m.e(p.tm) ? -1 : 1) < -.6; if (!p.rel) p.rt = 0; else p.rt ||= p.t; if (p.st !== 'fly') p.left = left; if (p.st !== 'jump') p.jv = 0;
  if (!has && flat(B, p.pos) < 1.3) pose.near = m.soon ?? B; const d = Math.atan2(ref.x - p.pos.x, ref.z - p.pos.z) - p.b.yaw; if (sp > 1.5 || p.trv) pose.look = clamp(Math.atan2(Math.sin(d), Math.cos(d)), -1.2, 1.2);
  if (pose.clip?.[0] === 'dribble' || pose.clip?.[0] === 'slide') pose.clip = null; if (has && p.st === 'free') pose.clip = null; if (pose.clip) return; // nobody points, claps or sulks with the ball still in hand
  const put = x => { const keep = { vx: pose.vx, vz: pose.vz, look: pose.look, near: pose.near }; for (const k in pose) delete pose[k]; Object.assign(pose, keep, x); }, rise = () => { p.jv ||= Math.max(p.vy, 1); return clamp((p.jv - p.vy) / (p.jv * 2)); };
  if (p.st === 'shoot') { put(A.shotAct(p.js, p.t, p.ideal, p.rt, m.three(p))); pose.near = has ? null : m.soon ?? B; pose.vx = pose.vz = 0; }
  else if (p.st === 'fly') { put(A.layAct(p.t, .66, p.fired || !has, p.left)); pose.near = has ? null : m.soon ?? B; pose.vx = pose.vz = 0; if (p.euro) pose.side = -p.euro * .16 * Math.sin(clamp(p.t / .66) * Math.PI); }
  else if (p.st === 'jump') { const f = rise(); const board = loose(b) || b.st === 'shot' || has; put(board ? A.reboundAct(f) : A.contestAct(f)); if (has) pose.hold = A.carry(V3(0, 1.98 - .75 * clamp((f - .5) * 2), .30)); else if (flat(B, p.pos) < .9 && B.y > 1.6 && loose(b)) { const l = p.b.toLocal(B); pose.rh = V3(clamp(l.x - .1, -.5, .3), clamp(l.y, 1.5, 2.2), clamp(l.z, .05, .6)); } }
  else if (has) {
    if (p.st === 'move') { put(A.moveAct(p.m, clamp(p.t), p.h0, p.mdir, p.m.d)); p.y = p.m.hop ? Math.sin(clamp(p.t) * Math.PI) * .10 : 0; if (!pose.drib) { const u = p.m.dbl ? p.t * 2 % 1 : p.t; if (!p.bn && u > .5) { sfx.bounce(); p.bn = 1; } if (u < .4) p.bn = 0; } else pose.drib.hit = () => sfx.bounce(); }
    else if (p.fakeT > 0) put({ hold: A.carry(V3(-.06, 1.66, .34)), crouch: .1, quick: 18 });
    else if (m.inb?.p === p && m.phase === 'inb') { const far = m.inb.far, k = clamp(m.pt / (m.inb.base ? .32 : .68)); p.y = 0; put({ hold: A.carry(far ? V3(-.08, 1.25 + .7 * k, .36 - .26 * k) : V3(0, 1.1 + .22 * k, .36 - .08 * k)), crouch: .15, lean: far ? -.14 * k : 0 }); }
    else if (!live) { p.y = 0; put({ hold: A.carry(), crouch: .12 }); }
    else { // dribbling. Lower and wider with a hand in the way
      let r = 9; for (const q of m.ps) if (q.tm !== p.tm) r = Math.min(r, flat(q.pos, p.pos)); const tight = clamp((2.6 - r) / 1.4), call = p.src.build === 'Playmaker' && m.o.shot - m.sc < 2.2 && sp < 2.2, H = p.hand; p.y = 0; const side = pose.side, lean = p.back > m.t ? .26 : 0;
      put({ drib: { side: H, y: .82 - .16 * tight, hit: () => sfx.bounce(.12) }, crouch: p.back > m.t ? .7 : .12 + .42 * tight * (sp < 3.4 ? 1 : .4), wide: tight * (sp < 1 ? 1 : 0), side: side || 0, lean }); if (call) pose[H > 0 ? 'lh' : 'rh'] = V3(H * .5, 1.78, .38);
    }
    p.pos.y = p.y;
  }
  else if (b.st === 'pass' && b.to === p && p.st === 'free') { Object.assign(pose, A.catchAct(p.b.toLocal(m.soon ?? B), b.T - b.t, m.soon ?? B, Math.floor(b.T * 1000) % 3)); delete pose.rh; delete pose.lh; }
  else if (b.st === 'pass' && b.by === p && b.t < .42 && p.st === 'free') Object.assign(pose, A.passAct(b.t));
  else if (p.st === 'free' && !(p.cel > 0) && !(p.tau > 0) && !(p.psh > 0) && live && p.tm !== m.off) { // defending
    const near = m.h && flat(m.h.pos, p.pos) < 3, big = p.src.build === 'Rim protector' && !near; delete pose.rh; delete pose.lh; if (p.trv || sp > 3.6) Object.assign(pose, { crouch: .1, wide: 0 }); else Object.assign(pose, A.guardAct(near, big)); if (p.reach > 0) pose.rh = V3(-.12, .86, .66);
  }
  if (has) { const T = m.tss; pose.ball = T?.p !== p ? B : T.at ??= p.b.toWorld(V3(0, 1.02, .34), V3()); } // while the referee's throw is on its way the hands wait where it will land
}
export function after(m, p) { // clips that carry the ball: it sits against the palms
  const B = m.ball.position; if (p.b.near) p.b.off(p.b.near); if (m.h !== p || m.b.st !== 'held' || p.F) return; if (p.st === 'shoot' || m.inb?.far) p.b.palm(1, B); else grip(p.b, 0, B);
}
