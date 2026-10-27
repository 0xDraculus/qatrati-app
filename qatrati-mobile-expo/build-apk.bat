@echo off
echo ======================================================
echo   Qatrati (قطرتي وجرعتي) — Local Android APK Builder
echo ======================================================

echo [1/4] Installing npm packages...
call npm install --legacy-peer-deps
if %errorlevel% neq 0 exit /b %errorlevel%

echo [2/4] Running TypeScript check...
call npx tsc --noEmit
if %errorlevel% neq 0 exit /b %errorlevel%

echo [3/4] Generating native Android directory via Expo Prebuild...
call npx expo prebuild --platform android
if %errorlevel% neq 0 exit /b %errorlevel%

echo [4/4] Building installable APK via Gradle...
cd android
call gradlew.bat assembleRelease
if %errorlevel% neq 0 exit /b %errorlevel%

echo.
echo [SUCCESS] APK Built Successfully!
echo Output file: android\app\build\outputs\apk\release\app-release.apk
pause
