# راهنمای ساخت فایل اجرایی پرتبل (`.exe`) و راه‌اندازی آپدیت بی‌صدا از گیت‌هاب — نرم‌افزار هنگام (Hengam)

این راهنما مراحل دقیق تبدیل پروژه «هنگام» به فایل اجرایی پرتبل ویندوز (`Hengam-Portable-x.y.z.exe`) و فعال‌سازی مکانیزم بررسی و به‌روزرسانی بی‌صدا از طریق **GitHub Releases** را توضیح می‌دهد.

---

## ۱. پیش‌نیازها روی سیستم ویندوز

1. **Node.js 20+** نصب شده باشد.
2. پوشه پروژه را در سیستم خود باز کنید و وابستگی‌های اصلی را نصب کنید:
   ```bash
   npm install
   ```
3. برای ساخت خروجی دسکتاپ ویندوز، بسته‌های `electron` و `electron-builder` را به‌عنوان `devDependencies` نصب کنید:
   ```bash
   npm install -D electron electron-builder
   ```
4. در فایل `package.json`:
   - فیلد `"main": "electron/main.cjs"` را اضافه کنید.
   - اسکریپت ساخت پرتبل را به بخش `"scripts"` اضافه کنید:
     ```json
     "build:exe": "npm run build && electron-builder --config electron-builder.json"
     ```

---

## ۲. ساخت فایل اجرایی پرتبل (`.exe`)

دستور زیر را اجرا کنید:
```bash
npm run build:exe
```

پس از اتمام بیلد، فایل اجرایی نهایی در مسیر زیر ساخته می‌شود:
```text
release/Hengam-Portable-1.0.0.exe
```

### ویژگی ذخیره‌سازی پرتبل:
- هنگام اجرای `Hengam-Portable-*.exe` روی هر ویندوزی، متغیر `PORTABLE_EXECUTABLE_DIR` توسط `electron/main.cjs` خوانده می‌شود و تمام رویدادها، یادداشت‌ها و تنظیمات در پوشه `hengam-data/hengam-state.json` در کنار فایل `.exe` ذخیره می‌شوند.
- فونت‌های `Vazirmatn`، `Plus Jakarta Sans` و `JetBrains Mono` به‌صورت کامل داخل باندل `dist/` تعبیه شده‌اند و بدون نیاز به نصب قبلی فونت یا اینترنت درست نمایش داده می‌شوند.

---

## ۳. محاسبه SHA-256 و تنظیم `latest.json` برای آپدیت بی‌صدا

برای هر نسخه جدید (مثلاً `1.1.0`):

1. شماره نسخه را در `package.json` (`"version": "1.1.0"`) و `src/services/updater.ts` (`APP_VERSION = '1.1.0'`) به‌روز کنید.
2. خروجی جدید را بسازید:
   ```bash
   npm run build:exe
   ```
3. در PowerShell ویندوز، هش SHA-256 فایل جدید را استخراج کنید:
   ```powershell
   Get-FileHash .\release\Hengam-Portable-1.1.0.exe -Algorithm SHA256
   ```
4. فایل `latest.json` در ریشه مخزن گیت‌هاب را به‌روز کنید:
   ```json
   {
     "version": "1.1.0",
     "releaseDate": "2026-12-15",
     "downloadUrl": "https://github.com/YOUR_USERNAME/YOUR_REPO/releases/download/v1.1.0/Hengam-Portable-1.1.0.exe",
     "sha256": "هش_استخراج_شده_با_حروف_کوچک",
     "notesFa": "• خلاصه تغییرات نسخه جدید به فارسی",
     "notesEn": "• Summary of changes in English"
   }
   ```

---

## ۴. انتشار در GitHub Releases

1. در مخزن گیت‌هاب خود به بخش **Releases → Draft a new release** بروید.
2. تگ نسخه (مثلاً `v1.1.0`) را بسازید.
3. فایل `Hengam-Portable-1.1.0.exe` را در بخش فایل‌های ضمیمه (Assets) آپلود و منتشر کنید.
4. تغییرات فایل `latest.json` را روی شاخه `main` کامیت و پوش کنید.
5. در تنظیمات برنامه هنگام (بخش **به‌روزرسانی گیت‌هاب**)، نام مخزن را در قالب `YOUR_USERNAME/YOUR_REPO` وارد کنید.

### نحوه عملکرد آپدیت بی‌صدا:
- برنامه در پس‌زمینه (بدون پنجره مزاحم) فایل `latest.json` را بررسی می‌کند.
- در صورت وجود نسخه جدید، فایل `.exe` جدید در پوشه موقت دانلود و با `sha256` اعتبارسنجی می‌شود.
- اعلان محو شونده و شیک «به‌روزرسانی انجام شد» همراه با دکمه «مشاهده تغییرات» نمایش داده می‌شود و هنگام خروج، جایگزینی فایل `.exe` به‌صورت خودکار انجام می‌گردد.
- در صورت نبود اینترنت یا خطای شبکه، هیچ پیام آزاردهنده‌ای نمایش داده نمی‌شود و برنامه با داده‌های محلی به کار خود ادامه می‌دهد.
