# Contributing to Sanctioned?

Thanks for helping! The most valuable contributions are **data corrections backed by evidence**, especially first-hand reports from inside Iran. You don't need to write code to make one.

- [Report or fix a status](#report-or-fix-a-status)
- [How to add or correct a service](#how-to-add-or-correct-a-service)
- [Field reference](#field-reference)
- [Rules for statuses and confidence](#rules-for-statuses-and-confidence)
- [Domain matching rules](#domain-matching-rules)
- [Code, translations and UI](#code-translations-and-ui)

## Report or fix a status

**In Iran?** Run [`scripts/probe.py`](scripts/probe.py) with anti-sanction DNS off (a VPN client can stay on) and attach the JSON it writes to a [wrong-status issue](https://github.com/hoseininjast/sanctioned/issues/new?template=wrong-status.yml) or a new issue. It tests every non-verified entry at once, including each service's documented `checks` (sign-in, API, registry, download…) where present. Attach the file; don't paste it into the issue body. See the README for details.

**No time for a PR?** Click **Report wrong status** in the extension popup. It opens a prefilled [issue form](https://github.com/hoseininjast/sanctioned/issues/new?template=wrong-status.yml). For a site that isn't listed, use [Add a service](https://github.com/hoseininjast/sanctioned/issues/new?template=new-service.yml).

> [!CAUTION]
> Don't post personal information: no account names, IP addresses, or screenshots that show who you are. “Tested from Tehran on MCI mobile data, 2026-12-01, got a 403 page saying …” is plenty.

### Applying probe results (maintainers)

1. Download the attached JSON and confirm it contains `"path_check": { "direct": true, … }`. If `direct` is false, the test went through a VPN; stop and ask for a new run.
2. Review the diff first: `python3 scripts/apply-probe.py --dry-run probe-results-*.json`.
3. Apply with `python3 scripts/apply-probe.py probe-results-*.json`, then run `npm run check`.
4. Check the biggest status changes by hand. Pay particular attention to a `403` from an API endpoint: some APIs return `403` for a missing token on any network. If a check like that is in the data, replace it with a public endpoint or drop it.

The script never touches `verified` entries, never invents a status, and is idempotent. Commit the data change separately from code or docs.

## How to add or correct a service

1. Fork and clone the repo, then run `npm ci`.
2. Edit [`data/services.json`](data/services.json). Keep entries grouped by category, the way the file already is.
3. Run the checks:

   ```bash
   npm run validate:data   # schema + extra rules
   npm test
   python3 -m unittest discover -s scripts/tests
   npm run docs:services   # regenerates docs/SERVICES.md
   ```

4. Open a PR and fill in the evidence section of the template.

### Example entry

```json
{
  "domain": "example.com",
  "aliases": ["example.net", "*.example-cdn.com"],
  "name": "Example Cloud",
  "category": "cloud",
  "status": "blocked",
  "confidence": "verified",
  "lastChecked": "2026-12-09",
  "source": "https://example.com/legal/supported-countries",
  "notes": "Iran is not on the provider's supported-countries list.",
  "alternatives": [
    { "name": "ArvanCloud", "url": "https://www.arvancloud.ir/", "note": "Iranian cloud & CDN" }
  ]
}
```

## Field reference

| Field | Required | Description |
|---|---|---|
| `domain` | ✓ | Primary domain, lowercase, no scheme, path or port. Subdomains are fine (`cloud.google.com`). It must not be a public suffix. |
| `aliases` | | Other domains of the same service. Prefix with `*.` to match every host under a public suffix the provider owns (see [below](#domain-matching-rules)). |
| `name` | ✓ | Display name, at most 60 characters. |
| `category` | ✓ | One of `ai`, `cloud`, `hosting`, `code-hosting`, `package-registry`, `container-registry`, `database`, `payment`, `docs`, `learning`, `devtools`, `design`, `communication`, `monitoring`, `mobile`, `freelance`, `gaming`, `media`, `shopping`, `advertising`, `security`, `hardware`, `productivity`, `seo`, `other`. |
| `status` | ✓ | `works`, `partial`, `blocked`, `vpn` or `unknown`. |
| `confidence` | ✓ | `verified` or `community-reported`. |
| `lastChecked` | ✓ | `YYYY-MM-DD`: the date **you reviewed** the entry. It can't be in the future. |
| `source` | ✓ | An `https://` URL backing the status, or `null`. |
| `notes` | | Short English explanation, at most 280 characters. Say what is restricted and how you know. |
| `checks` | | Up to 5 `{ "url": "https://…", "kind": "signin" }` endpoints the probe tests in addition to the homepage. `kind` is one of `signin`, `signup`, `api`, `download`, `registry`, `docs`, `app`. Every URL must be a real, documented endpoint of that same service (no guessed paths, no duplicates). |
| `alternatives` | ✓ | Up to 8 `{ name, url, note? }` objects (it may be empty). URLs must be `https://` and must not point back to the service itself. |

The JSON Schema is [`schema/services.schema.json`](schema/services.schema.json). Many editors pick it up automatically through the `$schema` key.

## Rules for statuses and confidence

### Statuses

| Status | Use it when… |
|---|---|
| `works` | It is reachable and usable from Iran without workarounds. |
| `partial` | The site loads, but some features, sub-services, downloads or account types are restricted (for example, GitHub works but some paid features don't). |
| `blocked` | **The provider** blocks Iranian IPs, refuses sign-ups, or terminates accounts because of sanctions or export controls. |
| `vpn` | **Iran's domestic filtering** blocks it (the provider itself doesn't). |
| `unknown` | There is no reliable information. That's fine; it's better than guessing. |

`blocked` and `vpn` are different problems with different fixes: an anti-sanction DNS helps with the first, not the second. If you aren't sure which one applies, say so in the PR.

### Confidence: never fabricate

- **`verified`** requires a **primary source that you actually read**: the provider's own terms, help article, compliance page, or official supported-countries list. The page must name Iran or, for a supported-countries list, clearly leave it out. CI rejects `verified` without a source.
- **`community-reported`** covers everything else: first-hand reports, community lists, news articles, and generic “sanctioned countries” clauses that don't name Iran.
- First-hand testing from Iran is valuable but stays `community-reported`. Describe it in the PR (date, ISP or network, what you saw).
- Never upgrade an entry to `verified` because “everyone knows”. Without a source it stays `community-reported`.
- If a source is old (say, a 2014 blog post), mention its age in `notes`.

### Alternatives

- Prefer options that are known to work from Iran: Iranian providers, open-source or self-hosted tools, or non-US services with no reports of blocking.
- If you haven't checked an alternative's own status, add `"note": "status not checked"`.
- No referral links, and no affiliate or tracking parameters.

## Domain matching rules

The extension finds the **most specific** entry for the current hostname:

1. It walks from the full hostname up to the **registrable domain** (eTLD+1, using the [Public Suffix List](https://publicsuffix.org/), private section included). For example, `a.b.cloud.google.com` checks `a.b.cloud.google.com`, then `b.cloud.google.com`, `cloud.google.com`, and finally `google.com`.
2. The first exact match on a `domain` or alias wins. A more specific entry (`cloud.google.com`) beats a broader one (`google.com`).
3. It **never crosses a public suffix**. `someone.github.io`, `app.vercel.app` and `foo.netlify.app` are separate sites, so they don't inherit an entry for `github.io`, `vercel.app` or `netlify.app`. Nothing matches on `com` or `co.uk`.
4. **Wildcard aliases** (`*.githubusercontent.com`) are an explicit opt-in. They match every host under that suffix, even when it is a public suffix. Use them only for infrastructure the provider owns, never for user-content hosting.

The validator rejects a `domain` or plain alias that is itself a public suffix, and any domain used twice.

Matching logic lives in [`src/lib/domain.ts`](src/lib/domain.ts) and [`src/lib/lookup.ts`](src/lib/lookup.ts), with tests in [`tests/`](tests/).

## Code, translations and UI

- Requirements: Node 20+ and npm. Run `npm ci`, then `npm run check`.
- Build with `npm run build`, then load `dist/chrome` or `dist/firefox` as an unpacked or temporary extension (see the README).
- Keep the extension **offline**: no `fetch`, no remote scripts, no analytics. CSP `connect-src 'none'` enforces this on extension pages.
- Don't add permissions without discussing it in an issue first, and update the README's *Permissions* table if one is added.
- **Translations:** UI strings are in `public/_locales/<lang>/messages.json`. Every locale must have the same keys (a test enforces this). For Persian, check that the layout reads correctly in RTL, and use the zero-width non-joiner (نیم‌فاصله) where it belongs.
- Add or update unit tests for any change to matching, the detector or report links.
- Write small, focused commits with clear messages.

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).
