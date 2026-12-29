// Between games: which scene plays when, what people say in it, the press room and the locker room where you change your look.
import { say } from './speak.js';
import { $, esc, cfg, rnd, pick, clamp, sfx, setMode, getMode } from './core.js';
import * as D from './data.js';
import * as C from './league.js';
import { x, apply } from './life.js';
import * as M from './media.js';
import { cine } from './cine.js';
import { locker, studioActs, setup as studioSetup } from './creator.js';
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
  return { team: t, look: star, name: star.name, mates, coach: P ? boss : { ...C.S.me.look }, walk: P ? walkLook(star, t) : suitLook(C.S.me.look, t.c1), second: spare('second') };
}

// ---------- before a game ----------
const BUS = {
  plan: { t: 'Talk strategy', d: 'Your team plays better together tonight', go: () => [{ a: 0, w: 'You', t: 'When they trap me, cut behind it. Every time.' }, { a: 1, w: null, t: 'I will be there. Make them pay twice and they will stop.' }] },
  music: { t: 'Listen to music', d: 'Rest up and lift your mood', go: s => { s.vibe = 1; return [{ a: 0, w: 'You', t: 'Headphones on. Wake me when we get there.' }, { t: 'Rain on the roof, bass in your ears', d: 3 }]; } },
  tape: { t: 'Review game tape', d: 'A slightly bigger shot window tonight', go: () => [{ a: 1, w: null, t: 'See how they drop on every screen? That jumper is yours all night.' }, { a: 0, w: 'You', t: 'Then I am taking it all night.' }] }
};
export function before(o, go) { // o: { big, home, name, squad }. go receives small bonuses for the game
  if (!on()) return go({}); const s = C.S, sc = s.scenes ??= { n: 0 }; let k = o.kind || (o.big || !sc.n ? 'tunnel' : o.home ? rnd() < .4 ? 'hall' : '' : rnd() < .5 ? 'bus' : ''); if (!o.big && !o.kind && k === sc.last) k = ''; sc.last = k; if (!k) return go({}); sc.n++; C.save(); const c = cast(o.squad), mate = short(c.mates[0].name), me = short(C.S.me.name);
  if (k === 'tunnel') cine(() => new Tunnel(c), { title: o.big ? o.title || 'Big game tunnel' : 'Tunnel walk', lines: [{ t: 'Crowd roaring in the distance', d: 3 }, { a: 1, w: mate, t: pick(['We have been waiting on this one.', 'Forty eyes on us and they all look scared.', 'You ready? Because I am ready.']) }, { t: 'The lights hit as you reach the floor', d: 3 }], done: () => go({}) });
  if (k === 'hall') cine(() => new Concourse(c), { title: 'Arena concourse, before the game', lines: [{ t: 'Doors are open. The building is filling up', d: 4 }, { a: 1, w: 'Fan', t: pick(['No way, it is really you! Go get that win tonight.', 'My whole section is wearing your colors!', 'Can you sign this? My kid is going to lose it.']) }, { a: 0, w: me, t: pick(['Get loud in the fourth. We hear you.', 'Appreciate you. See you out there.', 'Enjoy it. We are going to give you a show.']) }], done: () => { s.fans += 15; C.save(); go({}); } });
  if (k === 'bus') { const fix = L => L.map(l => ({ ...l, w: l.w === 'You' ? me : l.w === null ? mate : l.w })); cine(() => new Bus(c), { title: 'Team bus, road trip', lines: [{ a: 1, w: mate, t: pick(['Long ride. What are you doing with it?', 'Two hours in the rain. How are you getting ready?']) }], choices: Object.entries(BUS).map(([id, b]) => ({ id, t: b.t, d: b.d, go: q => fix(b.go(q)) })), done: id => { if (id === 'plan') { apply({ mates: 2 }, 'Talked strategy on the bus'); go({ chem: 8 }); } else if (id === 'music') { apply({ morale: 2, tired: -4 }, 'Rested on the bus'); go({}); } else if (id === 'tape') go({ edge: .03 }); else go({}); C.save(); } }); }
}

// ---------- during and after ----------
const HALF = { up: ['We have them where we want them. Same energy, second half.', 'They will make a run. When it comes, nobody hangs their head.'], down: ['We need to lock down the perimeter. No easy looks.', 'Play for each other in the second half. That is how we get back.'], even: ['This is a one-possession game. Win the little things.', 'Whoever wants it more takes it. That is us.'] };
export function during(m, big) { // the coach at half-time. Coaches pick the message themselves
  if (!on() || !m) return; m.onTalk = go => { if ((m.speed || 1) > 2 || !big && rnd() < .5) return go(); const c = cast(), d = m.score[0] - m.score[1], L = HALF[d > 3 ? 'up' : d < -3 ? 'down' : 'even'], K = C.isC(), S = t => [{ a: 0, w: 'Coach', t }];
    cine(() => new HalfTalk(c), { title: 'Locker room, half-time', host: m, lines: K ? [{ t: 'The room goes quiet and looks at you', d: 2.6 }] : L.map(t => ({ a: 0, w: 'Coach', t })), choices: K ? [{ id: 'press', t: 'Turn up the pressure', d: 'Defense switches to pressure', go: () => S('No easy looks. Pick them up the second they cross half court.') }, { id: 'rim', t: 'Attack the rim', d: 'Offense switches to the rim', go: () => S('They cannot stay in front of us. Get downhill, every trip.') }, { id: 'move', t: 'Move the ball', d: 'Offense switches to ball movement', go: () => S('Three passes before a shot. Trust each other.') }] : null, done: id => { if (id === 'press') m.dtac[0] = 'press'; if (id === 'rim' || id === 'move') m.tac[0] = id; m.buff[0] = Math.max(m.buff[0], .1); go(); } }); };
}
const ASK = ['What was the difference tonight?', 'Walk us through that second half.', 'You looked locked in from the start. What did you see?'], SAY = ['We had to dig deep. The crowd brought the energy when we needed it most.', 'We trusted each other. That is the whole story.', 'We stuck to the game plan and the shots fell.', 'They made it hard. We made it harder.'], ASK2 = ['Anything for the fans watching at home?', 'What comes next for this group?'], SAY2 = ['Stay with us. We are just getting started.', 'Sleep, film, and do it again.', 'Tell my mom I said hi.'];
export function after(m, r, big, next, kind) { // a win gets an interview on the floor, or a party in the locker room if it was a big one
  const me = r.box.find(p => p.me && p.tm === 0); if (!on() || !r.win || r.sim || !m) return next(); const c = cast();
  if (kind === 'party' || !kind && big && (!me || rnd() < .5)) return cine(() => new Party(c), { title: 'Locker room, after the win', lines: [{ t: 'Somebody turned the speaker all the way up', d: 3 }, { a: 1, w: short(c.mates[0].name), t: pick(['That is how you finish a game!', 'Nobody sits down tonight!', 'Put that one on the wall!']) }, { a: 0, w: short(c.name), t: pick(['Enjoy this one. We earned it.', 'All of us did that. All of us.']) }], done: next });
  if (!me || !kind && !big && (me.pts < 8 && rnd() < .6 || rnd() < .35)) return next(); const n = short(me.name || C.S.me.name); cine(() => new Interview({ ...c, match: m }), { title: '', host: m, lower: ['Post-game interview', `${n}: ${me.pts} pts, ${me.ast} ast, ${me.reb} reb`], lines: [{ a: 1, w: 'Sideline', t: pick(ASK) }, { a: 0, w: n, t: pick(SAY) }, { a: 1, w: 'Sideline', t: pick(ASK2) }, { a: 0, w: n, t: pick(SAY2) }], done: next });
}

// ---------- the press room ----------
let tm = 0; const champ = () => ['parade', 'awards'].includes(C.S.phase);
let quiet = 0; const room = () => { const g = getMode(); if (g instanceof Press) return g; const c = cast(); return setMode(new Press({ ...c, champ: champ() })) || getMode(); };
export function press(res = '') {
  clearTimeout(tm); const d = x().press.due; if (!d) return H.hub(); const q = M.question(), w = M.DESK[q.w], s = room(); s.ask(); s.talk = -1; myVoice(); say.load('p' + say.me); clearTimeout(quiet); quiet = setTimeout(() => say.auto(q.t), 350);
  H.show(`<h2>${champ() ? 'Championship press conference' : d.kind === 'pre' ? 'Pre-game press conference' : 'Post-game press conference'}</h2>${res ? `<p>${esc(res)}.</p>` : ''}<section class="card" style="--c:#2f7f86;--k:#f2efe9"><span>${w.n}, ${w.k}</span><h3 class="q">"${esc(q.t)}"</h3>${q.f ? `<small class="fact">${esc(q.f)}</small>` : ''}</section><nav>${M.answers().map(a => H.btn('pressa', `${a[1]}<small>"${esc(a[2])}"</small>`, a[0])).join('')}</nav>${H.btn('pressskip', 'Leave the room', '', 'pill')}`);
}
export function answer(k) { // say it out loud, up close, then the next hand goes up
  const text = M.answers().find(a => a[0] === k)[2], tone = k, r = M.say(k), s = room(); s.cast[0].mood = ['humorous', 'confident', 'credit'].includes(tone) || champ() ? 1 : ['provocative', 'deflect', 'execute', 'dismissive', 'own'].includes(tone) ? 2 : 0; s.say(); sfx.click(); clearTimeout(quiet); const len = say.auto(text);
  const next = () => { clearTimeout(tm); say.stop(); if (getMode() !== s) return; s.cast[0].mood = champ() ? 1 : 0; s.talk = -1; if (r.more) press(r.t); else { H.note(r.t); H.hub(); } };
  H.show(`<p class="lab">Press conference</p><p class="subt" aria-live="polite"><b>${esc(short(C.S.me.name))}:</b> "${esc(text)}"</p>${H.btn('pressn', 'Continue', '', 'pill')}`, { low: 1 }); H.acts.pressn = next; clearTimeout(tm); tm = setTimeout(next, len ? len * 1000 + 700 : cfg.scenes ? Math.max(2600, 1300 + text.length * 48) : 300);
}

// The locker room customizer lives in creator.js
export const lockerActs = { locker: () => locker(), ...studioActs };
