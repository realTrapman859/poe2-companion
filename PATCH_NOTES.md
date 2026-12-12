# POE2 Companion — v1.0.1

- Fixed: the app could open as an empty window. It now shows a loading screen right away, and fonts load after the app is on screen.
- If something breaks, the app shows the error instead of a blank window, and saves it to a log (dev\logs on your PC).
- Every build is now opened on Windows by GitHub and screenshotted, to catch blank screens before you get them.

# v1.0.0

First version.

- Builds page: class filters, categories (Top tier, Newest, League starters, Saved by me), search, NEW tags
- Starter build list from the Mobalytics 0.5 league starter tier list, updated from GitHub on Refresh
- Mobalytics and poe.ninja inside the app, with "Save this build" to add any build to your library
- Characters: add, edit, switch; each keeps its own build, level and progress
- My Progress: +1 Level, campaign checklist, skill tree plan by level range, gems and gear checklist, notes
- Themes: Ember, Frost Skull (blue with skulls), Blood Moon, Toxic, Void, Ash (light), plus accent colors
- Refresh button and update check when the app opens; optional updates (Update / Not now) and required updates
- Background mode: tray icon that checks for new builds every few hours
- Dev Panel (only on the developer's PC): test versions, push Optional or Required, roll back
- Ban-safe: never touches the game, its files, its log or your keys
