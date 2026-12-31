# ship/town.js

[Source](../../src/ship/town.js) · 422 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 8 |

**What it does.** The diner, the cinema and the arcade as whole rooms, neon signs, and the photo booth.
**Names.** *(corrected, see below)* `lay` in the booth's `lamp` is the rest of the arguments. In `diner`, `width` and `count` are the ends of the counter; `away` in a colour's `map`. In `mall`, `HALF` is an angle, `corner1..3` points of the water, `nextBooth` a counter.
**Dead or redundant.** `ownDice.pick(titles)` throws the dice and drops the result. `booth` need not be exported.
**Shortcomings.** Three rooms of 100 to 150 lines each. The cinema turns its frame with three nested moves that a small helper would explain.

<!-- first scores 9 8 7 7 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `lay` → `rest`, `width` → `counterStart`, `count` → `counterEnd`, `away` → `v`, `HALF` → `angle`, `nextBooth` → `boothNumber`, `corner1` → `nextRim`.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `ship/theatre.js`, `ship/diner.js`, `ship/lookout.js`, `ship/geo.js`, `ship/props.js`, `ship/signs.js`, `ship/shops.js`, `ship/cushion.js`, `lib/chance.js`
- **Exported, imported by nobody:** `booth` (local 5)
- **Bound but never used:** `roomHeight` (const, line 101), `wallThick` (const, line 101), `u` (param, line 142), `roomHeight` (const, line 196), `wallThick` (const, line 306)
