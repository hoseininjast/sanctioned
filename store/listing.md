# Store listing text

Copy-paste material for the Chrome Web Store and addons.mozilla.org (AMO).
Images are in [`assets/screenshots/`](../assets/screenshots/) (1280×800) and [`assets/icon-512.png`](../assets/icon-512.png).

---

## Common

- **Name:** Sanctioned?
- **Category:** Developer Tools (Chrome) / Privacy & Security or Other (AMO)
- **Languages:** English, Persian (فارسی)
- **Homepage / support:** https://github.com/hoseininjast/sanctioned
- **Privacy policy URL:** https://github.com/hoseininjast/sanctioned/blob/main/PRIVACY.md

### Short description (≤132 characters)

**EN:** See whether the site you're on blocks or restricts users in Iran, with sources and alternatives. Offline, no tracking.

**FA:** ببینید سایت فعلی کاربران ایران را مسدود یا محدود می‌کند یا نه؛ با منبع و جایگزین. آفلاین و بدون ردیابی.

### Full description: English

Sanctioned? tells you, at a glance, whether the website you're on is known to block or restrict users in Iran, before you spend an hour signing up.

• Toolbar badge per tab: Works · Partial · Blocked for Iran · Needs VPN · Unknown
• Popup with the status, confidence (verified vs community-reported), last-reviewed date, source link, and alternatives that work from Iran
• "Report wrong status" opens a prefilled GitHub issue that you review and submit yourself
• Optional, off by default: detect "not available in your country" / sanctions pages and offer to report the site
• English and Persian UI with full right-to-left support and Solar Hijri dates
• Light and dark mode

Honest data: statuses cannot be fully verified from outside Iran. Entries are marked "verified" only when backed by a primary source such as the provider's own terms or supported-countries list. Everything else is clearly labeled community-reported. The database is open, validated in CI, and corrections are welcome.

Private by design: all lookups happen on your device against a bundled list. No browsing history, analytics or network requests ever leave the extension.

Open source (MIT): https://github.com/hoseininjast/sanctioned

### Full description: Persian

Sanctioned? در یک نگاه نشان می‌دهد سایتی که در آن هستید کاربران ایران را مسدود یا محدود می‌کند یا نه؛ پیش از اینکه یک ساعت برای ثبت‌نام وقت بگذارید.

• نشان رنگی برای هر زبانه: کار می‌کند · محدودیت جزئی · برای ایران مسدود · نیاز به VPN · نامشخص
• پنجره‌ای با وضعیت، میزان اطمینان (تأییدشده یا گزارش کاربران)، تاریخ آخرین بازبینی، لینک منبع و جایگزین‌هایی که از ایران کار می‌کنند
• دکمهٔ «گزارش وضعیت نادرست» که یک issue از پیش پرشده در GitHub باز می‌کند تا خودتان بررسی و ارسال کنید
• تشخیص صفحه‌های «در کشور شما در دسترس نیست» و پیام‌های تحریم (اختیاری، به‌طور پیش‌فرض خاموش)
• رابط فارسی و انگلیسی با پشتیبانی کامل راست‌به‌چپ و تاریخ شمسی
• حالت روشن و تیره

دادهٔ صادقانه: وضعیت‌ها را نمی‌توان از بیرون ایران کاملاً تأیید کرد. فقط مواردی «تأییدشده» هستند که منبع دست‌اول دارند، مثل شرایط استفاده یا فهرست کشورهای پشتیبانی‌شدهٔ خود ارائه‌دهنده. بقیه به‌وضوح «گزارش کاربران» برچسب خورده‌اند. پایگاه داده باز است، در CI اعتبارسنجی می‌شود و اصلاحات پذیرفته می‌شود.

حریم خصوصی: همهٔ جست‌وجوها روی دستگاه شما و با فهرستِ همراه افزونه انجام می‌شود. هیچ تاریخچهٔ مرور، آمار یا درخواست شبکه‌ای از افزونه خارج نمی‌شود.

متن‌باز (MIT): https://github.com/hoseininjast/sanctioned

---

## Chrome Web Store: privacy practices tab

**Single purpose:**
Show whether the current website is known to block or restrict users in Iran, and suggest alternatives.

**Permission justifications:**

- `tabs`: Needed to read the active tab's URL so the toolbar icon and badge can show the status for that site, and update when the user switches tabs or navigates. The URL is compared locally against a bundled list and is never stored or transmitted.
- `storage`: Saves the user's settings (language, badge text, detector toggle) in local storage, and a per-tab "block page detected" flag in session storage.
- `scripting`: Registers the optional block-page detector content script, only after the user turns it on in Settings.
- Host permission `<all_urls>` (optional): Requested at runtime only when the user enables "Detect block pages", so the detector can read page text locally. It is removed when the feature is turned off.

**Remote code:** No, I am not using remote code.

**Data usage:** The extension does not collect or transmit any user data. Check none of the data categories. Certify all three statements (no selling, no unrelated use, no creditworthiness use).

---

## Firefox AMO

- **Summary:** use the English short description above.
- **Data collection:** none (`data_collection_permissions.required: ["none"]` is set in the manifest).
- **Notes for reviewers:**

  > The extension is built with Vite from TypeScript sources. Source code: `sanctioned-<version>-source.zip` (or https://github.com/hoseininjast/sanctioned).
  > Build: Node 20+, `npm ci && npm run build:firefox`. The output in `dist/firefox` matches the submitted package.
  > Third-party library: `tldts` (MIT), bundled unmodified, for public-suffix-aware domain matching.
  > The extension makes no network requests. The optional `<all_urls>` permission is requested only when the user enables the block-page detector in Settings.
