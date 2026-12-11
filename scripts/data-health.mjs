#!/usr/bin/env node
/**
 * Read-only data health report for CI.
 *
 * Finds:
 *  - service domains that no longer resolve (NXDOMAIN / ENOTFOUND for A and AAAA)
 *  - `source` URLs that now return 404 or 410
 *
 * It never fetches a service domain over HTTP and never writes to data/.
 * Printed as Markdown on stdout so the workflow can post/update one issue.
 *
 * Usage: node scripts/data-health.mjs [--data data/services.json] [--concurrency 24]
 */
import { readFile } from 'node:fs/promises';
import { Resolver } from 'node:dns/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve as resolvePath } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf(name);
  return i === -1 ? fallback : args[i + 1];
};

const dataPath = resolvePath(arg('--data', resolvePath(here, '..', 'data', 'services.json')));
const concurrency = Math.max(1, Math.min(64, Number(arg('--concurrency', 24)) || 24));
const resolver = new Resolver({ timeout: 5000, tries: 2 });

const services = JSON.parse(await readFile(dataPath, 'utf8')).services ?? [];

async function mapLimit(items, limit, worker) {
  const out = new Array(items.length);
  let next = 0;
  async function run() {
    while (next < items.length) {
      const i = next++;
      out[i] = await worker(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
  return out;
}

async function resolves(host) {
  try {
    const ips = await resolver.resolve4(host);
    if (ips.length > 0) return true;
  } catch (error) {
    if (error.code !== 'ENOTFOUND' && error.code !== 'ENODATA') return true; // transient: don't report
  }
  try {
    const ips = await resolver.resolve6(host);
    if (ips.length > 0) return true;
  } catch (error) {
    if (error.code === 'ENOTFOUND' || error.code === 'ENODATA') return false;
  }
  return true; // unknown → don't report
}

async function sourceStatus(url) {
  const options = {
    redirect: 'follow',
    signal: AbortSignal.timeout(20_000),
    headers: { 'user-agent': 'sanctioned-data-health/1.0 (+https://github.com/hoseininjast/sanctioned)' },
  };
  try {
    let res = await fetch(url, { ...options, method: 'HEAD' });
    if (res.status === 405 || res.status === 501) res = await fetch(url, { ...options, method: 'GET' });
    return res.status;
  } catch {
    return null; // network error: inconclusive
  }
}

const domains = [...new Set(services.map((s) => s.domain))];
const deadDomains = (
  await mapLimit(domains, concurrency, async (domain) => ((await resolves(domain)) ? null : domain))
).filter(Boolean);

const sources = [...new Set(services.map((s) => s.source).filter(Boolean))];
const brokenSources = (
  await mapLimit(sources, Math.min(concurrency, 8), async (url) => {
    const status = await sourceStatus(url);
    return status === 404 || status === 410 ? { url, status } : null;
  })
).filter(Boolean);

const findings = deadDomains.length + brokenSources.length;
console.log('## Data health report');
console.log('');
console.log(`Generated ${new Date().toISOString().slice(0, 10)} from \`${domains.length}\` domains and \`${sources.length}\` source URLs.`);
console.log('');

if (findings === 0) {
  console.log('No dead domains or broken source URLs found. :white_check_mark:');
} else {
  console.log(`Found **${findings}** item(s) that may need cleanup. This report never changes the data automatically.`);
  console.log('');
  if (deadDomains.length > 0) {
    console.log(`### Domains that no longer resolve (${deadDomains.length})`);
    console.log('');
    for (const domain of deadDomains) console.log(`- \`${domain}\``);
    console.log('');
    console.log('Check each one before removing it: DNS can fail temporarily, and a domain can be parked instead of gone.');
    console.log('');
  }
  if (brokenSources.length > 0) {
    console.log(`### Source URLs returning 404/410 (${brokenSources.length})`);
    console.log('');
    for (const { url, status } of brokenSources) console.log(`- HTTP ${status} — ${url}`);
    console.log('');
    console.log('A source that moved should be replaced with the new canonical URL, not removed.');
  }
}
