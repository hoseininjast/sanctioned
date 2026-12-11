<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.png">
    <img src="assets/logo-light.png" alt="Sanctioned?" width="420">
  </picture>
</p>

<p align="center">
  <b>A browser extension that shows whether the site you're on blocks or restricts users in Iran, and suggests alternatives.</b><br>
  Offline lookups, no tracking, open data.
</p>

<p align="center">
  <a href="https://github.com/hoseininjast/sanctioned/actions/workflows/ci.yml"><img src="https://github.com/hoseininjast/sanctioned/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT License"></a>
  <img src="https://img.shields.io/badge/Manifest-V3-4285F4" alt="Manifest V3">
  <img src="https://img.shields.io/badge/Chrome-116%2B-4285F4?logo=googlechrome&logoColor=white" alt="Chrome 116+">
  <img src="https://img.shields.io/badge/Firefox-128%2B-FF7139?logo=firefoxbrowser&logoColor=white" alt="Firefox 128+">
  <img src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white" alt="TypeScript">
  <br>
  <a href="docs/SERVICES.md"><img src="https://img.shields.io/badge/services-1023-0ea5e9" alt="1023 services"></a>
  <a href="#data-honesty"><img src="https://img.shields.io/badge/verified-44-16a34a" alt="44 verified"></a>
  <img src="https://img.shields.io/badge/analytics-none-success" alt="No analytics">
  <img src="https://img.shields.io/badge/remote%20calls-none-success" alt="No remote calls">
  <img src="https://img.shields.io/badge/i18n-English%20%7C%20%D9%81%D8%A7%D8%B1%D8%B3%DB%8C-8b5cf6" alt="English | فارسی">
  <a href="CONTRIBUTING.md"><img src="https://img.shields.io/badge/PRs-welcome-brightgreen" alt="PRs welcome"></a>
</p>

<p align="center">
  <b>English</b> · <a href="README.fa.md">فارسی</a>
</p>

<p align="center">
  <img src="assets/screenshots/store-1-blocked-en.png" alt="Popup showing Docker Hub as blocked for Iran, with alternatives" width="820">
</p>

## Why

Developers in Iran lose hours to sites that fail quietly: a `403` at `docker pull`, a sign-up that never finishes, a cloud account closed after a month. **Sanctioned?** tells you before you invest time. It reads the domain of the current tab, checks a bundled list, colors the toolbar icon, and suggests alternatives.

## Features

- **Toolbar badge per tab**. The icon and badge show the current domain's status:

  | | Status | Meaning |
  |---|---|---|
  | 🟢 | **Works** | Reported to work from Iran without workarounds. |
  | 🟠 | **Partial** | Some features, sub-services or account types are restricted. |
  | 🔴 | **Blocked for Iran** | The provider blocks or terminates users in Iran (sanctions / export controls). |
  | 🟣 | **Needs VPN** | Filtered *inside* Iran; usually reachable only with a VPN. |
  | ⚪ | **Unknown** | Not in the database, or no reliable information yet. |

- **Popup** with the status, its confidence (verified / community-reported), the date it was last reviewed, a source link, and alternatives.
- **Report wrong status** opens a prefilled GitHub issue. You review it and submit it yourself; only the hostname is included, never the full URL.
- **Optional block-page detector** (off by default). It spots “not available in your country” and sanctions pages and offers to report the site. Runs locally.
- **English and Persian UI** with full RTL layout and Solar Hijri dates. It follows the browser language, or you can pick one in Settings.
- **Light and dark mode.**
- **Subdomain-aware matching that respects public suffixes**. `console.cloud.google.com` matches `cloud.google.com`; `someone.github.io` does **not** inherit an entry for `github.io`; nothing ever matches on `co.uk`.

## Screenshots

| Persian / RTL | Verified source (dark mode) |
|---|---|
| <img src="assets/screenshots/store-2-rtl-fa.png" alt="Persian RTL popup"> | <img src="assets/screenshots/store-3-verified-en.png" alt="GitHub marked partial with a verified source"> |
| **Block-page detector (optional)** | **Settings** |
| <img src="assets/screenshots/store-4-detector-en.png" alt="Detected block page with report button"> | <img src="assets/screenshots/store-5-options-en.png" alt="Settings page"> |

<details>
<summary>Popup only</summary>

<p>
  <img src="assets/screenshots/popup-en.png" alt="Popup (English)" width="270">
  <img src="assets/screenshots/popup-fa.png" alt="Popup (Persian)" width="270">
  <img src="assets/screenshots/popup-dark-en.png" alt="Popup (dark)" width="270">
</p>
</details>

## Data honesty

> [!IMPORTANT]
> **Statuses cannot be fully verified from outside Iran.** Access changes often, differs by ISP, and can depend on account type. Treat every status as a hint, not a guarantee.

Every entry in [`data/services.json`](data/services.json) has a `confidence` field:

- **`verified`**: the `source` is a *primary* source that names Iran: the provider's own terms, help article, compliance page or official supported-countries list. Today **44 of 1,023** entries qualify, for example OpenAI, Anthropic, Gemini, GitHub, GitLab, Azure, Heroku, Stripe, Wise, Shopify, Zoom, Discord, JetBrains, Unity, DeepL, ElevenLabs, CircleCI, Fastly and Google Ads/AdSense/AdMob/Maps.
- **`community-reported`**: everything else. The `source` points to the community list the report came from, or to a generic terms page that does *not* name Iran, or is `null`. The popup labels these clearly.

`lastChecked` is the date a maintainer last **reviewed** the entry, not the date someone tested it from Iran.

The seed data (December 2026) was compiled from:

- Providers' own terms, help and supported-countries pages (all `verified` entries).
- [alibo's crowd-sourced list of sites blocking Iranian IPs](https://gist.github.com/alibo/dfd7c258bcc44a0e8c9f7c5bfd3bd2c3) (last updated 2020, plus later comments).
- [alimttth/iran-domains-sanction](https://github.com/alimttth/iran-domains-sanction) (a list of sanction-blocked domains).
- The public site list of [Begzar](https://begzar.ir/), an Iranian anti-sanction DNS service.
- [freedomofdevelopers/fod](https://github.com/freedomofdevelopers/fod) (domains routed by a free anti-sanction proxy for developers; last updated 2024).
- [armanlife/iran-sanctioned-domains](https://github.com/armanlife/iran-sanctioned-domains) (domains unreachable because of sanctions; updated 2026) and [armanlife/iran-blocked-domains](https://github.com/armanlife/iran-blocked-domains) (domains filtered inside Iran; used for **Needs VPN**).
- [MiravaOrg/Mirava](https://github.com/MiravaOrg/Mirava) and the mirror operators' own docs (Runflare, Hamravesh, MobinHost) for Iranian package and Docker mirrors suggested as alternatives.
- Provider community forums where staff answered (for example Netlify).
- [Wikipedia: Internet censorship in Iran](https://en.wikipedia.org/wiki/Internet_censorship_in_Iran) (for **Needs VPN** entries).

[Shecan](https://shecan.ir/)'s public domain checker was used (December 2026) to cross-check 32 entries; its rate limit stopped a full comparison. Entries it lists say so in their notes. 403.online did not load during research.

Most of the list (about 830 entries) is imported from the community lists above and is **not** first-hand. Entries that only one list names say so. The fastest way to improve them is the network probe below. Two runs from Iran (Mokhaberat, 10 and 11 December 2026) have been applied. The second one also tested documented sign-in, API, registry and download endpoints (`checks`), and the result was reviewed by hand. Today the data has 447 blocked, 379 partially restricted, 164 working and 33 filtered entries; every tested entry says in its notes what was seen.

Alternatives are *suggestions*. Unless a note says otherwise, their own status has not been checked.

**No entry was invented.** If you find one that is wrong, please [report it](https://github.com/hoseininjast/sanctioned/issues/new?template=wrong-status.yml). First-hand reports from Iran and links to primary sources are the most valuable contributions to this project. See [CONTRIBUTING.md](CONTRIBUTING.md).

Browse the full list in [docs/SERVICES.md](docs/SERVICES.md).

### Test from Iran: the network probe

[`scripts/probe.py`](scripts/probe.py) checks every non-verified entry from your own connection and writes a JSON file you can attach to an issue. It needs only Python 3.8+ and collects nothing about you except an optional network label you type.

Turn **off** anti-sanction DNS (Shecan, Begzar, 403…). Your VPN client can stay on:

- **System-proxy mode** (v2rayN, Nekoray, Hiddify, V2Box…): nothing to do. The probe never uses proxies.
- **TUN / VPN mode** (Clash, sing-box, v2rayN TUN…): the probe sends its traffic through your real network card instead of the tunnel. It finds the card on macOS and Linux; otherwise pass `--interface en0` (macOS), `--interface wlan0` with `sudo` (Linux) or `--source-ip <your Wi-Fi IP>` (Windows).

Before testing, it checks that YouTube, X and Instagram are filtered. If they all load, traffic is still tunneled and it stops instead of recording wrong results.

Then run:

```bash
python3 scripts/probe.py --isp "MCI mobile"
```

For each domain it records system DNS and raw DNS answers from 1.1.1.1 and 8.8.8.8, an HTTPS request (status, page title, known geo-block phrases) and a plain HTTP request (to spot the national filter page), and reports a verdict: `ok`, `geo_blocked`, `http_403`, `filtered`, `dns_blocked`, `https_interference`, `unreachable` or `dns_fail`. Use `--all` to test verified entries too, or `--domains file.txt` for your own list.

Many entries also have a `checks` array: up to five documented endpoints such as the sign-in page, sign-up, API, download, registry or docs. The probe tests each one and classifies it as reachable, blocked or inconclusive (`401`/`404`/`405` still mean the endpoint answered; `403`/`451`, a geo-block page or a reset means blocked; bot checks and timeouts are inconclusive). From those results it suggests a service status: all reachable → **works**, a blocked core check (sign-in, API, registry, download) → **blocked**, a mix → **partial**.

The JSON it writes contains only the results and an optional `isp_label`, plus a `path_check` proving the requests went out on your real connection. **Attach the file to a [wrong-status issue](https://github.com/hoseininjast/sanctioned/issues/new?template=wrong-status.yml) or a new issue**; do not paste it into the body (it is large). Maintainers apply it with [`scripts/apply-probe.py`](scripts/apply-probe.py):

```bash
python3 scripts/apply-probe.py --dry-run probe-results-*.json   # review the diff
python3 scripts/apply-probe.py probe-results-*.json             # write data/services.json
```

The script refuses a file whose `path_check.direct` is not `true`. It never touches `verified` entries, removes a domain only when both public resolvers say NXDOMAIN, replaces the previous `Iran test (…)` part of a note instead of appending to it, merges results from several ISPs, and keeps notes under 280 characters. Running it twice is safe. Python tests for the probe and the apply rules run in CI:

```bash
python3 -m unittest discover -s scripts/tests
```

A separate monthly workflow ([`.github/workflows/data-health.yml`](.github/workflows/data-health.yml)) resolves every listed domain and fetches every `source` URL. It opens or updates a single issue when a domain stops resolving or a source returns `404`/`410`, and never edits the data itself. It does not test service availability from GitHub's runners, because their IPs would give meaningless results.

## Privacy

- **No browsing history leaves your device.** Lookups run against the list bundled with the extension.
- **No analytics, no telemetry, no remote calls.** Extension pages ship with a `connect-src 'none'` Content Security Policy, so they *cannot* make network requests.
- Settings are stored in `storage.local`, never `storage.sync`. The detector's per-tab flag lives in `storage.session`, which stays in memory and is cleared when the browser closes.
- “Report” buttons open a GitHub page with the **hostname** prefilled. Nothing is sent until you submit the issue yourself.

See [PRIVACY.md](PRIVACY.md).

## Permissions

| Permission | Why it's needed |
|---|---|
| `tabs` | To read the URL of your tabs so the toolbar badge can be colored per site, including when you switch tabs. Chrome describes this as “Read your browsing history”. The URL is only compared, in memory, against the bundled list; it is never stored or sent. |
| `storage` | To save your settings (language, badge text, detector on/off) locally, and to remember a detected block page for the current tab during the session. |
| `scripting` | To register the optional block-page detector **only** after you turn it on. This shows no install warning. |
| `<all_urls>` *(optional host permission)* | Requested **only** when you enable “Detect block pages” in Settings, because the detector has to read the page text. It is removed when you turn the detector off. |

No `activeTab`, `webRequest`, `cookies`, `history` or `downloads` permissions are used.

## Install

### From source

```bash
git clone https://github.com/hoseininjast/sanctioned.git
cd sanctioned
npm ci
npm run build          # → dist/chrome and dist/firefox
```

- **Chrome / Edge / Brave:** open `chrome://extensions`, enable *Developer mode*, choose *Load unpacked*, then select `dist/chrome`.
- **Firefox 128+:** open `about:debugging#/runtime/this-firefox`, choose *Load Temporary Add-on…*, then select `dist/firefox/manifest.json`.

### Store packages

```bash
npm run package        # → release/sanctioned-<version>-{chrome,firefox,source}.zip
```

Store-listing text lives in [`store/listing.md`](store/listing.md).

## Development

```bash
npm run check          # typecheck + validate data + unit tests
npm test               # vitest: domain matching, lookup, detector, report URLs, i18n
npm run validate:data  # JSON Schema + extra rules for data/services.json
npm run icons          # re-render icons/logo from assets/src/icon.svg (needs Chrome + ImageMagick)
npm run screenshots    # re-render screenshots from the real popup/options (needs Chrome)
npm run docs:services  # regenerate docs/SERVICES.md
```

```
├── data/services.json          # the database (edit this!)
├── schema/services.schema.json # JSON Schema enforced in CI
├── public/_locales/{en,fa}     # UI strings (also used by the manifest)
├── src/
│   ├── lib/domain.ts           # hostname normalization + public-suffix-aware candidates
│   ├── lib/lookup.ts           # index + most-specific-match lookup
│   ├── background/             # per-tab badge/icon, detector registration
│   ├── popup/  options/        # UI
│   └── content/                # optional block-page detector
├── scripts/                    # build, manifest, validate, package, icons, screenshots
└── tests/                      # unit tests
```

The CI workflow ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) validates the data file, typechecks, runs the tests, builds and packages both targets, runs `web-ext lint`, and uploads the zips as an artifact.

> **Forking?** The GitHub repository used for report links is set in [`src/lib/config.ts`](src/lib/config.ts) (`REPO_SLUG`). It also appears in the manifest `homepage_url`, the badges above and the schema `$id`.

## Contributing

Data corrections matter most, and you don't need to write code to make one. Start with [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE). The data in `data/services.json` is under the same license.

<sub>This project gives information, not legal advice. It does not help anyone evade sanctions; it helps developers understand where they stand.</sub>
