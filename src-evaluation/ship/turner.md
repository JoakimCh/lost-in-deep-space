# ship/turner.js

[Source](../../src/ship/turner.js) · 266 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 8 | 9 |

**What it does.** The wood lathe with a table leg between its centres, tools and shavings.
**Names.** *(corrected, see below)* `breadth` is where the heap lies along x. `wide` is a distance. The header names "stream 319", which no longer exists.
**Shortcomings.** `move(...).rotY(...), gouge(...), geo.pop()` on one statement with commas is easy to misread.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `breadth` → `heapX`, `wide` → `away`.

## Facts from the code

- **Used by:** `ship/clockmaker.js`, `ship/craft.js`, `ship/family.js`, `ship/reading.js`, `ship/supper.js`
- **Imports:** `ship/made.js`, `ship/geo.js`, `ship/shared.js`, `lib/chance.js`, `lib/numbers.js`
