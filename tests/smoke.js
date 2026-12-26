// Smoke test for Mise. Run: npm install && npx playwright install chromium && npm test
// Checks: five weeks of trading balance, The Pass foreshadows every coming event, every screen renders, nothing scrolls sideways
// at phone width (390px), Blake's quick tour and Ask Blake work, and the page logs no script errors.
const path = require('path');
const { chromium } = require('playwright');

(async () => {
  // Served over http, because the 3D cameras are an ES module and browsers refuse modules from file://.
  const root = path.resolve(__dirname, '..'), fs = require('fs'), http = require('http');
  const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };
  const server = http.createServer((req, res) => {
    const file = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
    fs.readFile(file, (err, buf) => { if (err) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' }); res.end(buf); });
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/index.html`;
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on('pageerror', e => errors.push('page error: ' + e.message));
  // Web fonts, three.js (from a CDN) and Margin's optional study-XP script may be blocked offline or in CI; any other failed request counts.
  const offline = /fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net|woeman\.github\.io\/margin\//;
  page.on('requestfailed', r => { if (!offline.test(r.url()) && !/ERR_ABORTED/.test((r.failure() || {}).errorText)) /* leaving a page cancels what it was still fetching */ errors.push('failed request: ' + r.url()); });
  page.on('console', m => { if (m.type() === 'error' && !/^Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  const asked = []; page.on('request', r => asked.push(r.url()));
  await page.goto(url);
  await page.waitForTimeout(500);
  const early = asked.filter(u => /room3d|three@|\.glb/.test(u)); // the title page is a picture: no 3D with it
  if (early.length) errors.push('the title page loaded 3D files: ' + early.join(', '));
  // the title page fetches the 3D code ahead of time: every file room3d.js needs should be on that list, or the first camera waits for a chain of downloads
  const code = f => fs.readFileSync(path.join(root, 'js', f + '.js'), 'utf8'), needs = new Set(['room3d']);
  for (const f of needs) for (const m of code(f).matchAll(/^import .*from "\.\/([\w-]+)\.js"/gm)) needs.add(m[1]);
  const listed = new Set(JSON.parse(code('game').match(/const ROOM_JS=(\[.*?\])/)[1]));
  for (const f of needs) if (!listed.has(f)) errors.push(`js/${f}.js is missing from ROOM_JS in js/game.js`);
  for (const f of listed) if (!needs.has(f)) errors.push(`ROOM_JS in js/game.js lists js/${f}.js, which the 3D room doesn't use`);
  await page.waitForSelector('.bt-offer', { timeout: 5000 }).catch(() => errors.push("Blake's offer did not show"));
  await page.waitForTimeout(600); // the offer slides in
  const covered = await page.evaluate(() => { const o = document.querySelector('.bt-offer'), g = document.querySelector('.tp-go'); if (!o || !g) return false; const a = o.getBoundingClientRect(), b = g.getBoundingClientRect(); return a.bottom > b.top && a.top < b.bottom; });
  if (covered) errors.push("Blake's offer covers the title page's button");

  // 1. The engine: five weeks of trading from a fresh start, then the books must balance,
  //    figures must be numbers, and the Excel and Xero files must build.
  const simProblems = await page.evaluate(() => {
    const out = [], now = Date.now(), st = SAM.fresh(now - 35 * SAM.DAY);
    SAM.advance(st, now);
    const tb = SAM.tb(st);
    if (Math.abs(tb.dr - tb.cr) > 0.01) out.push(`trial balance out by ${tb.dr - tb.cr}`);
    if (!st.weeks.length) out.push('no weekly summary after five weeks');
    if (/NaN|undefined|Infinity/.test(JSON.stringify(st))) out.push('a NaN or undefined crept into the sim state');
    for (const d of st.days) if (d.dow === 1 && (d.fine.open || d.pizza.open)) out.push(`traded on a Monday (${d.ymd})`);
    const x = SAM.xlsx(st);
    if (x[0] !== 0x50 || x[1] !== 0x4b) out.push('xlsx is not a zip');
    const csv = SAM.xeroCsv(st).split('\r\n');
    if (csv[0] !== SAM.XERO_HEAD.join(',')) out.push('xero header changed');
    for (const line of csv.slice(1)) { const m = line.match(/,(-?\d+\.\d\d),/); if (!m) out.push('xero line without amount: ' + line); }
    for (let i = 0; i < 200; i++) { const d = SAM.daily(now + i * SAM.DAY); if (!(d.best.profit > 0)) { out.push(`daily special ${d.ymd} has no profitable answer`); break } }
    // The game layer: an old save without st.m still loads, the menu drives spend, class mode turns the fantasy unlocks off.
    const old = JSON.parse(JSON.stringify(st)); delete old.m; localStorage.setItem(SAM.KEY, JSON.stringify(old));
    const back = SAM.load(now); if (!back.m || !back.m.team.pizza.length) out.push('an old save did not get the game layer');
    const s0 = MISE.forecast(st, 'pizza', 5).m.spend; MISE.setPrice(st, 'pizza', 'marg', 40); const s1 = MISE.forecast(st, 'pizza', 5).m.spend;
    if (!(s1 > s0)) out.push('a dearer margherita did not lift spend per head'); MISE.resetMenu(st, 'pizza');
    st.m.unl.pizza.orca = 1; MISE.touch(st); const orca = MISE.forecast(st, 'pizza', 5).m.spend;
    // the 3D tank stands where the layout clears its tables (TANKS in js/unlocks3d.js), so none may be left inside it
    for (const [r, x0, x1, z0, z1] of [['pizza', 6.75, 9.65, -5.95, 6.05], ['fine', -4.25, 4.2, -2.95, -0.75]]) { const was = st.m.unl[r].orca; st.m.unl[r].orca = 1; if (MISE.layout(r, st).some(t => t.X > x0 && t.X < x1 && t.Z > z0 && t.Z < z1)) out.push(`a table stands in ${r}'s orca tank`); st.m.unl[r].orca = was; }
    st.m.classMode = true; MISE.touch(st); const cls = MISE.forecast(st, 'pizza', 5).m.spend;
    if (!(orca >= 500) || cls >= 500) out.push('orca minimum spend or class mode is not working');
    if (MISE.layout('pizza', st).filter(t => t.room == 'long').length !== 3) out.push('class mode should put the long table back');
    // The Pass: every event on the calendar for the next two weeks is in the issue, under the right night, with no unfilled {when}.
    for (let w = 0; w < 30; w++) {
      const t = now + w * 7 * SAM.DAY, I = PASS.issue(t), html = PASS.html(st, t);
      if (/\{when\}|undefined|NaN/.test(html)) { out.push('The Pass issue ' + I.no + ' has a gap in its text'); break; }
      for (let i = 1; i <= 13; i++) { if (i === 7) continue;
        const d = new Date(Date.parse(I.mon + 'T00:00:00Z') + i * SAM.DAY).toISOString().slice(0, 10), ek = SAM.dayEvent(d);
        if (ek !== 'none' && !(i < 7 ? I.week : I.next).some(x => x.ek === ek && x.days.includes(d))) out.push(`The Pass No. ${I.no} misses ${ek} on ${d}`); }
    }
    localStorage.removeItem(SAM.KEY);
    return out;
  });

  // 2. Every screen renders without sideways scroll.
  const lessons = await page.evaluate(() => SAMM.LESSONS.length);
  const routes = ['play', 'sam', 'sam-title', 'sam-cams', 'sam-floor', 'sam-menu', 'sam-staff', 'sam-decor', 'sam-more', 'sam-pass', 'sam-fine', 'sam-pizza', 'sam-blake', 'sam-books', 'sam-books-week', 'sam-books-nights', 'sam-books-tb', 'sam-books-xl', 'sam-books-xero',
    'sam-learn', ...Array.from({ length: lessons }, (_, i) => `sam-learn-${i + 1}`), 'sam-learn-credit', 'sam-daily', 'sam-room', 'sam-karen', 'sam-rivals', 'sam-desk', 'sam-web'];
  const overflow = [];
  for (const r of routes) {
    await page.evaluate(h => { location.hash = h; }, r);
    await page.waitForTimeout(60);
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    if (w > 390) overflow.push(`${r} (${w}px)`);
  }

  // 3. The title page opens on #sam with one button into the game.
  await page.evaluate(() => { location.hash = 'sam-more'; }); await page.waitForTimeout(60);
  await page.evaluate(() => { location.hash = 'sam'; }); await page.waitForTimeout(120);
  const titleOk = await page.evaluate(() => !!document.querySelector('.tp .tp-go') && document.querySelectorAll('.tp a.tp-go').length === 1 && document.querySelectorAll('.tp a.tp-ven').length === 2);
  if (!titleOk) overflow.push('the title page is missing its one Enter button');

  // Each page header and the Menu and Staff tabs have their film still, and it stays on screen when a tap redraws the page.
  for (const [r, n] of [['sam-books', 'books'], ['sam-learn', 'learn'], ['sam-learn-1', 'learn'], ['sam-daily', 'daily'], ['sam-room', 'room'], ['sam-web', 'web'], ['sam-blake', 'office'], ['sam-staff', 'staff'], ['sam-menu', 'menu']]) {
    await page.evaluate(h => { location.hash = h; }, r); await page.waitForTimeout(60);
    if (!await page.evaluate(x => !!document.querySelector(`epic-still[name="${x}"] img[src="art/epic/web/${x}.webp"]`), n)) overflow.push(`${r} is missing its film still`);
  }
  await page.click('.g-ps button'); await page.waitForTimeout(60);
  if (await page.evaluate(() => document.querySelectorAll('epic-still[name="menu"] img').length) !== 1) overflow.push('the menu lost its film still after a price change');
  await page.evaluate(() => { location.hash = 'sam-more'; }); await page.waitForTimeout(60);
  const tiles = await page.evaluate(async () => { const a = [...document.querySelectorAll('.ep-tile img')]; a.forEach(i => { i.loading = 'eager'; }); await Promise.all(a.map(i => i.decode().catch(() => {}))); return [a.length, a.filter(i => !i.naturalWidth).length]; });
  if (tiles[0] !== 10 || tiles[1]) overflow.push(`More has ${tiles[0]} picture tiles, ${tiles[1]} of them broken`);

  // The floor plan: a tap on a table glides in and shows its card, and Whole room comes back out. The flat screens' pictures all load.
  for (const r of ['pizza', 'fine']) {
    await page.evaluate(v => { SAMUI.st.m.venue = v; location.hash = 'sam-more'; }, r); await page.waitForTimeout(60);
    await page.evaluate(() => { location.hash = 'sam-floor'; }); await page.waitForTimeout(150);
    const full = await page.getAttribute('#fSvg', 'viewBox'), tables = await page.evaluate(() => [document.querySelectorAll('.g-tab').length, MISE.layout(SAMUI.st.m.venue, SAMUI.st).length]);
    if (tables[0] !== tables[1]) overflow.push(`${r}'s floor plan shows ${tables[0]} of ${tables[1]} tables`);
    await page.click('.g-tab[data-id="7"]'); await page.waitForTimeout(100);
    if (await page.getAttribute('#fSvg', 'viewBox') === full || !/Table 7/.test(await page.textContent('#fCard'))) overflow.push(`${r}'s floor plan did not open table 7`);
    await page.click('#fOut'); await page.waitForTimeout(60);
    if (await page.getAttribute('#fSvg', 'viewBox') !== full) overflow.push(`${r}'s floor plan did not zoom back out`);
    const gone = [];
    for (const t of ['menu', 'staff', 'decor']) {
      await page.evaluate(h => { location.hash = h; }, 'sam-' + t); await page.waitForTimeout(60);
      gone.push(...await page.evaluate(async menu => {
        const bad = new Set(), look = async () => { const a = [...document.querySelectorAll('.g-body img')]; a.forEach(i => { i.loading = 'eager'; }); await Promise.all(a.map(i => i.decode().catch(() => {}))); a.filter(i => !i.naturalWidth).forEach(i => bad.add(i.getAttribute('src'))); };
        if (!menu) await look();
        else for (const c of ['ent', 'main', 'side', 'des', 'drink', 'wine']) { document.querySelector(`[data-c="${c}"]`).click(); for (let i = 0; i < document.querySelectorAll('.mn-tile').length; i++) { document.querySelectorAll('.mn-tile')[i].click(); await look(); } }
        return [...bad];
      }, t === 'menu'));
      const w = await page.evaluate(() => document.documentElement.scrollWidth); if (w > 390) overflow.push(`${r} ${t} (${w}px)`);
    }
    if (gone.length) overflow.push(`${r} is missing pictures: ${gone.join(', ')}`);
  }

  // The two quick games show their one button without a scroll, even on a short phone screen.
  await page.setViewportSize({ width: 390, height: 664 });
  for (const [r, id] of [['sam-daily', 'dg'], ['sam-room', 'rg']]) {
    await page.evaluate(h => { location.hash = h; }, r); await page.waitForTimeout(60);
    if (!await page.evaluate(x => { const b = document.getElementById(x).getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; }, id)) overflow.push(`${r}'s button is below the fold`);
  }
  await page.setViewportSize({ width: 390, height: 844 });

  // Karen Battle: a painting behind the fight, one button to start, and a move that lands and gets an answer.
  await page.evaluate(() => { location.hash = 'sam-karen'; }); await page.waitForTimeout(120);
  await page.click('.kx-go'); await page.click('.kx-act .kx-move'); await page.waitForTimeout(1700); // the diner answers 1.5 s later
  const karenOk = await page.evaluate(() => !!document.querySelector('.kx-art img[src^="art/epic/web/"]') && [...document.querySelectorAll('.kx-meter b')].every(b => +b.textContent < 100) && !document.querySelector('.kx-act.wait'));
  if (!karenOk) overflow.push('Karen Battle did not play a turn');

  // Turf war and the complaints desk (js/rivals.js), from an old save with no rivals state: the winning reply is paid for, posted and lifts demand;
  // the desk deals five complaints and every one of the thirty comes round before a repeat.
  await page.evaluate(() => { const s = SAMUI.st; delete s.m.rv; if (s.m.kb) delete s.m.kb.desk; SAMUI.save(); location.hash = 'sam-rivals'; }); await page.waitForTimeout(120);
  const war = await page.evaluate(() => {
    const out = [], s = SAMUI.st, { n, g, mv } = RIVALS.round(), dow = g.after == 'fine' ? 5 : 3, d0 = MISE.mods(s, g.after, dow).dm, c0 = s.bal['Cash at bank'] || 0;
    if (document.querySelectorAll('.rv-opts .kx-move').length !== 3) out.push('the turf war is missing its three replies');
    document.querySelector('.rv-opts [data-k="win"]').click();
    if (s.m.rv.done[n] !== 'win' || !/You win/.test(document.querySelector('.kx-name').textContent)) out.push('the turf war did not take a winning reply');
    if (Math.abs(c0 - (s.bal['Cash at bank'] || 0) - mv.win.cost) > 0.01) out.push('the turf war reply was not paid from the bank');
    if (Math.abs(MISE.mods(s, g.after, dow).dm / d0 - 1.03) > 0.001) out.push('seeing off a rival did not lift demand by 3%');
    const tb = SAM.tb(s); if (Math.abs(tb.dr - tb.cr) > 0.01) out.push('the books do not balance after a turf war reply');
    if (RIVALS.card(s)) out.push('the rival card stays after an answer');
    return out;
  });
  overflow.push(...war);
  await page.evaluate(() => { location.hash = 'sam-desk'; }); await page.waitForTimeout(120);
  const seen = new Set();
  for (let r = 0; r < 6; r++) {
    for (let i = 0; i < 5; i++) {
      seen.add(await page.evaluate(() => document.querySelector('.dk-says').textContent));
      await page.evaluate(() => { const says = document.querySelector('.dk-says').textContent.slice(1, -1).replace(/’/g, "'").replace(/[“”]/g, '"'), c = BANK.desk.find(x => x.says === says); document.querySelector(`.rv-opts [data-k="${c.best}"]`).click(); });
      await page.click('#dkNext');
    }
    if (await page.evaluate(() => document.querySelector('.dk-stars').getAttribute('aria-label')) !== '5 out of 5 stars') { overflow.push('five right replies at the complaints desk did not earn five stars'); break; }
    await page.click('#dkAgain');
  }
  if (seen.size !== 30) overflow.push(`the complaints desk showed ${seen.size} of 30 complaints in six rounds`);

  // 4. Blake's quick tour: #sam-tour opens it on the title page, each step shows its card without sideways scroll, the two decisions
  //    wait for a pick and then explain it, and Done closes it.
  //    The Mise wordmark goes back to the title page, and Ask Blake answers a chip and a typed question.
  const tour = [];
  await page.evaluate(() => { TOUR.reset(); location.hash = 'sam-tour'; }); await page.waitForTimeout(400);
  const steps = await page.evaluate(() => TOUR.STEPS.length);
  for (let s = 0; s < steps; s++) {
    const ok = await page.evaluate(n => { const c = document.querySelector('.bt-card'); return !!c && c.textContent.includes(TOUR.STEPS[n].h); }, s);
    if (!ok) tour.push(`tour step ${s + 1} did not show`);
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    if (w > 390) tour.push(`tour step ${s + 1} scrolls sideways (${w}px)`);
    // the two decisions: Next waits for a pick, then the answer appears
    if (ok && await page.evaluate(n => !!TOUR.STEPS[n].ask, s)) {
      if (!await page.evaluate(() => document.querySelector('.bt-card [data-b="next"]').disabled)) tour.push(`tour step ${s + 1} lets you skip the decision`);
      await page.click('.bt-card [data-pick]'); await page.waitForTimeout(100);
      if (!await page.evaluate(() => !!document.querySelector('.bt-card .bt-res'))) tour.push(`tour step ${s + 1} gave no answer after a pick`);
    }
    if (ok) await page.click('.bt-card [data-b="next"]');
    await page.waitForTimeout(400);
  }
  if (await page.evaluate(() => TOUR.active)) tour.push('the tour did not close after Done');
  await page.evaluate(() => { location.hash = 'sam-cams'; }); await page.waitForTimeout(200);
  if (!await page.evaluate(() => !!document.querySelector('.g-top a.g-brand[href="#sam-title"]'))) tour.push('the Mise wordmark is not a link to the title page');
  await page.click('.g-top [data-ask]'); await page.waitForTimeout(100);
  await page.click('.ba-chips button'); await page.waitForTimeout(50);
  await page.fill('#baIn', 'who is frank'); await page.press('#baIn', 'Enter'); await page.waitForTimeout(900); // Blake "types" for a moment
  const said = await page.evaluate(() => [...document.querySelectorAll('.ba-a p')].map(p => p.textContent));
  if (said.length !== 2 || !/Frank/.test(said[1])) tour.push('Ask Blake did not answer: ' + JSON.stringify(said));
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  if (await page.evaluate(() => !!document.querySelector('.ba'))) tour.push('Escape did not close Ask Blake');

  // Watch mode (?watch=1, js/watch.js): the game plays itself without reading or writing the player's save, and its scripts are whole.
  // The film itself needs three.js from the CDN and a graphics chip, so it isn't played here.
  const watch = [], kept = async () => { await page.goto(url.replace('index.html', 'css/watch.css')); return page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort())); }, before = await kept(); // read from a page that runs no game
  await page.goto(url + '?watch=1&tv=1&style=pronto'); await page.waitForTimeout(1500);
  watch.push(...await page.evaluate(() => {
    const out = []; if (!document.querySelector('.wt')) out.push('watch mode did not open'); if (document.querySelector('.tp-go')) out.push('the title page opened as well');
    if (localStorage.getItem(SAM.KEY) !== null) out.push('it can read the player\'s save');
    const S = WATCH_NIGHTS({ night: rid => ({ rid, svc: { covers: 1, rev: 1 } }), chosen: () => () => null });
    for (const id in S) for (const c of S[id].chapters()) { if (!c.title || !(c.from > 0) || !c.shots.length) out.push(`${id}: a chapter without a title, a time or shots`); for (const s of c.shots) if (!(s.d > 1) || !(s.find || s.p && s.l && s.f)) out.push(`${id}, ${c.title}: a shot without a length or a camera`); }
    return out;
  }));
  if (await kept() !== before) watch.push('it changed what is saved on this device');

  await browser.close(); server.close();
  const report = [
    ['Engine (Blake\'s restaurants)', simProblems],
    ['Sideways overflow', overflow],
    ['Tour and Ask Blake', tour],
    ['Watch mode', watch],
    ['Script errors', errors],
  ];
  let failed = false;
  for (const [name, list] of report) {
    console.log(`${list.length ? '✗' : '✓'} ${name}${list.length ? ':\n  ' + list.join('\n  ') : ''}`);
    if (list.length) failed = true;
  }
  console.log(`Checked ${routes.length} screens.`);
  process.exit(failed ? 1 : 0);
})();
