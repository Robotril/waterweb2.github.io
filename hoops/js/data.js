// All teams, brands, people and moves here are made up.
import { rnd, rint, pick, clamp, shuffle } from './core.js';
export const TEAMS = [
  ['Bayport', 'Gulls', 'BAY', '#1687a7', '#ffffff'], ['Cinder City', 'Blaze', 'CIN', '#e4432d', '#ffd54a'], ['Northgate', 'Yetis', 'NGT', '#dfeaf2', '#27496d'], ['Dusty Mesa', 'Scorpions', 'DMS', '#c9822b', '#2b1a12'],
  ['Lakemont', 'Herons', 'LKM', '#2c6e49', '#f3efe0'], ['Neon Valley', 'Vipers', 'NVV', '#7b2d8b', '#c9f24b'], ['Palm Point', 'Surge', 'PPS', '#ff7fa8', '#143642'], ['Redstone', 'Comets', 'RED', '#26263a', '#ff5d5d'],
  ['Harlow', 'Anchors', 'HRL', '#1b3a5c', '#f0e0c0'], ['Crystal Bay', 'Narwhals', 'CRB', '#8fd8e8', '#1d3557'], ['Ironwood', 'Lumberjacks', 'IRW', '#8a2f2a', '#f0e0c0'], ['Frostburg', 'Owls', 'FRB', '#5b6f8f', '#ffffff'],
  ['Vista Verde', 'Matadors', 'VVM', '#0f8a6a', '#ffd54a'], ['Magnolia', 'Monarchs', 'MAG', '#d4a017', '#3a1d4d'], ['Copper Ridge', 'Prospectors', 'CPR', '#b5562a', '#ffffff'], ['Starfall', 'Pilots', 'STF', '#4a55c9', '#ffffff']
].map(([city, name, ab, c1, c2], id) => ({ id, city, name, ab, c1, c2, conf: [0, 1, 2, 4, 8, 9, 10, 11].includes(id) ? 0 : 1 }));
export const CONF = ['East', 'West'], LEAGUE = 'Dynasty'; // LEAGUE is used in award names such as "All-Dynasty": change it here to rename them all
export const NATIONS = [['United States', 'USA', '#27418f', '#ffffff', 84], ['France', 'FRA', '#23399b', '#ffffff', 80], ['Serbia', 'SRB', '#b7202e', '#ffffff', 79], ['Nigeria', 'NGR', '#0a7d4b', '#ffffff', 76], ['Canada', 'CAN', '#d8232a', '#ffffff', 79], ['Australia', 'AUS', '#f2b51d', '#0b5b3c', 77], ['Brazil', 'BRA', '#f4d23c', '#1a7a41', 75], ['Japan', 'JPN', '#f5f5f5', '#c8102e', 74], ['Spain', 'ESP', '#c4122f', '#f9c62b', 78], ['Germany', 'GER', '#23232a', '#f2c230', 79]]
  .map(([city, ab, c1, c2, str], id) => ({ id: 'n' + id, city, name: '', ab, c1, c2, str }));
export const ATTR = { three: '3-point', mid: 'Mid-range', fin: 'Finishing', dnk: 'Dunk', hnd: 'Handles', def: 'Defense', reb: 'Rebounding', spd: 'Speed' };
export const BUILDS = {
  Sharpshooter: { three: 74, mid: 70, fin: 56, dnk: 48, hnd: 64, def: 54, reb: 46, spd: 64, h: .98 }, Slasher: { three: 54, mid: 58, fin: 72, dnk: 76, hnd: 67, def: 56, reb: 52, spd: 72, h: 1 },
  Playmaker: { three: 62, mid: 62, fin: 60, dnk: 50, hnd: 77, def: 56, reb: 44, spd: 74, h: .94 }, 'Rim protector': { three: 42, mid: 54, fin: 70, dnk: 72, hnd: 46, def: 74, reb: 78, spd: 54, h: 1.1 }, 'Two-way wing': { three: 63, mid: 61, fin: 62, dnk: 62, hnd: 60, def: 70, reb: 60, spd: 66, h: 1.03 }
};
export const SKINS = ['#f1c9a5', '#dba678', '#b97a4e', '#8d5a3b', '#6a3f28', '#4a2a1c'], HAIRS = ['#1b1512', '#3b2418', '#7a4a22', '#d9b45b', '#b5362a', '#2f6fd0'], STYLES = ['fade', 'afro', 'flat', 'locs', 'bun', 'long', 'mohawk', 'spiky', 'twists', 'bald', 'buzz', 'curls', 'braids', 'wrap'], BEARDS = [['', 'Clean'], ['stubble', 'Stubble'], ['stache', 'Mustache'], ['goatee', 'Goatee'], [1, 'Full beard']], EYES = ['#4a2c1a', '#241510', '#7a5a2a', '#4f7a4a', '#3f6f9f', '#6f7580'];
const FIRST = 'Aaron Bryce Cole Desmond Ezra Felix Garrett Harlan Ivan Jabari Keon Lamar Marcus Nate Oscar Percy Reggie Silvio Trent Uri Wendell Xavier Yusuf Zane Dre Malik Theo Jalen Omar Kofi Luka Mateo Andre Silas Tariq Niko Cam Zeke Remy Bo Isaiah Kai Deon Marcel Ty Rico Emeka Jonas Pierce Ade Quinn Vic Sol Hugo Rashad Eli Dax Koji Milo'.split(' ');
const LAST = 'Abbott Barlow Coleman Draper Easton Falk Gaines Hollis Ingram Jessup Kendrick Lowell Marsh Nolan Ortiz Pace Rowe Slater Tate Upshaw Vaughn Walsh Yates Zeller Okafor Vance Bellamy Cruz Whitlock Duarte Sato Pruitt Novak Hale Mbeki Castellan Rhodes Tillery Ferro Ngata Brandt Osei Lark Quill Maddox Ferrand Ishida Boone Varga Strick Delacroix Amadi Holt Reyes Teague Kovac Wells'.split(' ');
let pid = Date.now() % 1e9;
// Every category a created player can put points into. The first eight are what the rest of the league is rated on.
export const SKILLS = [
  ['Scoring', [['three', '3-point shooting', 'Wider window from deep'], ['mid', 'Mid-range', 'Wider window inside the arc'], ['fin', 'Layups', 'Finishing through traffic'], ['dnk', 'Dunking', 'Who you can dunk on, and which dunks'], ['ft', 'Free throws', 'Your window at the line'], ['siq', 'Shot IQ', 'Contested shots hurt you less']]],
  ['Creating', [['hnd', 'Dribbling', 'Moves that beat people, fewer strips'], ['pas', 'Passing', 'Faster passes that do not get picked off'], ['pmk', 'Playmaking', 'Teammates shoot better off your passes']]],
  ['Defense', [['def', 'On-ball defense', 'Tougher contests, harder to shake'], ['diq', 'Defense IQ', 'Better reads, fewer fouls called on you'], ['stl', 'Stealing', 'Cleaner swipes and jumped passes'], ['blk', 'Shot blocking', 'Sending shots back'], ['reb', 'Rebounding', 'Winning the ball off the rim']]],
  ['Body', [['spd', 'Speed', 'Up and down the floor'], ['str', 'Strength', 'Contact, box-outs and pushes'], ['stm', 'Stamina', 'Energy comes back faster']]],
  ['Mind', [['clu', 'Clutch', 'Close and late, your window grows'], ['swg', 'Swagger', 'Taunts land, and officials let more go'], ['soc', 'Sociability', 'Teammates, media and followers warm up faster'], ['led', 'Leadership', 'The team plays harder around you'], ['pot', 'Potential', 'How high your ceiling is']]]
];
export const SKNAME = Object.fromEntries(SKILLS.flatMap(g => g[1].map(s => [s[0], s[1]])));
export const deriv = a => ({ ft: a.mid, siq: (a.three + a.mid + a.fin) / 3, pas: a.hnd, pmk: a.hnd * .7 + a.mid * .3, diq: a.def, stl: a.def, blk: (a.def + a.reb) / 2, str: (a.reb + a.dnk) / 2, stm: 45 + a.spd * .25, clu: 55, swg: 55, soc: 55, led: 55, ...a });
const blend = a => a.siq === undefined ? a : { three: a.three * .85 + a.siq * .15, mid: a.mid * .7 + a.ft * .15 + a.siq * .15, fin: a.fin * .85 + a.str * .15, dnk: a.dnk, hnd: a.hnd * .5 + a.pas * .25 + a.pmk * .25, def: a.def * .5 + a.diq * .25 + a.stl * .25, reb: a.reb * .6 + a.blk * .4, spd: a.spd * .75 + a.stm * .25 };
export const ovr = a0 => { const a = blend(a0); const v = Object.keys(ATTR).map(k => a[k]).sort((x, y) => y - x); return Math.max(20, Math.min(100, Math.round((v[0] + v[1] + v[2] + v[3]) * .175 + (v[4] + v[5] + v[6] + v[7]) * .075))); };
// ---------- building a player: a fixed pool of points, and the build is read off how you spend them ----------
export const START = { base: 35, pool: 600, top: 75, max: 90 }, SKEYS = SKILLS.flatMap(g => g[1].map(s => s[0]));
export const stepCost = v => v < 60 ? 1 : v < 75 ? 2 : 3, spent = a => SKEYS.reduce((n, k) => { for (let v = START.base; v < a[k]; v++) n += stepCost(v); return n; }, 0);
export const inches = h => Math.round(78 * (h || 1)), SIZE = { lo: 69, hi: 87, wlo: -2, whi: 9 }, wing = l => l.ws ?? 3, reachOf = l => (inches(l.h) - 78) * .5 + wing(l) - 3, capFor = (k, h, ws = 3) => { const n = inches(h), w = ws - 3, up = Math.max(0, w), dn = Math.max(0, -w); return START.max - Math.round(({ blk: Math.max(0, (78 - n) * 4 - w * 3), reb: Math.max(0, (78 - n) * 3 - w * 2), def: dn * 2, three: up * 2, mid: up * 2, ft: up * 2, dnk: Math.max(0, 73 - n) * 6, spd: Math.max(0, n - 80) * 4, hnd: Math.max(0, n - 80) * 4, stl: Math.max(0, n - 82) * 3 + dn * 3 })[k] || 0); }; // size has a price: big men are slower, small guards do not block shots, long arms make a jump shot harder to repeat
const NICK = {
  Playmaker: ['Floor general', { Sharpshooter: 'Pull-up maestro', Slasher: 'Downhill playmaker', 'Two-way wing': 'Two-way point', 'Rim protector': 'Point forward' }],
  Sharpshooter: ['Pure sniper', { Playmaker: 'Offensive threat', Slasher: 'Three-level scorer', 'Two-way wing': '3-and-D wing', 'Rim protector': 'Stretch big' }],
  Slasher: ['Rim attacker', { Playmaker: 'Shifty shot creator', Sharpshooter: 'Slashing scorer', 'Two-way wing': 'Two-way slasher', 'Rim protector': 'Lob threat' }],
  'Two-way wing': ['Lockdown defender', { Playmaker: 'Point-of-attack stopper', Sharpshooter: '3-and-D specialist', Slasher: 'Transition hound', 'Rim protector': 'Switch-everything defender' }],
  'Rim protector': ['Paint protector', { Playmaker: 'Hub big', Sharpshooter: 'Stretch five', Slasher: 'Athletic big', 'Two-way wing': 'Defensive anchor' }]
}, TRAIT = { clu: 'Ice in the veins', swg: 'Showman', soc: 'Fan favorite', led: 'Natural captain', pot: 'Sky-high ceiling', stm: 'Never tired', siq: 'High IQ', str: 'Built like a truck', ft: 'Automatic at the line' };
export function buildOf(a, h = 1) { // which of the five positions you play, a name for the exact mix, and one trait
  const n = inches(h), m = (...x) => x.reduce((s, [k, w]) => s + a[k] * w, 0), sc = { Playmaker: m(['pmk', .4], ['pas', .32], ['hnd', .28]), Sharpshooter: m(['three', .55], ['mid', .28], ['ft', .05], ['siq', .12]), Slasher: m(['fin', .4], ['dnk', .32], ['spd', .28]), 'Two-way wing': m(['def', .48], ['stl', .27], ['diq', .25]), 'Rim protector': m(['blk', .45], ['reb', .35], ['str', .2]) + Math.max(-12, Math.min(8, (n - 80) * 1.3)) }, L = Object.entries(sc).sort((x, y) => y[1] - x[1]), [b, v] = L[0], [q, w] = L[1], flat = v - L[4][1] < 7;
  const tr = Object.keys(TRAIT).sort((x, y) => a[y] - a[x])[0]; return { build: b, nick: flat ? 'Jack of all trades' : v - w > 13 ? NICK[b][0] : NICK[b][1][q], trait: a[tr] >= 68 ? TRAIT[tr] : '', fresh: flat && v < 45 };
}
const KIT = { // starting points for people who want to get going
  Sharpshooter: [77, { three: 9, mid: 8, siq: 6, ft: 5, spd: 4, hnd: 4, pas: 3, stm: 3, clu: 3, fin: 3, def: 3 }], Playmaker: [74, { hnd: 9, pas: 8, pmk: 8, spd: 7, mid: 4, three: 4, fin: 4, stl: 3, stm: 3, led: 3 }], Slasher: [78, { fin: 9, dnk: 8, spd: 8, hnd: 6, str: 4, mid: 4, stm: 4, swg: 3, def: 3, siq: 2 }],
  'Two-way wing': [80, { def: 9, stl: 7, diq: 6, three: 6, spd: 5, fin: 4, stm: 3, reb: 4, str: 3, blk: 2 }], 'Rim protector': [84, { blk: 9, reb: 9, str: 7, def: 6, diq: 4, dnk: 6, fin: 6, stm: 2 }]
};
export function preset(b) { const [n, w] = KIT[b], h = n / 78, a = Object.fromEntries(SKEYS.map(k => [k, START.base + (k === 'pot' || k === 'soc' ? 12 : 3)])), K = Object.keys(w); let left = START.pool - spent(a), g = 0; while (left > 0 && g++ < 4000) { const k = K.filter(k => a[k] < Math.min(88, capFor(k, h))).sort((x, y) => (a[x] - 35) / w[x] - (a[y] - 35) / w[y])[0]; if (!k || stepCost(a[k]) > left) break; a[k]++; if (ovr(a) > START.top) { a[k]--; w[k] = .001; if (g > 3500) break; continue; } left -= stepCost(a[k] - 1); } for (const k of ['pot', 'soc', 'led', 'clu', 'swg', 'ft', 'stm']) while (left >= stepCost(a[k]) && a[k] < 70) { left -= stepCost(a[k]); a[k]++; } return { a, h }; }
export const makeLook = () => ({ skin: pick(SKINS), hair: pick(HAIRS.slice(0, 4)), style: pick(STYLES), beard: rnd() < .3 ? 1 : rnd() < .3 ? pick(['stubble', 'goatee', 'stache']) : 0, band: rnd() < .25 ? '#ffffff' : 0, shoe: pick(['#ffffff', '#26263a', '#e4432d', '#2fb7c9', '#ffd54a']), num: rint(0, 55), h: +rnd(.95, 1.08).toFixed(2) });
export const makeJump = () => ({ base: pick(['classic', 'classic', 'one', 'high', 'set', 'fade']), rel: pick(['high', 'high', 'side', 'head', 'push']), spd: pick(['norm', 'norm', 'quick', 'slow']), fin: pick(['hold', 'wave', 'point']), legs: pick(['straight', 'kick', 'tuck']) });
export const NAME = () => pick(FIRST) + ' ' + pick(LAST);
export function makePlayer(target = 70, age = rint(21, 32)) {
  const b = pick(Object.keys(BUILDS)), a = {}, src = BUILDS[b], off = target - ovr(src); for (const k in ATTR) a[k] = clamp(Math.round(src[k] + off + rnd(-6, 6)), 20, 100);
  const look = makeLook(); look.h = src.h; const p = { id: ++pid, name: NAME(), build: b, js: makeJump(), age, attr: a, look, pot: clamp(Math.round(target) + (age < 24 ? rint(4, 18) : rint(0, 4)), 30, 100), tired: 0 }; p.sal = salary(p); return p;
}
export const salary = p => Math.max(1, Math.round(Math.pow(Math.max(0, ovr(p.attr) - 45) / 10, 2)));

export const SHOES = [
  { id: 'zephro', name: 'Zephro', line: 'Zephro Drift 1', c: '#2fb7c9', sole: '#ffffff', perk: 'spd', fans: 0, pay: 40 }, { id: 'brikk', name: 'Brikk', line: 'Brikk Tanker', c: '#e4432d', sole: '#26263a', perk: 'dnk', fans: 1500, pay: 90 },
  { id: 'klowd', name: 'Klowdstep', line: 'Klowdstep Puff', c: '#ff9ec2', sole: '#ffffff', perk: 'three', fans: 5000, pay: 180 }, { id: 'oota', name: 'Oota', line: 'Oota Gold Label', c: '#ffc83a', sole: '#7a4a10', perk: 'hnd', fans: 14000, pay: 400 }];
export const DRINKS = [
  { id: 'wavvo', name: 'Wavvo', line: 'Wavvo Coconut Splash', c: '#2fb7c9', stam: 1.12, fans: 300, pay: 35 }, { id: 'fizz', name: 'Fizzquatch', line: 'Fizzquatch Berry Roar', c: '#8a4bd0', stam: 1.2, fans: 2500, pay: 110 },
  { id: 'juice', name: 'Juiceton', line: 'Juiceton Mango Punch', c: '#ff9a2e', stam: 1.28, fans: 8000, pay: 240 }];
export const GOALS = [['pts', 10, 'Score 10 points'], ['ast', 3, 'Dish 3 assists'], ['tpm', 2, 'Hit 2 threes'], ['reb', 4, 'Grab 4 rebounds'], ['ank', 1, 'Break someone\'s ankles'], ['dnk', 1, 'Throw down a dunk'], ['stl', 1, 'Get a steal'], ['win', 1, 'Win the game']];

// side: sideways burst, fwd: burst toward the hoop, z: where the ball crosses (front, legs, behind), swap: changes hands
export const MOVES = {
  cross: { n: 'Crossover', d: .34, swap: 1, z: .5, side: 4.6, fwd: 1.6, cost: 6, brk: .5 }, inout: { n: 'In-and-out', d: .34, z: .5, side: 3.6, fwd: 3, cost: 6, brk: .45, fake: 1 }, hesi: { n: 'Hesitation', d: .42, z: .3, side: 0, fwd: 5.6, cost: 7, brk: .45, stop: 1 },
  step: { n: 'Step-back', d: .4, z: .3, side: 0, fwd: -6.4, cost: 9, brk: .5, hop: 1 }, sham: { n: 'Shammgod', d: .5, swap: 1, z: .95, side: 5.2, fwd: 2.4, cost: 12, brk: .75 }, half: { n: 'Half spin', d: .46, z: .3, side: 3.8, fwd: 3.4, cost: 10, brk: .6, spin: .5, back: 1 },
  back: { n: 'Behind the back', d: .4, swap: 1, z: -.4, side: 4.6, fwd: 2.4, cost: 8, brk: .55 }, spin: { n: 'Spin move', d: .5, swap: 1, z: .3, side: 4.2, fwd: 3.8, cost: 11, brk: .6, spin: 1 }, legs: { n: 'Between the legs', d: .36, swap: 1, z: .02, side: 1.6, fwd: .6, cost: 4, brk: .35 },
  dbl: { n: 'Double cross', d: .5, z: .5, side: 5.2, fwd: 2.6, cost: 10, brk: .8, dbl: 1 }, snatch: { n: 'Snatch-back', d: .4, swap: 1, z: .4, side: -1.5, fwd: -6.8, cost: 10, brk: .8 }, wrap: { n: 'Wraparound', d: .44, swap: 1, z: -.45, side: 5.4, fwd: 3.4, cost: 11, brk: .8 },
  yoyo: { n: 'Yo-yo hesi', d: .55, z: .4, side: 0, fwd: 6.4, cost: 10, brk: .7, stop: 1, hop: 1 }, killer: { n: 'Killer crossover', d: .42, swap: 1, z: .7, side: 6, fwd: 2.8, cost: 13, brk: .95 }
};
export const DUNKS = [
  { id: 'one', n: 'One-hand slam', diff: .15, base: 7.2 }, { id: 'two', n: 'Two-hand power', diff: .15, base: 7.1 }, { id: 'toma', n: 'Tomahawk', diff: .3, base: 7.9 }, { id: 'rev', n: 'Reverse', diff: .35, base: 8.1 }, { id: 'wind', n: 'Windmill', diff: .5, base: 8.7 },
  { id: 'dbl', n: 'Double clutch', diff: .5, base: 8.6 }, { id: 'spin', n: '360', diff: .65, base: 9.2 }, { id: 'legs', n: 'Between the legs', diff: .8, base: 9.7 }, { id: 'line', n: 'Free-throw line', diff: .85, base: 9.8 }];
export const TAUNTS = { up: ['Too easy.', 'That is what happens when you guard me.', 'Somebody get this one some help.', 'All night. I can do this all night.', 'You felt that one.', 'Call a timeout. Think about it.'], down: ['You are lucky I am warming up.', 'Wait until I get going.', 'You are not that good.', 'Keep talking. I am coming.'] };
export const TALK = ['You can\'t guard me.', 'This is my building tonight.', 'Hope you stretched those ankles.', 'I\'ve got forty with your name on it.', 'Bring your real shoes next time.', 'Your fans are leaving early.', 'Remember last time? I do.'];
export { shuffle };

// Jump shot parts. t: release time, win: green window, con: how much a defender bothers it, hop: jump height
export const JUMP = {
  base: { classic: { n: 'Classic' }, set: { n: 'Set shot', hop: .14, win: 1.16, con: 1.2 }, one: { n: 'One motion', hop: .36, t: .9, win: .96 }, high: { n: 'High riser', hop: .72, t: 1.08, win: .95, con: .8 }, fade: { n: 'Fadeaway', hop: .46, win: .86, con: .68, back: 1.5 } },
  rel: { high: { n: 'Over the top' }, side: { n: 'Side pocket', win: 1.05, con: 1.08 }, head: { n: 'Behind the head', t: 1.06, con: .88 }, push: { n: 'Push from the chest', t: .92, con: 1.15 } },
  spd: { quick: { n: 'Quick', t: .82, win: .88 }, norm: { n: 'Normal' }, slow: { n: 'Slow', t: 1.24, win: 1.18 } },
  fin: { hold: { n: 'Hold it high' }, wave: { n: 'Flick and wave' }, point: { n: 'Point to the sky' } }, legs: { straight: { n: 'Straight' }, kick: { n: 'Leg kick' }, tuck: { n: 'Heel tuck' } }
};
export const JUMPN = { base: 'Base', rel: 'Release', spd: 'Speed', fin: 'Follow-through', legs: 'Legs' }, JS0 = { base: 'classic', rel: 'high', spd: 'norm', fin: 'hold', legs: 'straight' };
export function shotOf(js) { const o = { t: 1, win: 1, con: 1, hop: .5, back: 0 }; for (const k in JUMP) { const x = JUMP[k][(js || JS0)[k]] || {}; o.t *= x.t || 1; o.win *= x.win || 1; o.con *= x.con || 1; if (x.hop) o.hop = x.hop; if (x.back) o.back = x.back; } return o; }

// ---------- positions, gear and links ----------
export const POS = { Playmaker: 'PG', Sharpshooter: 'SG', Slasher: 'SF', 'Two-way wing': 'PF', 'Rim protector': 'C' };
export const pills = a => [['3PT', a.three], ['DRV', Math.round((a.fin + a.hnd + a.spd) / 3)], ['DEF', Math.round((a.def * 2 + a.reb) / 3)]];
export const tier = v => v >= 90 ? 'Elite' : v >= 80 ? 'Gold' : v >= 68 ? 'Silver' : 'Bronze';
export const geared = (p, trim = '#f2efe9') => { const l = p.look, n = (p.id || 0) % 3, g = { Sharpshooter: { sleeve: trim }, Playmaker: n ? { band: l.band || trim } : { wrist: trim }, Slasher: { tights: '#14181f', wrist: trim }, 'Two-way wing': { wrist: trim, pads: n === 1 ? '#14181f' : 0 }, 'Rim protector': n ? { pads: '#14181f' } : { goggles: 1, pads: '#14181f' } }[p.build]; return { ...g, ...l, band: l.nb ? 0 : l.band || g?.band || 0 }; };
const LINKS = { 'Playmaker|Sharpshooter': 'Kick-out', 'Playmaker|Rim protector': 'Lob threat', 'Playmaker|Slasher': 'Give and go', 'Rim protector|Sharpshooter': 'Screen and pop', 'Slasher|Two-way wing': 'Cutters', 'Sharpshooter|Slasher': 'Drive and kick', 'Rim protector|Two-way wing': 'Lockdown' };
export const link = (a, b) => LINKS[[a.build, b.build].sort().join('|')] || ''; // linked players shoot better off each other's passes

// ---------- team identity: a geometric mark, a floor and two uniforms each ----------
export const LOGO = [ // 24 x 24 paths, drawn on the court and in the menus
  'M1 8l7-1 4 5 4-5 7 1-7 3-4 8-4-8z', 'M12 1l3 6 5 3-2 9-6 4-6-4-2-8 4 2zM12 12l-3 5 3 3 3-3z', 'M1 21L8 7l3 5 4-9 8 18zM15 8l-2 5 2-1 2 2z', 'M4 21l-2-7 5-3 5 3 5-4-1-5-4 1 2-5 7 3 1 8-7 7-5-2-2 4z',
  'M13 2l5 2-3 2-1 6 4 5-6-1-2 7-1-7-7-2 7-3 3-3z', 'M3 2h18l-3 9-3-2-3 13-3-13-3 2z', 'M1 17c5 0 6-12 13-12 5 0 8 4 8 8-2-3-6-4-8-1-1 2 0 5 3 5h5v4H1z', 'M15 3a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM8 12L1 22l10-7zM6 8L2 14l5-3z',
  'M10 2h4v4h4v3h-4v9l5-4 1 4-8 5-8-5 1-4 5 4V9H6V6h4z', 'M12 1l3 15 6-2-4 8H7l-4-8 6 2z', 'M3 4l6-2 3 3 3-3 6 2-1 9-6 1v8h-4v-8l-6-1z', 'M2 3l6 3h8l6-3-1 12-9 7-9-7zM8 9a2.500 2.500 0 1 0 .1 0zM16 9a2.500 2.500 0 1 0 .1 0z',
  'M2 5c3 0 4 3 6 4h8c2-1 3-4 6-4-1 4-2 6-5 8l-2 9h-6l-2-9C4 11 3 9 2 5z', 'M2 6l5 5 5-9 5 9 5-5-2 15H4z', 'M12 2l9 7-9 13L3 9zM12 6L7 9.500l5 7 5-7z', 'M12 1l2.500 8H23l-7 4 3 9-7-6-7 6 3-9-7-4h8.500z'];
export const floorOf = id => ({ h: [31, 24, 36, 28, 34, 22, 38, 20, 30, 40, 26, 35, 33, 37, 25, 29][id] ?? 33, s: [26, 30, 15, 34, 24, 20, 30, 16, 28, 18, 34, 14, 28, 32, 36, 22][id] ?? 29, l: [66, 58, 71, 60, 63, 54, 70, 50, 61, 72, 55, 68, 62, 65, 57, 64][id] ?? 64, key: id % 3, arc: id % 4 === 1, wide: id % 5 === 2 });
const lumi = c => { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255); return .3 * r + .59 * g + .11 * b; };
export const kit = (t, home) => { const pale = lumi(t.c1) > .7; return home ? { c1: '#f2efe9', c2: pale ? t.c2 : t.c1 } : pale ? { c1: t.c2, c2: t.c1 } : { c1: t.c1, c2: t.c2 }; }; // home is chalk, away is the team color
