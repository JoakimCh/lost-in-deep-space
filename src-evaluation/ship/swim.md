# ship/swim.js

[Source](../../src/ship/swim.js) · 127 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 9 | 8 |

**What it does.** Flags over the pool, a board of records, a pace clock.
**Names.** *(corrected, see below)* In `flags`, `at(seed)`, `innerSeed` and the inner `seed` are places along the rope and hide the real seed; `minutes` is a point; `edge` the height of the floor. In `pace`, `name` is an angle. `row(otherStr, innerStr, str)` are event, name and time.

<!-- first scores 9 8 6 9 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `seed` → `along`, `innerSeed` → `along`, `minutes` → `point`, `edge` → `floorY`, `name` → `angle`, `otherStr` → `event`, `innerStr` → `name`, `str` → `time`.

## Facts from the code

- **Used by:** `ship/bath.js`
- **Imports:** `ship/geo.js`, `ship/signs.js`, `lib/chance.js`, `lib/numbers.js`, `ship/names.js`
