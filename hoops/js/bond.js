// Trust, on the floor. The coach's trust sets how long you play, and a mix of teammate chemistry and coach trust decides how often the ball finds you.
// Both move while you play, a little at a time, and the same numbers are what the game hands back to your career at the end.
import { clamp, rint } from './core.js';
import { hud } from './hud.js';
const ROOKIE = [.72, .85, .93]; // nobody plays a whole game on their first night
export const minutes = (trust, games = 99) => clamp((.26 + trust * .0068) * (ROOKIE[games] ?? 1), .28, .94); // the part of a game the coach plans to give you
export const feed = (mates, trust) => clamp(mates * .55 + trust * .45, 0, 100); // how willing they are to pass to you
export const feedWord = v => v >= 72 ? 'They look for you first' : v >= 56 ? 'They look for you' : v >= 42 ? 'You get your share' : v >= 28 ? 'Only when you are open' : 'They look past you';
export const planWord = s => s >= .85 ? 'most of the game' : s >= .68 ? 'a starter\'s minutes' : s >= .5 ? 'a real rotation role' : s >= .4 ? 'a short stretch each half' : 'a few minutes off the bench';
const W = { // stat, coach trust, teammate chemistry
  ast: [.8, 1.2], stl: [1, .45], blk: [.8, .4], reb: [.35, .15], fgm: [.5, .15], miss: [-.42, -.28], to: [-1.1, -.7], pf: [-.35, 0], tau: [-.3, 0] };
export class Bond {
  constructor(m, o) {
    this.m = m; this.mates0 = o.mates; this.trust0 = o.trust; this.dm = this.dc = 0; this.share = o.share; this.me = o.me; this.s = m.all.find(p => p.src.me).s; this.was = this.now(); this.tot = m.np * m.o.half; this.k = 1 / Math.max(1, Math.sqrt(this.tot / 300)) / Math.sqrt(clamp(o.share, .4, 1)); this.start = o.share >= .62; this.plan(); this.sat = 0; this.at = -9; this.skip = 0;
  }
  now() { const s = this.s; return { ast: s.ast, stl: s.stl, blk: s.blk, reb: s.reb, fgm: s.fgm, miss: s.fga - s.fgm, to: s.to, pf: s.pf, tau: s.tau || 0 }; }
  get mates() { return clamp(this.mates0 + this.dm, 0, 100); } get trust() { return clamp(this.trust0 + this.dc, 0, 100); } get feed() { return feed(this.mates, this.trust); } get bias() { return (this.feed - 50) / 50; }
  get played() { return this.s.sec; }
  plan() { // stretches you sit, in seconds from the opening tip. A bench player checks in once a half, a starter rests in the middle of each
    const H = this.tot / 2, gap = (1 - this.share) * H, lead = Math.min(H * .34, this.share * H * .5); this.off = gap < 12 ? [] : [0, 1].map(h => this.start ? [h * H + lead, h * H + lead + gap] : [h * H, h * H + gap]);
  }
  sits() { // called whenever play is about to restart: is it time to sit, and until when?
    const m = this.m; if (m.ot || m.phase === 'end') return null; const t = this.tot - m.left, i = this.off.findIndex(([a, b]) => t >= a - .5 && t < b - 5); if (i < 0) return null; const [a, b] = this.off[i];
    if (this.start && !this.kept?.[i]) { (this.kept ??= [])[i] = 1; if (this.dc >= 2.2) { this.off[i] = [a, a]; this.extra = 1; hud.say('Coach leaves you in. You have earned these minutes', 2600); return null; } }
    if (!this.start && this.dc >= 3 && i === 1 && !this.extra) { this.extra = 1; const n = a + (b - a) * .6; this.off[i] = [a, n]; return n - 5 > t ? this.tot - n : null; } // a big first half brings the bench player back sooner
    this.off[i] = [a, a]; return this.tot - b;
  }
  hear() { // after every event the box score is compared with the last one
    const n = this.now(); let c = 0, t = 0; for (const k in W) { const d = n[k] - this.was[k]; if (d > 0) { c += W[k][0] * d; t += W[k][1] * d; } } this.was = n; if (!c && !t) return; if (n.miss && this.m.b?.con > .6 && c < 0) { c -= .4; t -= .25; } // forcing it over a hand costs a little more
    this.dc = clamp(this.dc + c * this.k, -6, 7); this.dm = clamp(this.dm + t * this.k, -5, 7); this.show(c + t > 0 ? 1 : -1);
  }
  cost(n) { this.trust0 = Math.max(0, this.trust0 - n); this.show(-1); }
  show(d = 0) { hud.bond(this.mates, this.trust, d); }
  over() { return { dc: +this.dc.toFixed(2), dm: +this.dm.toFixed(2), share: this.tot ? clamp(this.played / this.tot, .05, 1) : this.share }; }
}
