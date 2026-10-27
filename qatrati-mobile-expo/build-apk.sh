#!/usr/bin/env bash
set -e

echo "======================================================"
echo "  Qatrati (قطرتي وجرعتي) — Local Android APK Builder"
echo "======================================================"

echo "[1/4] Installing npm packages..."
npm install --legacy-peer-deps

echo "[2/4] Running TypeScript check..."
npx tsc --noEmit

echo "[3/4] Generating native Android directory via Expo Prebuild..."
npx expo prebuild --platform android

echo "[4/4] Building installable APK via Gradle..."
cd android
chmod +x gradlew
./gradlew assembleRelease

echo ""
echo "✅ APK Built Successfully!"
echo "👉 Output file: android/app/build/outputs/apk/release/app-release.apk"
