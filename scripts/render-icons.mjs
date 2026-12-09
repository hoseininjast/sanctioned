// Renders the toolbar/store icons from assets/src/icon.svg.
// Status icons add a colored dot (same colors as src/lib/status.ts).
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { screenshot } from './chrome.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const tmp = resolve(root, '.shots/icons');
const out = resolve(root, 'public/icons');
await mkdir(tmp, { recursive: true });
await mkdir(out, { recursive: true });

const svg = await readFile(resolve(root, 'assets/src/icon.svg'), 'utf8');
const STATUS = { works: '#16a34a', partial: '#d97706', blocked: '#dc2626', vpn: '#7c3aed', unknown: '#6b7280' };
const dot = (c) => `<circle cx="99" cy="99" r="25" fill="${c}" stroke="#ffffff" stroke-width="7"/>`;

const variants = { icon: svg, ...Object.fromEntries(Object.entries(STATUS).map(([k, c]) => [`status-${k}`, svg.replace('<!--DOT-->', dot(c))])) };

async function render(name, content, sizes) {
  const svgFile = resolve(tmp, `${name}.svg`);
  const htmlFile = resolve(tmp, `${name}.html`);
  await writeFile(svgFile, content);
  await writeFile(htmlFile, `<!doctype html><html><body style="margin:0;background:transparent"><img src="${name}.svg" width="512" height="512" style="display:block"></body></html>`);
  const big = resolve(tmp, `${name}-512.png`);
  await screenshot(pathToFileURL(htmlFile).href, big, 512, 512, { transparent: true });
  for (const s of sizes) {
    execFileSync('magick', [big, '-filter', 'Lanczos', '-resize', `${s}x${s}`, '-strip', resolve(out, `${name}-${s}.png`)]);
  }
  return big;
}

const big = await render('icon', variants.icon, [16, 32, 48, 128]);
for (const [name, content] of Object.entries(variants)) {
  if (name !== 'icon') await render(name, content, [16, 32]);
}
execFileSync('magick', [big, '-strip', resolve(root, 'assets/icon-512.png')]);

// Wordmark logo for the README, in light- and dark-theme variants.
const iconOnly = svg.replace('<!--DOT-->', '').replace(/<svg[^>]*>/, '').replace('</svg>', '');
for (const [variant, fg, sub] of [['light', '#0f172a', '#475569'], ['dark', '#f8fafc', '#94a3b8']]) {
  const logo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 128" width="520" height="128">
  <g>${iconOnly}</g>
  <text x="148" y="70" font-family="-apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="54" font-weight="700" fill="${fg}" letter-spacing="-0.5">Sanctioned?</text>
  <text x="150" y="104" font-family="-apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="20" fill="${sub}">Is this site available in Iran?</text>
</svg>`;
  await writeFile(resolve(root, `assets/logo-${variant}.svg`), logo);
  const html = resolve(tmp, `logo-${variant}.html`);
  await writeFile(resolve(tmp, `logo-${variant}.svg`), logo);
  await writeFile(html, `<!doctype html><html><body style="margin:0;background:transparent"><img src="logo-${variant}.svg" width="520" height="128" style="display:block"></body></html>`);
  await screenshot(pathToFileURL(html).href, resolve(root, `assets/logo-${variant}.png`), 520, 128, { transparent: true, scale: 2 });
}
await writeFile(resolve(root, 'assets/icon.svg'), svg.replace('<!--DOT-->', ''));
await rm(tmp, { recursive: true, force: true });
console.log('✓ icons written to public/icons and assets/');
