# ship/leak.js

[Source](../../src/ship/leak.js) · 158 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 8 |

**What it does.** Where a ceiling drips: a pail, a pot or a bowl under it where somebody cared, a puddle elsewhere.
**Names.** *(corrected, see below)* `rough` is which side of the corridor in `leaks`, and how uneven the rim is in `pool`. `along` and `across` are phases in `pool`, places in `leaks`. `profile` is a radius in `pool`, a line of points in the vessels, and a crossing in the search. `firstVertex` runs over all vertices: it is `vertex`.
**Shortcomings.** `NOT` lists rooms by name outside `src/rooms`. The colour of the pail is caught by replacing `dice.pick` for a moment and deleting it again: clever, and a trap; the vessel could simply return its colour. Two loops inside each other both count in `index` (harmless).
**Good.** The puddle takes the tiles of the floor under it. The kind of vessel depends on whether anybody lived there.

<!-- first scores 9 8 7 7 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `along` → `phaseA`, `across` → `phaseB`, `rough` → `farSide`, `profile` → `reach` or `crossing`, `firstVertex` → `vertex`.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `ship/geo.js`, `ship/shared.js`, `lib/chance.js`
- **Bound but never used:** `x` (param, line 17), `z` (param, line 17), `roomHeight` (param, line 97)
