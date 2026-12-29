import { gmsc, none, add } from './metrics.js';
import { getMode } from './core.js';
const reelBtn = () => { const n = getMode()?.clips?.length; return n ? `<button data-a="hlgo" class="accent">Highlights (${n})</button>` : ''; };
// Shared pieces of UI: 3D portraits, foil cards, badges, the tactics board and the post-game summary.
import { THREE, V3, renderer, esc, clamp } from './core.js';
import { Baller } from './baller.js';
import { chart } from './hud.js';
import { LOGO, POS, pills, tier, geared, ovr, link } from './data.js';

let rt, sc, cam, buf, lut; const cache = new Map();
export function portrait(look) { // renders a player's head and shoulders with the game's own renderer
  const key = JSON.stringify(look); if (cache.has(key)) return cache.get(key); const N = 176;
  if (!rt) { rt = new THREE.WebGLRenderTarget(N, N, { samples: 4 }); sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x3a4250, 1.9)); const d = new THREE.DirectionalLight(0xfff4e2, 2.6); d.position.set(-3, 4, 5); const e = new THREE.DirectionalLight(0xbfd4ff, 1.4); e.position.set(4, 3, -3); sc.add(d, e); cam = new THREE.PerspectiveCamera(17.5, 1, .1, 20); buf = new Uint8Array(N * N * 4); lut = Uint8Array.from({ length: 256 }, (_, i) => { const v = i / 255; return Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055)); }); }
  const b = new Baller({ ...look, h: 1, cel: 1 }); b.place(0, 0, 0, .42); b.pose(1, {}); sc.add(b.root); cam.position.set(0, 1.86, 3.5); cam.lookAt(0, 1.79, 0);
  const a = renderer.getClearAlpha(); renderer.setClearAlpha(0); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(sc, cam); renderer.readRenderTargetPixels(rt, 0, 0, N, N, buf); renderer.setRenderTarget(null); renderer.setClearAlpha(a); sc.remove(b.root); b.root.traverse(o => { o.geometry?.dispose(); if (o.material?.map) { o.material.map.dispose(); o.material.dispose(); } });
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = ((N - 1 - y) * N + x) * 4, o = (y * N + x) * 4; for (let k = 0; k < 3; k++) im.data[o + k] = lut[buf[i + k]]; im.data[o + 3] = buf[i + 3]; } g.putImageData(im, 0, 0);
  if (cache.size > 90) cache.delete(cache.keys().next().value); const u = c.toDataURL(); cache.set(key, u); return u;
}
export const face = (p, t) => portrait({ ...geared(p, t?.c2), c1: t?.c1 || '#2a313d', c2: t?.c2 || '#f2efe9' });
export const pos = p => POS[p.build] || 'SF', posPill = p => `<i class="pos">${pos(p)}</i>`;
export const statPills = a => `<div class="pills">${pills(a).map(([k, v]) => `<span><em>${k}</em>${v}</span>`).join('')}</div>`;
export const logo = (t, c = 'currentColor') => LOGO[t?.id] ? `<svg class="logo" viewBox="0 0 24 24" aria-hidden="true"><path fill="${c}" fill-rule="evenodd" d="${LOGO[t.id]}"/></svg>` : `<b class="logo">${esc(t?.ab || '')}</b>`;
export const pcard = (p, t, tag = '') => { const o = ovr(p.attr), k = tier(o); return `<div class="pc ${k.toLowerCase()}" style="--c:${t?.c1 || '#2a313d'}"><div class="pcin"><div class="pch"><b>${o}</b>${posPill(p)}<small>${k}</small></div><img src="${face(p, t)}" alt="" width="176" height="176"><h4>${esc(p.name)}</h4><p>${esc(tag || p.build)}</p>${statPills(p.attr)}</div></div>`; };

// ---------- badges and the post-game summary ----------
const BADGE = [['Splash', p => p.tpm >= 3], ['Lockdown', p => p.stl + p.blk >= 3], ['Glass cleaner', p => p.reb >= 6], ['Dimer', p => p.ast >= 4], ['Rim wrecker', p => p.dnk >= 2], ['Ankle taker', p => p.ank >= 2], ['Closer', p => p.cl >= 6]];
export const badges = p => BADGE.filter(b => b[1](p)).map(b => b[0]);
const star = on => `<svg class="star ${on ? 'on' : ''}" viewBox="0 0 24 24"><path d="M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.2L12 18l-6.3 3.5L7 14.3l-5.2-5 7.1-.9z"/></svg>`;
// Best line of the night by Game Score, and two sentences that only say what the box says
const pog = r => { const w = r.win ? 0 : 1, L = r.box.filter(p => p.tm === w); return L.length ? L.sort((a, b) => gmsc({ ...none(), ...b }) - gmsc({ ...none(), ...a }))[0] : null; };
function story(r, A, B) { const f = [0, 1].map(t => r.box.filter(p => p.tm === t).reduce((a, p) => add(a, { ...none(), ...p }), none())), w = r.win ? 0 : 1, W = [A, B][w], L = [A, B][1 - w], x = f[w], y = f[1 - w], m = Math.abs(r.score[0] - r.score[1]), pc = t => t.fga ? Math.round(t.fgm / t.fga * 100) : 0, why = [[pc(x) - pc(y), `shot ${pc(x)}% to ${pc(y)}%`], [(x.reb - y.reb) * 2.2, `won the boards ${x.reb} to ${y.reb}`], [(y.to - x.to) * 3, `turned it over ${y.to - x.to} fewer times`], [(x.tpm - y.tpm) * 4, `made ${x.tpm - y.tpm} more threes`], [(x.ftm - y.ftm) * 2, `made ${x.ftm - y.ftm} more free throws`]].filter(q => q[0] > 4).sort((a, b) => b[0] - a[0]).slice(0, 2).map(q => q[1]); return `The ${esc(W.name)} ${m <= 3 ? 'edged' : m > 12 ? 'ran away from' : 'beat'} the ${esc(L.name)} by ${m}.${why.length ? ` They ${why.join(' and ')}.` : ''}`; }
export function recap({ r, A, B, title, stamp, lines = [], table = '', foot, neutral }) {
  const mine = r.box.filter(p => p.tm === 0), me = r.box.find(p => p.me && p.tm === 0), who = me ? [me] : mine, bg = who.flatMap(p => badges(p).map(b => [b, p.name])).slice(0, 4), fg = mine.reduce((s, p) => [s[0] + p.fgm, s[1] + p.fga], [0, 0]), st = [r.win, fg[0] / Math.max(1, fg[1]) >= .5, bg.length > 0].filter(Boolean).length;
  const top = [['PTS', 'pts'], ['REB', 'reb'], ['AST', 'ast']].map(([n, k]) => { const p = [...r.box].sort((a, b) => b[k] - a[k] || b.pts - a.pts)[0]; return `<li><b>${p[k]}</b><em>${n}</em><span>${esc(p.name)}<small>${esc((p.tm ? B : A).name)}</small></span></li>`; }).join(''), shots = (r.shots || []).filter(s => neutral || (me ? s.me : !s.tm));
  return `<div class="recap ${r.win || neutral ? 'win' : 'loss'}"><header><span class="stamp">${stamp || (r.win ? 'Win' : 'Loss')}</span><h2>${title}</h2><div class="final"><span style="--c:${A.c1}">${esc(A.ab)}</span><b>${r.score[0]}</b><i></i><b>${r.score[1]}</b><span style="--c:${B.c1}">${esc(B.ab)}</span></div></header>
  <div class="split">${shots.length ? `<div>${chart(shots)}<p class="cap">${me ? 'Your shots' : neutral ? 'All shots' : 'Team shots'}: ${shots.filter(s => s.m).length} of ${shots.length}</p></div>` : ''}<div><ul class="lead3">${top}</ul>${neutral ? '' : `<div class="pay"><span>${[1, 2, 3].map(n => star(n <= st)).join('')}</span>${bg.map(b => `<i class="badge">${b[0]}</i>`).join('')}</div>`}</div></div>
  ${r.box.length > 2 && pog(r) ? (p => `<div class="pog" style="--c:${(p.tm ? B : A).c1}"><span>Player of the game</span><b>${esc(p.name)}</b><em>${p.pts} points, ${p.reb} rebounds, ${p.ast} assists. Game Score ${gmsc({ ...none(), ...p }).toFixed(1)}</em></div><p class="sum">${story(r, A, B)}</p>`)(pog(r)) : ''}<nav class="two">${foot}${reelBtn()}</nav>${lines.length ? `<table class="gain"><tbody>${lines.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</tbody></table>` : ''}${table ? `<details><summary>Box score</summary>${table}</details>` : ''}</div>`;
}

// ---------- tactics board ----------
const SPOT = [[50, 84], [15, 66], [85, 66], [27, 32], [73, 32]];
export function board(R, t, sel, edit) {
  const L = []; for (const [i, j] of [[0, 1], [0, 2], [1, 3], [2, 4], [3, 4]]) if (R[i] && R[j]) { const n = link(R[i], R[j]); L.push(`<line x1="${SPOT[i][0]}" y1="${SPOT[i][1]}" x2="${SPOT[j][0]}" y2="${SPOT[j][1]}" class="${n ? 'on' : ''}"/>`); if (n) L.push(`<text x="${(SPOT[i][0] + SPOT[j][0]) / 2}" y="${(SPOT[i][1] + SPOT[j][1]) / 2 - 1.4}">${n}</text>`); }
  const tok = (p, i, st = '') => `<button class="tok ${p.id === sel ? 'on' : ''}" data-a="tok" data-v="${p.id}" data-i="${i}" ${st ? `style="${st}"` : ''}><img src="${face(p, t)}" alt="" draggable="false">${posPill(p)}<b>${ovr(p.attr)}</b><span>${esc(p.name.split(' ').pop())}</span></button>`;
  return `<div class="board ${edit ? 'edit' : ''}"><div class="half"><svg viewBox="0 0 100 100" aria-hidden="true"><g class="ct"><path d="M2 2H98V98M2 2V98M35 2V40H65V2M38 40A12 12 0 0 0 62 40M8 2V22A44 44 0 0 0 92 22V2M44 9H56"/><circle cx="50" cy="12" r="2"/></g>${L.join('')}</svg>${R.slice(0, 5).map((p, i) => tok(p, i, `left:${SPOT[i][0]}%;top:${SPOT[i][1]}%`)).join('')}</div><h3>Second unit</h3><div class="sub">${R.slice(5, 8).map((p, i) => tok(p, i + 5)).join('')}</div>${R.length > 8 ? `<h3>Reserves</h3><div class="sub">${R.slice(8).map((p, i) => tok(p, i + 8)).join('')}</div>` : ''}</div>`;
}
// drag a token onto another one to swap them
export function dragBoard(el, swap) {
  el.addEventListener('pointerdown', e => { const a = e.target.closest('.tok'); if (!a) return; const x0 = e.clientX, y0 = e.clientY; let on = 0, tgt = null; try { a.setPointerCapture(e.pointerId); } catch { }
    const mv = e => { const x = e.clientX - x0, y = e.clientY - y0; if (!on && Math.hypot(x, y) < 8) return; on = 1; a.classList.add('drag'); a.style.translate = `calc(var(--tx) + ${x}px) calc(var(--ty) + ${y}px)`; a.style.pointerEvents = 'none'; const o = document.elementFromPoint(e.clientX, e.clientY)?.closest('.tok'); if (o !== tgt) { tgt?.classList.remove('drop'); tgt = o; o?.classList.add('drop'); } };
    const up = () => { a.removeEventListener('pointermove', mv); a.removeEventListener('pointerup', up); a.removeEventListener('pointercancel', up); if (!on) return; a.addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); }, { capture: true, once: true }); a.classList.remove('drag'); a.style.translate = a.style.pointerEvents = ''; if (tgt && tgt !== a) setTimeout(() => swap(+a.dataset.i, +tgt.dataset.i)); };
    a.addEventListener('pointermove', mv); a.addEventListener('pointerup', up); a.addEventListener('pointercancel', up); });
}

// ---------- tale of the tape ----------
const covers = (A, B) => { const best = (T, f) => [...T.players].slice(0, 5).sort((a, b) => f(b) - f(a))[0], sc = p => Math.max(p.attr.three, p.attr.mid, p.attr.fin) + ovr(p.attr) * .5, a = A.players.find(p => p.me) || best({ players: A.players.filter(p => /PG|SG/.test(pos(p))).length ? A.players.filter(p => /PG|SG/.test(pos(p))) : A.players }, p => ovr(p.attr)), b = best(B, sc); return [a, b]; };
export const tapeFaces = (A, B) => { const [a, b] = covers(A, B); return [() => face(b, B), () => face(a, A)]; };
export function tape(A, B, title, homeKit) {
  const [a, b] = covers(A, B), o = T => Math.round(T.players.slice(0, 5).reduce((s, p) => s + ovr(p.attr), 0) / Math.min(5, T.players.length));
  const side = (T, c) => `<div class="tp ${c}" style="--c:${T.c1};--k:${T.c2}">${logo(T)}<div><small>${esc(T.city || '')}</small><h2>${esc(T.name || T.city)}</h2><span class="ovb"><i><b style="width:${o(T)}%"></b></i><em>${o(T)}</em> OVR</span></div></div>`, man = (p, T) => `<div class="km"><img src="${face(p, T)}" alt=""><h4>${esc(p.name)}</h4>${posPill(p)}</div>`;
  return `<div class="tape"><p class="tt">${esc(title)}</p>${side(A, 'l')}${side(B, 'r')}<div class="key">${man(a, A)}<table>${[['3PT', 'three'], ['SPD', 'spd'], ['DEF', 'def']].map(([n, k]) => `<tr><td class="${a.attr[k] >= b.attr[k] ? 'hi' : ''}">${Math.round(a.attr[k])}</td><th>${n}</th><td class="${b.attr[k] >= a.attr[k] ? 'hi' : ''}">${Math.round(b.attr[k])}</td></tr>`).join('')}</table>${man(b, B)}</div><nav><button data-a="kit">Your jersey: ${homeKit ? 'home white' : 'away color'}</button><button data-a="tip" class="hero">Tip off</button></nav><i class="tick"></i></div>`;
}
