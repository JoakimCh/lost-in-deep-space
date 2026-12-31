# ship/desk.js

[Source](../../src/ship/desk.js) · 180 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 8 | 8 | 7 | 7 |

**What it does.** The control desk with its cheeks, cupboards, plates of buttons, gauges and sliders, and the screens in its face.
**Names.** *(corrected, see below)* In `over`, `[depth0, high0]` and `[depth1, phase]` are heights and depths the wrong way round: `EDGE` says [height, depth], so `depth0` is a height and `high0` a depth. `left` and `width` are the two inner edges. `ownDice` is the room's dice and `dice` the desk's own: exactly the wrong way round.
**Good.** The outline of the cheek is one list, used for the edge and the two sides.

<!-- first scores 8 8 6 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `depth0` → `y0`, `high0` → `z0`, `depth1` → `y1`, `phase` → `z1`, `dice` → `deskDice`, `ownDice` → `roomDice`, `left` → `left`, `yA` → `height0`, `zA` → `depth0`, `yB` → `height1`, `zB` → `depth1`.

## Facts from the code

- **Used by:** `ship/machinery.js`
- **Imports:** `ship/geo.js`, `ship/signs.js`, `lib/chance.js`
