import { parse } from 'tldts';

/**
 * Turn a URL or bare hostname into a normalized hostname.
 * Returns null for anything that is not an http(s) website.
 */
export function hostnameFromUrl(input: string | undefined | null): string | null {
  if (!input) return null;
  const raw = input.trim();
  if (!raw) return null;

  let url: URL;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `http://${raw}`);
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  return normalizeHostname(url.hostname);
}

/** Lowercase, strip trailing dots and IPv6 brackets. */
export function normalizeHostname(host: string): string | null {
  const h = host.trim().toLowerCase().replace(/\.+$/, '').replace(/^\[|\]$/g, '');
  return h.length > 0 ? h : null;
}

/**
 * Domains to look up for a hostname, most specific first.
 *
 * We walk from the full hostname up to its registrable domain (eTLD+1) and
 * never further: a public suffix such as `co.uk` or `github.io` is never a
 * candidate, so `someone.github.io` does not inherit the status of an entry
 * for `github.io`, and nothing ever matches on `com`.
 *
 * Private public-suffix rules (github.io, vercel.app, …) are honoured, because
 * sites under them belong to different owners.
 */
export function candidateDomains(hostname: string): string[] {
  const host = normalizeHostname(hostname);
  if (!host) return [];

  const info = parse(host, { allowPrivateDomains: true });
  if (info.isIp) return [];

  const registrable = info.domain;
  if (!registrable) {
    // A public suffix itself (e.g. "github.io") or a single label like
    // "localhost": only an exact entry can match.
    return info.publicSuffix === host && host.includes('.') ? [host] : [];
  }

  const out: string[] = [];
  let current = host;
  while (true) {
    out.push(current);
    if (current === registrable) break;
    const dot = current.indexOf('.');
    if (dot === -1) break;
    current = current.slice(dot + 1);
  }
  return out;
}

/** True when the string is exactly a public suffix (ICANN or private). */
export function isPublicSuffix(domain: string): boolean {
  const info = parse(domain, { allowPrivateDomains: true });
  return !info.isIp && info.domain === null && info.publicSuffix === domain;
}

/** True when the domain has a registrable part under a known public suffix. */
export function hasRegistrableDomain(domain: string): boolean {
  const info = parse(domain, { allowPrivateDomains: true });
  return !info.isIp && info.domain !== null && info.isIcann !== null;
}
