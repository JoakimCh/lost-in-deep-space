# ship/bath.js

[Source](../../src/ship/bath.js) · 398 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 7 | 6 | 5 | 7 |

**What it does.** The swimming bath: raised pool with round windows, steps, starting blocks, a mosaic, flags, cabins and loungers; full, dark or lived in.
**Names.** *(corrected, see below)* `size` is a place across the hall all through the file. `len` and `length` stand side by side with different meanings. `width` in `each` is which of three pieces. `box(along0, y0, across0 …)` is good; `firm(...along)` is the same with a collider and hides its arguments.
**Dead or redundant.** `EDGE` and `FULL` are exported but used only here. `for (const size of [halfShort - 1.36])` is a loop over one thing. `side * size * .4 …` for the lamps mixes the two.
**Shortcomings.** One function of 380 lines. The basin, the blocks, the camp and the row along the walls are separate things.
**Good.** `place(length, y, side)` lets one description serve both directions of the hall.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `size` → `across`, `width` → `piece`.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `ship/geo.js`, `ship/signs.js`, `ship/mosaic.js`, `ship/swim.js`, `lib/chance.js`
- **Exported, imported by nobody:** `EDGE` (local 12), `FULL` (local 6)
- **Bound but never used:** `u` (param, line 272), `bench` (param, line 272), `side` (param, line 272)
