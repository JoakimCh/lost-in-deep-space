# ship/sheets.js

[Source](../../src/ship/sheets.js) · 221 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 8 | 7 |

**What it does.** Wears down a poster: ragged edge, tears, folds, stains and fading in its own picture, and a sheet whose outline is really cut. Runs in a worker.
**Names.** *(corrected, see below)* `radius`, `innerGreen` and `innerBlue` are red, green and blue: the first is plainly wrong. `green` in `noise` is the grid of chances, `index` its strength, `ease` a fine noise, `tape` a tear, `step` the usual smoothstep, `triangle` how far in the edge lies, `third` the next corner.
**Good.** One field of noise read at many places and sizes: cheap. Edge and picture use the same function `inside`, so they always match.

<!-- first scores 9 7 5 8 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `radius` → `red`, `innerGreen` → `green`, `innerBlue` → `blue`, `green` → `grid`, `ease` → `fineNoise`, `tape` → `tear`, `triangle` → `inward`, `third` → `nextCorner`, `step` → `smooth`.

## Facts from the code

- **Used by:** `ship/pictures.js`
- **Imports:** `ship/geo.js`, `ship/posters.js`, `lib/chance.js`, `lib/numbers.js`
