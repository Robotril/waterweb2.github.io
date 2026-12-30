// Your season as a list of games: what happened, what is next, and playing several nights at once. Works for a prospect, a pro, a coach and a general manager.
import { esc, clamp } from './core.js';
import { TEAMS } from './data.js';
import { EV, on } from './events.js';
import { placeOf } from './places.js';
import { dateOf, myDay } from './globe.js';
import { after as careerAfter } from './profile.js';
import { skip } from './media.js';
import * as C from './league.js';
import * as P from './path.js';
const S = () => C.S, onPath = () => { const p = S().path; return S().stage === 'path' && p?.id && ['season', 'tour'].includes(p.stage) ? p : null; };
// The final score of each of your games this season, kept with the save so the calendar can show it
on(EV.result, d => { const s = S(); if (!s || !d.r?.score) return; if (s.scr?.s !== s.season) s.scr = { s: s.season, g: {} }; const p = s.path; let k = ''; if (d.path) { if (!p.tour?.log.length) k = 'p' + (p.wk - 1); } else if (!d.po) k = 'r' + (s.week - 1); if (k) s.scr.g[k] = [d.r.win ? 1 : 0, ...d.r.score]; });
export const canSim = () => !!S() && (!!onPath() || S().team >= 0 && ['reg', 'playoffs'].includes(S().phase) && C.nextOpp() !== null) && !S().ask;
export function games() { // every regular game of this season for your team
  const s = S(), p = onPath(), G = s.scr?.s === s.season ? s.scr.g : {}; if (s.team < 0 && !p) return []; const now = p ? p.stage === 'tour' ? p.sched.length : p.wk : s.phase === 'reg' || s.phase === 'allstar' ? s.week : s.sched.length;
  return (p ? p.sched : s.sched).map((g, i) => { const id = p ? g : (q => q[0] === s.team ? q[1] : q[0])(g.find(q => q.includes(s.team))), lg = s.log || []; let r = G[(p ? 'p' : 'r') + i] || null; if (!r && i < now && lg.length === now) r = [lg[i]]; // saves from before scores were kept only know who won
    let day = ''; try { day = dateOf(myDay(i), 1); } catch { } return { i, t: p ? placeOf(id) : TEAMS[id], home: p ? i % 2 === 0 : (i + s.team) % 2 === 0, day, r, done: i < now, next: i === now, rival: p ? id === p.rival : s.heat[id] >= 45, half: !p && i === Math.floor(s.sched.length / 2) }; });
}
const mark = () => { const s = S(); return [s.stage, s.phase, s.path?.stage, s.season, s.team].join(); };
// Plays up to n games. It stops early for anything that needs you, and yields between games so the phone never locks up. tell(done, n) returns true to stop
export async function sim(n, tell = () => 0) {
  const s = S(), m0 = mark(), R = [], T = {}, me = C.isP(), start = { sp: s.sp, fans: s.fans, cash: s.cash, coins: 0 }; let why = '', bad = null; s.film = 0;
  while (R.length < n && canSim() && mark() === m0) {
    const p = onPath(), opp = p ? P.oppTeam() : TEAMS[C.nextOpp()], hurt = !!s.x?.life?.inj; let r, L; if (p) skip();
    try { r = p ? P.simGame() : C.simMyGame(); L = p ? P.after(r) : C.afterGame(r); L.push(...careerAfter(r)); } catch (e) { bad = e; break; }
    const b = me && r.box.find(q => q.me && q.tm === 0); if (b) for (const k of ['pts', 'reb', 'ast', 'stl', 'blk']) T[k] = (T[k] || 0) + b[k]; R.push({ t: { c1: opp.c1, c2: opp.c2, ab: opp.ab, short: opp.short, name: opp.name, city: opp.city }, w: r.win, score: r.score, pts: b?.pts });
    if (p && S().stage === 'path' && S().path.stage === 'season') { const c = P.callUp(); if (c) { S().callo = c; why = `The ${TEAMS[c.t].name} want to call you up`; break; } }
    if (S().ask) { why = 'Someone needs an answer from you'; break; } if (!hurt && S().x?.life?.inj && me) { why = `You picked up an injury: ${S().x.life.inj.n}`; break; }
    if (tell(R.length, n)) { why = 'Stopped where you asked'; break; } await new Promise(y => setTimeout(y, 0));
  }
  C.save(); if (!why && mark() !== m0) { const q = S(); why = q.stage === 'path' ? q.path?.stage === 'tour' ? 'The regular season is over. You made the postseason' : 'Your season is over' : { allstar: 'It is All-Star week', playoffs: 'The regular season is over. The playoffs are next', parade: 'You won the title', awards: 'The season is over' }[q.phase] || 'Your season is over'; }
  return { R, why, bad, T, gain: { sp: S().sp - start.sp, fans: S().fans - start.fans } };
}
// ---------- the two pages ----------
let H; const logo = t => `<span class="cl" style="--c:${t.c1};--o:${t.c2}">${esc((t.ab || t.short || t.name || '').slice(0, 3).toUpperCase())}</span>`;
export function page() {
  const s = S(), G = games(), p = onPath(), ok = canSim(), left = G.filter(g => !g.done).length, half = p ? 0 : Math.floor(s.sched.length / 2) - s.week, reg = left > 0, w = G.filter(g => g.r?.[0]).length, l = G.filter(g => g.r && !g.r[0]).length;
  const B = !ok ? '' : reg ? [[1, 'Next game'], [3, '3 games'], [5, '5 games']].filter(([n]) => n <= left).map(([n, t]) => H.btn('calsim', t, n)).join('') + (half > 0 ? H.btn('calsim', 'To All-Star week', half) : '') + H.btn('calsim', 'Rest of the season', left) : H.btn('calsim', 'Next game', 1) + H.btn('calsim', p ? 'Rest of the postseason' : 'Rest of the playoffs', 40);
  H.show(`<h2>Season calendar</h2><p>${G.length ? `Season ${s.season}, ${w}-${l}. ` : ''}${reg && ok ? 'Pick how far to sim, or tap a game to sim up to it and play that one yourself.' : ok ? 'The regular season is done. You can sim the rest from here.' : s.ask ? 'Someone needs an answer from you first. Go back to see who.' : 'Nothing to sim right now.'}</p>${B ? `<h3>Sim ahead</h3><nav class="calb">${B}</nav><p class="fine">It stops by itself for an injury, an offer or anything else that needs you.</p>` : ''}
  ${G.length ? `<h3>Games</h3><ol class="cal">${G.map(g => { const n = g.i - (p ? p.wk : s.week), body = `<em>${g.day}</em>${logo(g.t)}<b>${g.home ? 'vs' : 'at'} ${esc(g.t.city)} ${esc(g.t.name)}${g.rival ? '<small>Rivalry</small>' : ''}</b>`; return g.done ? `<li class="${g.r ? g.r[0] ? 'w' : 'l' : ''}">${body}<span>${g.r ? `${g.r[0] ? 'Win' : 'Loss'}${g.r.length > 1 ? ` ${g.r[1]}-${g.r[2]}` : ''}` : 'Played'}</span></li>` : g.next || !ok ? `<li class="${g.next ? 'nx' : ''}">${body}<span>${g.next ? 'Next' : ''}</span></li>` : `<li><button data-a="calsim" data-v="${n}" aria-label="Sim ${n} ${n === 1 ? 'game' : 'games'}, up to ${esc(g.t.city)} ${esc(g.t.name)}">${body}<span>Sim to here</span></button></li>`; }).join('')}</ol>` : ''}`, { back: H.hub });
}
let going = 0, halt = 0;
async function run(n) {
  if (going || !canSim()) return; going = 1; halt = 0; n = clamp(+n || 1, 1, 60); H.show(`<h2>Simming ahead</h2><div class="calp" role="status"><b id="caln">Game 1</b><i><u id="calu"></u></i></div>${H.btn('calstop', 'Stop after this game', '', 'hero full')}`, { over: 1 });
  let o; try { o = await sim(n, i => { const e = H.$('caln'), u = H.$('calu'); if (e) e.textContent = `${i} ${i === 1 ? 'game' : 'games'} played`; if (u) u.style.transform = `scaleX(${Math.min(1, i / n)})`; return halt; }); } finally { going = 0; } if (o.bad) H.oops(o.bad, 'sim ahead');
  const k = o.R.length, W = o.R.filter(r => r.w).length, a = q => (o.T[q] / k).toFixed(1); if (!k) { H.hub(); if (o.bad) H.note('That game could not be simmed. Your save is fine'); return; }
  H.show(`<h2>${W}-${k - W} over ${k} ${k === 1 ? 'game' : 'games'}</h2>${o.why ? `<p class="calw">${esc(o.why)}.</p>` : ''}${o.T.pts !== undefined ? `<div class="stats">${[['Points', 'pts'], ['Rebounds', 'reb'], ['Assists', 'ast']].map(([t, q]) => `<div><b>${a(q)}</b><span>${t}</span></div>`).join('')}</div>` : ''}${o.gain.sp > 0 || o.gain.fans > 0 ? `<p>${[o.gain.sp > 0 && `${o.gain.sp} skill ${o.gain.sp === 1 ? 'point' : 'points'}`, o.gain.fans > 0 && `${o.gain.fans.toLocaleString()} fans`].filter(Boolean).join(' and ')} gained.</p>` : ''}
  <ol class="cal">${o.R.map(r => `<li class="${r.w ? 'w' : 'l'}">${logo(r.t)}<b>${esc(r.t.city)} ${esc(r.t.name)}</b>${r.pts !== undefined ? `<small>${r.pts} pts</small>` : ''}<span>${r.w ? 'Win' : 'Loss'} ${r.score.join('-')}</span></li>`).join('')}</ol><nav class="two">${H.btn('hub', 'Continue', '', 'hero')}${canSim() ? H.btn('cal', 'Back to the calendar') : ''}</nav>`, { back: H.hub });
}
export function install(h) { H = h; Object.assign(h.acts, { cal: page, calsim: n => { run(n).catch(e => { going = 0; h.oops(e, 'sim ahead'); h.hub(); }); }, calstop: () => { halt = 1; const e = h.$('caln'); if (e) e.textContent = 'Stopping'; } }); }
