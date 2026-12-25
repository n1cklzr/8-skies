# 8 Skies

A highway racing game that installs on an iPhone Home Screen and works offline.

`8-skies.zip` holds the same files as this folder, ready to upload to any web host.

## Put it on your iPhone

The game is hosted on Netlify at https://8-skies.netlify.app, behind a Netlify login.

1. Open the address in **Safari** and log in to Netlify.
2. When the game appears, tap **Share > Add to Home Screen > Add**.
3. Open the game from its icon once while online, logging in again if asked. After that it works offline.

## Bring your progress

In the Claude version: **Settings > Show my save code > Copy the code**.
In the Home Screen app: **Settings > Move or back up your save**, paste it, and tap **Load this code** twice.

## Android app

`android/` turns the game into an Android app (Android 8 or newer) with all files inside, so it needs no internet.
`android/build.sh out.apk` builds it; the notes at the top of that file say what it needs.
Every release must be signed with the same key, which is kept outside this repository.

## Changing the game

Change `VERSION` in `sw.js` whenever you change a file. Otherwise phones keep the old copy.
