#!/bin/sh
# The app's web part: a copy of the live site (shrunk like the deploy), plus the native bridge.
# Run from app/ as: sh scripts/web.sh ios|android. The site itself is not changed.
set -e
P=${1:-ios}
rm -rf www && mkdir www
cp -R ../site/. www/
rm -rf www/*.dc.html www/deck www/preview www/CNAME www/og.jpg   # design boards, the deck and link previews are not part of the app
sh ../scripts/build.sh www "${ESBUILD:-npx --yes esbuild@0.28.2}"
cp native/native.js www/native.js
cp native/native.css www/native.css
# push: always on iPhone (Apple's own); on Android only once google-services.json is there, or asking for it would crash the app
PUSH=true; [ "$P" = android ] && [ ! -f native/android/google-services.json ] && PUSH=false
printf 'window.HI8_BUILD = { platform: "%s", push: %s, version: "%s", test: %s };\n' "$P" "$PUSH" "${VERSION:-1.0.0}" "${TEST:-false}" > www/build.js
# load the bridge BEFORE the site's code (it answers what the site asks at the start), only in the app's copy of the page
sed -i.bak -e 's#<script defer src="config.js"></script>#<script defer src="build.js"></script><script defer src="config.js"></script><script defer src="native.js"></script>#' \
  -e 's#</head>#<link rel="stylesheet" href="native.css"></head>#' www/index.html && rm www/index.html.bak   # works with macOS sed too
grep -q 'src="native.js"' www/index.html && grep -q 'native.css' www/index.html
echo "www ready for $P: $(du -sh www | cut -f1), push $PUSH"
