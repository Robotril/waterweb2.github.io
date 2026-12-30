// The parts of the day between games: film, extra shots, dinner, recovery, the kids' clinic, a smoothie and a meeting upstairs. Then draft night.
import { THREE, V3, mesh, box, sign, canvasTex, rnd, pick, clamp, lerp, sfx, view } from './core.js';
import { makeBall, jumpPose } from './baller.js';
import { buildHoop, crowd, confetti } from './world.js';
import { makeLook } from './data.js';
import { Scene, suitLook } from './scenes.js';
import { POSE, staffLook, person, crestSign, KHAKI } from './sets.js';
const ease = k => { k = clamp(k); return k * k * (3 - 2 * k); }, cyl = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n), WOOD = '#8a6446';
const floor = (s, c, w = 22, d = 18, z = 0) => { const f = mesh(new THREE.PlaneGeometry(w, d), c, 0, 0, z, s); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; return f; };
const room = (s, wall, side, z = -4, w = 12, h = 3.8) => { box(w, h, .2, wall, 0, h / 2, z, s).receiveShadow = true; for (const x of [-1, 1]) box(.2, h, 12, side, x * w / 2, h / 2, z + 6, s); };
const sit = (b, dt, t, i = 0) => { b.clip('sitlaugh', .5 + Math.sin(t * .5 + i * 1.7) * .35, dt, { snap: 8 }); };
const cast = o => [o.look, ...o.mates];
const plain = l => ({ ...l, fit: 'tee', num: null, band: 0 });

// ---------- film: a dark room, a bright screen and somebody pointing at it ----------
export class FilmRoom extends Scene {
  constructor(o) {
    super(o, '#0b0e13', { sun: .7, hemi: .75, sunPos: [1, 6, 7] }); const s = this.scene, K = this.K, L = cast(o); floor(s, '#2a303b'); room(s, '#1d232d', '#1a2029');
    this.cv = document.createElement('canvas'); this.cv.width = 512; this.cv.height = 288; this.tx = new THREE.CanvasTexture(this.cv); this.tx.colorSpace = THREE.SRGBColorSpace; box(4.9, 2.86, .06, '#0b0e13', 0, 2.05, -3.84, s); const m = new THREE.Mesh(new THREE.PlaneGeometry(4.7, 2.64), new THREE.MeshBasicMaterial({ map: this.tx })); m.position.set(0, 2.05, -3.79); s.add(m);
    this.glow = new THREE.PointLight('#bcd6ff', 26, 12, 1.6); this.glow.position.set(0, 1.9, -2.3); s.add(this.glow);
    this.act(this.warm(L[0]), -.55, .8, Math.PI - .12); this.act({ ...o.coach, fit: 'polo', c1: '#27496d', c2: '#f2efe9', pants: '#1f2733', num: null, board: 1, shoe: '#12161d', lan: 0 }, 2.75, -2.7, -.45); this.act(this.warm(L[1]), .55, .85, Math.PI + .1);
    for (const [x, z] of [[-.55, .8], [.55, .85], [-1.65, 1.1], [1.65, 1.1], [-1.1, 2.5], [0, 2.6], [1.1, 2.5]]) K.at(x, z, Math.PI).chair(); [[-1.65, 1.1, L[2]], [1.65, 1.1, L[3]]].forEach(([x, z, l]) => this.extra(this.warm(l), x, z, Math.PI, POSE.sit)); K.at(-3.6, -1.6, .5).table(1.4, .72, .6).laptop(0, .75, 0).bottle(.45, .75, .1); K.done();
    this.P = Array.from({ length: 10 }, (_, i) => ({ a: rnd(7), r: rnd(20, 60), x: 120 + (i % 5) * 68, y: 90 + (i % 3) * 52, t: i < 5 })); sfx.setCrowd(0);
  }
  draw(t) { // the clip on the screen: ten dots, a ball, an arrow, rewinding every few seconds
    const g = this.cv.getContext('2d'), u = t % 6, k = u < 5 ? u : 5 - (u - 5) * 5, back = u >= 5, T = this.T; g.fillStyle = '#b98a58'; g.fillRect(0, 0, 512, 288); g.strokeStyle = '#f2efe9'; g.lineWidth = 4; g.strokeRect(20, 18, 472, 252); g.strokeRect(196, 18, 120, 118); g.beginPath(); g.arc(256, 136, 56, 0, Math.PI); g.stroke(); g.beginPath(); g.arc(256, 44, 190, .14, Math.PI - .14); g.stroke();
    this.P.forEach((p, i) => { const x = p.x + Math.cos(p.a + k * .9) * p.r, y = p.y + Math.sin(p.a + k * .7) * p.r * .8; g.fillStyle = p.t ? T.c1 : '#f2efe9'; g.strokeStyle = '#12161d'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill(); g.stroke(); if (i === 6) { g.strokeStyle = '#ffd34d'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 23, 0, 7); g.stroke(); if (k > 2) { g.beginPath(); g.moveTo(x + 20, y - 12); g.lineTo(400, 60); g.stroke(); } } if (i === Math.floor(k / 1.3)) { g.fillStyle = '#d9692c'; g.beginPath(); g.arc(x + 15, y + 9, 7, 0, 7); g.fill(); } });
    g.fillStyle = '#0b0e13cc'; g.fillRect(0, 248, 512, 40); g.fillStyle = '#f2efe9'; g.font = '700 24px "Sofia Sans Extra Condensed",sans-serif'; g.fillText(back ? '<<  REWIND' : '>  PLAY', 18, 276); g.fillStyle = T.c1; g.fillRect(150, 264, 340 * k / 5, 8); this.tx.needsUpdate = true;
  }
  tick(dt, t) {
    if ((this.n = (this.n || 0) + 1) % 3 === 1) this.draw(t); this.glow.intensity = 24 + Math.sin(t * 9) * 2 + Math.sin(t * 23) * 1.5; const [me, co, ma] = this.cast; sit(me, dt, t); sit(ma, dt, t, 2); me.hands(V3(-.12, .98 + Math.sin(t * .8) * .02, .34), V3(.12, .86, .36)); me.head.rotation.x += Math.sin(t * .7) * .05; co.clip('direct', t % 7, dt, { snap: 9 }); co.hands(V3(-.62, 1.62 + Math.sin(t * 1.7) * .08, .1), V3(.28, 1.12, .32)); co.yaw = -.35 + Math.sin(t * .5) * .3;
    const a = this.talk; if (a === 1) this.shot([1.25, 1.55, -.75], [2.62, 1.42, -2.7], 40); else if (a === 0) this.shot([-1.35, 1.42, -.95 - Math.sin(t * .2) * .1], [-.42, 1.14, .8], 38); else if (a === 2) this.shot([1.4, 1.42, -.9], [.45, 1.14, .85], 38); else this.shot([lerp(-1.9, -.9, ease(t / 7)), 2.05, 3.9], [.15, 1.6, -3], 42);
  }
}

// ---------- the gym at night, or a hoop full of kids ----------
export class Gym extends Scene {
  constructor(o, kids) {
    super(o, kids ? '#cfdbe6' : '#10141b', kids ? {} : { sun: 1.7, hemi: 1.15, sunPos: [-3, 9, 5] }); const s = this.scene, L = cast(o); this.kids = kids; floor(s, '#c08d58', 26, 22, 2); room(s, kids ? '#d8c9a6' : '#39424f', kids ? '#cdbd99' : '#2f3743', -5.2, 20, 6.5); box(20, 1.1, .06, this.T.c1, 0, .55, -5.05, s); box(20, 6.5, .2, kids ? '#d8c9a6' : '#39424f', 0, 3.25, 9, s); box(20, 1.1, .06, this.T.c1, 0, .55, 8.86, s); for (const x of [-5, 0, 5]) box(3, 1.3, .06, kids ? '#e8f3fa' : '#22304a', x, 4.4, 8.86, s).castShadow = false; for (let r = 0; r < 3; r++) box(9, .4, .7, WOOD, 0, .2 + r * .4, 7.2 + r * .55, s); crestSign(s, this.T, 2.2, -5.5, 4.2, -5.02); sign(kids ? 'KIDS CLINIC' : 'PRACTICE FACILITY', this.T.c1, this.T.c2, 4, .7, 5.3, 4.3, -5.02, s);
    const h = this.h = buildHoop(s, this.T.c1), g = h.group; g.position.z = -4; const ring = mesh(new THREE.RingGeometry(3.96, 4.04, 48, 1, Math.PI, Math.PI), '#f2efe9', 0, .012, -2.4, s); ring.rotation.x = -Math.PI / 2; for (const x of [-1.3, 1.3]) box(.07, .01, 4.6, '#f2efe9', x, .01, -2.4, s).castShadow = false; this.rim = V3(0, 3.05, -2.4);
    this.ball = makeBall(); s.add(this.ball); this.act(kids ? plain({ ...L[0], c1: this.T.c1, c2: this.T.c2 }) : { ...this.kit(L[0]), fit: 'tee', num: null }, .2, 2, Math.PI); this.act(kids ? { ...staffLook(), lan: 0 } : this.warm(L[1]), kids ? -3.4 : 1.7, kids ? .4 : -1.2, kids ? 1.2 : .1);
    if (kids) for (let i = 0; i < 7; i++) { const a = -1.15 + i * .38; this.extra(person({ fit: 'tee', c1: i % 2 ? this.T.c1 : this.T.c2, c2: '#f2efe9', pants: '#2b303a', num: null, beard: 0, h: +rnd(.62, .74).toFixed(2) }), .2 + Math.sin(a) * 2.9, 1.7 + Math.cos(a) * 2.4, Math.PI + a, i % 3 ? POSE.sit : POSE.up, POSE.up); }
    else { this.K.at(3.4, 1.2).cooler('#c4602c').at(3.4, 2.1).bag(this.T.c1).at(2.9, 1.6).bottle(0, 0, 0); this.K.at(-3.6, 1.6, .7).chair(1); } this.K.done(); sfx.setCrowd(0); this.n = 0; this.u = 0;
  }
  tick(dt, t) { // a jump shot every 2.6 seconds, passed back by whoever is under the rim
    this.h.update(dt); const [me, ma] = this.cast, C = 2.6, id = .62, u = t % C, j = jumpPose({}, Math.min(u, 1.3), id, u > id, .34), B = this.ball, p = me.root.position; if (u < this.u) this.n++; this.u = u; if (u < 1.3) { p.y = j.y; me.pose(dt, j.p); } else { p.y = 0; me.pose(dt, { rh: V3(-.2, 1.15, .42), lh: V3(.2, 1.15, .42), crouch: .15 }); }
    const from = V3(p.x, 2.35, p.z - .35); if (u < id) B.position.set(p.x + .05, p.y + j.o.y, p.z - j.o.z); else if (u < id + .95) { const k = (u - id) / .95; B.position.lerpVectors(from, this.rim, k); B.position.y += Math.sin(k * Math.PI) * 1.35; this.net = 0; } else if (u < id + 1.35) { const k = (u - id - .95) / .4; if (!this.net) { this.net = 1; this.h.swish(1); sfx.swish(); if (this.kids) for (const e of this.extras) e.on = 1; } B.position.set(lerp(0, ma.root.position.x - .2, k), lerp(3, 1.2, k * k), lerp(-2.4, this.kids ? -1.6 : -.85, k)); } else { const k = clamp((u - id - 1.35) / .5); if (!this.kids) B.position.lerpVectors(V3(1.5, 1.2, -.85), V3(p.x, 1.2, p.z - .45), k); else B.position.lerpVectors(V3(-.1, .3, -1.6), V3(p.x, 1.2, p.z - .45), k); for (const e of this.extras) e.on = 0; }
    ma.yaw = this.kids ? 1.2 : .1; ma.pose(dt, u > id + .8 && !this.kids ? { rh: V3(-.18, 1.2, .46), lh: V3(.18, 1.2, .46), crouch: .2 } : this.kids ? { rh: V3(-.16, 1.2 + Math.abs(Math.sin(t * 8)) * .04, .36), lh: V3(.16, 1.2, .36) } : { crouch: .12 }); this.cast[0].mood = this.kids ? 1 : 2;
    const a = this.talk; if (a === 0 && !this.kids) this.shot([-1.7, 1.5, .1], [.25, 1.6, 2], 40); else if (a === 1 && !this.kids) this.shot([.3, 1.7, 1.5], [1.62, 1.5, -1.2], 38); else if (t % 11 < 5.5) this.shot([lerp(-4.6, -3.4, ease((t % 11) / 5.5)), 1.6, this.kids ? 5.8 : 4.6], [view.tall ? .75 : 0, 1.85, view.tall ? .6 : -.6], 44); else this.shot([2.9 - (t % 11 - 5.5) * .1, .9, 4.6], [0, 2, -1.2], 46);
  }
}

// ---------- a long table and too much food ----------
export class Dinner extends Scene {
  constructor(o) {
    super(o, '#1d1512', { sun: 1.5, hemi: 1.35, sunPos: [2, 7, 5] }); const s = this.scene, K = this.K, L = cast(o); floor(s, '#5d3f2b'); room(s, '#7a3f34', '#6a3830', -3.6, 11, 3.4); box(11, 1, .08, '#4a2f22', 0, .5, -3.46, s); sign("BIG ROLLO'S KITCHEN", '#d9a441', '#3a1d17', 3.4, .6, 0, 2.7, -3.46, s);
    for (const x of [-3.6, 3.6]) { box(1.5, 1.2, .05, '#f2d9a0', x, 1.95, -3.47, s); box(.06, 1.2, .07, '#4a2f22', x, 1.95, -3.44, s); } for (const x of [-1.2, 1.2]) { mesh(cyl(.06, .3, .24), '#d9a441', x, 2.55, .1, s).castShadow = false; box(.02, .9, .02, '#12161d', x, 3.1, .1, s); const l = new THREE.PointLight('#ffcf8a', 1.7, 6, 1.7); l.position.set(x, 2.2, .1); s.add(l); }
    K.at(0, .1).box(3.5, .07, 1.05, WOOD, 0, .74, 0, 0, 0, 1); for (const x of [-1.55, 1.55]) for (const z of [-.4, .4]) K.box(.08, .72, .08, '#5d412c', x, .36, z); const FOOD = ['#c23b2e', '#d9a441', '#5f8f3a', '#a6612f', '#e9d9b0'];
    for (const x of [-1.25, -.42, .42, 1.25]) for (const z of [-.33, .33]) { K.add(cyl(.17, .14, .025, 18), '#f2efe9', x, .79, z); for (let i = 0; i < 3; i++) K.add(new THREE.SphereGeometry(.055, 8, 6), FOOD[(i + Math.round(x * 3) + 9) % 5], x + (i - 1) * .07, .82, z + (i % 2 ? .04 : -.03)); K.add(cyl(.04, .035, .14, 10), z > 0 ? '#c4602c' : '#4aa3d8', x + .24, .85, z * .7); } K.add(cyl(.32, .3, .04, 22), '#a6612f', 0, .8, 0).add(cyl(.28, .28, .03, 22), '#d9a441', 0, .83, 0); for (let i = 0; i < 6; i++) K.add(cyl(.045, .045, .012, 10), '#c23b2e', Math.cos(i) * .17, .85, Math.sin(i) * .17);
    [[-.62, -.86, 0], [.62, -.86, 0], [-1.55, -.8, .25], [1.55, -.8, -.25]].forEach(([x, z, y], i) => { K.at(x, z, y).chair(); this.act(i ? { ...L[i], fit: pick(['tee', 'polo']), c1: ['#3a7cb8', '#3f8f5a', '#8a5a94'][i - 1], c2: '#f2efe9', num: null, band: 0, pants: '#27395a' } : o.walk?.wr ? o.walk : { ...this.warm(L[0]) }, x, z, y); }); K.done(); sfx.setCrowd(.03);
  }
  tick(dt, t) {
    this.cast.forEach((b, i) => { const lead = this.talk === i; b.clip('sitlaugh', this.talk >= 0 && !lead ? 2 + (t + i) % 4 : .5 + Math.sin(t * .6 + i) * .4, dt, { snap: 8 }); b.hands(lead ? V3(-.3, 1.05 + Math.sin(t * 5) * .1, .42) : V3(-.14, .84 + Math.max(0, Math.sin(t * .9 + i * 2)) * .36, .4), V3(.16, .82, .42)); b.head.rotation.y += (this.talk >= 0 && !lead ? Math.sign(this.cast[this.talk].root.position.x - b.root.position.x) * .4 : Math.sin(t * .5 + i) * .2); b.mood = i % 2 || this.talk >= 0 ? 1 : 0; });
    const a = this.talk, x = a >= 0 ? this.cast[a].root.position.x : 0; if (a >= 0) this.shot([x * .35, 1.42, 1.75], [x, 1.16, -.85], 38); else this.shot([lerp(-1.6, 1.2, ease((t % 9) / 9)), 1.75, 4.2], [0, 1.02, -.2], 40);
  }
}

// ---------- ice bags in the trainer's room ----------
export class Recovery extends Scene {
  constructor(o) {
    super(o, '#dfe6ea', { sun: 2.1, hemi: 1.9 }); const s = this.scene, K = this.K; floor(s, '#9fb0b8'); room(s, '#e6ecee', '#d3dde1', -3.2, 10, 3.4); box(10, .5, .06, this.T.c1, 0, 1.2, -3.08, s); crestSign(s, this.T, .9, 0, 2.4, -3.06); sign('TREATMENT ROOM', this.T.c1, this.T.c2, 1.9, .34, -2.7, 2.4, -3.06, s);
    K.at(0, 0).box(2.1, .12, .8, '#27496d', 0, .5, -.12, 0, 0, 1).box(2, .4, .7, '#f2efe9', 0, .22, -.14).box(.5, .08, .7, '#f2efe9', .75, .59, -.12); K.at(-3, -2.2).box(1.6, .9, .8, '#c8d2d8', 0, .45, 0, 0, 0, 1).box(1.4, .1, .62, '#7fc4e8', 0, .88, 0); for (let i = 0; i < 9; i++) K.box(.13, .1, .13, '#eaf7ff', -.55 + (i % 5) * .27, .95, i > 4 ? .15 : -.12, .3 * i, .4 * i); K.at(2.9, -2.6).box(1.4, 1.7, .5, '#f2efe9', 0, .85, 0, 0, 0, 1); for (let i = 0; i < 4; i++) K.box(.26, .16, .34, ['#3a7cb8', '#f2efe9', '#c23b2e', '#3f8f5a'][i], -.45 + i * .3, 1.78, 0); K.at(2.2, .5).bag(this.T.c1).at(1.5, .7).bottle(0, 0, 0); K.done();
    this.act({ ...this.kit(o.look), tow: 1 }, 0, .02, 0); this.act({ ...o.second, fit: 'polo', c1: '#f2efe9', c2: this.T.c1, pants: KHAKI, num: null, lan: 1 }, 1.15, .75, -2.1); this.ice = [-1, 1].map(() => { const g = new THREE.Group(); mesh(new THREE.SphereGeometry(.13, 12, 9), '#bfe4f7', 0, 0, 0, g).scale.set(1, .6, 1); mesh(cyl(.05, .035, .06, 10), '#3a7cb8', 0, .085, 0, g); s.add(g); return g; }); sfx.setCrowd(0);
  }
  tick(dt, t) { const [me, tr] = this.cast; me.clip('sitlaugh', .5 + Math.sin(t * .4) * .3, dt, { snap: 8 }); me.hands(V3(-.17, .8, .34), V3(.17, .8, .34)); me.head.rotation.x += .08 + Math.sin(t * .6) * .06; me.mood = this.talk === 0 ? 1 : 0; this.ice.forEach((g, i) => g.position.set((i ? .14 : -.14), .72, .46)); tr.pose(dt, { rh: V3(-.12, 1.02 + Math.sin(t * 1.6) * .03, .42), lh: V3(.16, 1.05, .4), nod: .2 + Math.sin(t * 1.3) * .04, lean: .12 }); if (this.talk === 0) this.shot([-1.25, 1.4, 2.35], [-.02, 1.1, 0], 38); else this.shot([lerp(-2.4, -1.5, ease(t / 6)), 1.6, 3.9], [.35, 1.06, 0], 40); }
}

// ---------- the smoothie truck ----------
export class Truck extends Scene {
  constructor(o) {
    super(o, '#a9d4ea', { sun: 3.2 }); const s = this.scene, K = this.K; floor(s, '#8f959c', 40, 24); box(40, .16, 5, '#c9c6bd', 0, .06, 2, s).receiveShadow = true; for (let i = 0; i < 6; i++) box(4.4, 5 + (i * 37 % 5), 3, ['#b9836a', '#c9b08a', '#8f7f9a'][i % 3], -12 + i * 4.9, 3, -8, s);
    K.at(0, -1).box(4.6, 2.3, 2, '#3f8f5a', 0, 1.5, 0, 0, 0, 1).box(4.62, .3, 2.02, '#f2efe9', 0, .75, 0).box(2.6, 1, .1, '#1d2a22', -.2, 1.95, 1.0).box(2.8, .06, .5, '#f2efe9', -.2, 1.4, 1.42, 0, 0, 1).box(2.7, .95, .5, '#3f8f5a', -.2, .9, 1.22).box(1, 1.5, 1.9, '#3f8f5a', 2.75, 1.1, 0, 0, 0, 1).box(.06, .6, 1.5, '#a9d4ea', 3.27, 1.45, 0); for (let i = 0; i < 9; i++) K.box(.32, .05, .9, i % 2 ? '#f2efe9' : '#c23b2e', -1.5 + i * .32, 2.62, 1.4, .28); for (const x of [-1.5, 2.4]) K.add(cyl(.42, .42, .3, 20), '#14181f', x, .42, .95, Math.PI / 2); for (let i = 0; i < 3; i++) K.add(cyl(.07, .055, .2, 12), ['#e86a92', '#f0b23c', '#7cb342'][i], -1.3 + i * .2, 1.54, 1.5); K.done(); sign('SMOOTHIES', '#c23b2e', '#f2efe9', 2.2, .42, -.2, 2.98, .22, s);
    this.act({ ...person({ fit: 'polo', c1: '#f2efe9', c2: '#3f8f5a', num: null }), cap: '#c23b2e' }, -.1, .1, 0, .36); this.act(o.walk?.wr ? o.walk : this.warm(o.look), .55, 1.75, -2.5, .14); this.cup = new THREE.Group(); mesh(cyl(.06, .045, .17, 14), '#e86a92', 0, 0, 0, this.cup); mesh(cyl(.062, .062, .02, 14), '#f2efe9', 0, .09, 0, this.cup); mesh(cyl(.008, .008, .16, 6), '#c23b2e', .02, .15, 0, this.cup); s.add(this.cup); sfx.setCrowd(0);
  }
  tick(dt, t) { const [v, me] = this.cast, k = ease((t - 1) / .7), d = t > 2.2; v.pose(dt, { rh: d ? V3(-.3, 1.05, .2) : V3(-.05, 1.12, .6), lh: V3(.3, 1.0, .3), nod: .1 }); v.mood = me.mood = 1; me.yaw += ((d ? -.35 : -2.6) - me.yaw) * Math.min(1, dt * 4); const sip = d && t % 3 < 1.5; me.pose(dt, { rh: t > 1 ? sip ? V3(-.1, 1.45, .25) : V3(-.25, 1.2, .38) : null, lh: null, nod: sip ? -.08 : 0 }); if (d) { me.palm(1, this.cup.position); this.cup.position.y += .07; } else this.cup.position.set(lerp(-.1, .45, k), lerp(1.52, 1.45, k), lerp(.6, 1.35, k)); if (t < 2.4) this.shot([view.tall ? -2.2 : -2.6, 1.9, view.tall ? 5.8 : 5], [view.tall ? .35 : .1, 1.7, .3], 42); else this.shot([-.5, 1.75, 5], [.35, 1.5, 1.7], 36); }
}

// ---------- upstairs: a team wants to know who you are ----------
export class Office extends Scene {
  constructor(o) {
    super(o, '#141a23', { sun: 1.9, hemi: 1.6 }); const s = this.scene, K = this.K; floor(s, '#4a5564'); room(s, '#27313f', '#212a36', -3.4, 11, 3.4); crestSign(s, this.T, 1.3, 0, 2.35, -3.26); for (const x of [-3.4, 3.4]) { box(2.2, 1.8, .05, '#8fb3cf', x, 1.9, -3.28, s); for (let i = 0; i < 5; i++) box(.3, .5 + (i * 7 % 4) * .22, .03, '#4b6a86', x - .8 + i * .4, 1.3 + (i * 7 % 4) * .11, -3.24, s); }
    K.at(0, -.1).box(2.6, .07, 1, WOOD, 0, .74, 0, 0, 0, 1).box(2.4, .7, .06, '#5d412c', 0, .37, -.3); K.laptop(.55, .78, -.2).box(.3, .02, .4, '#f2efe9', -.35, .79, -.1); K.at(-.55, -1.05).chair().at(.55, -1.05).chair().at(0, 1, Math.PI).chair(); K.at(3.6, -2.4).add(cyl(.2, .16, .4, 14), '#c4602c', 0, .2, 0, 0, 0, 1).add(new THREE.SphereGeometry(.42, 10, 8), '#3f7a45', 0, .85, 0, 0, 0, 1); K.done();
    this.act(suitLook(o.look, this.T.c1), 0, 1, Math.PI); this.act({ ...o.coach, fit: 'polo', c1: this.T.c1, c2: this.T.c2, pants: '#1f2733', num: null, lan: 1 }, -.55, -1.05, .15); this.act(suitLook(o.second, this.T.c1), .55, -1.05, -.15); sfx.setCrowd(0);
  }
  tick(dt, t) { this.cast.forEach((b, i) => { sit(b, dt, t, i); b.hands(this.talk === i ? V3(-.26, 1.02 + Math.sin(t * 5) * .08, .42) : V3(-.12, .84, .42), V3(.12, .84, .42)); }); const a = this.talk; if (a === 0) this.shot([-.7, 1.4, -.95], [0, 1.14, 1], 38); else if (a > 0) this.shot([a === 1 ? .95 : -.95, 1.5, .95], [a === 1 ? -.5 : .5, 1.12, -1.05], 38); else this.shot([lerp(2.7, 2.1, ease(t / 6)), 1.8, 3.3], [0, 1, -.2], 40); }
}

// ---------- draft night: a stage, a podium, a room full of families. drafts.js tells it what happens next ----------
export class DraftShow extends Scene {
  constructor(o) { // o: { team, look, mates, second, me: you are in the room }
    super({ ...o }, '#0b0e14', { sun: 2.2, hemi: 1.35, sunPos: [-3, 9, 8], span: 12 }); const s = this.scene, K = this.K; floor(s, '#141a24', 40, 30, 4); const st = box(13, .5, 4.6, '#1f2733', 0, .25, -2.6, s); st.receiveShadow = true; box(13, .06, .05, '#c23b2e', 0, .47, -.28, s); box(5, .16, .5, '#2b3444', 2.2, .08, .1, s); box(5, .32, .3, '#2b3444', 2.2, .16, -.1, s);
    this.cv = document.createElement('canvas'); this.cv.width = 1024; this.cv.height = 400; this.tx = new THREE.CanvasTexture(this.cv); this.tx.colorSpace = THREE.SRGBColorSpace; const b = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 3.6), new THREE.MeshBasicMaterial({ map: this.tx })); b.position.set(0, 2.75, -4.78); s.add(b); for (const x of [-1, 1]) { box(1.5, 4.4, .3, '#1a212c', x * 5.6, 2.6, -4.7, s); this.bars = [...(this.bars || []), mesh(new THREE.BoxGeometry(.12, 3.6, .05), new THREE.MeshBasicMaterial({ color: '#c23b2e' }), x * 5.6, 2.75, -4.5, s)]; }
    K.at(-2.2, -2.1).box(.8, 1.05, .5, '#39424f', 0, 1.02, 0, 0, 0, 1).box(.9, .06, .6, '#c99a62', 0, 1.57, 0).mic(0, 1.58, .12); for (const x of [-4.6, 4.6]) K.at(x, 1.6, Math.PI).tripod(); K.done(); this.act(suitLook({ ...makeLook(), skin: '#8d5a3b', style: 'fade', hair: '#1b1512', beard: 0 }, '#c23b2e'), -2.2, -2.55, 0, .5); this.act(suitLook(makeLook(), '#d9a441'), 9, -2.4, -1.5, .5); this.out = 9;
    if (o.me) { [[-.62, 2.75], [.62, 2.8]].forEach(([x, z], i) => { this.act({ ...(i ? o.mom : o.fam), fit: 'polo', c1: i ? '#8a5a94' : '#3a7cb8', c2: '#f2efe9', num: null, band: 0 }, x, z, Math.PI); }); this.act(suitLook(o.look, '#c23b2e'), 0, 2.6, Math.PI); }
    const seats = []; for (let r = 0; r < 5; r++) for (let x = -7; x <= 7; x += .85) if (Math.abs(x) > (r < 1 ? 1.6 : .7)) seats.push([x + rnd(-.1, .1), 0, 4.1 + r * 1.15, Math.PI]); this.cr = crowd(s, seats, ['#27395a', '#6a5b48', '#c2514a', '#d9a441'], '#ffffff', 1); this.cr.base = .05; this.conf = confetti(s, 260); this.mode = 'wide'; this.mt = 0; this.board(null); sfx.setCrowd(.06);
  }
  board(q, n, t) { // the big screen
    const g = this.cv.getContext('2d'), W = 1024, H = 400; g.fillStyle = t ? t.c1 : '#141a24'; g.fillRect(0, 0, W, H); g.fillStyle = t ? t.c2 : '#f2efe9'; g.textBaseline = 'middle'; const f = (s, z, x, y, w, a = 'left') => { g.font = `800 ${z}px "Sofia Sans Extra Condensed",sans-serif`; g.textAlign = a; g.fillText(s, x, y, w); }; if (!t) { f('DRAFT NIGHT', 230, W / 2, 215, 940, 'center'); } else { f(String(n), 330, 60, 218, 300); f(`${t.city} ${t.name}`.toUpperCase(), 78, 390, 96, 590); if (q) { f(q.p.toUpperCase(), 122, 390, 205, 590); f(q.sub || '', 54, 390, 310, 590); } else f('ON THE CLOCK', 122, 390, 220, 590); } this.tx.needsUpdate = true; for (const b of this.bars) b.material.color.set(t ? t.c1 : '#c23b2e');
  }
  go(mode) { this.mode = mode; this.mt = 0; }
  bring(look, t, mine) { const g = this.cast[1]; const l = suitLook(look, t.c1); g.build({ ...l, wr: { ...l.wr, ht: 'cap', hc: t.c1 }, band: 0, style: ['long', 'locs', 'braids', 'bald'].includes(l.style) ? l.style : 'fade' }); g.place(5.6, .5, -2.4, -Math.PI / 2); this.pt = 0; this.mine = mine; if (mine) { const m = this.cast[4]; if (m) m.root.visible = false; } this.go('walk'); }
  tick(dt, t) {
    const [host, g] = this.cast, m = this.mode, k = this.mt += dt; this.cr.update(dt); this.conf.update(dt); const said = this.talk === 0; host.pose(dt, { rh: V3(-.3, 1.12 + (said ? Math.sin(t * 4) * .06 : 0), .36), lh: V3(.3, 1.1, .36), nod: said ? Math.sin(t * 3) * .05 : .05 });
    if (this.pt !== undefined) { this.pt += dt; const u = this.pt, there = g.root.position.x < -1.18 || u > 3.4 ? 1 : 0; if (!there) this.walk(g, -1.2, -2.35, 2.2, dt); else { g.yaw += (.12 - g.yaw) * Math.min(1, dt * 5); g.mood = 1; const h = this.at = (this.at || 0) + dt; g.pose(dt, h < 1.3 ? { rh: V3(-.42, 1.18 + Math.sin(h * 11) * .05, .34) } : { rh: V3(-.34, 1.78 + Math.abs(Math.sin(t * 5)) * .06, .12), lh: V3(.3, 1.05, .25) }); if (h < 1.3) { host.pose(dt, { rh: V3(-.3, 1.12, .36), lh: V3(.48, 1.18 + Math.sin(h * 11) * .05, .36) }); } } if (!there) this.at = 0; }
    this.cast.slice(2).forEach((b, i) => { if (m === 'joy') { const h = Math.abs(Math.sin(t * 6 + i)); b.root.position.y = i === 2 ? 0 : h * .07; b.mood = 1; i === 2 ? b.pose(dt, k < 1.1 ? { rh: V3(-.12, 1.6, .24), lh: V3(.12, 1.6, .24), nod: .25 } : { rh: V3(-.5, 1.35, .1), lh: V3(.5, 1.35, .1), nod: -.05 }) : b.pose(dt, { rh: V3(-.3, 1.7 + h * .2, .2), lh: V3(.3, 1.7 + h * .2, .2) }); } else { b.root.position.y = 0; b.clip('sitlaugh', .5 + Math.sin(t * .5 + i * 2) * .3, dt, { snap: 8 }); b.hands(V3(-.1, .82, .42), V3(.1, .82, .42)); b.mood = 0; } });
    if (m === 'joy' || m === 'mine') this.conf.rain(9, 5.5, 5, 3, 0); const x = g.root.position.x;
    if (m === 'host') this.shot([-1.25 + k * .04, 2.12, .5], [-2.05, 1.98, -2.5], 34); else if (m === 'walk') x > -.3 ? this.shot([x * .5 + .4, 1.75, 1.1], [x, 1.55, -2.4], 40) : this.shot([-1.15, 1.95, .75 - k * .04], [-1.5, 1.72, -2.45], 40); else if (m === 'mine') this.shot([-.75, 2.05, .75], [-1.35, 1.9, -2.4], 36); else if (m === 'green' || m === 'joy') this.shot([-.7 + k * .05, 1.5, .15], [0, m === 'joy' ? 1.4 : 1.12, 2.7], 42); else if (m === 'board') this.shot([1.2, 1.7, 3.4 - k * .1], [.1, 2.6, -4.7], 50); else this.shot([lerp(5.5, 3.6, ease(k / 8)), 3.2, 8.2], [0, 1.8, -3], 46);
  }
}
