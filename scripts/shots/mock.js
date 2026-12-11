// Minimal stand-in for the extension APIs so the real popup/options pages can
// be rendered in a normal browser tab for screenshots. Not shipped.
(() => {
  const q = new URLSearchParams(location.search);
  const settings = { language: q.get('lang') || 'en', heuristic: q.get('heuristic') === '1', badgeText: true };
  const detection = q.get('detected') ? { hostname: new URL(q.get('url')).hostname, pattern: q.get('detected'), at: Date.now() } : null;
  const noop = () => {};
  const area = { get: async () => ({ settings }), set: async () => {}, remove: async () => {} };
  globalThis.browser = {
    tabs: { query: async () => [{ id: 1, url: q.get('url') || 'https://example.com' }], create: noop },
    storage: { local: area, session: area },
    runtime: { sendMessage: async () => detection, openOptionsPage: noop, getManifest: () => ({ version: '0.2.0' }) },
    i18n: { getUILanguage: () => settings.language },
    permissions: { contains: async () => settings.heuristic, request: async () => true, remove: async () => true },
  };
  if (q.get('scheme')) document.documentElement.style.colorScheme = q.get('scheme');
})();
