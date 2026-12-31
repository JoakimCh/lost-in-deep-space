# ship/rescue.js

[Source](../../src/ship/rescue.js) · 59 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 9 | 9 |

**What it does.** The board with a rescue line beside a ladder well.
**Names.** *(corrected, see below)* `innerI` is a step round one turn of the rope.
**Shortcomings.** Header says "stream 370", a number that no longer exists.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `innerI` → `step`.

## Facts from the code

- **Used by:** `ship/raise/wells.js`
- **Imports:** `ship/geo.js`, `ship/signs.js`, `lib/chance.js`, `lib/numbers.js`
