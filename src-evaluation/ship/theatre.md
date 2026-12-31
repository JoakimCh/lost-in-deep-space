# ship/theatre.js

[Source](../../src/ship/theatre.js) · 109 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 7 | 9 | 9 |

**What it does.** A cinema seat: a cushion with round corners, the cast piece two neighbours share, and the chair that can be tipped up.
**Names.** *(corrected, see below)* `source` in `flat` is a corner's number, `hereV` a second v. `back` in `pad` is a material, not a rear side.
**Good.** The outline is one function, so cushion, sheet behind it and weave cannot disagree.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `source` → `vertex`, `hereV` → `v`.

## Facts from the code

- **Used by:** `ship/seats.js`, `ship/town.js`
- **Imports:** `ship/made.js`, `ship/geo.js`
- **Bound but never used:** `scale` (const, line 64)
