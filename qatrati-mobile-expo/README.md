# Qatrati (قطرتي وجرعتي) — Installable React Native (Expo Development Build) Mobile App

Vintage Botanical Chalkboard bilingual (Arabic RTL / English LTR) mobile medication & eye drops reminder app for **Android** and **iOS**.

## 1. Complete Project Structure (Audited v1.1.0)
- `index.js`: Root entry point registering `notifee.onBackgroundEvent` (headless lock-screen notification actions when the app is closed) and `registerBackgroundQueueRefillTask()`.
- `App.tsx`: Full application shell, SQLite initialization, instant RTL/LTR layout direction switching, foreground notification listener, AppState wake-up estimator, 5-screen bottom tab navigator, and consent/confirmation modals.
- `tsconfig.json` & `babel.config.js`: Expo SDK 52 TypeScript and Babel configurations.
- `app.json` & `eas.json`: Native Android (`minSdkVersion: 26`, `POST_NOTIFICATIONS`, `SCHEDULE_EXACT_ALARM`, `USE_EXACT_ALARM`, `RECEIVE_BOOT_COMPLETED`, `READ_SLEEP`) and iOS (`UIBackgroundModes`, `NSHealthShareUsageDescription`) build configs.
- `.github/workflows/build-android-apk.yml`, `build-apk.sh`, `build-apk.bat`: Automated cloud and local `.apk` build scripts.
- `src/core/schedulingEngine.ts`: Clinical scheduling engine strictly distinguishing `fixed_interval` (full 24-hour cycle including sleep), `daily_count` (never auto-converted to every 6 hours), and `waking_hours` (wake-time adaptive with minimum interval conflict checks).
- `src/db/database.ts`: Singleton `expo-sqlite` connection manager with 3-step `PRAGMA user_version` migrations, full CRUD operations, CSV export (`expo-file-system` + `expo-sharing`), and PDF report export (`expo-print` + `expo-sharing`).
- `src/services/notificationService.ts`: Android & iOS local notification channels/categories (`@notifee/react-native`), rolling 60-slot notification queue (respecting the iOS 64 `UNNotificationRequest` limit), `SCHEDULE_EXACT_ALARM` / Doze handling, and headless SQLite recording.
- `src/services/sleepEstimationService.ts`: Optional (off by default) sleep estimation via Android **Health Connect** (`SleepSession`, supporting shared Samsung Health data) and iOS **Apple HealthKit** (`SleepAnalysis`), falling back to manual wake-up confirmation.
- `src/i18n/translations.ts`: Complete Arabic (`ar`) and English (`en`) translation dictionaries and localized date/time/number formatters.
- `src/components/BotanicalSvg.tsx`: Vintage Botanical Chalkboard inline SVG corner ornaments, lace doily motifs, and directional icons using `react-native-svg`.
- `src/screens/`:
  - `DashboardScreen.tsx`: Today's Dashboard, wake-up confirmation prompt, and dose cards.
  - `AddMedicineScreen.tsx`: Add Medicine / Eye Drops form with 3-mode timing taxonomy.
  - `ScheduleScreen.tsx`: Upcoming Schedule, fixed vs. adaptive badges, and wake-up/conflict simulator.
  - `HistoryScreen.tsx`: Dose & Notification History with CSV and PDF export.
  - `SettingsScreen.tsx`: Language switcher, SQLite privacy, Health Connect consent, notification queue sync, and Delete All Data.

## 2. Quick Start (Development Build)
```bash
npm install --legacy-peer-deps
npx tsc --noEmit
npx expo prebuild --clean
npx expo run:android   # or npx expo run:ios
```

## 3. طريقة استخراج ملف التثبيت المباشر (`.apk`) لأجهزة أندرويد (3 طرق جاهزة)

تم تضمين ملفات البناء التلقائي (`eas.json`، `.github/workflows/build-android-apk.yml`، `build-apk.sh`، و`build-apk.bat`) داخل المشروع:

### الطريقة الأولى: عبر GitHub Actions مجاناً (بدون تثبيت أي برامج على جهازك)
1. ارفع ملفات هذا المشروع إلى مستودع (Repository) على حسابك في GitHub.
2. افتح تبويب **Actions** ثم اختر **Build Android APK (Qatrati)** واضغط **Run workflow**.
3. سيقوم الخادم بتثبيت الحزم وفحص كود TypeScript وبناء ملف `qatrati-release-apk` لتنزيله مباشرة.

### الطريقة الثانية: عبر Expo EAS Cloud
```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview-apk
```

### الطريقة الثالثة: البناء المحلي عبر Gradle
شغّل `build-apk.bat` (على ويندوز) أو `./build-apk.sh` (على ماك/لينكس) لتوليد الملف في:
`android/app/build/outputs/apk/release/app-release.apk`
