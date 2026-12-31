# render/renderer.js

[Source](../../src/render/renderer.js) · 328 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 7 | 7 |

**What it does.** Starts the graphics chip, makes all parts of the picture, and calls them in the right order for each picture. It also holds what others set: `lamps`, `flash`, `env`, `origin`.

**Names** *(corrected, see below)*
- Line 102: `{ A: heights, B: colors, C: pictures }`. `A` is colour with height, `B` is slope, roughness and metal, `C` the close-ups. `colors` is the one that holds no colours.
- `innerGiven`, `thisLamps`, `thisShow`-like names say nothing. `distance` in `resize` is the pixel ratio.
- `many` is the material of everything that moves in numbers; `herd`, its name in the shader, is better.

**Shortcomings.** The renderer is also the place where the game hangs its hooks (`preDraw`, `preShadow`, `preLamp`, `postShadow`, `onLost`, `picks`, `halves`) and its state. They are set from outside and listed nowhere.

**Bugs.** None found here. `far.aim` is set wrongly by `game/game` (see `render/farmemory`).

<!-- first scores 9 7 6 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `colors` → `slopes`, `heights` → `colorsAndHeights`, `pictures` → `closeUps`, `distance` → `dotRatio`, `thisLamps` → `lamps`, `innerGiven` → `moverGiven`.

## Facts from the code

- **Used by:** `main.js`
- **Imports:** `lib/maths.js`, `lib/things.js`, `lib/gpu.js`, `lib/material.js`, `lib/carry.js`, `lib/send.js`, `render/lib.js`, `render/gfx.js`, `render/pick.js`, `render/bake.js`, `render/lightfield.js`, `render/shade.js`, `render/farmemory.js`, `render/numbers.js` and 5 more
