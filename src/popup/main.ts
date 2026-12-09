import { ext } from '../lib/browser';
import { REPO_URL } from '../lib/config';
import { serviceIndex } from '../lib/data';
import { hostnameFromUrl } from '../lib/domain';
import { applyI18n, formatDate, makeT, resolveLang, type Lang } from '../lib/i18n';
import type { DetectionRecord, Message } from '../lib/messages';
import { buildIssueUrl, safeHttpsUrl } from '../lib/report';
import { getSettings } from '../lib/settings';
import { STATUS_META } from '../lib/status';
import type { LookupResult } from '../lib/types';
import { h } from '../ui/dom';

async function main(): Promise<void> {
  const settings = await getSettings();
  const lang: Lang = resolveLang(settings.language, ext.i18n.getUILanguage());
  const t = makeT(lang);
  applyI18n(document, lang);

  document.getElementById('open-options')!.addEventListener('click', () => {
    void ext.runtime.openOptionsPage();
    window.close();
  });
  const contribute = document.getElementById('contribute') as HTMLAnchorElement;
  contribute.href = REPO_URL;

  const [tab] = await ext.tabs.query({ active: true, currentWindow: true });
  const hostname = hostnameFromUrl(tab?.url);
  const app = document.getElementById('app')!;

  if (!hostname) {
    app.replaceChildren(h('p', { class: 'empty' }, t('notAWebsite')));
    return;
  }

  const hit = serviceIndex.lookupHost(hostname);
  let detection: DetectionRecord | null = null;
  if (tab?.id != null) {
    const msg: Message = { type: 'getDetection', tabId: tab.id };
    detection = ((await ext.runtime.sendMessage(msg).catch(() => null)) as DetectionRecord | null) ?? null;
    if (detection && detection.hostname !== hostname) detection = null;
  }

  app.replaceChildren(...render(hostname, hit, detection, lang, t));
}

function openTab(url: string): void {
  void ext.tabs.create({ url });
  window.close();
}

function render(
  hostname: string,
  hit: LookupResult | null,
  detection: DetectionRecord | null,
  lang: Lang,
  t: ReturnType<typeof makeT>,
): Node[] {
  const service = hit?.service ?? null;
  const status = service?.status ?? 'unknown';
  const meta = STATUS_META[status];
  const version = ext.runtime.getManifest().version;
  const nodes: Node[] = [];

  nodes.push(
    h(
      'div',
      {},
      h('p', { class: 'host ltr' }, hostname),
      service
        ? h('p', { class: 'service' }, service.name, hit && hit.matchedDomain !== hostname ? ` · ${t('matchedVia', hit.matchedDomain)}` : '')
        : null,
    ),
  );

  const statusBox = h(
    'section',
    { class: 'status', style: `--status:${meta.color}`, 'data-status': status },
    h('span', { class: 'dot', 'aria-hidden': 'true' }),
    h('div', {}, h('strong', {}, t(meta.labelKey)), h('p', {}, service ? t(meta.descKey) : t('notInDb', hostname))),
  );
  nodes.push(statusBox);

  if (detection && status !== 'blocked') {
    const btn = h('button', { class: 'primary' }, t('reportSite'));
    btn.addEventListener('click', () =>
      openTab(
        buildIssueUrl({
          kind: service ? 'block-page' : 'new-site',
          hostname,
          service,
          detectedPattern: detection.pattern,
          extensionVersion: version,
        }),
      ),
    );
    nodes.push(h('section', { class: 'alert', role: 'status' }, h('strong', {}, t('detectedTitle')), h('p', {}, t('detectedBody')), btn));
  }

  if (service) {
    const source = safeHttpsUrl(service.source);
    const verified = service.confidence === 'verified';
    nodes.push(
      h(
        'dl',
        { class: 'meta' },
        h('dt', {}, t('confidence')),
        h(
          'dd',
          {},
          h('span', { class: `chip ${verified ? 'verified' : 'community'}` }, verified ? `✓ ${t('confidenceVerified')}` : t('confidenceCommunity')),
          verified ? null : h('p', { class: 'hint' }, t('confidenceCommunityHint')),
        ),
        h('dt', {}, t('lastChecked')),
        h('dd', {}, h('time', { datetime: service.lastChecked }, formatDate(service.lastChecked, lang))),
        h('dt', {}, t('source')),
        h(
          'dd',
          {},
          source
            ? h('a', { href: source, target: '_blank', rel: 'noopener noreferrer', class: 'ltr' }, new URL(source).hostname + new URL(source).pathname.replace(/\/$/, ''))
            : h('span', { class: 'muted' }, t('noSource')),
        ),
      ),
    );

    if (service.notes) nodes.push(h('p', { class: 'notes', lang: 'en', dir: 'ltr' }, service.notes));

    const alts = service.alternatives
      .map((a) => ({ ...a, safe: safeHttpsUrl(a.url) }))
      .filter((a) => a.safe);
    nodes.push(
      h(
        'section',
        {},
        h('h2', {}, t('alternatives')),
        alts.length
          ? h(
              'ul',
              { class: 'alts' },
              ...alts.map((a) =>
                h('li', {}, h('a', { href: a.safe!, target: '_blank', rel: 'noopener noreferrer' }, a.name), a.note ? h('span', { lang: 'en' }, a.note) : null),
              ),
            )
          : h('p', { class: 'muted' }, t('noAlternatives')),
      ),
    );
  }

  const report = h('button', {}, service ? t('reportWrong') : t('suggestSite'));
  report.addEventListener('click', () =>
    openTab(buildIssueUrl({ kind: service ? 'wrong-status' : 'new-site', hostname, service, extensionVersion: version })),
  );
  nodes.push(h('div', { class: 'actions' }, report));
  return nodes;
}

void main();
