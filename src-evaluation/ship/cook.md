# ship/cook.js

[Source](../../src/ship/cook.js) · 326 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 8 |

**What it does.** Kitchen things: burners, knobs, slots, pans on a rail, the tilting kettle, oven controls, two deep sinks.
**Names.** *(corrected, see below)* The names of the chances are one step off: `diceFor('sink')` is for the slots, `'pan'` for the rail, `'oven'` for the kettle, `'hood'` for the oven controls, `'crumbs'` for the sink. They work, but nobody would guess them. `[wide, index, width, depth]` are four edges. `burners_`, `flue_`, `kettle_`, `trough_` are the drawing itself behind a wrapper of the same name.

<!-- first scores 9 8 7 7 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `wide` → `x0`, `index` → `z0`, `width` → `x1`, `depth` → `z1`, `burners_` → `drawBurners`, `flue_` → `drawFlue`, `kettle_` → `drawKettle`, `trough_` → `drawTrough`.

## Facts from the code

- **Used by:** `ship/food.js`
- **Imports:** `ship/made.js`, `ship/geo.js`, `lib/chance.js`
- **Bound but never used:** `geo` (const, line 244), `i` (param, line 264)
