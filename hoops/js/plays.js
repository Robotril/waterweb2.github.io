// Set plays: what a coach can put in the playbook, how a roster suits each one, and how five players run it. Also what a team does with the clock late in a close game.
// Spots are drawn at the near basket (hoop at 0, 1.6; three-point arc 6.7 from it) and mirrored for the other end.
import { rnd, pick, clamp } from './core.js';
const at = (r, k) => r.reduce((a, p) => a + (p.attr[k] ?? 60), 0) / Math.max(1, r.length), top = (r, k) => Math.max(...r.map(p => p.attr[k] ?? 0)), tallest = r => [...r].sort((a, b) => (b.attr.reb + (b.look?.h || 1) * 120) - (a.attr.reb + (a.look?.h || 1) * 120))[0];
// fit(five): about 0 for an average team, up to 1.5 when the roster is made for it
export const PLAYS = {
  pnr: { n: 'Pick and roll', d: 'Your big screens for the ball and rolls to the rim. Wants a sharp ball handler and a big who finishes.', fit: r => (top(r, 'hnd') - 78) / 16 + (tallest(r).attr.fin - 62) / 30 },
  pop: { n: 'Pick and pop', d: 'Your big screens, then steps out for a jumper. Wants a big who can shoot.', fit: r => (tallest(r).attr.three - 58) / 14 + (top(r, 'hnd') - 78) / 26 },
  post: { n: 'Post up', d: 'Throw it to a strong player near the rim and let them back their defender down.', fit: r => { const q = Math.max(...r.map(p => (p.attr.str ?? 60) * .5 + p.attr.fin * .5)); return (q - 74) / 12; } },
  down: { n: 'Down screen', d: 'Your best shooter comes off a screen near the lane and catches on the wing, ready to fire.', fit: r => (top(r, 'three') - 78) / 11 },
  iso: { n: 'Clear out', d: 'Everyone moves away and your best scorer goes one on one. Wants a star.', fit: r => (Math.max(...r.map(p => (Math.max(p.attr.fin, p.attr.mid, p.attr.three) + p.attr.hnd) / 2)) - 80) / 10 },
  five: { n: 'Five out', d: 'All five around the arc. Drive the open lane, kick it out when the defense helps.', fit: r => (at(r, 'three') - 58) / 11 + (top(r, 'spd') - 78) / 28 }
};
export const PKEYS = Object.keys(PLAYS), BOOK = 3;
export const suited = R => { const r = R.slice(0, 5); return PKEYS.map(k => [k, clamp(PLAYS[k].fit(r), -1.5, 1.5)]).sort((a, b) => b[1] - a[1]); };
export const natural = R => suited(R).slice(0, BOOK).map(x => x[0]); // what a computer coach would put in
export const fitWord = v => v > .7 ? 'Made for this roster' : v > .1 ? 'Good fit' : v > -.5 ? 'Workable' : 'Poor fit';
export const bookFit = (book, R) => { const F = Object.fromEntries(suited(R)); return book?.length ? book.reduce((a, k) => a + (F[k] ?? 0), 0) / book.length : 0; };
const D = { pnr: ['O0 8.6', 'O-1.2 7.4', 'S0 8.6 2 7 1.6 3.4', 'A-1.2 7.4 -.4 2.6'], pop: ['O0 8.6', 'O-1.2 7.4', 'S0 8.6 2 7 1.6 3.4', 'A-1.2 7.4 -4.8 7'], post: ['O2.6 8.4', 'O2.3 2.8', 'P2.6 8.4 2.4 3.4', 'A2.3 2.8 .8 2'], down: ['O0 8.6', 'O4.4 2.6', 'O4.2 4.8', 'A4.4 2.6 5.6 7', 'P0 8.6 4.8 7.4'], iso: ['O-3.4 7.6', 'O5.6 7', 'O6.4 2', 'O4 9.4', 'A-3.4 7.6 -.6 2.4'], five: ['O0 8.8', 'O-5.4 6.4', 'O5.4 6.4', 'O-6.6 2', 'O6.6 2', 'A0 8.8 .4 2.6', 'P.6 3.4 6.2 2.2'] };
export const sketch = k => `<svg class="dgm" viewBox="-7.6 -.2 15.2 11.6" aria-hidden="true"><path class="l" d="M-7.5 0H7.5V11.3H-7.5zM-2.45 0V5.8H2.45V0M-1.8 5.8A1.8 1.8 0 0 0 1.8 5.8M-6.6 0V2.75A6.7 6.7 0 0 0 6.6 2.75V0M-.9 1.2H.9"/>${D[k].map(s => { const [a, b, c, d, e, f] = s.slice(1).split(' ').map(Number); if (s[0] === 'O') return `<circle cx="${a}" cy="${b}" r=".42" class="o"/>`; const [x, y, u, v] = s[0] === 'S' ? [e, f, c, d] : [c, d, a, b], l = Math.hypot(x - u, y - v), p = (x - u) / l, q = (y - v) / l; return `<path class="a"${s[0] === 'P' ? ' stroke-dasharray=".4 .3"' : ''} d="M${a} ${b}${s[0] === 'S' ? `L${c} ${d}` : ''}L${x} ${y}m${-p * .7 - q * .45} ${-q * .7 + p * .45}L${x} ${y}l${-p * .7 + q * .45} ${-q * .7 - p * .45}"/>`; }).join('')}</svg>`;

// ---------- on the floor ----------
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), CLEAR = [[5.4, 6.4], [6.7, 2], [3.6, 9.2], [2.4, 3]], RING = [[-5.4, 6.4], [5.4, 6.4], [-6.7, 1.9], [6.7, 1.9]];
export function call(m, tm, k) { m.want ??= [null, null]; m.want[tm] = PLAYS[k] ? k : null; }
export function start(m, tm) { // chosen as the possession begins
  m.play ??= [null, null]; m.play = [null, null]; if (m.o.n !== 5 || m.o.practice || m.o.drill || !m.full) return; const asked = m.want?.[tm], T = m.o.teams[tm], book = T.book?.length ? T.book : (T.nb ??= natural(m.ps.filter(p => p.tm === tm).map(p => p.src))); let k = asked || (rnd() < (T.book?.length ? .72 : .5) ? pick(book) : null); if (!k) return;
  const P = m.ps.filter(p => p.tm === tm), h = m.bringer0?.[tm] || P.find(p => p.i === 0), O = P.filter(p => p !== h), by = f => [...O].sort((a, b) => f(b) - f(a))[0], r = m.play[tm] = { k, st: 0, t: null, tm, h, asked: !!asked, side: rnd() < .5 ? 1 : -1 };
  if (k === 'pnr' || k === 'pop') r.a = O.find(p => p.big) || by(p => m.size(p)); if (k === 'post') r.a = by(p => p.a.str * .5 + p.a.fin * .5); if (k === 'down') { r.a = by(p => p.a.three + p.a.mid * .2); r.b = O.find(p => p.big && p !== r.a) || O.find(p => p !== r.a); } if (k === 'iso') r.a = [...P].sort((a, b) => Math.max(b.a.fin, b.a.mid, b.a.three) + b.a.hnd - Math.max(a.a.fin, a.a.mid, a.a.three) - a.a.hnd)[0];
  if (asked) m.want[tm] = null; const me = m.ps.find(p => p.tm === tm && p.human >= 0); if (tm === 0 && (m.o.coached || me) && !m.two) { const mine = me && me === r.a ? { pnr: 'You set the screen', pop: 'You screen, then step out', post: 'Get to the block', down: 'Come off the screen', iso: 'It is yours' }[k] : me && me === r.h && r.a && k !== 'iso' ? 'You have the ball' : ''; if (asked || mine || rnd() < .4) m.note?.(PLAYS[k].n + (mine ? `. ${mine}` : '')); }
}
const over = (m, r) => { r.done = 1; for (const q of [r.a, r.b]) if (q && q.cut) { q.cut = 0; q.think = .3; } };
const live = (m, tm) => { const r = m.play?.[tm]; if (!r || r.done || m.off !== tm || m.phase !== 'live') return null; if (!m.cleared || !m.h) return m.h || m.b.st === 'pass' ? r.t === null ? null : r : null; if (r.t === null) { if (m.mz(m.h.pos.z, tm) > 11) return null; r.t = m.t; if (r.k !== 'iso' && r.k !== 'five') { if (m.h !== r.h) { if (m.h === r.a) { over(m, r); return null; } r.h = m.h; } } r.side = r.a && r.a !== m.h ? Math.sign(r.a.pos.x) || r.side : r.side; } if (m.t - r.t > 9.5 || m.sc < 5) { over(m, r); return null; } return r; };
const slot = (m, p, r, L) => m.ps.filter(q => q.tm === p.tm && q !== r.a && q !== m.h && q !== r.b).indexOf(p);
// Moves a player without the ball. Returns true when the play decided for them
export function off(m, p) {
  const r = live(m, p.tm); if (!r) return false; const T = p.tm, Z = z => m.mz(z, T), h = m.h, go = (x, z, s = 1) => { p.tgt.set(x, 0, Z(z)); m.go(p, x, Z(z), s); p.think = Math.max(p.think, .4); return true; }, s = r.side;
  if (r.k === 'iso' || r.k === 'five') { if (r.k === 'iso' && p === r.a) return go(-s * 3.6, 7.7, .9); const i = slot(m, p, r); if (i < 0) return false; const [x, z] = (r.k === 'iso' ? CLEAR : RING)[i % 4]; p.cut = 0; return go(r.k === 'iso' ? x * s : x, z, .85); }
  if (r.k === 'post') { if (p === r.a) { if (!r.st && m.dh(p) < 3.2) r.st = 1; return go(s * 2.2, 2.75, .95); } const i = slot(m, p, r); if (i < 0) return false; const [x, z] = [[-5.6, 6.2], [-6.6, 2], [5.8, 6.6], [1.2, 9.3]][i % 4]; p.cut = 0; return go(x * s, z, .8); }
  if (r.k === 'down') {
    if (p === r.a) { if (!r.st) { if (flat(p.pos, { x: s * 4.5, z: Z(2.7) }) < .8 && r.set || m.t - r.t > 3) { r.st = 1; r.t1 = m.t; } p.cut = 0; return go(s * 4.5, 2.7, .9); } if (m.t - r.t1 > 3.4) { over(m, r); return false; } p.cut = 1; p.dash = 1; return go(s * 5.7, 6.7, 1); }
    if (p === r.b) { if (r.st && m.t - r.t1 > 1.1) return go(s * 1.4, 3, .9); p.cut = 2; const x = s * 4.3, z = 4.4; if (flat(p.pos, { x, z: Z(z) }) < .6) r.set = 1; return go(x, z, 1); } return false; }
  if (p !== r.a) { if (p.cut === 1) p.cut = 0; return false; } // screen for the ball, then roll or pop
  const d = h && m.gd(h); if (!r.st) { if (!h || !d || h.st === 'shoot' || h.st === 'fly') { over(m, r); return false; } if (m.dh(h) < 4.6) { over(m, r); return false; } const u = Math.sign(p.pos.x - h.pos.x) || s; r.u ??= u; p.cut = 2; const x = clamp(d.pos.x + r.u * .74, -6.6, 6.6), z = clamp(m.mz(d.pos.z, T) + .12, 2, 10.4), near = flat(p.pos, { x, z: Z(z) }); p.tgt.set(x, 0, Z(z)); if (near < .55) r.set ??= m.t; if (r.set && (m.t - r.set > 1.25 || (h.pos.x - p.pos.x) * r.u > -.1 && flat(h.pos, p.pos) < 1.5)) { r.st = 1; r.t1 = m.t; } else { m.go(p, x, Z(z), 1, .12); p.think = .5; return true; } }
  if (m.t - r.t1 > 2.8) { over(m, r); return false; } if (r.k === 'pnr') { p.cut = 1; p.dash = 1; return go(-r.u * .5, 2.6, 1); } p.cut = 0; const far = p.a.three >= 58; return go(-r.u * (far ? 4.6 : 3), far ? 7.3 : 5.4, 1);
}
// What the player with the ball does with the play. Returns true when it decided
export function ball(m, p) {
  const r = live(m, p.tm); if (!r || p.st !== 'free') return false; const T = p.tm, Z = z => m.mz(z, T), pass = q => { m.pass(p, 0, 0, q); return true; }, ok = (q, o = .5) => q && q.st === 'free' && m.open(q) < o && m.lane(p, q) < .8, hold = () => { m.go(p, clamp(p.pos.x, -4.6, 4.6), Z(8.8), .4); return true; };
  if (r.k === 'post' && p === r.a) { p.bk0 ??= m.t; const e = m.t - p.bk0, d = m.dh(p); if (d > 5.6) { p.bk0 = null; over(m, r); return false; } const hot = m.foes(p).filter(q => q.st === 'free' && flat(q.pos, p.pos) < 1.7).length > 1; if (hot && e > .4) { const o = m.mates(p).filter(q => q.st === 'free' && m.lane(p, q) < .8).sort((a, b) => m.open(a) - m.open(b))[0]; if (o && m.open(o) < .55) { p.bk0 = null; over(m, r); return pass(o); } } if (d < 1.75 || e > 1.5 + p.a.str / 90) { p.bk0 = null; over(m, r); const H = m.hp(T), l = m.dh(p) || 1; p.vel.x = (H.x - p.pos.x) / l * 1.8; p.vel.z = (H.z - p.pos.z) / l * 1.8; m.startShot(p); return true; } p.back = m.t + .12; m.go(p, m.hp(T).x, Z(1.9), .5); return true; }
  if (r.k === 'post') { if (r.st && ok(r.a, .78)) return pass(r.a); if (m.t - r.t > 5) { over(m, r); return false; } return m.sc > 9 ? hold() : false; }
  if (r.k === 'iso') { if (p !== r.a) { if (ok(r.a, .8)) return pass(r.a); return m.t - r.t < 3 ? hold() : (over(m, r), false); } if (p.think < 0) { p.mode = 'drive'; } return false; }
  if (r.k === 'five') { if (p.think < 0) { const d = m.dh(p), q = m.mates(p).filter(q => q.st === 'free' && m.three(q) && m.lane(p, q) < .8).sort((a, b) => m.open(a) - m.open(b))[0]; if (d < 4.6 && m.contest(p) > .3 && q && m.open(q) < .45) return pass(q); p.mode = 'drive'; } return false; }
  if (r.k === 'down') { if (r.st && p !== r.a && m.t - r.t1 > .5 && ok(r.a, .52)) { const q = r.a; over(m, r); return pass(q); } return m.sc > 8 && p !== r.a ? hold() : false; }
  if (p === r.a) { over(m, r); return false; } if (!r.st) { if (!r.set) return m.t - r.t < 3.6 ? hold() : (over(m, r), false); m.go(p, clamp(r.a.pos.x + r.u * 1.1, -6.4, 6.4), Z(m.mz(r.a.pos.z, T) - .5), 1); return true; } // come off the screen shoulder to shoulder
  if (m.t - r.t1 > .3 && p.think < .3 && ok(r.a, r.k === 'pnr' ? .62 : .55)) { const q = r.a; over(m, r); q.think = 0; return pass(q); } p.mode = 'drive'; return false;
}

// ---------- the last minutes ----------
const auto = (m, tm) => tm === 1 || !m.o.coached && !m.two && (m.o.humans === 0 || m.own); // your own calls stay yours when you coach
const LATE = m => Math.min(30, m.o.half * .3);
export function mustFoul(m, tm) { // behind, not enough time to wait: send them to the line and get the ball back
  if (!m.last || !m.full || m.o.n !== 5 || m.o.practice || m.o.drill || m.o.target || !auto(m, tm) || m.time > LATE(m) || m.time < 1.6) return false; const down = m.score[1 - tm] - m.score[tm]; return down > 0 && down <= 3 + m.time / 4 && (down > 3 || m.time < m.sc + 3);
}
export const holding = (m, tm) => { const d = m.score[tm] - m.score[1 - tm]; return m.full && m.o.n === 5 && !m.o.practice && !m.o.drill && !m.o.target && m.time < m.sc + .5 && m.time > (m.last && d > 0 ? 0 : 5.2) && (!m.last || d >= 0); }; // the last shot is ours, or the clock is our friend
export const hurry = (m, tm) => m.last && m.time < LATE(m) && m.score[1 - tm] > m.score[tm]; // behind and short of time
export const lateTO = (m, tm) => { const d = m.score[1 - tm] - m.score[tm]; if (!m.last || m.left > Math.min(40, m.o.half * .4) || m.left < 3 || d < 1 || d > 8 || !auto(m, tm) || (m.lt ??= [0, 0])[tm]) return false; m.lt[tm] = 1; return true; };
