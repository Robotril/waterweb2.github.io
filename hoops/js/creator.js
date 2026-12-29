// The player studio: a live 3D model you can turn, with every option changing it on the spot. New players also spend their points here, and the build follows from that.
import { clamp, esc, sfx, getMode, setMode } from './core.js';
import * as D from './data.js';
import * as C from './league.js';
import { LockerRoom, walkLook, suitLook } from './scenes.js';
import { say, VOICES } from './speak.js';
import { icon, headshot } from './ui.js';
const { SKILLS, START, SKEYS, stepCost, capFor, ovr } = D, $ = id => document.getElementById(id);
let H, X = null, tab = 'skills', armed = 0; export const setup = h => { H = h; };
const INKS = [['', 'None'], ['bands', 'Bands'], ['tribal', 'Tribal'], ['sleeve', 'Full sleeve']], FRAMES = [[.92, 'Slim'], [1, 'Athletic'], [1.09, 'Strong']], cap = s => s[0].toUpperCase() + s.slice(1);
const HAIRN = { flat: 'Flat top', buzz: 'Buzz cut', wrap: 'Durag', long: 'Long', curls: 'Curls' };
export const feet = h => { const i = D.inches(h); return `${Math.floor(i / 12)} ft ${i % 12} in`; };
const ALL = [['skills', 'Skills'], ['body', 'Height and body'], ['hair', 'Hair'], ['face', 'Face'], ['jersey', 'Jersey'], ['gear', 'Accessories'], ['shoe', 'Shoes'], ['shot', 'Jump shot'], ['voice', 'Voice'], ['out', 'Off-court']];
const tabs = () => ALL.filter(([k]) => !X.P ? ['hair', 'face', 'out'].includes(k) : X.nw || !['skills', 'shot'].includes(k));
const ZOOM = { hair: 1, face: 1, voice: 1, shoe: -1 }, REACT = { Scoring: 'ice', Creating: 'rock', Defense: 'quiet', Body: 'flex', Mind: 'pump' };
const L = () => X.look, build = () => X.nw ? D.buildOf(X.attr, L().h) : { build: X.build };
export const full = () => { const g = D.geared({ id: 1, look: L(), build: build().build }, X.t.c2); return X.P ? { ...g, c1: X.t.c1, c2: X.t.c2, num: L().num, tname: X.t.name } : { ...L(), num: null }; };
const worn = () => tab === 'out' ? walkLook({ ...full() }, X.t) : X.P ? full() : suitLook(L(), X.t.c1);
function dress(react) { let r = getMode(); if (!(r instanceof LockerRoom)) { setMode(new LockerRoom({ team: X.t, look: worn() })); r = getMode(); } else r.wear(worn()); if (react) r.react(react); r.zoom = ZOOM[tab] || 0; }
export function studio(x, keep) { X = x; if (!keep) armed = 0; if (!tabs().some(q => q[0] === tab)) tab = tabs()[0][0]; if (X.attr) for (const k of SKEYS) X.attr[k] = Math.min(X.attr[k], capFor(k, L().h, L().ws)); draw(keep); }

const left = () => START.pool - D.spent(X.attr);
const head = () => { const b = build(), o = ovr(X.attr), l = left(); return `<b class="ov">${o}</b><div><strong>${b.fresh ? 'Blank slate' : b.nick}</strong><small>${b.fresh ? 'Spend points and your build shows up here' : `${b.build}, ${D.POS[b.build]}${b.trait ? `. ${b.trait}` : ''}`}</small></div><em class="${l < 10 ? 'lo' : ''}"><b>${l}</b> points left</em>`; };
const row = ([k, n, t], g) => { const m = capFor(k, L().h, L().ws); return `<label class="sk"><span>${n}<small>${t}</small></span><b id="sv-${k}">${X.attr[k]}</b><input type="range" min="${START.base}" max="${START.max}" value="${X.attr[k]}" data-k="${k}" data-g="${g}" aria-label="${n}" style="--v:${pct(X.attr[k])};--m:${pct(m)}">${m < START.max ? `<i>Tops out at ${m} at your size</i>` : ''}</label>`; }, pct = v => (v - START.base) / (START.max - START.base) * 100 + '%';
function spend(k, want) { // moves one skill as far as the points and the 75 cap allow; returns why it stopped
  const a = X.attr, m = capFor(k, L().h, L().ws); want = clamp(want, START.base, START.max); let why = ''; if (want < a[k]) { a[k] = want; return ''; } let l = left();
  while (a[k] < want) { if (a[k] >= m) { why = `${D.SKNAME[k]} tops out at ${m} at your size`; break; } const c = stepCost(a[k]); if (c > l) { why = 'Out of points. Take some from another skill'; break; } a[k]++; if (ovr(a) > START.top) { a[k]--; why = `${START.top} overall is the most a rookie can be`; break; } l -= c; } return why;
}
const refresh = () => { $('bhead').innerHTML = head(); for (const e of document.querySelectorAll('.sk input')) { const v = X.attr[e.dataset.k]; if (+e.value !== v) e.value = v; e.style.setProperty('--v', pct(v)); $('sv-' + e.dataset.k).textContent = v; } };

const heads = (k, list, cur) => `<div class="heads">${list.map(([v, n]) => `<button data-a="lk" data-v="${k}:${v}" aria-pressed="${v === cur}">${headshot({ ...full(), band: 0, [k]: v })}<span>${n}</span></button>`).join('')}</div>`;
const pill = (k, v, n, on) => H.btn('lk', n, `${k}:${v}`, 'pill' + (on ? ' on' : '')), sw = (k, list, cur) => `<div class="sw">${[...new Set(list)].map(c => `<button data-a="lk" data-v="${k}:${c}" aria-label="Color ${c}" aria-pressed="${c === cur}" style="background:${c}"></button>`).join('')}</div>`;
const SIZE = D.SIZE, span = () => { const w = D.wing(L()); return `${feet((D.inches(L().h) + w) / 78)}<em>${w ? `${Math.abs(w)} in ${w > 0 ? 'longer' : 'shorter'} than your height` : 'same as your height'}</em>`; };
const sizer = (id, n, v, lo, hi, t, sub) => `<h3>${n}</h3><label class="sk siz"><span><b id="${id}v">${t}</b><small>${sub}</small></span><input type="range" id="${id}" min="${lo}" max="${hi}" value="${v}" aria-label="${n}" style="--v:${(v - lo) / (hi - lo) * 100}%;--m:100%"></label>`;
const BODY = {
  skills: () => `<div class="row">${Object.keys(D.BUILDS).map(b => H.btn('lpre', b, b, 'pill')).join('')}${H.btn('lpre', 'Start from zero', '', 'pill')}</div><p class="idl">Pick a head start or slide your own. Points cost more past 60, and more again past 75.</p>${SKILLS.map(([g, S]) => `<h3>${g}</h3>${S.map(s => row(s, g)).join('')}`).join('')}`,
  body: () => `${X.P ? sizer('lht', 'Height', D.inches(L().h), SIZE.lo, SIZE.hi, feet(L().h), 'Taller reaches more shots. Shorter is quicker.') + sizer('lws', 'Wingspan', D.wing(L()), SIZE.wlo, SIZE.whi, span(), 'Long arms bother shots, block and steal from farther out. Short arms are easier to shoot with.') : ''}<h3>Frame</h3><div class="row">${FRAMES.map(([v, n]) => pill('bulk', v, n, (L().bulk || 1) === v)).join('')}</div><h3>Skin</h3>${sw('skin', D.SKINS, L().skin)}<h3>Tattoos</h3><div class="row">${INKS.map(([k, n]) => pill('tat', k, n, (L().tat || '') === k)).join('')}</div>`,
  hair: () => `<h3>Cut</h3>${heads('style', D.STYLES.map(q => [q, HAIRN[q] || cap(q)]), L().style)}${L().style === 'wrap' ? `<h3>Durag color</h3>${sw('wrap', cols(), L().wrap || X.t.c2)}` : ''}<h3>Color</h3>${sw('hair', [...D.HAIRS, '#e9e6e0', '#22c55e', '#e87fb0'], L().hair)}`,
  face: () => `<h3>Facial hair</h3>${heads('beard', D.BEARDS, L().beard === true ? 1 : L().beard || '')}<h3>Eyes</h3>${sw('eye', D.EYES, L().eye || D.EYES[0])}${X.P ? '' : `<h3>Skin</h3>${sw('skin', D.SKINS, L().skin)}`}`,
  jersey: () => `<h3>Number</h3><div class="row"><label class="num">Jersey number<input id="lnum" inputmode="numeric" maxlength="2" value="${L().num}"></label></div><p>Home is white and away is ${esc(X.t.name)} color. Switch what you wear before any game.</p>`,
  gear: () => { const now = full(), p = (k, n) => `<h3>${n}</h3><div class="row">${pill(k, '', 'Off', !now[k])}</div>${sw(k, cols(), now[k] || '')}`; return `${p('band', 'Headband')}${p('sleeve', 'Arm sleeve')}${p('wrist', 'Wristbands')}${p('tights', 'Leg sleeve')}${p('pads', 'Knee pads')}<h3>Goggles</h3><div class="row">${pill('goggles', '', 'Off', !now.goggles)}${pill('goggles', 1, 'On', now.goggles)}</div>${H.btn('lk', 'Back to my position\'s usual gear', 'reset:1', 'pill')}`; },
  shoe: () => `<h3>Shoe color</h3>${sw('shoe', [...cols(), '#2fb7c9', '#ff9ec2', '#22c55e', '#ffd54a', '#7b2d8b'], L().shoe)}<h3>Sole</h3>${sw('sole', ['#ffffff', '#14181f', X.t.c1, X.t.c2, '#c69a5b'], L().sole || '#ffffff')}${!X.nw && C.S.deals?.shoe ? '<p>Your shoe deal decides the pair you wear in games. These colors are for everywhere else.</p>' : ''}`,
  shot: () => `<h3>Your form</h3><p>${H.jsText(X.js)}</p>${H.btn('lshot', 'Open the jump shot lab<small>Base, release, speed, follow-through. Watch it as you change it</small>', '', 'wide')}`,
  voice: () => `<h3>How you sound</h3><p>This is the voice for your answers in the press room and on the court.</p><nav>${VOICES.map(([n, t], i) => H.btn('lvo', `${n}<small>${t}</small>`, i, 'tile' + ((L().voice || 0) === i ? ' on' : ''))).join('')}</nav>`,
  out: () => `<h3>Walking into the arena</h3><div class="row">${(X.P ? [['warm', 'Team warm-up'], ['suit', 'Suit'], ['street', 'Street clothes']] : [['suit', 'Suit']]).map(([k, n]) => pill('out', k, n, (L().out || (X.P ? 'warm' : 'suit')) === k)).join('')}</div>${L().out === 'street' ? `<h3>Shirt</h3>${sw('outc', cols(), L().outc || '#e9e6e0')}` : ''}<p>You wear this in tunnel walks, on the bus and around the arena.</p>`
};
const cols = () => [X.t.c1, X.t.c2, '#f2efe9', '#14181f', '#c23b2e', '#2f6fd0', '#d9a441'];
function draw(keep, react) {
  dress(react); const sc = document.querySelector('.stu .tb')?.scrollTop || 0, sy = keep && document.querySelector('.stb')?.scrollTop || 0, N = X.nw && X.P;
  H.show(`<div class="stu"><header>${N ? `<div class="bh" id="bhead">${head()}</div>` : `<h2>${esc(X.name)}</h2><p class="idl">${esc(X.sub)}</p>`}</header><div class="mid2"><div class="tb" role="group" aria-label="What to change">${tabs().map(([k, n]) => `<button data-a="ltab" data-v="${k}" class="${k === tab ? 'on' : ''}" aria-pressed="${k === tab}">${icon(k)}<span>${n}</span></button>`).join('')}</div><div class="stb">${BODY[tab]()}</div></div><footer>${[[-1, 'left'], [1, 'right']].map(([d, n]) => `<button data-a="lturn" data-v="${d}" class="pill ic" aria-label="Turn ${n}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" style="${d < 0 ? 'transform:scaleX(-1)' : ''}" aria-hidden="true"><path d="M5 14a8 8 0 1 1 5 6M10 20l5 1m-5-1l2-5"/></svg></button>`).join('')}${X.nw ? H.btn('lrand', 'Shuffle look', '', 'pill') : ''}${H.btn('ldone', X.done, '', 'hero')}</footer></div>`, { back: X.back, keep, studio: 1 }); H.accent?.(X.t);
  const tb = document.querySelector('.stu .tb'); tb.scrollTop = sc; tb.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); document.querySelector('.stb').scrollTop = sy;
  if ($('lnum')) $('lnum').onchange = e => { L().num = clamp(parseInt(e.target.value) || 0, 0, 99); X.save(); draw(true); };
  for (const id of ['lht', 'lws']) if ($(id)) { const e = $(id); e.oninput = () => { // size changes at once. A new player's skills follow its limits; a career keeps the skills it has earned
    if (id === 'lht') { L().h = +(e.value / 78).toFixed(3); L().hset = 1; } else L().ws = +e.value; e.style.setProperty('--v', (e.value - e.min) / (e.max - e.min) * 100 + '%'); $('lhtv').innerHTML = feet(L().h); $('lwsv').innerHTML = span(); if (X.nw && X.P) { for (const k of SKEYS) X.attr[k] = Math.min(X.attr[k], capFor(k, L().h, L().ws)); $('bhead').innerHTML = head(); } dress(); };
    e.onchange = () => { if (!X.nw) X.sized?.(); X.save(); getMode().react?.('wings'); }; }
  document.querySelectorAll('.sk input[data-k]').forEach(e => { let was = X.attr[e.dataset.k]; e.oninput = () => { const w = spend(e.dataset.k, +e.value); refresh(); if (w && w !== e.w) H.note(e.w = w); if (!w) e.w = ''; }; e.onchange = () => { if (X.attr[e.dataset.k] > was) getMode().react?.(REACT[e.dataset.g]); was = X.attr[e.dataset.k]; e.w = ''; }; });
}
export const studioActs = {
  ltab: k => { tab = k; draw(); }, lturn: d => { const g = getMode(); if (g instanceof LockerRoom) g.turn += +d * .8; },
  lpre: b => { if (b) { const p = D.preset(b); X.attr = p.a; L().h = p.h; L().hset = 1; L().ws = 3; } else X.attr = blank(); X.sync?.(X.attr); draw(true, b ? 'flex' : ''); },
  lrand: () => { const n = D.makeLook(), l = L(); Object.assign(l, { skin: n.skin, hair: n.hair, style: n.style, beard: n.beard, shoe: n.shoe, band: n.band, nb: n.band ? 0 : 1, eye: D.EYES[Math.floor(Math.random() * D.EYES.length)], tat: INKS[Math.floor(Math.random() * 4)][0] }); X.save(); draw(true, 'wings'); },
  lvo: i => { L().voice = +i; X.save(); draw(true); say.sample?.(+i); }, lshot: () => H.shotLab(X.js, full(), () => { const x = X; studio(x); }),
  ldone: () => { if (X.nw && X.P && left() > 25 && !armed) { armed = 1; tab === 'skills' || (tab = 'skills', draw()); return H.note(`You still have ${left()} points to spend. Press again to start anyway`); } X.finish(); },
  lk: v => { const i = v.indexOf(':'), k = v.slice(0, i), q = v.slice(i + 1), l = L(); if (k === 'reset') for (const n of ['band', 'nb', 'sleeve', 'wrist', 'tights', 'pads', 'goggles']) delete l[n]; else if (k === 'band') { l.band = q || 0; l.nb = q ? 0 : 1; } else if (k === 'bulk') l.bulk = +q; else l[k] = q === '1' ? 1 : q || 0; X.save(); draw(true, k === 'bulk' ? 'flex' : ''); }
};
export const blank = () => Object.fromEntries(SKEYS.map(k => [k, START.base]));
// Changing an existing player or coach
export function locker(keep) {
  const s = C.S, P = C.isP(), t = H.myT(), me = s.me; if (!P && C.gm()) return H.hub(); studio({ P, look: me.look, build: me.build, t, name: me.name, sub: P ? `${me.nick || D.POS[me.build]}, ${feet(me.look.h)}, number ${me.look.num}` : `Head coach, ${t.city} ${t.name}`, save: () => C.save(), sized: () => { me.nick = D.buildOf(me.attr, me.look.h).nick; const p = document.querySelector('.stu header .idl'); if (p) p.textContent = `${me.nick}, ${feet(me.look.h)}, number ${me.look.num}`; }, done: 'Done', back: H.hub, finish: H.hub }, keep);
}
