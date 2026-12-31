# game/dev.js

[Source](../../src/game/dev.js) · 422 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 7 | 7 |

**What it does.** The test tab of the menu: which ship, dials, jump to a kind of room, give weapons, notes on what was fun, and the ship's plan. It also loads the settings and starts the planning of the ship before anything else happens.

**Names.** *(corrected, see below)* `frame` is what is known about the room, `element` a line of status text, `node` once an element and once a number. `const [width, height, depth] = id.split(',')` are the numbers of a section, not sizes.

**Shortcomings**
- `loadConfig`, `planning` and `plan` are needed by the real game and do not belong in a test panel. They deserve a file of their own.
- `devPanel` is 195 lines.

**Bugs.** None found.

<!-- first scores 9 7 7 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `width` → `sx`, `height` → `sy`, `depth` → `sz`, `frame` → `known`, `element` → `status`, `node` → `step`.

## Facts from the code

- **Used by:** `game/game.js`, `game/lightinfo.js`, `game/pastimes.js`, `game/post.js`, `game/riding.js`, `game/tram.js`, `main.js`
- **Imports:** `ship/core.js`, `ship/layout.js`, `plan/planner.js`, `ship/sections.js`, `blueprint/viewer.js`, `game/sensors.js`, `ship/plan.js`, `ship/rooms.js`, `game/ui.js`, `game/lightinfo.js`, `ship/guns.js`, `plan/worker.js`
