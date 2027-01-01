# انتشار Persian Streams روی Cloudflare Workers (بدون Pages Functions)

## علت خطا
نسخه قبلی دارای پوشه `functions/api/` و فایل‌های `onRequestGet` / `onRequestPost` بود. این ساختار فقط برای Cloudflare Pages Functions است. روش Upload مستقیم/Static در داشبورد Pages از Functions پشتیبانی نمی‌کند و به همین علت پیام `Pages functions are not supported` ظاهر می‌شد.

## معماری اصلاح‌شده
این نسخه دیگر پوشه `functions/` ندارد. تمام فایل‌های عمومی داخل `public/` هستند و `worker.js` تنها Entry Point برنامه است. Worker مسیرهای API را مدیریت می‌کند و بقیه درخواست‌ها را به Static Assets تحویل می‌دهد:

- `GET /api/tmdb?path=...`
- `GET /api/tmdb-reviews?type=movie|tv&id=...&page=...`
- سایر مسیرها: فایل‌های استاتیک از `public/`

هیچ `_worker.js` مخصوص Pages یا `_routes.json` لازم نیست؛ فایل Worker اصلی `worker.js` است و با Wrangler منتشر می‌شود.

## انتشار پیشنهادی (Cloudflare Workers)
این ZIP را از حالت فشرده خارج کن و در ریشه پروژه دستورات زیر را اجرا کن:

```bash
npm install
npx wrangler login
npx wrangler deploy
```

در داشبورد Cloudflare می‌توانی Worker را هم از مسیر Workers & Pages مشاهده کنی. از گزینه Upload assets در پروژه Pages استفاده نکن؛ این پروژه یک Worker با Static Assets است.

## Secrets
مقادیر حساس را با دستورهای زیر ثبت کن؛ هرگز آن‌ها را در `public/` یا فایل HTML قرار نده:

```bash
npx wrangler secret put TMDB_API_READ_TOKEN
```


## ترجمه نقدها

ترجمه نقدها مستقیماً در مرورگر با تابع مشترک `translateFa()` و تشخیص خودکار زبان مبدأ در Google Translate انجام می‌شود؛ سایر ترجمه‌های انگلیسی سایت نیز همچنان از همان تابع و fallback فعلی MyMemory استفاده می‌کنند. ترجمه هر نقد با کلید مستقل مبتنی بر شناسه، URL، زمان ویرایش و متن اصلی در `localStorage` همان کاربر ذخیره می‌شود. برای ترجمه هیچ Secret، ذخیره‌ساز سمت سرور یا دیتابیس خارجی لازم نیست.

## تنظیمات
- Build command: لازم نیست (Wrangler مستقیم Worker و Assets را منتشر می‌کند).
- Output directory: در تنظیمات Pages معنا ندارد؛ دایرکتوری Assets در `wrangler.jsonc` برابر `./public` است.
- Entry point: `./worker.js`.
- هیچ dependency مربوط به Pages Functions استفاده نشده است.

## تست محلی
```bash
npm install
npx wrangler dev
```

برای تست API باید Secrets را در محیط محلی با فایل `.dev.vars` (که نباید commit یا منتشر شود) تنظیم کنی. نمونه:

```dotenv
TMDB_API_READ_TOKEN=...
```

در محیط واقعی از `wrangler secret put` برای ثبت توکن TMDB استفاده کن. هیچ Secret یا Binding دیگری برای ترجمه نقدها لازم نیست.
