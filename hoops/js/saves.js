// The save shelf. The career and the franchise you have open stay where they always were (js/league.js); every other save waits in IndexedDB.
// With a save code the whole shelf is also kept online, and any device with the code gets the same shelf. Nothing here draws.
import * as C from './league.js';
import { TEAMS } from './data.js';
import { placeOf } from './places.js';
const IX = 'bd-shelf', CK = 'bd-code', ls = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { localStorage.setItem(k, v); }, del: k => { try { localStorage.removeItem(k); } catch { } } };
let ix = {}; try { ix = JSON.parse(ls.get(IX)) || {}; } catch { } const keep = () => { try { ls.set(IX, JSON.stringify(ix)); } catch { } };
const uid = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => 'abcdefghijkmnpqrstuvwxyz23456789'[b & 31]).join(''), hash = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0).toString(36) + t.length.toString(36); };
const raw = m => ls.get(C.KEYS[m]), idOf = r => /"saveId":"([a-z0-9]{8,24})"/.exec(r || '')?.[1], stamp = (r, id) => idOf(r) ? r.replace(/"saveId":"[a-z0-9]+"/, `"saveId":"${id}"`) : r.replace('{', `{"saveId":"${id}",`);
export const activeId = m => idOf(raw(m));
// ---------- the label on each save ----------
const label = j => { const gm = j.role === 'gm' || j.mode === 'franchise', pro = j.team >= 0, t = pro ? TEAMS[j.team] : null, me = gm ? null : j.me || j.teams?.[j.team]?.roster?.find(p => p.me), r = pro && j.teams?.[j.team]; let w = ''; try { w = !pro && j.path?.id ? placeOf(j.path.id).name : ''; } catch { }
  return { n: String((gm ? j.gmName : me?.name || j.gmName) || 'Player').slice(0, 40), r: gm ? 'General manager' : j.role === 'coach' ? 'Head coach' : 'Player', s: j.season || 1, t: pro ? j.team : -1, w: j.stage === 'retired' ? 'Retired' : t ? `${t.city} ${t.name}${r ? `, ${r.w || 0}-${r.l || 0}` : ''}` : w || 'On the way to the pros' }; };
const read = r => { const j = JSON.parse(r); if (!j || ![1, 2].includes(j.v) || !Array.isArray(j.teams)) throw new Error('not a save'); return { j, m: j.mode === 'franchise' ? 'franchise' : 'career' }; };
const enter = (id, m, r, j, o = {}) => { ix[id] = { rev: 0, up: '', ...ix[id], m, h: hash(r), l: label(j), at: Date.now(), ...o }; keep(); return ix[id]; };
// ---------- IndexedDB ----------
let dbp; const open = () => dbp ??= new Promise((ok, no) => { const q = indexedDB.open('blacktop', 1); q.onupgradeneeded = () => q.result.createObjectStore('saves'); q.onsuccess = () => ok(q.result); q.onerror = () => { dbp = null; no(q.error); }; q.onblocked = () => no(new Error('blocked')); });
const box = async (mode, f) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction('saves', mode), q = f(t.objectStore('saves')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); };
const put = (id, r) => box('readwrite', s => s.put(r, id)), get = id => box('readonly', s => s.get(id)), drop = id => box('readwrite', s => s.delete(id));
// ---------- the shelf ----------
for (const m of ['career', 'franchise']) { const r = raw(m); if (!r) continue; try { let id = idOf(r); if (!id) { id = uid(); ls.set(C.KEYS[m], stamp(r, id)); } if (!ix[id]) { const q = raw(m); enter(id, m, q, read(q).j); } } catch { } } // saves made before the shelf existed get a place on it
C.before.push(() => { C.S.saveId ??= uid(); });
C.after.push((r, ok) => { const id = C.S.saveId, m = C.S.mode; if (!ok) return state('full'); const h = hash(r); if (ix[id]?.h === h) return; ix[id] = { rev: 0, up: '', ...ix[id], m, h, l: label(C.S), at: Date.now() }; keep(); later(); });
export const list = () => Object.entries(ix).map(([id, e]) => ({ id, ...e, on: activeId(e.m) === id })).sort((a, b) => b.at - a.at), count = m => Object.values(ix).filter(e => e.m === m).length;
export async function park(m) { const r = raw(m), id = idOf(r); if (r && id) await put(id, r); } // copy the open save to the shelf before anything takes its place
const dataOf = async id => activeId(ix[id].m) === id ? raw(ix[id].m) : get(id);
export async function use(id) { const e = ix[id]; if (!e) return null; if (activeId(e.m) !== id) { const r = await get(id); if (!r) return null; await park(e.m); ls.set(C.KEYS[e.m], r); } return e.m; }
export async function remove(id, tell = true) { const e = ix[id]; if (!e) return; if (activeId(e.m) === id) { ls.del(C.KEYS[e.m]); if (C.S?.saveId === id) C.clear(); } delete ix[id]; keep(); await drop(id).catch(() => { }); if (tell && e.rev && code()) { gone.push(id); ls.set(CK + '-del', JSON.stringify(gone)); sync().catch(() => { }); } }
const strip = r => r.replace(/</g, ''); // no save holds a "<", so one that does was tampered with
export async function add(r, { id = uid(), o } = {}) { r = stamp(strip(r), id); const { j, m } = read(r); await put(id, r); enter(id, m, r, j, o); return id; } // always a new save, never on top of another
// ---------- online ----------
export const code = () => ls.get(CK) || '', nice = c => c.replace(/(.{4})(?=.)/g, '$1-'), clean = c => String(c).toUpperCase().replace(/[^A-Z0-9]/g, '');
let gone = []; try { gone = JSON.parse(ls.get(CK + '-del')) || []; } catch { }
export const st = { k: '', at: 0, on: null, idle: () => true, changed: () => { } }; const state = k => { st.k = k; if (k === 'ok') st.at = Date.now(); st.on?.(k); };
const call = async (path, { method = 'GET', h = {}, body, c = code(), keepalive } = {}) => { const a = new AbortController(), t = setTimeout(() => a.abort(), 25000); try { const r = await fetch('/saves' + path, { method, body, keepalive, signal: a.signal, headers: { ...(c ? { 'x-code': c } : {}), ...h }, cache: 'no-store' }); if (!r.ok) { let e = ''; try { e = (await r.json()).e; } catch { } throw Object.assign(new Error('saves ' + r.status), { s: r.status, e }); } return r; } finally { clearTimeout(t); } };
const zip = r => new Response(new Blob([r]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer(), unzip = b => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
const down = async id => { const q = await call('/' + id); return { r: strip(await unzip(await q.arrayBuffer())), rev: +q.headers.get('x-rev') }; };
async function up(id) { const e = ix[id], r = e && await dataOf(id); if (!r) return; const h = hash(r), body = await zip(r), q = await call('/' + id, { method: 'PUT', body, keepalive: body.byteLength < 6e4, h: { 'x-base': String(e.rev || 0), 'x-meta': encodeURIComponent(JSON.stringify(e.l)).slice(0, 880) } }), { rev } = await q.json(); if (ix[id]) { ix[id].rev = rev; ix[id].up = h; keep(); } }
const dirty = () => Object.keys(ix).filter(id => ix[id].h !== ix[id].up);
let tid = 0, run = null, again = 0; const later = (s = 6) => { if (!code()) return; clearTimeout(tid); tid = setTimeout(() => push().catch(() => { }), s * 1000); };
const once = f => { if (run) { again = 1; return run; } state('busy'); run = f().then(() => state('ok'), e => { state(e.e === 'code' ? 'code' : e.e === 'many' ? 'many' : 'wait'); throw e; }).finally(() => { run = null; if (again) { again = 0; later(2); } }); return run; };
export const push = () => !code() ? Promise.resolve() : once(async () => { for (const id of dirty()) try { await up(id); } catch (e) { if (e.e !== 'newer') throw e; return pull(); } }); // send what changed. If another device got there first, sort it out properly
async function pull() {
  for (const id of [...gone]) { await call('/' + id, { method: 'DELETE' }); gone = gone.filter(x => x !== id); ls.set(CK + '-del', JSON.stringify(gone)); }
  const L = await (await call('')).json(), there = new Set(L.map(r => r.id)); let ch = 0;
  for (const id in ix) if (ix[id].rev && !there.has(id)) { ix[id].rev = 0; ix[id].up = ''; }
  for (const r of L) { const id = r.id, e = ix[id], same = e && e.h === e.up, held = () => C.S?.saveId === id && !st.idle();
    if (r.del) { if (!e || e.rev >= r.rev) continue; if (same && !held()) { await remove(id, false); ch = 1; } else { e.rev = r.rev; e.up = ''; } continue; }
    if (e && r.rev <= e.rev) continue; const d = await down(id), { j, m } = read(d.r), o = { rev: d.rev, up: hash(d.r), at: r.at }; if (idOf(d.r) !== id) continue;
    if (!ix[id]) { await put(id, d.r); enter(id, m, d.r, j, o); ch = 1; if (!raw(m)) ls.set(C.KEYS[m], d.r); continue; }
    if (ix[id].h === ix[id].up) { if (held()) continue; await put(id, d.r); if (held() || ix[id].h !== ix[id].up) continue; if (activeId(m) === id) { ls.set(C.KEYS[m], d.r); if (C.S?.saveId === id) C.load(m); } enter(id, m, d.r, j, o); ch = 1; continue; } // only this device was behind
    await add(d.r, { o: { copy: 1, at: r.at } }); ix[id].rev = d.rev; ix[id].up = ''; ch = 1; // both devices moved on: keep both
  }
  keep(); for (const id of dirty()) await up(id); if (ch) st.changed();
}
export const sync = () => code() ? once(pull) : Promise.resolve();
const join = c => { ls.set(CK, c); gone = []; ls.del(CK + '-del'); for (const id in ix) { ix[id].rev = 0; ix[id].up = ''; } keep(); };
export async function makeCode() { const { code: c } = await (await call('', { method: 'POST', c: '' })).json(); join(c); await sync().catch(() => { }); return c; }
export async function openCode(c) { c = clean(c); if (c.length !== 12) throw Object.assign(new Error('length'), { e: 'code' }); if (run) await run.catch(() => { }); await call('', { c }); if (c !== code()) join(c); await sync(); return c; }
export const leave = () => { clearTimeout(tid); ls.del(CK); ls.del(CK + '-del'); gone = []; st.k = ''; };
document.addEventListener('visibilitychange', () => { if (!code()) return; if (document.hidden) { clearTimeout(tid); if (dirty().length) push().catch(() => { }); } else if (st.idle()) sync().catch(() => { }); else later(2); });
addEventListener('storage', e => { if (e.key === IX) try { ix = JSON.parse(e.newValue) || {}; } catch { } }); addEventListener('online', () => later(1));
