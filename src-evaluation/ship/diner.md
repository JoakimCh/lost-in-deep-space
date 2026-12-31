# ship/diner.js

[Source](../../src/ship/diner.js) · 257 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 8 | 8 | 7 | 7 |

**What it does.** The diner's counter with what stands under it, the coffee machine, and a pie under its cover.
**Names.** *(corrected, see below)* `width` in the cupboards is the right-hand edge, not a width. `top` is which sort of cupboard. `diceFor('till')` belongs to the coffee machine. `farZ`, `roll` and `id` say little.
**Good.** `do ... while` keeps two of the same cupboard from standing side by side.

<!-- first scores 8 8 6 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `width` → `right`, `roll` → `deltaZ`, `top` → `sort`.

## Facts from the code

- **Used by:** `ship/town.js`
- **Imports:** `ship/geo.js`, `ship/signs.js`, `lib/chance.js`
- **Bound but never used:** `from` (const, line 25)
