// Drives the redrawn menus: every new control has to change the same thing the old one did.
const { start } = require('./h.js'), ok = []; const is = (n, v) => ok.push([v ? 'ok  ' : 'FAIL', n]);
(async () => {
  const { p, errs, end } = await start({}); const W = ms => p.waitForTimeout(ms), hit = async s => { await p.locator(s).first().click(); await W(250); }, cfg = () => p.evaluate(async () => ({ ...(await import('/js/core.js')).cfg }));
  await W(1500); is('home pictures drawn', await p.evaluate(() => [...document.querySelectorAll('.pp')].every(e => e.classList.contains('in'))));
  await hit('[data-a=settings]'); await hit('.seg:has([data-p="2"]) >> text=Legend'); is('difficulty', (await cfg()).diff === 2);
  await p.locator('label:has(#set-music) button', { hasText: 'Off' }).click(); is('music off', (await cfg()).music === 0); await p.locator('label:has(#set-music) button', { hasText: 'On' }).click(); is('music on', (await cfg()).music === 1);
  await p.locator('#set-len').selectOption('240'); is('quarter length', (await cfg()).len === 240 && /16 minutes/.test(await p.locator('#lenote').innerText())); await hit('.back');
  await hit('[data-a=exh]'); await hit('[data-a=quick]'); const t = () => p.locator('.vt h3').allInnerTexts(); const a = await t(); await hit('.vp.l .nx'); const b = await t(); is('next team skips the opponent', a[0] !== b[0] && b[0] !== b[1]);
  await p.keyboard.press('Enter'); await W(200); is('arrow keeps focus', (await t())[0] !== b[0]); await hit('[data-a=qmix]'); await hit('[data-v="k:street"]'); const c = await t(); await hit('[data-a=goquick]'); await W(800);
  is('teams on the floor match', await p.evaluate(async n => { const m = (await import('/js/core.js')).getMode(); return n.every((x, i) => x.toLowerCase().includes(m.o.teams[i].name.toLowerCase())) && m.o.kind === 'street'; }, c));
  await W(3500); await p.evaluate(() => document.querySelector('#pause').click()); await W(300); await hit('[data-a=quitgame]');
  await hit('[data-a=cartab]'); await p.fill('#cn', 'Test Rook'); await hit('.crests [data-p="7"]'); is('crest picks the team', await p.inputValue('#ct') === '7' && await p.inputValue('#cn') === 'Test Rook');
  await hit('[data-a=cnext]'); await hit('[data-v=hair]'); await hit('[data-v="style:afro"]'); is('hair thumbnail', await p.evaluate(async () => document.querySelector('[data-v="style:afro"]').getAttribute('aria-pressed') === 'true'));
  await hit('[data-v=gear]'); await p.evaluate(() => document.querySelector('.stb').scrollTop = 220); await p.locator('.stb .sw').nth(2).locator('button').first().click(); await W(200); is('list stays put', await p.evaluate(() => document.querySelector('.stb').scrollTop > 150));
  await hit('[data-a=ldone]'); await W(1200); is('career starts', await p.evaluate(async () => { const s = (await import('/js/league.js')).S; return s?.team === 7 && s.me.name === 'Test Rook' && s.me.look.style === 'afro'; }));
  const ROAD = { mepage: 'upg myshot dunkp dribp persp locker statpage', team: 'teamscr playbook training pull cal', league: 'league world rivals saves settings', life: 'city social people deals agents legacy', achpage: 'trophies' }; // every page is at most two taps from the hub
  for (const [sec, L] of Object.entries(ROAD)) for (const x of L.split(' ')) { await hit(`.srail button[data-v=${sec}]`); const n = await p.locator(`.til [data-a=${x}]`).count(); if (!n) is(`tile ${x} on ${sec}`, false); else { await hit(`.til [data-a=${x}]`); is('opens ' + x, await p.evaluate(() => !document.querySelector('.til'))); } await p.evaluate(async () => (await import('/js/main.js')).hub()); await W(150); }
  is('no page errors', !errs.length); await end(); ok.forEach(x => console.log(...x)); if (errs.length) console.log(errs.slice(0, 5)); process.exit(ok.some(x => x[0] === 'FAIL') ? 1 : 0);
})().catch(e => { ok.forEach(x => console.log(...x)); console.log('FAIL', e.message.slice(0, 600)); process.exit(1); });
