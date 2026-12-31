# ship/cushion.js

[Source](../../src/ship/cushion.js) · 110 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 7 | 7 |

**What it does.** One stuffed cushion: round edges, crowned where nobody sat, hollow where somebody did, channels, piping and a tear.
**Names.** *(corrected, see below)* This is the file where the invented names hurt most. `side(place, list)`: `list` is half the width, and inside it another `side` is a sign. `at(innerPlace, place)` are the places across and along. `otherDeep` is the depth because `deep` was taken by the depth of the channels. `sideways` in the tear is a point. `count = .74` is where the round edge starts. `otherStepsU` is the wish, `stepsU` what is used.
**Good.** The weave follows the way along the cloth, with the reason written beside it.

<!-- first scores 9 7 5 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `side` → `sign`, `list` → `half`, `count` → `edgeFrom`, `innerPlace` → `across` or `crosswise`, `place` → `along`, `otherDeep` → `depth`, `otherStepsU` → `wishU`, `otherStepsV` → `wishV`, `sideways` → `point`.

## Facts from the code

- **Used by:** `ship/aqua.js`, `ship/cab.js`, `ship/family.js`, `ship/furniture.js`, `ship/gear.js`, `ship/goods.js`, `ship/home.js`, `ship/ingle.js`, `ship/lock.js`, `ship/middle.js`, `ship/over.js`, `ship/parlour.js`, `ship/playroom.js`, `ship/shower.js` and 2 more
- **Imports:** `ship/made.js`, `ship/geo.js`
