// The basketball world: every league except the pro one (js/league.js) lives here, on one calendar with it. No drawing.
// One rule keeps it honest: the world never moves on its own. sync() asks what day it is in the career, plays every day it has not played yet, and does nothing when called again.
import { rnd, rint, pick, clamp, shuffle, seeded, cfg, pace, long } from './core.js';
import { TEAMS, NATIONS, BUILDS, LEAGUE, makePlayer, ovr } from './data.js';
import { PLACES, SCHOOLS, DEVS, CLUBS, INDY, WOMEN, placeOf } from './places.js';
import { EV, on, emit } from './events.js';
import * as C from './league.js';
import { B } from './balance.js';

const S = () => C.S; export const W = () => C.S?.world;
// ---------- the calendar ----------
// Day 1 is October 20. s and e: first and last day of a league's season, po: when its playoffs start, n: teams that qualify
const seaL = (k, lg, ab, s, e, po, lv) => ({ k, n: lg, ab, s, e, po, q: 4, lv, ids: CLUBS.filter(c => c.lg === lg).map(c => c.id), sea: 1 });
export const LEAGUES = [
  { k: 'pro', n: `${LEAGUE} pro league`, ab: 'PRO', s: 1, e: 170, po: 176, lv: 1 },
  { k: 'wpro', n: "Women's Pro League", ab: 'WPL', s: 208, e: 318, po: 326, q: 4, lv: .97, ids: WOMEN.map(c => c.id), f: 1 },
  { k: 'college', n: 'National College Association', ab: 'NCB', s: 14, e: 142, po: 148, q: 8, lv: .8, ids: SCHOOLS.map(c => c.id) },
  { k: 'dev', n: 'Development League', ab: 'DEV', s: 10, e: 146, po: 152, q: 4, lv: .82, ids: DEVS.map(c => c.id) },
  seaL('cfd', 'Continental First Division', 'CFD', 6, 140, 146, .93), seaL('ibe', 'Liga Iberia', 'IBE', 4, 144, 150, .9), seaL('ana', 'Anatolian Super League', 'ANA', 5, 143, 149, .87), seaL('drg', 'Dragon League', 'DRG', 8, 138, 144, .85), seaL('sxl', 'Southern Cross League', 'SXL', 2, 122, 128, .84),
  seaL('ppl', 'Pacific Pro League', 'PPL', 7, 141, 147, .82), seaL('sur', 'Liga del Sur', 'SUR', 9, 145, 151, .81), seaL('csd', 'Continental Second Division', 'CSD', 6, 140, 146, .79), seaL('pap', 'Pan-African Premier', 'PAP', 16, 146, 152, .79), seaL('isl', 'Island Championship', 'ISL', 30, 144, 150, .74),
  { k: 'indy', n: 'Independent circuit', ab: 'IND', s: 24, e: 140, po: 147, q: 4, lv: .74, ids: INDY.map(c => c.id) },
  { k: 'nat', n: 'International', ab: 'INT', s: 248, e: 258, lv: 1 }
];
export const LG = Object.fromEntries(LEAGUES.map(l => [l.k, l])), SIMMED = LEAGUES.filter(l => l.ids), lgOf = r => r[0] === 'p' ? 'pro' : r[0] === 'n' || r[0] === 'f' ? 'nat' : HOME[r];
const HOME = Object.fromEntries(SIMMED.flatMap(l => l.ids.map(i => [i, l.k]))), ROUNDS = 14, CUP = 164; // the International Cup brings the overseas champions together
const MON = [['January', 31], ['February', 28], ['March', 31], ['April', 30], ['May', 31], ['June', 30], ['July', 31], ['August', 31], ['September', 30], ['October', 31], ['November', 30], ['December', 31]];
export const dateOf = (d, short) => { let x = d + 18, m = 9; while (x >= MON[m][1]) { x -= MON[m][1]; m = (m + 1) % 12; } return `${short ? MON[m][0].slice(0, 3) : MON[m][0]} ${x + 1}`; };
// Teams are named by a short reference: p7 is a pro team, c3 a school, s12 a club, n2 and f2 a national team (men, women)
export const team = r => r[0] === 'p' ? TEAMS[+r.slice(1)] : r[0] === 'n' || r[0] === 'f' ? { ...NATIONS[+r.slice(1)], name: r[0] === 'f' ? 'women' : '' } : placeOf(r);
export const tname = r => { const t = team(r); return r[0] === 'n' || r[0] === 'f' ? t.city : `${t.city} ${t.name}`; }, nick = r => { const t = team(r); return r[0] === 'n' || r[0] === 'f' ? t.city : t.name; };
const proDay = (w = S().week) => Math.round(w * 170 / S().sched.length), poDay = () => 176 + (S().po?.round || 0) * 14;
const onPath = () => { const s = S(), p = s.path; return s.stage === 'path' && p?.id && (p.stage === 'season' || p.stage === 'tour') ? p : null; };
const userDay = n => { const L = LG[HOME[W().ui]] || LG.college; return n < B.seasonGames ? L.s + Math.round((n + 1) * (L.e - L.s) / (B.seasonGames + 1)) : L.po + (n - B.seasonGames) * 3; }; // the day of the prospect's nth game
export const myDay = i => onPath() ? userDay(i) : proDay(i + 1); // the day of your team's game number i
export function today() { // the one place that turns career progress into a date
  const s = S(), w = W(); if (onPath() && w) return Math.max(1, w.un ? userDay(w.un - 1) : 1); if (s.phase === 'reg' || s.phase === 'allstar') return Math.max(1, proDay()); if (s.phase === 'playoffs') return poDay(); if (s.phase === 'offseason') return { contracts: 262, declare: 262, draft: 266, fa: 275 }[s.step] || 262; return s.phase === 'olympics' ? 247 : 238;
}
export const proWeek = () => Math.min(S().sched.length - 1, Math.floor(today() * S().sched.length / 170)); // how far the pro league should be for a prospect on this day

// ---------- people ----------
const GIRL = 'Amara Bria Celeste Dana Elise Farah Gia Hana Imani Jada Kira Lena Maya Nadia Odette Paige Quincy Renee Sasha Tamia Uma Vera Willa Xiomara Yara Zoe Asha Brooke Camila Devin Esme Freya Ines Joss Keisha Leila Marisol Noor Priya Rosa Sana Talia'.split(' ');
const RW = [1, .97, .94, .9, .84, .5, .4, .26], ST = ['g', 'pts', 'reb', 'ast', 'stl', 'blk', 'fgm', 'fga', 'tpm', 'tpa'], none = () => ST.map(() => 0), abs = d => W().s * 400 + d;
const fresh = (o, a, girl) => { const w = W(), s = rint(1, 2 ** 30), p = seeded(s, () => makePlayer(o, a)); return { i: w.nid++, n: girl ? pick(GIRL) + ' ' + p.name.split(' ').slice(1).join(' ') : p.name, s, b: p.build, a, o: Math.round(o), p: clamp(Math.round(o) + (a < 22 ? rint(4, 20) : a < 26 ? rint(0, 8) : 0), 30, 97), st: none() }; };
const full = new Map();
export function expand(c) { // the whole player behind a saved line; always the same one for the same line
  const key = c.i + ':' + c.o; let p = full.get(key); if (p) return p; if (full.size > 1600) full.clear(); p = seeded(c.s, () => makePlayer(c.o, c.a)); if (c.at) p.attr = { ...c.at }; const d = c.o - ovr(p.attr); for (const k in p.attr) p.attr[k] = clamp(p.attr[k] + d, 20, 100); Object.assign(p, { id: c.i, name: c.n, build: c.b, age: c.a, pot: c.p }); full.set(key, p); return p;
}
const out = c => c.j && c.j[1] > abs(W().d), real = (p, ref) => { const w = W(), st = w.xs[p.id] ??= none(); return { i: p.id, n: p.name, b: p.build, a: p.age, o: ovr(p.attr), st, x: p, me: p.me ? 1 : 0, j: w.xj?.[p.id], ref }; };
export function roster(r) { // everybody on a team, best first. Draft prospects and your own team are the real career players, not copies
  const s = S(), w = W(), T = w.t[r]; if (r[0] === 'p') return s.teams[+r.slice(1)].roster.map(p => ({ i: p.id, n: p.name, b: p.build, a: p.age, o: ovr(p.attr), x: p, me: p.me ? 1 : 0, st: ST.map(k => p.st?.[k] || 0), j: p.out ? [p.hurt, 0] : null, ref: r })); if (r[0] === 'n' || r[0] === 'f') return w.nat?.[r] || [];
  const p = onPath(); if (p?.id === r) return [real(s.me, r), ...p.mates.map(q => real(q, r))]; return [...T.r, ...(s.pool || []).filter(q => q.rt?.id === r).map(q => real(q, r))].sort((a, b) => b.o - a.o);
}
const attrs = c => (c.x || expand(c)).attr, fit = r => { const L = roster(r), ok = L.filter(c => !out(c)); return (ok.length >= 6 ? ok : L).slice(0, 8); };
export const power = r => { const L = r[0] === 'p' ? null : fit(r); return L ? L.reduce((a, c, i) => a + c.o * RW[i], 0) / RW.slice(0, L.length).reduce((a, b) => a + b, 0) : C.strength(+r.slice(1)); };
export const coachOf = r => r[0] === 'p' ? S().teams[+r.slice(1)].coach : seeded(C.hash(S().seed, r.charCodeAt(0), +r.slice(1), W().t[r]?.cs || 0), () => C.makeCoach());

// ---------- starting up ----------
function init() {
  const s = S(), w = s.world = { v: 1, s: s.season, d: 0, nid: 5e6, eid: 1, t: {}, lg: {}, xs: {}, ev: [], res: {}, hist: [], rec: {}, keys: [], br: [], fo: { t: [], p: [], l: [] }, set: { on: 1, only: 0, all: 1 }, un: 0, bad: 0, s0: s.season };
  seeded(C.hash(s.seed, 90210), () => { for (const L of SIMMED) { w.lg[L.k] = { r: 0 }; for (const id of L.ids) { const c = placeOf(id), off = L.k === 'college' ? 6 : 7; w.t[id] = { r: Array.from({ length: L.k === 'college' ? 7 : 8 }, (_, i) => fresh(clamp(c.lv + off - i * 2.3 + rnd(-4, 4), 25, 92), L.k === 'college' ? rint(18, 21) : L.k === 'dev' || L.k === 'indy' ? rint(20, 28) : rint(20, 33), L.f)), w: 0, l: 0, pf: 0, pa: 0, sk: 0, cs: 0, m: +(c.rep / 8 + rnd(-1, 3)).toFixed(1), ti: 0 }; } } });
}
const lk = () => cfg.len * cfg.periods;

// ---------- games ----------
function box(r, pts, K) {
  const L = fit(r), A = L.map(attrs), Z = L.map(c => ({ c, id: c.i, n: c.n, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0 })), odds = f => { const v = A.map((a, i) => Math.max(.01, f(a)) * RW[i]), t = v.reduce((a, b) => a + b); return () => { let x = rnd(t); return Math.max(0, v.findIndex(y => (x -= y) < 0)); }; };
  const sh = odds(a => Math.pow(Math.max(4, Math.max(a.three, a.mid, a.fin) - 25), 1.6)), pa = odds(a => Math.pow(Math.max(4, (a.pas ?? a.hnd) - 25), 1.5)); let left = pts; while (left > 0) { const i = sh(), v = left === 3 || left > 4 && rnd() < clamp((A[i].three - 35) / 90, .02, .6) ? 3 : Math.min(2, left), l = Z[i]; l.pts += v; if (v > 1) l.fgm++; if (v === 3) l.tpm++; if (rnd() < .52) { const j = pa(); if (j !== i) Z[j].ast++; } left -= v; }
  const many = (n, k, f) => { const o = odds(f); for (let i = 0; i < Math.round(n * K); i++) Z[o()][k]++; }; many(rnd(3.6, 5.6), 'reb', a => Math.pow(Math.max(4, a.reb - 25), 1.6)); many(rnd(.4, 1.4), 'stl', a => Math.pow(Math.max(4, a.def - 25), 1.7)); many(rnd(.1, .8), 'blk', a => Math.pow(Math.max(4, (a.def + a.reb) / 2 - 25), 2));
  Z.forEach((l, i) => { l.fga = l.fgm + Math.round(l.fgm * rnd(.7, 1.5) + rnd(1.4) * RW[i]); l.tpa = l.tpm + Math.min(l.fga - l.fgm, Math.round(l.tpm * rnd(.9, 1.7))); }); return Z;
}
function play(a, b, neutral) { const K = pace(), d = power(a) - power(b) + (neutral ? 0 : 1.2), w = rnd() < 1 / (1 + Math.exp(-d / 4.5)), lo = Math.max(3, Math.round(rnd(5.4, 9.4) * K * C.tempo())), hi = lo + Math.max(1, Math.round(rint(1, 8) * Math.pow(Math.max(1, K), .28))), sc = w ? [hi, lo] : [lo, hi]; return { sc, box: [box(a, sc[0], K), box(b, sc[1], K)] }; }
const gs = l => l.pts * 1.35 + l.reb * 1.1 + l.ast * 1.4 + (l.stl + l.blk) * 1.8 - Math.max(0, l.fga - l.fgm) * .5, best = b => [...b].sort((x, y) => gs(y) - gs(x))[0], cut = l => [l.pts, l.reb, l.ast, l.tpm || 0, l.fgm || 0, l.fga || 0, l.stl || 0, l.blk || 0];
const rankOf = (r, k) => table(k).findIndex(t => t.r === r) + 1;
// Every finished game goes through here, whoever played it. Records, streaks and stories are all read from this one set of facts.
function file(d, k, a, b, sc, bx, o = {}) {
  const w = W(), pro = k === 'pro', [x, y] = sc, win = x > y ? a : b, los = x > y ? b : a, wi = x > y ? 0 : 1, big = best(bx[wi]), lb = best(bx[1 - wi]), rk = o.po || k === 'nat' ? [0, 0] : [rankOf(win, k), rankOf(los, k)];
  if (!pro) { for (const s of bx) for (const l of s) { const st = l.c.st; st[0]++; ST.forEach((q, i) => { if (i) st[i] += l[q] || 0; }); if (l.pts > (l.c.x ? 0 : l.c.h || 0) && !l.c.x) l.c.h = l.pts; } if (!o.po && k !== 'nat') { const A = w.t[a], Z = w.t[b]; A.pf += x; A.pa += y; Z.pf += y; Z.pa += x; const W1 = w.t[win], L1 = w.t[los]; W1.w++; L1.l++; W1.sk = Math.max(0, W1.sk) + 1; L1.sk = Math.min(0, L1.sk) - 1; W1.m = +(W1.m + .12).toFixed(2); L1.m = +(L1.m - .1).toFixed(2); } }
  const R = w.res[k] ??= []; R.unshift([d, a, b, x, y, big.n, `${big.pts} pts, ${big.reb} reb, ${big.ast} ast`, o.po || 0]); R.length = Math.min(R.length, 16);
  const F = { a, b, sa: x, sb: y, top: [big.id, big.n, win, ...cut(big)], opp: [lb.id, lb.n, los, ...cut(lb)], po: o.po || 0, me: o.me ? 1 : 0 }; if (!o.po && k !== 'nat') { const rec = r => pro ? [S().teams[+r.slice(1)].w, S().teams[+r.slice(1)].l] : [w.t[r].w, w.t[r].l]; F.rw = rec(win); F.rl = rec(los); F.rk = rk; }
  const n = long(), mar = Math.abs(x - y), sum = L => L.reduce((q, l) => q + l.pts, 0), sk = o.po || k === 'nat' ? 0 : pro ? S().teams[+win.slice(1)].sk : w.t[win].sk, ls = o.po || k === 'nat' ? 0 : pro ? S().teams[+los.slice(1)].sk : w.t[los].sk;
  // the box has to add up before anybody writes about it
  if (sum(bx[0]) !== x || sum(bx[1]) !== y) { w.bad++; return win; }
  records(d, k, bx, a, b, o); const T = [win, los], P = [[big.id, big.n, win]];
  if (o.po) say(d, k, 'playoff', T, P, F, o.fin ? 3 : 1); else if (o.me) say(d, k, 'game', T, P, F, 2); else if (sk && sk % 5 === 0) say(d, k, 'streak', [win, los], P, { ...F, n: sk }, 1.5); else if (rk[0] - rk[1] >= (pro ? 8 : 4) && F.rl && F.rl[0] + F.rl[1] > 4) say(d, k, 'upset', T, P, F, 1.4); else if (big.pts >= 14.5 * n) say(d, k, 'big', T, P, F, 1.6); else if (ls && ls % 6 === 0) say(d, k, 'skid', [los, win], [[lb.id, lb.n, los]], { ...F, n: -ls }, .8); else if (k === 'nat') say(d, k, 'playoff', T, P, F, 1); else if (mar <= 1 && rnd() < .35) say(d, k, 'thriller', T, P, F, .7); else if (mar >= 7 * Math.pow(Math.max(1, pace()), .28) && rnd() < .3) say(d, k, 'rout', T, P, F, .6);
  return win;
}
const RK = { pts: 'points', reb: 'rebounds', ast: 'assists', tpm: 'threes', stl: 'steals', blk: 'blocks' };
function records(d, k, bx, a, b, o) { const w = W(), Q = (w.rec[lk()] ??= {})[k] ??= {}; bx.forEach((side, i) => { for (const l of side) for (const q in RK) if ((l[q] || 0) > (Q[q]?.v || 0)) { const old = Q[q]; Q[q] = { v: l[q], i: l.id, n: l.n, r: i ? b : a, vs: i ? a : b, s: w.s, d }; if (old && q === 'pts' && (w.s > w.s0 || d > 100) && k !== 'nat') say(d, k, 'record', [i ? b : a, i ? a : b], [[l.id, l.n, i ? b : a]], { v: l[q], q: RK[q], was: old.v, who: old.n, hi: w.s === w.s0 && k !== 'pro' ? 1 : 0 }, 2.2); } }); }

// ---------- standings and numbers ----------
export const table = k => { const w = W(); return (k === 'pro' ? TEAMS.map(t => ({ r: 'p' + t.id, ...(({ w, l, pf, pa, sk }) => ({ w, l, pf, pa, sk: sk || 0 }))(S().teams[t.id]) })) : LG[k].ids.map(r => ({ r, ...(({ w, l, pf, pa, sk }) => ({ w, l, pf, pa, sk }))(w.t[r]) }))).sort((a, b) => b.w / Math.max(1, b.w + b.l) - a.w / Math.max(1, a.w + a.l) || b.w - a.w || (b.pf - b.pa) / Math.max(1, b.w + b.l) - (a.pf - a.pa) / Math.max(1, a.w + a.l) || (a.r < b.r ? -1 : 1)); };
export const CATS = { pts: ['Points', s => s[1] / s[0]], reb: ['Rebounds', s => s[2] / s[0]], ast: ['Assists', s => s[3] / s[0]], stl: ['Steals', s => s[4] / s[0]], blk: ['Blocks', s => s[5] / s[0]], fg: ['Field goal %', s => s[6] / Math.max(1, s[7]) * 100, s => s[7] / s[0] > 2.2 * Math.sqrt(long())], tp: ['3-point %', s => s[8] / Math.max(1, s[9]) * 100, s => s[9] / s[0] > 1.1 * Math.sqrt(long())], eff: ['Efficiency', s => (s[1] + s[2] + s[3] + s[4] + s[5] - (s[7] - s[6])) / s[0]] };
export function everyone(k) { return (k === 'all' ? ['pro', ...SIMMED.filter(l => !l.f).map(l => l.k)] : [k]).flatMap(q => (q === 'pro' ? TEAMS.map(t => 'p' + t.id) : LG[q].ids).flatMap(r => roster(r).map(c => ({ ...c, r, k: q })))); }
export function leaders(k, cat, n = 10, adj) { const [, f, min] = CATS[cat], need = q => Math.max(1, Math.floor((q === 'pro' ? Math.max(0, ...S().teams.map(t => t.w + t.l)) : Math.max(0, ...LG[q].ids.map(r => W().t[r].w + W().t[r].l))) * .5)), N = {}; return everyone(k).filter(c => c.st[0] >= (N[c.k] ??= need(c.k)) && c.st[0] && (!min || min(c.st))).map(c => ({ ...c, v: f(c.st) * (adj && !min ? LG[c.k].lv : 1) })).sort((a, b) => b.v - a.v).slice(0, n); }
const worth = c => { const s = c.st; return s[0] ? (s[1] + s[2] * 1.1 + s[3] * 1.4 + (s[4] + s[5]) * 1.8 - (s[7] - s[6]) * .4) / s[0] : 0; };

// ---------- one day in every league ----------
const pairs = (k, r) => { const ids = [...LG[k].ids], n = ids.length, a = seeded(C.hash(S().seed, W().s, k.charCodeAt(0), k.length * 31 + k.charCodeAt(1)), () => shuffle(ids)), t = r % (n - 1), rest = a.slice(1), rot = [...rest.slice(t), ...rest.slice(0, t)], all = [a[0], ...rot]; return Array.from({ length: n / 2 }, (_, i) => (r + i + Math.floor(r / (n - 1))) % 2 ? [all[i], all[n - 1 - i]] : [all[n - 1 - i], all[i]]); };
const roundsOf = k => W().ul === k ? B.seasonGames : ROUNDS, roundDay = (k, r) => { const L = LG[k]; return W().ul === k ? L.s + Math.round((r + 1) * (L.e - L.s) / (B.seasonGames + 1)) : L.s + Math.floor(r * (L.e - L.s) / (ROUNDS - 1)); };
export function fixtures(k, n = 6) { const w = W(); if (k === 'pro') return S().phase === 'reg' ? (S().sched[S().week] || []).map(([a, b]) => [proDay(S().week + 1), 'p' + a, 'p' + b]).slice(0, n) : []; const r = w.lg[k].r; if (r >= roundsOf(k)) return []; if (w.ul === k && onPath()) { const p = onPath(); return p.stage === 'season' ? [[roundDay(k, r), p.id, p.sched[r]]] : []; } return pairs(k, r).map(([a, b]) => [roundDay(k, r), a, b]).slice(0, n); }
function daily(d) {
  const w = W(), y = w.s; for (const L of SIMMED) { const g = w.lg[L.k], mine = w.ul === L.k && onPath(); if (mine) continue;
    while (g.r < roundsOf(L.k) && roundDay(L.k, g.r) <= d) { const r = g.r++; seeded(C.hash(S().seed, y, d, L.ids[0].charCodeAt(0), +L.ids[0].slice(1), r), () => { for (const [a, b] of pairs(L.k, r)) { const q = play(a, b); file(roundDay(L.k, r), L.k, a, b, q.sc, q.box); } }); if (g.r === roundsOf(L.k)) honours(d, L.k); }
    if (g.r >= roundsOf(L.k) && !g.ch) post(d, L); }
  if (d === CUP) cup(d); if (d === 250 || d === 253 || d === 256) nations(d);
  seeded(C.hash(S().seed, y, d, 777), () => { hurtDay(d); if (d % 21 === 0 && d < 140) benches(d); if (d === 95) market(d); if (d === 62 || d === 118) callups(d); if (d % 14 === 0 && d < 170) race(d); });
}
// Playoffs: single games between seeds, three days apart
function post(d, L) {
  const g = w0().lg[L.k]; g.po ??= (t => L.q === 8 ? [[t[0], t[7]], [t[3], t[4]], [t[1], t[6]], [t[2], t[5]]] : [[t[0], t[3]], [t[1], t[2]]])(table(L.k).slice(0, L.q).map(t => t.r)); g.pr ??= 0; const day = Math.max(L.po, roundDay(L.k, roundsOf(L.k) - 1) + 2) + g.pr * 4; if (d < day) return;
  const n = g.po.length, nm = n === 1 ? 'Final' : n === 2 ? 'Semifinal' : 'Quarterfinal'; seeded(C.hash(S().seed, W().s, d, L.ids[0].charCodeAt(0), +L.ids[0].slice(1), 55), () => { const win = g.po.map(([a, b]) => { const q = play(a, b, 1), x = file(d, L.k, a, b, q.sc, q.box, { po: nm, fin: n === 1 }); if (n === 1) crown(d, L.k, x, x === a ? b : a, q.sc, best(q.box[x === a ? 0 : 1])); return x; }); g.pr++; g.po = win.length > 1 ? Array.from({ length: win.length / 2 }, (_, i) => [win[i * 2], win[i * 2 + 1]]) : []; });
}
const w0 = () => W();
function crown(d, k, r, vs, sc, mvp) { const w = W(), g = w.lg[k] || {}; g.ch = r; if (w.t[r]) { w.t[r].ti++; w.t[r].m = +(w.t[r].m + 3).toFixed(1); } past()[k] = [r, tname(r), mvp?.n || '', g.mvp || '']; say(d, k, 'champ', [r, vs], mvp ? [[mvp.id, mvp.n, r]] : [], { sc: sc ? [Math.max(...sc), Math.min(...sc)] : null, top: mvp ? cut(mvp) : null, ti: w.t[r]?.ti || 0, rec: w.t[r] ? [w.t[r].w, w.t[r].l] : null, me: onMe(r) }, 4); }
const past = () => { const w = W(); if (w.hist[0]?.s !== w.s) { w.hist.unshift({ s: w.s }); w.hist.length = Math.min(w.hist.length, 24); } return w.hist[0]; }, onMe = r => S().path?.id === r && S().stage === 'path' ? 1 : 0;
function honours(d, k, mine) { // season awards, from the season's own numbers
  const L = everyone(k).filter(c => c.st[0] >= roundsOf(k) * .5), m = mine ? L.find(c => c.me) || null : null, top = [...L].sort((a, b) => worth(b) * (.75 + rate(b.r) * .5) - worth(a) * (.75 + rate(a.r) * .5)), mvp = m || top.filter(c => !(mine === 0 && c.me))[0], df = [...L].sort((a, b) => (b.st[4] + b.st[5]) / b.st[0] * 3 + attrs(b).def * .04 - (a.st[4] + a.st[5]) / a.st[0] * 3 - attrs(a).def * .04)[0]; if (!mvp) return; const g = W().lg[k]; g.mvp = mvp.n; g.id = mvp.i;
  const first = [mvp, ...top.filter(c => c.i !== mvp.i)].slice(0, 5); say(d, k, 'award', [mvp.r], [[mvp.i, mvp.n, mvp.r], ...(df ? [[df.i, df.n, df.r]] : []), ...first.slice(1).map(c => [c.i, c.n, c.r])], { st: mvp.st.slice(), rec: [W().t[mvp.r].w, W().t[mvp.r].l], df: df ? df.st.slice() : null, me: mvp.me || 0 }, 2.6);
}
const rate = r => { const t = r[0] === 'p' ? S().teams[+r.slice(1)] : W().t[r]; return t.w / Math.max(1, t.w + t.l); };
function cup(d) { const w = W(), q = w.cup = SIMMED.filter(l => l.sea && w.lg[l.k].ch).map(l => w.lg[l.k].ch).sort((a, b) => power(b) - power(a)).slice(0, 4); if (w.cupch || q.length < 4 || S().path?.tour?.max === 3 && S().stage === 'path' && w.ul && S().path.tour.log.length === 3) return; seeded(C.hash(S().seed, w.s, d, 99), () => { const go = (a, b, n) => { const g = play(a, b, 1), x = file(d + (n === 'Final' ? 3 : 0), HOME[a], a, b, g.sc, g.box, { po: `International Cup ${n.toLowerCase()}`, fin: n === 'Final' }); return [x, x === a ? b : a, g, best(g.box[x === a ? 0 : 1])]; }, a = go(q[0], q[3], 'Semifinal')[0], b = go(q[1], q[2], 'Semifinal')[0], f = go(a, b, 'Final'); cupWon(d + 3, f[0], f[1], f[2].sc, f[3]); }); }
function cupWon(d, r, vs, sc, m) { const w = W(); w.cupch = r; past().cup = [r, tname(r), m?.n || '', '']; w.t[r].ti++; say(d, HOME[r], 'cup', [r, vs], m ? [[m.id, m.n, r]] : [], { sc: [Math.max(...sc), Math.min(...sc)], top: m ? cut(m) : null, me: onMe(r) }, 4); }
// ---------- countries ----------
const REG = { Europe: [1, 2, 8, 9], Asia: [7], 'South America': [6], Africa: [3], Caribbean: [0, 6], Oceania: [5] };
export const natOf = (c, r) => { const h = C.hash(c.i, 41), L = REG[placeOf(r)?.reg]; return c.me && S().nation ? +String(S().nation).slice(1) || 0 : L ? L[h % L.length] : h % 100 < 34 ? 0 : 1 + h % 9; };
function nations(d) { // eight countries in summer, squads picked from the players who really had those seasons
  const w = W(); if (d === 250) { w.nat = {}; w.nb = {}; for (const f of [0, 1]) { const P = f ? everyone('wpro') : everyone('all'), by = {}; for (const c of P) (by[natOf(c, c.r)] ??= []).push(c); const T = Object.keys(by).filter(n => by[n].length >= 6).map(n => { const r = (f ? 'f' : 'n') + n; w.nat[r] = by[n].sort((a, b) => b.o - a.o).slice(0, 8).map(c => ({ i: c.i, n: c.n, s: c.s, b: c.b, a: c.a, o: c.o, p: c.o, st: none(), h: 0, c: c.r, ...(c.x ? { at: { ...c.x.attr }, s: 1 } : c.at ? { at: c.at } : {}) })); return r; }).sort((a, b) => power(b) - power(a)); w.nb[f] = T.length >= 8 ? [[T[0], T[7]], [T[3], T[4]], [T[1], T[6]], [T[2], T[5]]] : T.length >= 4 ? [[T[0], T[3]], [T[1], T[2]]] : []; } }
  const O = S().oly, done = O?.medal ? O : null; for (const f of [0, 1]) { const Q = w.nb?.[f]; if (!Q?.length) continue; if (!f && done) { if (d === 256) { const me = O.nation.id, o = O.ops.map(t => t.id), [g, s, b] = { gold: [me, o[2], o[1]], silver: [o[2], me, o[1]], bronze: [o[2], o[1], me] }[done.medal] || [o[2], o[1], o[0]]; past().nat = [g, tname(g), '', '']; say(d, 'nat', 'medal', [g, s, b], done.medal !== 'none' ? [[S().me.id, S().me.name, me]] : [], { f, me: 1, md: done.medal }, 4); } continue; }
    seeded(C.hash(S().seed, w.s, d, 60 + f), () => { const n = Q.length, nm = `${f ? "Women's Nations Showdown" : 'Nations Showdown'} ${n === 1 ? 'final' : n === 2 ? 'semifinal' : 'quarterfinal'}`; const win = Q.map(([a, b]) => { const g = play(a, b, 1), x = file(d, 'nat', a, b, g.sc, g.box, { po: nm, fin: n === 1 }), l = x === a ? b : a, m = best(g.box[x === a ? 0 : 1]); if (n === 1) { past()[f ? 'wnat' : 'nat'] = [x, tname(x), m.n, '']; say(d, 'nat', 'medal', [x, l], [[m.id, m.n, x]], { f, sc: [Math.max(...g.sc), Math.min(...g.sc)], top: cut(m) }, 4); } return x; }); w.nb[f] = win.length > 1 ? Array.from({ length: win.length / 2 }, (_, i) => [win[i * 2], win[i * 2 + 1]]) : []; }); }
  if (d === 256) { w.nat = null; w.nb = null; }
}
// ---------- things that happen between games ----------
const HURT = [['sprained ankle', 12, 24], ['knee soreness', 6, 16], ['strained hamstring', 14, 30], ['broken hand', 28, 50], ['bruised hip', 5, 12], ['concussion', 8, 18]];
const live = (L, d) => d >= L.s && d <= (L.po || L.e) + 12;
function hurtDay(d) { for (const L of SIMMED) { if (!live(L, d) || rnd() > .035 * L.ids.length / 6) continue; const r = pick(L.ids); if (onPath()?.id === r) continue; const c = pick(roster(r).slice(0, 7)); if (!c || c.x || out(c)) continue; const [n, a, b] = pick(HURT), days = rint(a, b); c.j = [n, abs(d + days)]; say(d, L.k, 'injury', [r], [[c.i, c.n, r]], { n, days, st: c.st.slice(), o: c.o, key: roster(r).indexOf(c) }, c.o > placeOf(r).lv + 5 ? 1.2 : .4); } }
function benches(d) { for (const L of SIMMED) { if (d < L.s + 40 || d > L.e) continue; const t = table(L.k).at(-1); if (onPath()?.id === t.r || t.w + t.l < 5 || t.w / (t.w + t.l) > .3 || rnd() > .3) continue; const was = coachOf(t.r).name; W().t[t.r].cs++; say(d, L.k, 'coach', [t.r], [], { was, now: coachOf(t.r).name, rec: [t.w, t.l] }, 1.2); } }
function swap(d, a, b, c, fee, why) { // c moves from club a to club b; the player b liked least goes the other way
  const w = W(), A = w.t[a], Z = w.t[b], x = [...Z.r].sort((p, q) => p.o - q.o)[0]; if (!x || !A.r.includes(c)) return; A.r[A.r.indexOf(c)] = x; Z.r[Z.r.indexOf(x)] = c; A.m = +(A.m + fee).toFixed(1); Z.m = +(Z.m - fee).toFixed(1); say(d, HOME[b], 'move', [b, a], [[c.i, c.n, b], [x.i, x.n, a]], { fee, why, st: c.st.slice(), o: c.o, a: c.a, b: c.b, from: HOME[a] }, 1.7);
}
const busy = r => S().path?.id === r && S().stage === 'path';
function market(d) { const w = W(), ab = SIMMED.filter(l => l.sea).flatMap(l => l.ids).filter(r => !busy(r)), poor = ab.filter(r => w.t[r].m < 5.5).sort((x, y) => w.t[x].m - w.t[y].m).slice(0, 3), rich = [...ab].sort((x, y) => w.t[y].m - w.t[x].m); for (const a of poor) { const c = [...w.t[a].r].sort((x, y) => y.o - x.o)[0], b = rich.find(r => HOME[r] !== HOME[a] && placeOf(r).lv >= placeOf(a).lv && Math.min(...w.t[r].r.map(p => p.o)) < c.o - 3 && w.t[r].m > 7); if (b) { swap(d, a, b, c, +clamp((c.o - 50) * .12, .4, 3.5).toFixed(1), 'money'); rich.splice(rich.indexOf(b), 1); } } }
function callups(d) { const s = S(), w = W(); if (s.phase !== 'reg' || s.stage === 'retired') return; const L = DEVS.filter(p => !busy(p.id)).flatMap(p => w.t[p.id].r.map(c => [c, p.id])).filter(([c]) => c.o >= 58 && !out(c)).sort((a, b) => worth(b[0]) - worth(a[0]))[0]; if (!L) return; const [c, r] = L, T = w.t[r]; T.r[T.r.indexOf(c)] = fresh(placeOf(r).lv - 5, rint(20, 25)); const p = { ...expand(c) }; s.fa.push(C.dress(p)); p.yrs = 0; say(d, 'dev', 'callup', [r], [[c.i, c.n, r]], { st: c.st.slice(), o: c.o, a: c.a }, 1.6); }
function race(d) { // every two weeks somebody writes up a title race, a different league each time
  const L = SIMMED.filter(l => d > l.s + 30 && d < l.e), l = L.length && L[Math.floor(d / 14) % L.length]; if (!l) return; const t = table(l.k), lead = leaders(l.k, 'pts', 1)[0]; if (t[0].w + t[0].l < 4) return; say(d, l.k, 'race', t.slice(0, 3).map(x => x.r), lead ? [[lead.i, lead.n, lead.r]] : [], { t: t.slice(0, 4).map(x => [x.r, x.w, x.l]), v: lead ? +lead.v.toFixed(1) : 0 }, .7);
}
// ---------- a new year ----------
function roll() {
  const w = W(), s = S(), y = w.s; seeded(C.hash(s.seed, y, 5151), () => {
    const gone = [], club = SIMMED.filter(l => l.sea || l.k === 'dev').flatMap(l => l.ids);
    for (const L of SIMMED) for (const r of L.ids) { const T = w.t[r], lv = placeOf(r).lv; T.r.forEach((c, i) => { c.a++; const g = c.a < 26 ? Math.max(0, Math.min(c.p - c.o, rint(0, 5))) : c.a > 31 ? -rint(0, 3) : rint(-1, 1); c.o = clamp(c.o + g, 25, 95); c.p = Math.max(c.p, c.o); delete c.j; const up = L.k === 'college' && c.a >= 22, end = c.a > 35 || c.a > 32 && c.o < lv - 6; if (up || end) { if (up && c.o >= 55) gone.push([c, r]); if (end && c.o >= lv + 2) say(1, L.k, 'retire', [r], [[c.i, c.n, r]], { a: c.a, o: c.o, st: c.st.slice() }, 1.3, y + 1); T.r[i] = fresh(clamp(lv + (L.k === 'college' ? 1 : 2) - i * 1.2 + rnd(-5, 5), 25, 88), L.k === 'college' ? 18 : rint(19, 25), L.f); } }); T.m = +clamp(T.m * .7 + placeOf(r).rep / 25 + rnd(-.5, .5), 0, 20).toFixed(1); T.w = T.l = T.pf = T.pa = T.sk = 0; }
    gone.sort((a, b) => b[0].o - a[0].o).slice(0, 14).forEach(([c, from], i) => { const r = shuffle(club).find(r => !busy(r) && Math.min(...w.t[r].r.map(p => p.o)) < c.o - 1); if (!r) return; const T = w.t[r], x = T.r.indexOf([...T.r].sort((a, b) => a.o - b.o)[0]); T.r[x] = c; if (i < 4) say(1, HOME[r], 'sign', [r, from], [[c.i, c.n, r]], { st: c.st.slice(), o: c.o, a: c.a, b: c.b }, 1.4, y + 1); });
    // stars of the smaller leagues move up
    const step = SIMMED.filter(l => l.sea).flatMap(l => l.ids).flatMap(r => w.t[r].r.map(c => [c, r])).filter(([c, r]) => c.o > placeOf(r).lv + 7 && c.a < 31 && !busy(r)).sort((a, b) => b[0].o - a[0].o).slice(0, 8); let n = 0; for (const [c, a] of step) { const b = shuffle(club).find(r => HOME[r] !== HOME[a] && !busy(r) && placeOf(r).lv > placeOf(a).lv + 1 && LG[HOME[r]].sea && Math.min(...w.t[r].r.map(p => p.o)) < c.o - 2); if (b && w.t[a].r.includes(c)) { const was = w.s; w.s = y + 1; swap(1, a, b, c, +clamp((c.o - 50) * .1, .3, 3).toFixed(1), 'up'); w.s = was; if (++n > 4) break; } }
    // veterans the pro league passed on find work abroad. They really leave the free agent list
    s.fa.filter(p => p.age > 26 && ovr(p.attr) >= 50 && ovr(p.attr) <= 72).sort((a, b) => ovr(b.attr) - ovr(a.attr)).slice(0, 3).forEach(p => { if (s.fa.length < 11) return; const r = shuffle(SIMMED.filter(l => l.sea).flatMap(l => l.ids)).find(r => !busy(r) && Math.min(...w.t[r].r.map(q => q.o)) < ovr(p.attr)); if (!r) return; s.fa.splice(s.fa.indexOf(p), 1); const T = w.t[r], x = T.r.indexOf([...T.r].sort((a, b) => a.o - b.o)[0]); T.r[x] = { i: p.id, n: p.name, s: rint(1, 2 ** 30), b: p.build, a: p.age, o: ovr(p.attr), p: ovr(p.attr), at: { ...p.attr }, st: none() }; say(1, HOME[r], 'abroad', [r], [[p.id, p.name, r]], { o: ovr(p.attr), a: p.age, b: p.build, y: p.yrs || 0 }, 1.6, y + 1); });
    for (const r in w.t) w.t[r].r.forEach(c => { c.st = none(); });
  });
  w.s++; w.d = 0; w.un = 0; w.ul = w.ui = null; w.cup = w.cupch = null; w.nat = w.nb = null; w.xs = {}; w.res = {}; for (const k in w.lg) w.lg[k] = { r: 0 }; full.clear();
}

// ---------- the one entry point ----------
function advance(to) { const w = W(); while (w.d < to) daily(++w.d); }
let busyNow = 0; export function sync() {
  const s = S(); if (!s?.teams || !s.sched || busyNow) return; busyNow = 1; try {
    if (!s.world || s.world.v !== 1) { init(); const w = W(), b = C.book(), R = (w.rec[lk()] ??= {}).pro = {}; for (const q in b) if (b[q]?.v) R[q] = { v: b[q].v, i: b[q].id, n: b[q].n, r: 'p' + b[q].t, s: b[q].s, d: 1 }; }
    const w = W(); while (w.s < s.season) { settle(); advance(365); roll(); }
    const p = onPath(); if (p && w.ui !== p.id && w.d <= 1 && !w.un) { const k = w.ul = HOME[p.id]; w.ui = p.id; if (p.wk) { w.un = p.wk + (p.tour?.log.length || 0); w.lg[k].r = p.wk; Object.assign(w.t[p.id], { w: p.w, l: p.l }); } }
    if (s.path?.stage === 'done' || w.ul && s.stage === 'pro') settle();
    advance(Math.max(w.d, today())); flush();
  } finally { busyNow = 0; }
}
// The prospect's own games: one real result, and the rest of that league plays the same night
function mineResult(e) {
  sync(); const w = W(), p = S().path; if (!p || w.ui !== p.id || !e.o) return; const n = w.un, d = userDay(n), k = w.ul, mix = (tm, r) => e.r.box.filter(l => l.tm === tm).map(l => { const P = roster(r), c = P.find(x => x.i === l.id) || { i: l.id, n: l.name, st: none() }; return { ...l, n: l.name, c }; });
  busyNow = 1; try { const tour = n >= B.seasonGames, opp = e.o.id; if (tour) { if (HOME[opp]) { const label = e.rd || 'Postseason', win = file(d, HOME[opp] === k ? k : HOME[opp], p.id, opp, e.r.score, [mix(0, p.id), mix(1, opp)], { po: label, me: 1 }); w.tl = [win, win === p.id ? opp : p.id, [...e.r.score], (b => ({ id: b.id, n: b.n, pts: b.pts, reb: b.reb, ast: b.ast, tpm: b.tpm, fgm: b.fgm, fga: b.fga, stl: b.stl, blk: b.blk }))(best(mix(win === p.id ? 0 : 1, win)))]; (w.tg ??= []).push(w.tl); } }
    else { const g = w.lg[k]; seeded(C.hash(S().seed, w.s, d, 31, n), () => { const rest = shuffle(LG[k].ids.filter(r => r !== p.id && r !== opp)); file(d, k, p.id, opp, e.r.score, [mix(0, p.id), mix(1, opp)], { me: 1 }); for (let i = 0; i + 1 < rest.length; i += 2) { const q = play(rest[i], rest[i + 1]); file(d, k, rest[i], rest[i + 1], q.sc, q.box); } }); g.r++; }
    w.un++; } finally { busyNow = 0; }
}
function settle() { // close the book on the league the prospect played in, using what they actually did
  const w = W(), k = w.ul, s = S(); if (!k) return; const g = w.lg[k], p = s.path?.id === w.ui ? s.path : null; if (g.ch || !p || s.stage === 'pro' && p.stage !== 'done') { w.ul = g.ch ? null : k; if (!g.ch && s.stage === 'pro') { w.ui = null; } return; }
  if (p.stage !== 'done') return; const L = LG[k], d = Math.max(L.po + 2, w.un ? userDay(w.un - 1) : L.po), T = p.tour, last = w.tg || [], me = p.id, star = s.trophies.some(t => t === `Season ${w.s} ${{ college: 'All-American', dev: 'Development League MVP', sea: 'League MVP', indy: 'Showcase MVP' }[p.k]}`); s.path.stage = 'season'; honours(L.e, k, star ? 1 : 0); s.path.stage = 'done';
  const dom = p.k === 'sea' ? 1 : (T?.max || 0) - 1, fin = T && last[last.length - 1], wonAll = T && T.log.at(-1) === 1 && T.r + 1 >= T.max, at = p.k === 'sea' ? last[1] : fin && T.r + 1 >= T.max ? fin : null;
  if (at && (p.k !== 'sea' || last.length > 1)) crown(d, k, at[0], at[1], at[2], at[3]); else { g.r = roundsOf(k); const q = table(k).map(t => t.r).filter(r => r !== me).slice(0, 2); seeded(C.hash(s.seed, w.s, 8181), () => { const x = play(q[0], q[1], 1), r = file(d, k, q[0], q[1], x.sc, x.box, { po: 'Final', fin: 1 }); crown(d, k, r, r === q[0] ? q[1] : q[0], x.sc, best(x.box[r === q[0] ? 0 : 1])); }); }
  if (p.k === 'sea' && last.length > 2 && T.max === 3) { const c = last[2]; cupWon(CUP + 3, c[0], c[1], c[2], c[3]); } w.ul = null; w.tg = null; g.r = roundsOf(k);
}

// ---------- what gets written down ----------
// k: kind, t: teams, p: players as [id, name, team], x: the facts. js/press.js can only use what is in here
function say(d, l, k, t, p, x, v, s) {
  const w = W(), key = C.hash(s || w.s, d, k.charCodeAt(0) * 7 + k.length + k.charCodeAt(1), ...t.map(r => r.charCodeAt(0) * 100 + +r.slice(1)), p[0]?.[0] || 0); if (w.keys.includes(key)) return; if (!valid({ k, t, p, x })) { w.bad++; return; } w.keys.push(key); if (w.keys.length > 500) w.keys.splice(0, 100);
  const f = w.fo, mine = p.some(q => f.p.includes(q[0])) || t.some(r => f.t.includes(r)), e = { i: w.eid++, s: s || w.s, d, l, k, t, p, x, v: +(v + (l === 'pro' ? .5 : LG[l].lv * .4)).toFixed(2) }; w.ev.unshift(e); if (mine || !w.set.only && (v >= 3.5 || l === 'pro' && v >= 2.2)) (w.nq ??= []).push(e.i); if (w.ev.length > 260) trim();
}
function trim() { const w = W(), age = e => (w.s - e.s) * 365 + w.d - e.d; w.ev = [...w.ev].sort((a, b) => (b.v * 45 - age(b)) - (a.v * 45 - age(a))).slice(0, 210).sort((a, b) => b.s - a.s || b.d - a.d || b.i - a.i); }
function flush() { const w = W(); if (!w.nq?.length) return; const E = w.nq.map(i => w.ev.find(e => e.i === i)).filter(Boolean).filter(e => w.set.on && (!w.set.lg?.length || w.set.lg.includes(e.l))); w.nq = []; w.br = [...E.sort((a, b) => b.v - a.v).map(e => e.i), ...w.br].slice(0, 6); }
export function valid(e) { // nothing is published unless it can be checked against the record
  try { if (!e.t.every(r => team(r)) || !e.p.every(p => p[1])) return false; const x = e.x; if (x.sa !== undefined && (x.sa === x.sb || (e.k === 'skid' ? 0 : e.t[0] !== (x.sa > x.sb ? x.a : x.b)))) return false; if (x.sc && x.sc[0] <= x.sc[1]) return false; if (x.top?.length > 8 && (x.top[3] > Math.max(x.sa, x.sb) || x.top[2] !== (x.sa > x.sb ? x.a : x.b))) return false; if (e.k === 'coach' && x.was === x.now) return false; return true; } catch { return false; }
}

// ---------- the pro league reports in ----------
const P = i => 'p' + i, pro = f => e => { if (!S()?.world || S().season < 1) return; try { f(e); } catch (x) { console.error('world', x); } }, pd = () => S().phase === 'playoffs' ? poDay() : S().phase === 'reg' || S().phase === 'allstar' ? Math.max(1, proDay()) : Math.max(today(), 1), ys = () => S().season;
on(EV.game, pro(({ a, b, r, po }) => { if (W().s !== ys()) return; const bx = [0, 1].map(i => r.box.filter(l => l.tm === i).map(l => ({ ...l, n: l.name, c: { x: 1 } }))); file(po ? poDay() : proDay(S().week + 1), 'pro', P(a), P(b), r.score, bx, { po: po ? C.roundName() : 0, me: S().team === a || S().team === b }); }));
on(EV.injury, pro(({ p, t, n, g }) => { const o = ovr(p.attr); if (o >= 66) say(pd(), 'pro', 'injury', [P(t)], [[p.id, p.name, P(t)]], { n, g, o, key: S().teams[t].roster.indexOf(p), st: ST.map(k => p.st?.[k] || 0) }, o >= 80 ? 2.3 : 1, ys()); }));
on(EV.trade, pro(({ p, to, from, free }) => say(pd(), 'pro', 'trade', [P(to), P(from)], [[p.id, p.name, P(to)]], { o: ovr(p.attr), a: p.age, b: p.build, free: free ? 1 : 0, me: p.me ? 1 : 0, st: ST.map(k => p.st?.[k] || 0), t: free ? '' : S().moves[0]?.t || '' }, ovr(p.attr) >= 78 || p.me ? 2.8 : 1.6, ys())));
on(EV.award, pro(({ p, n, k }) => { const t = C.teamOf(p); if (t >= 0) say(k === 'fmvp' ? 236 : pd(), 'pro', 'prize', [P(t)], [[p.id, p.name, P(t)]], { n, me: p.me ? 1 : 0, st: ST.map(q => (k === 'fmvp' ? p.ps : p.st)?.[q] || 0), rec: [S().teams[t].w, S().teams[t].l] }, k ? 2.5 : 1.2, ys()); }));
on(EV.champ, pro(({ t }) => { const s = S(), f = s.po?.ser[0], l = f ? f.a === t ? f.b : f.a : null; past().pro = [P(t), tname(P(t)), '', s.aw?.list.find(a => a.k === 'mvp')?.p || '']; say(235, 'pro', 'champ', l === null ? [P(t)] : [P(t), P(l)], [], { rec: [s.teams[t].w, s.teams[t].l], ti: s.teams[t].cw + 1, ser: f ? [Math.max(...f.w), Math.min(...f.w)] : null, me: s.team === t ? 1 : 0 }, 4.5, ys()); }));
on(EV.coach, pro(({ t, was, now }) => { if (was !== now) say(pd(), 'pro', 'coach', [P(t)], [], { was, now, rec: null }, 1.6, ys()); }));
on(EV.drafted, pro(({ p, t, n }) => { if (n) say(268, 'pro', 'draft', [P(t)], [[p.id, p.name, P(t)]], { n, b: p.build, a: p.age, f: p.rt?.n || '', me: p.me ? 1 : 0 }, p.me ? 3 : 2.2, ys()); }));
on(EV.retire, pro(({ p, hall }) => { const t = p.me ? S().lastTeam ?? S().team : S().retired[0]?.t; if (t >= 0) say(262, 'pro', 'retire', [P(t)], [[p.id, p.name, P(t)]], { a: p.age, o: ovr(p.attr), hof: hall ? 1 : 0, y: p.yrs, hon: { ...p.hon }, me: p.me ? 1 : 0 }, hall ? 2.6 : 1.4, ys()); }));
on(EV.pathgame, pro(mineResult));
C.hooks.push(j => { if (j.world && (j.world.v !== 1 || !j.world.t || !j.world.lg)) delete j.world; full.clear(); }); C.before.push(sync);

// ---------- for the screens ----------
export const events = () => { sync(); const w = W(); return [...w.ev].sort((a, b) => b.s - a.s || b.d - a.d || b.v - a.v).filter(e => e.s < w.s || e.s === w.s && e.d <= Math.max(w.d, today())); }, breaking = () => { const w = W(); if (!w?.set.on) return []; return w.br.map(i => w.ev.find(e => e.i === i)).filter(Boolean); }, seen = i => { const w = W(); w.br = i === undefined ? [] : w.br.filter(x => x !== i); };
export const follow = (k, v) => { const L = W().fo[k], i = L.indexOf(v); i < 0 ? L.push(v) : L.splice(i, 1); }, follows = (k, v) => W().fo[k].includes(v);
export function trending(n = 6) { const w = W(), H = new Map(); for (const e of w.ev) if (e.s === w.s && w.d - e.d < 45) for (const [i, nm, r] of e.p.slice(0, 1)) { const o = H.get(i) || { i, n: nm, r, v: 0, c: 0 }; o.v += e.v * (1 - (w.d - e.d) / 60); o.c++; H.set(i, o); } return [...H.values()].sort((a, b) => b.v - a.v).slice(0, n); }
export function rumors() { // things that are true right now but have not turned into news yet
  const s = S(), w = W(), out = []; for (const p of C.all()) if (p.req && !p.me) out.push(['pro', P(C.teamOf(p)), `${p.name} has asked out. Preferred landing spots: ${p.req.teams.map(t => TEAMS[t].name).join(', ')}.`]); for (const t of table('pro').slice(-2)) if (t.w + t.l > 6 && t.w / (t.w + t.l) < .3) out.push(['pro', t.r, `At ${t.w}-${t.l}, ${coachOf(t.r).name} is coaching for the job.`]);
  for (const L of SIMMED) { for (const r of L.ids) if (w.t[r].m < 3.5 && L.sea) out.push([L.k, r, `Money is tight: about $${w.t[r].m.toFixed(1)}M left. ${[...w.t[r].r].sort((a, b) => b.o - a.o)[0].n} is the player other clubs would pay for.`]); const t = table(L.k).at(-1); if (w.d > L.s + 40 && w.d < L.e && t.w + t.l > 4 && t.w / (t.w + t.l) <= .25 && !busy(t.r)) out.push([L.k, t.r, `Last place at ${t.w}-${t.l}, and questions about coach ${coachOf(t.r).name}.`]); } return out.slice(0, 10);
}
export function squadFor(r) { sync(); const T = W()?.t[r]; if (!T) return null; return { players: fit(r).map(c => { const p = c.x || expand(c); return { ...p, attr: { ...p.attr }, tired: 0 }; }), coach: coachOf(r) }; } // copies, because a match may lift their ratings for a big game
export const calendar = () => LEAGUES.filter(l => l.k !== 'nat').map(l => [l.n, l.s, l.e, l.po, l.k]).concat([['International Cup', CUP, CUP + 3, 0, 'cup'], ['Nations Showdown, men and women', 250, 256, 0, 'nat'], ['Pro playoffs and Finals', 176, 235, 0, 'pro'], ['Draft', 268, 268, 0, 'pro']]);
