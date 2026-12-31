// People and furniture around the game: benches, coaching staff, the commentators' desk and the press room.
import { THREE, V3, mesh, box, sign, canvasTex, rnd, pick } from './core.js';
import { Baller, bake } from './baller.js';
import { POLY } from './poly.js';
import { makeLook, LOGO } from './data.js';
const METAL = '#7d8592', DARK = '#262b35', BLACK = '#12161d', cyl = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n), VCM = POLY.clone(); VCM.flatShading = true; VCM.onBeforeCompile = POLY.onBeforeCompile;
export const POLO = '#27496d', KHAKI = '#a08b66';

// ---------- an extra: a whole person baked into one mesh that blends between a few poses, so a full bench costs less than one player ----------
// A sculpted person cut down for the bench: corners that share a small cube become one corner, so about a fifth of the planes are left. Returns the colours and a function that reads the corners in the current pose
function carve(b, G = .044) {
  b.root.updateMatrixWorld(true); const R = [], C = [], key = new Map(), pick = [], v = new THREE.Vector3(), col = new THREE.Color(), seen = new Set(), head = b.kit ? 1.5 : 9;
  b.root.traverse(o => { if (!o.isSkinnedMesh) return; const g = o.geometry, P = g.attributes.position, U = g.attributes.uv, A = g.attributes.aC, I = g.index ? g.index.array : Array.from({ length: P.count }, (_, i) => i), im = o.material.map?.image, px = o.name === 'bits' ? im.getContext('2d').getImageData(0, 0, im.width, 1).data : null, flat = o.name === 'jersey' ? new THREE.Color(b.kit.c1) : null, cl = o.name === 'cloth' ? im.getContext('2d').getImageData(0, 0, im.width, im.height) : null; const vtx = i => { v.fromBufferAttribute(P, i); const s = v.y > head ? .019 : v.y < .13 || Math.abs(v.x) > .42 ? .026 : G, k = `${Math.round(v.x / s)},${Math.round(v.y / s)},${Math.round(v.z / s)}`; let n = key.get(k); if (n === undefined) { key.set(k, n = pick.length); pick.push([o, i]); } return n; };
    for (let i = 0; i < I.length; i += 3) { const a = vtx(I[i]), c = vtx(I[i + 1]), d = vtx(I[i + 2]); if (a === c || c === d || a === d) continue; const id = [a, c, d].sort((x, y) => x - y).join(); if (seen.has(id)) continue; seen.add(id); let k = 1; if (px) { const q = Math.floor(U.getX(I[i]) * im.width) * 4; col.setRGB(px[q] / 255, px[q + 1] / 255, px[q + 2] / 255, THREE.SRGBColorSpace); k = b.kit.lite ? A.getY(I[i]) * 2 : 1; } else if (flat) col.copy(flat); else if (cl) { const x = Math.floor(((U.getX(I[i]) % 1 + 1) % 1) * im.width), y = Math.floor((1 - (U.getY(I[i]) % 1 + 1) % 1) * (im.height - 1)), q = (y * im.width + x) * 4; if (cl.data[q + 3] < 99) continue; col.setRGB(cl.data[q] / 255, cl.data[q + 1] / 255, cl.data[q + 2] / 255, THREE.SRGBColorSpace); } R.push(a, c, d); for (let j = 0; j < 3; j++) C.push(col.r * k, col.g * k, col.b * k); } });
  return { C: new Float32Array(C), read() { // the same sum the graphics card does, once per corner that is left
    b.root.updateMatrixWorld(true); const sk = pick[0][0].skeleton, M = sk.bones.map((q, i) => mm.multiplyMatrices(q.matrixWorld, sk.boneInverses[i]).toArray()), Q = new Float32Array(pick.length * 3), out = new Float32Array(R.length * 3); pick.forEach(([o, i], n) => { const g = o.geometry.attributes, P = g.position.array, I = g.skinIndex.array, W = g.skinWeight.array, x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let s = 0, a = 0, c = 0, d = 0; for (let j = i * 4; j < i * 4 + 4; j++) { const w = W[j]; if (!w) continue; const m = M[I[j]]; s += w; a += w * (m[0] * x + m[4] * y + m[8] * z + m[12]); c += w * (m[1] * x + m[5] * y + m[9] * z + m[13]); d += w * (m[2] * x + m[6] * y + m[10] * z + m[14]); } Q[n * 3] = a / s; Q[n * 3 + 1] = c / s; Q[n * 3 + 2] = d / s; }); for (let i = 0; i < R.length; i++) { const n = R[i] * 3, k = i * 3; out[k] = Q[n]; out[k + 1] = Q[n + 1]; out[k + 2] = Q[n + 2]; } return out; } };
}
const mm = new THREE.Matrix4(), poseAt = (b, k, t) => typeof k[0] === 'function' ? k[0](b, t) : b.clip(k[0], t, 1, { snap: 99, lift: k[3] || 0 });
export class Extra {
  constructor(scene, look, x, z, yaw, idle, alt = idle, y = 0) { this.scene = scene; this.at = [x, y, z, yaw]; this.k = [idle, alt]; this.off = rnd(9); this.mix = 0; this.set(look); }
  set(look) {
    if (this.o) { this.scene.remove(this.o); this.o.geometry.dispose(); } const b = new Baller({ ...look, num: null }), F = []; let C = null; b.place(0, 0, 0, 0); const cut = b.kit && carve(b);
    const N = 4, snap = () => { if (cut) { C ??= cut.C; return cut.read(); } b.root.updateMatrixWorld(true); const P = [], c = []; b.root.traverse(o => { if (!o.isMesh) return; const g = o.geometry.clone().applyMatrix4(o.matrixWorld); P.push(g.attributes.position.array); if (!C) c.push(g.attributes.color.array); }); let n = 0; for (const p of P) n += p.length; const join = L => { const A = new Float32Array(n); let i = 0; for (const p of L) { A.set(p, i); i += p.length; } return A; }; C ??= join(c); return join(P); };
    for (const k of this.k) for (let i = 0; i < N; i++) { poseAt(b, k, k[1] + (k[2] - k[1]) * i / (N - 1)); F.push(snap()); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(F[0], 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals(); g.morphTargetsRelative = true;
    g.morphAttributes.position = F.slice(1).map(f => { const A = new Float32Array(f.length); for (let i = 0; i < A.length; i++) A[i] = f[i] - F[0][i]; return new THREE.BufferAttribute(A, 3); }); g.boundingSphere = new THREE.Sphere(V3(0, 1, 0), 1.6);
    const o = this.o = new THREE.Mesh(g, VCM); o.castShadow = true; o.position.set(this.at[0], this.at[1], this.at[2]); o.rotation.y = this.at[3]; this.scene.add(o); b.root.traverse(q => { q.geometry?.dispose(); if (q.isSkinnedMesh) { q.skeleton.dispose(); q.material.map?.dispose(); q.material.dispose(); } });
  }
  update(dt, t, on = 0, speed = 1) { // on: blend toward the second set of poses
    if (!this.o.visible) return; this.mix += (on - this.mix) * Math.min(1, dt * 6); const I = this.o.morphTargetInfluences; I.fill(0);
    [[1 - this.mix, 1], [this.mix, this.k[1][4] || 1]].forEach(([w, s], j) => { const u = (1 - Math.cos((t * s * speed + this.off) * 1.1)) * 1.5, i = Math.min(2, Math.floor(u)), f = u - i; for (const [n, v] of [[i, 1 - f], [i + 1, f]]) { const id = j * 4 + n; if (id) I[id - 1] += w * v; } });
  }
}
const H = (r, l) => (b, t) => { b.clip('sitlaugh', .4 + t * .5, 1, { snap: 99 }); b.hands(r(t), l(t)); };
export const POSE = { // [clip or function, from, to, lift, speed]
  sit: ['sitlaugh', .2, 1.5], clap: ['sitclap', .6, 1.05, 0, 5], laugh: ['sitlaugh', 2, 6],
  desk: [H(t => V3(-.2, .86, .5), t => V3(.22, .86 + t * .02, .5)), 0, 1], talk: [H(t => V3(-.3 - t * .12, 1.0 + t * .24, .5), t => V3(.24, .88 + (1 - t) * .16, .52)), 0, 1, 0, 2.6],
  phone: [H(t => V3(-.12, 1.2 + t * .03, .42), t => V3(.24, .72, .4)), 0, 1], type: [H(t => V3(-.13, .8 + t * .03, .42), t => V3(.13, .83 - t * .03, .42)), 0, 1, 0, 6],
  write: [(b, t) => b.pose(1, { snap: 99, rh: V3(-.06 + t * .05, 1.12, .33), lh: V3(.16, 1.06, .32), nod: .25 }), 0, 1, 0, 2], up: [(b, t) => { b.pose(1, { snap: 99, rh: V3(-.34, 1.92 + t * .12, .16), lh: V3(.34, 1.92 + (1 - t) * .12, .16) }); b.root.position.set(0, t * .05, .42); }, 0, 1, 0, 4], kneel: [(b, t) => b.pose(1, { snap: 99, crouch: 1, rh: V3(-.2, 1.12, .42), lh: V3(.2, 1.08 + t * .02, .4), lean: .1 }), 0, 1], shoot: [(b, t) => b.pose(1, { snap: 99, rh: V3(-.2, 1.34, .42), lh: V3(.2, 1.3 + t * .02, .4), lean: .06 }), 0, 1], point: ['direct', .8, 3.2]
};

// ---------- furniture. Every set is one group, baked down to a mesh or two ----------
export class Kit { // adds parts in the space of a spot on the floor, facing yaw
  constructor(scene) { this.g = new THREE.Group(); this.scene = scene; this.at(0, 0, 0); }
  at(x, z, yaw = 0, y = 0) { this.x = x; this.z = z; this.yaw = yaw; this.y = y; this.c = Math.cos(yaw); this.s = Math.sin(yaw); return this; }
  put(o, x, y, z, rx = 0, rz = 0) { o.position.set(this.x + x * this.c + z * this.s, this.y + y, this.z - x * this.s + z * this.c); o.rotation.set(rx, this.yaw, rz, 'YXZ'); return o; }
  add(geo, c, x, y, z, rx, rz, ink) { const o = this.put(mesh(geo, c, 0, 0, 0, this.g), x, y, z, rx, rz); if (!ink) o.userData.trim = 1; return this; }
  box(w, h, d, c, x, y, z, rx, rz, ink) { return this.add(new THREE.BoxGeometry(w, h, d), c, x, y, z, rx, rz, ink); }
  sign(tex, w, h, x, y, z, rx) { this.scene.add(this.put(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide })), x, y, z, rx)); return this; }
  done() { bake(this.g, POLY); this.scene.add(this.g); this.g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); return this.g; }
  chair(towel) { // folding chair
    this.box(.48, .05, .44, DARK, 0, .48, -.05, 0, 0, 1).box(.48, .32, .045, DARK, 0, .88, -.33, -.14, 0, 1); for (const x of [-.23, .23]) this.box(.03, 1.12, .03, METAL, x, .53, -.17, -.33).box(.03, .62, .03, METAL, x, .25, -.12, .62); if (towel) this.box(.3, .4, .02, '#f2efe9', 0, .86, -.29, -.14).box(.3, .4, .02, '#f2efe9', 0, .86, -.38, -.14); return this;
  }
  bottle(x, y, z, c = '#4aa3d8') { return this.add(cyl(.035, .04, .15, 7), c, x, y + .075, z).add(cyl(.02, .02, .04, 6), '#f2efe9', x, y + .17, z); }
  cooler(c) { return this.box(.62, .4, .42, c, 0, .24, 0, 0, 0, 1).box(.66, .09, .46, '#f2efe9', 0, .49, 0, 0, 0, 1); }
  bag(c) { this.add(new THREE.CapsuleGeometry(.15, .36, 3, 8), c, 0, .16, 0, 0, Math.PI / 2, 1); return this.box(.05, .33, .32, BLACK, -.13, .16, 0).box(.05, .33, .32, BLACK, .13, .16, 0); }
  jug(c) { this.box(.5, .04, .4, METAL, 0, .62, 0); for (const x of [-.22, .22]) for (const z of [-.17, .17]) this.box(.03, .62, .03, METAL, x, .31, z); return this.add(cyl(.17, .15, .42, 10), c, 0, .85, 0, 0, 0, 1).add(cyl(.18, .18, .06, 10), '#f2efe9', 0, 1.08, 0).box(.05, .05, .08, BLACK, 0, .72, .17); }
  tripod(cam = 1, h = 1.32) { for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; this.add(cyl(.018, .018, h * 1.04, 5), '#343a45', Math.sin(a) * .2, h / 2, Math.cos(a) * .2, -Math.cos(a) * .3, Math.sin(a) * .3); } if (cam) this.box(.2, .24, .46, '#343a45', 0, h + .14, 0, 0, 0, 1).add(cyl(.09, .075, .2, 10), BLACK, 0, h + .15, .32, Math.PI / 2, 0, 1).add(cyl(.07, .07, .02, 10), '#5d86a8', 0, h + .15, .43, Math.PI / 2).box(.06, .06, .28, BLACK, 0, h + .33, .02).box(.05, .13, .16, BLACK, .14, h + .2, -.12); return this; }
  mic(x, y, z) { return this.add(cyl(.055, .06, .02, 8), BLACK, x, y + .01, z).add(cyl(.01, .01, .28, 5), BLACK, x, y + .13, z - .05, -.4).add(new THREE.SphereGeometry(.04, 7, 5), '#aab2bf', x, y + .27, z - .11); }
  table(w, h, d, c1) { // a cloth-covered table with a wooden top
    this.box(w, .06, d, '#8a6446', 0, h, 0, 0, 0, 1).box(w - .06, h - .04, .03, '#1d222c', 0, h / 2, d / 2 - .03); for (const x of [-1, 1]) this.box(.03, h - .04, d - .06, '#1d222c', x * (w / 2 - .03), h / 2, 0); for (let x = -w / 2 + .12; x < w / 2; x += .17) this.box(.05, h - .05, .02, '#272e3b', x, h / 2, d / 2 - .005); return this;
  }
  laptop(x, y, z) { return this.box(.32, .02, .22, '#aab2bf', x, y + .01, z).box(.32, .22, .015, '#aab2bf', x, y + .12, z + .13, .25); }
}
const crest = (g, t, x, y, s, c) => { g.save(); g.translate(x, y); g.fillStyle = c; if (LOGO[t.id]) { g.scale(s / 24, s / 24); g.translate(-12, -12); g.fill(new Path2D(LOGO[t.id]), 'evenodd'); } else { g.font = `italic 800 ${s * .8}px "Sofia Sans Extra Condensed",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t.ab || t.short || (t.name || 'BD').slice(0, 3).toUpperCase(), 0, 0); } g.restore(); };
export const pennant = t => canvasTex(128, 160, g => { g.clearRect(0, 0, 128, 160); g.beginPath(); g.moveTo(6, 0); g.lineTo(122, 0); g.lineTo(122, 116); g.lineTo(64, 156); g.lineTo(6, 116); g.fillStyle = t.c1; g.fill(); g.lineWidth = 8; g.strokeStyle = t.c2; g.stroke(); crest(g, t, 64, 62, 82, t.c2); });
const flagTex = (K, t, w, h, x, y, z) => { K.sign(pennant(t), w, h, x, y, z); const m = K.scene.children.at(-1).material; m.transparent = true; m.alphaTest = .4; };
export function crestSign(s, t, size, x, y, z) { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ transparent: true, map: canvasTex(256, 256, g => { g.clearRect(0, 0, 256, 256); g.lineJoin = 'round'; crest(g, t, 128, 128, 230, t.c1); }) })); m.position.set(x, y, z); s.add(m); return m; }
export const wall = t => canvasTex(1024, 512, g => { // press backdrop: team crest and made-up sponsors in a checker
  g.fillStyle = t.c1; g.fillRect(0, 0, 1024, 512); const A = ['KLOWDSTEP', 'WAVVO', 'BRIKK', 'COURTSIDE', 'ZEPHRO', 'JUICETON']; let n = 0; for (let r = 0; r < 5; r++) for (let i = 0; i < 9; i++) { const x = 62 + i * 113, y = 54 + r * 101; if ((r + i) % 2) crest(g, t, x, y, 74, t.c2); else { g.fillStyle = '#f2efe9'; g.fillRect(x - 46, y - 15, 92, 30); g.fillStyle = '#12161d'; g.font = 'italic 800 24px "Sofia Sans Extra Condensed",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(A[(n++ * 5 + r) % 6], x, y + 1); } } });
export const playTex = () => canvasTex(256, 176, g => { g.fillStyle = '#eef0ee'; g.fillRect(0, 0, 256, 176); g.strokeStyle = '#27496d'; g.lineWidth = 3; g.strokeRect(12, 12, 232, 152); g.strokeRect(98, 12, 60, 62); g.beginPath(); g.arc(128, 74, 28, 0, Math.PI); g.stroke(); g.beginPath(); g.arc(128, 26, 96, .1, Math.PI - .1); g.stroke(); g.strokeStyle = '#c23b2e'; g.lineWidth = 4; for (const [x, y] of [[60, 60], [190, 70], [128, 138]]) { g.beginPath(); g.moveTo(x - 7, y - 7); g.lineTo(x + 7, y + 7); g.moveTo(x + 7, y - 7); g.lineTo(x - 7, y + 7); g.stroke(); } g.beginPath(); g.moveTo(128, 128); g.quadraticCurveTo(70, 116, 66, 76); g.stroke(); });

const ANCHOR = { M: { skin: '#8d5a3b', hair: '#1b1512', style: 'fade', c1: '#22304a', tie: '#c23b2e' }, D: { skin: '#5d3826', hair: '#1b1512', style: 'bald', beard: 1, c1: '#6b7280', tie: '#d9a441' }, E: { skin: '#f1c9a5', hair: '#d5d8dc', style: 'fade', c1: '#6a4a32', tie: '#3f8f5a' }, F: { skin: '#4a2a1c', hair: '#1b1512', style: 'locs', c1: '#2f5d50', tie: '#f2efe9' }, W: { skin: '#dba678', hair: '#d9b45b', style: 'flat', c1: '#39424f', tie: '#2f6fd0' }, X: { skin: '#b97a4e', hair: '#2b1a14', style: 'long', c1: '#7a2f45', tie: 0 } };
export const person = (o = {}) => ({ ...makeLook(), band: 0, h: +rnd(.94, 1.02).toFixed(2), shoe: '#1b1512', ...o });
export const staffLook = (o = {}) => person({ fit: 'polo', c1: POLO, c2: '#f2efe9', pants: KHAKI, lan: 1, ...o });

// Everything on the floor of an arena. Returns the people so the match can move them.
export function sideline(scene, teams, crew, subs, Z = 0) { // Z: length of a full court, or 0 for the half court
  const out = { subs: [], team: [], crew: [], fans: [] }, K = new Kit(scene), rows = [4.62, 3.86, 3.1, 2.34]; // chairs, nearest the coach first
  for (const tm of [0, 1]) {
    const T = teams[tm], flip = Z && tm, sd = Z ? -1 : tm ? 1 : -1, X = sd * 8.95, yaw = -sd * Math.PI / 2, F = z => flip ? Z - z : z, G = a => flip ? Math.PI - a : a, warm = { fit: 'warm', c1: T.c1, c2: T.c2 };
    [5.38, ...rows, 1.58].forEach((z, i) => K.at(X, F(z), yaw).chair(i === 5));
    out.team.push([new Extra(scene, staffLook({ set: 1, board: 1 }), X, F(5.38), yaw, POSE.type, POSE.sit), tm]);
    subs[tm].forEach((lk, i) => out.subs.push({ e: new Extra(scene, { ...lk, ...warm }, X, F(rows[i]), yaw, POSE.sit, i ? POSE.up : POSE.clap), tm, i }));
    for (const z of rows.slice(subs[tm].length)) out.team.push([new Extra(scene, { ...makeLook(), ...warm, tow: rnd() < .6 }, X, F(z), yaw, POSE.sit, z < 3 ? POSE.up : POSE.clap), tm]);
    out.team.push([new Extra(scene, staffLook({ board: 1, set: 1 }), sd * 8.75, F(7.75), yaw, POSE.write), tm]);
    K.at(X, F(.78), yaw).cooler('#c4602c'); K.at(X + sd * .05, F(.02), yaw).jug('#d9772c'); K.at(sd * 8.2, F(.75), G(yaw + .5)).bag(T.c1); K.at(X, F(1.58), yaw); K.box(.26, .06, .3, '#f2efe9', 0, .53, 0); K.at(sd * 8.35, flip ? Z - 8 : 0, yaw); for (const z of [5.0, 4.2, 3.5, 2.7]) K.bottle(-sd * -z, 0, 0);
    K.at(sd * 9.05, F(9.1), G(yaw + sd * .35)); for (const x of [-.62, .62]) K.box(.05, 1.75, .05, METAL, x, .9, 0).box(.05, .05, .5, METAL, x, .06, 0); K.box(1.3, .9, .04, METAL, 0, 1.3, 0, 0, 0, 1).sign(playTex(), 1.2, .82, 0, 1.3, .03);
  }
  const dx = Z ? -8.75 : 5.35, dz = Z ? Z / 2 : -1.02, dy = Z ? Math.PI / 2 : 0; K.at(dx, dz, dy).table(2.5, .78, .62).laptop(-.86, .81, -.02).mic(-.42, .81, .02).mic(.52, .81, .02).box(.5, .32, .04, BLACK, 1, 1.03, .06, 0, 0, 1).box(.06, .1, .06, BLACK, 1, .86, .06).box(.2, .005, .26, '#f2efe9', -.1, .82, -.05).box(.2, .005, .26, '#f2efe9', .25, .82, -.08); for (const x of [-.75, .75]) flagTex(K, teams[x > 0 ? 1 : 0], .4, .5, x, .5, .33);
  crew.forEach((id, i) => { const off = i ? .5 : -.45, x = Z ? dx - .66 : dx + off, z = Z ? dz - off : dz - .66, L = ANCHOR[id]; K.at(x, z, dy).chair(); out.crew.push({ id, e: new Extra(scene, { fit: 'suit', c2: '#f2efe9', set: 1, shoe: BLACK, h: 1, ...L }, x, z, dy + (i ? -.12 : .12), POSE.desk, POSE.talk) }); });
  K.at(7.55, -1.35, -.75).tripod(); K.at(-7.75, -1.2, .8).tripod(); out.team.push([new Extra(scene, staffLook({ set: 1, c1: DARK, pants: BLACK, lan: 0 }), -8.12, -1.6, .8, POSE.shoot), -1]);
  out.flash = [-2.5, 2.35].map(x => { const yaw = x < 0 ? .35 : -.35; out.team.push([new Extra(scene, staffLook({ camera: 2, c1: pick(['#3f8f5a', '#c2514a', '#39424f']), lan: 0, pants: '#2b303a' }), x, -1.05, yaw, POSE.kneel), -1]); const f = mesh(new THREE.OctahedronGeometry(.15, 0), new THREE.MeshBasicMaterial({ color: '#ffffff' }), x + Math.sin(yaw) * .75, 1.2, -.35, scene); f.castShadow = false; f.scale.setScalar(0); return f; });
  for (const x of [3.35, 7.0]) K.at(x, -.55, x < 5 ? .3 : -.3).box(.46, .24, .3, BLACK, 0, .13, 0, -.5, 0, 1);
  for (const x of [-5.75, -4.95, -4.15]) { K.at(x, -1.5).chair(); out.fans.push(new Extra(scene, person({ fit: pick(['polo', 'warm', 'tee']), c1: pick([teams[0].c1, teams[1].c1, '#e9e6e0', '#d9a441']), c2: '#f2efe9', pants: pick(['#27496d', '#39424f', KHAKI]), shoe: pick(['#ffffff', '#c23b2e']), cap: rnd() < .4 ? teams[0].c1 : 0 }), x, -1.5, 0, POSE.laugh, POSE.clap)); }
  K.done(); return out;
}
