import { ext } from '../lib/browser';
import { dirFor, makeT, resolveLang } from '../lib/i18n';
import type { Message } from '../lib/messages';
import { getSettings } from '../lib/settings';
import { detectBlockPage } from './detector';

/**
 * Optional block-page detector. Registered only when the user turns the
 * heuristic on and grants the host permission. It reads the page title and
 * a short slice of visible text locally; nothing is sent anywhere. On a match
 * it tells the background (to color the badge) and shows a small banner.
 */
async function run(): Promise<void> {
  if (window.top !== window) return;
  // Avoid importing the public-suffix list here; the hostname is enough.
  if (location.protocol !== 'http:' && location.protocol !== 'https:') return;
  const hostname = location.hostname.toLowerCase().replace(/\.+$/, '');
  if (!hostname) return;

  const settings = await getSettings();
  if (!settings.heuristic) return;

  const bodyText = (document.body?.innerText ?? '').slice(0, 20000);
  const result = detectBlockPage(document.title ?? '', bodyText);
  if (!result.matched || !result.pattern) return;

  const pattern = result.pattern;
  const msg: Message = { type: 'blockPageDetected', pattern, hostname };
  void ext.runtime.sendMessage(msg);

  const lang = resolveLang(settings.language, ext.i18n.getUILanguage());
  showBanner(lang, () => {
    const report: Message = { type: 'openReport', hostname, pattern };
    void ext.runtime.sendMessage(report);
  });
}

function showBanner(lang: 'en' | 'fa', onReport: () => void): void {
  const t = makeT(lang);
  const host = document.createElement('div');
  host.style.cssText = 'all:initial;position:fixed;z-index:2147483647;inset-block-end:16px;inset-inline-end:16px;';
  const root = host.attachShadow({ mode: 'closed' });

  const style = document.createElement('style');
  style.textContent = `
    .box{font:14px/1.5 system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;background:#fff;color:#111827;
      border:1px solid #e5e7eb;border-inline-start:4px solid #ea580c;border-radius:12px;padding:12px 14px;max-width:340px;
      box-shadow:0 10px 30px rgba(0,0,0,.18)}
    .t{font-weight:700;margin:0 0 4px}
    .b{margin:0 0 10px;color:#374151;font-size:13px}
    .row{display:flex;gap:8px;justify-content:flex-end}
    button{font:inherit;font-size:13px;border-radius:8px;padding:6px 12px;cursor:pointer;border:1px solid #d1d5db;background:#fff;color:#111827}
    button.p{background:#ea580c;border-color:#ea580c;color:#fff;font-weight:600}
    @media (prefers-color-scheme: dark){.box{background:#1f2937;color:#f9fafb;border-color:#374151}.b{color:#d1d5db}
      button{background:#111827;color:#f9fafb;border-color:#4b5563}}
  `;
  const box = document.createElement('div');
  box.className = 'box';
  box.dir = dirFor(lang);
  box.lang = lang;

  const title = document.createElement('p');
  title.className = 't';
  title.textContent = `${t('bannerTitle')} — ${t('detectedTitle')}`;
  const body = document.createElement('p');
  body.className = 'b';
  body.textContent = t('detectedBody');

  const row = document.createElement('div');
  row.className = 'row';
  const dismiss = document.createElement('button');
  dismiss.textContent = t('dismiss');
  dismiss.addEventListener('click', () => host.remove());
  const report = document.createElement('button');
  report.className = 'p';
  report.textContent = t('reportSite');
  report.addEventListener('click', () => {
    onReport();
    host.remove();
  });
  row.append(dismiss, report);
  box.append(title, body, row);
  root.append(style, box);
  document.documentElement.append(host);
}

void run();
