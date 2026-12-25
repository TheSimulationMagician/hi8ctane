#!/bin/sh
# After "npx cap add android": our settings on the generated project. Run from app/.
# VERSION (e.g. 1.0.0) and BUILD (a number that goes up with every upload) come from the workflow.
set -e
A=android/app
cp -R native/android/res/. $A/src/main/res/
rm -f $A/src/main/res/drawable*/splash.png $A/src/main/res/values/ic_launcher_background.xml $A/src/main/res/drawable/ic_launcher_background.xml $A/src/main/res/drawable-v24/ic_launcher_foreground.xml
[ -f native/android/google-services.json ] && cp native/android/google-services.json $A/google-services.json || true
python3 - "$A" "${VERSION:-1.0.0}" "${BUILD:-1}" <<'P'
import re, sys
a, version, build = sys.argv[1:4]
p = a + '/src/main/AndroidManifest.xml'; s = open(p).read()
# portrait, like the iPhone app
s = re.sub(r'(<activity\b)(?![^>]*screenOrientation)', r'\1\n            android:screenOrientation="portrait"', s, count=1)
# crew links from WhatsApp and emails open the app (needs /.well-known/assetlinks.json on hi8ctane.com)
links = '''
            <intent-filter android:autoVerify="true">
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="https" android:host="hi8ctane.com" android:path="/" />
                <data android:path="/delete/" />
            </intent-filter>
        </activity>'''
if 'hi8ctane.com' not in s: s = s.replace('</activity>', links.lstrip('\n'), 1)
meta = '''
        <meta-data android:name="com.google.firebase.messaging.default_notification_icon" android:resource="@drawable/ic_stat_hi8" />
        <meta-data android:name="com.google.firebase.messaging.default_notification_color" android:resource="@color/hi8_pink" />
        <meta-data android:name="com.google.firebase.messaging.default_notification_channel_id" android:value="@string/hi8_channel" />
    </application>'''
if 'ic_stat_hi8' not in s: s = s.replace('</application>', meta.lstrip('\n'), 1)
for perm in ('ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION'):
    if perm not in s: s = s.replace('</manifest>', '    <uses-permission android:name="android.permission.%s" />\n</manifest>' % perm)
if 'android.hardware.location.gps' not in s: s = s.replace('</manifest>', '    <uses-feature android:name="android.hardware.location.gps" android:required="false" />\n</manifest>')
# riders' keys stay on this phone: not in Google's backup
s = s.replace('android:allowBackup="true"', 'android:allowBackup="false"')
open(p, 'w').write(s)
# behind the status bar and the buttons at the bottom: our black, not white
p = a + '/src/main/res/values/styles.xml'; t = open(p).read()
if 'windowBackground' not in t: t = re.sub(r'(<style name="AppTheme.NoActionBar"[^>]*>)', r'\1\n        <item name="android:windowBackground">@color/hi8_ink</item>', t, count=1)
assert 'windowBackground' in t, 'styles.xml changed shape'
open(p, 'w').write(t)
p = a + '/build.gradle'; g = open(p).read()
g = re.sub(r'versionCode \d+', 'versionCode ' + build, g); g = re.sub(r'versionName "[^"]*"', 'versionName "' + version + '"', g)
open(p, 'w').write(g)
print(s)
P
echo "android settings applied"
