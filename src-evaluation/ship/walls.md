# ship/walls.js

[Source](../../src/ship/walls.js) · 494 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 8 |

**What it does.** Linings for walls, floors and ceilings (nine kinds), and the lamp that belongs under each.
**Names.** *(corrected, see below)* `window` is a table of chances and hides the browser's own word. `place(paint, tint)` in `ceiling` takes two distances. `thick, size` in the boards are from and to. `left` is a list of numbers in two places. `share` a distance. `forward` a colour.
**Shortcomings.** `bay` and `ceiling` are long chains of `else if` by kind. One table with a wall, a ceiling and a lamp per kind would put together what belongs together. `lin.dim` is set from outside, in rooms.js. Comments of 150 characters behind `else if`.
**Good.** The reasons for the special cases on coarse pictures are written down.

<!-- first scores 9 8 7 7 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `window` → `chances`, `paint` → `u`, `tint` → `v`, `thick` → `z` or `from`, `size` → `to`, `share` → `across`, `forward` → `color`, `left` → `board`.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `ship/stop.js`, `ship/geo.js`, `lib/chance.js`, `rooms/index.js`
- **Bound but never used:** `sx` (param, line 25), `sz` (param, line 25), `district` (param, line 25)
