// Made-up schools, development teams and overseas clubs. Pure data.
const L = (k, rows) => rows.map(([city, name, ab, c1, c2, lv, rep, fac, comp, style, extra], i) => ({ k, id: k + i, city, name, ab, c1, c2, lv, rep, fac, comp, style, ...extra }));
// lv: average player rating, rep: reputation, fac: facilities, comp: strength of the opposition, all 0 to 100
export const SCHOOLS = L('c', [
  ['Hartwell', 'Regents', 'HWL', '#1d3b6f', '#f4d58d', 62, 96, 95, 90, 'Star system: the ball finds the best player', { tier: 'Elite' }], ['Saint Alder', 'Lancers', 'STA', '#7a1f2b', '#f2efe9', 61, 92, 90, 88, 'Pressure defense for forty minutes', { tier: 'Elite' }],
  ['Meridian State', 'Kestrels', 'MST', '#c56a1a', '#14213d', 58, 78, 80, 80, 'Pace and threes', { tier: 'Established' }], ['Coldwater', 'Pikes', 'CWT', '#2f7f86', '#ffffff', 57, 74, 72, 78, 'Motion offense, everybody passes', { tier: 'Established' }], ['Fort Lyle', 'Rangers', 'FTL', '#4b5d2a', '#f4e9c1', 57, 70, 70, 76, 'Rebound first, talk later', { tier: 'Established' }],
  ['Tamarack', 'Foxes', 'TMK', '#a8481f', '#fff3d6', 53, 52, 55, 62, 'Freedom for guards', { tier: 'Mid-major' }], ['Port Salerno', 'Tides', 'PSL', '#0f6e8c', '#e8f6f3', 52, 48, 58, 60, 'Zone and run', { tier: 'Mid-major' }], ['Juniper Hills', 'Jays', 'JUN', '#4a3f8c', '#d9e650', 52, 46, 50, 58, 'Inside out', { tier: 'Mid-major' }],
  ['Old Quarry', 'Miners', 'OQR', '#3c3c44', '#ffb703', 47, 25, 32, 48, 'Whoever is open shoots', { tier: 'Underdog' }], ['Bellweather', 'Rams', 'BWR', '#8a8f98', '#7a0f1f', 46, 20, 28, 46, 'Outwork everybody', { tier: 'Underdog' }],
  ['Kingsferry', 'Monarchs', 'KFY', '#5a189a', '#ffd166', 60, 88, 86, 86, 'Switch everything on the perimeter', { tier: 'Elite' }], ['Lake Orrin', 'Herons', 'LKO', '#1b6b5a', '#f2efe9', 58, 76, 74, 79, 'Half-court defense and patience', { tier: 'Established' }], ['Caldera Tech', 'Smokejumpers', 'CDT', '#b23a1e', '#f6d8a8', 56, 68, 82, 75, 'Threes by the numbers', { tier: 'Established' }],
  ['Wickham', 'Terriers', 'WCK', '#22333b', '#eae0d5', 52, 44, 48, 59, 'Match-up zone until you crack', { tier: 'Mid-major' }], ['San Telmo', 'Gauchos', 'STM', '#0077a8', '#ffe08a', 51, 42, 46, 57, 'Run off every miss', { tier: 'Mid-major' }], ['Norrland', 'Elk', 'NRL', '#33415c', '#9ad1d4', 46, 22, 30, 46, 'Big, slow and stubborn', { tier: 'Underdog' }]]);
export const DEVS = L('d', [
  ['Millbrook', 'Current', 'MIL', '#1a7fa0', '#ffffff', 56, 50, 60, 64, 'Pro sets, pro spacing', { up: [0, 9] }], ['Ashford', 'Sparks', 'ASH', '#d9502e', '#ffe08a', 56, 48, 58, 64, 'Drive and kick', { up: [1, 13] }], ['Tundra Bay', 'Huskies', 'TUN', '#5d7ea8', '#f2efe9', 55, 46, 55, 62, 'Big lineups', { up: [2, 11] }], ['Salt Flats', 'Rattlers', 'SLT', '#b98a3a', '#2b1a12', 57, 50, 52, 65, 'Switch everything', { up: [3, 14] }],
  ['Greenport', 'Cranes', 'GRN', '#2c6e49', '#f3efe0', 55, 44, 50, 62, 'Slow and careful', { up: [4, 10] }], ['Vesper', 'Lights', 'VSP', '#6d3bb0', '#c9f24b', 57, 55, 62, 66, 'Run after every rebound', { up: [5, 12] }], ['Sandbar', 'Breakers', 'SBR', '#e26d8f', '#143642', 56, 47, 57, 64, 'Three or a dunk', { up: [6, 15] }], ['Iron Falls', 'Forge', 'IFL', '#50535c', '#ff5d5d', 55, 45, 54, 63, 'Defense earns minutes', { up: [7, 8] }]]);
export const CLUBS = L('s', [
  ['Porto Ledo', 'Marinha', 'PLD', '#0b7285', '#ffffff', 61, 86, 82, 84, 'Structured sets, every cut on time', { reg: 'Europe', lg: 'Continental First Division', want: 'Two-way wing' }], ['Brennick', 'Wolves', 'BRK', '#343a56', '#e9c46a', 59, 78, 75, 80, 'Physical half-court defense', { reg: 'Europe', lg: 'Continental First Division', want: 'Rim protector' }], ['Vallora', 'Corsa', 'VAL', '#b3202e', '#f2efe9', 54, 60, 62, 70, 'Quick guards, long rotations', { reg: 'Europe', lg: 'Continental Second Division', want: 'Playmaker' }],
  ['Minato Bay', 'Cranes', 'MNB', '#e85d75', '#1d1b26', 56, 66, 80, 70, 'Pace, passing and conditioning', { reg: 'Asia', lg: 'Pacific Pro League', want: 'Rim protector' }], ['Hanul City', 'Comet Lions', 'HNL', '#3a86c8', '#ffd166', 55, 64, 78, 68, 'Five shooters', { reg: 'Asia', lg: 'Pacific Pro League', want: 'Sharpshooter' }],
  ['Rio Alto', 'Onças', 'RAL', '#1a7a41', '#f4d23c', 55, 62, 56, 69, 'Emotion and offensive rebounds', { reg: 'South America', lg: 'Liga del Sur', want: 'Slasher' }], ['Puerto Bravo', 'Toros', 'PBR', '#7b2d26', '#ffffff', 53, 55, 50, 66, 'High pick and roll', { reg: 'South America', lg: 'Liga del Sur', want: 'Playmaker' }],
  ['Kasanda', 'Rhinos', 'KSD', '#0a7d4b', '#ffd54a', 53, 56, 52, 66, 'Length and transition', { reg: 'Africa', lg: 'Pan-African Premier', want: 'Two-way wing' }], ['Port Amara', 'Mariners', 'PAM', '#264e9b', '#f2efe9', 51, 48, 48, 62, 'Pressure the ball', { reg: 'Africa', lg: 'Pan-African Premier', want: 'Sharpshooter' }],
  ['Coral Cay', 'Hurricanes', 'CCY', '#12a594', '#ff7a59', 49, 42, 45, 58, 'Freedom and flair', { reg: 'Caribbean', lg: 'Island Championship', want: 'Slasher' }],
  // The rest of each league, added after the first ten so older saves keep their club numbers
  ['Kravenberg', 'Iron', 'KRV', '#4a4e69', '#f2e9e4', 62, 80, 78, 78, 'Man to man for forty minutes', { reg: 'Europe', lg: 'Continental First Division', want: 'Rim protector' }],
  ['Athelion', 'Owls', 'ATL', '#14532d', '#ffffff', 61, 79, 77, 77, 'Match-up zone, long arms', { reg: 'Europe', lg: 'Continental First Division', want: 'Playmaker' }],
  ['Marsenne', 'Etoile', 'MRS', '#1d4ed8', '#fef3c7', 60, 78, 76, 76, 'Isolation scorers and patience', { reg: 'Europe', lg: 'Continental First Division', want: 'Sharpshooter' }],
  ['Belograd', 'Falcons', 'BLG', '#991b1b', '#f1f5f9', 61, 79, 77, 77, 'Half-court defense, louder crowd', { reg: 'Europe', lg: 'Continental First Division', want: 'Slasher' }],
  ['Lintz am See', 'Bears', 'LNZ', '#111827', '#facc15', 58, 76, 74, 74, 'Everybody cuts', { reg: 'Europe', lg: 'Continental First Division', want: 'Two-way wing' }],
  ['Oslavik', 'Frost', 'OSL', '#0e7490', '#ecfeff', 57, 75, 73, 73, 'Zone on makes, man on misses', { reg: 'Europe', lg: 'Continental First Division', want: 'Rim protector' }],
  ['Tarnowice', 'Smiths', 'TRN', '#57534e', '#fde68a', 53, 71, 69, 65, 'Rebound and grind', { reg: 'Europe', lg: 'Continental Second Division', want: 'Playmaker' }],
  ['Ghentry', 'Canals', 'GHN', '#0369a1', '#fef9c3', 52, 70, 68, 64, 'Five passes, then a shot', { reg: 'Europe', lg: 'Continental Second Division', want: 'Sharpshooter' }],
  ['Cork Harbor', 'Gulls', 'CKH', '#166534', '#fb923c', 51, 69, 67, 63, 'Press after every basket', { reg: 'Europe', lg: 'Continental Second Division', want: 'Slasher' }],
  ['Zellwald', 'Stags', 'ZLW', '#713f12', '#ecfccb', 53, 71, 69, 65, 'High screens', { reg: 'Europe', lg: 'Continental Second Division', want: 'Two-way wing' }],
  ['Rovano', 'Kites', 'RVN', '#9d174d', '#ffe4e6', 50, 68, 66, 62, 'Young and fast', { reg: 'Europe', lg: 'Continental Second Division', want: 'Rim protector' }],
  ['Kaohsing', 'Typhoon', 'KHS', '#0f766e', '#f0fdfa', 55, 73, 71, 71, 'Pressure the ball', { reg: 'Asia', lg: 'Pacific Pro League', want: 'Sharpshooter' }],
  ['Manilara', 'Monsoon', 'MNL', '#dc2626', '#fde047', 54, 72, 70, 70, 'Threes in transition', { reg: 'Asia', lg: 'Pacific Pro League', want: 'Slasher' }],
  ['Jaya Selat', 'Tigers', 'JYS', '#ea580c', '#1c1917', 52, 70, 68, 64, 'Zone and run', { reg: 'Asia', lg: 'Pacific Pro League', want: 'Two-way wing' }],
  ['Sapporin', 'Snow Foxes', 'SPR', '#e2e8f0', '#1e3a8a', 53, 71, 69, 65, 'Switch everything', { reg: 'Asia', lg: 'Pacific Pro League', want: 'Rim protector' }],
  ['Mar Austral', 'Orcas', 'MAU', '#1e293b', '#7dd3fc', 55, 73, 71, 71, 'Half-court defense', { reg: 'South America', lg: 'Liga del Sur', want: 'Playmaker' }],
  ['Santa Lumbre', 'Volcanes', 'SLB', '#b91c1c', '#fdba74', 54, 72, 70, 70, 'Attack the rim early', { reg: 'South America', lg: 'Liga del Sur', want: 'Sharpshooter' }],
  ['Cumbre Alta', 'Condores', 'CBA', '#4d7c0f', '#fefce8', 52, 70, 68, 64, 'Altitude and tempo', { reg: 'South America', lg: 'Liga del Sur', want: 'Slasher' }],
  ['Playa Serena', 'Pelicanos', 'PSR', '#0891b2', '#fff7ed', 50, 68, 66, 62, 'Shooters in every corner', { reg: 'South America', lg: 'Liga del Sur', want: 'Two-way wing' }],
  ['Lagora', 'Eko Kings', 'LGR', '#15803d', '#ffffff', 54, 72, 70, 70, 'Pace and power', { reg: 'Africa', lg: 'Pan-African Premier', want: 'Slasher' }],
  ['Casablanque', 'Atlas', 'CSB', '#be123c', '#d9f99d', 53, 71, 69, 65, 'Zone, patience, execution', { reg: 'Africa', lg: 'Pan-African Premier', want: 'Two-way wing' }],
  ['Dakarou', 'Teranga', 'DKR', '#ca8a04', '#14532d', 52, 70, 68, 64, 'Block everything', { reg: 'Africa', lg: 'Pan-African Premier', want: 'Rim protector' }],
  ['Kigalira', 'Hills', 'KGL', '#0284c7', '#fef08a', 50, 68, 66, 62, 'Move the ball', { reg: 'Africa', lg: 'Pan-African Premier', want: 'Playmaker' }],
  ['Bahia Clara', 'Marlins', 'BHC', '#2563eb', '#fef2f2', 50, 68, 66, 62, 'Fast break first', { reg: 'Caribbean', lg: 'Island Championship', want: 'Slasher' }],
  ['Port Royalle', 'Privateers', 'PRV', '#1f2937', '#fbbf24', 49, 67, 65, 61, 'Trap the corners', { reg: 'Caribbean', lg: 'Island Championship', want: 'Two-way wing' }],
  ['San Isidro', 'Tree Frogs', 'SID', '#16a34a', '#f0fdf4', 49, 67, 65, 61, 'Guards decide it', { reg: 'Caribbean', lg: 'Island Championship', want: 'Rim protector' }],
  ['Saint Orrel', 'Trade Winds', 'SOR', '#7c3aed', '#ede9fe', 47, 65, 63, 59, 'Drive and kick', { reg: 'Caribbean', lg: 'Island Championship', want: 'Playmaker' }],
  ['Grand Sable', 'Rays', 'GSB', '#0d9488', '#fdf2f8', 46, 64, 62, 58, 'Open floor', { reg: 'Caribbean', lg: 'Island Championship', want: 'Sharpshooter' }],
  ['Monteluz', 'Coronas', 'RML', '#f8fafc', '#6d28d9', 62, 80, 78, 78, 'Structured sets, deep bench', { reg: 'Europe', lg: 'Liga Iberia', want: 'Rim protector' }],
  ['Barrameda', 'Mariscal', 'BRM', '#1e40af', '#dc2626', 61, 79, 77, 77, 'Ball movement and spacing', { reg: 'Europe', lg: 'Liga Iberia', want: 'Playmaker' }],
  ['Valmira', 'Huertos', 'VLM', '#f97316', '#111827', 58, 76, 74, 74, 'Switch everything', { reg: 'Europe', lg: 'Liga Iberia', want: 'Sharpshooter' }],
  ['Bilbaro', 'Ironworks', 'BLB', '#0f172a', '#ef4444', 56, 74, 72, 72, 'Physical half-court defense', { reg: 'Europe', lg: 'Liga Iberia', want: 'Slasher' }],
  ['Sevillana', 'Azahar', 'SVL', '#dc2626', '#fffbeb', 54, 72, 70, 70, 'Quick threes', { reg: 'Europe', lg: 'Liga Iberia', want: 'Two-way wing' }],
  ['Gran Tenara', 'Aurinegros', 'GTN', '#eab308', '#0c0a09', 55, 73, 71, 71, 'Pick and roll all night', { reg: 'Europe', lg: 'Liga Iberia', want: 'Rim protector' }],
  ['Bosphora', 'Lighthouse', 'BSP', '#1e3a8a', '#facc15', 61, 79, 77, 77, 'Stars and spacing', { reg: 'Europe', lg: 'Anatolian Super League', want: 'Playmaker' }],
  ['Anadol', 'Meltem', 'ADL', '#0ea5e9', '#0f172a', 60, 78, 76, 76, 'High pick and roll', { reg: 'Europe', lg: 'Anatolian Super League', want: 'Sharpshooter' }],
  ['Karsheyda', 'Lions', 'KSY', '#b91c1c', '#15803d', 56, 74, 72, 72, 'Pressure defense for forty minutes', { reg: 'Europe', lg: 'Anatolian Super League', want: 'Slasher' }],
  ['Izmirra', 'Figs', 'IZM', '#65a30d', '#fafaf9', 54, 72, 70, 70, 'Zone and run', { reg: 'Europe', lg: 'Anatolian Super League', want: 'Two-way wing' }],
  ['Trabzan', 'Storm', 'TRZ', '#7f1d1d', '#38bdf8', 53, 71, 69, 65, 'Rebound first', { reg: 'Europe', lg: 'Anatolian Super League', want: 'Rim protector' }],
  ['Bursali', 'Silk', 'BRS', '#22c55e', '#f8fafc', 52, 70, 68, 64, 'Cuts and patience', { reg: 'Europe', lg: 'Anatolian Super League', want: 'Playmaker' }],
  ['Tasman Bay', 'Rovers', 'TSB', '#0f766e', '#fde68a', 56, 74, 72, 72, 'Defense earns minutes', { reg: 'Oceania', lg: 'Southern Cross League', want: 'Rim protector' }],
  ['Melbrook', 'Tramways', 'MBK', '#1e293b', '#f8fafc', 57, 75, 73, 73, 'Physical man to man', { reg: 'Oceania', lg: 'Southern Cross League', want: 'Playmaker' }],
  ['Perthaven', 'Sandgropers', 'PTH', '#dc2626', '#0c0a09', 57, 75, 73, 73, 'Second chances', { reg: 'Oceania', lg: 'Southern Cross League', want: 'Sharpshooter' }],
  ['Harbour City', 'Ferrymen', 'HBC', '#7e22ce', '#fbbf24', 55, 73, 71, 71, 'Star guards', { reg: 'Oceania', lg: 'Southern Cross League', want: 'Slasher' }],
  ['Cairnsea', 'Reef Sharks', 'CRN', '#f97316', '#164e63', 53, 71, 69, 65, 'Zone and run', { reg: 'Oceania', lg: 'Southern Cross League', want: 'Two-way wing' }],
  ['Aotea', 'Long Clouds', 'AOT', '#0ea5e9', '#111827', 54, 72, 70, 70, 'Drive and kick', { reg: 'Oceania', lg: 'Southern Cross League', want: 'Rim protector' }],
  ['Guandao', 'Kiln', 'GDO', '#b91c1c', '#fef3c7', 58, 76, 74, 74, 'Big lineups', { reg: 'Asia', lg: 'Dragon League', want: 'Sharpshooter' }],
  ['Liaoshen', 'Foundry', 'LSN', '#7f1d1d', '#e5e7eb', 57, 75, 73, 73, 'Guards push every rebound', { reg: 'Asia', lg: 'Dragon League', want: 'Slasher' }],
  ['Beihai', 'Lanterns', 'BHI', '#0369a1', '#fcd34d', 56, 74, 72, 72, 'Half-court defense', { reg: 'Asia', lg: 'Dragon League', want: 'Two-way wing' }],
  ['Zhejun', 'Tea Horses', 'ZJN', '#ca8a04', '#1c1917', 55, 73, 71, 71, 'Everybody shoots', { reg: 'Asia', lg: 'Dragon League', want: 'Rim protector' }],
  ['Shandu', 'Harbor Drums', 'SHD', '#ea580c', '#f0f9ff', 54, 72, 70, 70, 'Imports first', { reg: 'Asia', lg: 'Dragon League', want: 'Playmaker' }],
  ['Xinyuan', 'Silk Riders', 'XYN', '#1d4ed8', '#fde68a', 55, 73, 71, 71, 'Lobs and layups', { reg: 'Asia', lg: 'Dragon League', want: 'Sharpshooter' }]]);
export const INDY = L('i', [['Open Run', 'Select', 'ORS', '#39424f', '#ffc83a', 50, 20, 25, 52, 'Pickup rules, scouts in the stands', {}], ['Westside', 'Pros', 'WSP', '#5b2a86', '#ffffff', 52, 26, 30, 55, 'Ex-pros who still want it', {}], ['Night Shift', 'Five', 'NSF', '#1b1b22', '#3ddc97', 49, 18, 20, 50, 'First to the gym after work', {}], ['Dockside', 'Union', 'DSU', '#8c4a2f', '#f0e0c0', 48, 16, 20, 49, 'Hard screens, no whistles', {}], ['Invitational', 'Stars', 'INV', '#b3202e', '#f2efe9', 55, 40, 45, 60, 'The best of the unsigned', {}], ['Rec Center', 'Legends', 'RCL', '#2d6a4f', '#ffe08a', 47, 14, 18, 47, 'They know every angle', {}]]);
// The women's pro league plays through the summer. It is part of the world, not a place to sign.
export const WOMEN = L('w', [['Harlow', 'Comets', 'HRC', '#7c3aed', '#fde68a', 70, 90, 88, 84, 'Pace and threes', {}], ['Bayshore', 'Sirens', 'BSS', '#0e7490', '#f0fdfa', 69, 86, 84, 83, 'Switch everything', {}], ['Vega Springs', 'Neon', 'VGA', '#111827', '#ef4444', 71, 92, 90, 85, 'Two bigs, no mercy', {}], ['Lakemont', 'Loons', 'LKM', '#1d4ed8', '#a3e635', 67, 78, 76, 80, 'Half-court defense', {}], ['Redwood', 'Rising', 'RDW', '#7f1d1d', '#fca5a5', 65, 72, 70, 78, 'Drive and kick', {}],
  ['Capitol City', 'Senators', 'CPM', '#be123c', '#e2e8f0', 65, 74, 72, 78, 'Zone and run', {}], ['Desert Star', 'Scorpions', 'DSM', '#ea580c', '#4c1d95', 66, 80, 78, 79, 'Star guards', {}], ['Skyline', 'Altitude', 'SKW', '#0ea5e9', '#1e293b', 64, 70, 70, 77, 'Run off every miss', {}], ['Peachtree', 'Hornbills', 'PTD', '#db2777', '#fff7ed', 64, 71, 69, 77, 'Rebound first', {}], ['Northgate', 'Static', 'NGT', '#581c87', '#f9a8d4', 62, 60, 66, 75, 'Young and fast', {}]]);
export const PLACES = { college: SCHOOLS, dev: DEVS, sea: CLUBS, indy: INDY }, KIND = { college: 'College', dev: 'Development league', sea: 'Overseas', indy: 'Independent' };
export const placeOf = (M => id => M.get(id))(new Map([...SCHOOLS, ...DEVS, ...CLUBS, ...INDY, ...WOMEN].map(p => [p.id, p])));
