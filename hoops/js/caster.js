// The broadcast booth: event -> context -> priority -> line -> commentator -> playback -> memory.
// It listens to the event bus, decides what is worth saying, and hands line numbers to voice.js. It never touches the score.
import { cfg, rnd, pick, clamp, long, sfx } from './core.js';
import { EV, on } from './events.js';
import { LINES } from './lines.js';
import { voice } from './voice.js';
import { hud } from './hud.js';

export const CREWS = {
  national: { a: 'M', b: 'D', n: ['Marcus Reed', 'Darius Cole'], t: 'National broadcast' },
  east: { a: 'E', b: 'F', n: ['Hank Dillard', 'Tre Bishop'], t: 'East regional broadcast' },
  west: { a: 'W', b: 'X', n: ['Buck Calloway', 'Nina Alvarez'], t: 'West regional broadcast' }
};
const NAMES = { M: 'Marcus Reed', D: 'Darius Cole', E: 'Hank Dillard', F: 'Tre Bishop', W: 'Buck Calloway', X: 'Nina Alvarez' }; // two people call the whole game: `sp` has the floor for a possession, then the other one takes it
// ---------- the line library, indexed once ----------
const idx = {}, conv = {}; LINES.forEach((l, i) => { (idx[l[0] + '|' + l[1]] ??= []).push(i); if (l[6] !== undefined) ((conv[l[1]] ??= {})[l[6]] ??= [])[l[7]] = i; });
const nameIx = {}; for (const sp of 'MDEFWX') { nameIx[sp] = {}; (idx[sp + '|name'] || []).forEach(i => nameIx[sp][LINES[i][2].replace(/[.!]/g, '').toLowerCase()] = i); }
const surname = new Proxy({}, { get: (_, n) => nameIx.M[String(n).toLowerCase()] }), last = p => (p?.src?.name || p?.name || (typeof p === 'string' ? p : '')).split(' ').pop().toLowerCase();
const NUMS = { lead: 'leadn', reb: 'rebn', ast: 'astn' }, num = (sp, c, n) => (idx[sp + '|' + (NUMS[c] || c)] || []).find(i => +LINES[i][2].match(/\d+/)?.[0] === n) ?? null, spare = { reb: 'rebd', reo: 'rebo', off: 'miss', made: 'two', whis: 'fl_reach' }; // what to say when a voice has no recording for a floor call
const any = (sp, c) => { const L = idx[sp + '|' + c]; if (!L) return null; const S = [...L].sort((a, b) => (said[a] || 0) - (said[b] || 0)); return S[Math.floor(Math.random() * Math.ceil(S.length * .6))]; }; // connecting words: always available, freshest first
const HANG = new Set(['name', 'team', 'swing', 'kick', 'mvpwas', 'champwas', 'top', 'nand', 'beat', 'hist', 'ahead', 'n_duel', 'around', 'vs', 'vs2', 'check']), stale = i => i === null || said[i] > since && tickN - said[i] < 30; // half-sentences are never left hanging
const wanted = {}; // a surname nobody recorded: ask the site for it, and simply leave the name out until it can be said in the same voice
async function learn(n, sps) {
  n = String(n).toLowerCase(); if (!n || !/^[\p{L}'\-]{1,24}$/u.test(n)) return; const text = n[0].toUpperCase() + n.slice(1) + '.';
  for (const sp of sps) { if (nameIx[sp][n] !== undefined || wanted[sp + n]) continue; wanted[sp + n] = 1; try { const r = await fetch(`say?v=${sp}&n=${encodeURIComponent(n)}`); if (!r.ok || !/audio/.test(r.headers.get('content-type'))) return; const b = await voice.learn(await r.arrayBuffer()), i = LINES.push([sp, 'name', text, -1, 0, b.duration]) - 1; voice.keep(i, b); nameIx[sp][n] = i; } catch { return; } }
}
// Reads chosen recordings one after another outside of a game: draft night. Parts are [voice, category] or [voice, 'team', number] or [voice, 'name', full name]
export function reader(names = []) {
  let n = 0, tid = 0; voice.load(['M', 'D']); for (const q of names) learn(q, ['M']); const cap = (w, t) => { const e = document.getElementById('drcap') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'drcap' })); e.innerHTML = ''; e.hidden = !w; if (w) { const b = document.createElement('b'); b.textContent = w; e.append(b, ' ' + t); } };
  return {
    caption: cap, stop() { n++; clearTimeout(tid); voice.stop(); sfx.under(false); cap(); }, ready(f) { const t0 = performance.now(), k = ++n, go = () => { if (k !== n) return; if (!voice.audible || voice.ready('M') && voice.ready('D') || performance.now() - t0 > 6000) return f(); tid = setTimeout(go, 120); }; go(); },
    say(parts, { speed = 1, done, min = 0 } = {}) {
      const k = ++n; clearTimeout(tid); const Q = parts.map(([sp, c, v]) => { const i = c === 'name' ? nameIx[sp][String(v).split(' ').pop().toLowerCase()] : c === 'team' ? idx[sp + '|team']?.[v] : any(sp, c); return i === undefined || i === null ? c === 'name' ? { sp, t: v, d: 1 } : null : { sp, i, t: c === 'name' ? v + '.' : LINES[i][2], d: LINES[i][5], c }; }).filter(Boolean), t0 = performance.now(); let shown = '', who = '';
      const step = j => { if (k !== n) return; const q = Q[j]; if (!q) { voice.stop(); sfx.under(false); const left = min * 1000 / speed - (performance.now() - t0); tid = setTimeout(() => { if (k === n) { cap(); done?.(); } }, Math.max(60, left)); return; } if (who !== q.sp) { who = q.sp; shown = ''; } shown += (shown ? ' ' : '') + q.t; cap(NAMES[q.sp], shown); if (q.i !== undefined) { remember(q.i); if (speed < 2) voice.play(q.i); } tid = setTimeout(() => step(j + 1), (q.d + (Q[j + 1]?.sp === q.sp ? .04 : .35)) * 1000 / speed); }; step(0);
    }
  };
}
export const stats = { lines: LINES.length, cats: new Set(LINES.map(l => l[1])).size };
// a regional crew has fewer categories, so it falls back to the nearest one it recorded
const FALL = { mid: ['two'], tough: ['two'], deep: ['three'], threebig: ['three'], dunkfinal: ['poster', 'dunk'], poster: ['dunk'], and1: ['lay', 'two'], euro: ['lay'], clutch: ['three'], fire: ['heat'], picked: ['steal'], chase: ['block'], killer: ['cross'], endblow: ['end'], start2: ['tip'], mv3: ['three'] };
// seconds before the same category can be used again: each has its own clock, so a dunk never waits on a rebound
export const COOL = { mv3: 3, love: 34, two: 7, lay: 7, mid: 8, three: 3, deep: 5, dunk: 2, poster: 2, and1: 4, euro: 10, tough: 12, ankle: 2, move: 13, badmove: 30, steal: 5, block: 3, rebd: 26, rebo: 11, miss: 10, cold: 40, clk: 6, heat: 25, run: 32, tie: 12, lead: 12, down: 22, close: 999, x_three: 40, mile: 4, fact: 20, quiet: 15, tease: 50, coachup: 60, replay: 6, adjust: 60 };

// ---------- memory of what was said, kept between games so the same words don't come back tomorrow ----------
let said = {}, tickN = 0; try { const j = JSON.parse(localStorage.getItem('bd-cast') || 'null'); if (j) { said = j.s; tickN = j.n; } } catch { }
const remember = i => { said[i] = ++tickN; }; const keep = () => { try { localStorage.setItem('bd-cast', JSON.stringify({ s: said, n: tickN })); } catch { } };
let since = 0, gap = 40; // tonight's first line, and how many lines must pass before one can come back
export function choose(list, ok) { // a random pick from the least recently used part of the category, or silence when everything in it is still fresh
  const L = list.filter(i => (!ok || ok(LINES[i][2])) && !(said[i] > since && tickN - said[i] < gap)); if (!L.length) return null; const S = [...L].sort((a, b) => (said[a] || 0) - (said[b] || 0)), n = Math.max(1, Math.ceil(L.length * .45)); return S[Math.floor(Math.random() * n)];
}
export let clock = () => performance.now() / 1000; export const setClock = f => { clock = f; }; // tests drive their own clock

export let booth = null; // whoever is on air
export class Caster {
  constructor(tv = {}, m = null) {
    booth?.stop(); booth = this; this.tv = tv; this.m = m; this.crew = CREWS[tv.crew || 'national']; this.nat = this.crew.a === 'M'; since = tickN; gap = this.nat ? 40 : 20; this.last = {}; this.cur = this.next = null; this.quietAt = this.t0 = clock(); this.log = []; this.off = []; this.big = ['final', 'conf'].includes(tv.kind) ? 1 : tv.kind === 'playoffs' ? .6 : tv.kind === 'rival' ? .5 : .15; this.facts = [...(tv.facts || [])]; this.pred = null; this.lg = tv.lg || {}; this.flow = {}; this.mode = 'call'; this.breath = 0;
    this.sp = this.crew.a; voice.load([this.crew.a, this.crew.b]); if (!m) return; for (const p of m.all || m.ps) learn(last(p), [this.crew.a, this.crew.b]); const L = (e, f) => this.off.push(on(e, d => { if (d.m === m) f.call(this, d); }));
    L(EV.start, this.onStart); L(EV.score, this.onScore); L(EV.miss, this.onMiss); L(EV.steal, this.onSteal); L(EV.block, this.onBlock); L(EV.move, this.onMove); L(EV.board, this.onBoard); L(EV.clock, this.onClock); L(EV.period, this.onPeriod); L(EV.replay, () => this.say(5, [rnd() < .5 ? this.B('replay') : this.A('replay')], 'replay')); L(EV.poss, this.onPoss); L(EV.foul, this.onFoul); L(EV.taunt, this.onTaunt); L(EV.pass, this.onPass); L(EV.shot, this.onShot); L(EV.end, this.onEnd); L(EV.love, this.onLove);
    const x = m.onExit; m.onExit = () => { x?.(); this.stop(); };
  }
  stop() { this.off.forEach(f => f()); this.off = []; this.cur = this.next = null; voice.stop(); sfx.under(false); hud.caption(null); keep(); if (booth === this) booth = null; }
  // ---------- picking words ----------
  line(sp, cats, ok) { for (const c of cats) for (const k of [c, ...(FALL[c] || [])]) { const L = idx[sp + '|' + k]; if (L) { const i = choose(L, ok); if (i !== null) return i; } } return null; }
  A(...c) { const ok = typeof c.at(-1) === 'function' ? c.pop() : 0; return this.line(this.crew.a, c, ok); } B(...c) { const ok = typeof c.at(-1) === 'function' ? c.pop() : 0; return this.line(this.crew.b, c, ok); }
  C(cat, g) { const G = conv['x_' + cat]; if (!G) return null; const K = (g ? [g] : Object.keys(G)).filter(k => [this.crew.a, this.crew.b].includes(LINES[G[k][0]][0])); if (!K.length) return null; const f = K.map(k => G[k][0]), i = choose(f); return G[K[f.indexOf(i)]]; } // a whole exchange, in order
  name(p, sp = this.crew.a) { return p ? nameIx[sp][last(p)] ?? null : null; } R(c) { let i = any(this.sp, c); if (i === null && spare[c]) { i = any(this.sp, spare[c]); if (stale(i)) i = null; } return i; } N(p) { return this.name(p, this.sp); } num(c, n) { return num(this.sp, c, n); }
  floorTo(tm) { // the pair trade possessions, as long as the other one has the recordings to call one
    const o = this.sp === this.crew.a ? this.crew.b : this.crew.a; this.sp = idx[o + '|drib'] && idx[o + '|name'] ? o : this.crew.a; }
  team(id, cat = 'team', sp = this.crew.a) { return typeof id === 'number' ? idx[sp + '|' + cat]?.[id] ?? null : null; }
  chance(p) { return rnd() < p * [.5, 1, 1.6][cfg.chat]; }
  // ---------- the queue: high beats low, nobody talks over anybody ----------
  say(pr, seq, cat, { ttl = 2.2, now = 0, pbp = 0, talk = 0 } = {}) {
    if (!voice.on || sfx.q && !this.test) return false; seq = seq.flat().filter(i => i !== null && i !== undefined); if (!seq.length) return false; const t = clock(); if (cat && t - (this.last[cat] ?? -999) < (COOL[cat] ?? 6) / [.7, 1, 1.25][cfg.chat]) return false;
    const it = { pr, seq, i: 0, cat, exp: t + ttl, pbp, talk }, c = this.cur, wait = () => { if (!this.next || pr >= this.next.pr) this.next = it; return false; };
    if (!c) { this.begin(it); return true; } if (c.hard) { if (!this.next || pr > this.next.pr) this.next = it; return true; } // somebody is already breaking off: the bigger call wins
    if (c.fast) return this.cutIn(it); if (c.pbp && pbp) return wait(); if (now) return this.cutIn(it);
    if (c.talk && pr < 6) { if (pr >= 3) { wait(); c.yield = 1; } return false; } // small things wait for the end of the sentence
    if (c.talk || pr >= c.pr + 2 || pr >= 9 && pr > c.pr) return this.cutIn(it); return pr >= 5 ? wait() : false;
  }
  // Breaking off the way people do: a sentence that is nearly over gets finished, otherwise the speaker stops between two words, somebody reacts ("Oh, wait!"), and then comes the call
  cutIn(it) {
    const c = this.cur, t = clock(), left = c.until - t, e = this.log.at(-1); this.next = it; c.yield = c.hard = 1; if (left < (c.talk ? 1 : .3)) { it.exp = c.until + 2; c.i + 1 < c.seq.length && c.talk && this.shelve(c, 1); return true; }
    const g = Math.min(voice.gap(c.fast || c.pbp ? .3 : .6), left); if (c.talk) { this.shelve(c, 0); it.shock = it.pr < 10 && !/^(oh|ooh|whoa|wow|wait|hold|uh)\b/i.test(LINES[it.seq[0]][2]); it.from = LINES[c.seq[c.i]][0]; } voice.stop(g); c.until = t + g; it.exp = c.until + 2; if (e) { e.cut = c.until; e.by = it.pr; e.talk = c.talk; } return true;
  }
  jolt(sp, from) { // the word that slips out. If the partner was the one talking, it is often said to them
    const L = idx[sp + '|' + (sp !== from && rnd() < .5 ? 'whoap' : 'whoa')]; if (!L) return []; const S = [...L].sort((a, b) => (said[a] || 0) - (said[b] || 0)); return [S[Math.floor(rnd(Math.min(3, S.length - 1)))]];
  }
  shelve(c, k) { // what they were saying is picked back up once the play is over
    const cut = !k, seq = c.conv ? c.seq.slice(c.i + k) : cut && c.seq.reduce((q, i) => q + LINES[i][5], 0) > 2.4 ? c.seq : []; if (seq.length) this.res = { seq, at: clock(), cut, conv: c.conv };
  }
  begin(it) { this.cur = it; if (it.cat) this.last[it.cat] = clock(); this.speak(); }
  get speaking() { const c = this.cur; return c ? LINES[c.seq[c.i]]?.[0] : null; }
  speak() { const c = this.cur, i = c.seq[c.i], l = LINES[i]; remember(i); if (this.mine?.[i]) (this.youD ??= {})[this.mine[i]] = 1; this.log.push({ i, cat: l[1], sp: l[0], pr: c.pr, t: clock() }); if (this.log.length > 4000) this.log.shift(); c.until = clock() + l[5] + (c.seq[c.i + 1] === undefined ? .1 : l[0] === LINES[c.seq[c.i + 1]][0] ? (l[1] === 'name' || l[5] < 1.1 ? .02 : .12) : .2); voice.play(i, c.pbp ? 0 : this.big); hud.caption(NAMES[l[0]], l[2]); }
  pause() { voice.stop(); sfx.under(false); this.cur = this.next = null; hud.caption(null); }
  tick() {
    const t = clock(), c = this.cur, m = this.m; if (!voice.on) { if (c) { voice.stop(); this.cur = null; hud.caption(null); } return; }
    if (this.hold) { if (voice.audible && !(voice.ready(this.crew.a) && voice.ready(this.crew.b)) && t - this.t0 < 9) return; const h = this.hold; this.hold = null; if (!this.cur) return this.begin(h); }
    if (c) { if (t < c.until) return; if (c.yield && (c.hard || !HANG.has(LINES[c.seq[c.i]][1])) && this.next && t < this.next.exp + 1) { if (!c.hard) this.shelve(c, 1); this.cur = null; const n = this.next; this.next = null; if (n.shock) n.seq = [...this.jolt(LINES[n.seq[0]][0], n.from), ...n.seq]; return this.begin(n); } c.yield = c.hard = 0; if (++c.i < c.seq.length) return this.speak(); this.cur = null; this.quietAt = t; this.lastSp = LINES[c.seq.at(-1)][0]; sfx.under(false); hud.caption(null); if (c.then) c.then(); return; }
    if (this.next) { const n = this.next; this.next = null; if (t < n.exp) return this.begin(n); }
    if (this.adj && t > this.adj.at && m?.phase === 'live') { const a = this.adj; this.adj = null; if (!['press', 'half'].includes(m.dtac[a.tm]) && !(a.tm === 0 && m.dset)) { m.setD(a.tm, rnd() < .5 ? 'press' : 'half'); m.staffMood(a.tm, 'mad'); if (this.say(5, [this.B('adjust')], 'adjust')) return; } }
    if (m) this.lull(t);
  }
  intro(k) { this.hold = { pr: 6, seq: k.flat().filter(i => i !== null && i !== undefined), i: 0 }; }
  open() { // the walk-in: who, where, why it matters, and on national games a prediction
    const v = this.tv, h = v.home || 0, id = v.ids || [], K = v.kind; let S = [];
    if (this.nat) {
      const special = { final: ['intro_fin'], conf: ['intro_po'], playoffs: ['intro_po'], rival: ['intro_riv'], star: ['intro_star', 'star2'], open: ['intro_open'] }[K]; S.push(this.A('intro')); const ex = { final: 'final', conf: 'conf', playoffs: 'playoff' }[K];
      if (ex && rnd() < .6) S.push(this.C(ex)); else if (special) S.push(this.A(...(rnd() < .5 ? special : [...special].reverse())), this.B(special.at(-1), special[0], 'intro')); else S.push(this.B('intro'));
      if (typeof id[0] === 'number' && K !== 'star') { const i = Math.floor(rnd(2)), a = idx['M|vs'][i], b = idx['M|vs2'][i], [x, y] = i ? id : [id[h], id[1 - h]]; S.push(a, this.team(x), b, this.team(y)); } // "Tonight, it's" the home team "hosting" the visitors, or "We've got" one "taking on" the other
      if (K === 'rival' || v.heat >= 20 && rnd() < .6) S.push(this.A(v.heat >= 75 ? 'riv3' : v.heat >= 45 ? 'riv2' : 'riv1', x => !/last time|last game/.test(x) || v.met), v.heat >= 75 ? this.B('riv3') : null);
      if (v.former && rnd() < .7) S.push(surname[v.former.split(' ').pop()], this.C('former')); if (v.odds !== undefined && K !== 'star') this.predict(S, h);
    } else { S = [this.A('intro'), this.B('intro')]; if (v.odds !== undefined) this.predict([], h); }
    this.me(S); this.intro(S);
  }
  me(S) { // before the tip: how your season is going, and where you are headed in the draft
    const V = this.tv.me, p = V && this.m?.all.find(p => p.src.me && p.tm === 0); if (!p) return; const mine = this.mine = {}, P = V.proj, // a fact only counts as told once it has really been said
       sp = rnd() < .5 ? this.crew.a : this.crew.b, o = sp === this.crew.a ? this.crew.b : this.crew.a, av = Math.round(V.avg || 0), A = V.g >= 2 && av >= 3 ? [this.crew.a, this.crew.b].flatMap(s => (idx[s + '|avgn'] || []).filter(j => +LINES[j][2].match(/\d+/)[0] === av).map(j => [s, j])) : [], cat = P && (P.at <= 3 ? 'p_top' : P.at <= 9 ? 'p_mid' : P.lo <= 16 ? 'p_late' : 'p_out'), add = (s, i) => { const n = this.name(p, s); if (n === null || i === null || i === undefined) return 0; S.push(n, i); return 1; }; let k = 0;
    if (A.length && (!cat || rnd() < .75)) { const [s, j] = A.find(q => q[0] === this.crew.b) && rnd() < .5 ? A.find(q => q[0] === this.crew.b) : A[0]; if (add(s, j)) { mine[j] = 'avgn'; k = 1; if (cat) add(s === sp ? o : sp, any(s === sp ? o : sp, cat)); } } if (!k && cat) k = add(sp, any(sp, cat)); if (!k && V.debut) { const i = any(sp, 'c_debut'); if (add(sp, i)) mine[i] = 'c_debut'; }
  }
  predict(S, h) { const o = this.tv.odds, a = rnd() < clamp(.5 + (o - .5) * 1.6, .1, .9) ? 0 : 1, b = rnd() < .45 ? 1 - a : a; this.pred = { a, b }; S.push(this.A(a === h ? 'pickh' : 'picka'), this.B(b === h ? 'pickh' : 'picka')); const m = this.m, w = m && [...m.all].sort((x, y) => Math.max(y.src.attr.three, y.src.attr.fin) - Math.max(x.src.attr.three, x.src.attr.fin))[0]; if (w && this.name(w) && rnd() < .5) { this.pred.w = w; S.push(this.A('watch'), this.name(w), this.C('watchset')); } }
  // ---------- events ----------
  onStart() { if (!this.cur && !this.hold) this.say(4, [this.A('tip')], 'tip'); }
  onScore({ m, p, v, dunk, poster, d, con, near, euro, and, flip, tied, mid, mv }) {
    const s = p.s, marg = Math.abs(m.score[0] - m.score[1]), late = m.last && m.left < 32 && marg <= 3 && (flip || tied), opp = m.o.teams[1 - p.tm].id, nm = this.chance(.38) ? this.name(p) : null, S = []; let cat = 'two', pr = 3;
    if (m.over && m.ot || late) [cat, pr] = ['clutch', m.over ? 10 : 9]; else if (poster) [cat, pr] = [this.tv.kind === 'final' && !this.fin && this.nat ? (this.fin = 1, 'dunkfinal') : 'poster', 9]; else if (dunk) [cat, pr] = ['dunk', 8]; else if (and) [cat, pr] = ['and1', 7]; else if (mv) [cat, pr] = ['mv3', 7]; else if (v === 3) [cat, pr] = d > 8.4 ? ['deep', 8] : [flip && this.nat && rnd() < .4 ? 'threebig' : 'three', 6]; else if (con > .5) [cat, pr] = ['tough', 6]; else if (euro) [cat, pr] = ['euro', 5]; else if (near) [cat, pr] = ['lay', 4]; else if (mid) [cat, pr] = [d > 4.5 ? 'mid' : 'two', 4];
    const again = v === 3 && p.last3 && clock() - p.last3 < 60 && this.nat; if (v === 3) p.last3 = clock();
    if (p.src.ex !== undefined && p.src.ex === opp && !p.paid && s.pts >= 4) { p.paid = 1; if (this.say(7, [this.C('payback')], 'mile')) return; }
    if (again && s.tpm >= 2 && this.chance(.55)) { const c = this.C('three'), hook = c && LINES[c[0]][2].startsWith('BANG'); if (this.say(7, [nm, c], 'x_three')) { if (hook) { const tm = 1 - p.tm; if (!m.o.humans && !m.o.coached || tm === 1) this.adj = { at: clock() + 11, tm }; } return; } }
    S.push(nm, this.A(cat)); const hi = p.src.hi, tail = this.mile(p, m, hi, marg); let used = !!tail; if (tail) S.push(tail);
    if (!used && (tied || flip) && (m.half > 1 || m.time < m.o.half * .4) && this.ready(tied ? 'tie' : 'lead')) { this.last[tied ? 'tie' : 'lead'] = clock(); S.push(this.A(tied ? 'tie' : 'lead')); used = 1; }
    if (!used && p.hot >= 5 && !p.fired5) { p.fired5 = 1; S.push(this.A('fire')); used = 1; } else if (!used && p.hot === 3 && this.ready('heat')) { this.last.heat = clock(); S.push(this.A('heat'), this.chance(.6) ? this.B('heat') : null); used = 1; }
    if (!used && m.run[p.tm] >= 8 && this.ready('run')) { this.last.run = clock(); if (this.chance(.4) && this.nat) S.push(this.A('coachup'), this.B('coachup')); else S.push(this.A('run'), this.B('run')); used = 1; }
    if (!used && this.chance(pr >= 8 ? .75 : pr >= 6 ? .42 : .06)) S.push(this.B(cat, dunk ? 'dunk' : v === 3 ? 'three' : cat));
    if (this.nat && !used && this.chance(.05) && this.ready('tease')) { this.last.tease = clock(); S.push(this.B('tease')); }
    if (!used && pr < 8 && this.ready('stat') && rnd() < .5) { const w = m.score[0] === m.score[1] ? -1 : m.score[0] > m.score[1] ? 0 : 1, k = w < 0 ? [this.R('tied')] : rnd() < .5 && this.num('pts', s.pts) !== null && this.N(p) !== null ? [this.N(p), this.num('pts', s.pts)] : this.team(m.o.teams[w].id, 'team', this.sp) !== null && this.num('lead', marg) !== null ? [this.team(m.o.teams[w].id, 'team', this.sp), this.num('lead', marg)] : []; if (k.length) { this.last.stat = clock(); S.push(...k); } }
    if (this.cur?.pbp) this.cur.fast = 1; this.say(pr, S, cat); if (pr >= 9) this.breath = clock() + 1.4;
  }
  ready(c) { return clock() - (this.last[c] ?? -999) > (COOL[c] || 6); }
  mile(p, m, hi, marg) { // milestones are checked against real numbers, so nothing gets claimed that didn't happen
    const s = p.s, L = long(); if (!this.nat || !this.ready('mile')) return null; const rec = this.tv.rec; let r = null;
    if (rec && s.pts > rec && !p.recd) { p.recd = 1; r = this.A('record'); } else if (hi && hi.g >= 4 && hi.pts >= 8 && s.pts > hi.pts && !p.hid) { p.hid = 1; r = marg <= 5 && rnd() < .5 ? this.C('high') : this.A('high'); }
    else if ([15, 20, 25, 30, 40].includes(s.pts)) r = this.A('p' + s.pts); else if (s.pts >= 10 && !p.p10) { p.p10 = 1; r = L > 2 ? null : this.A('p10'); } if (r === null && s.pts >= 10 && (s.reb >= 10 || s.ast >= 10) && !p.dd) { p.dd = 1; r = this.A('dd'); } if (r !== null) this.last.mile = clock(); return r;
  }
  onMiss({ p, con }) { if (p.cold >= 3 && this.say(4, [this.C('cold')], 'cold')) return; if (this.mode === 'call' && rnd() < .6) return this.call(2.4, [this.R('off')]); if (!this.chance(.4)) return; this.say(3, [this.A('miss', x => !/forced/.test(x) || con > .35), this.chance(.3) ? this.B('miss') : null], 'miss'); }
  onSteal({ p, pass }) { this.say(6, [this.chance(.3) ? this.name(p) : null, this.A(pass ? 'picked' : 'steal'), this.chance(.4) ? this.B('steal') : null], 'steal'); }
  onBlock({ p, chase }) { this.say(chase ? 8 : 7, [this.chance(.3) ? this.name(p) : null, this.A(chase ? 'chase' : 'block'), this.chance(.55) ? this.B('block') : null], 'block'); }
  onBoard({ off, p }) { if (this.mode === 'call' && p && rnd() < .8) return this.call(2, [this.N(p), this.R(off ? 'reo' : 'reb'), rnd() < .25 && this.num('reb', p.s.reb) !== null ? this.num('reb', p.s.reb) : null]); off ? this.chance(.6) && this.say(3, [this.A('rebo'), this.chance(.25) ? this.B('rebo') : null], 'rebo') : this.chance(.2) && this.say(1, [this.A('rebd')], 'rebd'); }
  onClock({ why, loose }) { if (/bounds/.test(why)) return loose ? 0 : this.say(6, [this.A('oob'), this.chance(.5) ? this.B('oobr') : null], 'oob'); const c = /Eight/.test(why) ? 'eight' : /Over/.test(why) ? 'overb' : 'clk'; this.say(6, [this.A(c, 'clk'), c === 'clk' && this.chance(.6) ? this.B('clk') : null], 'clk'); }
  onFoul({ p, q, kind, n, of, out }) {
    const A = c => any(this.crew.a, c), B = c => { const i = any(this.crew.b, c); return stale(i) ? null : i; }; if (kind === 'ft') { const i = this.nat ? A(n === of ? 'ftgood' : 'ftbad') : null; if (n === undefined || !of) return; if (i !== null && !stale(i) && (n === of || n < of / 2 + .1)) this.say(3, [i], 'ftend'); else if (this.N(p) !== null && this.R('hit') !== null) this.say(3, [this.N(p), this.R(n === of ? 'hit' : n ? 'split' : 'empty')], 'ftend'); return; }
    if (kind === 'eject') return this.say(9, [A('fl_eject') === null || rnd() < .5 ? this.N(q) : null, A('fl_eject'), B('ejr')], 'eject'); if (kind === 'six' && this.name(q) !== null && idx[this.crew.a + '|six']) return this.say(8, [this.name(q), A('six')], 'six'); if (out || !kind) return this.say(5, [this.name(q), q?.s?.pf >= 4 && this.nat && !out ? A('n_pf') : null].filter(x => x !== null).length > 1 ? [this.name(q), A('n_pf')] : [B('fl_react')], 'fouled');
    if (kind === 'flagrant') return this.say(9, [A('fl_flag'), this.nat ? B('fl_flag') : B('fl_react')], 'flag'); if (kind === 'tech') return this.say(9, [A('fl_tech'), this.nat ? B('taunttech') : B('taunt')], 'tech');
    const c = { shoot: 'fl_shoot', three: 'fl_three', off: 'fl_off' }[kind] || 'fl_reach', l = A(c), S = stale(l) ? [this.R('whis'), ['shoot', 'three'].includes(kind) && this.N(p) !== null && this.R('line') !== null ? [this.N(p), this.R('line')] : null] : [l]; if (q?.s?.pf >= 4 && this.nat && this.name(q) !== null) S.push(this.name(q), A('n_pf')); else if (rnd() < .5) S.push(B('fl_react')); this.say(6, S, 'foul');
  }
  onTaunt({ ok, backed, p }) { if (backed) { this.said = { ...this.said, bk: clock() }; if (this.name(p) !== null) this.bk = [this.name(p), any(this.crew.a, 'bkup'), rnd() < .7 ? any(this.crew.b, 'bkupr') : null]; return; } if (rnd() < .75) this.say(4, [any(this.crew.a, 'taunt'), rnd() < .6 || !ok ? any(this.crew.b, 'taunt') : null], 'taunt'); }
  // ---------- the floor call: what is happening right now ----------
  call(pr, seq, o = {}) { seq = seq.flat().filter(i => i !== null && i !== undefined); if (!seq.length || this.mode !== 'call' && !(o.big && !this.cur) || cfg.chat === 0 && pr < 3) return false; const l = this.flow; if (LINES[seq[0]][1] === 'name' && seq[0] === l.who && clock() - l.whoAt < 5 && seq.length > 1) seq.shift(); if (seq.every(i => LINES[i][1] === 'name') && (pr < 2.2 || clock() - (l.lone ?? -99) < 9)) return false; if (seq.every(i => LINES[i][1] === 'name')) l.lone = clock(); const w = seq.filter(i => LINES[i][1] === 'name').pop(); if (w !== undefined) { l.who = w; l.whoAt = clock(); } return this.say(pr, seq, null, { ttl: 1, pbp: 1 }); }
  praise(p) { // a word about the player, only when the ratings back it up, and not twice in a row
    const a = p?.a; if (!a || p.told > clock() - 90 || !this.ready('praise') || this.N(p) === null) return null; const L = [['gpass', a.pas], ['g3', a.three], ['ghnd', a.hnd], ['gdef', a.def], ['greb', a.reb], ['gfin', a.fin], ['giq', a.siq]].filter(x => x[1] >= 79).sort((x, y) => y[1] - x[1]).slice(0, 3), k = L.length ? pick(L)[0] : p.src.yrs === 0 ? 'rook' : p.src.yrs > 10 ? 'vet' : null; if (!k) return null; p.told = this.last.praise = clock(); return this.R(k) === null ? null : [this.N(p), this.R(k)];
  }
  onPass({ p, q, m }) {
    const f = this.flow, out = p.mode === 'drive' && m.dh(p) < 5.5 && m.dh(q) > 5, n = this.N(q), good = p.a.pas >= 79 && rnd() < .3 && !(p.told > clock() - 90) && this.ready('praise'); f.touch = 0; f.drove = 0; if (rnd() < .12) return; const S = n === null ? [this.N(p), this.R('give')] : [this.N(p), this.R(out ? 'kick' : 'swing'), n]; if (good) { p.told = this.last.praise = clock(); S.push(this.N(p), this.R('gpass')); } this.call(2, S);
  }
  onShot({ p, m, v, d }) { this.call(2.5, [rnd() < .45 ? this.N(p) : null, this.R(v === 3 ? 'shot3' : d < 2.6 ? 'shotr' : 'shot2')], { big: 1 }); }
  floor(t, m) { // sampled between events: bringing it up, sizing it up, going to the rim, and the shot clock
    const f = this.flow, h = m.h, late = m.last && m.left < 45 && Math.abs(m.score[0] - m.score[1]) <= 6; if (m.off !== f.off || f.poss === undefined) { f.off = m.off; f.poss = 1; f.up = f.ten = f.five = f.drove = f.touch = 0; f.at = t; this.floorTo(m.off); this.mode = late || rnd() < [.8, .62, .5][cfg.chat] ? 'call' : 'talk'; } if (late) this.mode = 'call'; if (m.phase !== 'live' || !h) return false;
    if (m.last && m.left < 3.6 && m.left > 2.4 && !f.count && Math.abs(m.score[0] - m.score[1]) <= 5) { f.count = 1; this.mode = 'call'; return this.say(6, [this.R('count')]); } if (h !== f.h) { f.h = h; f.drove = 0; f.held = t; }
    if (m.o.shot && m.sc < 5.2 && m.sc > 3.4 && !f.five) { f.five = 1; return this.call(3, [this.R('five')], { big: 1 }); } if (m.o.shot >= 20 && m.sc < 10.3 && m.sc > 8.6 && !f.ten) { f.ten = 1; return this.call(2, [this.R('ten')]); }
    if (h.mode === 'drive' && !f.drove && m.dh(h) < 6 && h.vel.lengthSq() > 5) { f.drove = 1; return this.call(2.2, [this.N(h), this.R('drive')]); } if (this.cur) return false;
    if (!f.up && !m.cleared) { f.up = 1; return this.call(1.5, [this.N(h), this.R('bring')]); } if (m.cleared && t - f.held > 1.3 && !f.touch && h.st !== 'shoot') { f.touch = 1; return this.call(1.5, [this.N(h), this.R('drib')]); } return false;
  }
  onLove({ n }) { if (n > 1 || this.chance(.5)) this.say(5, [rnd() < .5 ? this.A('love') : this.B('love')], 'love', { ttl: 5.5 }); } // a big play just won some people over
  onMove({ p, k, res }) { // moves are named, and what comes next depends on whether it worked
    if (res === 'ankle') return this.say(9, this.nat && rnd() < .3 ? [this.C('mvok')] : [this.A('ankle'), this.B('ankle')], 'ankle'); const c = { cross: 'cross', dbl: 'cross', killer: 'killer', sham: 'sham', snatch: 'snatch', step: 'step', hesi: 'hesi', yoyo: 'yoyo', spin: 'spin', half: 'spin', back: 'back', legs: 'legs', inout: 'legs', wrap: 'wrap', fake: 'fake' }[k]; if (!this.nat) return;
    if (res === 'beat') { if (this.chance(.55)) this.say(4, rnd() < .22 ? [this.A(c), this.C('mvok', 1)] : [this.A(c), this.chance(.18) ? this.B('move') : null], 'move'); } else if (res === 'fail' && this.chance(.13)) this.say(2, rnd() < .5 ? [this.C('mvbad')] : [this.A('fancy')], 'badmove');
  }
  onPoss({ m, tm }) { if (!m.last || m.left > 45) return; const d = m.score[1 - tm] - m.score[tm]; if (d >= 1 && d <= 2) this.say(5, [rnd() < .6 ? this.A('down1') : this.B('down1')], 'down'); else if (d >= 9 && this.nat) this.say(4, [rnd() < .6 ? this.A('downbig') : this.B('downbig')], 'down'); }
  onPeriod({ m, ended, ht, second, ot }) {
    const g = Math.abs(m.score[0] - m.score[1]); if (ot) return this.say(9, [this.A('ot')], 'ot'); if (second) return this.say(5, [this.A(m.np === 4 ? 'start2' : 'start2')], 'start2', { ttl: 4 });
    if (ht) return this.say(9, [this.A('half'), this.nat && rnd() < .45 ? this.C('halftalk') : this.B(g <= 3 ? 'halfclose' : g >= 11 ? 'halfblow' : 'half', 'half')], 'half'); this.say(8, [this.A(ended === 1 ? 'q1' : 'q3')], 'q');
  }
  onEnd({ m, w }) { // the call, what it means, then whether the booth was right
    const v = this.tv, g = Math.abs(m.score[0] - m.score[1]), h = v.home || 0, S = [], P = this.pred;
    if (v.clinch?.[w]) S.push(this.nat ? this.team(v.ids?.[w], 'win') : null, this.A('champ', 'endclose'), this.B('champ', 'end')); else { S.push(this.nat && rnd() < .6 ? this.team(v.ids?.[w], 'win') : null, this.A(g <= 3 ? 'endclose' : g >= 13 ? 'endblow' : 'end')); if (v.elim) S.push(this.A('elim')); else if (this.nat && rnd() < .25 && g < 13) S.push(w === h ? this.A('endhome') : this.A('endbig')); S.push(this.B(g <= 3 ? 'endclose' : g >= 13 ? 'endblow' : 'end', 'end')); }
    if (P && this.nat) { if (P.w) { const n = P.w.s.pts; S.push(this.C(n >= 15 ? 'watchgood' : 'watchbad')); P.got = n; } else if (P.a === w && P.b !== w) S.push(this.A('right'), this.B('wrong')); else if (P.b === w && P.a !== w) S.push(this.B('right')); } if (P) P.win = w; if (this.nat && rnd() < .6) S.push(this.C('endtalk'));
    this.say(10, S, 'end', { now: 1 }); keep();
  }
  lull(t) { // called whenever nobody is speaking. The floor call comes first, then everything else there is to talk about
    const m = this.m; if (m.phase === 'intro' || m.phase === 'half' || m.phase === 'end' || m.done) return; const g = Math.abs(m.score[0] - m.score[1]);
    if (m.last && !this.closed && m.left <= 60 && m.left > 6 && g <= 5 && !m.o.target && m.phase === 'live') { this.closed = 1; return this.say(6, [this.A('close', x => !/^One minute/.test(x) || m.left > 52), this.B('close')], 'close'); }
    if (this.next || t < this.breath || this.floor(t, m)) return; if (t - this.quietAt < (this.mode === 'call' && m.phase === 'live' ? [12, 1.5, .9] : [9, .5, .25])[cfg.chat]) return; if (m.last && m.left < 12 && g <= 5 && m.phase === 'live') { if (t - this.quietAt > 1.6) this.call(2, m.h ? [this.N(m.h), this.R('drib')] : [this.R('loud')]); return; } this.topic(t, m);
  }
  you(V, p, m, a, b) { // your season, in tonight's game: what you average, what you did last time, how you are being used. Each thing comes up once a night
    const D = this.youD ??= {}, n = V.name, pts = p.s.pts, part = 1 - m.left / Math.max(1, m.np * m.o.half), A1 = V.avg ? V.avg.toFixed(1) : '', on = m.ps.includes(p), L = []; const add = (k, ok, w, txt, sp, num) => { if (ok && !D[k]) L.push([k, w, txt, sp, num]); };
    add('avgn', V.g >= 2 && V.avg >= 3.5 && part < .8, 6, `Averaging ${A1}`, a, Math.round(V.avg)); add('lastn', V.g >= 1 && V.last >= 4 && !V.quiet && part < .8, 6, `${V.last} points last game`, b, V.last); add('c_debut', V.debut, 12, 'First career game');
    add('c_hot', V.hot && part < .6, 7, `${V.last} points last game`); add('c_quiet', V.quiet && part < .6, 7, `${V.last} points last game, averaging ${A1}`); add('c_up', V.up, 4, 'Scoring up three games in a row'); add('c_bench', V.bench && !V.debut && on, 3, 'Coming off the bench'); add('c_more', V.more, 5, 'Minutes going up'); add('c_feed', V.fed && on, 3, 'Teammates look here first'); add('c_cut', V.cut && on && pts < 6, 3, 'Low teammate chemistry'); add('c_lean', V.lean, 3, `Averaging ${A1}`);
    add('c_above', V.g >= 3 && V.avg >= 4 && pts > V.avg && part < .95, 14, `${pts} tonight, averaging ${A1}`); add('c_below', V.g >= 3 && V.avg >= 6 && pts < V.avg * .45 && part > .6, 6, `${pts} tonight, averaging ${A1}`);
    while (L.length) { let r = rnd(L.reduce((q, x) => q + x[1], 0)), i = 0; while ((r -= L[i][1]) > 0 && i < L.length - 1) i++; const [k, , txt, who, num] = L.splice(i, 1)[0], sp = who || (rnd() < .5 ? a : b), c = who ? (idx[sp + '|' + k] || []).find(j => +LINES[j][2].match(/\d+/)[0] === num) ?? null : any(sp, k), nm = this.name(p, sp); if (c === null || nm === null) continue; this.youOk = () => { D[k] = 1; if (k === 'lastn') D.c_hot = 1; if (k === 'c_hot' || k === 'c_quiet') D.lastn = 1; hud.toast(n, txt, m.o.teams[0].c1); }; return [nm, c]; } return null;
  }
  leaving(p) { const sp = rnd() < .5 ? this.crew.a : this.crew.b, n = this.name(p, sp), i = any(sp, 'o_out'); if (n !== null && i !== null) this.say(6, [n, i], 'o_out', { ttl: 4 }); } cheer() { const i = any(rnd() < .5 ? this.crew.a : this.crew.b, 'i_cheer'); if (i !== null) this.say(6, [i], 'i_cheer', { ttl: 5 }); } // you head for the bench; the cheerleaders run out
  checkIn() { const i = any(rnd() < .5 ? this.crew.a : this.crew.b, 'i_in'); if (i !== null) this.say(5, [i], 'i_in', { ttl: 5 }); } // you are back on the floor
  topic(t, m) { // everything the booth can bring up, each with its own clock; the ones that don't fit right now return nothing
    const a = this.crew.a, b = this.crew.b, A = c => any(a, c), B = c => any(b, c), has = c => idx[a + '|' + c], id = i => m.o.teams[i].id, T = i => this.team(id(i)), TI = i => this.team(i), RT = i => this.team(i, 'team', this.sp), nm = p => this.name(p), N = p => this.N(p), marg = Math.abs(m.score[0] - m.score[1]), w = m.score[0] > m.score[1] ? 0 : 1, L = this.lg, all = m.all || m.ps, by = k => [...all].sort((x, y) => (y.s[k] || 0) - (x.s[k] || 0))[0], played = m.score[0] + m.score[1], short = this.mode === 'call' && m.phase === 'live';
    const two = (x, y) => x === null || x === undefined || y === null || y === undefined ? null : [x, y], react = S => { const r = S && rnd() < .5 ? B('react') : null; return r !== null && !stale(r) ? [...S, r] : S; }, stars = [0, 1].map(k => [...m.ps].filter(p => p.tm === k).sort((x, y) => (y.o ?? y.a.three + y.a.fin + y.a.def) - (x.o ?? x.a.three + x.a.fin + x.a.def))[0]);
    const V = this.tv.me, Me = V && all.find(p => p.src.me && p.tm === 0), U = () => this.you(V, Me, m, a, b);
    const K = [ // name, seconds before it can come round again, how likely, what is said
      ['res', 0, 30, () => { const r = this.res; if (!r) return null; if (t - r.at > 20) { this.res = null; return null; } const sp = LINES[r.seq[0]][0], B = idx[sp + '|back']; return r.cut && B ? [[...B].sort((x, y) => (said[x] || 0) - (said[y] || 0))[Math.floor(rnd(2))], ...r.seq] : r.seq; }],
      ['bk', 0, 26, () => this.bk?.[1] === null ? null : this.bk], ['you', short ? 26 : 16, V ? 9 : 0, () => Me ? U() : null],
      ['praise', 14, 5, () => this.praise(m.h || pick(m.ps))], ['pts', 16, 4, () => { const p = by('pts'); return two(N(p), this.num('pts', p.s.pts)); }], ['cook', 60, 2, () => { const p = by('pts'); return p.s.pts >= 10 ? two(N(p), this.R('ryou')) : null; }], ['glassn', 45, 2, () => { const p = by('reb'); return two(N(p), this.num('reb', p.s.reb)); }], ['dimes', 45, 2, () => { const p = by('ast'); return two(N(p), this.num('ast', p.s.ast)); }],
      ['lead', 26, 3, () => marg ? two(RT(id(w)), this.num('lead', marg)) : [this.R('tied')]], ['mine', 40, 2, () => { const p = pick(m.ps); return p.s.pts >= 8 ? two(N(p), this.num('pts', p.s.pts)) : null; }],
      ['tlead', 70, 2, () => marg >= 4 ? react(two(T(w), A('t_lead'))) : null], ['ttrail', 80, 2, () => marg >= 7 ? two(T(1 - w), A('t_trail')) : null], ['trun', 45, 4, () => { const k = m.run[0] >= 6 ? 0 : m.run[1] >= 6 ? 1 : -1; return k < 0 ? null : two(T(k), A('t_run')); }],
      ['even', 80, 2, () => marg <= 3 && played > 16 ? [A('even')] : null], ['early', 400, 5, () => played < 14 ? [A('early')] : null], ['blow', 120, 3, () => marg >= 15 ? [A('blow')] : null], ['crunch', 45, 5, () => m.last && marg <= 6 && has('crunch') ? [A('crunch')] : null],
      ['tglass', 120, 2, () => { const r = [0, 1].map(k => all.filter(p => p.tm === k).reduce((q, p) => q + p.s.reb, 0)), k = r[0] > r[1] ? 0 : 1; return Math.abs(r[0] - r[1]) >= 5 && has('t_glass') ? two(T(k), A('t_glass')) : null; }], ['pen', 90, 3, () => { const k = [0, 1].find(k => m.tf?.[k] > m.bonus); return k === undefined || !has('t_pen') ? null : two(T(k), A('t_pen')); }],
      ['nlead', 80, 3, () => { const p = by('pts'); return p.s.pts >= 6 ? react(two(nm(p), A('n_lead'))) : null; }], ['board', 90, 2, () => { const p = by('reb'); return p.s.reb >= 5 && has('n_board') ? two(nm(p), A('n_board')) : null; }], ['dish', 90, 2, () => { const p = by('ast'); return p.s.ast >= 4 && has('n_dish') ? react(two(nm(p), A('n_dish'))) : null; }],
      ['cold', 90, 3, () => { const p = m.ps.find(p => p.s.fga >= 5 && (p.s.fgm ?? 9) / p.s.fga < .3); return p ? two(nm(p), A('n_cold')) || two(N(p), this.R('cold')) : null; }], ['nmatch', 110, 3, () => react(two(nm(pick(stars)), A('n_match')))],
      ['duel', 150, 4, () => { const [x, y] = stars; if (has('n_duel') && nm(x) !== null && nm(y) !== null) return [idx['M|n_duel'][0], nm(x), idx['M|n_duel'][1], nm(y), rnd() < .6 ? B('react') : null]; return N(x) !== null && N(y) !== null && this.R('top') !== null ? [this.R('top'), N(x), this.R('nand'), N(y)] : null; }],
      ['streak', 130, short ? 1 : 4, () => { const k = pick(L.up || []); return k === undefined ? null : react([A('around'), ...(two(TI(k), A('t_streak')) || [])]); }], ['slide', 150, short ? 1 : 3, () => { const k = pick(L.down || []); return k === undefined ? null : react(two(TI(k), A('t_slide'))); }], ['best', 200, 3, () => L.best === undefined ? null : react(two(TI(L.best), A('t_top')))], ['worst', 300, 2, () => L.worst === undefined ? null : two(TI(L.worst), A('t_bottom'))],
      ['result', 40, short ? 2 : 5, () => { const g = L.games?.length ? L.games.splice(Math.floor(rnd(L.games.length)), 1)[0] : null; return g && idx[this.sp + '|beat'] ? [rnd() < .5 ? this.R('around') : null, RT(g[0]), idx[this.sp + '|beat']?.[1] ?? null, RT(g[1])] : null; }],
      ['champ', 420, 3, () => L.champ === undefined ? null : [A('hist'), TI(L.champ), this.nat && rnd() < .7 ? B('reacthist') : null]], ['mvpwas', 420, 2, () => L.mvp && N(L.mvp) !== null && this.R('mvpwas') !== null ? [this.R('mvpwas'), N(L.mvp)] : null], ['race', 240, 3, () => L.race ? react(two(nm(L.race), A('n_mvpr')) || two(N(L.race), this.R('mvprace'))) : null],
      ['scor', 260, 3, () => L.pts ? react(two(nm(L.pts), A('n_scor')) || two(N(L.pts), this.R('lscor'))) : null], ['lreb', 300, 2, () => L.reb ? two(N(L.reb), this.R('lreb')) : null], ['last', 300, 2, () => L.ast ? two(N(L.ast), this.R('last')) : null],
      ['next', 260, 3, () => L.next === undefined ? null : [A('ahead'), ...(two(TI(L.next), A('t_next')) || []), this.nat && rnd() < .5 ? B('reactnext') : null]],
      ['gab', short ? 40 : 10, short ? 2 : 11, () => this.C('gab')], ['league', 50, short ? 1 : 6, () => this.C('league')], ['quietx', 60, short ? 1 : 4, () => this.C('quiet')], ['quiet', 24, 3, () => [this.B('quiet')]], ['tease', 90, 2, () => [this.B('tease')]],
      ['fact', 18, short ? 2 : 7, () => { if (!this.facts.length) return null; const f = this.facts.splice(Math.floor(rnd(this.facts.length)), 1)[0], i = this.nat ? this.line(f.sp || 'D', [f.c]) : null; if (f.t) hud.toast(f.p || f.team, f.t, f.k || '#f2efe9'); return i !== null ? [f.p && nameIx.M[last(f.p)], i] : null; }]
    ].filter(k => t - (this.said?.[k[0]] ?? -999) > k[1] / [.7, 1, 1.25][cfg.chat]);
    while (K.length) { let r = rnd(K.reduce((q, k) => q + k[2], 0)), i = 0; while ((r -= K[i][2]) > 0 && i < K.length - 1) i++; const [k, , , fn] = K.splice(i, 1)[0], S = fn()?.flat().filter(x => x !== null && x !== undefined); if (!S?.length) continue; if (!['res', 'you', 'bk'].includes(k) && K.length > 3 && LINES[S[0]][0] === this.lastSp && !(S.length > 1 && LINES[S.at(-1)][0] !== this.lastSp) && rnd() < .75) continue; (this.said ??= {})[k] = t; const conv = k === 'res' ? this.res.conv : ['gab', 'league', 'quietx'].includes(k); if (k === 'res') this.res = null; if (this.say(1, S, null, { talk: 1 }) && this.cur) { if (conv) this.cur.conv = 1; if (k === 'you') this.youOk(); if (k === 'bk') this.bk = null; } else if (k === 'you') this.said.you = 0; return true; } return false;
  }
}
// Contests, the parade and other shows without a match: hand over the exchange and the booth talks through it.
let solo = null; export function show(kind) {
  const N = booth && !booth.m ? booth : new Caster({ crew: 'national', kind: 'star' }); clearInterval(solo); solo = setInterval(() => { if (booth !== N) return clearInterval(solo); N.tick(); }, 100); N.quietAt = clock();
  const S = { parade: [N.C('parade')], dkc: [N.A('dkc'), N.B('dkc')], next: [N.A('dkc', x => !/^Welcome/.test(x))], dkhi: [N.A('dkhi'), N.B('dkhi')], dklo: [N.A('dklo'), N.B('dklo')], tpc: [N.A('tpc', x => /^Three/.test(x)), N.B('tpc')], tphot: [N.A('tphot')], tpend: [N.A('tpend')], awards: [N.A('intro_star')] }[kind]; if (['dkc', 'tpc', 'parade'].includes(kind)) { N.t0 = clock(); if (!N.cur) N.intro(S); } else N.say(kind === 'dkhi' ? 9 : 6, S, kind, { ttl: 4 }); return N;
}
export const hush = () => { booth?.stop(); clearInterval(solo); };
