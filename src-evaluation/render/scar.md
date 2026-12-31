# render/scar.js

[Source](../../src/render/scar.js) · 281 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 7 | 8 | 8 |

**What it does.** Two see-through materials: marks on a surface (bullet holes, craters, torn wood, scrapes, soot, blood) and what is in the air for a moment (sparks, smoke, flash, fireball, rings on water).

**Names.** *(corrected, see below)* The parameter of `ROOMS`, `TORCH` and `LAMPS` is called `float`; it is a piece of shader code to run for each lamp.

**Shortcomings**
- The table at the top stops at kind 5 (scar) and kind 2 (air). In use are also 6 soot, 7 a glancing hit, 8 and 9 splashes, 10 the crowbar, and in the air 4 a fireball and 5 a ring. Whoever adds one must read the shader first.
- The noise `vn2` is a copy, see `render/glass`.

**Bugs.** None found.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `float` → `each`.

## Facts from the code

- **Used by:** `game/impact.js`
- **Imports:** `render/lib.js`
