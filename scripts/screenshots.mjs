// Renders store/README screenshots from the real built popup and options pages.
// The extension APIs are replaced by scripts/shots/mock.js; nothing here ships.
//   npm run build && npm run screenshots
import { createServer } from 'node:http';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { screenshot } from './chrome.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist/chrome');
if (!existsSync(dist)) throw new Error('Run "npm run build" first.');
const site = resolve(root, '.shots/site');
const out = resolve(root, 'assets/screenshots');
await rm(site, { recursive: true, force: true });
await cp(dist, site, { recursive: true });
await cp(resolve(root, 'scripts/shots/mock.js'), join(site, 'mock.js'));
await cp(resolve(root, 'scripts/shots/frame.html'), join(site, 'frame.html'));
for (const page of ['popup', 'options']) {
  const f = join(site, page, 'index.html');
  const html = await readFile(f, 'utf8');
  await writeFile(f, html.replace('<head>', '<head><script src="/mock.js"></script>'));
}
await mkdir(out, { recursive: true });

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = join(site, path.endsWith('/') ? `${path}index.html` : path);
  if (!file.startsWith(site)) return res.writeHead(403).end();
  let body;
  try {
    body = await readFile(file);
  } catch {
    return res.writeHead(404).end();
  }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const scenes = {
  'store-1-blocked-en': {
    lang: 'en', url: 'https://hub.docker.com/', path: '/search?q=nginx', icon: 'status-blocked', badge: '✕', color: '#dc2626',
    h: 'Know before you sign up.',
    p: 'See at a glance whether the site you are on blocks or restricts users in Iran.',
    bullets: ['Works · Partial · Blocked · Needs VPN', 'Sources and last-reviewed dates', 'Alternatives that work from Iran'],
  },
  'store-2-rtl-fa': {
    lang: 'fa', url: 'https://www.jetbrains.com/', path: '/idea/', icon: 'status-blocked', badge: '✕', color: '#dc2626',
    h: 'قبل از ثبت‌نام بدانید.',
    p: 'رابط کاربری کامل فارسی با پشتیبانی راست‌به‌چپ و تاریخ شمسی.',
    bullets: ['وضعیت دسترسی از ایران', 'منبع و تاریخ آخرین بازبینی', 'پیشنهاد جایگزین‌های در دسترس'],
  },
  'store-3-verified-en': {
    lang: 'en', scheme: 'dark', url: 'https://github.com/', path: '/features/copilot', icon: 'status-partial', badge: '~', color: '#d97706',
    h: 'Honest about what we know.',
    p: 'Every entry is marked “verified” only when backed by a primary source. Everything else is clearly community-reported.',
    bullets: ['Open data, validated in CI', 'One-click “Report wrong status”', 'Corrections welcome on GitHub'],
  },
  'store-4-detector-en': {
    lang: 'en', url: 'https://app.example-saas.com/', path: '/signup', icon: 'icon', badge: '!', color: '#ea580c', detected: 'not-available-in-country', heuristic: true,
    blockpage: ['Service unavailable', 'We’re sorry, this service is not available in your country.'],
    h: 'Spot block pages automatically.',
    p: 'Optional, off by default: detect “not available in your country” pages and report the site in one click.',
    bullets: ['Runs locally on your device', 'No analytics, no remote calls', 'Permission requested only when enabled'],
  },
  'store-5-options-en': {
    lang: 'en', url: 'https://example.com/', path: '', icon: 'icon', page: 'options', heuristic: true,
    h: 'Private by design.',
    p: 'All lookups are offline against a bundled list. Your browsing history never leaves your device.',
    bullets: ['English and فارسی', 'Minimal permissions, explained', 'MIT-licensed, open source'],
  },
};

for (const [name, scene] of Object.entries(scenes)) {
  const url = `${base}/frame.html?scene=${encodeURIComponent(JSON.stringify(scene))}`;
  await screenshot(url, join(out, `${name}.png`), 1280, 800, { scheme: scene.scheme });
  console.log(`✓ assets/screenshots/${name}.png`);
}

// Bare popups for the README (2x for crispness).
for (const [name, q] of Object.entries({
  'popup-en': { url: 'https://hub.docker.com/', lang: 'en' },
  'popup-fa': { url: 'https://www.jetbrains.com/', lang: 'fa' },
  'popup-dark-en': { url: 'https://github.com/', lang: 'en', scheme: 'dark' },
})) {
  const { scheme, ...params } = q;
  await screenshot(`${base}/popup/index.html?${new URLSearchParams(params)}`, join(out, `${name}.png`), 360, 600, { scale: 2, scheme });
  console.log(`✓ assets/screenshots/${name}.png`);
}

// Small promo tile for the Chrome Web Store (440x280).
await writeFile(join(site, 'tile.html'), `<!doctype html><html><body style="margin:0;width:440px;height:280px;display:grid;place-items:center;font-family:-apple-system,'Segoe UI',sans-serif;background:linear-gradient(135deg,#020617,#0c4a6e);color:#fff">
<div style="display:flex;align-items:center;gap:18px"><img src="/icons/icon-128.png" width="96" height="96"><div><div style="font-size:34px;font-weight:700">Sanctioned?</div><div style="font-size:16px;color:#bae6fd;margin-top:6px">Is this site available in Iran?</div></div></div></body></html>`);
await screenshot(`${base}/tile.html`, join(out, 'promo-tile-440x280.png'), 440, 280);
console.log('✓ assets/screenshots/promo-tile-440x280.png');

server.close();
await rm(resolve(root, '.shots'), { recursive: true, force: true });
