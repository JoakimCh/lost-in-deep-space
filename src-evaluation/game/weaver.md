# game/weaver.js

[Source](../../src/game/weaver.js) · 650 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 7 | 8 | 6 | 7 |

**What it does.** The big spider of the air tunnels: feels him walk, comes along the wall, fears the lamp, or does not.
**Bugs, caused by the renaming.** *(corrected, see below)*
1. The constructor stores the renderer as `round`, but lines 363, 546 and 549–550 use `this.renderer`: an error in the first picture with a weaver in it.
2. `TUBE[…].renderer` (lines 222, 372, 561) is the **radius** of the tunnel: the field is `radius` in `ship/tunnels.js`. The old name of both was `R`, and one of them took the other's.
**Dead or redundant.** Nothing in the new ship sets `room.lair` or `room.web`, so no weaver is ever made and the two mistakes above are not seen. See the overview: either the planner gives tunnels a lair, or this file, most of `ship/lair.js` and a row of marks in `record.js` have no use.
**Names.** *(corrected, see below)* `insulin` is how far it is **in** its hole. The weaver is called `loaded` all through `update`. `ahead` and `margin` are places. `mesh` in `silk` is the measure of the tube.
**Shortcomings.** `add` has an exception for one exact place in the old ship (deck 26, some cells).

<!-- first scores 3 7 5 6 5 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Bugs:** fixed, both.
- **Names:** `loaded` → `weaver`, `ahead` → `middle` or `across`, `margin` → `x`, `mesh` → `tube` or `next`, `along` → `doorKey`, `insulin` → `inHole`.
- The animal lives on the ship again: one in some of the large tunnels, and a smaller one in some of the ducts above the corridors (`ship/webs.js`). `settle` places it, `inside` says whether he is in there with it. A small one never goes mad.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `render/poses.js`, `ship/geo.js`, `game/fauna.js`, `game/insects.js`, `ship/tunnels.js`, `ship/lair.js`, `lib/chance.js`
- **Bound but never used:** `i` (param, line 117), `mesh` (const, line 575)
