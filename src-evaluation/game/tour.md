# game/tour.js

[Source](../../src/game/tour.js) · 322 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 7 | 8 | 6 | 7 |

**What it does.** Somebody walks the ship behind the start menu. Finds sights through open doors, walks round furniture, uses the lamp when it is dark, and everything is as before when the game starts.
**Names.** *(corrected, see below)* `mesh` is an entry in the list of reached rooms. `loaded` in `door` is a door. `dz` is the cell on its other side. `radius` in `see` is a step.
**Dead or redundant.** `fit` asks for `room.lair`, which nothing seems to set.
**Shortcomings.** `route` is a third way-finder beside the ones in `robots.js` and `walkers.js`; `turn` stands in several files. `step` is 160 lines.

<!-- first scores 8 7 6 6 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `loaded` → `way`, `dz` → `beyond`, `radius` → `step`, `mesh` → `entry`.

## Facts from the code

- **Used by:** `main.js`
- **Imports:** `ship/core.js`, `ship/layout.js`, `ship/plan.js`, `lib/chance.js`, `rooms/index.js`, `lib/search.js`, `lib/floor.js`
