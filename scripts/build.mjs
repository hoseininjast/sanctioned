// Builds dist/chrome and dist/firefox.
// Pages (popup, options) are a normal multi-page Vite build; the background and
// content scripts are built as single self-contained IIFE files because MV3
// service workers / content scripts cannot load shared chunks portably.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { createManifest } from './manifest.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
const targets = process.argv[2] ? [process.argv[2]] : ['chrome', 'firefox'];

const common = { configFile: false, logLevel: 'warn', root: resolve(root, 'src') };

async function buildTarget(target) {
  const outDir = resolve(root, 'dist', target);
  await rm(outDir, { recursive: true, force: true });

  await build({
    ...common,
    base: '/',
    publicDir: resolve(root, 'public'),
    build: {
      outDir,
      emptyOutDir: true,
      target: 'es2022',
      modulePreload: false,
      rollupOptions: {
        input: {
          popup: resolve(root, 'src/popup/index.html'),
          options: resolve(root, 'src/options/index.html'),
        },
      },
    },
  });

  for (const [name, entry] of [
    ['background', 'src/background/index.ts'],
    ['content', 'src/content/index.ts'],
  ]) {
    await build({
      ...common,
      publicDir: false,
      build: {
        outDir,
        emptyOutDir: false,
        target: 'es2022',
        lib: { entry: resolve(root, entry), formats: ['iife'], name: `sanctioned_${name}`, fileName: () => `${name}.js` },
      },
    });
  }

  const manifest = createManifest(target, pkg.version);
  await mkdir(outDir, { recursive: true });
  await writeFile(resolve(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  console.log(`✓ built dist/${target}`);
}

for (const t of targets) await buildTarget(t);
