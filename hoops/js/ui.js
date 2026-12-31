// The look of the menus: painted blacktop. Team colour laid down in slabs, court lines, big marks and the game's own players.
// Everything here returns markup or decorates it. main.js, creator.js and screens.js decide what a screen does.
import { holdAt } from './acts.js';
import { THREE, V3, renderer, esc } from './core.js';
import { Baller, makeBall } from './baller.js';
import { logo, face } from './cards.js';
import { ovr, TEAMS } from './data.js';

// ---------- colour ----------
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255), lin = v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const Y = c => { const [r, g, b] = rgb(c).map(lin); return .2126 * r + .7152 * g + .0722 * b; }, ratio = (a, b) => { const x = Y(a), y = Y(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
export const INK = '#0c0f14', CHALK = '#f4f1ea';
export const inkOn = c => ratio(c, CHALK) >= 3.2 ? CHALK : INK; // readable words on any team colour, chalk when it is close
export const markOn = t => ratio(t.c1, t.c2) >= 1.9 ? t.c2 : inkOn(t.c1); // the club's own second colour for its mark, unless it would vanish
export const paint = t => `--c:${t.c1};--k:${markOn(t)};--o:${inkOn(t.c1)}`;

// ---------- drawings ----------
const I = { // one hand, one weight: 24 units, 2.2 stroke, square ends
  playbook: 'M4 4h16v16H4zM8 9m-1.500 0a1.500 1.500 0 1 0 3 0a1.500 1.500 0 1 0-3 0M14 7l4 4M18 7l-4 4M8 13v4h7l-2-2M15 17l-2 2', training: 'M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12', office2: 'M3 21h18M5 21V7l7-4 7 4v14M9 21v-5h6v5M9 11h1M14 11h1', city: 'M12 22s7-7.500 7-13a7 7 0 0 0-14 0c0 5.500 7 13 7 13zM12 9m-2.500 0a2.500 2.500 0 1 0 5 0a2.500 2.500 0 1 0-5 0', tradescr: 'M4 8h14l-4-4M20 16H6l4 4', teamscr: 'M12 3v18M3 3h18v18H3zM12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0', league: 'M4 20V10h4v10M10 20V4h4v16M16 20v-7h4v7', upg: 'M4 15l8-8 8 8M4 21l8-8 8 8', locker: 'M8 3l-5 4 2 4 2-1v11h10V10l2 1 2-4-5-4c-1 3-7 3-8 0z', myshot: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3v18M6 5c4 4 4 10 0 14M18 5c-4 4-4 10 0 14', deals: 'M3 16v3h18v-3c-4 0-7-2-9-6l-3 2-2-4-4 2z', pull: 'M12 3l3 6 6 1-4.5 4.5 1 6.500-5.500-3-5.500 3 1-6.500L3 10l6-1z', social: 'M4 4h16v12h-9l-5 4v-4H4zM8 9h8M8 12h5', people: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-5 3-7 7-7s7 2 7 7M16 4a4 4 0 0 1 0 7M18 14c3 1 4 3 4 7', agents: 'M3 8h18v12H3zM9 8V4h6v4M3 13h18', legacy: 'M4 21V8l8-5 8 5v13M8 21v-8M12 21v-8M16 21v-8M3 21h18', rivals: 'M4 4l16 16M20 4L4 20M4 4h4M4 4v4M20 4h-4M20 4v4', trophies: 'M7 3h10v7a5 5 0 0 1-10 0zM7 5H3c0 4 2 6 4 6M17 5h4c0 4-2 6-4 6M12 15v4M8 21h8', coachscr: 'M6 3h12v18H6zM9 3v3h6V3M9 11h6M9 15h4', scouts: 'M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM15 15l6 6', pteam: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-5 3-7 7-7s7 2 7 7M18 8v8M15 12h6', gymp: 'M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12', court: 'M3 3h18v18H3zM8 3v8h8V3M8 11a4 4 0 0 0 8 0',
  skills: 'M4 15l8-8 8 8M4 21l8-8 8 8', body: 'M7 3v18M4 6l3-3 3 3M4 18l3 3 3-3M14 6h6M14 12h6M14 18h6', hair: 'M5 13c-1-7 3-10 7-10s8 3 7 10M8 13V9c3 1 6 0 8-2v6M8 13a4 6 0 0 0 8 0', face: 'M5 10a7 8 0 0 1 14 0c0 6-3 11-7 11S5 16 5 10zM9 10h1M14 10h1M9 16c2 1 4 1 6 0', jersey: 'M8 3l-4 2v16h16V5l-4-2c-1 4-7 4-8 0zM10 12h4v5h-4z', gear: 'M4 9h16v5H4zM7 9V6h10v3M7 14v4h10v-4', shoe: 'M3 17v3h18v-3c-4 0-7-2-9-6l-3 2-2-4-4 2z', shot: 'M12 9a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 12h16M6 12l2 9h8l2-9M10 12v9M14 12v9', voice: 'M9 3h6v10H9zM5 11c0 9 14 9 14 0M12 18v4', out: 'M5 21V8l7-5 7 5v13M9 21v-7h6v7' };
export const icon = k => I[k] ? `<svg class="gi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linejoin="miter" aria-hidden="true"><path d="${I[k]}"/></svg>` : '';
const HALF = '<path vector-effect="non-scaling-stroke" d="M33 0V38H67V0M38 38a12 12 0 0 0 24 0M8 0V28A44 44 0 0 0 92 28V0M36 94a14 14 0 0 1 28 0"/>'; // half a court, seen from above
export const lines = (c = '') => `<svg class="ln-art ${c}" viewBox="0 0 100 94" preserveAspectRatio="xMaxYMin slice" aria-hidden="true">${HALF}</svg>`;

// ---------- the players, posed for posters ----------
const POSES = { // where the hands go, how the body turns
  stand: { yaw: .3, p: { rh: V3(-.34, .98, .1), lh: V3(.34, .98, .1) } }, ball: { yaw: .42, hold: V3(-.16, 1.08, .33), ball: V3(-.42, 1.02, .22), p: { rh: V3(-.42, 1.02, .1), lh: V3(.36, .98, .06) } },
  shoot: { yaw: .55, hold: V3(-.06, 1.9, .26), ball: V3(-.1, 2.36, .3), p: { rh: V3(-.12, 2.2, .2), lh: V3(.1, 2.18, .24), crouch: .05 } }, left: { yaw: -.42, p: { rh: V3(-.34, .98, .1), lh: V3(.34, .98, .1) } }
};
const CUT = { bust: [18, 1.62, 4.6], half: [21, 1.48, 5.4], tall: [25, 1.62, 5.8], head: [15, 1.86, 3.7] }; // field of view, height the camera looks at, distance
let RT, SC, CM, LUT; const shots = new Map();
export function poster(look, pose = 'stand', cut = 'half', N = 360) {
  const key = pose + cut + N + JSON.stringify(look); if (shots.has(key)) return shots.get(key); const P = POSES[pose], [fov, y, z] = CUT[cut];
  if (!RT) { SC = new THREE.Scene(); SC.add(new THREE.HemisphereLight(0xffffff, 0x39404d, 1.7)); const a = new THREE.DirectionalLight(0xfff1dc, 2.9), b = new THREE.DirectionalLight(0xcfe0ff, 2); a.position.set(-3, 5, 5); b.position.set(4, 3, -3); SC.add(a, b); CM = new THREE.PerspectiveCamera(20, 1, .1, 30); LUT = Uint8Array.from({ length: 256 }, (_, i) => { const v = i / 255; return Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055)); }); RT = {}; }
  const rt = RT[N] ??= new THREE.WebGLRenderTarget(N, N, { samples: 4 }), b = new Baller({ ...look, h: 1 }); b.place(0, 0, 0, P.yaw); let ball; if (P.ball) { ball = makeBall(); b.toWorld(P.ball, ball.position); SC.add(ball); } for (let i = 0; i < 12; i++) if (!P.ball || !holdAt(b, .2, ball.position, {}, P.hold)) b.pose(.2, P.p); b.express?.(.1, 0, 0); SC.add(b.root);
  CM.fov = fov; CM.position.set(0, y + .06, z); CM.lookAt(0, y, 0); CM.updateProjectionMatrix(); const al = renderer.getClearAlpha(), old = renderer.getRenderTarget(), buf = new Uint8Array(N * N * 4); renderer.setClearAlpha(0); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(SC, CM); renderer.readRenderTargetPixels(rt, 0, 0, N, N, buf); renderer.setRenderTarget(old); renderer.setClearAlpha(al);
  SC.remove(b.root); if (ball) SC.remove(ball); b.root.traverse(o => { o.geometry?.dispose(); if (o.material?.map) { o.material.map.dispose(); o.material.dispose(); } });
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = ((N - 1 - y) * N + x) * 4, o = (y * N + x) * 4; for (let k = 0; k < 3; k++) im.data[o + k] = LUT[buf[i + k]]; im.data[o + 3] = buf[i + 3]; } g.putImageData(im, 0, 0);
  if (shots.size > 70) shots.delete(shots.keys().next().value); const u = c.toDataURL(); shots.set(key, u); return u;
}
// Pictures are drawn one a frame after the screen is up, so opening a menu never stalls.
const jobs = new Map(); let jid = 0, busy = 0; const PX = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
const later = (fn, cls, alt = '') => { const id = ++jid; jobs.set(String(id), fn); return `<img class="${cls}" data-job="${id}" src="${PX}" alt="${esc(alt)}">`; };
export const pic = (look, pose, cut, cls = 'pp', N) => later(() => poster(look, pose, cut, N), cls);
export const headshot = (look, cls = 'hs') => later(() => poster(look, 'stand', 'head', 200), cls);
export function develop(root) {
  const run = () => { const e = root.querySelector('img[data-job]'); if (!e) { busy = 0; jobs.clear(); return; } const f = jobs.get(e.dataset.job); e.removeAttribute('data-job'); if (f) try { e.src = f(); e.classList.add('in'); } catch (x) { console.warn('poster', x); } requestAnimationFrame(run); };
  if (!busy) { busy = 1; requestAnimationFrame(run); }
}
// After any screen is written: a painted band for the heading, icons on the tiles, short lists as buttons, pictures on their way.
export function finish(scr) {
  const P = scr.querySelector('.panel'), b = P?.children[0], h = P?.children[1];
  if (b?.matches('.back') && h?.matches('h2')) { const d = document.createElement('header'); d.className = 'band'; b.before(d); d.innerHTML = lines(); d.append(b, h); }
  scr.querySelectorAll('.tabs button[data-a]').forEach(b => { if (!b.querySelector('.gi')) b.insertAdjacentHTML('afterbegin', icon(b.dataset.a)); });
  scr.querySelectorAll('.panel select').forEach(pickers); develop(scr);
}
// A select stays in the page and keeps doing the work. When its list is short, or is the league's teams, buttons are drawn over it.
function pickers(s) {
  if (s.dataset.ui) return; const O = [...s.options], n = O.length, team = n >= 15 && !/^(rq|ut)/.test(s.id) && O.every(o => TEAMS[o.value] && o.text.includes(TEAMS[o.value].name)); if (!team && (n > 4 || O.reduce((c, o) => c + o.text.length, 0) > 40)) return;
  s.dataset.ui = 1; s.classList.add('vh'); s.tabIndex = -1; s.setAttribute('aria-hidden', 'true'); const d = document.createElement('div'); d.className = team ? 'crests' : 'seg'; d.setAttribute('role', 'group'); d.setAttribute('aria-label', s.parentElement.firstChild.textContent);
  d.innerHTML = O.map(o => { const t = team && TEAMS[o.value]; return `<button type="button" data-p="${esc(o.value)}" ${t ? `style="${paint(t)}" aria-label="${esc(o.text)}" title="${esc(o.text)}"` : ''}>${t ? `${logo(t)}<span>${esc(t.name)}</span>` : esc(o.text)}</button>`; }).join('');
  const mark = () => d.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === s.value)); mark(); s.after(d); s.addEventListener('change', mark);
  d.addEventListener('click', e => { const b = e.target.closest('button'); e.preventDefault(); if (!b || b.dataset.p === s.value) return; s.value = b.dataset.p; s.dispatchEvent(new Event('change', { bubbles: true })); });
}

// ---------- home ----------
export function homeHtml({ t, head, posters, cta, nav = '' }) {
  return `<div class="hm2" style="${paint(t)}"><header>${head}</header><h1><span>Blacktop</span><span>Dynasty</span></h1>
  <div class="wall"><button class="po po-play cta" data-a="playmatch" style="${paint(cta.a)};--c2:${cta.b.c1};--k2:${markOn(cta.b)}"><i class="hf"></i><span class="mk a">${logo(cta.a)}</span><span class="mk b">${logo(cta.b)}</span><b>${cta.title}</b><small>${cta.sub}</small></button>
  ${posters.map(p => `<button class="po ${p.cls || ''}" data-a="${p.a}" style="${paint(p.t)}">${lines()}${p.pics.join('')}<b>${p.n}</b><small>${p.s}</small></button>`).join('')}</div>${nav}</div>`;
}
// A wall of posters inside a menu: [{a, v, n, s, t, pics}]
export const posterWall = L => `<div class="wall w2">${L.map(p => `<button class="po" data-a="${p.a}" data-v="${p.v ?? ''}" style="${paint(p.t)}">${lines()}${p.pics.join('')}<b>${p.n}</b><small>${p.s}</small></button>`).join('')}</div>`;

// ---------- choosing teams ----------
const five = T => T.players.slice(0, 5), avg = (T, f) => Math.round(five(T).reduce((s, p) => s + f(p.attr), 0) / 5);
export function versusPick(A, B) {
  const side = (T, i) => { const s = [...five(T)].sort((a, b) => ovr(b.attr) - ovr(a.attr))[0], st = [['Overall', ovr], ['Offense', a => (a.three + a.mid + a.fin) / 3], ['Defense', a => (a.def + a.reb) / 2], ['Speed', a => a.spd]]; return `<section class="vp ${i ? 'r' : 'l'}" style="${paint(T)}"><span class="vmark">${logo(T)}</span>${pic({ ...s.look, c1: T.c1, c2: T.c2 }, i ? 'left' : 'ball', 'half')}
    <div class="vt"><p>${i ? 'Opponent' : 'Your team'}</p><h3>${esc(T.city)}<br>${esc(T.name)}</h3><dl>${st.map(([n, f]) => { const v = avg(T, f); return `<div><dt>${n}</dt><dd>${v}</dd><i style="--v:${v}%"></i></div>`; }).join('')}</dl><p class="vs">Star: <b>${esc(s.name)}</b>, ${ovr(s.attr)}</p></div>
    <button class="ar pv" data-a="qstep" data-v="${i ? 'b' : 'a'}:-1" aria-label="Previous ${i ? 'opponent' : 'team'}">${arrow(-1)}</button><button class="ar nx" data-a="qstep" data-v="${i ? 'b' : 'a'}:1" aria-label="Next ${i ? 'opponent' : 'team'}">${arrow(1)}</button></section>`; };
  return `<div class="vpick">${side(A, 0)}${side(B, 1)}</div>`;
}
const arrow = d => `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="3.400" aria-hidden="true"><path d="${d < 0 ? 'M16 3l-9 9 9 9' : 'M8 3l9 9-9 9'}"/></svg>`;
export const crestGrid = (a, teams, cur) => `<div class="crests">${teams.map(t => `<button data-a="${a}" data-v="${t.id}" aria-pressed="${t.id === cur}" aria-label="${esc(t.city + ' ' + t.name)}" title="${esc(t.city + ' ' + t.name)}" style="${paint(t)}">${logo(t)}<span>${esc(t.name)}</span></button>`).join('')}</div>`;
export const seg = (a, k, list, cur) => `<div class="seg" role="group">${list.map(([v, n]) => `<button data-a="${a}" data-v="${k}:${v}" aria-pressed="${v == cur}">${esc(n)}</button>`).join('')}</div>`;

// ---------- the hub ----------
export const identity = (t, { name, line, num, look }) => `<header class="id" style="${paint(t)}">${lines()}${look ? pic(look, 'stand', 'bust', 'idp') : ''}<div><h2>${esc(name)}</h2><p>${line}</p></div>${num === null || num === undefined ? '' : `<b class="idn" aria-hidden="true">${esc(num)}</b>`}</header>`;
export const matchup = (A, B, { title, a, b, note, foot }) => `<section class="mu" style="${paint(A)};--c2:${B.c1};--k2:${markOn(B)};--o2:${inkOn(B.c1)}"><i class="hf"></i><div class="ms">${logo(A)}<h3>${esc(A.name)}</h3><p>${a}</p></div><div class="ms r">${logo(B)}<h3>${esc(B.name)}</h3><p>${b}</p></div><footer><p><b>${title}</b>${note ? ` ${note}` : ''}</p><nav>${foot}</nav></footer></section>`;
export { logo, face };
