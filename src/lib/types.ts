/** Access status of a service for users located in Iran. */
export type Status = 'works' | 'partial' | 'blocked' | 'vpn' | 'unknown';

/**
 * How much we trust an entry.
 * - `verified`: backed by a primary source (the provider's own terms, help page
 *   or supported-country list) that a maintainer actually read.
 * - `community-reported`: reported by users or secondary sources; not confirmed
 *   by a primary source. Treat it as a hint, not a fact.
 */
export type Confidence = 'verified' | 'community-reported';

export type Category =
  | 'ai'
  | 'cloud'
  | 'hosting'
  | 'code-hosting'
  | 'package-registry'
  | 'container-registry'
  | 'database'
  | 'payment'
  | 'docs'
  | 'learning'
  | 'devtools'
  | 'design'
  | 'communication'
  | 'monitoring'
  | 'mobile'
  | 'freelance'
  | 'gaming'
  | 'media'
  | 'shopping'
  | 'advertising'
  | 'security'
  | 'hardware'
  | 'productivity'
  | 'seo'
  | 'other';

export type CheckKind = 'signin' | 'signup' | 'api' | 'download' | 'registry' | 'docs' | 'app';

/** A documented endpoint tested by the network probe, in addition to the homepage. */
export interface Check {
  url: string;
  kind: CheckKind;
}

export interface Alternative {
  name: string;
  url: string;
  /** Optional short note, e.g. "Iranian provider" or "mirror". */
  note?: string;
}

export interface Service {
  /** Primary domain, lowercase, without scheme or path. Subdomains allowed. */
  domain: string;
  /** Extra domains that belong to the same service. */
  aliases?: string[];
  name: string;
  category: Category;
  status: Status;
  confidence: Confidence;
  /** ISO date (YYYY-MM-DD) a maintainer last reviewed this entry. */
  lastChecked: string;
  /** URL backing the status, or null when there is none yet. */
  source: string | null;
  /** Optional short explanation (English). */
  notes?: string;
  /** Optional deep endpoints (sign-in, API, registry, download…) tested by the probe. */
  checks?: Check[];
  alternatives: Alternative[];
}

export interface ServicesFile {
  $schema?: string;
  version: number;
  updated: string;
  services: Service[];
}

export interface LookupResult {
  service: Service;
  /** The domain (primary or alias) that matched the hostname. */
  matchedDomain: string;
}
