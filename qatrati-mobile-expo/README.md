# Qatrati mobile development

[Project overview](../README.md) · [Package scripts](package.json) · [Native settings](app.json) · [EAS profiles](eas.json)

The mobile app uses React Native 0.76, Expo SDK 52 and TypeScript. Run the commands below from `qatrati-mobile-expo`. The native notification and health integrations require an Android or iOS build with those modules installed.

## Local setup

Install Node.js 20 and npm. For Android, use JDK 17 and Android SDK 35 with an emulator or connected device. The configured Android minimum is API 26. For iOS, use macOS, Xcode and CocoaPods. The configured deployment target is iOS 15.1.

```sh
npm install --legacy-peer-deps
npm run typecheck
```

Run `npm run android` or `npm run ios` to build the app for your platform. If you already installed a compatible development client, `npm start` launches Metro in development-client mode.

The `prebuild` script uses `--clean`. Save any manual native changes before running it because it regenerates the native directories.

## Choose an Android build

| Goal | Method | Output |
| --- | --- | --- |
| Check the app in CI | Open **Actions → Build Android APK (Qatrati) → Run workflow** | A successful run uploads the `qatrati-app-debug` artifact |
| Distribute a preview internally | With EAS CLI configured, run `eas login` and `npm run build:apk:eas` | APK from the `preview-apk` profile |
| Build locally | Run `build-apk.bat` on Windows or `bash build-apk.sh` on macOS or Linux | Gradle release output in `android/app/build/outputs/apk/release/` |

The [active workflow](../.github/workflows/build-apk.yml) runs an Android prebuild and sets Kotlin 1.9.25, minimum SDK 26 and the legacy architecture before `assembleDebug`. The standalone YAML file at the repository root is outside the workflow directory. The local scripts run a TypeScript check and `assembleRelease`. Verify signing separately before distributing a release.

## Code map

| Area | Responsibility |
| --- | --- |
| [index.js](index.js) | Registers the app, background notification actions and the queue refill task |
| [App.tsx](App.tsx) | Initializes SQLite, loads settings and sample data, and coordinates the five screens |
| [Scheduling engine](src/core/schedulingEngine.ts) | Generates daily slots, checks wake-time adjustments and builds the rolling queue |
| [Local database](src/db/database.ts) | Applies schema migrations, stores settings and history, and generates CSV and PDF exports |
| [Notification service](src/services/notificationService.ts) | Configures Notifee channels, categories, actions and background refresh |
| [Sleep estimation](src/services/sleepEstimationService.ts) | Requests optional sleep access through Health Connect or HealthKit and handles manual fallback |
| [Translations](src/i18n/translations.ts) | Supplies English and Arabic strings and formatting helpers |
| [Screens](src/screens/) | Dashboard, medication entry, schedule, history and settings |
| [Botanical artwork](src/components/BotanicalSvg.tsx) | Draws the interface ornaments and directional icons |

## Device checks

Use fictional records for each check. A successful package build only confirms compilation.

- Deny optional sleep access and verify that manual confirmation remains available.
- Review each timing mode in **Schedule** and inspect any spacing conflict before saving.
- Check notification actions in both the foreground and background. Reopen the app and verify the event in **History**.
- Test the layout in both languages, then examine CSV and PDF exports for dates, labels and text direction.

Keep real medication records, device logs, signing keys and exported reports outside the repository.
