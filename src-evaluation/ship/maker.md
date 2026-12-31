# ship/maker.js

[Source](../../src/ship/maker.js) · 426 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 7 |

**What it does.** The model maker's bench with the drawing, the half-planked ship and the lens; and the table among the jars.
**Names.** *(corrected, see below)* `wood` is the share along the hull in `fishShape`, `at`, `curveAt`..., the colour in the jars and boxes, and the share along a tube. `angle` is a profile in the `spin` loops, the thickness in `draw`, and a shift in `forwardBy`. `normal` in `put` is the name of an instrument. `[turn, count]` in the stern are x and y. `list` = length, `SEAT` = height of the keel. `seed` in `slab` is a site.
**Shortcomings.** `maker` is 270 lines. `spin` profiles are written one segment at a time.
**Good.** The drawing and the model use the same lines (`fishShape`) as the finished ship in odd.js.

<!-- first scores 9 8 6 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `wood` → `share`, `angle` → `thick` or `profile` or `shift`, `normal` → `instrument`, `turn` → `x`, `count` → `y`, `list` → `long`, `SEAT` → `KEEL`, `seed` → `shelfSite`.

## Facts from the code

- **Used by:** `ship/odd.js`
- **Imports:** `ship/geo.js`, `ship/shared.js`, `ship/lab.js`, `ship/signs.js`, `lib/chance.js`, `lib/numbers.js`
