# ship/washer.js

[Source](../../src/ship/washer.js) · 222 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 8 | 9 |

**What it does.** The washing machines: front, drum, clothes, door, drawer, hoses.
**Names.** *(corrected, see below)* `machine_(site, dice, scale)`: `scale` is which of the three it is. `points` are two phases.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `scale` → `which`, `points` → `phases`.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `ship/made.js`, `ship/geo.js`, `ship/props.js`, `ship/modern.js`, `ship/bedding.js`, `ship/signs.js`
- **Bound but never used:** `vertexCount` (const, line 129)
