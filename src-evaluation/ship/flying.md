# ship/flying.js

[Source](../../src/ship/flying.js) · 197 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 7 | 8 | 8 |

**What it does.** The hall without weight: quilted mats on walls and floor, hoops, knotted ropes, and a shelf under the roof that only somebody weightless can reach.
**Names.** *(corrected, see below)* `cells` in `quilt_` is how finely it is cut. `foldB` is a fold in `quilt_` and a colour on the floor. The comment speaks of `n`, which is `count`.
**Good.** The header says why the hall is there. Folds and shade come from the same function.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `cells` → `steps`, `foldB` → `color`.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `ship/made.js`, `ship/geo.js`, `ship/signs.js`, `ship/props.js`
- **Bound but never used:** `u` (param, line 178)
