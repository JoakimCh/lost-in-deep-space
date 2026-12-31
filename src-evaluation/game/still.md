# game/still.js

[Source](../../src/game/still.js) · 260 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 6 | 7 |

**What it does.** The water recycler: he pees in it, and forty seconds later it is a drink. Everything seen in the glasses follows from when he started.
**Names.** *(corrected, see below)* `lev` and `sur`, `filt`, `raw` are half words. `level` in `set` is a herd. `fall` is a saved entry, a function, and how far a drop has fallen. `ball`, `cyl` hand back builders.
**Shortcomings.** `update` is 110 lines with six small functions inside.
**Good.** Only an hour and an amount are saved, the rest is worked out. That is the right way.

<!-- first scores 9 7 6 6 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `level` → `herd`, `game` → `geo`, `filt` → `filtered`, `lev` → `levels`, `sur` → `surfaceOf`, `fall` → `fallen`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `ship/geo.js`, `ship/still.js`, `game/drips.js`, `lib/chance.js`, `lib/clock.js`
- **Bound but never used:** `save` (const, line 121)
