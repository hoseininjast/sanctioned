import { describe, expect, it } from 'vitest';
import { candidateDomains, hasRegistrableDomain, hostnameFromUrl, isPublicSuffix } from '../src/lib/domain';

describe('hostnameFromUrl', () => {
  it('extracts and lowercases the hostname', () => {
    expect(hostnameFromUrl('https://WWW.GitHub.com/foo?bar#baz')).toBe('www.github.com');
  });
  it('accepts bare hostnames', () => {
    expect(hostnameFromUrl('npmjs.com')).toBe('npmjs.com');
    expect(hostnameFromUrl('  pypi.org/project/x ')).toBe('pypi.org');
  });
  it('strips trailing dots and ports', () => {
    expect(hostnameFromUrl('https://github.com.:8443/')).toBe('github.com');
  });
  it('rejects non-web schemes', () => {
    for (const u of ['chrome://extensions', 'about:blank', 'file:///etc/hosts', 'moz-extension://abc/popup.html', 'chrome-extension://x/y', 'view-source:https://a.com', 'data:text/html,hi']) {
      expect(hostnameFromUrl(u)).toBeNull();
    }
  });
  it('handles empty and invalid input', () => {
    expect(hostnameFromUrl('')).toBeNull();
    expect(hostnameFromUrl(undefined)).toBeNull();
    expect(hostnameFromUrl('http://')).toBeNull();
  });
  it('converts IDNs to punycode', () => {
    expect(hostnameFromUrl('https://bücher.de/')).toBe('xn--bcher-kva.de');
  });
});

describe('candidateDomains', () => {
  it('walks up to the registrable domain, most specific first', () => {
    expect(candidateDomains('a.b.cloud.google.com')).toEqual(['a.b.cloud.google.com', 'b.cloud.google.com', 'cloud.google.com', 'google.com']);
  });
  it('returns just the domain for an apex host', () => {
    expect(candidateDomains('github.com')).toEqual(['github.com']);
  });
  it('stops at multi-label ICANN suffixes', () => {
    expect(candidateDomains('shop.example.co.uk')).toEqual(['shop.example.co.uk', 'example.co.uk']);
    expect(candidateDomains('x.y.example.com.au')).toEqual(['x.y.example.com.au', 'y.example.com.au', 'example.com.au']);
    expect(candidateDomains('www.digikala.co.ir')).not.toContain('co.ir');
  });
  it('never yields a bare TLD', () => {
    expect(candidateDomains('github.com')).not.toContain('com');
  });
  it('treats private public suffixes as boundaries', () => {
    // Sites under github.io / vercel.app / pages.dev belong to different owners.
    expect(candidateDomains('someone.github.io')).toEqual(['someone.github.io']);
    expect(candidateDomains('docs.project.vercel.app')).toEqual(['docs.project.vercel.app', 'project.vercel.app']);
    expect(candidateDomains('my-app.pages.dev')).toEqual(['my-app.pages.dev']);
    expect(candidateDomains('foo.herokuapp.com')).toEqual(['foo.herokuapp.com']);
  });
  it('allows an exact match on a public suffix host itself', () => {
    expect(candidateDomains('github.io')).toEqual(['github.io']);
    expect(candidateDomains('co.uk')).toEqual(['co.uk']);
  });
  it('ignores IPs and single-label hosts', () => {
    expect(candidateDomains('192.168.1.1')).toEqual([]);
    expect(candidateDomains('::1')).toEqual([]);
    expect(candidateDomains('localhost')).toEqual([]);
  });
  it('normalizes case and trailing dots', () => {
    expect(candidateDomains('WWW.NPMJS.COM.')).toEqual(['www.npmjs.com', 'npmjs.com']);
  });
});

describe('public suffix helpers', () => {
  it('detects public suffixes', () => {
    expect(isPublicSuffix('com')).toBe(true);
    expect(isPublicSuffix('co.uk')).toBe(true);
    expect(isPublicSuffix('github.io')).toBe(true);
    expect(isPublicSuffix('github.com')).toBe(false);
  });
  it('detects registrable domains', () => {
    expect(hasRegistrableDomain('cloud.google.com')).toBe(true);
    expect(hasRegistrableDomain('vercel.app')).toBe(false);
    expect(hasRegistrableDomain('localhost')).toBe(false);
  });
});
