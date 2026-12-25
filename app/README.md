# The Hi8ctane apps: iPhone and Android

The site (`../site`), bundled, in a native shell (Capacitor 8). One code for hi8ctane.com and both apps, so a fix ships to
all three; the native parts are what makes it an app: notifications, sharing, the location check for spot reports, links
that open the app and, later, the widget.

## Test builds: no keys, no store account
GitHub > Actions > "Phone apps, test build". Runs by itself when `app/` changes on a pull request. It gives
- `android-test-app`: a file (.apk) you can put on an Android phone,
- `android-pictures` and `iphone-pictures`: both apps on a simulator, screen by screen.
Test builds read the live crews but are not counted as visitors.

## iPhone: TestFlight and the App Store
GitHub > Actions > "iPhone app" > Run workflow. Four secrets first, pasted by the founder (never through chat):
`APPLE_TEAM_ID`, `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8`. See the top of `.github/workflows/ios.yml`.

## Android: Google Play
GitHub > Actions > "Android app" > Run workflow. It makes the signed file (.aab) for Play Console. Secrets first:
`ANDROID_KEYSTORE_B64`, `ANDROID_KEYSTORE_PASS` and, for notifications, `GOOGLE_SERVICES_JSON`. The upload key, once, on your computer:

    keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 4096 -validity 10000
    base64 -i upload.jks | tr -d '\n'      # paste this in ANDROID_KEYSTORE_B64

Keep `upload.jks` and its password somewhere safe. Let Google hold the app's own key (Play App Signing): then a lost
upload key can be replaced.

## Notifications (0031 and 0041)
Until the store's key is in Supabase > Edge Functions > Secrets, that phone's messages wait; nothing else changes.
- iPhone: `APNS_KEY_P8`, `APNS_KEY_ID`, `APPLE_TEAM_ID`, `APNS_TOPIC` = `com.hi8ctane.app`. With buttons on the message.
- Android: `FCM_SERVICE_ACCOUNT` (Firebase > Project settings > Service accounts, the whole JSON). A tap opens the crew; no buttons yet.
- Test, with a local Apple and Google: `node test/unit/app_push_test.mjs` (38 checks).

## What the stores ask for, and where it is
- Delete your account in the app: Me > DELETE MY ACCOUNT, and hi8ctane.com/delete (0041).
- Block and report riders: WHO'S GOING > BLOCK OR REPORT (0041); REPORT on spot messages (0033). Look at a report within 24 hours.
- Apple: built with Xcode 26. Google: made for Android 16 (API 36).
- Test: `python3 test/live/account_e2e.py` (23 checks).

## Files
- `native/native.js`, `native/native.css`: the bridge and the space under the status bar, only in the app.
- `native/ios/AppDelegate.swift`: the buttons on iPhone notifications. `native/android/res`: icon, splash, notification icon.
- `scripts/web.sh ios|android`: the site, shrunk, into `www/`. `scripts/ios.sh`, `scripts/android.sh`: our settings on the generated projects.

## Still to do
- Links that open the app: `/.well-known/apple-app-site-association` (Team ID) and `/.well-known/assetlinks.json` (Google's key fingerprint) on hi8ctane.com.
- Store pages: screenshots, texts, the privacy questions, a review account for Apple.
- Android notification buttons, and the widgets.
