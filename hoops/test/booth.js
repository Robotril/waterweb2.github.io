// Plays whole games on a fast clock in one booth (node test/booth.js national|east|west) and listens to who says what.
// Two people only, both of them calling possessions, no half-sentence left hanging (a bigger play may cut one off), no player call without its name.
const { start } = require('./h.js'), crew = process.argv[2] || 'national', show = process.argv.includes('-v');
(async () => {
  const { p, errs, end } = await start({ w: 640, h: 360 });
  const r = await p.evaluate(async crew => {
    const [{ Match }, C, { LINES }, { makePlayer, TEAMS }, core] = await Promise.all(['match', 'caster', 'lines', 'data', 'core'].map(f => import(`/js/${f}.js`)));
    core.setPaused(true); core.cfg.talk = 2; core.cfg.sound = 0; let T = 0; C.setClock(() => T); const team = i => ({ ...TEAMS[i], players: Array.from({ length: 8 }, (_, k) => makePlayer(87 - k * 4)) });
    const m = new Match({ teams: [team(3), team(8)], humans: 0, n: 5, kind: 'arena', half: 60, np: 4 }), c = new C.Caster({ crew, kind: 'open', home: 0, ids: [3, 8], lg: { up: [2], down: [5], best: 1, games: [[1, 4], [6, 9], [10, 12]], next: 7 } }, m); c.test = 1; c.open(); let done = 0, busy = 0, live = 0; m.o.onEnd = () => done = 1; const t0 = performance.now();
    while (T < 1500 && !(done || m.done) && performance.now() - t0 < 45000) { m.update(1 / 30); T += 1 / 30; c.tick(); if (m.phase === 'live') { live++; if (c.cur) busy++; } }
    for (let k = 0; k < 900; k++) { T += 1 / 30; c.tick(); }
    return { log: c.log.map(l => ({ ...l, text: LINES[l.i][2], d: LINES[l.i][5] })), busy: busy / live, T, score: m.score, over: !!(done || m.done), players: m.all.length };
  }, crew);
  const L = r.log, ok = [], is = (n, v) => ok.push([v ? 'ok  ' : 'FAIL', n]), by = k => L.reduce((o, l) => (o[l[k]] = (o[l[k]] || 0) + 1, o), {}), pair = { national: 'MD', east: 'EF', west: 'WX' }[crew];
  const FL = new Set('bring drib drive swing kick give shot3 shot2 shotr off reb reo ryou'.split(' ')), HANG = new Set('swing kick mvpwas champwas top nand hist ahead'.split(' ')), floor = L.filter(l => FL.has(l.cat)), sp = by('sp');
  is('only the pair speaks: ' + JSON.stringify(sp), Object.keys(sp).every(s => pair.includes(s))); is('both call possessions: ' + JSON.stringify(floor.reduce((o, l) => (o[l.sp] = (o[l.sp] || 0) + 1, o), {})), [...pair].every(s => floor.filter(l => l.sp === s).length > floor.length * .25));
  const hang = L.filter((l, i) => HANG.has(l.cat) && !(L[i + 1] && L[i + 1].t - l.t < l.d + 1 && L[i + 1].pr >= l.pr)); is('nothing left hanging', !hang.length); hang.slice(0, 5).forEach(h => ok.push(['     ', h.text]));
  const mix = L.filter((l, i) => i && L[i - 1].cat === 'name' && FL.has(l.cat) && L[i - 1].sp !== l.sp && l.t - L[i - 1].t < 1.5); is('a call is finished by the voice that began it', !mix.length); mix.slice(0, 5).forEach(h => ok.push(['     ', h.sp + ' ' + h.text]));
  const odd = L.filter(l => !HANG.has(l.cat) && /has \d+ (points|rebounds|assists)|lead by/.test(l.text) && !['pts', 'rebn', 'astn', 'leadn'].includes(l.cat)); is('numbers only where numbers belong', !odd.length);
  const lone = L.filter((l, i) => ['pts', 'rebn', 'astn', 'leadn'].includes(l.cat) && !(L[i - 1] && L[i - 1].sp === l.sp && l.t - L[i - 1].t < 4)); is('every number has a name in front', !lone.length); lone.slice(0, 5).forEach(h => ok.push(['     ', h.text]));
  const cuts = L.map((l, i) => [l, L[i + 1]]).filter(([l]) => l.cut && l.talk), sh = cuts.filter(([l, n]) => n && /^whoap?$/.test(n.cat)); is(`a sentence that breaks off is followed by a reaction: ${sh.length} of ${cuts.length}`, cuts.every(([l, n]) => !n || l.by >= 10 || /^whoap?$/.test(n.cat) || /^(oh|ooh|whoa|wow|wait|hold|uh)\b/i.test(n.text))); is('only big plays break into a conversation', cuts.every(([l]) => l.by >= 6));
  is('nobody reacts to nothing', L.every((l, i) => !/^whoap?$/.test(l.cat) || L[i - 1]?.cut)); const early = L.filter((l, i) => !l.cut && L[i + 1] && L[i + 1].t < l.t + l.d - .02); is('every other line is finished', !early.length); early.slice(0, 5).forEach(h => ok.push(['     ', h.text])); const bk = L.filter(l => l.cat === 'back').length; ok.push(['     ', `stories picked back up: ${bk}`]);
  is('no page errors', !errs.length); await end(); ok.forEach(x => console.log(...x)); if (errs.length) console.log(errs.slice(0, 4)); const txt = L.map(l => l.text);
  console.log(crew, `${Math.round(r.T)} s of game, final ${r.score.join('-')}, finished ${r.over}, ${L.length} lines, ${new Set(txt).size} different, talking ${Math.round(r.busy * 100)}% of live play`); if (show) { let o = '', t = 0, s = ''; for (const l of L.slice(0, 1e3)) { if (l.sp !== s || l.t - t > 3) o += `\n${Math.round(l.t)}s ${l.sp}: `; o += l.text + ' '; s = l.sp; t = l.t + l.d; } console.log(o); }
  process.exit(ok.some(x => x[0] === 'FAIL') ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message.slice(0, 900)); process.exit(1); });
