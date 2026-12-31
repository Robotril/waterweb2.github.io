// Who a player is: archetype, personality, the way they dribble and the way they defend. Data and small rules only.
import { clamp } from './core.js';
import { deriv, inches, MOVES } from './data.js';
const hsh = (a, b) => { let h = (a | 0) * 2654435761 ^ [...b].reduce((n, c) => n * 31 + c.charCodeAt(0) | 0, 11); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

// ---------- archetypes ----------
// w: how skills are weighed. kit: a preset to start from. good and bad are what the numbers really do on the court
export const ARCH = {
  slasher: { n: 'Slasher', t: 'Gets downhill and finishes before help arrives.', w: { fin: .42, spd: .3, hnd: .18, dnk: .1 }, good: 'Speed at the rim, layups in traffic', bad: 'Left open from deep', b: 'Slasher', pk: ['create', 'quick'] },
  sharp: { n: 'Sharpshooter', t: 'Bends a defense from eight metres out.', w: { three: .6, mid: .25, siq: .15 }, good: 'Wide shooting window, range', bad: 'Gets bodied inside', b: 'Sharpshooter', pk: ['basic', 'pocket'] },
  play: { n: 'Playmaker', t: 'Sees it a second early and makes the other four better.', w: { pas: .36, pmk: .36, hnd: .28 }, good: 'Lobs, passing lanes, telling teammates to shoot', bad: 'Less size on defense', b: 'Playmaker', pk: ['basic', 'street'] },
  lock: { n: 'Lockdown Defender', t: 'Takes the other team\'s best player out of the game.', w: { def: .5, stl: .25, diq: .25 }, good: 'Tight contests, steals', bad: 'Needs others to create', b: 'Two-way wing', pk: ['basic', 'basic'] },
  ath: { n: 'Athletic Finisher', t: 'Lives above the rim.', w: { dnk: .62, spd: .22, str: .16 }, good: 'Vertical, alley-oops, posters', bad: 'Jump shot and handle come later', b: 'Slasher', pk: ['flyer', 'basic'] },
  two: { n: 'Two-Way Player', t: 'Plays both ends and never needs hiding.', w: { def: .3, stl: .1, diq: .1, three: .22, fin: .18, mid: .1 }, good: 'No obvious weakness', bad: 'No single elite skill', b: 'Two-way wing', pk: ['basic', 'basic'] },
  post: { n: 'Post Scorer', t: 'Seals, bumps and scores from two steps.', w: { str: .32, reb: .28, blk: .14, fin: .26 }, big: 1, good: 'Contact dunks, second chances', bad: 'Slow in space', b: 'Rim protector', pk: ['power', 'basic'] },
  all: { n: 'All-Around', t: 'A little of everything, every night.', w: null, good: 'Fits any lineup', bad: 'Reaches the best dunks and dribbles later', b: 'Two-way wing', pk: ['basic', 'basic'] }
};
export function archOf(a0, h = 1) { const a = a0.siq === undefined ? deriv(a0) : a0, n = inches(h), S = Object.entries(ARCH).filter(([, x]) => x.w).map(([k, x]) => [k, Object.entries(x.w).reduce((s, [q, w]) => s + a[q] * w, 0) + (x.big ? clamp((n - 80) * 1.4, -14, 8) : 0) - (k === 'two' ? 0 : 1.5)]).sort((x, y) => y[1] - x[1]); return S[0][1] - S.at(-1)[1] < 13 ? 'all' : S[0][0]; }
// Points for a new player, by archetype. Same pool as building by hand.
export const KITS = { slasher: [77, { fin: 9, spd: 8, hnd: 7, dnk: 5, mid: 4, stm: 4, str: 4, def: 3, siq: 3 }], sharp: [77, { three: 9, mid: 8, siq: 6, ft: 5, spd: 4, hnd: 4, pas: 3, stm: 3, clu: 3, fin: 3, def: 3 }], play: [74, { hnd: 9, pas: 8, pmk: 8, spd: 7, mid: 4, three: 4, fin: 4, stl: 3, stm: 3, led: 3 }], lock: [79, { def: 9, stl: 8, diq: 8, spd: 6, str: 4, stm: 4, three: 4, blk: 3, fin: 3 }], ath: [80, { dnk: 9, spd: 8, str: 6, fin: 7, stm: 4, reb: 4, blk: 3, def: 3 }], two: [80, { def: 7, three: 7, fin: 6, mid: 5, stl: 5, diq: 5, spd: 5, stm: 3, reb: 4 }], post: [83, { str: 9, reb: 9, fin: 8, blk: 6, dnk: 5, mid: 4, diq: 4, def: 4 }], all: [78, { three: 5, mid: 5, fin: 5, dnk: 4, hnd: 5, pas: 5, def: 5, stl: 4, reb: 5, spd: 5, str: 4, stm: 4 }] };

// ---------- personality ----------
// fx: small rating changes on game night. The rest is behaviour read by the match and the career
export const PERS = {
  comp: { n: 'Competitive', t: 'Hates losing more than he likes winning.', d: 'More energy, steadier late', fx: { stm: 6, clu: 5 } },
  conf: { n: 'Confident', t: 'The next one is always going in.', d: 'Contests bother the shot less', fx: { siq: 5 } },
  team: { n: 'Team-oriented', t: 'Finds the open man first.', d: 'Better passes, teammates shoot better', fx: { pas: 4, pmk: 4 } },
  aggr: { n: 'Aggressive', t: 'Turns every play into contact.', d: 'Strips and strength, more fouls', fx: { stl: 5, str: 4, diq: -5 } },
  resv: { n: 'Reserved', t: 'Says little, misses nothing.', d: 'Smarter defense, fewer fouls, never taunts first', fx: { diq: 5 } },
  clutch: { n: 'Clutch', t: 'Wants the ball with the clock running out.', d: 'A bigger window in close finishes', fx: { clu: 16 } },
  show: { n: 'Showman', t: 'Plays for the last row.', d: 'Flashier dunks and dribbles, louder taunts', fx: { swg: 12, dnk: 1 } }
};
PERS.comp.t = 'Hates losing more than anyone likes winning.';
export const persOf = src => PERS[src.pers] ? src.pers : src.me ? 'comp' : Object.keys(PERS)[Math.floor(hsh(src.id || 0, 'pers') * 7)];

// ---------- dribble packages ----------
// like: moves this package makes cheaper and sharper. boost: how hard the first step is after a move that works
export const DRIBS = {
  basic: { n: 'Fundamentals', t: 'Crossover, hesitation, step-back. Nothing wasted.', like: ['cross', 'hesi', 'step'], need: {}, boost: 1 },
  quick: { n: 'First Step', t: 'One move, then gone.', like: ['hesi', 'inout', 'cross', 'yoyo'], need: { spd: 68, hnd: 60 }, boost: 1.6 },
  pocket: { n: 'Pull-Up', t: 'Everything ends in space for a jumper.', like: ['step', 'snatch', 'legs', 'hesi'], need: { hnd: 62, mid: 64 }, boost: .8 },
  street: { n: 'Street', t: 'Low, fast and one more than you expected.', like: ['cross', 'dbl', 'killer', 'legs', 'sham'], need: { hnd: 74 }, boost: 1.1 },
  smooth: { n: 'Smooth Operator', t: 'Behind the back and around, never in a hurry.', like: ['back', 'wrap', 'spin', 'half', 'inout'], need: { hnd: 70 }, boost: 1.1 },
  bully: { n: 'Bully Ball', t: 'Shoulder first, spin off the contact.', like: ['spin', 'half', 'hesi', 'back'], need: { str: 70, hnd: 55 }, boost: 1.2 }
};
export const dribOpen = (a, k) => Object.entries(DRIBS[k].need).every(([q, v]) => a[q] >= v), dribLacks = (a, k) => Object.entries(DRIBS[k].need).filter(([q, v]) => a[q] < v);
export const dribOf = src => { const a = src.attr.str === undefined ? deriv(src.attr) : src.attr; if (DRIBS[src.dr]) return src.dr; if (src.me) return 'basic'; const L = Object.keys(DRIBS).filter(k => k !== 'basic' && dribOpen(a, k)); return L.length ? L.sort((x, y) => hsh(src.id || 0, y) - hsh(src.id || 0, x))[0] : 'basic'; };
export const moveNames = k => DRIBS[k].like.map(m => MOVES[m].n);

// ---------- how somebody defends ----------
// gap: metres of cushion added. stl, jump: how often they go for it. help: how far they shade off their own man
export const DSTYLE = {
  lock: { n: 'Lockdown', t: 'Stays attached, waits for a mistake', gap: -.17, stl: .9, jump: .85, help: .8, bite: -.04 },
  aggr: { n: 'Aggressive', t: 'Gambles for steals and leaves his feet', gap: -.08, stl: 1.6, jump: 1.35, help: 1, bite: .06 },
  rim: { n: 'Rim protector', t: 'Gives up the jumper to guard the basket', gap: .28, stl: .5, jump: 1.25, help: 1.6, bite: 0 },
  bal: { n: 'Balanced', t: 'Plays the percentages', gap: 0, stl: 1, jump: 1, help: 1, bite: 0 }
};
DSTYLE.aggr.t = 'Gambles for steals and leaves the floor early';
export const dstyleOf = src => { const a = src.attr.str === undefined ? deriv(src.attr) : src.attr, n = inches(src.look?.h); return n >= 81 && a.blk >= 62 ? 'rim' : persOf(src) === 'aggr' || a.stl > a.diq + 8 ? 'aggr' : a.def >= 74 ? 'lock' : 'bal'; };
