// Renderer, mode switching, input, sound and small helpers.
import * as THREE from 'three';
import * as gfx from './gfx.js';
export { THREE };
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
let R = Math.random; // swapped for a repeatable generator while the league simulates
export function seeded(seed, fn) { let a = seed >>> 0; const old = R; R = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; try { return fn(); } finally { R = old; } }
export const rnd = (a = 1, b) => b === undefined ? R() * a : a + R() * (b - a);
export const rint = (a, b) => Math.floor(rnd(a, b + 1));
export const pick = a => a[Math.floor(R() * a.length)];
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const angDamp = (a, b, k, dt) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * (1 - Math.exp(-k * dt));
export const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rint(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = id => document.getElementById(id);

const mats = {};
export const mat = c => mats[c] ??= new THREE.MeshLambertMaterial({ color: c, flatShading: true });
export const glow = c => mats['g' + c] ??= new THREE.MeshBasicMaterial({ color: c });
export function mesh(geo, m, x = 0, y = 0, z = 0, parent) {
  const o = new THREE.Mesh(geo, typeof m === 'object' ? m : mat(m));
  o.position.set(x, y, z); o.castShadow = true; parent?.add(o); return o;
}
export const box = (w, h, d, m, x, y, z, parent) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, parent);
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  let g = c.getContext('2d'); if (!g) { c.width = Math.max(2, w >> 2); c.height = Math.max(2, h >> 2); g = c.getContext('2d'); g?.scale(.25, .25); } if (g) draw(g, w, h); // a phone that is short on memory gets a smaller drawing, never an error
  const t = new THREE.CanvasTexture(c); if (w * h > 250000) t.userData.big = 1; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export const signTex = (text, bg, fg, w = 512, h = 128) => canvasTex(w, h, g => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  let s = h * .8; g.font = `italic 800 ${s}px "Sofia Sans Extra Condensed",sans-serif`;
  const m = g.measureText(text).width; if (m > w * .9) { s *= w * .9 / m; g.font = `italic 800 ${s}px "Sofia Sans Extra Condensed",sans-serif`; }
  g.fillText(text, w / 2, h * .54);
});
export const sign = (text, bg, fg, w, h, x, y, z, parent) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: signTex(text, bg, fg, 512, Math.round(512 * h / w)) }));
  m.position.set(x, y, z); parent?.add(m); return m;
};

// ---------- settings ----------
export const cfg = { sound: 1, music: 1, diff: 1, len: 120, lock: 0, camera: 0, shake: 1, cast: 0, meter: 1, kit: 0, periods: 4, full: 1, shot: 24, talk: 1, vol: 90, chat: 1, tv: 0, scenes: 1, gfx: 0, mvol: 100, trk: 0, dhelp: 1, dmark: 1 }; // periods: 2 halves or 4 quarters, len: seconds in each. talk: commentary, vol: its volume, chat: how much, tv: which crew, trk: which soundtrack
try { Object.assign(cfg, JSON.parse(localStorage.getItem('bd-cfg') || '{}')); if (!cfg.v5) { cfg.v5 = 1; if (cfg.shot === 14) cfg.shot = 24; } } catch { }
export const pace = () => cfg.len * cfg.periods / 120, long = () => Math.max(1, pace() / 4); // game length against the standard two minutes; long() is how much to scale stat targets by
export const saveCfg = () => { try { localStorage.setItem('bd-cfg', JSON.stringify(cfg)); } catch { } };

// ---------- renderer and modes ----------
// Picture quality has six steps: how much of the effects, and how sharp. Each kind of scene remembers the best step this device keeps up with, and keeps trying to get back up
const STEPS = [[2, 1], [2, .86], [1, .86], [1, .74], [0, .74], [0, .62]], known = new Map(); let Q = { q: 0, lim: .026, bad: [] };
const top = () => cfg.gfx === 3 ? 0 : cfg.gfx === 2 ? 1 : 2;
export const quality = () => ({ step: Q.q, level: gfx.getLevel(), ratio, lim: Q.lim });
function setQ(q) { Q.q = clamp(q, 0, STEPS.length - 1); const [l, k] = STEPS[Q.q], was = ratio; gfx.setLevel(cfg.gfx === 1 ? 2 : Math.min(l, top())); ratio = Math.max(Math.min(BASE, .85), BASE * k); slow = steady = frames = 0; if (ratio !== was) fit(); }
export const applyGfx = () => { known.clear(); Q = { q: 0, lim: .026, bad: [] }; setQ(0); };
export const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' });
renderer.debug.checkShaderErrors = false; gfx.setup(renderer); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const BASE = Math.min(devicePixelRatio || 1, 2); let ratio = BASE, mode = null, paused = false, last = 0, slow = 0, steady = 0, frames = 0, fails = 0, ft = .016, probe = null; gfx.setLevel(top());
export const seg = { k: 1 }; // how finely round shapes are cut: 1 for close-ups, less for ten players on a court
export const view = { w: 1, h: 1, tall: false };
function fit() {
  view.w = innerWidth || 1; view.h = innerHeight || 1; view.tall = view.h > view.w;
  renderer.setPixelRatio(ratio); renderer.setSize(view.w, view.h, false); gfx.size(view.w * ratio, view.h * ratio);
  if (mode) { mode.camera.aspect = view.w / view.h; mode.camera.updateProjectionMatrix(); gfx.draw(mode); }
}
addEventListener('resize', fit);
export function setMode(m) {
  if (mode) { mode.exit?.(); scrub(mode.scene, mode.kept); }
  mode = m; paused = false; input.clear(); if (m) { const k = m.constructor.name + (m.full ? 5 : ''); if (!known.has(k)) known.set(k, { q: 0, lim: .026, bad: [] }); Q = known.get(k); probe = null; setQ(Q.q); m.enter?.(); } fit(); return m;
}
const spent = []; // big drawings to empty once nothing can ask for them again
export function scrub(root, kept) { // gives everything a finished scene was using back to the graphics chip, shadow maps included
  root.traverse(o => { o.geometry?.dispose(); o.skeleton?.dispose(); for (const m of [o.material].flat()) if (m?.map) { const t = m.map; t.dispose(); if (!kept && t.userData.big && t.image) spent.push(t.image); } if (o.isLight || o.isInstancedMesh) o.dispose?.(); }); setTimeout(() => { for (const c of spent.splice(0)) c.width = c.height = 1; }, 0);
}
export const getMode = () => mode;
export const setPaused = v => { paused = v; input.clear(); };
export const isPaused = () => paused;
export function newScene(sky, { sun = 2.7, hemi = 1.55, ground = 0x8a7466, sunPos = [7, 16, 12], span = 13, shadow = true, fog } = {}) {
  const s = new THREE.Scene(); s.background = new THREE.Color(sky);
  if (fog) s.fog = new THREE.Fog(sky, fog[0], fog[1]);
  s.add(new THREE.HemisphereLight(0xffffff, ground, hemi));
  const d = new THREE.DirectionalLight(0xfff0d8, sun); d.position.set(...sunPos); d.castShadow = shadow;
  d.shadow.mapSize.set(1024, 1024); d.shadow.bias = -.002; d.shadow.normalBias = .03;
  Object.assign(d.shadow.camera, { left: -span, right: span, top: span, bottom: -span, far: 60 });
  s.add(d, d.target); s.userData.sun = d; return s;
}
export const crash = {}; // what to do if the picture keeps failing, so nobody is left looking at a frozen court
export function step(dt) { input.poll(); const m = mode; for (let i = 0; i < (m?.speed || 1); i++) if (mode === m && m && !paused) m.update(dt); }
function loop(t) {
  requestAnimationFrame(loop);
  const real = (t - last) / 1000; last = t; if (!mode) return;
  try { step(Math.min(real, .05)); gfx.draw(mode); fails = 0; } catch (e) { console.error(e); if (++fails > 40) { fails = 0; crash.fn?.(e); } }
  if (++frames > 45 && real < .25 && !document.hidden) keepUp(real);
}
function keepUp(real) { // too slow for a moment: step down. Smooth for a while: step back up. If stepping down did not help, the chip was never the problem, so take the good picture back
  ft = damp(ft, real, 2, real); slow = damp(slow, real > Q.lim ? 1 : 0, 1, real); const t = performance.now() / 1000;
  if (probe) { if ((probe.t += real) < 2.2) return; const p = probe; probe = null; if (ft > p.ft * .88) { Q.lim = Math.min(.06, p.ft * 1.35); return setQ(p.q); } }
  if (slow > .8 && Q.q < STEPS.length - 1) { Q.bad[Q.q] = { until: t + 40 * 2 ** Math.min(3, (Q.bad[Q.q]?.n || 0)), n: (Q.bad[Q.q]?.n || 0) + 1 }; probe = { t: 0, ft, q: Q.q }; return setQ(Q.q < 3 ? 3 : Q.q + 1); }
  steady = slow < .06 ? steady + real : 0; if (Q.q && steady > 4 && !(Q.bad[Q.q - 1]?.until > t)) setQ(Q.q - 1);
}
// The browser can take the graphics chip away, for example after the phone was locked. Say so, and carry on once it is back
{ const gl = $('gl'); let wait = 0; gl.addEventListener('webglcontextlost', e => { e.preventDefault(); clearTimeout(wait); wait = setTimeout(() => crash.gone?.(true), 2500); }); gl.addEventListener('webglcontextrestored', () => { clearTimeout(wait); renderer.shadowMap.needsUpdate = true; fit(); crash.gone?.(false); }); }
export const startLoop = () => requestAnimationFrame(t => { last = t; loop(t); });
const pv = V3();
export function project(p, cam) { pv.copy(p).project(cam); return [(pv.x + 1) / 2 * view.w, (1 - pv.y) / 2 * view.h, pv.z < 1]; }

// ---------- input: two controllers fed by keys, touch and gamepads ----------
const mk = () => ({ x: 0, y: 0, tx: 0, ty: 0, hold: false, q: [] });
const keys = {};
export const input = {
  c: [mk(), mk()], two: false,
  clear() { for (const c of this.c) { c.q.length = 0; c.tx = c.ty = 0; c.hold = false; } for (const k in keys) keys[k] = 0; },
  push(i, e) { const c = this.c[i]; if (e.t === 'shoot') c.hold = true; if (e.t === 'release') c.hold = false; if (c.q.length < 8) c.q.push(e); },
  poll() {
    const k = c => keys[c] ? 1 : 0, a = this.c[0], b = this.c[1];
    a.x = a.tx + k('KeyD') - k('KeyA'); a.y = a.ty + k('KeyW') - k('KeyS');
    b.x = b.tx + (this.two ? k('ArrowRight') - k('ArrowLeft') : 0); b.y = b.ty + (this.two ? k('ArrowUp') - k('ArrowDown') : 0);
    let n = 0;
    for (const g of (navigator.getGamepads?.() || [])) if (g?.connected && n < 2) {
      const i = this.two ? n : 0, c = this.c[i], p = pads[n] ??= {}; n++;
      const z = v => Math.abs(v) > .2 ? v : 0; c.x += z(g.axes[0] || 0); c.y -= z(g.axes[1] || 0);
      const b0 = g.buttons[0]?.pressed || g.buttons[2]?.pressed, b1 = g.buttons[1]?.pressed, b3 = g.buttons[3]?.pressed || g.buttons[5]?.pressed;
      if (b0 && !p.b0) this.push(i, { t: 'shoot' }); if (!b0 && p.b0) this.push(i, { t: 'release' });
      if (b1 && !p.b1) this.push(i, { t: 'pass' }); if (b3 && !p.b3) this.push(i, { t: 'move', dx: Math.sign(z(c.x)), dy: Math.sign(z(c.y)) });
      const b6 = g.buttons[4]?.pressed, b7 = g.buttons[12]?.pressed; if (b6 && !p.b6) this.push(i, { t: 'shove' }); if (b7 && !p.b7) this.push(i, { t: 'taunt' });
      const rx = z(g.axes[2] || 0), ry = -z(g.axes[3] || 0), r = Math.hypot(rx, ry) > .7;
      if (r && !p.r) this.push(i, { t: 'move', dx: oct(rx, ry)[0], dy: oct(rx, ry)[1] });
      Object.assign(p, { b0, b1, b3, b6, b7, r });
    }
    for (const c of this.c) { const l = Math.hypot(c.x, c.y); if (l > 1) { c.x /= l; c.y /= l; } }
  }
};
const pads = [];
export function oct(x, y) { const a = Math.round(Math.atan2(y, x) / (Math.PI / 4)); return [Math.round(Math.cos(a * Math.PI / 4)), Math.round(Math.sin(a * Math.PI / 4))]; }
const typing = e => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
let arrowT = 0;
addEventListener('keydown', e => {
  if (typing(e)) return;
  if (!getMode()?.menu && /Arrow|Space/.test(e.code) && !document.querySelector('#screen.on')) e.preventDefault();
  if (e.repeat || keys[e.code]) return; keys[e.code] = 1; if (document.querySelector('#screen.on')) return;
  const dir = i => { const c = input.c[i]; input.poll(); return { t: 'move', dx: Math.sign(Math.round(c.x)), dy: Math.sign(Math.round(c.y)) }; };
  const c = e.code;
  if (input.two) {
    if (c === 'KeyF') input.push(0, { t: 'shoot' }); if (c === 'KeyG') input.push(0, { t: 'pass' }); if (c === 'KeyR') input.push(0, dir(0));
    if (c === 'KeyK') input.push(1, { t: 'shoot' }); if (c === 'KeyL') input.push(1, { t: 'pass' }); if (c === 'KeyO') input.push(1, dir(1));
  } else {
    if (c === 'KeyJ' || c === 'Space') input.push(0, { t: 'shoot' }); if (c === 'KeyK' || c === 'KeyE') input.push(0, { t: 'pass' });
    if (c === 'KeyL') input.push(0, dir(0)); if (c === 'KeyT') input.push(0, { t: 'taunt' }); if (c === 'KeyH') input.push(0, { t: 'shove' });
    if (c.startsWith('Arrow')) { clearTimeout(arrowT); arrowT = setTimeout(() => { // short wait so two arrows read as a diagonal
      const k = q => held.has(q) ? 1 : 0; input.push(0, { t: 'move', dx: k('ArrowRight') - k('ArrowLeft'), dy: k('ArrowUp') - k('ArrowDown') }); held.clear(); }, 55); held.add(c); }
  }
});
const held = new Set();
addEventListener('keyup', e => {
  keys[e.code] = 0; const c = e.code;
  if (input.two ? c === 'KeyF' : c === 'KeyJ' || c === 'Space') input.push(0, { t: 'release' });
  if (input.two && c === 'KeyK') input.push(1, { t: 'release' });
});
addEventListener('blur', () => input.clear());

export let touch = matchMedia('(pointer:coarse)').matches;
addEventListener('touchstart', () => { if (!touch) { touch = true; } document.body.classList.add('touch'); }, { passive: true });
if (touch) document.body.classList.add('touch');
export function bindPad(root, i) {
  const st = root.querySelector('.stick'), nub = st.firstElementChild, c = input.c[i]; let id = null, ox = 0, oy = 0;
  const mv = e => { let x = (e.clientX - ox) / 48, y = (e.clientY - oy) / 48; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } c.tx = Math.abs(x) < .15 ? 0 : x; c.ty = Math.abs(y) < .15 ? 0 : -y; nub.style.transform = `translate(${x * 40}px,${y * 40}px)`; };
  const up = e => { if (e.pointerId !== id) return; id = null; c.tx = c.ty = 0; nub.style.transform = ''; };
  st.addEventListener('pointerdown', e => { id = e.pointerId; try { st.setPointerCapture(id); } catch { } const r = st.getBoundingClientRect(); ox = r.left + r.width / 2; oy = r.top + r.height / 2; mv(e); });
  st.addEventListener('pointermove', e => e.pointerId === id && mv(e)); st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
  const sh = root.querySelector('.b-shoot');
  sh.addEventListener('pointerdown', e => { try { sh.setPointerCapture(e.pointerId); } catch { } input.push(i, { t: 'shoot' }); });
  for (const n of ['pointerup', 'pointercancel']) sh.addEventListener(n, () => input.push(i, { t: 'release' }));
  root.querySelector('.b-pass').addEventListener('pointerdown', () => input.push(i, { t: 'pass' }));
  root.querySelector('.b-tau').addEventListener('pointerdown', () => input.push(i, { t: 'taunt' })); root.querySelector('.b-shv').addEventListener('pointerdown', () => input.push(i, { t: 'shove' }));
  const tr = root.querySelector('.b-move'); let sx, sy, tid = null;
  tr.addEventListener('pointerdown', e => { tid = e.pointerId; sx = e.clientX; sy = e.clientY; try { tr.setPointerCapture(tid); } catch { } });
  tr.addEventListener('pointermove', e => { if (e.pointerId !== tid) return; const x = e.clientX - sx, y = sy - e.clientY; if (Math.hypot(x, y) > 24) { tid = null; const [dx, dy] = oct(x, y); input.push(i, { t: 'move', dx, dy }); } });
  tr.addEventListener('pointerup', e => { if (e.pointerId === tid) { tid = null; input.push(i, { t: 'move', dx: 0, dy: 0 }); } });
  root.addEventListener('contextmenu', e => e.preventDefault());
}

// ---------- sound: the crowd and the building's music are recordings, the ball and the rim are synthesised ----------
const clips = {}, SETS = { crowd: ['bed', 'hot', 'roar', 'cheer', 'cheer2', 'groan', 'boo', 'clap', 'defense', 'ref'], tunes: ['organ', 'anthem'] };
// background music: original loops, always on. The middle of each file loops; the ends repeat it so the join is silent. [file, seconds, lead-in]
const PLAY = { menu: [['menu1', 44.651], ['menu2', 41.739]], game: [['game1', 40.563], ['game2', 36.923], ['game3', 38.919]], show: [['anthem']], parade: [['organ']] }; let bgm = null, musG, musD, turnN = Math.floor(Math.random() * 6);
export const TRACKS = [['', 'Shuffle, all the hip-hop'], ['menu1', 'Hip-hop: Late Bus Home', 44.651], ['game1', 'Hip-hop: Full Court', 40.563], ['game3', 'Hip-hop: Fourth Quarter', 38.919], ['jazz1', 'Jazz: After Hours', 62.594], ['jazz2', 'Jazz: Sunday Run', 41.381]]; // what Settings offers
const raw = {}, grab = n => raw[n] ??= fetch(`audio/${n}.mp3${n === 'ref' ? "?6" : ""}`).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); });
const clip = n => clips[n] ??= grab(n).then(b => ac.decodeAudioData(b)).then(b => { delete raw[n]; return clips[n] = b; }).catch(() => { delete raw[n]; clips[n] = 'fail'; setTimeout(() => { if (clips[n] === 'fail') delete clips[n]; }, 5000); }); // a file that did not load is asked for again
const first = () => TRACKS[cfg.trk]?.[0] || PLAY.menu[turnN % 2][0]; if (cfg.music && cfg.sound) grab(first()).catch(() => { delete raw[first()]; }); // on its way before the first tap, so the music starts with it
const has = n => clips[n] instanceof AudioBuffer;
let ac, out, dip, vbus, crowdG, room, bedG, hotG, chantG, chantS, noiseBuf;
export const sfx = {
  init() {
    if (ac) { wake(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    out = ac.createGain(); out.gain.value = cfg.sound ? .5 : 0; out.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const G = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; }; dip = ac.createBiquadFilter(); dip.type = 'peaking'; dip.frequency.value = 1900; dip.Q.value = .6; dip.gain.value = 0; dip.connect(out); room = G(.85, dip); vbus = G(1.25, ac.destination); const cp = ac.createDynamicsCompressor(); cp.threshold.value = -20; cp.ratio.value = 4; cp.attack.value = .004; cp.release.value = .16; vbus.disconnect(); vbus.connect(cp); cp.connect(ac.destination); crowdG = G(0, room); bedG = G(1, crowdG); hotG = G(0, crowdG); chantG = G(0, room);
    for (const [n, g] of [['bed', bedG], ['hot', hotG]]) Promise.resolve(clip(n)).then(() => { if (!has(n)) return; const s = ac.createBufferSource(); s.buffer = clips[n]; s.loop = true; s.connect(g); s.start(); });
    musD = ac.createBiquadFilter(); musD.type = 'peaking'; musD.frequency.value = 1700; musD.Q.value = .5; musD.gain.value = 0; musG = G(0, musD); musD.connect(ac.destination); clip(first()); this.keepOn(); setInterval(() => this.keepOn(), 250); ac.onstatechange = wake;
    SETS.crowd.forEach(clip); SETS.tunes.forEach(clip);
  },
  get ctx() { return ac; }, // voice.js plays through the same audio context
  under(v) { if (!ac || this.q || this.low === v) return; this.low = v; room.gain.cancelScheduledValues(ac.currentTime); room.gain.setTargetAtTime(v ? .58 : .85, ac.currentTime, .18); dip.gain.cancelScheduledValues(ac.currentTime); dip.gain.setTargetAtTime(v ? -6 : 0, ac.currentTime, .18); }, // the building drops a little while someone talks
  heat(x) { if (!ac || this.q || Math.abs((this.hx ?? -1) - x) < .02) return; this.hx = x; hotG.gain.setTargetAtTime(Math.sin(x * 1.57) * 1.1, ac.currentTime, .7); bedG.gain.setTargetAtTime(Math.cos(x * 1.57) * .5 + .5, ac.currentTime, .7); }, // 0 a quiet building, 1 everyone on their feet
  keepOn() { if (!ac) return; // decides what should be playing right now, so no screen can forget to start the music. What is playing only stops once the next one is ready to take over
    wake(); const m = mode, live = m?.ps && !m.done && !m.o.demo && !m.o.practice, on = cfg.sound && cfg.music && !document.hidden, court = live || m?.rack !== undefined, mine = TRACKS[cfg.trk]?.[0] && TRACKS[cfg.trk], kind = mine ? 'mine' : this.want || (court ? 'game' : 'menu'), t = ac.currentTime;
    const lv = !on ? 0 : (!court ? .55 : paused ? .4 : chantS && t < chantS.end ? .4 : m.phase === 'ft' ? .45 : .66) * (this.low ? .78 : 1) * cfg.mvol / 100; if (this.mlv !== lv) { this.mlv = lv; musG.gain.cancelScheduledValues(t); musG.gain.setTargetAtTime(lv, t, .4); musD.gain.cancelScheduledValues(t); musD.gain.setTargetAtTime(this.low ? -5 : 0, t, .2); }
    if (!on || bgm && (mine ? bgm.name === mine[0] : bgm.kind === kind && t < bgm.next)) return; const L = mine ? [[mine[0], mine[2]]] : PLAY[kind], [n, len] = L[turnN % L.length]; if (!has(n)) { if (clips[n] === 'fail') turnN++; else clip(n); return; } if (n === bgm?.name) { bgm.kind = kind; bgm.next = t + 120; return; } if (L.length > 1) { turnN++; clip(L[turnN % L.length][0]); }
    if (bgm) { const o = bgm; o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(0, t + .15, .4); o.s.stop(t + 3); } const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = clips[n]; s.loop = true; if (len) { s.loopStart = .15; s.loopEnd = .15 + len; } g.gain.setValueAtTime(bgm ? .001 : .4, t); g.gain.linearRampToValueAtTime(1, t + .5); s.connect(g).connect(musG); s.start(0, len ? .15 : 0); bgm = { kind, s, g, name: n, next: L.length > 1 ? t + len * (kind === 'menu' ? 3 : 4) : Infinity };
  },
  get bg() { return bgm && this.mlv > 0 ? bgm.name : null; },
  shot(n, v = 1, rate = 1) { if (!ac || this.q || !has(n) || !(this.base > .01)) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = clips[n]; s.playbackRate.value = rate * rnd(.96, 1.05); g.gain.value = v; s.connect(g).connect(room); s.start(); },
  crowd(kind, v = .5) { const n = kind === 'cheer' ? pick(['cheer', 'cheer2']) : kind; this.shot(n, v * 1.25); },
  arena(kind, loud) { this.setCrowd(kind === 'street' ? .045 : .1 * (.75 + loud * .4)); this.heat(kind === 'street' ? .05 : .2); this.want = null; this.unchant(.1); },
  chant(kind, sec = 8) { const n = { d: 'defense', ref: 'ref', go: 'clap' }[kind]; if (!ac || this.q || !has(n)) return false; this.unchant(.2); const s = chantS = ac.createBufferSource(); s.kind = kind; s.buffer = clips[n]; s.loop = true; const t = ac.currentTime; chantG.gain.cancelScheduledValues(t); chantG.gain.setValueAtTime(.001, t); chantG.gain.linearRampToValueAtTime({ d: .85, ref: .95, go: .8 }[kind], t + .7); chantG.gain.setTargetAtTime(0, t + sec, .5); s.connect(chantG); s.start(); s.stop(t + sec + 3); s.end = t + sec; return true; }, // one section starts it, the building picks it up
  unchant(k = .5) { if (!chantS) return; const s = chantS; chantS = null; if (ac.currentTime > s.end) return; chantG.gain.cancelScheduledValues(ac.currentTime); chantG.gain.setTargetAtTime(0, ac.currentTime, k); try { s.stop(ac.currentTime + k * 5); } catch { } },
  get chanting() { return chantS && ac.currentTime < chantS.end ? chantS.kind : null; },
  get voices() { return vbus; }, // everyone who speaks goes through here, so they sit on top of the crowd
  get nodes() { return { ac, out, room, mus: musD }; },
  mute() { if (out) out.gain.value = cfg.sound ? .5 : 0; },
  q: 0, // set while the attract game runs behind the main screen, so it stays silent
  tone(f, d = .1, type = 'sine', v = .3, to, at = 0) {
    if (!ac || this.q) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .02);
  },
  noise(d, f, v, type = 'bandpass', at = 0, q = 1) {
    if (!ac || this.q) return; const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; b.type = type; b.frequency.value = f; b.Q.value = q;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + d);
  },
  fm(f, ratio, idx, d, v) { // struck metal: one oscillator bends the pitch of another
    if (!ac || this.q) return; const t = ac.currentTime, c = ac.createOscillator(), m = ac.createOscillator(), mg = ac.createGain(), g = ac.createGain(); c.frequency.value = f; m.frequency.value = f * ratio; mg.gain.setValueAtTime(f * idx, t); mg.gain.exponentialRampToValueAtTime(1, t + d * .7); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); m.connect(mg).connect(c.frequency); c.connect(g).connect(out); c.start(t); m.start(t); c.stop(t + d + .02); m.stop(t + d + .02);
  },
  bounce(v = .22) { // hardwood: a filtered triangle thud that drops in pitch, plus a tiny slap of leather
    if (!ac || this.q) return; const t = ac.currentTime, o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(140 * rnd(.96, 1.05), t); o.frequency.exponentialRampToValueAtTime(65, t + .07); f.type = 'lowpass'; f.frequency.value = 420; g.gain.setValueAtTime(v * 2.2, t); g.gain.exponentialRampToValueAtTime(.001, t + .12); o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + .14); this.noise(.025, 1500, v * .35);
  },
  squeak() { const f = rnd(2100, 2350); this.tone(f, .075, 'sine', .045, f * 1.5); }, swish() { this.noise(.2, 4300, 1.1, 'bandpass', 0, 1.4); this.noise(.1, 3100, .4, 'bandpass', .07, 1.2); },
  rim(v = 1) { this.fm(410, 1.47, 1.9, .42, .2 * v); this.fm(1130, 2.13, .8, .16, .06 * v); }, glass() { this.noise(.07, 700, .5); this.tone(210, .1, 'triangle', .25, 150); }, chime() { this.tone(1568, .3, 'sine', .07); this.tone(2093, .4, 'sine', .05, 0, .06); },
  slam() { this.noise(.2, 240, .8, 'lowpass'); this.tone(90, .3, 'sine', .5, 40); this.rim(); }, green() { this.tone(880, .1, 'triangle', .2); this.tone(1320, .18, 'triangle', .2, 0, .07); },
  buzzer() { this.tone(196, .9, 'sawtooth', .16); this.tone(233, .9, 'square', .08); }, whistle() { this.tone(2300, .28, 'square', .05, 2380); },
  click() { this.tone(520, .06, 'triangle', .15, 760); }, coin() { this.tone(988, .08, 'square', .08); this.tone(1319, .25, 'square', .08, 0, .08); }, swat() { this.noise(.12, 900, .7); }, thud(v = .5) { this.tone(92, .09, 'sine', .16 * v, 58); this.noise(.06, 320, .22 * v); },
  duck() { if (!ac || this.q) return; const g = crowdG.gain, t = ac.currentTime, b = (this.base || 0) * 9; g.cancelScheduledValues(t); g.setTargetAtTime(b * .5, t, .05); g.setTargetAtTime(b, t + .5, .5); }, // the breath before a big shot drops
  cheer(v = .35) { const t = this.now; if (t - (this.chAt ?? -9) < .5 && v <= this.chV) return; this.chAt = t; this.chV = v; if (v > .34) this.shot('roar', Math.min(1.2, v * 2.6)); this.shot(pick(['cheer', 'cheer2']), Math.min(1, .25 + v * 1.7)); },
  setCrowd(b) { if (this.q) return; this.base = b; if (!b) this.unchant(.2); if (crowdG) { crowdG.gain.cancelScheduledValues(ac.currentTime); crowdG.gain.setTargetAtTime(b * 9, ac.currentTime, .4); } },
  music(t) { if (this.q) return; this.want = PLAY[t] && !['menu', 'game'].includes(t) ? t : null; if (ac) this.keepOn(); }, // a scene may ask for its own piece ('show', 'parade'); everything else gets the soundtrack
  get now() { return ac ? ac.currentTime : 0; }
};
// silent in the background, back when you return. Phones also stop the sound for calls, alarms and other apps; any tap or the next tick starts it again
const wake = () => { if (ac && ac.state !== 'running' && ac.state !== 'closed' && !document.hidden) ac.resume().catch(() => { }); };
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : wake(); }); for (const e of ['focus', 'pageshow', 'pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(e, wake, { passive: true, capture: true });
