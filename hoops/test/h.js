// Test helper: serves the game folder, opens it in Chromium and hands back the page. THREE_DIR points at a local copy of three when the CDN is out of reach.
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), T = { html: 'text/html', js: 'text/javascript', css: 'text/css', mp3: 'audio/mpeg', woff2: 'font/woff2' };
exports.start = async ({ w = 1366, h = 768, touch = false, dpr = 1, save, api } = {}) => {
  const srv = http.createServer((q, r) => { if (api && q.url.startsWith('/saves')) return api(q, r); let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(y => srv.listen(0, y)); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: touch, isMobile: touch }), p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/404|Failed to load/.test(m.text()) && errs.push(m.text()));
  if (process.env.THREE_DIR) await p.route('**/cdn.jsdelivr.net/npm/three@*/build/*', r => r.fulfill({ path: path.join(process.env.THREE_DIR, 'build', r.request().url().split('/').pop()), contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } }));
  if (save) await p.addInitScript(s => { for (const k in s) if (!localStorage.getItem(k)) localStorage.setItem(k, s[k]); }, save);
  await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForSelector('.home .cta, #turn', { timeout: 40000 }).catch(() => errs.push('home never appeared'));
  return { p, errs, end: async () => { await b.close(); srv.close(); } };
};
