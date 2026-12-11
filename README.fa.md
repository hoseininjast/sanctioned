<div dir="rtl">

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.png">
    <img src="assets/logo-light.png" alt="Sanctioned?" width="420">
  </picture>
</p>

<p align="center">
  <b>افزونهٔ مرورگری که نشان می‌دهد سایتِ فعلی کاربران ایران را مسدود یا محدود می‌کند یا نه، و جایگزین پیشنهاد می‌دهد.</b><br>
  جست‌وجوی آفلاین، بدون ردیابی، با داده‌های باز.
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
  <a href="#صداقت-در-داده‌ها"><img src="https://img.shields.io/badge/verified-44-16a34a" alt="44 verified"></a>
  <img src="https://img.shields.io/badge/analytics-none-success" alt="No analytics">
  <img src="https://img.shields.io/badge/remote%20calls-none-success" alt="No remote calls">
  <img src="https://img.shields.io/badge/i18n-English%20%7C%20%D9%81%D8%A7%D8%B1%D8%B3%DB%8C-8b5cf6" alt="English | فارسی">
  <a href="CONTRIBUTING.md"><img src="https://img.shields.io/badge/PRs-welcome-brightgreen" alt="PRs welcome"></a>
</p>

<p align="center">
  <a href="README.md">English</a> · <b>فارسی</b>
</p>

<p align="center">
  <img src="assets/screenshots/store-2-rtl-fa.png" alt="پنجرهٔ افزونه به فارسی که JetBrains را برای ایران مسدود نشان می‌دهد" width="820">
</p>

## چرا؟

توسعه‌دهنده‌های ایرانی ساعت‌ها وقت روی سایت‌هایی می‌گذارند که بی‌صدا کار نمی‌کنند: خطای `403` موقع `docker pull`، ثبت‌نامی که هیچ‌وقت تمام نمی‌شود، یا حساب ابری که بعد از یک ماه بسته می‌شود. **Sanctioned?** قبل از اینکه وقت بگذارید خبرتان می‌کند. دامنهٔ زبانهٔ فعلی را با فهرستِ همراه افزونه مقایسه می‌کند، آیکون نوار ابزار را رنگی می‌کند و جایگزین پیشنهاد می‌دهد.

## امکانات

- **نشان رنگی برای هر زبانه**. آیکون و نشان، وضعیت دامنهٔ فعلی را نشان می‌دهند:

  | | وضعیت | معنی |
  |---|---|---|
  | 🟢 | **کار می‌کند** | گزارش شده که از ایران بدون راهکار جانبی کار می‌کند. |
  | 🟠 | **محدودیت جزئی** | برخی امکانات، سرویس‌های جانبی یا انواع حساب محدود است. |
  | 🔴 | **برای ایران مسدود** | ارائه‌دهنده کاربران ایران را مسدود می‌کند یا حسابشان را می‌بندد (تحریم / کنترل صادرات). |
  | 🟣 | **نیاز به VPN** | *داخل* ایران فیلتر است و معمولاً فقط با VPN باز می‌شود. |
  | ⚪ | **نامشخص** | در پایگاه داده نیست یا هنوز اطلاعات قابل اتکایی ندارد. |

- **پنجرهٔ افزونه** که وضعیت، میزان اطمینان (تأییدشده / گزارش کاربران)، تاریخ آخرین بازبینی، لینک منبع و جایگزین‌ها را نشان می‌دهد.
- **دکمهٔ «گزارش وضعیت نادرست»** که یک issue از پیش پرشده در GitHub باز می‌کند. خودتان آن را بررسی و ارسال می‌کنید. فقط نام دامنه در آن قرار می‌گیرد، نه آدرس کامل صفحه.
- **تشخیص صفحه‌های مسدودسازی** (اختیاری و به‌طور پیش‌فرض خاموش). صفحه‌هایی مثل «در کشور شما در دسترس نیست» یا پیام‌های تحریم را تشخیص می‌دهد و پیشنهاد گزارش می‌دهد. فقط روی دستگاه شما اجرا می‌شود.
- **رابط فارسی و انگلیسی** با چیدمان کامل راست‌به‌چپ و تاریخ شمسی. زبان از مرورگر گرفته می‌شود یا در تنظیمات انتخاب می‌کنید.
- **حالت روشن و تیره.**
- **تطبیق زیردامنه با رعایت پسوندهای عمومی (Public Suffix)**. `console.cloud.google.com` با `cloud.google.com` تطبیق می‌خورد، ولی `someone.github.io` وضعیت `github.io` را به ارث **نمی‌برد** و هیچ‌چیز روی `co.uk` تطبیق نمی‌خورد.

## تصاویر

| نسخهٔ انگلیسی | منبع تأییدشده (حالت تیره) |
|---|---|
| <img src="assets/screenshots/store-1-blocked-en.png" alt="Docker Hub مسدود"> | <img src="assets/screenshots/store-3-verified-en.png" alt="GitHub با منبع تأییدشده"> |
| **تشخیص صفحهٔ مسدودسازی (اختیاری)** | **تنظیمات** |
| <img src="assets/screenshots/store-4-detector-en.png" alt="تشخیص صفحهٔ مسدودسازی"> | <img src="assets/screenshots/store-5-options-en.png" alt="صفحهٔ تنظیمات"> |

<details>
<summary>فقط پنجرهٔ افزونه</summary>

<p>
  <img src="assets/screenshots/popup-fa.png" alt="پنجره (فارسی)" width="270">
  <img src="assets/screenshots/popup-en.png" alt="پنجره (انگلیسی)" width="270">
  <img src="assets/screenshots/popup-dark-en.png" alt="پنجره (تیره)" width="270">
</p>
</details>

## صداقت در داده‌ها

> [!IMPORTANT]
> **وضعیت‌ها را نمی‌توان از بیرون ایران کاملاً تأیید کرد.** دسترسی مدام تغییر می‌کند، بین اپراتورها فرق دارد و ممکن است به نوع حساب بستگی داشته باشد. هر وضعیت را یک سرنخ بدانید، نه تضمین.

هر مورد در [`data/services.json`](data/services.json) یک فیلد `confidence` دارد:

- **`verified` (تأییدشده)**: `source` یک منبع *دست‌اول* است که نام ایران را آورده است: شرایط استفاده، صفحهٔ راهنما، صفحهٔ انطباق یا فهرست رسمی کشورهای پشتیبانی‌شدهٔ خودِ ارائه‌دهنده. در حال حاضر **۴۴ مورد از ۱۰۲۳** این شرط را دارند؛ از جمله OpenAI، Anthropic، Gemini، GitHub، GitLab، Azure، Heroku، Stripe، Wise، Shopify، Zoom، Discord، JetBrains، Unity، DeepL، ElevenLabs، CircleCI، Fastly و Google Ads/AdSense/AdMob/Maps.
- **`community-reported` (گزارش کاربران)**: بقیهٔ موارد. `source` یا به فهرست گروهی‌ای که گزارش از آن آمده اشاره می‌کند، یا به صفحهٔ شرایطی که نام ایران را *نیاورده*، یا خالی (`null`) است. پنجرهٔ افزونه این موارد را به‌وضوح برچسب می‌زند.

`lastChecked` تاریخی است که یک نگه‌دارنده آخرین بار آن مورد را **بازبینی** کرده است، نه تاریخ آزمایش از داخل ایران.

دادهٔ اولیه (آذر ۱۴۰۵) از این منابع جمع‌آوری شده است:

- شرایط استفاده، صفحه‌های راهنما و فهرست کشورهای پشتیبانی‌شدهٔ خود ارائه‌دهنده‌ها (همهٔ موارد `verified`).
- [فهرست گروهی alibo از سایت‌هایی که IP ایران را مسدود می‌کنند](https://gist.github.com/alibo/dfd7c258bcc44a0e8c9f7c5bfd3bd2c3) (آخرین به‌روزرسانی ۲۰۲۰، به‌علاوهٔ نظرهای بعدی).
- [alimttth/iran-domains-sanction](https://github.com/alimttth/iran-domains-sanction) (فهرست دامنه‌های مسدودشده به‌دلیل تحریم).
- فهرست عمومی سایت‌های [بگذر](https://begzar.ir/)، سرویس DNS ضدتحریم ایرانی.
- [freedomofdevelopers/fod](https://github.com/freedomofdevelopers/fod) (دامنه‌هایی که یک پروکسی رایگان ضدتحریم برای توسعه‌دهنده‌ها عبور می‌دهد؛ آخرین به‌روزرسانی ۲۰۲۴).
- [armanlife/iran-sanctioned-domains](https://github.com/armanlife/iran-sanctioned-domains) (دامنه‌های غیرقابل‌دسترس به‌دلیل تحریم؛ به‌روز در ۲۰۲۶) و [armanlife/iran-blocked-domains](https://github.com/armanlife/iran-blocked-domains) (دامنه‌های فیلترشده در داخل ایران؛ برای موارد **نیاز به VPN**).
- [MiravaOrg/Mirava](https://github.com/MiravaOrg/Mirava) و مستندات خود ارائه‌دهنده‌ها (رانفلر، هم‌روش، مبین‌هاست) برای آینه‌های ایرانی بسته‌ها و Docker که به‌عنوان جایگزین پیشنهاد می‌شوند.
- انجمن‌های پشتیبانی ارائه‌دهنده‌ها که کارمندانشان پاسخ داده‌اند (مثلاً Netlify).
- [ویکی‌پدیا: سانسور اینترنت در ایران](https://en.wikipedia.org/wiki/Internet_censorship_in_Iran) (برای موارد **نیاز به VPN**).

ابزار عمومی بررسی دامنهٔ [شکن](https://shecan.ir/) (آذر ۱۴۰۵) برای مقایسهٔ ۳۲ مورد استفاده شد؛ محدودیت تعداد درخواستش اجازهٔ مقایسهٔ کامل نداد. مواردی که شکن آن‌ها را فهرست کرده، در یادداشتشان این را می‌گویند. 403.online هنگام تحقیق باز نشد.

بیشتر فهرست (حدود ۸۳۰ مورد) از فهرست‌های گروهی بالا وارد شده و دست‌اول **نیست**. مواردی که فقط یک فهرست نامشان را آورده، این را در یادداشت می‌گویند. سریع‌ترین راه بهترکردنشان، اسکریپت تست شبکه در پایین است. دو اجرا از داخل ایران (مخابرات، ۱۹ و ۲۰ آذر ۱۴۰۵) اعمال شده است. اجرای دوم نقاط مستند ورود، API، رجیستری و دانلود (`checks`) را هم آزمود و نتیجه دستی بازبینی شد. امروز داده ۴۴۷ مورد مسدود، ۳۷۹ محدودیت جزئی، ۱۶۴ مورد کارکردن و ۳۳ مورد نیاز به VPN دارد؛ یادداشت هر مورد تست‌شده می‌گوید چه دیده شد.

جایگزین‌ها *پیشنهاد* هستند. اگر یادداشتشان چیز دیگری نگوید، وضعیت خودشان بررسی نشده است.

**هیچ موردی ساختگی نیست.** اگر موردی نادرست است، لطفاً [گزارش دهید](https://github.com/hoseininjast/sanctioned/issues/new?template=wrong-status.yml). ارزشمندترین مشارکت در این پروژه، گزارش دست‌اول از داخل ایران و لینک منبع دست‌اول است. راهنما در [CONTRIBUTING.md](CONTRIBUTING.md).

فهرست کامل در [docs/SERVICES.md](docs/SERVICES.md).

### تست از داخل ایران: اسکریپت بررسی شبکه

[`scripts/probe.py`](scripts/probe.py) همهٔ موارد تأییدنشده را از اینترنت خودتان بررسی می‌کند و یک فایل JSON می‌سازد که می‌توانید به یک issue پیوست کنید. فقط به Python 3.8 به بالا نیاز دارد و هیچ اطلاعاتی از شما جمع نمی‌کند، جز برچسب اختیاری شبکه که خودتان می‌نویسید.

DNS ضدتحریم (شکن، بگذر، 403 و…) را **خاموش** کنید. فیلترشکن می‌تواند روشن بماند:

- **حالت System Proxy** (v2rayN، Nekoray، Hiddify، V2Box و…): کاری لازم نیست. اسکریپت هیچ‌وقت از پروکسی استفاده نمی‌کند.
- **حالت TUN / VPN** (Clash، sing-box، TUN در v2rayN و…): اسکریپت ترافیکش را به‌جای تونل از کارت شبکهٔ واقعی می‌فرستد. روی مک و لینوکس کارت را خودش پیدا می‌کند؛ وگرنه `--interface en0` (مک)، `--interface wlan0` با `sudo` (لینوکس) یا `--source-ip <IP وای‌فای شما>` (ویندوز) را بدهید.

قبل از تست، بررسی می‌کند که YouTube، X و Instagram فیلتر باشند. اگر همه باز شوند، یعنی ترافیک هنوز از تونل می‌رود و به‌جای ثبت نتیجهٔ غلط، متوقف می‌شود.

بعد اجرا کنید:

```bash
python3 scripts/probe.py --isp "MCI mobile"
```

برای هر دامنه، DNS سیستم و پاسخ خام DNS از 1.1.1.1 و 8.8.8.8، یک درخواست HTTPS (کد وضعیت، عنوان صفحه، عبارت‌های شناخته‌شدهٔ مسدودسازی جغرافیایی) و یک درخواست HTTP ساده (برای تشخیص صفحهٔ فیلتر) ثبت می‌شود و نتیجه یکی از این‌هاست: `ok`، `geo_blocked`، `http_403`، `filtered`، `dns_blocked`، `https_interference`، `unreachable` یا `dns_fail`. با `--all` موارد تأییدشده هم بررسی می‌شوند و با `--domains file.txt` فهرست خودتان.

بسیاری از موارد یک آرایهٔ `checks` هم دارند: حداکثر پنج نقطهٔ مستند مثل صفحهٔ ورود، ثبت‌نام، API، دانلود، رجیستری یا مستندات. اسکریپت هر کدام را می‌آزماید و «قابل دسترس»، «مسدود» یا «نامشخص» علامت می‌زند: `401`/`404`/`405` یعنی نقطه پاسخ داده؛ `403`/`451`، صفحهٔ مسدودی جغرافیایی یا قطع اتصال یعنی مسدود؛ بررسی ربات و timeout نامشخص است. از این نتیجه‌ها یک پیشنهاد برای وضعیت سرویس ساخته می‌شود: همه قابل دسترس ← **کار می‌کند**، یکی از نقاط اصلی (ورود، API، رجیستری، دانلود) مسدود ← **مسدود**، ترکیبی ← **محدودیت جزئی**.

فایل JSON فقط نتیجه‌ها، برچسب اختیاری `isp_label` و `path_check` را دارد که نشان می‌دهد درخواست‌ها از اتصال واقعی شما بیرون رفته‌اند. **فایل را به issue گزارش وضعیت نادرست یا یک issue تازه پیوست کنید**؛ آن را در متن issue نچسبانید (بزرگ است). نگه‌دارنده‌ها آن را با [`scripts/apply-probe.py`](scripts/apply-probe.py) اعمال می‌کنند:

```bash
python3 scripts/apply-probe.py --dry-run probe-results-*.json   # مرور تفاوت‌ها
python3 scripts/apply-probe.py probe-results-*.json             # نوشتن در data/services.json
```

اسکریپت فایلی را که `path_check.direct` آن `true` نباشد رد می‌کند. به موارد `verified` دست نمی‌زند، دامنه را فقط وقتی حذف می‌کند که هر دو resolver عمومی NXDOMAIN بدهند، بخش `Iran test (…)` قبلی یادداشت را جایگزین می‌کند (نه اینکه چیزی به آن اضافه کند)، نتیجه‌های چند اپراتور را با هم ادغام می‌کند و یادداشت را زیر ۲۸۰ کاراکتر نگه می‌دارد. اجرای دوباره بی‌خطر است. تست‌های پایتون هم در CI اجرا می‌شوند:

```bash
python3 -m unittest discover -s scripts/tests
```

یک workflow ماهانهٔ جدا ([`.github/workflows/data-health.yml`](.github/workflows/data-health.yml)) همهٔ دامنه‌ها و آدرس‌های `source` را بررسی می‌کند. اگر دامنه‌ای دیگر resolve نشود یا منبعی `404`/`410` بدهد، یک issue باز یا به‌روز می‌کند و هیچ‌وقت داده را تغییر نمی‌دهد. دسترسی سرویس‌ها از روی runnerهای GitHub آزمایش نمی‌شود، چون IP آن‌ها نتیجهٔ بی‌معنی می‌دهد.

## حریم خصوصی

- **هیچ تاریخچهٔ مروری از دستگاه شما خارج نمی‌شود.** جست‌وجو با فهرستِ همراه افزونه انجام می‌شود.
- **بدون آمارگیری، بدون تله‌متری، بدون درخواست شبکه.** صفحه‌های افزونه با سیاست امنیتی `connect-src 'none'` ساخته می‌شوند و *نمی‌توانند* درخواست شبکه بفرستند.
- تنظیمات در `storage.local` ذخیره می‌شود، نه `storage.sync`. علامت تشخیص برای هر زبانه در `storage.session` می‌ماند که فقط در حافظه است و با بستن مرورگر پاک می‌شود.
- دکمه‌های «گزارش» یک صفحهٔ GitHub با **نام دامنه** باز می‌کنند. تا خودتان issue را ارسال نکنید، چیزی فرستاده نمی‌شود.

جزئیات در [PRIVACY.md](PRIVACY.md).

## مجوزها

| مجوز | چرا لازم است |
|---|---|
| `tabs` | برای خواندن آدرس زبانه‌ها تا نشان نوار ابزار برای هر سایت رنگی شود، حتی وقتی زبانه عوض می‌کنید. کروم آن را «خواندن تاریخچهٔ مرور» توصیف می‌کند. آدرس فقط در حافظه با فهرستِ همراه مقایسه می‌شود و هرگز ذخیره یا ارسال نمی‌شود. |
| `storage` | برای ذخیرهٔ محلی تنظیمات (زبان، متن نشان، روشن/خاموش بودن تشخیص) و به‌خاطر سپردن صفحهٔ مسدودسازیِ تشخیص‌داده‌شده برای زبانهٔ فعلی در طول همان نشست. |
| `scripting` | برای ثبت تشخیص‌دهندهٔ صفحه‌های مسدودسازی، **فقط** بعد از اینکه آن را روشن کنید. هنگام نصب هشداری نشان نمی‌دهد. |
| `<all_urls>` *(مجوز اختیاری)* | **فقط** وقتی «تشخیص صفحه‌های مسدودسازی» را در تنظیمات روشن کنید درخواست می‌شود، چون تشخیص‌دهنده باید متن صفحه را بخواند. با خاموش کردن تشخیص، این مجوز برداشته می‌شود. |

از مجوزهای `activeTab`، `webRequest`، `cookies`، `history` و `downloads` استفاده نمی‌شود.

## نصب

### از روی کد

</div>

```bash
git clone https://github.com/hoseininjast/sanctioned.git
cd sanctioned
npm ci
npm run build          # → dist/chrome و dist/firefox
```

<div dir="rtl">

- **کروم / اج / بریو:** `chrome://extensions` را باز کنید، *Developer mode* را روشن کنید، *Load unpacked* را بزنید و پوشهٔ `dist/chrome` را انتخاب کنید.
- **فایرفاکس ۱۲۸ به بالا:** `about:debugging#/runtime/this-firefox` را باز کنید، *Load Temporary Add-on…* را بزنید و فایل `dist/firefox/manifest.json` را انتخاب کنید.

### بستهٔ فروشگاه‌ها

</div>

```bash
npm run package        # → release/sanctioned-<version>-{chrome,firefox,source}.zip
```

<div dir="rtl">

متن معرفی فروشگاه‌ها در [`store/listing.md`](store/listing.md) است.

## توسعه

</div>

```bash
npm run check          # بررسی نوع + اعتبارسنجی داده + تست‌ها
npm test               # تست‌های تطبیق دامنه، جست‌وجو، تشخیص‌دهنده، لینک گزارش، ترجمه
npm run validate:data  # JSON Schema + قواعد اضافه برای data/services.json
npm run icons          # ساخت دوبارهٔ آیکون‌ها و لوگو (نیاز به Chrome و ImageMagick)
npm run screenshots    # ساخت دوبارهٔ تصاویر از پنجره و تنظیمات واقعی (نیاز به Chrome)
npm run docs:services  # ساخت دوبارهٔ docs/SERVICES.md
```

<div dir="rtl">

CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) فایل داده را اعتبارسنجی می‌کند، نوع‌ها را بررسی می‌کند، تست‌ها را اجرا می‌کند، هر دو نسخه را می‌سازد و بسته‌بندی می‌کند، `web-ext lint` را اجرا می‌کند و فایل‌های zip را به‌عنوان artifact بارگذاری می‌کند.

> **فورک می‌کنید؟** مخزن GitHub که لینک‌های گزارش به آن می‌روند در [`src/lib/config.ts`](src/lib/config.ts) (`REPO_SLUG`) تعریف شده است. همین نام در `homepage_url` مانیفست، نشان‌های بالا و `$id` اسکیما هم آمده است.

## مشارکت

مهم‌ترین مشارکت، اصلاح داده‌هاست و برای آن لازم نیست کد بنویسید. از [CONTRIBUTING.md](CONTRIBUTING.md) شروع کنید.

## مجوز

[MIT](LICENSE). داده‌های `data/services.json` هم تحت همین مجوز هستند.

<sub>این پروژه اطلاعات می‌دهد، نه مشاورهٔ حقوقی. هدفش دور زدن تحریم نیست؛ کمک می‌کند توسعه‌دهنده‌ها بدانند کجا ایستاده‌اند.</sub>

</div>
