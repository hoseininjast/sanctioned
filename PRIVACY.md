# Privacy policy: Sanctioned?

_Last updated: 2026-12-09_

**Sanctioned? does not collect, store, sell or transmit any personal data or browsing data.**

- **Lookups are local.** To color the toolbar icon, the extension reads the URL of your tabs and compares the hostname, in memory, against a list bundled inside the extension. URLs are never written to disk and never sent anywhere.
- **No network requests.** The extension makes no remote calls: no analytics, no telemetry, no update checks for its data, no remote code. Its pages enforce this with a `connect-src 'none'` Content Security Policy. Data updates ship as new extension versions through the browser's store.
- **Settings** (language, badge text, block-page detector on/off) are stored with `storage.local` on your device. They are not synced.
- **Block-page detector (optional, off by default).** When you turn it on, the extension asks for permission to read pages. On each page it checks the title and a short slice of visible text, locally, for phrases like “not available in your country”. If it finds a match, it keeps the hostname and the matched pattern name in `storage.session`, which stays in memory and is cleared when the browser closes. Page content is never stored or sent.
- **Reports.** The “Report wrong status”, “Add this site” and “Report this site” buttons open a GitHub issue page in a new tab, with the **hostname** (not the full URL) and the extension version prefilled. Nothing is sent unless you choose to submit the issue on GitHub, where [GitHub's privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement) applies.

Questions: open an issue at <https://github.com/hoseininjast/sanctioned/issues>.
