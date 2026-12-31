# ship/kit.js

[Source](../../src/ship/kit.js) · 114 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 9 | 9 |

**What it does.** What the rules demand in a room: first aid, eye wash, extinguisher, floor drain; or only the pale square where one hung.
**Names.** *(corrected, see below)* `normal` in `floorDrain` is a number of segments. `room` as third parameter of two of them is the dice.
**Good.** What is gone is still seen.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `normal` → `segments`, `room` → `dice`.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `ship/geo.js`, `ship/extinguisher.js`
- **Bound but never used:** `room` (param, line 40), `room` (param, line 78), `dice` (param, line 100)
