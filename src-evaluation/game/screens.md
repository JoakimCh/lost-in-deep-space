# game/screens.js

[Source](../../src/game/screens.js) · 619 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 7 | 8 | 7 | 7 |

**What it does.** The programs on the ship's computers: snake, a stacking game, memory dumps, trend curves, a star chart, lists of robots, plants, patients and letters.
**Bugs, caused by the renaming.** *(corrected, see below)* Line 250: a new piece is made as `{ kind, cells, x, y }`, but every other line reads `state.piece`. The stacking game throws an error as soon as it starts.
**Names.** *(corrected, see below)* `middle` is the number of rows, `distance` and `count` the size of a square in pixels, `farX`, `farY` the corner of the field, `chosen, bytes` the x and y of a square. `otherLast` is when the program started. `near` in `trends` is the deck. In `app`, `screen` is the ui outside and the name of a key inside.
**Dead or redundant.** `audio.buzz?.()` in snake: no such sound exists. `sectionName` and `layout` are handed on at the end of the file and nobody takes them.
**Shortcomings.** Uses `performance.now` directly. That is right here (a canvas program outside the game's own clock), but the rule in CLAUDE.md is absolute, so a word about it would help.

<!-- first scores 6 7 6 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Bugs:** fixed.
- **Names:** `middle` → `rows`, `otherLast` → `started`, `near` → `deck`, `distance` → `cellSize`, `count` → `cellSize`, `farX` → `left`, `farY` → `top`, `chosen` → `x` or `squareX`, `bytes` → `y` or `squareY`, `screen` → `name`.
- The call to a sound that does not exist, and the exports nobody used, are gone.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `ship/core.js`, `ship/layout.js`, `ship/plan.js`, `lib/chance.js`
- **Exported, imported by nobody:** `sectionName` (local 1), `layout` (local 2)
- **Bound but never used:** `i` (param, line 428), `sid` (param, line 484), `dt` (param, line 493)
