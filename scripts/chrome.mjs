// Helpers to render HTML/SVG to PNG with a local headless Chrome/Chromium.
import { execFile } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

const CANDIDATES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean);

export function chromePath() {
  const p = CANDIDATES.find((c) => existsSync(c));
  if (!p) throw new Error('Chrome not found. Set CHROME_PATH.');
  return p;
}

const run = promisify(execFile);

/** Async so a local server in the same process can keep serving pages. */
export async function screenshot(url, out, width, height, { scale = 1, transparent = false, scheme = 'light' } = {}) {
  const profile = mkdtempSync(join(tmpdir(), 'sanctioned-shot-'));
  const started = Date.now();
  try {
    await run(
      chromePath(),
      [
        '--headless=new',
        '--disable-gpu',
        '--hide-scrollbars',
        '--no-first-run',
        '--no-default-browser-check',
        `--user-data-dir=${profile}`,
        `--force-device-scale-factor=${scale}`,
        `--window-size=${width},${height}`,
        ...(transparent ? ['--default-background-color=00000000'] : []),
        // 0 = dark, 1 = light
        `--blink-settings=preferredColorScheme=${scheme === 'dark' ? 0 : 1}`,
        '--virtual-time-budget=3000',
        `--screenshot=${out}`,
        url,
      ],
      { timeout: 60_000 },
    );
  } catch (err) {
    // Chrome sometimes exits non-zero during teardown after writing the file.
    const ok = existsSync(out) && statSync(out).mtimeMs >= started - 1000;
    if (!ok) throw err;
  } finally {
    rmSync(profile, { recursive: true, force: true });
  }
}
