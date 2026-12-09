import { describe, expect, it } from 'vitest';
import { buildIndex } from '../src/lib/lookup';
import type { Service } from '../src/lib/types';

const svc = (domain: string, status: Service['status'], extra: Partial<Service> = {}): Service => ({
  domain,
  name: domain,
  category: 'other',
  status,
  confidence: 'community-reported',
  lastChecked: '2026-12-09',
  source: null,
  alternatives: [],
  ...extra,
});

const index = buildIndex([
  svc('google.com', 'works'),
  svc('cloud.google.com', 'blocked'),
  svc('developer.android.com', 'blocked'),
  svc('github.com', 'works', { aliases: ['*.githubusercontent.com', 'ghcr.io'] }),
  svc('github.io', 'unknown'),
  svc('vercel.com', 'partial'),
]);

describe('lookup', () => {
  it('matches exact domains', () => {
    expect(index.lookupHost('github.com')?.service.domain).toBe('github.com');
  });
  it('matches subdomains of an entry', () => {
    const r = index.lookupHost('gist.github.com');
    expect(r?.service.domain).toBe('github.com');
    expect(r?.matchedDomain).toBe('github.com');
  });
  it('prefers the most specific entry', () => {
    expect(index.lookupHost('console.cloud.google.com')?.service.status).toBe('blocked');
    expect(index.lookupHost('mail.google.com')?.service.status).toBe('works');
    expect(index.lookupHost('google.com')?.service.status).toBe('works');
  });
  it('matches aliases', () => {
    const r = index.lookupHost('raw.githubusercontent.com');
    expect(r?.service.domain).toBe('github.com');
    expect(r?.matchedDomain).toBe('githubusercontent.com');
    expect(index.lookupHost('ghcr.io')?.service.domain).toBe('github.com');
  });
  it('wildcard aliases match hosts under a public suffix', () => {
    expect(index.lookupHost('objects.githubusercontent.com')?.service.domain).toBe('github.com');
    expect(index.lookupHost('githubusercontent.com')?.service.domain).toBe('github.com');
    expect(index.lookupHost('evilgithubusercontent.com')).toBeNull();
  });
  it('does not let user sites inherit a public-suffix entry', () => {
    expect(index.lookupHost('someone.github.io')).toBeNull();
    expect(index.lookupHost('github.io')?.service.domain).toBe('github.io');
  });
  it('does not match lookalike domains', () => {
    expect(index.lookupHost('notgithub.com')).toBeNull();
    expect(index.lookupHost('github.com.evil.example')).toBeNull();
    expect(index.lookupHost('vercel.com.au')).toBeNull();
  });
  it('looks up full URLs and ignores non-web URLs', () => {
    expect(index.lookupUrl('https://docs.github.com/en')?.service.domain).toBe('github.com');
    expect(index.lookupUrl('chrome://newtab')).toBeNull();
    expect(index.lookupUrl(undefined)).toBeNull();
  });
  it('keeps the first entry when domains collide', () => {
    const i = buildIndex([svc('a.com', 'works'), svc('a.com', 'blocked')]);
    expect(i.lookupHost('a.com')?.service.status).toBe('works');
  });
});
