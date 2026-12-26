# 8 Skies

A highway racing game that installs on an iPhone Home Screen and works offline.

`8-skies.zip` holds the same files as this folder, ready to upload to any web host.

## Put it on your iPhone

The game is hosted on GitHub Pages at https://n1cklzr.github.io/8-skies/.

1. Open the address in **Safari**.
2. When the game appears, tap **Share > Add to Home Screen > Add**.
3. Open the game from its icon once while online. After that it works offline.

## Accounts

Players choose a name and password the first time they open the game. Progress is saved in a free Supabase database;
`supabase/accounts.sql` is everything in it, with the owner's commands (give coins, new password, everybody from zero) at the end.
A free database goes to sleep after about a week in which nobody plays, and is woken up from the Supabase site.

## Android app

`android/` turns the game into an Android app (Android 8 or newer) with all files inside, so it needs no internet.
`android/build.sh out.apk` builds it; the notes at the top of that file say what it needs.
Every release must be signed with the same key, which is kept outside this repository.

## Changing the game

Change `VERSION` in `sw.js` whenever you change a file. Otherwise phones keep the old copy.
