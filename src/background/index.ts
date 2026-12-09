import { ext } from '../lib/browser';
import { serviceIndex } from '../lib/data';
import { hostnameFromUrl } from '../lib/domain';
import { makeT, resolveLang } from '../lib/i18n';
import type { DetectionRecord, Message } from '../lib/messages';
import { buildIssueUrl } from '../lib/report';
import { getSettings } from '../lib/settings';
import { DETECTED_COLOR, STATUS_META } from '../lib/status';
import type { Status } from '../lib/types';

const CONTENT_SCRIPT_ID = 'block-page-detector';
const ALL_URLS = '<all_urls>';

/** The committed URL, or the URL being loaded so the badge updates early. */
function tabUrl(tab: chrome.tabs.Tab): string | undefined {
  return tab.url || tab.pendingUrl;
}

function iconPaths(status: Status | 'default') {
  const name = status === 'default' ? 'icon' : `status-${status}`;
  return { 16: `icons/${name}-16.png`, 32: `icons/${name}-32.png` };
}

// Detections are kept in session storage (memory only, cleared on browser exit).
const detectionKey = (tabId: number) => `detection:${tabId}`;

async function getDetection(tabId: number): Promise<DetectionRecord | null> {
  const area = ext.storage.session;
  if (!area) return null;
  const res = await area.get(detectionKey(tabId));
  return (res?.[detectionKey(tabId)] as DetectionRecord | undefined) ?? null;
}

async function setDetection(tabId: number, rec: DetectionRecord | null): Promise<void> {
  const area = ext.storage.session;
  if (!area) return;
  if (rec) await area.set({ [detectionKey(tabId)]: rec });
  else await area.remove(detectionKey(tabId));
}

async function updateTab(tabId: number, url: string | undefined): Promise<void> {
  const settings = await getSettings();
  const t = makeT(resolveLang(settings.language, ext.i18n.getUILanguage()));
  const hostname = hostnameFromUrl(url);

  let status: Status | 'default' = 'default';
  let text = '';
  let color = STATUS_META.unknown.color;
  let title = t('actionTitle');

  if (hostname) {
    const hit = serviceIndex.lookupHost(hostname);
    const s: Status = hit?.service.status ?? 'unknown';
    status = hit ? s : 'default';
    color = STATUS_META[s].color;
    text = settings.badgeText ? STATUS_META[s].badgeText : '';
    title = `${hostname}: ${t(STATUS_META[s].labelKey)}`;

    const det = await getDetection(tabId);
    if (det && det.hostname === hostname && s !== 'blocked') {
      color = DETECTED_COLOR;
      text = '!';
      title = `${hostname}: ${t('detectedTitle')}`;
    }
  }

  try {
    await Promise.all([
      ext.action.setIcon({ tabId, path: iconPaths(status) }),
      ext.action.setBadgeText({ tabId, text }),
      ext.action.setBadgeBackgroundColor({ tabId, color }),
      ext.action.setTitle({ tabId, title }),
    ]);
    // Firefox/Chrome: keep badge text readable on dark colors.
    await ext.action.setBadgeTextColor?.({ tabId, color: '#ffffff' });
  } catch {
    // The tab may have closed in the meantime.
  }
}

async function refreshAllTabs(): Promise<void> {
  const tabs = await ext.tabs.query({});
  await Promise.all(tabs.map((tab) => (tab.id != null ? updateTab(tab.id, tabUrl(tab)) : undefined)));
}

/** Register or unregister the optional content script to match the setting and permission. */
async function syncContentScript(): Promise<void> {
  const settings = await getSettings();
  const granted = await ext.permissions.contains({ origins: [ALL_URLS] }).catch(() => false);
  const registered = await ext.scripting.getRegisteredContentScripts({ ids: [CONTENT_SCRIPT_ID] }).catch(() => []);
  const want = settings.heuristic && granted;

  if (want && registered.length === 0) {
    await ext.scripting.registerContentScripts([
      {
        id: CONTENT_SCRIPT_ID,
        js: ['content.js'],
        matches: ['http://*/*', 'https://*/*'],
        runAt: 'document_idle',
        allFrames: false,
      },
    ]);
  } else if (!want && registered.length > 0) {
    await ext.scripting.unregisterContentScripts({ ids: [CONTENT_SCRIPT_ID] });
  }
}

ext.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.url) {
    const host = hostnameFromUrl(changeInfo.url);
    void getDetection(tabId).then((det) => {
      if (det && det.hostname !== host) return setDetection(tabId, null);
    });
  }
  if (changeInfo.url || changeInfo.status === 'loading' || changeInfo.status === 'complete') {
    void updateTab(tabId, changeInfo.url ?? tabUrl(tab));
  }
});

ext.tabs.onActivated.addListener(({ tabId }) => {
  void ext.tabs.get(tabId).then((tab) => updateTab(tabId, tabUrl(tab))).catch(() => undefined);
});

ext.tabs.onRemoved.addListener((tabId) => {
  void setDetection(tabId, null);
});

ext.runtime.onInstalled.addListener(() => {
  void syncContentScript();
  void refreshAllTabs();
});

ext.runtime.onStartup.addListener(() => {
  void syncContentScript();
});

ext.permissions.onRemoved?.addListener(() => {
  void syncContentScript();
});

ext.runtime.onMessage.addListener((raw: unknown, sender, sendResponse) => {
  const msg = raw as Message;
  switch (msg?.type) {
    case 'blockPageDetected': {
      const tabId = sender.tab?.id;
      if (tabId == null) return false;
      void setDetection(tabId, { hostname: msg.hostname, pattern: msg.pattern, at: Date.now() }).then(() =>
        updateTab(tabId, sender.tab ? tabUrl(sender.tab) : undefined),
      );
      return false;
    }
    case 'getDetection': {
      void getDetection(msg.tabId).then(sendResponse);
      return true; // async response
    }
    case 'openReport': {
      const hit = serviceIndex.lookupHost(msg.hostname);
      const url = buildIssueUrl({
        kind: hit ? 'block-page' : 'new-site',
        hostname: msg.hostname,
        service: hit?.service,
        detectedPattern: msg.pattern,
        extensionVersion: ext.runtime.getManifest().version,
      });
      void ext.tabs.create({ url });
      return false;
    }
    case 'settingsChanged': {
      void syncContentScript().then(refreshAllTabs);
      return false;
    }
    default:
      return false;
  }
});
