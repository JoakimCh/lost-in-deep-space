# ship/growth.js

[Source](../../src/ship/growth.js) · 432 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 7 | 8 | 6 | 7 |

**What it does.** What grows: single plants, mushrooms, flesh, vines, the tree of a great hall, and how it all spreads over a room.
**Names.** *(corrected, see below)* `sprout(radius)`: this is how many tries, `grow(tries)` calls it so. `far` in `tint.map(share => ...)` and similar: a colour called `share`. `a` is an angle throughout. `per` is the length of all walls together. Options still have a short name: `{ c: site }`.
**Shortcomings.** The two functions take 5 and 22 things in one parameter each. The 14-line `if` for which wall a plant stands at could be the `inWall` that the same function already uses further down. `plant` is a chain of kinds in one function of 170 lines: a table would read better.
**Good.** Skipped leaves still throw their dice. No cushions of moss, with the reason.

<!-- first scores 8 7 6 6 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `radius` → `tries`, `share` → `v`, `per` → `around`, `option c` → `site`.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `ship/geo.js`, `lib/chance.js`
- **Bound but never used:** `sway` (param, line 201)
