const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require('playwright');
(async () => {
  const root = path.resolve(__dirname);
  const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json' };
  const server = http.createServer((req, res) => {
    const file = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
    fs.readFile(file, (err, buf) => { if (err) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' }); res.end(buf); });
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/index.html#sam`;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  fs.mkdirSync('shots', { recursive: true });
  const log = [];
  for (const [name, w, h] of [['desktop', 1400, 800], ['phone', 390, 844]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    page.on('pageerror', e => log.push(name + ' page error: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') log.push(name + ' console: ' + m.text()); });
    await page.goto(url); await page.waitForTimeout(15000);
    for (let i = 0; i < 4; i++) { await page.screenshot({ path: `shots/${name}-${i}.png` }); await page.waitForTimeout(2500); }
    const box = await page.$('#tp3d'); if (box) await box.screenshot({ path: `shots/${name}-scene.png` });
    log.push(name + ' room3d: ' + await page.evaluate(() => !!window.ROOM3D + ' failed:' + !!window.ROOM3D_FAILED));
    await page.close();
  }
  fs.writeFileSync('shots/log.txt', log.join('\n'));
  await browser.close(); server.close();
})();
