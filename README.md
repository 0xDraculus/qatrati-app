# Qatrati

**Medication and eye drop reminders for Android and iOS**  
React Native · Expo SDK 52 · TypeScript · SQLite

Qatrati puts today's reminders, upcoming times and dose history in one place. The app supports right-to-left Arabic and left-to-right English. It schedules notifications on the device and keeps a local history that users can export as CSV or PDF.

[Development guide](qatrati-mobile-expo/README.md) · [Scheduling code](qatrati-mobile-expo/src/core/schedulingEngine.ts) · [Android workflow](.github/workflows/build-apk.yml)

## How reminders work

The scheduler keeps three kinds of instructions separate.

| Mode | What the app schedules |
| --- | --- |
| Fixed interval | Repeating times at a set interval, including overnight |
| Daily count | A set number of times each day, using the daily schedule |
| Waking hours | Times within a waking window, with checks for spacing conflicts |

Users can confirm their wake time manually. The optional sleep integration can suggest a time when the device supports it and the user grants permission. The app records actions such as taking, skipping or snoozing a reminder.

## Run an Android development build

Use Node.js 20, JDK 17 and an Android SDK with API 35 installed. Start an emulator or connect a development device. Native notification and health modules require a native build.

```sh
cd qatrati-mobile-expo
npm install --legacy-peer-deps
npm run typecheck
npm run android
```

For iOS, use a Mac with Xcode and run `npm run ios` from the same directory. See the [build guide](qatrati-mobile-expo/README.md) for Android APK options and the differences between local and CI builds.

## Try it with sample data

1. Open the dashboard and compare today's entries with the upcoming schedule.
2. Record an action on a sample reminder, then check its entry in **History**.
3. Switch languages in **Settings** and confirm that dates, labels and layout direction change.
4. Export a sample history and inspect the CSV or PDF before sharing it.

> **Development status**  
> Sample entries are for testing only. This project has no documented clinical validation. Notification timing depends on device permissions and operating system behavior. Keep personal health records and exports out of screenshots, commits and issue reports.
