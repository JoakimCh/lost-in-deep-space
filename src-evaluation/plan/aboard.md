# plan/aboard.js

[Source](../../src/plan/aboard.js) · 44 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 10 | 9 | 9 | 9 |

**What it does.** The six zones, what can be left out of a ship, and which room feeds each kind of pipe. The kinds of rooms come from `src/rooms/`.

**Bugs.** None found.

**Shortcomings.** `FEATURES` lists rooms by name. A room says about itself nearly everything else, so `feature: 'leisure'` in the room's own file would follow the project's rule that no list of rooms stands elsewhere.

## Facts from the code

- **Used by:** `blueprint/main.js`, `blueprint/viewer.js`, `game/grid.js`, `game/map.js`, `plan/basin.js`, `plan/crawl.js`, `plan/draw.js`, `plan/frame.js`, `plan/grid.js`, `plan/infest.js`, `plan/lines.js`, `plan/manifest.js`, `plan/placing.js`, `plan/planner.js` and 9 more
- **Imports:** `rooms/index.js`
