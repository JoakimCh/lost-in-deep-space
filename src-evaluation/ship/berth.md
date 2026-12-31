# ship/berth.js

[Source](../../src/ship/berth.js) · 366 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 8 |

**What it does.** The welded bunk and the row of pegs with coats, a scarf, a satchel, a cap and shoes.
**Names.** *(corrected, see below)* `away` is an angle, a row of a table, a distance and a point. `list` is the length of a sleeve. `parts` in `pegs` is the colour of a coat. `lay` in the same place is another peg.
**Good.** The coat is one surface made from a small table (height, half width, half depth). Easy to change.

<!-- first scores 9 8 7 7 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `away` → `row` or `angle` or `point`, `list` → `sleeve`, `parts` → `color`, `lay` → `peg`.

## Facts from the code

- **Used by:** `ship/bathroom.js`, `ship/rooms.js`
- **Imports:** `ship/geo.js`, `ship/props.js`, `ship/modern.js`, `ship/bedding.js`, `ship/home.js`, `ship/seats.js`, `ship/shops.js`
- **Bound but never used:** `u` (param, line 116)
