# ship/crops.js

[Source](../../src/ship/crops.js) · 604 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 8 | 8 | 6 | 7 |

**What it does.** What grows or swims in the grow bays: tomatoes, wheat, citrus, herbs, flowers, seedlings, strawberries, mushrooms and fish tanks. `CROPS[name]` stands in the middle of the floor, `cropWall(name)` against a wall.
**Names.** *(corrected, see below)* The kit is called `kit` in some functions and `key` in others. `otherHigh` is the height of a plant and `high` how far it leans out. `gone` and `no` both mean that nothing grows there. `innerColors` and `colors` are the same list.
**Dead or redundant.** In `flowers`, `dice.shuffle(...) ?? 0` followed by `innerColors || [...]`: a shuffled list is never empty, so the second list is never used.
**Shortcomings.** `cropWall` has two branches that do the same, apart from the crops they name. `each` pushes and pops for every row, which is neat.
**Good.** Every plant decides whether it is gone, but throws its dice either way, so the rest of the bed stays the same.

<!-- first scores 8 8 6 6 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `key` → `kit`, `otherHigh` → `height`, `high` → `lean`, `no` → `gone` or `missing`, `innerColors` → `wanted`.

## Facts from the code

- **Used by:** `ship/variants.js`
- **Imports:** `ship/geo.js`, `ship/aqua.js`
- **Bound but never used:** `site` (const, line 208), `x` (let, line 389), `dice` (const, line 488)
