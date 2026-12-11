// Validates data/services.json against schema/services.schema.json plus
// rules JSON Schema cannot express. Used locally and in CI.
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'tldts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const file = process.argv[2] ?? resolve(root, 'data/services.json');
const schema = JSON.parse(await readFile(resolve(root, 'schema/services.schema.json'), 'utf8'));
const data = JSON.parse(await readFile(file, 'utf8'));

const ajv = new Ajv2020({ allErrors: true, strict: true });
addFormats(ajv);
const validate = ajv.compile(schema);

const errors = [];
if (!validate(data)) {
  for (const e of validate.errors) errors.push(`schema: ${e.instancePath || '/'} ${e.message}${e.params ? ' ' + JSON.stringify(e.params) : ''}`);
}

const today = new Date().toISOString().slice(0, 10);
const seen = new Map();
const services = Array.isArray(data.services) ? data.services : [];

services.forEach((s, i) => {
  const where = `services[${i}] (${s.domain})`;
  for (const d of [s.domain, ...(s.aliases ?? [])]) {
    if (typeof d !== 'string') continue;
    const wildcard = d.startsWith('*.');
    const host = wildcard ? d.slice(2) : d;
    const info = parse(host, { allowPrivateDomains: true });
    if (!wildcard && !info.domain) errors.push(`${where}: "${d}" is a public suffix or has no registrable domain; use "*.${d}" if the provider owns it`);
    if (wildcard && !info.publicSuffix) errors.push(`${where}: wildcard "${d}" has an unknown suffix`);
    if (seen.has(host)) errors.push(`${where}: "${host}" already used by ${seen.get(host)}`);
    seen.set(host, s.domain);
  }
  if (s.lastChecked > today) errors.push(`${where}: lastChecked ${s.lastChecked} is in the future`);
  if (s.confidence === 'verified' && !s.source) errors.push(`${where}: verified entries need a source`);
  if (s.status === 'unknown' && s.confidence === 'verified') errors.push(`${where}: an unknown status cannot be verified`);
  const checkUrls = new Set();
  for (const c of s.checks ?? []) {
    if (typeof c?.url !== 'string') continue;
    if (checkUrls.has(c.url)) errors.push(`${where}: duplicate check URL ${c.url}`);
    checkUrls.add(c.url);
    try {
      const host = new URL(c.url).hostname;
      if (host === s.domain || host.endsWith(`.${s.domain}`)) continue;
      // A check on another domain is fine (registry.npmjs.org for npmjs.com),
      // but a typo'd host should still be caught by a reviewer, not CI.
    } catch { /* reported by schema */ }
  }
  for (const a of s.alternatives ?? []) {
    try {
      const host = new URL(a.url).hostname;
      if (host === s.domain || host.endsWith(`.${s.domain}`)) errors.push(`${where}: alternative "${a.name}" points to the service itself`);
    } catch { /* reported by schema */ }
  }
});

if (data.updated && data.updated > today) errors.push(`updated ${data.updated} is in the future`);

if (errors.length) {
  console.error(`✗ ${file}: ${errors.length} problem(s)`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

const by = services.reduce((acc, s) => ((acc[s.status] = (acc[s.status] ?? 0) + 1), acc), {});
const verified = services.filter((s) => s.confidence === 'verified').length;
console.log(`✓ ${services.length} services valid · ${verified} verified · ${JSON.stringify(by)}`);
