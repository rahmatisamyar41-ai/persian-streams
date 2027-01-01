# Persian Streams — راهنمای آپلود و انتشار با گوشی اندروید

این پروژه یک **Cloudflare Worker به‌همراه Static Assets** است؛ پروژه Cloudflare Pages نیست و از Pages Functions استفاده نمی‌کند. فایل‌های پروژه در ریشه مخزن GitHub قرار می‌گیرند و فقط فایل‌های سایت داخل `public/` نگهداری می‌شوند.

## ساختار فایل‌ها

```text
/                         ← ریشه مخزن GitHub
├── worker.js              ← ورودی Cloudflare Worker
├── wrangler.jsonc         ← تنظیمات Wrangler و مسیر Assets
├── package.json           ← نسخه Wrangler و فرمان‌های Deploy
├── README-WORKERS-DEPLOY.md
├── .gitignore
└── public/                ← فایل‌های عمومی سایت
    ├── index.html
    ├── sw.js
    ├── manifest.webmanifest
    ├── logo.png
    ├── icon-192.png
    ├── icon-512.png
    ├── icon-maskable-512.png
    ├── _headers
    └── logos/              ← لوگوهای IMDb، TMDB، RT و Metacritic
```

**مهم:** هنگام آپلود در GitHub، خود فایل‌ها و پوشه‌های بالا را در ریشه Repository قرار بده؛ پوشه‌ی اضافه‌ای مثل `persian-streams-v7/` نساز. پوشه‌ی `public/` باید حفظ شود، چون `wrangler.jsonc` فایل‌های استاتیک را از آن منتشر می‌کند.

## مرحله ۱ — آماده‌سازی با گوشی اندروید

1. فایل ZIP پروژه را در گوشی ذخیره و با Files یا یک برنامه مدیریت فایل مثل ZArchiver استخراج کن.
2. وارد پوشه استخراج‌شده شو. باید مستقیماً `worker.js`، `wrangler.jsonc`، `package.json` و پوشه `public` را ببینی.
3. اگر ZIP یک پوشه‌ی مادر اضافی دارد، وارد آن شو و محتویات داخلش را برای GitHub انتخاب کن؛ پوشه مادر را آپلود نکن.
4. هیچ کلید API یا فایل `.dev.vars` را داخل Repository عمومی قرار نده.

## مرحله ۲ — ساخت Repository در GitHub با مرورگر گوشی

1. در Chrome به [github.com/new](https://github.com/new) برو و وارد حساب GitHub شو.
2. یک نام مانند `persian-streams` انتخاب کن و Repository را بساز. برای مخزن عمومی یا خصوصی هر دو روش قابل استفاده است؛ اگر نمی‌خواهی کد عمومی باشد، Private را انتخاب کن.
3. Repository را باز کن و از **Add file → Upload files** استفاده کن..
4. فایل‌های ریشه (`worker.js`، `wrangler.jsonc`، `package.json`، `.gitignore` و این راهنما) را در ریشه مخزن بارگذاری کن.
5. محتوای پوشه `public/` را با همان ساختار بارگذاری کن؛ پوشه‌های `public/` و `public/logos/` باید حفظ شوند. در Chrome در صورت نیاز گزینه **Desktop site** را فعال کن تا ابزار آپلود کامل نمایش داده شود. اگر انتخاب پوشه در فایل‌انتخاب‌گر گوشی در دسترس نبود، فایل‌ها را در چند نوبت آپلود کن و برای نگهداری مسیرها از مسیرهای دارای `/` در GitHub استفاده کن.
6. پایین صفحه **Commit changes** را بزن و تغییرات را روی شاخه `main` ثبت کن.
7. پس از Commit، در صفحه اصلی Repository بررسی کن که `worker.js` و `wrangler.jsonc` کنار پوشه `public/` باشند، نه داخل یک پوشه مادر.

## مرحله ۳ — اتصال Repository به Cloudflare Workers Builds

1. وارد [داشبورد Cloudflare](https://dash.cloudflare.com/) شو.
2. به **Workers & Pages** برو و **Create application** را انتخاب کن.
3. گزینه **Workers** و سپس اتصال به GitHub / **Import a repository** را انتخاب کن. اگر قبلاً Worker ساخته‌ای، آن را باز کن و از **Settings → Builds → Connect** استفاده کن.
4. دسترسی GitHub را تأیید و Repository و شاخه `main` را انتخاب کن.
5. تنظیمات Build را این‌طور قرار بده:
   - **Root directory:** خالی یا `/` (ریشه Repository)
   - **Build command:** خالی؛ این پروژه مرحله Build جداگانه ندارد
   - **Deploy command:** `npx wrangler deploy`
   - **Preview command:** مقدار پیش‌فرض Cloudflare یا `npx wrangler preview`؛ این فرمان فقط برای Preview شاخه‌های غیرتولیدی است
6. نام Worker در داشبورد باید با مقدار `name` در `wrangler.jsonc` یعنی `persian-streams` یکسان باشد.
7. Save and Deploy را بزن. بعد از هر Commit روی شاخه production، Workers Builds به‌صورت خودکار Deploy می‌کند.

Cloudflare در Workers Builds از تنظیمات Build و Deploy جداگانه استفاده می‌کند. در این پروژه Build command لازم نیست و فرمان Deploy همان `npx wrangler deploy` است. مستندات: [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/) و [Build configuration](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/).

## مرحله ۴ — تنظیم Secret برای TMDB

1. در Cloudflare داشبورد، Worker `persian-streams` را باز کن.
2. به **Settings → Variables and Secrets** برو.
3. یک Secret با نام `TMDB_API_READ_TOKEN` اضافه کن و مقدار Read Access Token را از حساب TMDB خودت در آن قرار بده.
4. Save کن و در صورت درخواست Cloudflare، یک Deploy جدید انجام بده.

این مقدار باید به‌عنوان **Runtime Secret** روی خود Worker ثبت شود، نه Build variable در Workers Builds و نه در فایل‌های GitHub. اگر از CLI استفاده می‌کنی: `npx wrangler secret put TMDB_API_READ_TOKEN`.

## مرحله ۵ — بررسی انتشار

- صفحه اصلی Worker با آدرس `workers.dev` باز شود.
- مسیرهای عمومی مثل `index.html`، `logo.png` و `logos/tmdb.png` بارگذاری شوند.
- درخواست‌های TMDB از مسیر `/api/tmdb?path=...` عبور کنند.
- در صورت تنظیم نبودن Secret، API پاسخ `tmdb_not_configured` می‌دهد؛ پس از ثبت Secret باید اطلاعات TMDB دریافت شود.
- Service Worker از `public/sw.js` ثبت می‌شود.

## اجرای محلی (اختیاری)

این مرحله برای انتشار از GitHub و Workers Builds ضروری نیست. در کامپیوتر یا محیط Node.js می‌توان اجرا کرد:

```bash
npm install
npx wrangler dev
```

برای Deploy دستی:

```bash
npx wrangler login
npx wrangler deploy
```

## نکات مهم

- از Upload مستقیم به Cloudflare Pages استفاده نکن؛ مقصد انتشار **Cloudflare Workers** است.
- پوشه `functions/`، فایل‌های `_worker.js` و `_routes.json` برای این معماری لازم نیستند.
- `wrangler.jsonc` منبع اصلی تنظیمات Worker است و مسیر Static Assets آن `./public` است.
- API Token مربوط به TMDB را در GitHub یا JavaScript قرار نده.
- برای تغییرات سایت، فایل‌ها را در GitHub Commit کن؛ Workers Builds پس از Commit جدید Deploy را انجام می‌دهد.
