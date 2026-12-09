import { describe, expect, it } from 'vitest';
import { REPO_URL } from '../src/lib/config';
import { buildIssueUrl, safeHttpsUrl } from '../src/lib/report';
import type { Service } from '../src/lib/types';

const service: Service = {
  domain: 'example.com',
  name: 'Example',
  category: 'other',
  status: 'blocked',
  confidence: 'community-reported',
  lastChecked: '2026-12-09',
  source: null,
  alternatives: [],
};

describe('buildIssueUrl', () => {
  it('prefills a wrong-status issue with the domain and current status', () => {
    const url = new URL(buildIssueUrl({ kind: 'wrong-status', hostname: 'app.example.com', service, extensionVersion: '1.2.3' }));
    expect(url.origin + url.pathname).toBe(`${REPO_URL}/issues/new`);
    expect(url.searchParams.get('template')).toBe('wrong-status.yml');
    expect(url.searchParams.get('domain')).toBe('example.com');
    expect(url.searchParams.get('current_status')).toBe('blocked');
    expect(url.searchParams.get('context')).toContain('app.example.com');
    expect(url.searchParams.get('context')).toContain('1.2.3');
  });
  it('builds a new-service issue for unknown sites', () => {
    const url = new URL(buildIssueUrl({ kind: 'new-site', hostname: 'new.example.org', detectedPattern: 'ofac' }));
    expect(url.searchParams.get('template')).toBe('new-service.yml');
    expect(url.searchParams.get('domain')).toBe('new.example.org');
    expect(url.searchParams.get('context')).toContain('ofac');
  });
  it('never includes a path or query of the visited page', () => {
    const url = buildIssueUrl({ kind: 'new-site', hostname: 'example.org' });
    expect(url).not.toContain('%2F%2Fexample.org');
  });
});

describe('safeHttpsUrl', () => {
  it('allows https only', () => {
    expect(safeHttpsUrl('https://example.com/a')).toBe('https://example.com/a');
    expect(safeHttpsUrl('http://example.com')).toBeNull();
    expect(safeHttpsUrl('javascript:alert(1)')).toBeNull();
    expect(safeHttpsUrl(null)).toBeNull();
  });
});
