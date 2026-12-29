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
  ast: [.8, 1.2], stl: [1, .45], blk: [.8, .4], reb: [.35, .15], fgm: [.5, .15], miss: [-.42, -.28], to: [-1.1, -.7], pf: [-.35, 0], tau: [-.3, 0], tech: [-2.4, -.8], flag: [-2, -.6] };
// The one grade you see during a game. Good plays raise it, careless ones lower it, and the last thing that moved it is written next to it
const G = { ast: [4, 'Assist'], stl: [4.5, 'Steal'], blk: [4.5, 'Block'], reb: [1.4, 'Rebound'], fgm: [3.4, 'Made shot'], tpm: [1.2, 'Three'], ftm: [.8, 'Free throw'], back: [3, 'Backed it up'], miss: [-2, 'Missed shot'], to: [-5, 'Turnover'], pf: [-2.6, 'Foul'], tau: [-1, 'Taunting'], tech: [-13, 'Technical foul'], flag: [-11, 'Flagrant foul'], ej: [-20, 'Ejected'] };
const L = [[95, 'A+'], [88, 'A'], [82, 'A-'], [76, 'B+'], [70, 'B'], [63, 'B-'], [57, 'C+'], [51, 'C'], [45, 'C-'], [39, 'D+'], [31, 'D'], [-1, 'F']]; export const letter = v => L.find(x => v >= x[0])[1];
export class Bond {
  constructor(m, o) {
    this.m = m; this.mates0 = o.mates; this.trust0 = o.trust; this.dm = this.dc = 0; this.g = 63.5; this.top = this.g; this.share = o.share; this.me = o.me; this.s = m.all.find(p => p.src.me).s; this.was = this.now(); this.tot = m.np * m.o.half; this.k = 1 / Math.max(1, Math.sqrt(this.tot / 300)) / Math.sqrt(clamp(o.share, .4, 1)); this.start = o.share >= .62; this.plan(); this.sat = 0; this.at = -9; this.skip = 0;
  }
  now() { const s = this.s; return { ast: s.ast, stl: s.stl, blk: s.blk, reb: s.reb, fgm: s.fgm, miss: s.fga - s.fgm, to: s.to, pf: s.pf, tau: s.tau || 0, tpm: s.tpm, ftm: s.ftm, back: s.back || 0, tech: s.tech || 0, flag: s.flag || 0, ej: s.ej ? 1 : 0 }; }
  get mates() { return clamp(this.mates0 + this.dm, 0, 100); } get trust() { return clamp(this.trust0 + this.dc, 0, 100); } get feed() { return feed(this.mates, this.trust); } get bias() { return (this.feed - 50) / 50; }
  get played() { return this.s.sec; }
  plan() { // stretches you sit, in seconds from the opening tip. A bench player checks in once a half, a starter rests in the middle of each
    const H = this.tot / 2, gap = (1 - this.share) * H, lead = Math.min(H * .34, this.share * H * .5); this.off = gap < 12 ? [] : [0, 1].map(h => this.start ? [h * H + lead, h * H + lead + gap] : [h * H, h * H + gap]);
  }
  due() { // how long ago you were meant to come out, in game seconds, or -1 when it is not time
    const m = this.m; if (m.ot || m.phase === 'end') return -1; const t = this.tot - m.left, q = this.off.find(([a, b]) => t >= a - .5 && t < b - 5); return q ? Math.max(0, t - q[0]) : -1;
  }
  sits() { // called whenever play is about to restart: is it time to sit, and until when?
    const m = this.m; if (m.ot || m.phase === 'end') return null; const t = this.tot - m.left, i = this.off.findIndex(([a, b]) => t >= a - .5 && t < b - 5); if (i < 0) return null; const [a, b0] = this.off[i], b = Math.max(b0, Math.min(b0 + Math.max(0, t - a), (i + 1) * this.tot / 2 - 12)); // coming out late means coming back a little later too
    if (this.start && !this.kept?.[i]) { (this.kept ??= [])[i] = 1; if (this.dc >= 2.2) { this.off[i] = [a, a]; this.extra = 1; hud.say('Coach leaves you in. You have earned these minutes', 2600); return null; } }
    if (!this.start && this.dc >= 3 && i === 1 && !this.extra) { this.extra = 1; const n = a + (b - a) * .6; this.off[i] = [a, n]; return n - 5 > t ? this.tot - n : null; } // a big first half brings the bench player back sooner
    this.off[i] = [a, a]; return this.tot - b;
  }
  hear() { // after every event the box score is compared with the last one
    const n = this.now(); let c = 0, t = 0, g = 0, big = 0, why = ''; for (const k in G) { const d = n[k] - this.was[k]; if (d <= 0) continue; if (W[k]) { c += W[k][0] * d; t += W[k][1] * d; } g += G[k][0] * d; if (Math.abs(G[k][0]) > big) { big = Math.abs(G[k][0]); why = G[k][1]; } } this.was = n; if (!g) return; if (why === 'Missed shot' && this.m.b?.con > .6) { c -= .4; t -= .25; g -= 1.4; why = 'Forced shot'; } // forcing it over a hand costs a little more
    this.dc = clamp(this.dc + c * this.k, -6, 7); this.dm = clamp(this.dm + t * this.k, -5, 7); this.mark(g, why);
  }
  mark(g, why) { const k = clamp(this.k * 1.25, .35, 1.4), room = g > 0 ? clamp((104 - this.g) / 42, .1, 1) : clamp(this.g / 45, .15, 1); this.g = clamp(this.g + g * k * room, 0, 100); this.top = Math.max(this.top, this.g); this.why = why; this.show(g > 0 ? 1 : -1, why); } // the closer to an A+, the harder it is to climb
  cost(n) { this.trust0 = Math.max(0, this.trust0 - n); this.mark(-n * 2, 'Took over a timeout'); } get letter() { return letter(this.g); }
  show(d = 0, why = '') { hud.grade(this.g, this.letter, d, why); }
  over() { return { grade: this.letter, g: Math.round(this.g), dc: +clamp(this.dc + (this.g - 63.5) / 24, -7, 8).toFixed(2), dm: +this.dm.toFixed(2), share: this.tot ? clamp(this.played / this.tot, .05, 1) : this.share }; }
}
