# 8 Skies

A highway racing game that installs on an iPhone Home Screen and works offline.

`8-skies.zip` holds the same files as this folder, ready to upload to any web host.

## Put it on your iPhone

The game is hosted on GitHub Pages at https://n1cklzr.github.io/8-skies/.

1. Open the address in **Safari**.
2. When the game appears, tap **Share > Add to Home Screen > Add**.
3. Open the game from its icon once while online. After that it works offline.

## Accounts

There are none: everybody plays as a guest, and progress stays on the device.

## CrazyGames version

`python3 crazy/build.py out.zip` makes the zip to upload in the CrazyGames Developer Portal, and `crazy.html`, the page to try that version at
https://n1cklzr.github.io/8-skies/crazy.html (their toolkit shows pretend adverts there). What it does differently is all in `crazy.js`.

## Android app

`android/` turns the game into an Android app (Android 8 or newer) with all files inside, so it needs no internet.
`android/build.sh out.apk` builds it; the notes at the top of that file say what it needs.
Every release must be signed with the same key, which is kept outside this repository.

## Changing the game

Change `VERSION` in `sw.js` whenever you change a file. Otherwise phones keep the old copy.
