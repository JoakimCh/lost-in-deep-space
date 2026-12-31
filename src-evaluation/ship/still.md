# ship/still.js

[Source](../../src/ship/still.js) · 140 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 9 | 9 |

**What it does.** The water recycler of laboratories. What moves in the glass is drawn by game/still.js at the points handed over here.
**Names.** *(corrected, see below)* `amount` is a radius in the loop for the lids, `width` an angle in the scale.
**Dead or redundant.** `FLOOR` need not be exported.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `amount` → `radius`, `width` → `halfAngle`.

## Facts from the code

- **Used by:** `game/still.js`, `ship/rooms.js`
- **Imports:** `ship/geo.js`, `ship/signs.js`, `lib/chance.js`
- **Exported, imported by nobody:** `FLOOR` (local 11)
