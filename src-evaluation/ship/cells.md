# ship/cells.js

[Source](../../src/ship/cells.js) · 130 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 8 |

**What it does.** A cell in the brig: walls, bars, sliding door, a slot for the tray, bunk, lavatory, number.
**Names.** *(corrected, see below)* The comment above the imports speaks of "F, L to R", names that are gone (now `FRONT`, `LEDGE`, `ROW`). `LEDGE` and `ROW` are the left and right side of the doorway: `DOOR_LEFT`, `DOOR_RIGHT` would say it. `wide` and `width` are the two sides of the door. In `bar(x, frontX, b, z)` the middle two are the bottom and the top.

<!-- first scores 9 8 7 7 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `LEDGE` → `DOOR_LEFT`, `ROW` → `DOOR_RIGHT`, `frontX` → `bottom`, `b` → `top`, `wide` → `left`, `width` → `right`.

## Facts from the code

- **Used by:** `ship/furniture.js`
- **Imports:** `ship/geo.js`, `ship/signs.js`, `ship/bedding.js`, `ship/pile.js`, `lib/chance.js`
