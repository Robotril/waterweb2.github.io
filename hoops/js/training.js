// The work between games: a weekly plan with a real cost, mentors who make it go faster, and veterans who bring young teammates along.
// Every gain is capped by season and by a player's ceiling, so ratings cannot be farmed.
import { rnd, pick, clamp } from './core.js';
import { SKILLS, NAME, BUILDS, ovr } from './data.js';
import { EV, on } from './events.js';
import * as C from './league.js';
export const ATTR = Object.fromEntries(SKILLS.flatMap(g => g[1]).map(([k, n]) => [k, n]));
export const T = { need: 3.2, more: .55, cap: 9, top: 94, mentor: 1.35, young: 1.15, level: { light: { n: 'Light', x: .55, tired: 2, ses: 0 }, normal: { n: 'Normal', x: 1, tired: 5, ses: 0 }, hard: { n: 'Hard', x: 1.5, tired: 9, ses: 1 } }, pair: { cap: 4, p: .24, max: 2, old: 29, young: 24 }, legend: 60 };
export const PLANS = {
  rest: { n: 'No plan', d: 'Just games and recovery. Costs nothing.', a: [] }, shoot: { n: 'Shooting', d: 'Hundreds of game-speed jumpers.', a: ['three', 'mid', 'ft'] }, handle: { n: 'Ball handling', d: 'Two balls, weak hand, passing on the move.', a: ['hnd', 'pas', 'pmk'] }, defense: { n: 'Defense', d: 'Slides, closeouts and reading passes.', a: ['def', 'stl', 'diq'] },
  body: { n: 'Strength and conditioning', d: 'Weights and sprints. The heaviest plan on your legs.', a: ['str', 'stm', 'reb'], tired: 1.3 }, iq: { n: 'Film and IQ', d: 'Film room work. The easiest plan on your legs.', a: ['siq', 'diq', 'clu'], tired: .4 }, spot: { n: 'Position work', d: 'The things your position gets asked to do.', a: [] }, mentor: { n: 'Time with your mentor', d: 'You learn what they were best at.', a: [], mentor: 1 }
};
const SPOT = { Playmaker: ['pmk', 'hnd', 'spd'], Slasher: ['fin', 'dnk', 'spd'], 'Two-way wing': ['def', 'three', 'stl'], Sharpshooter: ['three', 'siq', 'mid'], 'Rim protector': ['blk', 'reb', 'str'] };
const S = () => C.S, blank = () => ({ plan: 'rest', lvl: 'normal', xp: 0, i: 0, got: 0, s: 0, m: null, kid: null, log: [], pairs: [] });
C.hooks.push(j => { j.tr = { ...blank(), ...(j.tr || {}) }; if (!PLANS[j.tr.plan]) j.tr.plan = 'rest'; if (!T.level[j.tr.lvl]) j.tr.lvl = 'normal'; });
export const tr = () => { const t = S().tr; if (t.s !== S().season) { t.s = S().season; t.got = 0; for (const p of t.pairs) p.got = 0; if (t.kid) t.kid.got = 0; } return t; };
const note = t => { const L = S().tr.log; L.unshift({ s: S().season, t }); L.length = Math.min(L.length, 12); };
const best = a => ['three', 'mid', 'fin', 'dnk', 'hnd', 'def', 'reb', 'spd'].filter(k => a[k] !== undefined).sort((x, y) => a[y] - a[x]).slice(0, 3);
export function list(k = tr().plan) { const me = S().me, m = tr().m, a = k === 'spot' ? SPOT[me.build] || SPOT[Object.keys(BUILDS)[0]] || ['three', 'def', 'hnd'] : k === 'mentor' ? m?.best || [] : PLANS[k].a; return a.filter(q => me.attr[q] !== undefined); }
export const room = () => Math.max(0, T.cap - tr().got), needs = () => T.need + tr().got * T.more, open = k => k !== 'mentor' || !!tr().m;
const ceil = k => Math.min(T.top, S().me.pot + 12), can = k => S().me.attr[k] < ceil(k);
export function speed() { const t = tr(), me = S().me, m = t.m && (t.plan === 'mentor' || list().some(k => t.m.best.includes(k))); return T.level[t.lvl].x * (m ? T.mentor + Math.min(.25, t.m.g * .01) : 1) * (me.age < 24 ? T.young : me.age > 32 ? .7 : 1) * (100 - (me.tired || 0) < 35 ? .5 : 1); }
export const cost = () => { const t = tr(), P = PLANS[t.plan], L = T.level[t.lvl]; return t.plan === 'rest' ? { tired: 0, ses: 0 } : { tired: Math.round(L.tired * (P.tired || 1)), ses: L.ses }; };
export function setPlan(k) { if (!PLANS[k] || !open(k)) return 'Find a mentor first.'; tr().plan = k; tr().i = 0; C.save(); return ''; }
export function setLevel(k) { if (T.level[k]) { tr().lvl = k; C.save(); } }
// ---------- mentors ----------
export function mentors() { // veterans on your team who are good at something you are not, and legends who charge for their time
  const s = S(), me = s.me, L = []; const R = s.stage === 'pro' && s.team >= 0 ? C.mine().roster : []; for (const p of R) if (!p.me && p.age >= 30) { const b = best(p.attr).filter(k => p.attr[k] > me.attr[k]); if (b.length) L.push({ id: p.id, n: p.name, t: `Teammate, ${p.age}, ${ovr(p.attr)} overall`, best: b, pay: 0 }); }
  const Y = s.retired.filter(r => r.hof && !r.me).slice(0, 2); for (const r of Y) L.push({ id: 'r' + r.id, n: r.n, t: 'Hall of Famer, retired', best: SPOT[Object.keys(SPOT)[r.id % 5]], pay: T.legend });
  if (L.length < 2) { const g = tr().gen ??= [0, 1].map(i => ({ id: 'g' + i, n: NAME(), t: i ? 'Skills coach in the neighborhood' : 'Retired pro who lives nearby', best: pick(Object.values(SPOT)), pay: i ? 40 : 25 })); L.push(...g.slice(0, 2 - L.length)); } return L.slice(0, 5);
}
export function take(id) { const m = mentors().find(m => String(m.id) === String(id)); if (!m) return 'They are not available any more.'; if (S().cash < m.pay) return 'You cannot cover their fee right now.'; tr().m = { ...m, g: 0, s: S().season }; note(`${m.n} agreed to work with you`); C.news(`${S().me.name} is putting in extra work with ${m.n}.`); C.save(); return `${m.n} is your mentor.`; }
export function drop() { const m = tr().m; if (!m) return; tr().m = null; if (tr().plan === 'mentor') tr().plan = 'rest'; note(`You and ${m.n} stopped working together`); C.save(); }
export const kids = () => { const s = S(), me = s.me; return s.stage === 'pro' && (me.age >= 28 || me.yrs >= 6) && s.team >= 0 ? C.mine().roster.filter(p => !p.me && p.age <= T.pair.young).slice(0, 4) : []; };
export function guide(id) { const p = kids().find(p => p.id === +id); if (!p) return; tr().kid = { id: p.id, n: p.name, got: 0 }; note(`You took ${p.name} under your wing`); C.news(`${S().me.name} takes young ${p.name} under their wing.`); C.save(); }
// ---------- a coach or a general manager pairs a veteran with a young player ----------
export const vets = () => C.mine().roster.filter(p => p.age >= T.pair.old && !tr().pairs.some(x => x.v === p.id)), young = () => C.mine().roster.filter(p => p.age <= T.pair.young && ovr(p.attr) < p.pot && !tr().pairs.some(x => x.y === p.id));
export function pair(v, y) { const t = tr(); if (t.pairs.length >= T.pair.max) return 'Two pairs is the most the staff can follow.'; const a = vets().find(p => p.id === +v), b = young().find(p => p.id === +y); if (!a || !b) return 'Pick a veteran and a young player.'; t.pairs.push({ v: a.id, y: b.id, got: 0 }); note(`${a.name} is mentoring ${b.name}`); C.news(`${a.name} is spending extra time with ${b.name} after practice.`); C.save(); return `${a.name} will work with ${b.name}.`; }
export function split(i) { tr().pairs.splice(+i, 1); C.save(); }
const teach = (v, y, x, out) => { if (x.got >= T.pair.cap || ovr(y.attr) >= y.pot || rnd() > T.pair.p + (v.tr?.[1] || 50) / 900) return; const k = best(v.attr).find(k => v.attr[k] > y.attr[k] + 3); if (!k) return; y.attr[k] = Math.min(T.top, y.attr[k] + 1); x.got++; out?.push(['Mentoring', `${y.name}: ${ATTR[k].toLowerCase()} +1, thanks to ${v.me ? 'you' : v.name}`]); };
on(EV.result, d => { // one game is one week of work
  const s = S(); if (!s?.tr) return; const t = tr(), out = d.out; if (s.team >= 0 && !C.isP()) { t.pairs = t.pairs.filter(x => { const v = C.byId(x.v), y = C.byId(x.y); if (!v || !y || !C.isMine(v) || !C.isMine(y)) return false; teach(v, y, x, out); return true; }); if (C.isC() && t.lvl !== 'normal') for (const p of C.mine().roster) p.tired = clamp((p.tired || 0) + (t.lvl === 'hard' ? 4 : -4), 0, 70); return; }
  if (!C.isP()) return; const me = s.me; if (t.m && typeof t.m.id === 'number') { const p = C.byId(t.m.id); if (!p || !C.isMine(p)) { note(`${t.m.n} moved on, so the sessions are over`); out?.push(['Mentor', `${t.m.n} is no longer around`]); t.m = null; if (t.plan === 'mentor') t.plan = 'rest'; } }
  if (t.kid) { const y = C.byId(t.kid.id); if (!y || !C.isMine(y)) t.kid = null; else { const was = t.kid.got; teach(me, y, t.kid, out); if (t.kid.got > was && s.x) { s.x.rel.mates = clamp(s.x.rel.mates + 1.5, 0, 100); if (me.attr.led !== undefined && me.attr.led < 90 && rnd() < .4) me.attr.led++; } } }
  if (t.plan === 'rest') return; const L = list().filter(can), c = cost(), P = PLANS[t.plan]; if (t.m) { t.m.g++; if (t.m.pay) { if (s.cash < t.m.pay) { out?.push(['Mentor', `You could not cover ${t.m.n}'s fee, so no session`]); drop(); } else s.cash -= t.m.pay; } } if (!L.length || room() <= 0) { out?.push(['Training', room() <= 0 ? 'You have grown as much as one season allows' : 'Nothing left to gain from this plan']); return; }
  const x = speed(); me.tired = clamp((me.tired || 0) + c.tired, 0, 70); if (c.ses && s.drills) s.drills = Math.max(0, s.drills - c.ses); t.xp += x; if (t.xp >= needs()) { t.xp -= needs(); const k = L[t.i++ % L.length]; me.attr[k]++; t.got++; note(`${P.n}: ${ATTR[k].toLowerCase()} up to ${me.attr[k]}`); out?.push(['Training', `${ATTR[k]} +1, now ${me.attr[k]}. ${room()} more this season at most`]); if (t.m && t.m.g >= 10 && !t.m.ten && s.x) { t.m.ten = 1; s.x.life.conf = clamp(s.x.life.conf + 6, 0, 100); note(`${t.m.n}: "You do not need me as much as you think."`); } } else out?.push(['Training', `${P.n}: ${Math.round(t.xp / needs() * 100)}% of the way to the next point`]);
});
