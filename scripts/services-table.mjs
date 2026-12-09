// Generates docs/SERVICES.md from data/services.json.  npm run docs:services
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(await readFile(resolve(root, 'data/services.json'), 'utf8'));
const ICON = { works: '🟢 works', partial: '🟠 partial', blocked: '🔴 blocked', vpn: '🟣 needs VPN', unknown: '⚪ unknown' };
const esc = (s) => String(s).replace(/\|/g, '\\|');

const rows = [...data.services]
  .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name))
  .map((s) => {
    const src = s.source ? `[link](${s.source})` : '—';
    const conf = s.confidence === 'verified' ? '✅ verified' : 'community';
    const alts = s.alternatives.map((a) => `[${esc(a.name)}](${a.url})`).join(', ') || '—';
    return `| ${esc(s.name)} | \`${s.domain}\` | ${s.category} | ${ICON[s.status]} | ${conf} | ${src} | ${alts} |`;
  });

const counts = data.services.reduce((acc, s) => ((acc[s.status] = (acc[s.status] ?? 0) + 1), acc), {});
const verified = data.services.filter((s) => s.confidence === 'verified').length;

const md = `# Services in the database

> Generated from [\`data/services.json\`](../data/services.json) by \`npm run docs:services\`. Do not edit by hand.
>
> **Statuses cannot be fully verified from outside Iran.** “community” entries are hints, not facts.
> See [CONTRIBUTING.md](../CONTRIBUTING.md) to correct one.

**${data.services.length} services** · ${verified} verified · ${Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(' · ')} · updated ${data.updated}

| Service | Domain | Category | Status | Confidence | Source | Alternatives |
|---|---|---|---|---|---|---|
${rows.join('\n')}
`;
await writeFile(resolve(root, 'docs/SERVICES.md'), md);
console.log(`✓ docs/SERVICES.md (${data.services.length} services)`);
