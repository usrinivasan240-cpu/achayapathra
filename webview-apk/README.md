# Achayapathra Dashboard APK

A thin Android WebView shell that opens the deployed Achayapathra dashboard
(`https://achayapathra.vercel.app`) as a native app.

## Why this exists

The Flutter app (`lib/`, `android/` at repo root) requires `dart.exe`, which is
blocked on the build machine by Smart App Control. This shell needs only Java +
Android SDK, so it builds locally.

## Build

```powershell
$env:JAVA_HOME = "D:\toolchains\jdk17\jdk-17.0.21.1+2"
D:\toolchains\gradle-8.9\bin\gradle.bat assembleDebug --no-daemon
```

Output: `app/build/outputs/apk/debug/app-debug.apk`

## Install on a phone

- USB + adb: `adb install app\build\outputs\apk\debug\app-debug.apk`
- Or copy the APK to the phone and open it (enable "install unknown apps").

## Change the URL

Edit `APP_URL` in
`app/src/main/java/com/achayapathra/dashboard/MainActivity.java`
