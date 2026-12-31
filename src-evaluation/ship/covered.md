# ship/covered.js

[Source](../../src/ship/covered.js) · 95 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** Furniture under sheets. A few boxes per piece of furniture; the cloth is worked out as falling from the highest box it can reach.
**Names.** *(corrected, see below)* `halfDeep` is the list of boxes. `[portion, index, first, amount, y]` are x, z, half width, half depth and height, as the comment above the table says; those words should stand in the code. `to` in the last line is a box.
**Good.** One idea does an armchair, a piano and a lamp.

<!-- first scores 9 8 7 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `halfDeep` → `boxes`, `portion` → `x` or `middleX`, `index` → `z` or `middleZ`, `first` → `halfWide`, `amount` → `halfDeep`, `to` → `box`.

## Facts from the code

- **Used by:** `ship/stores.js`
- **Imports:** `ship/geo.js`, `lib/numbers.js`
