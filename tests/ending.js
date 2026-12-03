// Repeat's Ending in Play together: the teacher's device plays the last bars again at the ending's tempo, and a
// student following does the same with her. The reader as the Claude preview has it, with the fake room
// (tests/mockroom.js). Run: node tests/ending.js  (ALPHATAB_JS=<path> where jsdelivr is blocked; see CLAUDE.md)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const AT = process.env.ALPHATAB_JS;
const HEAD = '<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1"><style>body{margin:0;padding:0}[hidden]:not([hidden=until-found i]){display:none!important}</style></head><body>';
let fails = 0;
const ck = (ok, what) => { console.log((ok ? '  ok    ' : '  FAIL  ') + what); if (!ok) fails++; };
(async () => {
  const html = HEAD + fs.readFileSync(ROOT + '/reader/reader.html', 'utf8') + '\n</body></html>';
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 860 } });
  await ctx.addInitScript({ path: ROOT + '/tests/mockroom.js' });
  if (AT) await ctx.route('https://cdn.jsdelivr.net/npm/@coderline/**', r => r.fulfill({ path: AT, contentType: 'application/javascript', headers: { 'Access-Control-Allow-Origin': '*' } }));
  await ctx.route('http://local.test/**', r => {
    const u = r.request().url();
    if (u.includes('__preview')) return r.fulfill({ body: html, contentType: 'text/html' });
    if (u.includes('/scores/')) return r.fulfill({ path: ROOT + '/songs/the-first-noel/the-first-noel.xml' });
    const f = u.split('?')[0].split('/').pop();
    if (u.includes('/font/')) return r.fulfill({ path: ROOT + '/assets/font/' + f });
    if (u.includes('/soundfont/')) return r.fulfill({ path: ROOT + '/assets/soundfont/' + f });
    return r.fulfill({ status: 404, body: '' });
  });
  const errs = [];
  const open = async (q, name) => {
    const pg = await ctx.newPage();
    pg.on('pageerror', e => errs.push(name + ': ' + e));
    await pg.goto('http://local.test/reader/__preview.html' + q);
    await pg.waitForFunction("!document.getElementById('play').disabled", null, { timeout: 90000 });
    await pg.waitForTimeout(1200);
    return pg;
  };
  const T = await open('', 'teacher'), A = await open('?student', 'student');
  await T.click('#g-together'); await T.waitForTimeout(1000);
  await A.click('#g-follow'); await A.waitForTimeout(2500);
  // The teacher: no count-in, Repeat 2x, Ending: the last 2 bars at 55.
  for (let i = 0; i < 4 && !(await T.getAttribute('#g-metro', 'aria-label')).startsWith('Metronome off'); i++) await T.click('#g-metro');
  await T.click('#g-parts'); await T.waitForTimeout(400);
  await T.click('#repTimes button:nth-child(2)');
  await T.click('#tagBars button:nth-child(3)');
  for (let i = 0; i < 4; i++) await T.click('#tagSlower');
  const tagTempo = (await T.textContent('#tagTempoOut')).replace(/\D/g, '');
  ck(!(await T.isHidden('#tagLine')), `the teacher's ending line shows ("${(await T.textContent('#tagLine')).trim()}")`);
  await T.click('#partsX');
  await A.click('#g-parts'); await A.waitForTimeout(400);
  ck(await A.isHidden('#tagLine') && (await A.getAttribute('#tagBars button:nth-child(1)', 'aria-disabled')) === 'true', 'a student can’t set the ending');
  await A.click('#tagBars button:nth-child(2)', { force: true }); await A.waitForTimeout(300);
  ck((await A.textContent('#toast')).includes('teacher'), `and the toast says why ("${await A.textContent('#toast')}")`);
  await A.click('#partsX');
  const R = await T.evaluate(() => { const mb = reader.score.masterBars, z = mb[mb.length - 1]; return { end: z.start + z.calculateDuration(), tag: mb[mb.length - 2].start, beat: 960 }; });
  // The 2nd time, two beats from the end.
  await T.evaluate(() => document.querySelectorAll('#timeSeg button')[1].click()); await T.waitForTimeout(600);
  await T.evaluate((t) => { reader.api.tickPosition = t; }, R.end - 2 * R.beat); await T.waitForTimeout(300);
  await T.click('#play');
  const watch = async (ms) => {
    const out = [];
    for (let t = 0; t < ms; t += 250) {
      out.push(await Promise.all([T, A].map(pg => pg.evaluate(() => ({ tick: Math.round(reader.at()), tempo: document.getElementById('tempoChip').textContent, playing: reader.api.playerState === 1 })))));
      await T.waitForTimeout(250);
    }
    return out;
  };
  const log = await watch(9000);
  const inTag = log.filter(([t]) => t.playing && t.tick >= R.tag && t.tick < R.end - R.beat && t.tempo === tagTempo);
  ck(inTag.length > 4, `the teacher plays the last 2 bars again at ${tagTempo} (${inTag.length} looks)`);
  const both = inTag.filter(([t, a]) => a.playing && a.tempo === tagTempo && Math.abs(a.tick - t.tick) < 400);
  ck(both.length >= inTag.length - 3, `the student plays them with her, at her tempo (${both.length} of ${inTag.length} within a third of a beat)`);
  await T.waitForTimeout(6000);
  const after = await Promise.all([T, A].map(pg => pg.evaluate(() => ({ tempo: document.getElementById('tempoChip').textContent, playing: reader.api.playerState === 1, pass: reader.pass() }))));
  ck(!after[0].playing && after[0].tempo !== tagTempo && after[0].pass === 0, `then it stops, the song's tempo again, back to the 1st time (${JSON.stringify(after[0])})`);
  ck(!after[1].playing && after[1].tempo === after[0].tempo, `and the student too (${JSON.stringify(after[1])})`);
  ck(!errs.length, 'no script errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close();
  console.log(fails ? fails + ' failed' : 'all passed');
  process.exit(fails ? 1 : 0);
})();
