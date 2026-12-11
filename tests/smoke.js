// Smoke test for Mise. Run: npm install && npx playwright install chromium && npm test
// Checks: five weeks of trading balance, every screen renders, nothing scrolls sideways
// at phone width (390px), and the page logs no script errors.
const path = require('path');
const { chromium } = require('playwright');

(async () => {
  const url = 'file://' + path.resolve(__dirname, '..', 'index.html');
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on('pageerror', e => errors.push('page error: ' + e.message));
  // Web fonts may be blocked offline or in CI; any other failed request counts.
  page.on('requestfailed', r => { if (!/fonts\.(googleapis|gstatic)\.com/.test(r.url())) errors.push('failed request: ' + r.url()); });
  page.on('console', m => { if (m.type() === 'error' && !/^Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  await page.goto(url);
  await page.waitForTimeout(500);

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
    st.m.classMode = true; MISE.touch(st); const cls = MISE.forecast(st, 'pizza', 5).m.spend;
    if (!(orca >= 500) || cls >= 500) out.push('orca minimum spend or class mode is not working');
    if (MISE.layout('pizza', st).filter(t => t.room == 'long').length !== 3) out.push('class mode should put the long table back');
    localStorage.removeItem(SAM.KEY);
    return out;
  });

  // 2. Every screen renders without sideways scroll.
  const lessons = await page.evaluate(() => SAMM.LESSONS.length);
  const routes = ['play', 'sam', 'sam-cams', 'sam-floor', 'sam-menu', 'sam-staff', 'sam-decor', 'sam-more', 'sam-fine', 'sam-pizza', 'sam-blake', 'sam-books', 'sam-books-week', 'sam-books-nights', 'sam-books-tb', 'sam-books-xl', 'sam-books-xero',
    'sam-learn', ...Array.from({ length: lessons }, (_, i) => `sam-learn-${i + 1}`), 'sam-daily', 'sam-room', 'sam-karen'];
  const overflow = [];
  for (const r of routes) {
    await page.evaluate(h => { location.hash = h; }, r);
    await page.waitForTimeout(60);
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    if (w > 390) overflow.push(`${r} (${w}px)`);
  }

  await browser.close();
  const report = [
    ['Engine (Blake\'s restaurants)', simProblems],
    ['Sideways overflow', overflow],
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
