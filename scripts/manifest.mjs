/**
 * Generates manifest.json for each browser target from one definition.
 * Every permission here is explained in README.md → "Permissions".
 */
export function createManifest(target, version) {
  const base = {
    manifest_version: 3,
    name: '__MSG_extName__',
    short_name: 'Sanctioned?',
    description: '__MSG_extDescription__',
    version,
    default_locale: 'en',
    homepage_url: 'https://github.com/hoseininjast/sanctioned',
    icons: { 16: 'icons/icon-16.png', 32: 'icons/icon-32.png', 48: 'icons/icon-48.png', 128: 'icons/icon-128.png' },
    action: {
      default_title: '__MSG_actionTitle__',
      default_popup: 'popup/index.html',
      default_icon: { 16: 'icons/icon-16.png', 32: 'icons/icon-32.png' },
    },
    options_ui: { page: 'options/index.html', open_in_tab: true },
    // tabs: read the active tab's URL to color the badge per site.
    // storage: save your settings locally (storage.local / storage.session).
    // scripting: register the optional block-page detector when you turn it on.
    permissions: ['tabs', 'storage', 'scripting'],
    // Only requested at runtime when you enable the block-page heuristic.
    optional_host_permissions: ['<all_urls>'],
    content_security_policy: {
      extension_pages: "script-src 'self'; object-src 'self'; connect-src 'none'",
    },
  };

  if (target === 'chrome') {
    return { ...base, background: { service_worker: 'background.js' }, minimum_chrome_version: '116' };
  }
  if (target === 'firefox') {
    return {
      ...base,
      background: { scripts: ['background.js'] },
      browser_specific_settings: {
        gecko: {
          id: 'sanctioned@hoseininjast.github.io',
          strict_min_version: '128.0',
          data_collection_permissions: { required: ['none'] },
        },
      },
    };
  }
  throw new Error(`Unknown target: ${target}`);
}
