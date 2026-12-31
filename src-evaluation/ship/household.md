# ship/household.js

[Source](../../src/ship/household.js) · 242 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 7 | 8 | 8 |

**What it does.** The stacks of containers in the holds, and the open one with a family's things tied down for the arrival.
**Names.** *(corrected, see below)* `strap(place, words)`: `words` is half the width of the strap; the comment for it ("w is half its width") stands at the top of the function instead. `code` is what is painted on a container.
**Good.** The label says how many persons.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `words` → `half`, `code` → `painted`.

## Facts from the code

- **Used by:** `ship/clockmaker.js`, `ship/family.js`, `ship/reading.js`, `ship/rooms.js`, `ship/supper.js`
- **Imports:** `ship/geo.js`, `ship/props.js`, `ship/signs.js`, `ship/box.js`, `ship/carton.js`, `ship/bedding.js`, `ship/street.js`, `lib/chance.js`
- **Bound but never used:** `dice` (param, line 47)
