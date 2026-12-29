// On-court overlay: scorebug, release arc, small popups, control hints and shot charts.
import { $, project, cfg, esc, touch } from './core.js';
import { paint, logo } from './ui.js';
const set = (id, t) => { const e = $(id); if (e.textContent !== String(t)) e.textContent = t; }, cls = (id, c, v) => $(id).classList.toggle(c, !!v);
let callT = 0, sayT = 0, toastT = 0; const pops = [];
export const hud = {
  off: 0, // set while the attract game runs, so it never touches the page
  show(v, pads = v, two = false) { if (this.off) return; $('hud').hidden = !v; $('pads').hidden = !pads; $('pads').className = two ? 'two' : ''; $('hint').hidden = !v || !pads || two || !!cfg.cast; if (!v) { this.meter(null); $('call').className = $('say').className = $('toast').className = $('play').className = ''; $('rep').hidden = true; } this.poss(null); if (!v) $('plan').hidden = $('bond').hidden = true; },
  teams(a, b) { if (this.off) return; for (const [i, t] of [[0, a], [1, b]]) { set('t' + i, t.ab); const b = $('tb' + i); b.style.cssText = paint(t); let l = b.querySelector('.bl'); if (!l) { l = document.createElement('span'); l.className = 'bl'; b.prepend(l); } l.innerHTML = logo(t); } this.board(true); },
  board(v) { if (!this.off) $('bug').hidden = !v; },
  score(a, b) { if (this.off) return; set('s0', a); set('s1', b); },
  clock(t, per, sc) { if (this.off) return; const s = Math.max(0, Math.ceil(t)); set('clk', typeof t === 'string' ? t : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); set('per', per); set('shc', sc === null || sc === undefined ? '' : sc < 5 ? Math.max(0, sc).toFixed(1) : Math.ceil(sc)); $('shc').className = sc === null || sc >= 5 ? '' : sc < 2.5 ? 'red' : 'amber'; },
  poss(tm, surge) { if (this.off) return; for (const i of [0, 1]) { cls('tb' + i, 'has', tm === i); cls('tb' + i, 'surge', tm === i && surge); } },
  call(t, c = '') { if (this.off) return; const e = $('call'); e.textContent = t; e.className = ''; void e.offsetWidth; e.className = 'on ' + c; clearTimeout(callT); callT = setTimeout(() => e.className = '', 1500); },
  say(t, ms = 2600) { if (this.off) return; const e = $('say'); e.textContent = t; e.className = 'on'; clearTimeout(sayT); sayT = setTimeout(() => e.className = '', ms); },
  toast(name, line, c) { if (this.off) return; const e = $('toast'); e.innerHTML = `<i style="background:${c}"></i><b>${esc(name)}</b><span>${esc(line)}</span>`; e.className = 'on'; clearTimeout(toastT); toastT = setTimeout(() => e.className = '', 2600); },
  pop(w, cam, t, c = '') { if (this.off) return; const p = project(w, cam); if (!p[2]) return; if (/\+\d/.test(t)) $('call').className = ''; const e = document.createElement('span'); e.className = 'pop ' + c; e.textContent = t; e.style.left = Math.max(30, Math.min(innerWidth - 30, p[0])) + 'px'; e.style.top = Math.max(90, p[1]) + 'px'; $('hud').append(e); pops.push(e); setTimeout(() => { e.remove(); pops.shift(); }, 950); if (pops.length > 6) pops[0].remove(); },
  tv(crew, tag) { const e = $('tv'); if (this.off || !e) return; e.hidden = !crew; if (crew) e.innerHTML = `${tag ? `<b>${esc(tag)}</b>` : ''}<span>${esc(crew.t)}</span><span>${crew.n.map(esc).join(' and ')}</span>`; clearTimeout(this.tvT); this.tvT = setTimeout(() => e.hidden = true, 9000); },
  caption(who, t) { const e = $('capt'); if (!e || this.off) return; if (!who || cfg.talk < 2) { e.className = ''; return; } e.innerHTML = `<b>${esc(who)}</b> ${esc(t)}`; e.className = 'on'; },
  defense(n, to) { if (this.off) return; const e = $('plan'); e.hidden = !n; if (n) e.innerHTML = `<button data-a="defq" aria-label="Defense: ${n}"><small>Defense</small>${n}</button><button data-a="toq" ${to ? '' : 'disabled'}><small>Timeouts</small>${to}</button>`; },
  fan(n, total, why, run) { // new fans from a big play
    const e = $('bond'); if (this.off || !e.children.length) return; let s = e.querySelector('.fan'); if (!s) { s = document.createElement('span'); s.innerHTML = '<small>New fans</small><b></b><em></em>'; e.append(s); } s.children[1].textContent = total; s.children[2].textContent = `+${n} ${why}${run > 1 ? `, ${run} in a row` : ''}`; s.className = 'fan'; void s.offsetWidth; s.className = 'fan up';
  },
  grade(v, l, d, why) { // the one number for how your night is going: a letter, a bar, and what last moved it
    if (this.off) return; const e = $('bond'); e.hidden = false; if (!e.querySelector('.gr')) e.innerHTML = '<span class="gr"><small>Your grade</small><b></b><em></em><i></i></span>'; const s = e.firstChild, [, b, m, bar] = s.children, was = b.textContent; b.textContent = l; bar.style.transform = `scaleX(${v / 100})`; if (!d) return;
    m.textContent = `${d > 0 ? '+' : '\u2212'} ${why}`; s.className = 'gr'; void s.offsetWidth; s.className = `gr ${d > 0 ? 'up' : 'dn'}${was && was !== l ? ' new' : ''}`; e.setAttribute('aria-label', `Your grade: ${l}`);
  },
  nograde() { if (this.off) return; $('bond').hidden = true; $('bond').innerHTML = ''; },
  cut() { if (this.off) return; const e = $('cut'); e.className = ''; void e.offsetWidth; e.className = 'on'; }, // a quick wipe while the clock jumps
  play(label, name, c) { if (this.off) return; const e = $('play'); e.style.setProperty('--c', c); e.innerHTML = `<b>${esc(label)}</b><span>${esc(name)}</span>`; e.className = ''; void e.offsetWidth; e.className = 'on'; },
  meter(w, cam, k, a, b, i = 0) { // curved release arc beside the shooter
    if (this.off) return; const e = $('m' + i); if (!w) { $('m0').setAttribute('hidden', ''); $('m1').setAttribute('hidden', ''); return; } const p = project(w, cam); e.removeAttribute('hidden'); e.style.transform = `translate(${p[0] + 20}px,${p[1] - 46}px)`; const v = Math.max(0, Math.min(1, k)) * 100, z = e.children; z[1].setAttribute('stroke-dasharray', `0 ${a * 100} ${(b - a) * 100} 200`); z[2].setAttribute('stroke-dasharray', `${v} 200`); e.classList.toggle('in', k >= a && k <= b);
  },
  hideMeter(i) { if (!this.off && i >= 0) $('m' + i).setAttribute('hidden', ''); },
  extra(i, t, h) { if (this.off) return; const p = $('pad' + i); p.querySelector('.b-tau').hidden = !t; p.querySelector('.b-shv').hidden = !h; if (!i && (t || h) && !$('hint').innerHTML.includes('Taunt')) $('hint').innerHTML += (t ? '<span><kbd>T</kbd>Taunt</span>' : '') + (h ? '<span><kbd>H</kbd>Push</span>' : ''); },
  fouls(a, b) { if (this.off) return; for (const [i, n] of [[0, a], [1, b]]) set('f' + i, n ? n + (n === 1 ? ' foul' : ' fouls') : ''); },
  labels(i, a, b, c) { if (this.off) return; this.extra(i, 0, 0); const p = $('pad' + i); [['.b-shoot', a], ['.b-pass', b], ['.b-move', c]].forEach(([s, t]) => { const e = p.querySelector(s); e.hidden = !t; const l = e.firstElementChild; if (t && l.textContent !== t) l.textContent = t; }); if (!i) $('hint').innerHTML = [['Space', a], ['E', b], [c === 'Switch' ? 'L' : 'Arrows', c]].filter(x => x[1]).map(([k, t]) => `<span><kbd>${k}</kbd>${t}</span>`).join(''); }
};
// Half-court shot chart: filled green dots for makes, hollow crosses for misses.
export const chart = (shots, cls = '') => `<svg class="chart ${cls}" viewBox="-7.7 -.2 15.4 11.6" role="img" aria-label="${shots.filter(s => s.m).length} makes from ${shots.length} shots"><g fill="none" stroke="currentColor" stroke-width=".07" opacity=".55"><path d="M-7.5 0H7.5V11.4M-7.5 0V11.4M-2.45 0V5.8H2.45V0M-1.8 5.8A1.8 1.8 0 0 0 1.8 5.8M-6.6 0V2.75A6.7 6.7 0 0 0 6.6 2.75V0M-.9 1.2H.9M-1.25 1.6A1.25 1.25 0 0 0 1.25 1.6"/><circle cx="0" cy="1.6" r=".25"/></g>${[...shots].sort((a, b) => a.m - b.m).map(s => s.m ? `<circle cx="${s.x.toFixed(2)}" cy="${s.z.toFixed(2)}" r=".24" fill="#22c55e"/>` : `<path d="M${(s.x - .19).toFixed(2)} ${(s.z - .19).toFixed(2)}l.38 .38m0 -.38l-.38 .38" stroke="currentColor" stroke-width=".09" fill="none" opacity=".8"/>`).join('')}</svg>`;
