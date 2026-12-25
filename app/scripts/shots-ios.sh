#!/bin/bash
# TEST ONLY. Runs the simulator build on an iPhone simulator (GitHub's Macs) and takes pictures of a few screens.
set -e
APP=$1; OUT=${2:-shots}; mkdir -p "$OUT"
ID=$(xcrun simctl list devices available -j | python3 -c "
import json,sys
d=json.load(sys.stdin)['devices']; c=[(r,x['name'],x['udid']) for r in d for x in d[r] if 'iOS' in r and x['name'].startswith('iPhone')]
c.sort(key=lambda t:(t[0], t[1]=='iPhone 17 Pro', t[1]=='iPhone 17', t[1])); print(c[-1][2]); print(c[-1][:2],file=sys.stderr)")
xcrun simctl boot "$ID"; xcrun simctl bootstatus "$ID" -b >/dev/null
xcrun simctl status_bar "$ID" override --time 9:41 --batteryState charged --batteryLevel 100 || true
I="$APP/public/index.html"; cp "$I" /tmp/index.orig
# a new simulator needs a while to start its web engine: once, before the pictures
xcrun simctl install "$ID" "$APP"; xcrun simctl launch "$ID" com.hi8ctane.app; sleep 3; xcrun simctl io "$ID" screenshot "$OUT/0-start.png"; sleep 75
n=1
for h in '' '#lesson' '?p=spots' '#me' '#delete' '?p=trips'; do
  cp /tmp/index.orig "$I"
  # start on this screen: only in this test copy
  [ -n "$h" ] && sed -i '' "s|<head>|<head><script>if(!sessionStorage.t){sessionStorage.t=1;history.replaceState(null,'','$h')}</script>|" "$I"
  xcrun simctl terminate "$ID" com.hi8ctane.app 2>/dev/null || true
  xcrun simctl install "$ID" "$APP"
  xcrun simctl launch --console-pty "$ID" com.hi8ctane.app > "$OUT/log-$n.txt" 2>&1 &
  sleep 20
  xcrun simctl io "$ID" screenshot "$OUT/$n-$(echo "home$h" | sed 's/[^a-z]//g').png"
  n=$((n+1))
done
cp /tmp/index.orig "$I"; xcrun simctl shutdown "$ID" || true
head -c 6000 "$OUT/log-1.txt"
