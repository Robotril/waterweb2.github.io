// The tailor. Every jacket, hat, bag and uniform in wardrobe.js and poly.js is cut for the first, blocky body; here each piece is measured, taken in to fit the sculpted one, and hung on its bones so it bends where the person bends.
import { THREE, V3, clamp, lerp } from './core.js';
import { Baller } from './baller.js';
import { polyBody } from './poly.js';
import { outfit } from './wardrobe.js';
const sm = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, DOWN = V3(0, -1, 0), A = V3(), in_ = V3(), M4 = new THREE.Matrix4(), HIP = .93;
const line = L => y => { if (y <= L[0][0]) return L[0].slice(1); for (let i = 1; i < L.length; i++) if (y <= L[i][0]) { const p = L[i - 1], q = L[i], t = (y - p[0]) / (q[0] - p[0]); return p.slice(1).map((v, j) => lerp(v, q[j + 1], t)); } return L.at(-1).slice(1); };
const TRUNK = line([[-.34, .92, .84, -.004], [-.05, .90, .84, .006], [.08, .86, .80, .010], [.2, .84, .78, .004], [.38, .76, .70, -.010], [.5, .74, .66, -.016], [.6, .70, .64, -.020], [.68, .72, .68, -.022]]); // height on the old body: width, depth, and how far back the middle sits
export const SMART = new Set(['slide']);
export function full(k) { // the finishing touches Baller.make puts on a look before it is drawn
  if (k.fit === 'suit' && !k.wr) k = { ...k, ...outfit(k, { jk: 'suit', jc: k.c1, tp: k.tie ? 'tie' : 'shirt', tc: k.c2 || '#f2efe9', t2: k.tie || '#c23b2e', pn: 'dress', pc: k.pants || '=', sh: 'drs', sc: k.shoe || '#14181f' }, { c1: k.c1, c2: k.c2 }) };
  return { skin: '#8d5a3b', hair: '#1b1512', style: 'fade', c1: '#e4432d', c2: '#ffffff', shoe: '#ffffff', ...k };
}
export const covers = k => { const w = k.wr, long = k.fit === 'warm' || k.fit === 'suit' || k.fit === 'hoodie' || !!w?.arm, pants = k.fit !== 'cheer' && w?.pn !== 'short'; return { arm: long ? 2 : k.fit === 'cheer' || w?.tp === 'tank' && w.bare ? 0 : 1, leg: pants ? 1 : 0 }; };
// Adds the clothes to H (a Heap from body.js). M: the model, cell: gives a colour its place in the swatch. Returns printed cloth, which needs a picture of its own
export function tailor(H, M, k, cell) {
  const B = Object.create(Baller.prototype); B.root = new THREE.Group(); B.look = k; const G = []; polyBody(B, { ...k, h: 1, bulk: 1, live: 0, nude: 1, num: k.fit === 'cheer' ? k.num : null }, () => { });
  const cheer = k.fit === 'cheer', plain = !k.wr, J = M.joints, own = new Map([[B.body, 'b'], [B.head, 'head'], [B.root, 'root']]), sk = new THREE.Color(k.skin), print = [], cv = covers(k), hex = new Map(), name = (r, g, b) => { const i = Math.round(r * 255) << 16 | Math.round(g * 255) << 8 | Math.round(b * 255); let c = hex.get(i); if (c === undefined) hex.set(i, c = cell('#' + new THREE.Color(r, g, b).getHexString())); return c; };
  for (const s of [1, -1]) { own.set(B.arm[s].u, 'u' + s); own.set(B.arm[s].f, 'f' + s); own.set(B.leg[s].u, 'l' + s); own.set(B.leg[s].f, 'n' + s); own.set(B.leg[s].ft, 't' + s); }
  const turn = {}; for (const s of [1, -1]) for (const [n, i] of [['u', 0], ['f', 1]]) turn[n + s] = new THREE.Quaternion().setFromUnitVectors(DOWN, V3(...M.dirs[s][i]));
  const sneak = !k.wr || !SMART.has(k.wr.sh), len = M.arm / .3;
  const place = (n, p, far) => { // old point in, new point and the bones that carry it out
    const s = n.endsWith('-1') ? -1 : 1, g = n[0], i = s > 0 ? '1' : '-1'; let { x, y, z } = p;
    if (n === 'b') { let [w, d, c] = TRUNK(y); if (plain) { const b = sm(.2, .42, y) * (1 - sm(.56, .63, y)); w += b * .19; d += b * .08; } const X = x * w, Y = HIP + y * .885, wt = {}, th = .7 * sm(.90, .60, Y), pe = 1 - sm(.96, 1.12, Y), cl = .5 * sm(.12, .19, Math.abs(X)) * sm(1.28, 1.40, Y), r = sm(-.07, .07, X); wt.chest = (1 - pe) * (1 - cl); wt[X > 0 ? 'cl-1' : 'cl1'] = (1 - pe) * cl; wt.pelvis = pe * (1 - th); if (th) { wt['th-1'] = pe * th * r; wt.th1 = pe * th * (1 - r); } return [[X, Y, z * d + c], wt]; }
    if (n === 'head') { const e = y - .018; return [[x * .535, 1.682 + e * (e > 0 ? .64 : .60), .012 + z * .545], { head: 1 }]; }
    if (n === 'root') return [[x * .8, y * .97, z * .8 + .02], p.lap ? { pelvis: 1 } : { chest: 1 }];
    if (g === 'u' || g === 'f') { if (g === 'u' && y > -.06) { const h = sm(-.06, .056, y); x *= 1 - h * .22; z *= 1 - h * .12; y = y > 0 ? y * .5 - .004 : y - .004 * h; A.set(-(s > 0 ? -1 : 1) * .024 * h, 0, 0); in_.copy(A); } else in_.set(0, 0, 0); const j = V3(...J[(g === 'u' ? 'ua' : 'fa') + i]), t = -y / .3, q = A.set(x * .74, y * len, z * .74).applyQuaternion(turn[n]).add(j).add(in_), wt = {}; if (g === 'u') { const c = .5 * (1 - sm(-.1, .25, t)), e = .5 * sm(.8, 1.05, t); wt['cl' + i] = c; wt['ua' + i] = 1 - c - e; wt['fa' + i] = e; } else if (far) wt['ha' + i] = 1; else { const e = .5 * (1 - sm(-.05, .2, t)); wt['ua' + i] = e; wt['fa' + i] = 1 - e; } return [q.toArray(), wt]; }
    if (g === 'l') { if (cheer) { x *= .82; z *= .84; } const t = -y / .47, pe = .75 * (1 - sm(-.12, .2, t)), e = .5 * sm(.86, 1.03, t); return [[J['th' + i][0] + x * .87, HIP + y, z * .86], { pelvis: pe, ['th' + i]: 1 - pe - e, ['sh' + i]: e }]; }
    if (g === 'n') { const t = -y / .41, e = .5 * (1 - sm(-.03, .16, t)); return [[J['th' + i][0] + x * .85, .46 + y, z * .80 - .004], { ['th' + i]: e, ['sh' + i]: 1 - e }]; }
    return [[J['ft' + i][0] + x * 1.02, .05 + y * (y < 0 ? .675 : .95), z * 1.06], { ['ft' + i]: 1 }];
  };
  const put = (g, n) => { for (const o of g.children) { if (own.has(o)) { put(o, own.get(o)); continue; } if (o.isGroup) { put(o, n); continue; } if (!o.isMesh) continue;
    if (n[0] === 't' && sneak) continue; // trainers come from the same last as the players'
    let e = o; M4.identity(); while (e && !(own.has(e) && own.get(e) === n)) { e.updateMatrix(); M4.premultiply(e.matrix); e = e.parent; }
    const Q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, P = Q.attributes.position, C = o.material.vertexColors || Q.attributes.color ? Q.attributes.color : null, U = o.material.map ? Q.attributes.uv : null, V = [], mc = o.material.color; let top = -9; for (let i = 0; i < P.count; i++) { const v = V3().fromBufferAttribute(P, i).applyMatrix4(M4); V.push(v); top = Math.max(top, v.y); }
    const far = n[0] === 'f' && top < -.2, lap = n === 'root' && k.lap && top < 1, flip = M4.determinant() < 0; let pr = null; if (U) { pr = { map: o.material.map, p: [], w: [], uv: [] }; print.push(pr); }
    for (let i = 0; i < P.count; i += 3) { const L = flip ? [i, i + 2, i + 1] : [i, i + 1, i + 2]; let c = 0; if (!pr) { const r = C ? [C.getX(i), C.getY(i), C.getZ(i)] : [mc.r, mc.g, mc.b]; if (C && Math.abs(r[0] - sk.r) + Math.abs(r[1] - sk.g) + Math.abs(r[2] - sk.b) < .004 && (n[0] !== 'l' || cv.leg) && !(plain && n === 'b')) continue; c = name(...r); }
      for (const j of L) { V[j].lap = lap; const [q, w] = place(n, V[j], far); if (pr) { pr.p.push(q); pr.w.push(w); pr.uv.push(U.getX(j), U.getY(j)); } else { H.p.push(q); H.w.push(w); H.c.push(c); H.a.push(1); H.m.push(null); } } } } };
  put(B.root, 'root'); B.root.traverse(o => o.geometry?.dispose()); return print;
}
// Shoes that are not trainers are made on the same last as the players', in one colour with a dark sole
export function last(w) { const d = (c, k) => '#' + new THREE.Color(c).lerp(new THREE.Color(new THREE.Color(c).getHSL({}).l < .12 ? '#ffffff' : '#000000'), new THREE.Color(c).getHSL({}).l < .12 ? k * .35 : k).getHexString(), c = w.sc, hi = { boot: 'high', chel: 'mid', high: 'high' }[w.sh] || 'low', plain = ['drs', 'loaf', 'chel', 'boot'].includes(w.sh); return plain ? { plain: 1, shoe: hi, shoeA: c, shoeB: d(c, w.sh === 'drs' ? .14 : .05), shoeC: d(c, w.sh === 'chel' ? .3 : .2), sole: w.sh === 'boot' ? '#6d4a2c' : '#17181c', lace: w.sh === 'boot' ? '#d9c49a' : d(c, .25), bar: w.sh === 'loaf' } : { shoe: hi, shoeA: c }; }
