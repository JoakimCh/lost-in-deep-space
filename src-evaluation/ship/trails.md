# ship/trails.js

[Source](../../src/ship/trails.js) · 69 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 9 | 9 |

**What it does.** The coloured lines through the medical decks and the boards that say which leads where.
**Names.** *(corrected, see below)* In `floorLines` the inner `index` (which of four sides) hides the outer one (which line); correct, but `side` would be clearer. `SIZE` is half a line's width.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `index` → `side`, `SIZE` → `HALF_LINE`.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `ship/geo.js`, `ship/core.js`, `ship/signs.js`, `plan/trails.js`
- **Bound but never used:** `room` (param, line 44)
