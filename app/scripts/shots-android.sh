#!/bin/bash
# TEST ONLY. Installs the test app on an Android emulator (GitHub's Linux machines) and takes pictures of a few screens.
set -e
APK=$1; OUT=${2:-shots}; mkdir -p "$OUT"
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm4all.rules >/dev/null
sudo udevadm control --reload-rules && sudo udevadm trigger --name-match=kvm
SDK=$ANDROID_HOME; T=$SDK/cmdline-tools/latest/bin; IMG="system-images;android-36;google_apis;x86_64"
yes | $T/sdkmanager --install "emulator" "platform-tools" "$IMG" >/dev/null
echo no | $T/avdmanager create avd -n p -k "$IMG" -d pixel_7 --force >/dev/null
$SDK/emulator/emulator -avd p -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -memory 4096 >/tmp/emu.log 2>&1 &
adb=$SDK/platform-tools/adb; $adb wait-for-device
for i in $(seq 90); do [ "$($adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && break; sleep 3; done
$adb shell settings put global window_animation_scale 0; $adb shell input keyevent 82
$adb install -r "$APK"
A=com.hi8ctane.app
$adb shell dumpsys package com.google.android.webview | grep -m1 versionName || true
$adb logcat -c
$adb shell am start -W -n $A/.MainActivity | tail -3
sleep 25; $adb exec-out screencap -p > "$OUT/1-home.png"
n=2
for u in 'https://hi8ctane.com/#lesson' 'https://hi8ctane.com/?p=spots' 'https://hi8ctane.com/#me' 'https://hi8ctane.com/delete/'; do
  $adb shell "am start -W -a android.intent.action.VIEW -d '$u' -n $A/.MainActivity" >/dev/null
  sleep 9; k=$(echo "$u" | sed 's#https://hi8ctane.com/##; s#[^a-z]##g'); $adb exec-out screencap -p > "$OUT/$n-$k.png"; n=$((n+1))
done
$adb shell input keyevent 4; sleep 2; $adb exec-out screencap -p > "$OUT/$n-after-back.png"
$adb logcat -d | grep -E "Capacitor/Console|FATAL|AndroidRuntime" | tail -60 > "$OUT/log.txt" || true
$adb shell pidof $A && echo "still running"
if grep -q "FATAL EXCEPTION" "$OUT/log.txt"; then cat "$OUT/log.txt"; exit 1; fi
$adb emu kill || true
