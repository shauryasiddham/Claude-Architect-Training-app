#!/bin/bash
# Builds Keystone.app for Apple silicon, ad-hoc signs it, zips it, and writes the
# update manifest (latest.json) that the in-app updater reads. Run on macOS.
#   Output: release/Keystone-mac-arm64.zip, release/latest.json
set -euo pipefail
cd "$(dirname "$0")/.."

VERSION=$(node -p 'require("./package.json").version')
ZIP=Keystone-mac-arm64.zip

npm run validate
npm run build
rm -rf release
npx electron-builder --mac dir --arm64 --publish never

APP=release/mac-arm64/Keystone.app
# Ad-hoc signature: free, makes Apple silicon run the app, and lets the updater check
# the bundle wasn't damaged. (Not a Developer ID, so Gatekeeper still asks once.)
codesign --force --deep --sign - "$APP"
codesign --verify --deep --strict --verbose=2 "$APP"
test "$(/usr/bin/plutil -extract CFBundleShortVersionString raw "$APP/Contents/Info.plist")" = "$VERSION"

ditto -c -k --sequesterRsrc --keepParent "$APP" "release/$ZIP"

# Release notes for this version = its section in CHANGELOG.md.
NOTES=$(awk -v v="## $VERSION" '$0==v{f=1;next} /^## /{f=0} f' CHANGELOG.md)
if [ -z "$NOTES" ]; then echo "CHANGELOG.md has no '## $VERSION' section" >&2; exit 1; fi
printf '%s\n' "$NOTES" > release/notes.md

SHA=$(shasum -a 256 "release/$ZIP" | awk '{print $1}')
SIZE=$(stat -f%z "release/$ZIP")
VERSION="$VERSION" SHA="$SHA" SIZE="$SIZE" ZIP="$ZIP" node -e '
const fs = require("fs");
const e = process.env;
fs.writeFileSync("release/latest.json", JSON.stringify({
  version: e.VERSION,
  date: new Date().toISOString(),
  notes: fs.readFileSync("release/notes.md", "utf8").trim(),
  assets: { [e.ZIP]: { sha256: e.SHA, size: Number(e.SIZE) } },
}, null, 2) + "\n");'

echo "Built release/$ZIP ($SIZE bytes, sha256 $SHA)"
