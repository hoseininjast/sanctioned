// Zips dist/chrome and dist/firefox for the stores, plus a source archive
// (addons.mozilla.org asks for source when the code is bundled).
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { version } = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
const out = resolve(root, 'release');
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

for (const target of ['chrome', 'firefox']) {
  const dir = resolve(root, 'dist', target);
  if (!existsSync(resolve(dir, 'manifest.json'))) throw new Error(`Run "npm run build" first (missing dist/${target}).`);
  const zip = resolve(out, `sanctioned-${version}-${target}.zip`);
  execFileSync('zip', ['-q', '-r', '-X', zip, '.', '-x', '.*'], { cwd: dir });
  console.log(`✓ release/sanctioned-${version}-${target}.zip`);
}

try {
  execFileSync('git', ['archive', '--format=zip', `--output=${resolve(out, `sanctioned-${version}-source.zip`)}`, 'HEAD'], { cwd: root, stdio: 'pipe' });
  console.log(`✓ release/sanctioned-${version}-source.zip (from HEAD)`);
} catch {
  console.warn('! skipped source zip (no git HEAD yet)');
}
