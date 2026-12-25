#!/bin/bash
# Builds the Android app: android/build.sh <out.apk>
# Needs ANDROID_HOME (platform 34, build-tools 34.0.0) and KEYSTORE + KEYPASS, the signing key.
# Use the same key every time, or phones refuse to update the app. Never commit the key.
# Raise VERSION for every new release.
set -euo pipefail
VERSION=2
OUT=$(realpath -m "$1"); cd "$(dirname "$0")"
T="$ANDROID_HOME/build-tools/34.0.0"; LIB="$ANDROID_HOME/platforms/android-34/android.jar"; W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
mkdir -p "$W/assets/game" "$W/classes" "$W/dex"
cp -r ../index.html ../style.css ../*.js ../manifest.webmanifest ../vendor ../icons "$W/assets/game/"
"$T/aapt2" compile --dir res -o "$W/res.zip"
"$T/aapt2" link -o "$W/a.apk" -I "$LIB" --manifest AndroidManifest.xml -A "$W/assets" --min-sdk-version 26 --target-sdk-version 34 --version-code $VERSION --version-name 1.$VERSION "$W/res.zip"
javac -parameters -Xlint:-options -source 8 -target 8 -bootclasspath "$LIB:$T/core-lambda-stubs.jar" -d "$W/classes" $(find src -name '*.java')
"$T/d8" --release --min-api 26 --lib "$LIB" --output "$W/dex" $(find "$W/classes" -name '*.class')
(cd "$W/dex" && zip -q "$W/a.apk" classes.dex)
"$T/zipalign" -f 4 "$W/a.apk" "$W/b.apk"
"$T/apksigner" sign --ks "$KEYSTORE" --ks-pass env:KEYPASS --out "$OUT" "$W/b.apk"
rm -f "$OUT.idsig"; "$T/apksigner" verify --verbose "$OUT" | head -4
