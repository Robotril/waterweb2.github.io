// The business of a franchise: who buys tickets, what the building brings in, what the owner wants, and whether you keep your job.
// Crowds follow winning, stars, rivalries and the ticket price. All money is in thousands of dollars.
import { rnd, clamp } from './core.js';
import { TEAMS, NAME, ovr } from './data.js';
import { EV, on } from './events.js';
import * as C from './league.js';
export const M = {
  seats: 15000, seat: 1500, price: { 25: 1.16, 40: 1, 55: .85, 75: .66 }, snack: .02, tv: 45, brand: 80, wages: 1000, // price: how full the building gets at that ticket price; wages: thousands a season for each $1M of payroll
  want0: 46, pull: .22, up: { arena: ['Arena seats', '1,500 more seats and more to spend money on', 3500], gym: ['Practice facility', 'Young players improve a little faster every summer', 3000], brand: ['Marketing', 'More people care, win or lose, and sponsors pay more', 2200] }, top: 3,
  goal: { met: 11, miss: -13 }, out: 18, warm: 45
};
const S = () => C.S, hash = C.hash, cap = v => clamp(v, 0, 100), k0 = () => ({ s: 0, inn: 0, out: 0, n: 0, crowd: 0, full: 0, by: { tix: 0, snack: 0, tv: 0, spon: 0 } });
const blank = j => ({ owner: '', bank: 2500, price: 40, want: M.want0, up: { arena: 0, gym: 0, brand: 0 }, yr: k0(), hist: [], goals: [], log: [], rec: { crowd: null, w: null, rev: null }, out: 0, last: null });
C.hooks.push(j => { if (j.mode !== 'franchise') return; const b = blank(j); j.mny = { ...b, ...(j.mny || {}) }; for (const k of ['up', 'rec']) j.mny[k] = { ...b[k], ...(j.mny[k] || {}) }; if (!M.price[j.mny.price]) j.mny.price = 40; });
const G = () => S()?.mode === 'franchise' && S().team >= 0;
const LIKE = [['win', 'Wants banners. Losing seasons are not forgiven.', { win: 1.35 }], ['cash', 'Watches every dollar. Profit matters as much as wins.', { cash: 1.35 }], ['kids', 'Believes in building with young players.', { kids: 1.3 }], ['show', 'Wants a full building and famous names in it.', { crowd: 1.3 }]];
export const owner = () => { const m = S().mny; m.owner ||= NAME(); return { n: m.owner, ...(([k, d, w]) => ({ k, d, w }))(LIKE[hash(S().seed, S().team, 7) % LIKE.length]) }; };
export const market = (t = S().team) => .86 + (hash(S().seed, t, 3) % 30) / 100; // some cities are simply bigger
export const seats = () => M.seats + S().mny.up.arena * M.seat;
export function year() { // a new season: new books, and the owner's list for the year
  const s = S(), m = s.mny; if (m.yr.s === s.season && m.goals.length) return m; if (m.yr.s && m.yr.s !== s.season) { m.hist.unshift({ s: m.yr.s, inn: m.yr.inn, out: m.yr.out, crowd: Math.round(m.yr.crowd / Math.max(1, m.yr.n)), w: m.lastW ?? 0, l: m.lastL ?? 0 }); m.hist.length = Math.min(m.hist.length, 20); }
  m.yr = { ...k0(), s: s.season }; const n = s.sched.length, L = TEAMS.map(t => t.id).sort((a, b) => C.strength(b) - C.strength(a)), r = L.indexOf(s.team), O = owner(), W = Math.max(Math.round(n * .3), Math.round(n * (.68 - r * .027))), g = [{ k: 'win', n: W, t: `Win ${W} of ${n} games` }, { k: 'cash', n: 0, t: 'Finish the season with a profit' }];
  if (r < 5) g.push({ k: 'round', n: 1, t: 'Win a playoff round' }); else if (O.k === 'kids' || r > 11) g.push({ k: 'kids', n: 2, t: 'Give two players under 24 a place in your top eight' }); else if (O.k === 'show') g.push({ k: 'crowd', n: 80, t: 'Fill 80% of the seats' }); else g.push({ k: 'po', n: 1, t: 'Make the playoffs' });
  m.goals = g.map(x => ({ ...x, done: null })); return m;
}
export const star = () => { const R = C.mine().roster.map(p => ovr(p.attr)).sort((a, b) => b - a); return clamp((R[0] - 74) / 22, -.2, 1) * .65 + clamp((R[1] - 72) / 24, -.2, 1) * .35; };
export function demand(opp, po, price = S().mny.price) { // how much of the building fills up, 0 to 1
  const s = S(), t = C.mine(), g = t.w + t.l, wp = (t.w + 3) / (g + 6), m = s.mny, big = opp === undefined || opp === null ? 0 : Math.max(0, (s.heat[opp] || 0) - 30) / 70 * .1 + clamp((Math.max(...s.teams[opp].roster.map(p => ovr(p.attr))) - 84) / 40, 0, .1); return clamp((.36 + wp * .42 + star() * .13 + (m.want - 50) / 260 + clamp((t.sk || 0) * .012, -.05, .08) + big + (po ? .22 : 0)) * M.price[price] * market(), .22, 1);
}
export const forecast = p => { const n = Math.round(demand(null, 0, p) * seats()); return { n, rev: n * p / 1000 + n * M.snack }; }; // an ordinary home night at this price
const line = t => { const L = S().mny.log; L.unshift({ s: S().season, t }); L.length = Math.min(L.length, 14); };
export const home = po => { const s = S(); if (po) return rnd() < .5; return (s.week - 1 + s.team) % 2 === 0; }; // the league has already moved on a week when this is asked
on(EV.result, d => {
  if (!G()) return; const s = S(), m = year(), Y = m.yr, L = s.sched.length, win = d.r.win, wages = d.po ? 0 : C.payroll() * M.wages / 150; let inn = 0; const tv = d.po ? 0 : M.tv * market() * 1.4, spon = d.po ? 0 : M.brand * (1 + m.up.brand * .3) * (.6 + m.want / 125); m.lastW = C.mine().w; m.lastL = C.mine().l;
  if (home(d.po)) { const f = clamp(demand(d.opp, d.po) * rnd(.96, 1.04), .2, 1), n = Math.round(f * seats()), tix = n * m.price * (d.po ? 1.5 : 1) / 1000, snack = n * M.snack; inn += tix + snack; Y.by.tix += tix; Y.by.snack += snack; Y.n++; Y.crowd += n; if (f > .985) Y.full++; m.last = { n, f, tix, snack, opp: d.opp }; d.out?.push(['Attendance', `${n.toLocaleString()}${f > .985 ? ', a sellout' : `, ${Math.round(f * 100)}% full`}`], ['Gate', cash(tix + snack)]); if (n > (m.rec.crowd?.n || 0)) { m.rec.crowd = { n, s: s.season, o: d.opp }; if (Y.n > 3) d.out?.push(['Franchise record', `Biggest home crowd: ${n.toLocaleString()}`]); } }
  inn += tv + spon; Y.by.tv += tv; Y.by.spon += spon; Y.inn += inn; Y.out += wages; m.bank += inn - wages; const O = owner(), w = O.w; s.sec = cap(s.sec - (win ? 2 : -2) + (win ? .4 : -.4) * ((w.win || 1) - 1) * 4); // league.js moves job security 4 a game; an owner looks at the whole season, so half of that is taken back
  m.want = cap(m.want + (win ? 1 : -.9) * (d.po ? 2 : 1) + (star() - .25) * .6 + (52 + m.up.brand * 5 - m.want) * .03 - (m.price >= 75 ? .5 : m.price >= 55 ? .15 : m.price <= 25 ? -.3 : 0));
  if (s.phase === 'reg' && s.week === Math.floor(L / 2)) { const g = m.goals[0], t = C.mine(), pace = t.w / Math.max(1, t.w + t.l) * L; line(pace >= g.n ? `${O.n}: "Halfway there. I like where this is going."` : `${O.n}: "I expected more by now. ${g.t}. That was the deal."`); C.news(pace >= g.n ? `The ${TEAMS[s.team].name} owner is happy with the first half.` : `The ${TEAMS[s.team].name} owner wants to see more in the second half.`); }
});
export const cash = v => { const a = Math.abs(v), t = a >= 1000 ? `${(a / 1000).toFixed(1)}M` : `${Math.round(a)}K`; return (v < 0 ? '-$' : '$') + t; };
export function progress(g) { // where each goal stands right now, in plain words, and whether it is met
  const s = S(), t = C.mine(), Y = s.mny.yr, el = s.elim?.[s.team], out = s.phase !== 'reg' && s.phase !== 'allstar'; if (g.k === 'win') return [t.w >= g.n, `${t.w} ${t.w === 1 ? 'win' : 'wins'} so far`]; if (g.k === 'cash') return [Y.inn > Y.out, `${cash(Y.inn - Y.out)} so far`]; if (g.k === 'crowd') { const f = Y.n ? Y.crowd / Y.n / seats() * 100 : 0; return [f >= g.n, `${Math.round(f)}% so far`]; }
  if (g.k === 'kids') { const n = C.order(s.team).slice(0, 8).filter(p => p.age < 24).length; return [n >= g.n, `${n} right now`]; } if (g.k === 'po') return [out ? madePO() : C.madeIt(s.team), out ? '' : C.madeIt(s.team) ? 'In as of today' : 'Out as of today']; const r = rounds(); return [r > 0, r ? `${r} won` : el?.s === s.season ? 'Out in the first round' : 'Not yet'];
}
const rounds = () => { const s = S(); return s.mny.rw?.s === s.season ? s.mny.rw.n : 0; }, madePO = () => S().mny.rw?.s === S().season && S().mny.rw.in || S().champ === S().team;
on(EV.result, d => { if (!G() || !d.po) return; const s = S(), w = s.mny.rw?.s === s.season ? s.mny.rw : s.mny.rw = { s: s.season, n: 0, in: 1 }; w.in = 1; if (d.out?.some(l => l[0] === 'Playoffs' && /^You win/.test(l[1]))) w.n++; });
on(EV.champ, () => { // the season is over: the owner goes through the list
  if (!G()) return; const s = S(), m = year(), O = owner(), Y = m.yr, t = C.mine(); let sum = 0; for (const g of m.goals) { if (g.done !== null) continue; g.done = progress(g)[0] ? 1 : 0; sum += (g.done ? M.goal.met : M.goal.miss) * (O.w[g.k] || 1) * (g.k === 'win' ? 1.2 : .8); } if (s.champ === s.team) sum += 60; s.sec = cap(s.sec + sum); const met = m.goals.filter(g => g.done).length;
  if (t.w > (m.rec.w?.n || 0)) m.rec.w = { n: t.w, l: t.l, s: s.season }; if (Y.inn > (m.rec.rev?.n || 0)) m.rec.rev = { n: Math.round(Y.inn), s: s.season }; m.out = s.sec < M.out ? 1 : 0; line(m.out ? `${O.n}: "I am making a change. Thank you for your work."` : met === m.goals.length ? `${O.n}: "Everything I asked for. The job is yours as long as you want it."` : `${O.n}: "${met} of ${m.goals.length}. Next year I want the rest."`); C.news(m.out ? `The ${TEAMS[s.team].name} let ${s.gmName} go.` : `The ${TEAMS[s.team].name} owner says ${s.gmName} met ${met} of ${m.goals.length} goals.`);
});
export const price = p => { if (!M.price[p]) return; S().mny.price = +p; C.save(); };
export const upCost = k => Math.round(M.up[k][2] * (1 + S().mny.up[k] * .8) * S().sched.length / 15);
export function build(k) { const m = S().mny, c = upCost(k); if (m.up[k] >= M.top) return 'That is as good as it gets.'; if (m.bank < c) return 'The owner will not borrow for this. Bring in more money first.'; m.bank -= c; m.up[k]++; line(`${M.up[k][0]} upgraded to level ${m.up[k]}`); C.news(`The ${TEAMS[S().team].name} put money into their ${k === 'arena' ? 'arena' : k === 'gym' ? 'practice facility' : 'marketing'}.`); C.save(); return `${M.up[k][0]}: level ${m.up[k]}.`; }
export const offers = () => { const m = S().mny; return m.jobs ??= C.table().map(t => t.id).filter(i => i !== S().team).slice(-7).sort(() => rnd() - .5).slice(0, 3); };
export function move(i) { // another franchise gives you a chance: new roster, new owner, your record comes along
  const s = S(), old = s.team; if (+i === old || !s.teams[+i]) return; s.teams[old].gm = NAME(); s.team = +i; s.teams[s.team].gm = s.gmName; s.sec = 55; const rec = s.mny.rec; s.mny = { ...blank(s), yr: { ...k0(), s: 0 } }; s.mny.past = [...(rec.w ? [{ t: old, ...rec.w }] : [])]; s.ask = null; C.news(`${s.gmName} takes over the ${TEAMS[s.team].city} ${TEAMS[s.team].name} front office.`); C.save();
}
