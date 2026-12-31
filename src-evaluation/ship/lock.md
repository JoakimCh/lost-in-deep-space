# ship/lock.js

[Source](../../src/ship/lock.js) · 340 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 8 |

**What it does.** The airlock (suits, air bottles, bench and helmets) and what stands in the laundry (ironing board, clean linen).
**Names.** *(corrected, see below)* Clear overall. `halfX` is a place. `zz` in the shirt is a depth. `width` in several loops is a place.
**Dead or redundant.** Imports `towel` only to export it again; importers could take it from bedding.
**Shortcomings.** Two subjects in one file, joined by "put on and taken off". The comment "broad side out" belongs to the shirts further down.
**Good.** "Air": the label of the bottles.

<!-- first scores 9 8 7 7 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `halfX` → `x1`, `zz` → `z`, `width` → `x`.

## Facts from the code

- **Used by:** `ship/bathroom.js`, `ship/folding.js`, `ship/rooms.js`, `ship/shower.js`, `ship/solace.js`
- **Imports:** `ship/geo.js`, `ship/props.js`, `ship/fittings.js`, `ship/middle.js`, `ship/modern.js`, `ship/cushion.js`, `ship/shops.js`, `ship/home.js`, `ship/signs.js`, `ship/bedding.js`, `lib/chance.js`, `lib/numbers.js`
