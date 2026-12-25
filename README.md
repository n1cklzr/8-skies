# 8 Skies

A highway racing game that installs on an iPhone Home Screen and works offline.

`8-skies.zip` holds the same files as this folder, ready to upload to any web host.

## Put it on your iPhone

iPhones install web apps from a web address, not from a zip, so host the files first.

1. In this repository on GitHub, open **Settings > Pages**, choose **Deploy from a branch**, pick the branch and `/ (root)`, and save. On a free GitHub plan the repository must be public for this.
2. After a minute or two, open the address GitHub shows in **Safari**.
3. Tap **Share > Add to Home Screen > Add**.
4. Open the game from its icon once while online. After that it works offline.

## Bring your progress

In the Claude version: **Settings > Show my save code > Copy the code**.
In the Home Screen app: **Settings > Move or back up your save**, paste it, and tap **Load this code** twice.

## Changing the game

Change `VERSION` in `sw.js` whenever you change a file. Otherwise phones keep the old copy.
