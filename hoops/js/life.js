// The person behind the player: morale, reputation, relationships, choices off the court, agents and contracts.
// Ratings live elsewhere. Nothing in this file ever raises one.
import { rnd, rint, pick, clamp, shuffle } from './core.js';
import { TEAMS, NAME, ovr, salary, SHOES, DRINKS } from './data.js';
import { B } from './balance.js';
import { EV, on } from './events.js';
import * as C from './league.js';
import { feed } from './bond.js';

const c100 = v => clamp(v, 0, 100), S = () => C.S;
const blank = () => ({ v: B.schema, rep: { pop: 20, media: 50, sent: 50, pro: 50, brand: 50 }, life: { conf: 50, morale: 60, inj: null }, rel: { coach: 50, mates: 50, agent: 50, family: 70, friends: 60, partner: 0 }, why: [], inbox: [], cool: {}, soc: { posts: [], dms: [], used: [], mute: [], next: 1, unread: 0 }, press: { log: [], due: null, said: [], who: {} }, agent: null, partner: null, pro: null, fam: null, set: { social: 1, press: 1, personal: 1 } });
const fill = (a, b) => { for (const k in b) if (a[k] === undefined) a[k] = b[k]; else if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') fill(a[k], b[k]); return a; };
export function ensureX(j) { const v = (j.x ??= {}).v; fill(j.x, blank()); j.x.v = B.schema; if (j.role === 'player' && j.stage === 'pro' && !j.x.pro && j.me) { const g = j.career?.g || 0; j.x.pro = { pick: j.me.pk || 0, trust: c100(clamp(30 + Math.min(g, 40) * .6 + (j.x.rel.coach - 50) * .4 + (ovr(j.me.attr) - 62) * .5, 26, 90)), press: 30 }; } if (v === undefined && j.fans) j.x.rep.pop = c100(Math.sqrt(j.fans) / 1.6); } C.hooks.push(ensureX);
export const x = () => S().x;

export function why(t, d) { const w = x().why; w.unshift({ s: S().season, t, d }); w.length = Math.min(w.length, B.history.why); }
const LABEL = { morale: 'Morale', conf: 'Confidence', pop: 'Popularity', media: 'Media reputation', sent: 'Fan sentiment', pro: 'Professional reputation', brand: 'Brand image', coach: 'Coach', mates: 'Teammates', agent: 'Agent', family: 'Family', friends: 'Friends', partner: 'Partner', tired: 'Fatigue', fans: 'Fans', cash: 'Cash' };
export function feel(k, d, t) { const l = x().life; const o = l[k]; l[k] = c100(o + d); if (t && Math.abs(d) >= 2) why(t, `${LABEL[k]} ${d > 0 ? '+' : ''}${Math.round(d)}`); }
export const charm = d => d > 0 && S().role === 'player' ? d * (1 + ((S().me.attr.soc ?? 50) - 50) / 125) : d; // sociable players win people over faster
export const captain = () => S().role === 'player' ? ((S().me.attr.led ?? 50) - 50) / 4 : 0; // leaders make the four around them sharper
export function apply(fx, t) { // one place where every choice lands, so the reason can always be shown
  const s = S(), X = x(), out = []; for (const k in fx) { const d = k === 'fans' || k in X.rep || k in X.rel ? Math.round(charm(fx[k]) * 10) / 10 : fx[k]; if (k === 'tired') s.me.tired = clamp((s.me.tired || 0) + d, 0, 70); else if (k === 'fans' || k === 'cash') s[k] = Math.max(0, s[k] + d); else if (k in X.life) X.life[k] = c100(X.life[k] + d); else if (k in X.rep) X.rep[k] = c100(X.rep[k] + d); else if (k in X.rel) X.rel[k] = c100(X.rel[k] + d); else if (k === 'heat') { for (const h in d) s.heat[h] = c100((s.heat[h] || 0) + d[h]); continue; } else if (k === 'trust') { if (s.path) s.path.trust = c100(s.path.trust + d); else if (X.pro) X.pro.trust = c100(X.pro.trust + d); } out.push(`${LABEL[k] || 'Coach trust'} ${d > 0 ? '+' : ''}${k === 'cash' ? '$' : ''}${d}`); }
  if (t) why(t, out.join(', ')); return out.join(', ');
}
// Small and temporary: a happy player gets a slightly kinder shot window, an unhappy one slightly less.
export const mood = () => ((x().life.morale - 55) / 45) * B.life.moraleWin;
export const adult = () => S().stage === 'pro' && S().me.age >= B.adult;

// A coaching change starts that relationship over. Asking for the coach yourself gives it a head start.
on(EV.coach, d => { if (!S()?.x || !C.isP() || S().stage !== 'pro' || d.t !== S().team) return; const X = x(); X.rel.coach = d.mine ? 62 : 46; if (X.pro) X.pro.trust = c100(X.pro.trust * .7 + (d.mine ? 18 : 12)); why('New head coach', `${d.now} replaces ${d.was}. ${d.mine ? 'You had a say, so you start on good terms.' : 'Trust is rebuilt from here.'}`); });

// ---------- after every game ----------
on(EV.result, d => {
  if (!S()?.x || !C.isP()) return; const s = S(), X = x(), L = B.life, m = d.m, g = d.r.win; feel('morale', (55 - X.life.morale) * L.drift); feel('conf', (50 - X.life.conf) * .1 + (m.fga ? (m.fgm / m.fga - .42) * 14 : 0)); feel('morale', g ? L.win : L.loss); if (d.po || d.big) feel('morale', g ? L.big : -L.big, g ? 'Won a big one' : 'Lost a big one');
  X.rep.pop = c100(X.rep.pop + (m.pts >= (m.hot || 12) ? .8 : .15) + (g ? .3 : 0)); X.rep.sent = c100(X.rep.sent + (g ? .8 : -.8) + (50 - X.rep.sent) * .02); X.rep.pro = c100(X.rep.pro + (g ? .3 : -.1)); const V = d.r.live; X.rel.mates = c100(X.rel.mates + (V ? V.dm : m.ast >= 3 ? 1 : 0) + (g ? .6 : -.4)); X.rel.coach = c100(X.rel.coach + (g ? .7 : -.4)); for (const k of ['family', 'friends']) X.rel[k] = c100(X.rel[k] + (55 - X.rel[k]) * .03); if (X.partner) X.rel.partner = c100(X.rel.partner - .6);
  if (X.life.inj && --X.life.inj.g <= 0) { why('Healthy again', `The ${X.life.inj.n} has healed.`); X.life.inj = null; } else if (!X.life.inj && rnd() < B.injury.base + (s.me.tired || 0) * B.injury.tired) { X.life.inj = { n: pick(['sore ankle', 'jammed finger', 'tight hamstring', 'bruised knee']), g: rint(1, B.injury.max) }; d.out?.push(['Injury', `${X.life.inj.n[0].toUpperCase() + X.life.inj.n.slice(1)}, ${X.life.inj.g} game${X.life.inj.g > 1 ? 's' : ''}. You can play through it a step slow.`]); }
  if (X.pro && s.stage === 'pro') { const P = X.pro, gs = (m.pts + m.reb * 1.1 + m.ast * 1.4 + (m.stl + m.blk) * 1.8) * share0(), was = P.trust, r0 = proRole(); P.trust = c100(P.trust + (V ? V.dc : clamp((gs - 9) * .5, -3, 4)) + (g ? 1.5 : -1)); d.out?.push(['Coach trust', `${Math.round(P.trust)} (${P.trust >= was ? '+' : ''}${(P.trust - was).toFixed(1)}). Next game: about ${Math.round(C.myShare() * 100)}% of the minutes`]); if (proRole() !== r0) d.out?.push(['Role', `${r0} to ${proRole().toLowerCase()}`]); }
  if (!d.r.sim) heat(m, d.out, g); X.pl = { was: X.pl?.now ?? C.myShare(), now: C.myShare() }; invite();
});
// What you did with your mouth and your temper. Getting thrown out costs you with sponsors, and how the fans take it depends on why. Talking and then backing it up does the opposite.
export function loved(m, out) { // ankle breakers, moves into threes and big dunks bring in new fans
  if (!m.fan) return; const s = S(); s.fans += m.fan; const v = Math.min(5, m.show || 1), t = apply({ pop: v * .35, sent: v * .5, brand: v * .3 }, `${m.show} play${m.show > 1 ? 's' : ''} the crowd loved`); out?.push(['Crowd', `+${m.fan} fans from big plays. ${t}`]);
}
function heat(m, out, won) {
  const s = S(), X = x(), back = m.back || 0, emp = m.emp || 0, n = s.me.name; X.rep.brand = c100(X.rep.brand + (50 - X.rep.brand) * .03 + (won ? .2 : 0));
  loved(m, out);
  if (m.ej) {
    const k = m.ejk || 'talk', loved = k === 'talk' && back >= 2, Y = X.ej?.s === s.season ? X.ej : X.ej = { s: s.season, n: 0 }, more = 1 + Math.min(3, Y.n++) * .35, L = B.eject[loved ? 'loved' : k], fx = {}; for (const q in L) fx[q] = Math.round(L[q] * (L[q] < 0 ? more : 1) * 10) / 10; if (L.fans < 0) fx.fans = -Math.round(s.fans * Math.min(.12, -L.fans / 1000 * more));
    const t = apply(fx, `Ejected: ${{ talk: 'two technicals for talking', push: 'two technicals for shoving', flagrant: 'two flagrant fouls' }[k]}`); out?.push(['Ejected', t]); out?.push(['Fans', loved ? 'They loved the talking, because you had backed it up' : k === 'talk' ? 'Split. Some laughed, some want a grown-up' : k === 'push' ? 'Not happy that you left the team short' : 'Angry. People do not cheer for hurting somebody']);
    let fine = 0; for (const q of ['shoe', 'drink']) { const e = s.deals[q]; if (e) fine += deal(q, e.id).pay; } if (fine) { s.cash = Math.max(0, s.cash - fine); out?.push(['Sponsors', `They held back $${fine} for the ejection`]); }
    if (X.rep.brand < B.eject.drop) for (const q of ['shoe', 'drink']) if (s.deals[q]) { const b = deal(q, s.deals[q].id); delete s.deals[q]; out?.push([b.name, 'They ended your deal over your conduct']); C.news(`${b.name} parts ways with ${n}.`); why('Lost a sponsor', `${b.name} ended the deal.`); break; }
    C.news(`${n} is ejected ${k === 'flagrant' ? 'after a second flagrant foul' : k === 'push' ? 'for shoving' : 'for talking'}${Y.n > 1 ? `, the ${Y.n === 2 ? 'second' : Y.n === 3 ? 'third' : Y.n + 'th'} time this season` : ''}.`);
  } else {
    if ((m.pf || 0) >= 6) { apply({ trust: -1.5 }); out?.push(['Fouled out', 'Six fouls. Coach needed you at the end']); }
    if (back) { const v = Math.min(4, back), t = apply({ sent: v * 1.2, pop: v * .8, brand: v * 1.6, fans: v * 45 }, back > 1 ? `Backed up your talk ${back} times` : 'Backed up your talk'); out?.push(['Backed it up', t]); }
    else if (emp >= 2) out?.push(['All talk', apply({ sent: -1.5, brand: -1.5 }, 'Talked and did not back it up')]);
  }
}
const deal = (k, id) => (k === 'shoe' ? SHOES : DRINKS).find(b => b.id === id);
export const projector = { f: () => { throw 0; } }; // js/path.js fills this in
export function form() { // the season so far in a few true numbers, for the booth, the sideline and the press room
  const s = S(); if (!s || !C.isP() || !s.x) return null; const X = x(), G = s.path ? (s.gl || []).filter(g => g.s === s.season && g.k === s.path.k).map(g => g.pts) : null, p = G ? null : s.teams[s.team]?.roster.find(p => p.me), n = G ? G.length : p?.st?.g || 0, avg = G ? n ? G.reduce((a, b) => a + b, 0) / n : 0 : n ? C.avg(p, 'pts') : 0, R = G ? G.slice(-3) : p?.l3 || [], last = n ? R.at(-1) : undefined, sh = C.myShare(), f = feed(X.rel.mates, s.path ? s.path.trust : X.pro?.trust ?? 60), good = C.goal(0)[1];
  let proj = null; if (s.path && s.me.age >= B.eligible - 1) try { const q = projector.f(); proj = { at: q.at, lo: q.lo, hi: q.hi, text: q.text }; } catch { }
  return { proj, name: s.me.name, g: n, avg, last, debut: !s.career.g, hot: n > 1 && last >= Math.max(avg * 1.25, good), quiet: n > 1 && avg >= 4 && last <= avg * .6, up: R.length === 3 && R[2] > R[1] && R[1] > R[0], bench: sh < .62, more: !!X.pl && s.career.g > 2 && sh - X.pl.was > .008 && sh > .5, lean: sh >= .84 && avg >= good, fed: f >= 68, cut: f < 36 && s.career.g > 1 };
}
const share0 = () => 1 / Math.max(1, C.goal(0)[1] / 10);
export const proRole = () => { const P = x().pro; return !P ? 'Starter' : P.trust >= B.roleAt.Star ? 'Star' : P.trust >= B.roleAt.Starter ? 'Starter' : P.trust >= B.roleAt.Rotation ? 'Rotation' : 'Reserve'; };

// ---------- contract bonuses and trade talk ----------
export const BONUS = { none: ['No bonus', 'Straight salary'], pts: ['Scoring bonus', 'Average a strong scoring night, earn $900'], win: ['Winning bonus', 'Win 60% of your games, earn $900'], star: ['All-Star bonus', 'Make the All-Star team, earn $1,200'] };
on(EV.champ, () => { const s = S(), m = s?.me; if (!s?.x || s.stage !== 'pro' || !C.isP() || !m.inc || m.inc === 'none') return; const t = C.mine(), ok = { pts: m.st.g > 3 && C.avg(m, 'pts') >= C.goal(0)[1], win: t.w >= .6 * (t.w + t.l), star: m.aw.includes(`S${s.season} All-Star`) }[m.inc]; if (ok) { const d = m.inc === 'star' ? 1200 : 900; s.cash += d; why('Contract bonus earned', `${BONUS[m.inc][0]}, $${d}`); C.news(`${m.name} hits a contract bonus.`); } });
on(EV.result, d => { const s = S(); if (!s?.x || s.stage !== 'pro' || !C.isP() || s.phase !== 'reg' || rnd() > .07) return; const t = TEAMS.map(t => t.id).filter(t => t !== s.team).sort((a, b) => C.need(b, s.me.build) - C.need(a, s.me.build))[rint(0, 2)]; C.news(`Rumor: the ${TEAMS[t].name} have called about ${s.me.name}. Nothing is close.`); feel('morale', -1); });

// ---------- invitations and messages that ask for a decision ----------
const E = { // ok: when it can come up. o: [label, what it costs or gives, effects]
  fanday: { ok: () => 1, t: 'Fan day', d: () => 'The community office wants an hour of photos and autographs.', o: [['Go and stay late', 'Popularity up, legs a bit heavier', { pop: 2, sent: 4, fans: 120, tired: 4, morale: 2 }], ['Send signed gear instead', 'A smaller thank-you', { sent: 1, cash: -30 }], ['Not this week', 'Nothing changes', {}]] },
  team: { ok: () => 1, t: 'Team dinner', d: () => 'A few teammates are grabbing food after practice.', o: [['Go', 'Chemistry up', { mates: 5, morale: 3, tired: 2 }], ['Pick up the bill too', 'They will remember it', { mates: 8, morale: 3, cash: -80, tired: 2 }], ['Head home', 'A quiet evening', { tired: -6 }]] },
  quiet: { ok: () => S().me.tired > 25, t: 'Heavy legs', d: () => 'The trainer noticed you moving slowly and cleared an evening for recovery.', o: [['Ice, stretch, sleep', 'The best recovery there is', { tired: -18, morale: 1 }], ['Shoot for an hour first', 'Less recovery, coach likes it', { tired: -6, coach: 2 }]] },
  show: { ok: () => x().rep.pop > 25, t: 'Studio interview', d: () => 'A sports show has an open chair and wants you in it.', o: [['Do it, keep it professional', 'Media reputation up', { media: 4, pop: 2, tired: 3 }], ['Do it, have some fun', 'Popularity up', { pop: 4, media: 1, tired: 3 }], ['Pass', 'Nothing changes', {}]] },
  mentor: { ok: () => C.isP(), t: 'A veteran has a word', d: () => { const v = mentor(); return v ? `${v} watched your last game twice. "Got ten minutes?"` : 'A retired guard who lives nearby offers to watch film with you.'; }, o: [['Listen and take notes', 'You feel sharper about your game', { conf: 6, mates: 3, morale: 2 }], ['Ask about life off the court', 'Perspective helps', { morale: 5, friends: 2 }], ['Another time', 'Nothing changes', {}]] },
  role: { ok: () => proRole() === 'Rotation' || S().path?.role === 'Rotation' || S().path?.role === 'Reserve', t: 'Your minutes', d: () => 'You think you should be playing more.', o: [['Ask the coach what it would take', 'Respect, and a clear answer', { coach: 4, trust: 3, pro: 1 }], ['Say it with your play', 'Nobody can argue with that', { conf: 3 }], ['Complain to a teammate', 'It gets around', { coach: -4, mates: -1, morale: 2 }]] },
  hard: { ok: () => x().rel.coach < 38, t: 'Coach is on you', d: () => 'Film session. Your name comes up nine times.', o: [['Own it in front of everyone', 'The room respects it', { coach: 6, mates: 3, morale: -2 }], ['Talk after, one on one', 'Clears the air', { coach: 4 }], ['Shrug it off', 'Tension stays', { coach: -3, conf: 2 }]] },
  home: { ok: () => 1, t: 'Call from home', d: () => 'Your family has not seen you in a while.', o: [['Fly them in for a game', 'They will be loud', { family: 10, morale: 5, cash: -150 }], ['Long phone call', 'Good to hear their voices', { family: 5, morale: 3 }], ['Text back later', 'They understand, mostly', { family: -4 }]] },
  old: { ok: () => S().me.ex !== undefined && S().stage === 'pro', t: 'Former teammate', d: () => `Someone from your ${TEAMS[S().me.ex]?.name || 'old team'} days is in town.`, o: [['Catch up over food', 'Old friends help', { friends: 6, morale: 3, tired: 2 }], ['See them at the game', 'Friendly rivalry', { friends: 2 }]] },
  // Adult pros only. Optional, never the best choice for basketball, and always recoverable.
  late: { adult: 1, ok: () => S().phase === 'reg', t: 'Late night out', d: () => 'Some friends have a table at a place downtown. It will run late.', o: [['Go for the whole night', 'Fun, but you will feel it next game', { morale: 6, friends: 5, tired: 14, coach: -2 }], ['Show up for an hour', 'A bit of both', { morale: 3, friends: 3, tired: 5 }], ['Stay in', 'Fresh legs', { tired: -8 }]] },
  charity: { adult: 1, ok: () => !x().partner && x().set.personal, t: 'Someone at the fundraiser', d: () => { const n = x().meet ??= NAME(); return `You talked with ${n} most of the evening at a team fundraiser, and they gave you their number.`; }, o: [['Ask them to dinner', 'See where it goes', { morale: 4 }, 'date'], ['Stay friends', 'Good company is good company', { friends: 3 }, 'nodate'], ['Leave it there', 'Nothing changes', {}, 'nodate']] },
  date: { adult: 1, ok: () => x().partner && x().set.personal, t: 'A free evening', d: () => `${x().partner.n} asks if you are around tonight.`, o: [['Make the time', 'Closer', { partner: 10, morale: 4 }], ['Rain check, big game coming', 'They get it', { partner: -3, tired: -5 }], ['Talk about ending things', 'Honest and kind', { morale: -4 }, 'part']] },
  rumor: { adult: 1, ok: () => x().rep.pop > 40 && x().set.personal, t: 'A rumor online', d: () => 'A gossip account posted a blurry photo and a made-up story about your private life.', o: [['Keep it private', 'It fades in a day', { morale: -1 }], ['One calm statement', 'Your side, once', { media: 3, pop: 1 }], ['Ask the league to take it down', 'They handle it', { media: 1 }]] },
  letter: { ok: () => x().rep.pop > 15, t: 'A letter from a fan', d: () => pick(['"I broke my wrist and watched your games all winter. I start practice again Monday."', '"My whole family argues about who gets your jersey number."', '"You signed my shoe two years ago. I still have not washed it."']), o: [['Write back', 'It means a lot to them', { sent: 3, morale: 3 }], ['Send tickets', 'They will never forget it', { sent: 5, morale: 4, cash: -60 }], ['Smile and move on', 'Nice to read', { morale: 1 }]] },
  crossed: { ok: () => x().rep.pop > 45, t: 'Someone will not stop messaging', d: () => 'One account has sent forty messages since Tuesday and wants to know where you live.', o: [['Block and report', 'It stops', { morale: 2 }], ['Tell team security too', 'It stops, and they keep watch', { morale: 3 }]] }
};
const mentor = () => { const R = S().stage === 'pro' ? C.mine().roster : []; return R.filter(p => !p.me && p.age > 30).sort((a, b) => b.age - a.age)[0]?.name; };
export function invite(force) { // at most one waiting, and the same kind stays away for a while
  const s = S(), X = x(); for (const k in X.cool) if (--X.cool[k] <= 0) delete X.cool[k]; if (X.inbox.length || !force && rnd() > .34) return; const L = Object.keys(E).filter(k => !X.cool[k] && (!E[k].adult || adult()) && E[k].ok()); const k = force && L.includes(force) ? force : pick(L); if (!k) return; X.inbox.push({ k, d: E[k].d() }); X.cool[k] = E[k].adult ? 14 : 8;
}
export const ask = () => { const X = x(), q = X.inbox[0]; if (!q || !E[q.k]) { X.inbox = []; return null; } return { ...q, t: E[q.k].t, o: E[q.k].o }; };
export function decide(i) { const X = x(), q = X.inbox.shift(); if (!q) return ''; const e = E[q.k], o = e.o[i], fx = { ...o[2] }; if (fx.cash < 0 && S().cash < -fx.cash) return 'You cannot cover that right now.'; if (o[3] === 'date') { X.partner = { n: X.meet, s: S().season }; X.rel.partner = 45; X.meet = null; } if (o[3] === 'nodate') X.meet = null; if (o[3] === 'part') { X.partner = null; X.rel.partner = 0; } const t = apply(fx, `${e.t}: ${o[0].toLowerCase()}`); C.save(); return t || 'Noted.'; }

// ---------- agents ----------
const STYLE = [{ t: 'Shark', d: 'Pushes hard. Bigger contracts, more headlines.', bar: 1.14, deal: 1, media: -2, cut: 10 }, { t: 'Connector', d: 'Knows every brand. Better endorsement money.', bar: 1.03, deal: 1.35, media: 1, cut: 8 }, { t: 'Guardian', d: 'Patient and careful. Longer security, calmer press.', bar: 1.06, deal: 1.05, media: 3, cut: 5 }];
export const agents = () => x().agents ??= STYLE.map(a => ({ ...a, n: NAME() }));
export function signAgent(i) { const X = x(); X.agent = { ...agents()[i], s: S().season }; X.agents = null; X.rel.agent = 55; X.rep.media = c100(X.rep.media + X.agent.media); why('New agent', `${X.agent.n}, ${X.agent.t.toLowerCase()}`); C.offers(); C.save(); }

// ---------- contracts ----------
export const worth = () => { const s = S(), X = x(), base = salary(s.me); return Math.max(1, Math.round(base * (1 + (X.rep.pro - 50) / 400) * (X.agent?.bar || 1))); };
export const ASK = { fair: ['A fair number', 1, .93], push: ['Push for more', 1.18, .55], home: ['Take a little less to stay', .85, .99] };
export function negotiate({ tone, yr, bonus }) { // your own team first; say no and the market opens
  const s = S(), X = x(), [, mul, p] = ASK[tone], fair = worth(), sal = Math.max(1, Math.round(fair * mul)), room = C.CAP + 6 - (C.payroll() - s.me.sal), ok = rnd() < p + (X.rel.coach - 50) / 300 - (yr > 3 && s.me.age > 31 ? .25 : 0) && sal <= Math.max(room, Math.round(fair * .8)); if (ok) { s.me.sal = sal; s.me.yr = yr; s.me.inc = bonus; s.deal = 0; feel('morale', tone === 'push' ? 6 : 4, 'New contract'); X.rel.agent = c100(X.rel.agent + 4); C.news(`${s.me.name} re-signs with the ${TEAMS[s.team].name}: ${yr} year${yr > 1 ? 's' : ''}, $${sal}M a year.`); C.save(); return { ok, t: `Done: ${yr} year${yr > 1 ? 's' : ''} at $${sal}M.` }; }
  s.deal = 2; C.save(); return { ok, t: sal > room ? 'They do not have the cap room for that.' : 'They passed on that number. You can test the market.' };
}
export function market() { const s = S(); if (s.mkt) return s.mkt; const v = worth(), L = TEAMS.map(t => t.id).filter(t => t !== s.team).sort((a, b) => C.need(b, s.me.build) - C.need(a, s.me.build)).slice(0, 7); s.mkt = shuffle(L).slice(0, 3).map(t => ({ t, yr: rint(1, 4), sal: Math.max(1, Math.round(v * rnd(.85, 1.15))), role: ovr(s.me.attr) > 74 ? 'Star' : ovr(s.me.attr) > 60 ? 'Starter' : 'Rotation' })); s.mkt.push({ t: s.team, yr: 1, sal: Math.max(1, Math.round(v * .8)), role: proRole() }); return s.mkt; }
export function signWith(i) { const s = S(), o = market()[i]; if (o.t === s.team) { s.me.yr = o.yr; s.me.sal = o.sal; } else { C.moveMe(o.t, o.yr, o.sal); x().rel.mates = 45; x().rel.coach = 50; } if (x().pro) x().pro.trust = { Star: 82, Starter: 62, Rotation: 44, Reserve: 25 }[o.role]; s.deal = 0; s.mkt = null; feel('morale', 5, 'Signed a new deal'); C.save(); }
