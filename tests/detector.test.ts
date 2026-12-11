import { describe, expect, it } from 'vitest';
import { detectBlockPage, MAX_BODY_CHARS } from '../src/content/detector';

describe('detectBlockPage', () => {
  it.each([
    ['', 'This service is not available in your country.'],
    ['', "Sorry, Claude isn't available in your region yet."],
    ['', 'Your country is not supported.'],
    ['', 'Access from your location has been denied.'],
    ['', 'We are unable to serve you because you appear to be in a sanctioned country.'],
    ['', 'Due to U.S. export control regulations, we cannot provide this service.'],
    ['', 'This content is unavailable in your region'],
    ['403. That’s an error.', '403. That’s an error. Your client does not have permission to get URL / from this server.'],
    ['', 'این سرویس در کشور شما در دسترس نیست.'],
    ['', 'به دلیل تحریم‌ها امکان ارائه خدمات وجود ندارد.'],
    ['', 'The owner of this website (example.com) has banned the country or region your IP address is in'],
    ['', 'The owner of this website (example.com) has banned your access based on your browser’s signature.'],
    ['Access Denied', 'Access Denied You don’t have permission to access "http://example.com/" on this server.'],
  ])('flags block page %#', (title, body) => {
    expect(detectBlockPage(title, body).matched).toBe(true);
  });

  it('checks the title even on long pages', () => {
    const long = 'lorem ipsum '.repeat(1000);
    expect(detectBlockPage('Not available in your country', long).matched).toBe(true);
  });

  it('ignores long articles that merely mention sanctions', () => {
    const article = `US sanctions on Iran explained. Due to sanctions, many companies leave. ${'More text. '.repeat(MAX_BODY_CHARS / 5)}`;
    expect(detectBlockPage('News: sanctions explained', article).matched).toBe(false);
  });

  it('does not flag ordinary pages', () => {
    expect(detectBlockPage('GitHub', 'Let’s build from here. Sign up for GitHub.').matched).toBe(false);
    expect(detectBlockPage('', '').matched).toBe(false);
    expect(detectBlockPage('Pricing', 'Available in 40 countries. Choose your region.').matched).toBe(false);
  });

  it('reports which pattern matched', () => {
    expect(detectBlockPage('', 'Blocked under OFAC rules').pattern).toBe('ofac');
    expect(detectBlockPage('', 'The owner of this website (acme.test) has banned the country or region your IP address is in').pattern)
      .toBe('cloudflare-country-block');
    expect(detectBlockPage('Access Denied', 'Access Denied You don’t have permission to access "http://acme.test/" on this server.').pattern)
      .toBe('akamai-access-denied');
  });

  it('does not flag ordinary denial or country wording', () => {
    expect(detectBlockPage('Access Denied', 'You do not have permission to view this file. Ask the owner for access.').matched).toBe(false);
    expect(detectBlockPage('Pricing', 'We have customers in every country and region. Access your account.').matched).toBe(false);
    expect(detectBlockPage('', 'The country or region your IP address is in can change when you travel.').matched).toBe(false);
  });
});
