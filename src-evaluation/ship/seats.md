# ship/seats.js

[Source](../../src/ship/seats.js) · 112 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 9 | 9 |

**What it does.** The moulded seat of platforms, the reclining chair of the planetarium, and suitcases.
**Names.** *(corrected, see below)* In `shell`, `at` is a function and inside it a number. `lay` is the thickness. `otherCase` is a colour.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `at` → `place`, `lay` → `thick`, `otherCase` → `color`.

## Facts from the code

- **Used by:** `ship/berth.js`, `ship/cupboard.js`, `ship/dome.js`, `ship/home.js`, `ship/left.js`, `ship/wait.js`
- **Imports:** `ship/geo.js`, `ship/theatre.js`
- **Bound but never used:** `dice` (param, line 38)
