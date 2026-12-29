// Plays recorded commentary. It knows nothing about basketball: it is handed line numbers and plays them.
import { cfg, sfx } from './core.js';
import { LINES } from './lines.js';
const files = {}, cache = new Map(); const kept = new Map(); let src = null, gain = null, from = 0, speakId = 0, dev = false;
const mode = () => !cfg.sound ? 0 : cfg.talk; // 0 off, 1 voices, 2 voices and captions, 3 captions only
export const voice = {
  get on() { return !!cfg.talk; }, get audible() { const m = mode(); return m === 1 || m === 2; }, get captions() { return cfg.talk >= 2; },
  load(sps) { for (const s of sps) files[s] ??= fetch(`audio/v${s.toLowerCase()}.mp3?4`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => files[s] = b).catch(() => files[s] = 'fail'); },
  ready(s) { return files[s] instanceof ArrayBuffer || files[s] === 'fail'; },
  learn(b) { return new Promise((y, n) => { const a = sfx.ctx; a ? a.decodeAudioData(b).then(y, n) : n(); }); }, keep(id, b) { kept.set(id, b); return b.duration; }, // clips that arrived while playing
  play(id, heat = 0) { // starts one line, cutting off whatever was playing. heat 0..1 lifts it a touch in the biggest games
    this.stop(); if (!this.audible || sfx.q) return; const [sp, , text, off, len] = LINES[id], a = sfx.ctx; if (!a) return; const n = ++speakId; this.duck(true); if (off < 0 && !kept.has(id)) return this.device(sp, text);
    if (!(files[sp] instanceof ArrayBuffer)) { if (files[sp] === 'fail') this.device(sp, text); return; } // the recording could not load: use the device's own voice
    const go = b => { if (n !== speakId) return; gain ??= a.createGain(); gain.disconnect(); gain.connect(sfx.voices); gain.gain.cancelScheduledValues(0); gain.gain.value = cfg.vol / 100 * (1.05 + heat * .25); src = a.createBufferSource(); src.buffer = b; src.playbackRate.value = 1 + heat * .025; src.connect(gain); src.start(); from = a.currentTime; };
    if (kept.has(id)) return go(kept.get(id)); const hit = cache.get(id); if (hit) { cache.delete(id); cache.set(id, hit); return go(hit); }
    a.decodeAudioData(files[sp].slice(off, off + len)).then(b => { cache.set(id, b); if (cache.size > 48) cache.delete(cache.keys().next().value); go(b); }).catch(() => this.device(sp, text));
  },
  device(sp, text) { try { const u = new SpeechSynthesisUtterance(text), v = speechSynthesis.getVoices().filter(v => /^en/.test(v.lang)); u.voice = v['MDEFWXR'.indexOf(sp) % Math.max(1, v.length)] || null; u.pitch = { M: 1.1, D: .75, E: 1.25, F: .95, W: .9, X: 1.4, R: 1 }[sp]; u.rate = 1.12; u.volume = cfg.vol / 100; dev = true; speechSynthesis.speak(u); } catch { } },
  gap(max = .6) { // seconds until the next breath between two words, so nobody is cut off in the middle of one
    if (!src || !sfx.ctx) return max * .4; const b = src.buffer, r = b.sampleRate, d = b.getChannelData(0), p = (sfx.ctx.currentTime - from) * src.playbackRate.value, w = Math.floor(r * .01), E = []; for (let i = Math.floor(p * r); i < Math.min(d.length - w, (p + max) * r); i += w) { let e = 0; for (let k = 0; k < w; k += 2) e += d[i + k] * d[i + k]; E.push(Math.sqrt(e / w * 2)); }
    if (E.length < 6) return 0; const S = E.map((_, i) => (E[i] + (E[i + 1] ?? 0) + (E[i + 2] ?? 0) + (E[i + 3] ?? 0)) / 4), top = Math.max(...E), k = S.findIndex((e, i) => i > 1 && e < top * .1); return (k < 0 ? S.indexOf(Math.min(...S.slice(2, -3))) : k + 1) * .01;
  },
  stop(at = 0) { if (at && src) { const t = sfx.ctx.currentTime; gain.gain.setTargetAtTime(0, t + at, .02); src.stop(t + at + .1); return; } speakId++; if (src) { try { const t = sfx.ctx.currentTime; gain.gain.setTargetAtTime(0, t, .03); src.stop(t + .12); } catch { } src = null; gain = null; } if (dev) { dev = false; try { speechSynthesis.cancel(); } catch { } } },
  duck(v) { sfx.under(v); }
};
