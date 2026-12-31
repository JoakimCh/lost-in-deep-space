# ship/ingle.js

[Source](../../src/ship/ingle.js) · 541 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 7 |

**What it does.** The living room nobody listed: electric fire, mantelpiece with clock and painting, chest of drawers with radio, and the seat before the fire.
**Names.** *(corrected, see below)* `ROUND` is how bright a brick, an ember or a log is, and in the table the exponent of its outline: capital letters and meaning are both wrong. `log(halfWide, lean, angle)` takes two ends and a radius. `top(y0, y1, halfWide, lean, wood)`: `lean` is half the depth. `side(...)`: a wall of the opening; `angle => angle * ...` there is a colour. `scale` in `row` is where a knob sits. `phase` in the basket is a place. `halfZ` in the painting is the height of the horizon; `clamp` is the clouds.
**Shortcomings.** `fireplace` is 240 lines, `fireside` 170. The comment above `fireside` ends in a stray "a fringe".
**Good.** The flex in the corner gives the fire away. The note that a mirror was tried here and what it cost.

<!-- first scores 9 8 6 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `ROUND` → `shade` or `glow` or `squareness`, `lean` → `end` or `halfDeep`, `angle` → `radius` or `v`, `halfZ` → `horizon`, `clamp` → `clouds`, `scale` → `knobX`, `start` → `from`.

## Facts from the code

- **Used by:** `ship/odd.js`
- **Imports:** `ship/geo.js`, `ship/cushion.js`, `ship/clocks.js`, `ship/reading.js`, `lib/chance.js`
- **Bound but never used:** `u` (param, line 58)
