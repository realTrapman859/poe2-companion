# POE2 Companion

© 2026 realTrapman859. All rights reserved. See `LICENSE`. This repository is private.

A Path of Exile 2 companion app for Windows: builds by class and category, Mobalytics and poe.ninja inside the app,
characters, hand-tracked progress, themes, and an updater with a Dev Panel.

**Ban-safe by design:** it is its own window. It never reads game memory, never reads or writes game files
(including Client.txt), never sends key presses and never injects anything.

## Making a new version
1. Change `version` in `package.json` and write `PATCH_NOTES.md`.
2. Push a tag: `git tag v1.0.1 && git push origin v1.0.1`.
3. GitHub Actions builds the installer. With the `RELEASES_TOKEN` secret set, it lands in
   `poe2-companion-releases` as a "Test only" draft.
4. In the app's Dev Panel: **Test on my PC**, then **Push to everyone** (Optional or Required). **Roll back** hides newer versions.

## Dev mode
Dev mode turns on only when `dev-unlock.json` exists in `E:\StudioClaudeBlenderStuff\POE2 Companion\dev`
(or `%APPDATA%\POE2 Companion\dev`). The GitHub key you paste in the Dev Panel is stored encrypted next to it.

## Build list
`builds.json` in `poe2-companion-releases` is what Refresh downloads. `data/builds.json` here is the offline copy.

## Layout
- `src/` main process: window, tray, updater (`electron-updater`), GitHub (`github.js`), save file (`store.js`)
- `renderer/` the app's screens and themes
- `build/` icon and installer settings (defaults to `E:\StudioClaudeBlenderStuff\POE2 Companion\App` when that drive folder exists)

## Passive tree data
`data/tree-data.json` and `renderer/tree/skills.webp` come from Path of Building (PoE2) (`src/TreeData/<version>`), which is built from
GGG's passive tree export. To update for a new patch: run `build/lua2json.py tree.lua tree.json`, then `build/build_tree.py data/tree-data.json`
(edit the input path in the script), and copy the new `skills.webp`. License: `data/LICENSE-PathOfBuilding.md`.

## AI Helper
- **ChatGPT (your plan):** OpenAI's Sign in with ChatGPT, open-source / local-app path (`src/chatgpt.js`, docs: https://developers.openai.com/siwc/token-sharing-open-source). Needs ChatGPT Plus or Pro. Sign-in is saved encrypted in the app's data folder.
- **Claude / ChatGPT / Other with an API key:** `src/ai.js`. Keys are saved encrypted on the PC.
- This app is free and will never be sold.
