// Rivals: players and teams you have real history with. Every entry comes from something that happened in a game, a draft or an award race.
// It feeds the nemesis (league.js) instead of replacing it: whoever has the hottest history with you becomes your nemesis.
import { rnd, pick, clamp } from './core.js';
import { TEAMS, ovr } from './data.js';
import { EV, on } from './events.js';
import * as C from './league.js';
const S = () => C.S, cap = v => clamp(v, 0, 100), MAX = 8, LOG = 10;
export const RT = { max: 8, fade: .6, big: 45, close: 9, beat: 4, lose: 7, po: 16, out: 30, same: 8 }; // heat a night, a loss, a playoff exit add
C.hooks.push(j => { if (!j.rv || !Array.isArray(j.rv.p)) j.rv = { p: [], t: {}, cmp: 0, dr: 0 }; j.rv.t ??= {}; });
export const WHY = { start: 'Talked first', draft: 'Same draft', rookie: 'Rookie race', po: 'Playoffs', close: 'Close games', cmp: 'Always compared', old: 'Old team' };
export const word = h => h >= 75 ? 'Personal' : h >= RT.big ? 'Rival' : h >= 22 ? 'Heating up' : 'History';
const R = () => S().rv, me = () => S().me, pro = () => S()?.rv && C.isP() && S().stage === 'pro', tn = i => TEAMS[i].name;
const log = (r, t) => { r.log.unshift({ s: S().season, w: S().week, t }); r.log.length = Math.min(r.log.length, LOG); };
export const find = id => R().p.find(r => r.id === id && !r.end);
export const live = () => R().p.filter(r => !r.end && C.byId(r.id) && C.teamOf(C.byId(r.id)) >= 0).sort((a, b) => b.h - a.h);
function start(p, k, h, t) { // opens a history with somebody, or adds to the one you have
  let r = R().p.find(r => r.id === p.id); if (r?.end) r.end = ''; if (!r) { r = { id: p.id, n: p.name, k: [], h: 0, w: 0, l: 0, pf: 0, pa: 0, s: S().season, log: [], mile: {} }; R().p.push(r); if (R().p.length > MAX) { const i = R().p.map((q, i) => [q.end ? -1 : q.h, i]).filter(x => R().p[x[1]] !== r).sort((a, b) => a[0] - b[0])[0][1]; R().p.splice(i, 1); } }
  const fresh = !r.k.includes(k); if (fresh) r.k.push(k); r.h = cap(r.h + (fresh ? h : h * .4)); if (t) log(r, t); return r;
}
function lead() { // the nemesis is whoever has the most history with you right now
  const n = S().nem, cur = n && C.byId(n.id), L = live(), r = L[0]; if (cur && C.teamOf(cur) >= 0 && C.teamOf(cur) !== S().team) n.team = C.teamOf(cur); if (!r || r.id === n?.id) return; const h = find(n?.id)?.h ?? 18; if (r.h >= 40 && r.h > h + 10) { S().nem = { team: C.teamOf(C.byId(r.id)), id: r.id, w: r.w, l: r.l, cw: 0, cl: 0 }; C.news(`Around the league they are calling it ${me().name} against ${r.n} now.`); }
}
export function open() { // people who come with your save: the first to talk, and whoever was picked next to you
  if (!pro()) return; if (!R().p.length && S().nem) { const n = C.nemesis(); start(n.p, 'start', 24, `${n.p.name} said they did not know who you were`); }
  if (!R().dr && me().pk && S().dlog?.length) { const D = S().dlog, i = D.findIndex(d => d.me), c = i < 0 ? null : [D[i - 1], D[i + 1]].map(d => d && C.byId(d.id)).filter(p => p && C.teamOf(p) >= 0 && C.teamOf(p) !== S().team)[0]; if (i >= 0) R().dr = 1; if (c) { const k = D.find(d => d.id === c.id), first = k.n < D[i].n; start(c, 'draft', 26, first ? `The ${tn(k.t)} took ${c.name} at ${k.n}, one spot before you` : `You went at ${D[i].n}. ${c.name} went right after, to the ${tn(k.t)}`); C.news(first ? `The ${tn(k.t)} passed on ${me().name} for ${c.name}. Both will hear about it for years.` : `${c.name} on going one pick after ${me().name}: "I wrote that down."`); } }
}
// The rival you would face on this team, if any
export const on_ = t => pro() ? live().find(r => C.teamOf(C.byId(r.id)) === t) || null : null;
export const series = t => R()?.t[t] || null; // your team's history with another team
const SAY = { won: n => [`"Enjoy it. We play again."`, `"Good for ${n}. I had the flu."`, `"One game. Ask me in the playoffs."`, `"Fine. ${n} was better tonight. Tonight."`], lost: n => [`"I like playing ${n}. I always sleep well after."`, `"Somebody check on ${n}."`, `"That is what I have been saying."`, `"${n} is good. I am just better."`], respect: n => [`"People want us to hate each other. I would pay to watch ${n} play."`, `"${n} makes me get up earlier. That is the truth."`] };
on(EV.result, d => {
  const s = S(); if (!s?.rv || d.path || d.opp === undefined || d.opp === null) return; const [a, b] = d.r.score, win = d.r.win, T = R().t[d.opp] ??= { w: 0, l: 0, pw: 0, pl: 0, log: [] }, near = Math.abs(a - b) <= 3; win ? T.w++ : T.l++; if (d.po) win ? T.pw++ : T.pl++;
  if (d.po || near || (s.heat[d.opp] || 0) >= RT.big) { T.log.unshift({ s: s.season, w: s.week, t: `${d.po ? 'Playoffs: ' : ''}${win ? 'Won' : 'Lost'} ${a}-${b}` }); T.log.length = Math.min(T.log.length, LOG); }
  if (!pro()) return; open(); for (const r of R().p) if (!r.end) r.h = cap(r.h - RT.fade); const m = d.m, foes = d.r.box.filter(l => l.tm === 1).sort((x, y) => y.pts - x.pts), star = foes[0], n = me().name.split(' ')[0]; if (!m) return;
  for (const l of foes) { const r = find(l.id); if (!r) continue; win ? r.w++ : r.l++; r.pf += m.pts; r.pa += l.pts; const was = word(r.h); r.h = cap(r.h + (win ? RT.beat : RT.lose) + (near ? RT.close : 0) + (d.po ? RT.po * .5 : 0) + (Math.abs(m.pts - l.pts) <= 3 ? 3 : 0)); r.last = [win ? 1 : 0, m.pts, l.pts, s.season];
    if (near || d.po || r.w + r.l <= 2 || (r.w + r.l) % 5 === 0) log(r, `${win ? 'You won' : 'You lost'} ${a}-${b}. You had ${m.pts}, ${l.name} had ${l.pts}`); d.out?.push(['Rival', `${l.name} ${l.pts} points, you ${m.pts}. Head to head: ${r.w}-${r.l}`]); if (word(r.h) !== was) C.news(`${me().name} and ${l.name}: ${word(r.h) === 'Personal' ? 'this has become personal' : 'a real rivalry now'}.`);
    if (r.h >= 30 && rnd() < .6) { const cool = r.w + r.l >= 8 && r.k.length > 1 && rnd() < .3; C.news(`${l.name} after facing ${me().name}: ${pick(SAY[cool ? 'respect' : win ? 'won' : 'lost'](n))}`); if (cool && !r.mile.respect) { r.mile.respect = 1; log(r, `${l.name} said something kind about you, on purpose`); } }
    for (const k of [10, 25, 50]) if (r.w + r.l === k) { log(r, `Game ${k} against each other`); d.out?.push(['Milestone', `Game ${k} against ${l.name}`]); C.news(`${me().name} and ${l.name} meet for the ${k}th time. ${r.w === r.l ? 'Nobody leads.' : `${r.w > r.l ? me().name : l.name} leads the count.`}`); } }
  const sp = star && C.byId(star.id); if (sp && !find(star.id) && !sp.me && near && star.pts >= Math.max(m.pts - 2, C.goal(0)[1] * .7) && ovr(sp.attr) >= ovr(me().attr) - 10) start(sp, 'close', 20, `Decided by ${Math.abs(a - b)}: ${star.name} ${star.pts}, you ${m.pts}`);
  if (d.po && sp) { const x = s.elim; for (const [l, w] of [[s.team, d.opp], [d.opp, s.team]]) if (x?.[l]?.by === w && x[l].s === s.season && !(R().o === s.season + '.' + l)) { R().o = s.season + '.' + l; const best = foes.map(f => C.byId(f.id)).filter(Boolean).sort((p, q) => q.ps.pts - p.ps.pts || ovr(q.attr) - ovr(p.attr))[0] || sp; start(best, 'po', RT.out, l === s.team ? `${best.name} and the ${tn(w)} ended your season` : `You ended the season for ${best.name} and the ${tn(l)}`); C.news(l === s.team ? `${best.name} on sending ${me().name} home: "Somebody had to."` : `${best.name}: "I will be thinking about ${me().name} all summer."`); } }
  if (s.phase === 'reg' && s.week === Math.floor(s.sched.length * .6)) race(); if (R().cmp !== s.season && s.week > 3 && s.career.g > 4) compare(); lead();
});
function race() { // two rookies near the top of the vote
  if (me().yrs) return; const L = C.race('roy'), i = L.findIndex(p => p.me); if (i < 0) return; const o = L.find(p => !p.me && C.teamOf(p) !== S().team); if (!o) return; start(o, 'rookie', 24, `Rookie race: ${i ? `${o.name} leads, you are number ${i + 1}` : `you lead, ${o.name} is chasing`}`); C.news(`Rookie of the Year is down to a few names, and ${me().name} and ${o.name} are two of them.`);
}
function compare() { // the shows love putting two similar players next to each other
  const m = me(), o0 = ovr(m.attr), L = C.all().filter(p => !p.me && C.teamOf(p) !== S().team && p.build === m.build && Math.abs(ovr(p.attr) - o0) <= 5 && Math.abs(p.age - m.age) <= 4); R().cmp = S().season; if (!L.length || rnd() < .25) return; const p = L.sort((a, b) => Math.abs(ovr(a.attr) - o0) - Math.abs(ovr(b.attr) - o0))[0]; start(p, 'cmp', 18, `A studio show spent an hour on you against ${p.name}`); C.news(`${m.name} or ${p.name}? The studio shows cannot stop arguing about it.`);
}
const got = n => /All-Star/.test(n) ? 'made the All-Star team' : `won ${n}`;
on(EV.award, d => { if (!pro() || !d.p) return; if (d.p.me) { const r = live()[0]; if (r) { r.h = cap(r.h + 5); log(r, `You ${got(d.n)}`); if (r.h >= RT.big) C.news(`${r.n} after ${me().name} ${got(d.n)}: "I did not vote."`); } return; } const r = find(d.p.id); if (r) { r.h = cap(r.h + 8); log(r, `${r.n} ${got(d.n)}`); C.news(`Your rival ${r.n} ${got(d.n)}.`); } });
on(EV.champ, d => { if (!pro()) return; for (const r of live()) { const t = C.teamOf(C.byId(r.id)); if (t === d.t) { r.h = cap(r.h + 10); log(r, `${r.n} won a title with the ${tn(t)}`); } else if (d.t === S().team && r.h >= 30) { r.h = cap(r.h + 4); log(r, 'You won a title and they watched it'); } } });
on(EV.trade, d => { if (!pro()) return; if (d.p?.me) { const t = d.from; if (t >= 0) { const p = C.order(t).find(p => !p.me); if (p) start(p, 'old', 22, `You left the ${tn(t)}. ${p.name} stayed`); } } const r = d.p && find(d.p.id); if (r) { if (d.to === S().team) { r.end = 'mates'; log(r, 'You are teammates now'); C.news(`${me().name} and ${r.n}, on the same team. Nobody saw that coming.`); } else log(r, `${r.n} went to the ${tn(d.to)}`); } });
on(EV.retire, d => { const r = S()?.rv && C.isP() && d.p && R().p.find(r => r.id === d.p.id); if (r) { r.end = 'retired'; log(r, `${r.n} retired. You finished ${r.w}-${r.l} against each other`); C.news(`${r.n} retires. ${me().name}: "I am going to miss that."`); } });
// What you said in public about a rivalry
export function said(tone) { const r = R() && live()[0]; if (!r) return ''; const d = { provocative: 9, dismissive: 6, confident: 4, professional: -4, humble: -5, credit: -3 }[tone]; if (!d) return ''; r.h = cap(r.h + d); if (d >= 6) { log(r, 'You said something about them on camera'); C.news(`${r.n} heard what ${me().name} said, and saved the clip.`); } return d > 0 ? 'Your rival heard that' : 'It cools things down a little'; }
export function facts(n) { // for the press room and the matchup screen
  const t = TEAMS.find(q => q.name === n)?.id; if (t === undefined || !pro()) return null; const r = on_(t); if (!r || r.h < 22) return null; const g = r.w + r.l; return { r, t: `${r.n}, ${word(r.h).toLowerCase()}. ${g ? `You are ${r.w}-${r.l} against each other` : WHY[r.k[0]]}` };
}
export const quote = r => pick(r.last ? r.last[0] ? [`I have had this one circled since you beat us.`, `Last time does not count.`] : [`Same as last time, please.`, `I still remember the look on your face.`] : [`I have been waiting for this.`, `Let us see what the talk is about.`]);
