import { ext } from '../lib/browser';
import { REPO_URL } from '../lib/config';
import { servicesFile } from '../lib/data';
import { applyI18n, formatDate, makeT, resolveLang } from '../lib/i18n';
import type { Message } from '../lib/messages';
import { getSettings, saveSettings, type LanguagePref } from '../lib/settings';
import { STATUS_META, STATUSES } from '../lib/status';
import { h } from '../ui/dom';

const ALL_URLS = { origins: ['<all_urls>'] };

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

async function render(): Promise<void> {
  const settings = await getSettings();
  const lang = resolveLang(settings.language, ext.i18n.getUILanguage());
  const t = makeT(lang);
  applyI18n(document, lang);
  document.title = t('optionsTitle');

  $<HTMLSelectElement>('language').value = settings.language;
  $<HTMLInputElement>('badgeText').checked = settings.badgeText;
  const granted = await ext.permissions.contains(ALL_URLS).catch(() => false);
  $<HTMLInputElement>('heuristic').checked = settings.heuristic && granted;

  $('legend').replaceChildren(
    ...STATUSES.map((s) =>
      h(
        'li',
        {},
        h('span', { class: 'dot', style: `background:${STATUS_META[s].color}` }),
        h('div', {}, h('strong', {}, t(STATUS_META[s].labelKey)), h('span', {}, t(STATUS_META[s].descKey))),
      ),
    ),
  );
  $('data-info').textContent = t('optData', servicesFile.services.length.toLocaleString(lang === 'fa' ? 'fa-IR' : 'en'), formatDate(servicesFile.updated, lang));
  ($('repo') as HTMLAnchorElement).href = REPO_URL;
}

function notify(): void {
  const msg: Message = { type: 'settingsChanged' };
  void ext.runtime.sendMessage(msg).catch(() => undefined);
  const saved = $('saved');
  saved.hidden = false;
  setTimeout(() => (saved.hidden = true), 1500);
}

$<HTMLSelectElement>('language').addEventListener('change', async (e) => {
  await saveSettings({ language: (e.target as HTMLSelectElement).value as LanguagePref });
  await render();
  notify();
});

$<HTMLInputElement>('badgeText').addEventListener('change', async (e) => {
  await saveSettings({ badgeText: (e.target as HTMLInputElement).checked });
  notify();
});

$<HTMLInputElement>('heuristic').addEventListener('change', async (e) => {
  const box = e.target as HTMLInputElement;
  const error = $('heuristic-error');
  error.hidden = true;
  if (box.checked) {
    // Must be called directly from the user gesture.
    const ok = await ext.permissions.request(ALL_URLS).catch(() => false);
    if (!ok) {
      box.checked = false;
      error.hidden = false;
      await saveSettings({ heuristic: false });
      return;
    }
    await saveSettings({ heuristic: true });
  } else {
    await saveSettings({ heuristic: false });
    await ext.permissions.remove(ALL_URLS).catch(() => false);
  }
  notify();
});

void render();
