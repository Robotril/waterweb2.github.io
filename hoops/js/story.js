// Between games: which scene plays when, what people say in it, the press room and the locker room where you change your look.
import { say } from './speak.js';
import { $, esc, cfg, rnd, pick, clamp, shuffle, sfx, setMode, getMode } from './core.js';
import * as D from './data.js';
import * as C from './league.js';
import { x, apply, form } from './life.js';
import * as M from './media.js';
import { cine } from './cine.js';
import { locker, studioActs, setup as studioSetup } from './creator.js';
import { FilmRoom, Gym, Dinner, Recovery, Truck, Office } from './dayscenes.js';
import { Tunnel, Bus, Concourse, HalfTalk, Party, Press, Interview, suitLook, walkLook } from './scenes.js';
let H, extra = {}; export const setup = h => { H = h; studioSetup(h); };
const last = n => String(n).split(' ').pop(), short = n => { const a = String(n).split(' '); return a.length > 1 ? `${a[0][0]}. ${a.at(-1)}` : n; };
const spare = k => extra[k + C.S.id] ??= D.makeLook(); // the same made-up staff member all session
const on = () => cfg.scenes && C.S && (C.isP() || C.isC());

// ---------- who is in the room ----------
const myVoice = () => say.me = C.S.me?.look?.voice || 0;
function cast(squad) {
  myVoice();  const t = H.myT(), P = C.isP(), ps = squad || (C.S.team >= 0 ? C.lineup(C.S.team) : []), mates = ps.filter(p => !p.me).map(p => ({ ...D.geared(p, t.c2), c1: t.c1, c2: t.c2, name: p.name })); while (mates.length < 5) mates.push({ ...D.makeLook(), name: D.NAME(), c1: t.c1, c2: t.c2 });
  const star = P ? { ...H.myLook(), name: C.S.me.name } : mates.shift(), boss = C.S.team >= 0 && C.S.teams[C.S.team].coach?.look || spare('boss');
  return { team: t, look: star, name: star.name, mates, coach: P ? boss : { ...C.S.me.look }, walk: walkLook(P ? star : C.S.me.look, t, !P), second: spare('second') };
}

// ---------- before a game ----------
const fresh = (k, L) => { const s = C.S.scenes ??= { n: 0 }, u = (s.used ??= {})[k] ??= [], t = pick(L.filter(q => !u.includes(L.indexOf(q))).length ? L.filter(q => !u.includes(L.indexOf(q))) : L); u.unshift(L.indexOf(t)); u.length = Math.min(u.length, Math.ceil(L.length * .6)); return t; }; // the same words stay away for a while
const YES = 'Ha! All right, that is what I am talking about.', OK = 'Yeah. Okay. I needed that.';
const TUN = [{ id: 'joke', t: 'Crack a joke', d: 'Morale up', say: 'I have been ready since breakfast.', back: YES, fx: { morale: 3 } }, { id: 'close', t: 'Get on the same page', d: 'Teammates up', say: 'Stay close to me early. We will find our rhythm.', back: OK, fx: { mates: 3 } }, { id: 'calm', t: 'Calm them down', d: 'Teammates and morale up a little', say: 'Just breathe. We have done this a thousand times.', back: OK, fx: { mates: 1.5, morale: 1.5 } }, { id: 'fire', t: 'Fire them up', d: 'Confidence up', say: "Come on. Let's go take it.", back: YES, fx: { conf: 4 } }];
const BUS = {
  plan: { t: 'Talk strategy', d: 'Your team plays better together tonight', go: () => [{ a: 0, w: 'You', t: 'When they trap me, cut behind it. Every time.' }, { a: 1, w: null, t: 'I will be there. Make them pay twice and they will stop.' }] },
  music: { t: 'Listen to music', d: 'Rest up and lift your mood', go: s => { s.vibe = 1; return [{ a: 0, w: 'You', t: 'Headphones on. Wake me when we get there.' }, { t: 'Rain on the roof, bass in your ears', d: 3 }]; } },
  tape: { t: 'Review game tape', d: 'A slightly bigger shot window tonight', go: () => [{ a: 1, w: null, t: 'See how they drop on every screen? That jumper is yours all night.' }, { a: 0, w: 'You', t: 'Then I am taking it all night.' }] }
};
export function before(o, go) { // o: { big, home, name, squad }. go receives small bonuses for the game
  if (!on()) return go({}); const s = C.S, sc = s.scenes ??= { n: 0 }; let k = o.kind || (o.big || !sc.n ? 'tunnel' : o.home ? rnd() < .4 ? 'hall' : '' : rnd() < .5 ? 'bus' : ''); if (!o.big && !o.kind && k === sc.last) k = ''; sc.last = k; if (!k) return go({}); sc.n++; C.save(); const c = cast(o.squad), mate = short(c.mates[0].name), me = short(C.S.me.name);
  if (k === 'tunnel') { let S1; const F = form(), rel = x().rel.mates, t = F?.debut ? 'First one is always the hardest. After that, it is just hoops.' : rel < 36 ? 'Look, we are still figuring each other out. But if you are open, I will find you.' : rel > 72 && rnd() < .5 ? 'You and me, same as always. Let\'s eat.' : fresh('tun', ['Hey, you hear that crowd? Oh, this is going to be fun.', 'I could not even sleep last night. You good?', 'Okay, okay. Look at this place. It is packed.', 'They have been talking all week. Let\'s go quiet them down.', 'Just play your game tonight. I got your back.']);
    cine(() => { S1 = new Tunnel(c); S1.hold = C.isP(); return S1; }, { title: o.big ? o.title || 'Big game tunnel' : 'Tunnel walk', lines: [{ t: 'Crowd roaring in the distance', d: 3 }, { a: 1, w: mate, t }, ...(C.isP() ? [] : [{ t: 'The lights hit as you reach the floor', d: 3 }])], choices: C.isP() ? shuffle(TUN).map(q => ({ id: q.id, t: q.t, d: q.d, say: [{ w: 'You', t: q.say }, { w: 'You', t: q.back }], go: () => { apply(q.fx, 'Tunnel talk'); return [{ a: 0, w: me, t: q.say }, { a: 1, w: mate, t: q.back }, { t: 'The lights hit as you reach the floor', d: 3, f: s => s.hold = 0 }]; } })) : null, done: () => { C.save(); go({}); } }); }
  if (k === 'hall') cine(() => new Concourse(c), { title: 'Arena concourse, before the game', lines: [{ t: 'Doors are open. The building is filling up', d: 4 }, { a: 1, w: 'Fan', t: pick(['No way, it is really you! Go get that win tonight.', 'My whole section is wearing your colors!', 'Can you sign this? My kid is going to lose it.']) }, { a: 0, w: me, t: pick(['Get loud in the fourth. We hear you.', 'Appreciate you. See you out there.', 'Enjoy it. We are going to give you a show.']) }], done: () => { s.fans += 15; C.save(); go({}); } });
  if (k === 'bus') { const fix = L => L.map(l => ({ ...l, w: l.w === 'You' ? me : l.w === null ? mate : l.w })); cine(() => new Bus(c), { title: 'Team bus, road trip', lines: [{ a: 1, w: mate, t: pick(['Long ride. What are you doing with it?', 'Two hours on this bus. How are you getting ready?']) }], choices: Object.entries(BUS).map(([id, b]) => ({ id, t: b.t, d: b.d, go: q => fix(b.go(q)) })), done: id => { if (id === 'plan') { apply({ mates: 2 }, 'Talked strategy on the bus'); go({ chem: 8 }); } else if (id === 'music') { apply({ morale: 2, tired: -4 }, 'Rested on the bus'); go({}); } else if (id === 'tape') go({ edge: .03 }); else go({}); C.save(); } }); }
}

// ---------- what you do with your day ----------
// [who, words]: 0 you, 1 the other person in the scene, 'Coach' is heard but not seen
const DAY = {
  film: ['Film session', [[[1, 'Watch the weak side here. What do you see?'], [0, 'There. Every time. The help is late from the corner.'], [1, 'That is what I wanted you to notice. Now go use it.']], [[0, 'Run that one back. I want to see their feet.'], [1, 'Look at the hips. They always go left when they are tired.'], [0, 'Okay. I know what they want to take away now.']], [[1, 'Look at the hips. They always go left when they are tired.'], [0, 'There. Every time. The help is late from the corner.'], [1, 'That is what I wanted you to notice. Now go use it.']]]],
  work: ['Extra reps', [[[1, 'You are here early. Again. Let me rebound for you.'], [0, 'Nobody leaves until I make ten in a row.'], [1, 'That is seven straight. Do not even look at me.']], [[0, 'Same spot. Same shot. Until it is boring.'], [1, 'You missed one! I am telling everybody.'], [0, 'One more. Always one more.']], [['Coach', 'I saw the light on in the gym. Good.'], [0, 'Nobody leaves until I make ten in a row.'], ['Coach', 'Feet first. The shot takes care of itself.']]]],
  mates: ['Team dinner', [[[1, 'So the coach walks in, and I am still in the ice tub.'], [0, 'Order whatever you want. Tonight is on me.']], [[1, 'We should do this more. We play better when we eat together.'], [0, 'I would not want to do this with anybody else.']], [[1, 'Next time you are open in the corner, I am finding you. I promise.'], [0, 'Order whatever you want. Tonight is on me.']]]],
  rest: ['Recovery day', [[[0, 'Ice, stretch, sleep. That is the whole plan.'], ['Coach', 'Go home. Rest is part of the job.']], [[0, 'My legs already feel better just sitting here.']], [['Coach', 'Go home. Rest is part of the job.'], [0, 'My legs already feel better just sitting here.']]]],
  clinic: ["Kids' clinic", [[[0, 'Bend your knees, follow through, and do not be scared to miss.']], [[0, 'Same spot. Same shot. Until it is boring.'], [0, 'Bend your knees, follow through, and do not be scared to miss.']]]],
  smoothie: ['Smoothie truck', [[]]],
  workout: ['Private workout', [[['Coach', 'Show me what you do when you are tired. That is what I am here to see.'], [0, 'One more. Always one more.']], [['Coach', 'Feet first. The shot takes care of itself.'], [0, 'Same spot. Same shot. Until it is boring.']]]],
  office: ['Team interview', [[[1, 'We need to talk about your future. We like you a lot.']]]]
}, SET = { film: FilmRoom, work: Gym, mates: Dinner, rest: Recovery, clinic: class extends Gym { constructor(o) { super(o, 1); } }, smoothie: Truck, workout: Gym, office: Office };
export function activity(k, res, go, { host = null, team = null } = {}) { // the short scene for something you chose to do. res is what came of it. With cutscenes off it goes straight to the result
  const D = DAY[k]; if (!on() || !D) return go(); const c = cast(C.S.path && !['workout', 'office'].includes(k) && C.S.path.mates ? [...C.S.path.mates] : 0); if (team) c.team = team; const me = short(C.S.me.name), who = k === 'film' || k === 'office' ? 'Coach' : short(c.mates[0].name), L = D[1], n = fresh('day-' + k, L.map((_, i) => i));
  cine(() => new SET[k](c), { title: D[0], host, lines: [...L[n].map(([a, t]) => ({ a: a === 'Coach' ? -1 : a, w: a === 0 ? me : a === 1 ? who : 'Coach', t })), { t: res || 'Done', d: k === 'smoothie' ? 5 : 2.6 }], done: go });
}

// ---------- during and after ----------
const HALF = { up: ['We have them where we want them. Same energy, second half.', 'They will make a run. When it comes, nobody hangs their head.'], down: ['We need to lock down the perimeter. No easy looks.', 'Play for each other in the second half. That is how we get back.'], even: ['This is a one-possession game. Win the little things.', 'Whoever wants it more takes it. That is us.'] };
export function during(m, big) { // the coach at half-time. Coaches pick the message themselves
  if (!on() || !m) return; m.onTalk = go => { if ((m.speed || 1) > 2 || !big && rnd() < .5) return go(); const c = cast(), d = m.score[0] - m.score[1], L = HALF[d > 3 ? 'up' : d < -3 ? 'down' : 'even'], K = C.isC(), S = t => [{ a: 0, w: 'Coach', t }];
    cine(() => new HalfTalk(c), { title: 'Locker room, half-time', host: m, lines: K ? [{ t: 'The room goes quiet and looks at you', d: 2.6 }] : L.map(t => ({ a: 0, w: 'Coach', t })), choices: K ? [{ id: 'press', t: 'Turn up the pressure', d: 'Defense switches to pressure', go: () => S('No easy looks. Pick them up the second they cross half court.') }, { id: 'rim', t: 'Attack the rim', d: 'Offense switches to the rim', go: () => S('They cannot stay in front of us. Get downhill, every trip.') }, { id: 'move', t: 'Move the ball', d: 'Offense switches to ball movement', go: () => S('Three passes before a shot. Trust each other.') }] : null, done: id => { if (id === 'press') m.dtac[0] = 'press'; if (id === 'rim' || id === 'move') m.tac[0] = id; m.buff[0] = Math.max(m.buff[0], .1); go(); } }); };
}
// On the floor after the buzzer: two questions from the sideline, and you pick every answer. ok says when a question fits the night you just had
const ASK = [
  [r => r.first, 'First game in front of this crowd. How did that feel?'], [r => r.win && r.close, 'That came right down to the end. What was going through your mind?'], [r => r.win && r.ast >= 5, 'You found everybody tonight. What makes this group click?'], [r => r.win && r.star, 'What a night for you. When did you know you had it going?'], [r => r.win && r.work >= 8, 'You were all over the floor tonight. Where does that energy come from?'],
  [r => r.win, 'What was the difference tonight?'], [r => r.win && !r.close, 'Walk us through that second half.'], [r => r.win && r.good, 'You looked locked in from the start. What did you see?'], [r => !r.win, 'Tough way to end it. What got away from you out there?'], [r => !r.win, 'You gave them everything tonight. How hard is this one to take?']];
const ASK2 = [[() => 1, 'Anything for the fans watching at home?'], [() => 1, 'What comes next for this group?'], [r => r.win && r.star, 'What do you want to say to everybody who had doubts about you?'], [r => r.win, 'Last one, and I will let you go. What is your message to this city?']];
const SAY = { // [button, what it does, the words, effects]
  won: [['Thank the crowd', 'Fans up', 'We had to dig deep. The crowd brought the energy when we needed it most.', { sent: 3 }], ['Praise the team', 'Teammates up', 'We trusted each other. That is the whole story.', { mates: 3 }], ['Credit the game plan', 'Coach up', 'We stuck to the game plan and the shots fell.', { coach: 3 }], ['Talk tough', 'Popularity up', 'They made it hard. We made it harder.', { pop: 2, brand: 1 }], ['Share the credit', 'Teammates and media up', 'I just kept shooting, and they kept finding me.', { mates: 2, media: 1 }], ['Talk defense', 'Coach and respect up', 'We got stops when it counted. That is the game.', { coach: 2, pro: 1 }], ['Enjoy it', 'Morale and popularity up', 'Honestly? I was just having fun out there.', { morale: 3, pop: 1 }], ['Brag a little', 'Popularity and brand up, media down', 'They gave me space, so I took it.', { pop: 2, brand: 2, media: -1 }], ['Show how much it took', 'Fans up', 'My legs are gone. I left it all out there.', { sent: 2, pro: 1 }], ['Sound certain', 'Confidence up', 'I never thought we were losing that one.', { conf: 4 }]],
  lost: [['Put the team first', 'Teammates and media up', 'My numbers do not matter. We lost.', { mates: 2, media: 2 }], ['Be proud of the fight', 'Fans and morale up', 'We fought all the way. It just was not enough.', { sent: 2, morale: 2 }], ['Wish it had gone the other way', 'Teammates and fans up', 'I would trade every point for the win.', { mates: 2, sent: 1 }], ['Take the blame', 'Teammates up, morale down', 'That one is on me. I have to be better.', { mates: 3, media: 1, morale: -1 }], ['Credit the other team', 'Media and respect up', "They were better tonight. We'll learn from it.", { media: 2, pro: 1 }], ['Promise a rematch', 'Confidence up', "We'll see them again, and it'll look different.", { conf: 3, pop: 1 }]]
};
const SAY2 = {
  won: [['Tell them to stay tuned', 'Fans up', 'Stay with us. We are just getting started.', { sent: 2, pop: 1 }], ['Back to work', 'Respect up', 'Sleep, film, and do it again.', { pro: 2, coach: 1 }], ['Wave to home', 'Family up', 'Tell my mom I said hi.', { family: 5, pop: 1 }], ['Thank everyone who stayed', 'Fans up', 'To everybody who stayed to the end, we love you.', { sent: 3 }], ['Shout out the bench', 'Teammates up', 'Shout out to the bench. They won us some minutes tonight.', { mates: 3 }], ['Answer the doubters', 'Popularity and brand up', 'Keep doubting us. Please. It helps.', { pop: 2, brand: 2, media: -1 }], ['Look ahead', 'Coach and respect up', 'The next one. That is all I am thinking about.', { coach: 2, pro: 1 }], ['Dedicate it to the coach', 'Coach up', 'Coach believed in me when it was quiet. This one is for Coach.', { coach: 4 }], ['Speak to the kids', 'Fans and brand up', 'To the kids watching, keep working. I was you.', { sent: 2, brand: 2 }]],
  lost: [['Ask them to keep believing', 'Fans up', 'Do not give up on us. We will be back.', { sent: 3 }], ['Look ahead', 'Coach and respect up', 'The next one. That is all I am thinking about.', { coach: 2, pro: 1 }], ['Speak to the kids', 'Fans and brand up', 'To the kids watching, keep working. I was you.', { sent: 2, brand: 2 }], ['Back to work', 'Respect up', 'Sleep, film, and do it again.', { pro: 2, coach: 1 }]]
};
const said = new Map(); let turn = 0; const four = L => shuffle(L).sort((a, b) => (said.get(a[2]) || 0) - (said.get(b[2]) || 0)).slice(0, 4); // answers you have not been offered lately come first
export function interview(c, m, me, r, next) {
  const n = short(me.name || C.S.me.name), w = r.win ? 'won' : 'lost', G = C.goal(0)[1], R = { win: r.win, close: Math.abs(r.score[0] - r.score[1]) <= 4, first: C.S.career.g === 0, ast: me.ast, star: me.pts >= G * 1.3, good: me.pts >= G * .8, work: me.reb + (me.stl + me.blk) * 2 }, fit = L => L.filter(q => q[0](R)).map(q => q[1]), one = L => { const F = fit(L), sharp = F.slice(0, 1); return rnd() < .5 && L === ASK ? sharp[0] : fresh(L === ASK ? 'a1' : 'a2', F); };
  const picks = (L, more) => four(L[w]).map(([t, d, words, fx], i) => { said.set(words, ++turn); return { id: String(i), t, d, say: [{ w: n, t: words }], go: () => { apply(fx, 'On-court interview'); return [{ a: 0, w: n, t: words }, ...(more ? [{ a: 1, w: 'Sideline', t: q2 }] : [])]; }, next: more ? () => picks(SAY2, 0) : null }; }), q2 = one(ASK2), P = picks(SAY, 1);
  say.load('side', 'me' + say.me); cine(() => new Interview({ ...c, match: m }), { title: '', host: m, lower: ['Post-game interview', `${n}: ${me.pts} pts, ${me.ast} ast, ${me.reb} reb`], lines: [{ a: 1, w: 'Sideline', t: one(ASK) }], choices: P, done: () => { C.save(); next(); } });
}
export function after(m, r, big, next, kind) { // an interview on the floor, or a party in the locker room if it was a big win. A strong game in a loss gets the microphone too
  const me = r.box.find(p => p.me && p.tm === 0); if (!on() || r.sim || !m || me?.ej || (me?.pf || 0) >= 6 && !r.win) return next(); const c = cast();
  if (r.win && (kind === 'party' || !kind && big && (!me || rnd() < .4))) return cine(() => new Party(c), { title: 'Locker room, after the win', lines: [{ t: 'Somebody turned the speaker all the way up', d: 3 }, { a: 1, w: short(c.mates[0].name), t: pick(['That is how you finish a game!', 'Nobody sits down tonight!', 'Put that one on the wall!']) }, { a: 0, w: short(c.name), t: pick(['Enjoy this one. We earned it.', 'All of us did that. All of us.']) }], done: next });
  if (!me || !kind && (r.win ? !big && rnd() < (me.pts >= C.goal(0)[1] * .7 ? .12 : .5) : me.pts < C.goal(0)[1] || rnd() < .4)) return next(); interview(c, m, me, r, next);
}

// ---------- the press room ----------
let tm = 0; const champ = () => ['parade', 'awards'].includes(C.S.phase);
let quiet = 0; const room = () => { const g = getMode(); if (g instanceof Press) return g; const c = cast(); return setMode(new Press({ ...c, champ: champ() })) || getMode(); };
export function press(res = '') {
  clearTimeout(tm); const d = x().press.due; if (!d) return H.hub(); const q = M.question(), w = M.DESK[q.w], s = room(); s.ask(); s.talk = -1; myVoice(); say.load('me' + say.me); clearTimeout(quiet); quiet = setTimeout(() => say.auto(q.t), 350);
  H.show(`<h2>${champ() ? 'Championship press conference' : d.kind === 'pre' ? 'Pre-game press conference' : 'Post-game press conference'}</h2>${res ? `<p>${esc(res)}.</p>` : ''}<section class="card" style="--c:#2f7f86;--k:#f2efe9"><span>${w.n}, ${w.k}</span><h3 class="q">"${esc(q.t)}"</h3>${q.f ? `<small class="fact">${esc(q.f)}</small>` : ''}</section><nav>${M.answers().map(a => H.btn('pressa', `${a[1]}<small>"${esc(a[2])}"</small>`, a[0])).join('')}</nav>${H.btn('pressskip', 'Leave the room', '', 'pill')}`);
}
export function answer(k) { // say it out loud, up close, then the next hand goes up
  const text = M.answers().find(a => a[0] === k)[2], tone = k, r = M.say(k), s = room(); s.cast[0].mood = ['humorous', 'confident', 'credit'].includes(tone) || champ() ? 1 : ['provocative', 'deflect', 'execute', 'dismissive', 'own'].includes(tone) ? 2 : 0; s.say(); sfx.click(); clearTimeout(quiet); const len = say.auto(text);
  const next = () => { clearTimeout(tm); say.stop(); if (getMode() !== s) return; s.cast[0].mood = champ() ? 1 : 0; s.talk = -1; if (r.more) press(r.t); else { H.note(r.t); H.hub(); } };
  H.show(`<p class="lab">Press conference</p><p class="subt" aria-live="polite"><b>${esc(short(C.S.me.name))}:</b> "${esc(text)}"</p>${H.btn('pressn', 'Continue', '', 'pill')}`, { low: 1 }); H.acts.pressn = next; clearTimeout(tm); tm = setTimeout(next, len ? len * 1000 + 700 : cfg.scenes ? Math.max(2600, 1300 + text.length * 48) : 300);
}

// The locker room customizer lives in creator.js
export const lockerActs = { locker: () => locker(), ...studioActs };
