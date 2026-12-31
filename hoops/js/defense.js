// Team defense: the schemes, where each one puts five players, and how a coach picks between them. Spots are drawn at the near basket (hoop at 0, 1.6; three-point arc 6.7 from it) and mirrored for the other end.
import { rnd, pick, clamp, lerp } from './core.js';
// z: zone spots, listed from the smallest defender to the biggest. m: how many of the smallest skip the zone and chase the best scorers. up: how far out they meet the ball. trap: send two at it
export const SCHEMES = {
  man: { n: 'Man to man', g: 'Man', d: 'Everyone guards one opponent, matched by size. The all-purpose choice.' },
  pack: { n: 'Sagging man', g: 'Man', d: 'Man to man with a step back. Shuts off drives, gives up open jumpers.' },
  switch: { n: 'Switching man', g: 'Man', d: 'Swap opponents on every screen, so nobody comes off one open. Can leave a small guarding a big.' },
  z23: { n: '2-3 zone', g: 'Zone', z: [[-1.9, 6.7], [1.9, 6.7], [-3.9, 3.1], [3.9, 3.1], [0, 2.7]], d: 'Two up top, three along the baseline. Protects the rim, the corners and the glass.' },
  z32: { n: '3-2 zone', g: 'Zone', z: [[0, 7.8], [-4.1, 6.3], [4.1, 6.3], [-2, 3], [2, 3]], d: 'Three across the top to pressure wing shooters. The corners are the soft spot.' },
  z131: { n: '1-3-1 zone', g: 'Zone', z: [[0, 8.2], [-4.2, 5.2], [4.2, 5.2], [0, 2.4], [0, 4.9]], trap: 'corner', d: 'Long arms in the passing lanes. Pushes the ball to the corners and traps it there.' },
  z212: { n: '2-1-2 zone', g: 'Zone', z: [[-2.5, 7], [2.5, 7], [-2.7, 2.7], [2.7, 2.7], [0, 4.6]], d: 'A body in the middle of the lane. Good against post play and baseline cuts.' },
  z122: { n: '1-2-2 zone', g: 'Zone', z: [[0, 8.1], [-3.5, 5.9], [3.5, 5.9], [-2.2, 2.8], [2.2, 2.8]], d: 'The jug. One on the ball, two on the wings, two at home.' },
  match: { n: 'Match-up zone', g: 'Zone', z: [[-1.9, 6.7], [1.9, 6.7], [-3.9, 3.1], [3.9, 3.1], [0, 2.7]], tight: 1, d: 'Starts as a 2-3, then every defender picks up whoever is in their area. Cutters can slip through.' },
  box1: { n: 'Box and one', g: 'Combination', m: 1, z: [[-2.2, 5.7], [2.2, 5.7], [-2.1, 2.8], [2.1, 2.8]], d: 'One defender follows their best scorer everywhere. Four guard the lane in a square.' },
  dia1: { n: 'Diamond and one', g: 'Combination', m: 1, z: [[0, 6.4], [-2.8, 4.2], [2.8, 4.2], [0, 2.4]], d: 'One defender follows their best scorer. Four guard the lane in a diamond.' },
  tri2: { n: 'Triangle and two', g: 'Combination', m: 2, z: [[0, 5], [-2.2, 2.7], [2.2, 2.7]], d: 'Two defenders follow their two best scorers. Three guard the lane.' },
  half: { n: 'Half-court press', g: 'Press', up: 15, trap: 'half', d: 'Pick up the ball at half court and trap it by the sideline. Forces turnovers without giving up the whole floor.' },
  press: { n: 'Full-court press', g: 'Press', up: 25, trap: 'full', d: 'Pressure from the inbound pass on. Tires everyone out. Beat it once and it is a layup.' }
};
export const DKEYS = Object.keys(SCHEMES), dname = k => (SCHEMES[k] || SCHEMES.man).n;
export const DGROUPS = ['Man', 'Zone', 'Combination', 'Press'].map(g => [g, DKEYS.filter(k => SCHEMES[k].g === g)]);
export const dOptions = v => DGROUPS.map(([g, L]) => `<optgroup label="${g === 'Man' ? 'Man to man' : g}">${L.map(k => `<option value="${k}"${k === v ? ' selected' : ''}>${SCHEMES[k].n}</option>`).join('')}</optgroup>`).join('');
export function diagram(k) { // the coach's drawing: crosses are defenders, circles are the players they follow
  const s = SCHEMES[k], X = (x, z) => `<path d="M${x - .4} ${z - .4}l.8 .8m0-.8l-.8 .8" class="x"/>`, O = (x, z) => `<circle cx="${x}" cy="${z}" r=".42" class="o"/>`, off = [[0, 9.2], [-5, 7.6], [5, 7.6], [-5.6, 2.6], [2.6, 3.4]], P = s.z ? [...s.z.map(q => X(...q)), ...(s.m ? off.slice(1, 1 + s.m).map(([x, z]) => O(x, z) + X(x * .84, z - .5)) : [])] : k === 'press' || k === 'half' ? [O(-5.6, 9.9), X(-4.6, 9.3), X(-6, 8.7), X(-1, 7), X(3, 6), X(0, 3.4), `<path d="M-7.4 6.6V11.2h2.6V6.6z" class="t"/>`] : off.map(([x, z]) => { const g = k === 'pack' ? .62 : .84; return O(x, z) + X(x * g, 1.6 + (z - 1.6) * g); }).concat(k === 'switch' ? '<path d="M-4 6.4Q-2 5.6 -.4 7.4m-.1-.9v.9h-.9" class="a"/>' : '');
  return `<svg class="dgm" viewBox="-7.6 -.2 15.2 11.6" aria-hidden="true"><path class="l" d="M-7.5 0H7.5V11.3H-7.5zM-2.45 0V5.8H2.45V0M-1.8 5.8A1.8 1.8 0 0 0 1.8 5.8M-6.6 0V2.75A6.7 6.7 0 0 0 6.6 2.75V0M-.9 1.2H.9"/>${P.join('')}</svg>`;
}

// ---------- what a coach believes in ----------
// ds: [what they run, what they change to, what they run when they are behind late]
const BELIEF = [['man', 'switch', 'half'], ['man', 'z23', 'press'], ['pack', 'z212', 'half'], ['z23', 'match', 'half'], ['z32', 'man', 'press'], ['z131', 'man', 'press'], ['switch', 'box1', 'half'], ['match', 'man', 'half'], ['half', 'man', 'press'], ['man', 'dia1', 'press'], ['z122', 'pack', 'half'], ['press', 'man', 'press']];
export const beliefs = i => [...BELIEF[i === undefined ? Math.floor(rnd(BELIEF.length)) : ((i % BELIEF.length) + BELIEF.length) % BELIEF.length]];
export const styleText = c => { const s = SCHEMES[c?.ds?.[0]] || SCHEMES.man; return { Man: 'A man-to-man coach', Zone: 'A zone coach', Combination: 'Loves a junk defense', Press: 'Lives on pressure' }[s.g] + `: ${s.n.toLowerCase()}, then ${dname(c?.ds?.[1]).toLowerCase()}`; };
export const placeStyle = t => /zone/i.test(t) ? 'z23' : /pressure the ball|pressure defense/i.test(t) ? 'press' : /switch/i.test(t) ? 'switch' : /half-court defense/i.test(t) ? 'pack' : /defense earns/i.test(t) ? 'match' : null; // schools and clubs that already describe themselves
// How well a defense suits a roster: k(attr) is the starting five's average
export const suits = (d, k) => { const s = SCHEMES[d] || SCHEMES.man; return ({ Man: d === 'pack' ? k('reb') - 60 : d === 'switch' ? (k('def') + k('spd')) / 2 - 62 : 0, Zone: (k('reb') + k('def')) / 2 - 61 + (s.tight ? (k('def') - 62) * .3 : 0), Combination: k('def') - 65, Press: k('spd') - 63 }[s.g]) / 14; };
// Between possessions the bench looks at what is hurting them. Returns a new scheme, or nothing
export function rethink(m, tm) {
  const c = m.o.teams[tm].coach, ds = c?.ds; if (!ds || m.o.n < 5 || m.t - (m.dcT?.[tm] ?? -20) < 38) return null; const now = m.dtac[tm], F = m.ps.filter(p => p.tm !== tm), down = m.score[1 - tm] - m.score[tm], late = m.last && m.left < Math.max(40, m.o.half * .4), S = m.recentD?.[tm] || [], n = S.length, three = S.filter(s => s === 3).length, paint = S.filter(s => s === 1).length, hot = F.filter(p => p.hot >= 3 || p.s.pts >= 10 && p.s.pts > m.score[1 - tm] * .45).sort((a, b) => b.s.pts - a.s.pts);
  let k = null; if (late && down >= 3 && down < 16) k = ds[2]; else if (late && down < 0 && SCHEMES[now].g === 'Press') k = ds[0]; else if (hot.length > 1 && rnd() < .5) k = 'tri2'; else if (hot.length && SCHEMES[now].g !== 'Combination' && rnd() < .55) k = c.def > 60 && rnd() < .5 ? 'dia1' : 'box1'; else if (n >= 4 && three >= 3) k = SCHEMES[now].g === 'Zone' ? pick(['man', 'z32', 'match']) : 'switch'; else if (n >= 4 && paint >= 3) k = SCHEMES[now].g === 'Man' ? pick(['z23', 'z212', 'pack']) : 'pack'; else if (n >= 5 && m.run[1 - tm] >= 6) k = ds[1]; else if (!hot.length && SCHEMES[now].g === 'Combination') k = ds[0];
  if (!k || k === now) return null; if (m.recentD) m.recentD[tm] = []; return k;
}

// ---------- on the floor ----------
export const scheme = (m, tm) => { const k = m.dtac[tm], s = SCHEMES[k] || SCHEMES.man; return m.o.n === 5 ? s : s.z ? SCHEMES.man : s; };
const val = p => Math.max(p.a.three, p.a.mid, p.a.fin) + p.s.pts * 1.5 + (p.hot || 0) * 3;
export function assign(m, tm) { // before each possession: who has which spot, and who is chasing a scorer
  const s = scheme(m, tm), D = m.ps.filter(p => p.tm === tm).sort((a, b) => m.size(a) - m.size(b)); D.forEach(p => { p.slot = null; p.tail = null; }); if (!s.z) return;
  let L = [...D]; if (s.m) { const top = m.ps.filter(p => p.tm !== tm).sort((a, b) => val(b) - val(a)).slice(0, s.m); for (const q of top) { const d = L.filter(p => !p.big).sort((a, b) => b.a.def + b.a.spd * .4 - Math.abs(m.size(b) - m.size(q)) * .15 - (a.a.def + a.a.spd * .4 - Math.abs(m.size(a) - m.size(q)) * .15))[0] || L[0]; d.tail = q; const was = d.man, own = q.man; d.man = q; q.man = d; if (was && was !== q && own && own !== d) { was.man = own; own.man = was; } L = L.filter(p => p !== d); } }
  L.forEach((p, i) => p.slot = s.z[i] || s.z[s.z.length - 1]);
}
const at = (m, p, T) => [p.pos.x, m.mz(p.pos.z, T)], far = (x, z, a, b) => Math.hypot(x - a, z - b);
const holder = m => m.h || (m.b?.st === 'pass' && m.b.to?.tm === m.off ? m.b.to : null); // a zone moves while the pass is in the air
export function shifted(m, p, T) { // the whole zone slides toward the ball
  const [x, z] = p.slot, H = holder(m), b = H ? at(m, H, T) : [m.ball.position.x, m.mz(m.ball.position.z, T)], bx = clamp(b[0], -7, 7), deep = clamp((8 - b[1]) / 6); return [clamp(x + bx * (z > 4.5 ? .3 : .24) * (Math.sign(x) === -Math.sign(bx) && Math.abs(x) > 1 ? 1.25 : 1), -6.4, 6.4), clamp(z - deep * (z > 4.5 ? .9 : .1), 2.2, 9)];
}
export function onBall(m, tm) { // which zone defender has the ball right now; they keep it until someone is clearly closer
  const h = holder(m), T = m.off; if (!h || h.tm === tm) return null; const [x, z] = at(m, h, T), D = m.ps.filter(p => p.tm === tm && p.st !== 'stun' && !p.fall), was = m.cov?.[tm], tail = D.find(p => p.tail === h); if (tail) return (m.cov ??= [])[tm] = tail; let b = null, bs = 99; for (const p of D) { if (p.tail) continue; if (p.human >= 0) { if (far(...at(m, p, T), x, z) < 1.7) { b = p; bs = -1; } continue; } const q = p.slot ? shifted(m, p, T) : at(m, p, T), s = far(q[0], q[1], x, z) * .6 + far(...at(m, p, T), x, z) * .4 - (p === was ? .7 : 0); if (s < bs) { bs = s; b = p; } }
  return (m.cov ??= [])[tm] = b;
}
// The spot a zone or combination defender should be in. Coordinates come back at the near basket
export function zoneSpot(m, p) {
  const T = m.off, s = scheme(m, p.tm), h = holder(m), cov = onBall(m, p.tm); if (p.tail) { const q = p.tail, [x, z] = at(m, q, T), l = far(x, z, 0, 1.6) || 1, g = q === h ? 1.05 : Math.min(1.1, l * .22), k = Math.min(1, g / l); return { x: x * (1 - k), z: z + (1.6 - z) * k, on: q === h, run: z > 11 ? 0 : 1 }; }
  let [x, z] = shifted(m, p, T); if (h && cov === p) { const [bx, bz] = at(m, h, T), l = far(bx, bz, 0, 1.6) || 1, reach = p.slot[1] > 4.5 || m.sc > m.o.shot - 6 ? 10.2 : 8.4; if (l < reach) { const g = l > 7.6 ? 1.5 : l < 5 ? .85 : 1.1, k = Math.min(.9, g / l); return { x: bx * (1 - k), z: bz + (1.6 - bz) * k, on: true, run: far(...at(m, p, T), bx, bz) > 1.7 ? 1 : 0 }; } return { x: lerp(x, bx * .6, .4), z: Math.min(9.4, z + 1), on: false }; }
  if (h && s.trap === 'corner') { const [bx, bz] = at(m, h, T); if (Math.abs(bx) > 4.6 && bz < 4.8 && cov) { const L = m.ps.filter(q => q.tm === p.tm && q !== cov && !q.tail && q.human < 0).sort((a, b) => far(...at(m, a, T), bx, bz) - far(...at(m, b, T), bx, bz)); if (L[0] === p) return { x: bx * .84, z: bz + 1.05, on: true, run: 1, trap: 1 }; } }
  let best = null, bs = s.tight ? 3.3 : 2.5; for (const q of m.foes(p)) { if (q === h || m.ps.some(d => d.tail === q)) continue; const [qx, qz] = at(m, q, T); if (qz > 10) continue; const cut = q.cut === 1 && qz < 7 || far(qx, qz, 0, 1.6) < 3.2, r = far(qx, qz, x, z) - (cut ? 1.1 : 0); if (r < bs) { bs = r; best = [qx, qz, cut ? 1.5 : clamp((q.a.three - 36) / 32, .15, 1)]; } } // somebody in my area; players who cannot shoot get less respect
  if (best) { const k = (s.tight ? .8 : .56) * best[2] * (p.slot[0] === 0 && p.slot[1] < 3 && best[2] < 1 ? .4 : 1), l = far(best[0], best[1], 0, 1.6) || 1, g = Math.min(.45, .9 / l); x = lerp(x, best[0] * (1 - g), k); z = lerp(z, best[1] + (1.6 - best[1]) * g, k); }
  const [hx, hz] = h ? at(m, h, T) : [0, 12], inn = clamp((6.8 - far(hx, hz, 0, 1.6)) / 2.6); if (inn) { const tx = p.slot[1] > 4.5 ? clamp(hx * .5 + Math.sign(p.slot[0]) * .9, -3, 3) : p.slot[0] * .38 + hx * .2, tz = p.slot[1] > 4.5 ? 5 : 2.9; x = lerp(x, tx, inn * .7); z = lerp(z, tz, inn * .7); } // the ball is in the lane: everybody drops
  const [px, pz] = at(m, p, T), back = h && m.full && far(px, pz, 0, 1.6) > far(hx, hz, 0, 1.6) - 1.5 && pz > z + 1; if (back) { x *= .4; z = 3; } return { x, z, on: false, run: back || far(px, pz, x, z) > (inn ? 1 : 3) ? 1 : 0 }; // get back first, find the spot after
}
export function trapper(m, p) { // in a press, the second defender comes when the ball is near a line
  const s = scheme(m, p.tm), h = m.h, T = m.off; if (!s.trap || s.z || !h || h.tm === p.tm || h.man === p || !m.full || h.st === 'fly' || h.st === 'shoot') return false; const [x, z] = at(m, h, T), hot = Math.abs(x) > 4.3 && (s.trap === 'full' ? z > 9.5 : z > 8 && z < 15) || s.trap === 'full' && z > 23.5; if (!hot) return false; const L = m.ps.filter(q => q.tm === p.tm && q !== h.man && !q.big && q.st === 'free' && q.human < 0).sort((a, b) => far(...at(m, a, T), x, z) - far(...at(m, b, T), x, z)); return L[0] === p && far(...at(m, p, T), x, z) < 7;
}
export const crowded = (m, h) => m.foes(h).filter(q => q.st === 'free' && Math.hypot(q.pos.x - h.pos.x, q.pos.z - h.pos.z) < 1.75).length > 1; // two bodies on the ball: passes get away
