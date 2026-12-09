import { describe, expect, it } from 'vitest';
import en from '../public/_locales/en/messages.json';
import fa from '../public/_locales/fa/messages.json';
import { dirFor, formatDate, resolveLang, translate } from '../src/lib/i18n';

describe('i18n', () => {
  it('has the same keys in every locale', () => {
    expect(Object.keys(fa).sort()).toEqual(Object.keys(en).sort());
  });
  it('resolves language preference', () => {
    expect(resolveLang('auto', 'fa-IR')).toBe('fa');
    expect(resolveLang('auto', 'en-US')).toBe('en');
    expect(resolveLang('en', 'fa')).toBe('en');
    expect(resolveLang('fa', 'en')).toBe('fa');
  });
  it('uses RTL for Persian', () => {
    expect(dirFor('fa')).toBe('rtl');
    expect(dirFor('en')).toBe('ltr');
  });
  it('substitutes placeholders', () => {
    expect(translate('en', 'matchedVia', ['github.com'])).toBe('Matched via github.com');
  });
  it('formats dates in the Solar Hijri calendar for Persian', () => {
    expect(formatDate('2026-12-09', 'en')).toBe('9 December 2026');
    expect(formatDate('2026-12-09', 'fa')).toMatch(/۱۴۰۵/);
  });
});
