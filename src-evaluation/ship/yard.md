# ship/yard.js

[Source](../../src/ship/yard.js) · 157 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** Grass, flowers, flagstones and benches round the tree of the garden halls.
**Names.** *(corrected, see below)* `width` is a distance or an angle in several loops, and hides the room's width. `halfDeep` is a point. `value` in `ways` is which axis. `key` is what `grass` wants to know.
**Shortcomings.** `lean` is used for both x and z, so every stalk leans along one diagonal.

<!-- first scores 9 8 7 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `width` → `away` or `angle`, `value` → `axis`, `key` → `kit`, `halfDeep` → `point`.

## Facts from the code

- **Used by:** `ship/raise/furnish.js`
- **Imports:** `ship/geo.js`, `ship/core.js`, `ship/layout.js`, `ship/giant.js`, `lib/chance.js`
