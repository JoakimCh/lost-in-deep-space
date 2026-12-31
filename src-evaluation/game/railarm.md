# game/railarm.js

[Source](../../src/game/railarm.js) · 418 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 7 | 8 | 6 | 7 |

**What it does.** The robot arms that run on a rail under the ceiling: in the robot bays and in the operating room. They work, notice him, look at him and tilt their head.
**Names.** *(corrected, see below)* The renderer is called `round` in the constructor. `ease` is the name of a piece or an axis. `this.geo` is a list of shapes. `lower` in `work` turns a place into one relative to the camera; it is `toScene` elsewhere in the file. `innerHand` is the direction from shoulder to hand.
**Shortcomings.** `if (job === 'surgery') continue` inside the part that throws sparks leaves the rest of that arm out of that picture, so it stands still for one frame. Hard to see, but not meant. The arm solver (`work`) is the same sum as in `arms.js` and `walkers.js`.

<!-- first scores 8 7 6 6 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `innerHand` → `reaching`, `ease` → `piece` or `axis`, `lower` → `relative`, `this.round` → `this.renderer`.
- An arm that is operating is moved and drawn like the others, whether or not it throws sparks.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `lib/maths.js`, `lib/things.js`, `ship/geo.js`, `render/shape.js`, `ship/rail.js`, `game/items.js`, `lib/chance.js`, `lib/numbers.js`
