# ship/folding.js

[Source](../../src/ship/folding.js) · 253 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 7 | 7 |

**What it does.** The laundry's folding table with stacks, a shirt, odd socks and crumpled cloth, and the canvas cart.
**Names.** *(corrected, see below)* `halfLong` is an angle in `crumple` and `cart` and a place in `sock` and `shirt`. `beforeX` in `crumple` is how flat the heap is, `across` a phase. `width` in `folding` is -1 or 1: which end is finished. `parts` is a colour. `cloth(geo, cloth, ...)` has a parameter with its own name. The comment says "a = half its length", which is `breadth`.
**Good.** Finished at one end, the work in the middle, the leftovers at the other: the table tells what somebody was doing.

<!-- first scores 9 7 6 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `cloth` → `color`, `parts` → `color`, `across` → `phase`, `beforeX` → `flat`, `halfLong` → `angle` or `hereX` or `x`, `width` → `end` or `finished`, `breadth` → `halfLong`, `cloth (parameter)` → `color`.

## Facts from the code

- **Used by:** `ship/craft.js`
- **Imports:** `ship/geo.js`, `ship/lock.js`, `ship/signs.js`, `lib/chance.js`, `lib/numbers.js`
