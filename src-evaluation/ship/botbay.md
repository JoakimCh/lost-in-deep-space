# ship/botbay.js

[Source](../../src/ship/botbay.js) · 196 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 8 | 7 | 8 | 8 |

**What it does.** The robots' bay: three docks to charge at, a wall of spare parts with drawers, and the table where one is mended.
**Names.** *(corrected, see below)* `on` and `live` are clear. `width` in the first piece is the width of one berth and `fullWidth` half the width of all.
**To check.** The header says the plan puts one on every deck. There is no kind of room called `botbay` in `src/rooms/`; see the overview.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `fullWidth` → `halfWidth`.

## Facts from the code

- **Used by:** `ship/middle.js`
- **Imports:** `ship/geo.js`, `ship/props.js`, `ship/bots.js`, `ship/signs.js`
- **Bound but never used:** `x` (const, line 155)
