# ship/plan.js

[Source](../../src/ship/plan.js) · 145 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 8 |

**What it does.** What each part of the ship is for and what became of it: district, condition, mood of the light, names, water, the beats of those who walk.
**Names.** *(corrected, see below)* `sectorCondition` where everything else says section. `site` in `conditionOf` is the condition of the section. `nearStart(..., corner)`: a start. `hisBay`, `where`, `address` are good. `boxX` is a beat. `catOf` and `CATS` mean groups; the rooms call it `group`.
**Dead or redundant.** The fourth number of `beatOf` is always 0. `COAMING`'s neighbour `floodAt(sx, sy, sz)` ignores its last argument.
**Shortcomings.** There is a folder `src/plan/` too, about something else; `condition.js` would say what this file is. The comment "metres of water..." and the sentence above `starts` were cut in two by the formatter.
**Good.** Short pure functions, one question each.

<!-- first scores 9 8 7 7 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `boxX` → `beat`, `site` → `sectionCondition`, `corner` → `start`.

## Facts from the code

- **Used by:** `game/arriving.js`, `game/below.js`, `game/body.js`, `game/brood.js`, `game/death.js`, `game/dev.js`, `game/game.js`, `game/levels.js`, `game/looking.js`, `game/lore.js`, `game/map.js`, `game/panes.js`, `game/pastimes.js`, `game/post.js` and 24 more
- **Imports:** `ship/core.js`, `ship/sections.js`, `lib/chance.js`, `rooms/index.js`
