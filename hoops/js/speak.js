// Voices for people who are not commentators: reporters, the sideline, coaches and your own player. Lines are found by their words.
import { cfg, sfx } from './core.js';
import { SAYS } from './says.js';
const files = {}, cache = new Map(); let src = null, gain = null, id = 0, dev = 0, ends = null;
export const VOICES = [['Easygoing', 'Warm and relaxed'], ['Deep', 'Low and calm'], ['Bold', 'Strong and confident'], ['Bright', 'Clear and upbeat']];
const key = t => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(), on = () => cfg.sound && cfg.talk !== 0 && cfg.talk !== 3 && !sfx.q;
const get = f => files[f] ??= fetch(`audio/${f}.mp3?7`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => files[f] = b).catch(() => files[f] = 0);
let tap = null, wave = null; // listens in on whoever is speaking, so a drawn mouth can follow
let verb = null; // a touch of the press room around the player's voice, so it does not sound like a recording booth
const air = (a, g) => { if (!verb) { const n = Math.floor(a.sampleRate * .32), b = a.createBuffer(2, n, a.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; for (let i = Math.floor(a.sampleRate * .009); i < n; i++) { y += (Math.random() * 2 - 1 - y) * .35; d[i] = y * Math.exp(-i / a.sampleRate * 15); } } const v = a.createConvolver(); v.buffer = b; verb = a.createGain(); verb.gain.value = .16; verb.in = v; v.connect(verb); verb.connect(sfx.voices); } g.connect(verb.in); };
const ORDER = ['side', 'pod', 'stu', 'co', 'gm', 'fan', 'rv', 'nat', 'pro', 'dex', 'kind', 'local', 'ex'];
export const say = {
  me: 0, // which of the four voices the player picked
  file(text) { const k = key(text), mt = this.me === 1 ? ['t2', 'm2'] : ['t1', 'm1']; return [...ORDER, ...mt, 'me' + this.me].find(f => SAYS[f]?.[k]); }, // whoever recorded these words
  auto(text, done) { const f = this.file(text); if (!f || !on() || !sfx.ctx) { this.stop(); done?.(0); return 0; } this.line(f, text, done); return this.len(f, text); }, // speaks it and returns its length, or 0 when there is nothing to hear
  as(f, text) { if (!on() || !sfx.ctx || !SAYS[f]?.[key(text)]) { this.stop(); return 0; } this.line(f, text); return this.len(f, text); }, // the same words said by one particular person
  load(...fs) { fs.forEach(get); },
  has: (f, t) => !!SAYS[f]?.[key(t)], len: (f, t) => SAYS[f]?.[key(t)]?.[2] || 0,
  async line(f, text, done) { // f is the voice file. Calls done when the line ends, or straight away when there is nothing to play
    this.stop(); const e = SAYS[f]?.[key(text)], a = sfx.ctx, n = id; if (!on() || !a || !e) { done?.(0); return 0; } let b = cache.get(f + e[0]);
    if (!b) { const d = await get(f); if (n !== id) return 0; if (!d) { done?.(0); return 0; } try { b = await a.decodeAudioData(d.slice(e[0], e[0] + e[1])); } catch { done?.(0); return 0; } if (n !== id) return 0; cache.set(f + e[0], b); if (cache.size > 24) cache.delete(cache.keys().next().value); }
    gain = a.createGain(); gain.gain.value = cfg.vol / 100 * 1.15; gain.connect(sfx.voices); if (!tap || tap.context !== a) { tap = a.createAnalyser(); tap.fftSize = 512; wave = new Uint8Array(512); } gain.connect(tap); if (/^me/.test(f)) air(a, gain); src = a.createBufferSource(); src.buffer = b; src.connect(gain); src.start(); sfx.under(true); const my = src; src.onended = () => { if (src === my) { src = null; sfx.under(false); done?.(1); } }; return b.duration;
  },
  get talking() { return !!src; },
  level() { if (!src || !tap) return null; tap.getByteTimeDomainData(wave); let q = 0; for (let i = 0; i < 512; i += 2) q += (wave[i] - 128) ** 2; return Math.min(1, Math.sqrt(q / 256) / 128 * 5.5 / Math.max(.2, cfg.vol / 100)); }, // how loud the voice is this instant, or null when nobody is heard
  stop() { id++; if (src) { const s = src; src = null; try { s.stop(); } catch { } sfx.under(false); } },
  sample(i) { this.line('me' + i, 'My teammates put me in good spots all night.'); }
};
