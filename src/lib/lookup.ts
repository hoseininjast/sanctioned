import { candidateDomains, hostnameFromUrl, normalizeHostname } from './domain';
import type { LookupResult, Service } from './types';

export interface ServiceIndex {
  lookupHost(hostname: string): LookupResult | null;
  lookupUrl(url: string | undefined | null): LookupResult | null;
  readonly size: number;
}

/**
 * Build an index of every primary domain and alias. First entry wins on duplicates.
 *
 * Normal entries match the domain and its subdomains, but never across a
 * public-suffix boundary (see `candidateDomains`). An alias written as
 * `*.example.net` is an explicit opt-in that matches *every* host under
 * `example.net`, even when `example.net` is itself a public suffix. Use it only
 * for provider-owned infrastructure such as `*.githubusercontent.com`.
 */
export function buildIndex(services: readonly Service[]): ServiceIndex {
  const exact = new Map<string, Service>();
  const wildcard = new Map<string, Service>();

  for (const service of services) {
    for (const d of [service.domain, ...(service.aliases ?? [])]) {
      const isWildcard = d.startsWith('*.');
      const key = normalizeHostname(isWildcard ? d.slice(2) : d);
      if (!key) continue;
      const map = isWildcard ? wildcard : exact;
      if (!map.has(key)) map.set(key, service);
    }
  }

  const lookupHost = (hostname: string): LookupResult | null => {
    for (const candidate of candidateDomains(hostname)) {
      const service = exact.get(candidate);
      if (service) return { service, matchedDomain: candidate };
    }
    if (wildcard.size > 0) {
      const host = normalizeHostname(hostname);
      if (!host) return null;
      let current = host;
      while (current.includes('.')) {
        const service = wildcard.get(current);
        if (service) return { service, matchedDomain: current };
        current = current.slice(current.indexOf('.') + 1);
      }
    }
    return null;
  };

  return {
    lookupHost,
    lookupUrl(url) {
      const host = hostnameFromUrl(url);
      return host ? lookupHost(host) : null;
    },
    get size() {
      return services.length;
    },
  };
}
