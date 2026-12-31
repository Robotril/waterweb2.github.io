// Retirement, the Hall of Fame and the next generation.
import { rnd, rint, pick, clamp } from './core.js';
import { TEAMS, BUILDS, ATTR, ovr, makeJump, deriv } from './data.js';
import { B } from './balance.js';
import { EV, emit } from './events.js';
import * as C from './league.js';
import { ensureX } from './life.js';
const S = () => C.S;
export const canRetire = () => S().stage === 'pro' && (S().me.age >= B.legacy.minAge || S().me.yrs >= 8), mustRetire = () => S().me.age >= B.legacy.force;
export function summary() { const s = S(), m = s.me, c = s.career, h = C.hofScore(m) + Math.min(20, Math.round(c.pts / 400)); return { n: m.name, build: m.build, look: m.look, yrs: m.yrs, g: c.g, w: c.w, pts: c.pts, reb: c.reb, ast: c.ast, hi: m.hi?.pts || 0, hon: { ...m.hon }, team: s.team, s: s.season, hof: h >= B.hof ? 1 : 0, score: h, ovr: ovr(m.attr), rt: m.rt, o0: m.o0 || 60 }; }
export function retire() { // the league carries on without you
  const s = S(), L = summary(), m = s.me; C.mine().roster = C.mine().roster.filter(p => p !== m); s.fam = [...(s.fam || []), L].slice(-B.legacy.members); s.retired.unshift({ n: m.name, id: m.id, s: s.season, yrs: m.yrs, t: s.team, hof: L.hof, hon: L.hon, hi: L.hi, legend: L.score, me: 1 }); C.news(`${m.name} retires after ${m.yrs} seasons${L.hof ? ' and is voted into the Hall of Fame' : ''}.`); s.stage = 'retired'; s.lastTeam = s.team; s.team = -1; s.old = { name: m.name, build: m.build, attr: { ...m.attr }, look: { ...m.look } }; emit(EV.retire, { p: m, hall: L.hof, me: 1 }); C.save(); return L; }
export function skipYears(n = B.legacy.gap) { // simulate the years between generations so the new player joins a league that moved on
  const s = S(); let guard = 0; if (s.phase !== 'offseason') { while (s.phase === 'reg' && guard++ < 60) C.leagueNight(); C.leagueToEnd(); C.offseason(); } if (s.step !== 'fa') C.toDraft(); C.newSeason(); for (let i = 1; i < n; i++) { C.leagueToEnd(); C.offseason(); if (s.step !== 'fa') C.toDraft(); C.newSeason(); } }
// Some of the parent, plenty of chance. Nobody starts as a copy, and nobody starts as a star.
export function heir(name, build, look, route) {
  const s = S(), P = s.old, G = B.legacy, kid = { ...BUILDS[build] }, h0 = kid.h; delete kid.h; const lean = Object.keys(ATTR).sort((a, b) => P.attr[b] - P.attr[a]).slice(0, 2); for (const k in kid) kid[k] = clamp(Math.round(kid[k] + B.build + rnd(-5, 5) + (lean.includes(k) && rnd() < G.lean ? 4 : 0)), 20, 80);
  const all = deriv(kid); for (const k in all) kid[k] = Math.round(all[k]); delete kid.pot;
  const h = +((h0 * (1 - G.height) + (P.look.h || 1) * G.height) + rnd(-.02, .02)).toFixed(3), me = { ...s.me, id: ++s.gen0 || (s.gen0 = 2), me: true, name, build, attr: kid, look: { ...P.look, ...look, h }, age: B.ages[route], yrs: 0, tired: 0, js: makeJump(), aw: [], hon: { mvp: 0, an: 0, as: 0, ch: 0 }, hi: undefined, l3: [], pk: undefined, t0: undefined, ex: undefined, par: P.name, rt: { k: route }, route0: undefined, tr: [rint(35, 70), rint(35, 70), rint(35, 70), rint(35, 70), rint(35, 75)], sal: 0, yr: 0 };
  me.o0 = ovr(kid); me.pot = clamp(me.o0 + rint(18, 34) + rint(0, G.pot) - 4, 60, 99); Object.assign(s, { me, stage: 'path', team: -1, path: null, gl: [], pathlog: [], stops: [], interest: null, combine: null, camp: null, declared: 0, buzz: 3, sp: 4, fans: 20 + Math.round(Math.min(400, s.fans * .02)), cash: 100, deals: {}, offers: [], coins: [], signed: [], career: { g: 0, pts: 0, ast: 0, reb: 0, tpm: 0, ank: 0, dnk: 0, w: 0 }, log: [], badges: {}, trophies: [], x: null, nem: null, deal: 0, mkt: null }); s.x = {}; ensureX(s); s.x.rep.pop = 28; s.x.legacy = 1; C.news(`${name}, the next generation after ${P.name}, starts out on their own.`); emit(EV.legacy, { p: me, par: P.name }); C.save(); return me;
}
export const compare = () => (S().fam || []).map(f => ({ ...f, ppg: (f.pts / Math.max(1, f.g)).toFixed(1) }));
