/**
 * Pure heuristic that recognises common "not available in your country" /
 * sanctions block pages. Kept free of DOM access so it can be unit-tested.
 *
 * To keep false positives low, body-text matches only count on short pages
 * (block pages are short; news articles about sanctions are long), while a
 * match in the page title always counts.
 */

export interface Detection {
  matched: boolean;
  /** Human-readable id of the pattern that matched. */
  pattern?: string;
}

interface Pattern {
  id: string;
  re: RegExp;
}

export const PATTERNS: Pattern[] = [
  { id: 'not-available-in-country', re: /\b(?:is |are |isn[’']t |is not |not )(?:currently |yet )?(?:available|supported|offered) (?:in|from|for) your (?:country|region|location|territory)\b/i },
  { id: 'unavailable-in-country', re: /\bunavailable (?:in|from|for) your (?:country|region|location)\b/i },
  { id: 'country-not-supported', re: /\b(?:your|this) (?:country|region|location) (?:is not|isn[’']t) (?:currently )?(?:supported|available|allowed)\b/i },
  { id: 'unsupported-country', re: /\b(?:unsupported|restricted|sanctioned|embargoed|prohibited) (?:country|countries|region|regions|location|jurisdiction|jurisdictions)\b/i },
  { id: 'due-to-sanctions', re: /\b(?:due to|because of|in compliance with|comply with)(?: applicable)? (?:u\.?s\.? |us |international )?(?:trade |economic )?(?:sanctions|export control(?:s| laws| regulations)?|embargo(?:es)?)\b/i },
  { id: 'ofac', re: /\bOFAC\b/ },
  { id: 'access-restricted-location', re: /\baccess (?:from|in) your (?:country|region|location) (?:is|has been) (?:denied|restricted|blocked|not allowed)\b/i },
  { id: 'google-403', re: /that[’']s an error[\s\S]{0,200}(?:does not have permission|do not have access)/i },
  { id: 'cloudflare-country-block', re: /has banned the country or region your IP address is in|owner of this website \([^)]*\) has banned your access based on your browser[’']s signature/i },
  { id: 'akamai-access-denied', re: /Access Denied[\s\S]{0,300}You don[’']t have permission to access/i },
  { id: 'fa-not-available', re: /در\s*(?:کشور|منطقه)\s*شما\s*(?:در\s*دسترس\s*نیست|پشتیبانی\s*نمی[‌\s]?شود|ارائه\s*نمی[‌\s]?شود)/ },
  { id: 'fa-sanctions', re: /به\s*دلیل\s*تحریم/ },
];

/** Body text longer than this is ignored (only the title is checked). */
export const MAX_BODY_CHARS = 4000;

export function detectBlockPage(title: string, bodyText: string): Detection {
  for (const p of PATTERNS) {
    if (p.re.test(title)) return { matched: true, pattern: p.id };
  }
  const body = bodyText.replace(/\s+/g, ' ').trim();
  if (body.length === 0 || body.length > MAX_BODY_CHARS) return { matched: false };
  for (const p of PATTERNS) {
    if (p.re.test(body)) return { matched: true, pattern: p.id };
  }
  return { matched: false };
}
