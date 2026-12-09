import en from '../../public/_locales/en/messages.json';
import fa from '../../public/_locales/fa/messages.json';
import type { LanguagePref } from './settings';

export type Lang = 'en' | 'fa';
type Messages = Record<string, { message: string }>;

const MESSAGES: Record<Lang, Messages> = { en, fa };

export function resolveLang(pref: LanguagePref, uiLanguage?: string): Lang {
  if (pref === 'en' || pref === 'fa') return pref;
  return (uiLanguage ?? '').toLowerCase().startsWith('fa') ? 'fa' : 'en';
}

export function dirFor(lang: Lang): 'rtl' | 'ltr' {
  return lang === 'fa' ? 'rtl' : 'ltr';
}

/** Translate a key; `$1`, `$2`… are replaced by substitutions. Falls back to English. */
export function translate(lang: Lang, key: string, subs: (string | number)[] = []): string {
  const msg = MESSAGES[lang][key]?.message ?? MESSAGES.en[key]?.message ?? key;
  return msg.replace(/\$(\d)/g, (_, i: string) => String(subs[Number(i) - 1] ?? ''));
}

export function makeT(lang: Lang) {
  return (key: string, ...subs: (string | number)[]) => translate(lang, key, subs);
}

/** Format an ISO date: Solar Hijri calendar with Persian digits for fa. */
export function formatDate(iso: string, lang: Lang): string {
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  const locale = lang === 'fa' ? 'fa-IR-u-ca-persian' : 'en-GB';
  return new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(d);
}

/** Apply lang/dir to a document and fill every [data-i18n] element. */
export function applyI18n(doc: Document, lang: Lang): void {
  doc.documentElement.lang = lang;
  doc.documentElement.dir = dirFor(lang);
  doc.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    el.textContent = translate(lang, el.dataset.i18n!);
  });
  doc.querySelectorAll<HTMLElement>('[data-i18n-title]').forEach((el) => {
    el.title = translate(lang, el.dataset.i18nTitle!);
  });
}
