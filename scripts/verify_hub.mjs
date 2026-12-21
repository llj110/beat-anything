#!/usr/bin/env node
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

const server = http.createServer((req, res) => {
  const cleanUrl = (req.url || '/').split('?')[0];
  let rel = decodeURIComponent(cleanUrl);
  if (rel.endsWith('/')) rel += 'index.html';
  const filePath = path.join(ROOT, rel);
  if (!filePath.startsWith(ROOT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((r) => server.listen(0, '127.0.0.1', r));
const { port } = server.address();

const chromePath = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await chromium.launch({
  headless: true,
  executablePath: fs.existsSync(chromePath) ? chromePath : undefined,
});

const page = await browser.newPage({ viewport: { width: 1360, height: 900 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
page.on('response', (r) => { if (r.status() >= 400) errors.push(`HTTP ${r.status()} ${r.url()}`); });

await page.goto(`http://127.0.0.1:${port}/beathub/`, { waitUntil: 'networkidle' });
await page.waitForSelector('.track-card');
const cardCount = await page.locator('.track-card').count();

// Explicitly verify mouse-wheel scrolling works on BeatHub!
await page.mouse.wheel(0, 500);
await page.waitForTimeout(180);
const scrollYAfterWheel = await page.evaluate(() => window.scrollY);
await page.evaluate(() => window.scrollTo(0, 0));

await page.screenshot({ path: path.join(ROOT, 'assets/beathub-preview.png'), fullPage: true });

// Test search & language toggle
await page.fill('#hub-search', '黑洞');
const searchHits = await page.locator('.track-card').count();
await page.fill('#hub-search', '');
await page.click('#hub-lang-btn');
const langText = await page.locator('.hub-hero h1').textContent();

console.log(JSON.stringify({ cardCount, scrollYAfterWheel, searchHits, langText, errors }, null, 2));
await browser.close();
server.close();
if (errors.length > 0 || cardCount !== 5 || searchHits !== 1 || scrollYAfterWheel < 100) process.exit(1);
