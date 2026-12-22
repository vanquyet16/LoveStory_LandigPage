// Chụp từng khung hình của video.html → out/frames/00000.png ...
// Cách dùng: node render.mjs [--from 0] [--to 60] [--step 1] [--out out/frames]
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
// Playwright cài sẵn toàn cục: chỉ require() tìm được
const { chromium } = createRequire(import.meta.url)('playwright');

const here = fileURLToPath(new URL('.', import.meta.url));
const root = resolve(here, '..'); // gốc landing: video.html dùng ../assets
const args = Object.fromEntries(process.argv.slice(2).reduce((acc, v, i, all) => (v.startsWith('--') ? [...acc, [v.slice(2), all[i + 1]]] : acc), []));
const timeline = JSON.parse(await readFile(join(here, 'timeline.json'), 'utf8'));
const fps = timeline.fps;
const from = Number(args.from ?? 0), to = Number(args.to ?? timeline.duration), step = Number(args.step ?? 1);
const outDir = resolve(here, args.out ?? 'out/frames');
await mkdir(outDir, { recursive: true });

const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '');
  const file = resolve(root, path);
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  try {
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }).end(await readFile(file));
  } catch { res.writeHead(404).end(); }
}).listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const port = server.address().port;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: timeline.width, height: timeline.height }, deviceScaleFactor: 1 });
page.on('pageerror', (e) => console.error('Lỗi trang:', e.message));
await page.goto(`http://127.0.0.1:${port}/promo/video.html`);
await page.evaluate(() => window.ready);

const first = Math.round(from * fps), last = Math.min(Math.round(to * fps), timeline.duration * fps) - 1;
const started = Date.now();
for (let i = first; i <= last; i += step) {
  await page.evaluate((t) => window.seek(t), i / fps);
  await page.screenshot({ path: join(outDir, String(i).padStart(5, '0') + '.png') });
  if (i % 150 === 0) console.log(`khung ${i}/${last} (${((Date.now() - started) / 1000).toFixed(0)} s)`);
}
await browser.close();
server.close();
console.log('Xong', outDir);
