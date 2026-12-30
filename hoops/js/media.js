// Press conferences: questions built from what really happened, answers that move reputation, and reporters who remember.
import { rnd, pick, clamp, shuffle } from './core.js';
import { TEAMS } from './data.js';
import { B } from './balance.js';
import { EV, on, emit } from './events.js';
import * as C from './league.js';
import { charm, x, why, form } from './life.js';
import * as RV from './rival.js';
const S = () => C.S, pr = () => x().press, cap = v => clamp(v, 0, 100);
export const DESK = { pro: { n: 'Priya Raman', k: 'Beat writer', s: 'professional' }, hot: { n: 'Dex Marlow', k: 'Talk radio', s: 'provocative' }, kind: { n: 'June Abara', k: 'Fan site', s: 'supportive' }, local: { n: 'Walt Pickering', k: 'Local paper', s: 'local' }, nat: { n: 'Simone Achebe', k: 'National desk', s: 'national' }, ex: { n: 'Terrence Vole', k: 'Former player, analyst', s: 'former player' }, pod: { n: 'Kira Osman', k: 'Podcast host', s: 'curious' }, stu: { n: 'Theo Lang', k: 'Studio show', s: 'measured' } };
// tone: reputation effects, rivalry heat, and what the room remembers
export const ANS = {
  pre: { professional: ['Professional', "We respect them. We've got a plan, and we trust it.", { media: 2, pro: 1 }], confident: ['Confident', "We're going to win this game.", { pop: 2, conf: 3 }, 2, 'win'], humble: ['Humble', "They're better than people think. We'll need everybody.", { sent: 1.5, media: 1 }], dismissive: ['Dismissive', 'Next question.', { media: -3, pop: 1 }], humorous: ['Humorous', "My plan is to throw the ball in the basket. Don't tell them.", { pop: 2, sent: 1 }], provocative: ['Provocative', "They know what's coming. They just can't stop it.", { pop: 3, media: -1 }, 9, 'talk'],
    routine: ['Keep it routine', 'Same as any other night. Eat, stretch, hoop.', { conf: 2, pro: 1 }], mates: ['Talk up your teammates', 'Watch my teammates tonight. Everybody has been locked in.', { mates: 3 }], coach: ['Back the coach', 'Coach has us ready. Now we just have to go do it.', { coach: 3, pro: 1 }], honest: ['Admit the nerves', 'I have butterflies, for sure. That means it matters.', { sent: 3, media: 1 }], fans: ['Call on the fans', 'We need it loud in there. Bring somebody with you.', { sent: 3, pop: 1 }], chip: ['Chip on your shoulder', 'A lot of people passed on me. I remember all of them.', { conf: 3, brand: 1 }] },
  won: { credit: ['Credit teammates', 'My teammates put me in good spots all night.', { mates: 3, sent: 1, media: 1 }], confident: ['Stay confident', "That's the standard now.", { pop: 2, conf: 2 }], professional: ['Break it down', 'We defended without fouling and got the shots we wanted.', { media: 2, pro: 1 }], humorous: ['Keep it light', "I'm told there's pie in the locker room, so let's be quick.", { pop: 2, sent: 1 }], provocative: ['Poke the other side', 'I heard what they said this week. I hope they watched.', { pop: 3, media: -1 }, 8, 'talk'],
    coach: ['Credit the coach', 'Coach drew it up. We just ran it.', { coach: 3, pro: 1 }], fans: ['Thank the fans', 'That building was shaking. That was for them.', { sent: 3, pop: 1 }], hungry: ['Stay hungry', 'It is one win. I want a whole lot more.', { conf: 2, pro: 1 }], defense: ['Talk defense', 'It starts on defense. We got stops, and the rest was easy.', { pro: 2, coach: 1 }], family: ['Mention your family', 'My family was in the stands tonight. That is the part I will remember.', { family: 4, sent: 2 }], critical: ['Find the flaws', 'We got away with some things tonight. We have to clean that up.', { pro: 2, coach: 2, mates: -1 }] },
  lost: { own: ['Take responsibility', 'That one is on me. I have to be better.', { mates: 3, media: 2, sent: 2, morale: -1 }], execute: ['Criticize the execution', "We didn't run our stuff. That's the whole story.", { pro: 1, mates: -2, coach: 1 }], deflect: ['Deflect', 'Ask the officials. They were part of it.', { media: -3, pop: 1, pro: -1 }], confident: ['Stay confident', "We'll see them again, and it'll look different.", { conf: 3, pop: 1 }, 3, 'next'], professional: ['Credit the opponent', "They were better tonight. We'll learn from it.", { media: 2, pro: 1 }],
    humorous: ['Laugh at yourself', 'Can I get a do-over? No? All right, then.', { pop: 2, media: 1, coach: -1 }], fans: ['Speak to the fans', 'They deserved better than that. We owe them one.', { sent: 3 }], calm: ['Stay calm', 'It is one game. I am not going to lose sleep over it.', { conf: 2, morale: 2, sent: -1 }], united: ['Keep the room together', 'We stay together. Nobody in that room is pointing fingers.', { mates: 3, pro: 1 }], coach: ['Protect the coach', 'Coach had the right plan. We did not carry it out.', { coach: 4, mates: -1 }], short: ['Keep it short', 'I am going straight to the gym after this. That is all I have.', { conf: 2, pro: 1, media: -1 }] }
};
// Reporters are recorded, so their words never contain a name or a number. The specifics go on screen as a caption instead.
const Q = {
  pre: [
    ['pro', "What worries you most about this opponent?", o => `Next up: the ${o.n}`],
    ['hot', "People are saying you duck the big ones. This is a big one. Well?", o => `Next up: the ${o.n}`],
    ['kind', "The fans are so excited. What do you want to tell them?"],
    ['local', "Half this town has the night off for this one. Do you feel that?", o => `Next up: the ${o.n}`],
    ['nat', "The whole country gets this game. What would a win say about you?", o => `Next up: the ${o.n}`],
    ['ex', "I've been in that tunnel. Hands shaking, or not?"],
    ['pro', "Walk me through your last hour before tip."],
    ['hot', "Give me one reason they should be scared of you.", o => `Next up: the ${o.n}`],
    ['ex', "Who on that team gives you problems? Be honest.", o => `Next up: the ${o.n}`],
    ['pod', 'Everybody wants to know how you are feeling. So, how are you feeling?'], ['pod', 'What does this team do better than anybody else?'], ['stu', 'What should people be watching for tonight?', o => `Next up: the ${o.n}`], ['stu', 'Is there any extra pressure in a game like this?']],
  won: [
    ['pro', "That was quite a night. What was working for you?", o => `${o.p} points, ${o.a} assists. Final ${o.sc}`],
    ['hot', "Be honest. Was that you being great, or them being bad?", o => `${o.p} points, ${o.a} assists. Final ${o.sc}`],
    ['kind', "You looked like you were having fun out there. Were you?"],
    ['local', "They'll be talking about this one at the diner. What will you remember?"],
    ['nat', "Where does a night like this one rank for you?", o => `${o.p} points, ${o.a} assists. Final ${o.sc}`],
    ['ex', "Your feet were quiet all night. Who taught you that?"],
    ['pro', "Take me into the huddle in that last stretch. What was said?"],
    ['nat', "Did tonight tell you anything new about this team?"],
    ['kind', "Who are you calling first when you get out of here?"],
    ['pod', 'What was the mood in that locker room just now?'], ['pod', 'If you had to sum up tonight in one sentence, what is it?', o => `Final ${o.sc}`], ['stu', 'What did your coach say to you after the final buzzer?'], ['stu', 'What should the next team take away from watching that?', o => `Final ${o.sc}`]],
  lost: [
    ['pro', "Where did this one get away from you?", o => `${o.p} points, ${o.a} assists. Final ${o.sc}`],
    ['hot', "Is this team good enough around you, or is it you?", o => `${o.p} points, ${o.a} assists. Final ${o.sc}`],
    ['kind', "Tough one. How do you pick everybody up tomorrow?"],
    ['local', "Folks stayed to the very end tonight. Anything for them?"],
    ['nat', "Is this a bad night, or a real problem?", o => `${o.p} points, ${o.a} assists. Final ${o.sc}`],
    ['ex', "I saw you settle for jumpers late. Tired, or thinking too much?"],
    ['pro', "What did they take away that you weren't ready for?"],
    ['ex', "When I lost one like that, I didn't sleep. Will you?"],
    ['pod', 'What was the first thing said when that locker room door closed?'], ['pod', 'How long does a game like this stay with you?', o => `Final ${o.sc}`], ['stu', 'What do you tell the younger players after a game like this?'], ['stu', 'Is there anything you would do over?']]
};
// Questions that only exist because something happened. They come before the general ones.
const CTX = {
  pre: [
    ['rival', o => o.rv, 'ex', 'Who on that team gives you problems? Be honest.', o => o.rv.t],
    ['cut', o => o.F?.cut, 'pod', 'The ball is not finding you much out there. Is everything all right with your teammates?', () => 'Teammate chemistry is low'], ['more', o => o.F?.more, 'pod', "Your minutes keep going up. What does the coach's trust mean to you?", () => `About ${Math.round(C.myShare() * 100)}% of the minutes tonight`],
    ['hotlast', o => o.F?.hot, 'pod', 'You had a big one last time out. How do you follow that up?', o => `${o.F.last} points last game, averaging ${o.F.avg.toFixed(1)}`], ['coldlast', o => o.F?.quiet, 'stu', 'Last game was a quiet one for you. What changes tonight?', o => `${o.F.last} points last game, averaging ${o.F.avg.toFixed(1)}`],
    ['skid', o => o.sk <= -3, 'pro', "That is a lot of losses in a row. What has to change tonight?", o => `${-o.sk} straight losses`],
    ['streak', o => o.sk >= 3, 'kind', "You just keep winning! What is this group doing right?", o => `${o.sk} straight wins`],
    ['hurt', o => o.inj, 'local', "Folks have heard you are banged up. Are you good to go?", o => o.inj[0].toUpperCase() + o.inj.slice(1)],
    ['debut', o => o.first, 'local', "First game here. What do you want people to know about you?"],
    ['former', o => o.ex, 'nat', "You used to play for this team. Is this one different?", o => `Your old team: the ${o.n}`],
    ['last', o => o.lost, 'ex', "They beat you last time. What did you see on the film?", o => `Last meeting: lost to the ${o.n}`],
    ['goal', o => o.po && !o.vow, 'nat', "The playoffs are here. Is this a championship team?"]],
  won: [
    ['rival', o => o.rv, 'pod', 'If you had to sum up tonight in one sentence, what is it?', o => o.rv.t],
    ['ej', o => o.ej, 'stu', 'Is there anything you would do over?', () => 'You were ejected tonight'], ['bench', o => o.off && o.p >= 6, 'stu', 'You came off the bench and made a difference. Is that a role you can live with?', o => `${o.p} points off the bench`],
    ['high', o => o.high, 'kind', "That is a career high! When did you know it was that kind of night?", o => `Career high: ${o.p} points`],
    ['close', o => o.close, 'ex', "It came down to the last few possessions. Who wanted the ball?", o => `Final ${o.sc}`],
    ['streak', o => o.sk >= 3, 'pro', "You are on a real streak now. How do you keep it from getting comfortable?", o => `${o.sk} straight wins`],
    ['mates', o => o.a >= 5, 'pro', "You moved the ball all night. How much of this is trust in your teammates?", o => `${o.a} assists`]],
  lost: [
    ['rival', o => o.rv, 'pro', "What did they take away that you weren't ready for?", o => o.rv.t],
    ['ej', o => o.ej, 'stu', 'Is there anything you would do over?', () => 'You were ejected tonight'],
    ['out', o => o.out, 'nat', "The season is over. What do you say to the people who believed in this team?"],
    ['close', o => o.close, 'hot', "You had chances at the end. What happened on those last possessions?", o => `Final ${o.sc}`],
    ['skid', o => o.sk <= -3, 'hot', "The losses are piling up. Is the locker room still together?", o => `${-o.sk} straight losses`],
    ['high', o => o.high, 'kind', "A career high, and a loss. How does that feel?", o => `Career high: ${o.p} points`],
    ['shot', o => o.fg && o.fg[1] >= 8 && o.fg[0] / o.fg[1] < .34, 'ex', "Rough night from the floor. Bad looks, or good looks that did not fall?", o => `${o.fg[0]} for ${o.fg[1]}`],
    ['def', o => o.gave, 'pro', "They scored whenever they needed to. Where did the defense break down?", o => `Final ${o.sc}`]]
};
// what the answer to a pointed question opens up next
const NEXT = { provocative: ['hot', 'That is going to be on their wall by morning. Is that what you want?'], deflect: ['hot', 'So none of this is on you?'], execute: ['pro', 'Have you said that to your teammates directly?'], dismissive: ['hot', 'People will read that as nerves. Are they wrong?'], own: ['kind', 'Your teammates say you are hard on yourself. Is that fair?'], credit: ['local', 'Who deserves more attention than they are getting?'] };
function facts(o = {}) { const s = S(), t = s.path ? null : s.teams[s.team], L = s.path ? (s.gl || []).map(g => g.w) : []; let sk = t?.sk || 0; if (s.path) for (const w of [...L].reverse()) { if (!sk || (w ? sk > 0 : sk < 0)) sk += w ? 1 : -1; else break; } const id = TEAMS.find(q => q.name === o.n)?.id; return { sk, inj: x().life.inj?.n, first: !s.career.g, ex: !s.path && id !== undefined && s.me.ex === id, lost: pr().beat?.[o.n] === 1, po: !!s.po, F: form(), rv: s.path ? null : RV.facts(o.n), vow: pr().said.some(c => c.k === 'title' && c.s === s.season), ...o }; }
export function due(kind, o) { if (!x().set.press) return; pr().due = { kind, o, step: 0, asked: [] }; emit(EV.press, { kind }); }
on(EV.result, d => { // major nights always have a press conference; ordinary ones sometimes
  if (!C.isP() || !S().x) return; const s = S(), n = d.o?.name || TEAMS[d.opp]?.name, m = d.m, claim = pr().said.find(c => c.k === 'win' && c.o === n && !c.d); if (claim) { claim.d = d.r.win ? 1 : -1; } const big = d.po || d.big || d.riv || s.career.g === 1 || m.pts >= C.goal(0)[1] * 1.6 || m.ej; pr().due = null; if (big || rnd() < B.press.every) due(d.r.win ? 'won' : 'lost', { n, p: m.pts, a: m.ast, sc: d.r.score.join('-'), close: Math.abs(d.r.score[0] - d.r.score[1]) <= 3, high: !!s.me.hh, ej: m.ej || 0, off: !d.r.sim && (d.r.share0 ?? 1) < .62, fg: [m.fgm || 0, m.fga || 0], gave: d.r.score[1] - d.r.score[0] >= 10, out: !d.r.win && !!(d.path ? d.big : d.out?.some(l => /season ends/.test(l[1]))) });
  const M = pr().beat ??= {}; if (n) { delete M[n]; M[n] = d.r.win ? 0 : 1; const k = Object.keys(M); if (k.length > 30) delete M[k[0]]; }
});
export function preview(n, big) { const s = S(), k = `${s.season}.${s.week}.${s.path?.wk ?? ''}.${s.path?.tour?.r ?? ''}.${s.po?.round ?? ''}`; if (!big || !x().set.press || pr().pk === k) return false; if (pr().due?.kind !== 'pre' || pr().due.k !== k) { due('pre', { n }); pr().due.k = k; } return true; }
export function question() { // a follow-up on something you said before beats a fresh question
  const D = pr().due; if (!D) return null; if (D.q) return D.q; const F = facts(D.o), vow = D.kind === 'lost' && F.out && pr().said.find(c => c.k === 'title' && c.s === S().season && !c.done); const old = pr().said.filter(c => !D.asked.includes(c.id)).find(c => D.kind === 'pre' ? c.o === D.o.n && c.k !== 'win' : c.d && !c.done && c.o === D.o.n); let q;
  if (vow) { vow.done = 1; q = { w: 'nat', t: 'You said this was a championship team. The season just ended. What do you say now?' }; }
  else if (D.next) { q = { w: D.next[0], t: D.next[1] }; D.next = null; }
  else if (old && D.step === 0) { D.asked.push(old.id); old.done = 1; q = { w: old.k === 'win' ? 'hot' : 'nat', t: old.k === 'win' ? D.kind === 'won' ? 'You told us you would win this one, and you did. Do you want to say it again?' : 'You told us you were going to win this game. You did not. What happened?' : 'Last time, you had something to say about this team. Do you still stand by it?', f: old.k === 'win' ? '' : `"${old.t}"` }; }
  else if (CTX[D.kind].some(c => !D.asked.includes(c[0]) && !(pr().ctx || []).includes(D.kind + c[0]) && c[1](F))) { const c = CTX[D.kind].find(c => !D.asked.includes(c[0]) && !(pr().ctx || []).includes(D.kind + c[0]) && c[1](F)); D.asked.push(c[0]); pr().ctx = [D.kind + c[0], ...(pr().ctx || [])].slice(0, 2); q = { w: c[2], t: c[3], f: c[4]?.(F), k: c[0] }; }
  else { const L = shuffle(Q[D.kind].filter(a => !D.asked.includes(a[1]) && !D.asked.includes(a[0]) && !(pr().last || []).includes(D.kind + a[1]))), a = L[0] || pick(Q[D.kind]); D.asked.push(a[0], a[1]); pr().last = [D.kind + a[1], ...(pr().last || [])].slice(0, 10); q = { w: a[0], t: a[1], f: a[2]?.(D.o) }; } return D.q = q;
}
export const answers = () => { const D = pr().due, k = Object.keys(ANS[D.kind]); D.opts ??= shuffle(k).slice(0, 5); return D.opts.map(a => [a, ...ANS[D.kind][a]]); };
export function say(tone) {
  const s = S(), X = x(), D = pr().due, a = ANS[D.kind][tone], half = D.q.w === 'hot' && ['dismissive', 'deflect'].includes(tone) ? 1.5 : 1, out = []; for (const k in a[2]) { const d = k in X.life ? a[2][k] * half : Math.round(charm(a[2][k] * half) * 10) / 10, b = k in X.rep ? X.rep : k in X.life ? X.life : X.rel; b[k] = cap(b[k] + d); out.push(`${{ media: 'Media reputation', pro: 'Professional reputation', pop: 'Popularity', sent: 'Fan sentiment', conf: 'Confidence', morale: 'Morale', mates: 'Teammates', coach: 'Coach', family: 'Family', brand: 'Brand image' }[k]} ${d > 0 ? 'up' : 'down'}`); } const t = TEAMS.find(t => t.name === D.o.n); if (a[3] && t && s.team >= 0) { s.heat[t.id] = cap((s.heat[t.id] || 0) + a[3]); out.push(`Rivalry with the ${t.name} up`); }
  if (D.q.k === 'rival') { const t = RV.said(tone); if (t) out.push(t); } if (D.q.k === 'goal' && ['confident', 'provocative'].includes(tone)) pr().said.unshift({ id: (pr().n = (pr().n || 0) + 1), k: 'title', t: a[1], o: '', s: s.season }); if (D.step === 0 && NEXT[tone]) D.next = NEXT[tone];
  if (a[4]) { pr().said.unshift({ id: (pr().n = (pr().n || 0) + 1), k: a[4], t: a[1], o: D.o.n, s: s.season }); pr().said.length = Math.min(pr().said.length, B.press.memory); } pr().log.unshift({ s: s.season, w: DESK[D.q.w].n, q: D.q.t, a: a[1] }); pr().log.length = Math.min(pr().log.length, B.press.memory); D.step++; D.q = null; D.opts = null; const more = D.step < 2; if (!more) { if (D.kind === 'pre') pr().pk = D.k; pr().due = null; why('Press conference', out.join(', ')); } C.save(); return { more, t: out.join(', ') || 'The room moves on' };
}
export const skip = () => { const D = pr().due; if (D?.kind === 'pre') pr().pk = D.k; pr().due = null; C.save(); };
