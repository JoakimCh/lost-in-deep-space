# ship/layout.js

[Source](../../src/ship/layout.js) · 43 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 9 | 9 |

**What it does.** Asking about the ship: the section, the room at a place, the doors and windows of a room.
**Names.** *(corrected, see below)* `startRoom(normal)`: which start, a number. `[width, height, depth, i]` in `roomById` is a section's place, not a size. `site` in `panesOf` is an end of a window.
**Good.** Small and to the point; what was looked up is kept on the room.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `normal` → `number`, `width` → `sx`, `height` → `sy`, `depth` → `sz`, `site` → `end`.

## Facts from the code

- **Used by:** `game/brood.js`, `game/dev.js`, `game/doorways.js`, `game/game.js`, `game/lore.js`, `game/map.js`, `game/panes.js`, `game/prints.js`, `game/riding.js`, `game/sensors.js`, `game/term.js`, `game/tour.js`, `game/tram.js`, `game/walkers.js` and 11 more
- **Imports:** `ship/core.js`, `ship/plan.js`, `ship/sections.js`
