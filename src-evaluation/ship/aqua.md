# ship/aqua.js

[Source](../../src/ship/aqua.js) · 392 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 7 | 8 | 6 | 7 |

**What it does.** Fish tanks: the large one in the aquarium hall, one in a cabinet, a narrow one at home; and what a dry tank looks like.
**Names.** *(corrected, see below)* `ix`, `iz` are the size in steps, as the shader needs it (the comment says so). `list` is a length, in `dry` the length of a fish. `skin` is a point and a gap. `halfDeep` in `fishbowl` is the colour of brass. `rows`, `columns` are how many plants and stones. `leftRight` and `side` are the two ends and the two long sides.
**Shortcomings.** `dry` is 170 lines: sand, stones, weed, bones, pot and dirt on the glass could each be a function. The number of the material's variant (`132 + ix + 12 * iz + 60`) is taken apart again in the shader in `render/lib.js`; nothing warns if only one of the two is changed.
**Good.** The dry tank uses dice of its own, so that it does not change the rest of the room.

<!-- first scores 8 7 6 6 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `list` → `long`, `halfDeep` → `brass`, `skin` → `point` or `gap`, `columns` → `plants`, `rows` → `stones`, `leftRight` → `end`.

## Facts from the code

- **Used by:** `game/shards.js`, `ship/crops.js`, `ship/rooms.js`
- **Imports:** `ship/geo.js`, `ship/cushion.js`, `ship/signs.js`, `ship/keeper.js`, `lib/chance.js`
- **Bound but never used:** `GLOW` (const, line 9)
