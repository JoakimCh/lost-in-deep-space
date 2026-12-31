# ship/props.js

[Source](../../src/ship/props.js) · 1759 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 7 | 8 | 6 | 7 |

**What it does.** The table `PROPS` of furniture and machines, and the parts everybody borrows: cable, pipe, valve, gauge, screen, keys, small lamps, clutter, curtain, towel, crate, egg shell.
**Names.** *(corrected, see below)*
- `y0` is an angle in at least ten places (fan, handwheel, rings, flanges), a height in others, and the start of a cable in `cable`.
- `cable(site, y0, back, sag)` goes from `y0` to `back`: two points.
- In `front_` the arguments are `y1` (a colour), `breadth`, `wide` (left and right edge).
- `kind` in `pipe_` is the radius of the bend, `deep` a direction, `x0` a point.
- `line`, `column`, `width`, `place` change meaning from piece to piece. `STONE` in `longtable` is steel.
- In `cabinet` `dice` of the room is called `ownDice`, while `dice` is the piece's own. The same in `fridge`.
- `site.plan.K` is one letter for metres per cell.
- `airlock`, `heat` and `air` read well.
**Dead or redundant.** `1.57 * 0` and two minus signs that cancel in `wc_`; `-.0`; an unused `thisKindOf` beside `kindOf`; `STEEL` set and set again in a few places. `directory` still takes `text` as an argument although the file imports it.
**Shortcomings.** 1750 lines, and 60 files import it, so it can never be loaded alone and imports go round in circles (`props` needs `home`, `home` needs `props`). The parts everybody borrows (cable to clutter) belong in a file of their own; then most files would need only that. Comments stand one item off ("for bullets (game/steam.js)...", "closed behind, for a sofa...", "what the old, closed front took").
**Good.** Four life-support machines share a cabinet and differ in what stands beside it, so he learns to tell them apart from across the room.

<!-- first scores 8 7 5 6 6 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `y0` → `from` or `x0`, `back` → `to` or `dir`, `kind` → `bend`, `deep` → `leg`, `y1` → `tint`, `breadth` → `left`, `wide` → `right`, `STONE` → `TOP_STEEL`, `ownDice` → `roomDice`, `x0` → `points` or `point`.

## Facts from the code

- **Used by:** `game/brood.js`, `models.js`, `ship/bathroom.js`, `ship/berth.js`, `ship/boat.js`, `ship/botbay.js`, `ship/cabin.js`, `ship/closet.js`, `ship/coldwall.js`, `ship/corner.js`, `ship/craft.js`, `ship/family.js`, `ship/flying.js`, `ship/food.js` and 38 more
- **Imports:** `ship/made.js`, `ship/home.js`, `ship/tanks.js`, `ship/desk.js`, `ship/ward.js`, `ship/carton.js`, `ship/tools.js`, `ship/joiner.js`, `ship/gear.js`, `ship/screens.js`, `ship/pile.js`, `ship/cells.js`, `ship/geo.js`, `ship/signs.js` and 6 more
- **Bound but never used:** `broad` (const, line 114), `dice` (const, line 880), `dice` (const, line 891), `dice` (const, line 1072), `dice` (const, line 1405), `dice` (const, line 1439)
