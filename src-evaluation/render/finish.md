# render/finish.js

[Source](../../src/render/finish.js) · 419 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 8 | 8 |

**What it does.** All that happens after the scene is drawn: glow, a measurement of how bright it is, and the last pass with colours, grain, sharpening, water, and space behind the windows (`recall`, `stars`, `narrow`).

**Names** *(corrected, see below)*
- In `measured`, `alpha` is the sum and `width` the sum of the weights. Two of the most misleading names in this folder.
- `uint16Array`, `uint8ClampedArray` name the type, not the thing (`halves`, `dots`).
- `innerSampler` is the only sampler there.

**Shortcomings**
- The edge settings are made by replacing text in the shader (`FINAL.replace('* .25) * .9, lo, hi)', …)`), and `SOFT` is changed by three regular expressions. If somebody formats the shader the replacement silently does nothing. Marks such as `/*soft*/` are safer, and are already used in one place.
- `recall` is long and hard; the comments make it possible to follow.

**Bugs.** None found.

<!-- first scores 9 7 6 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `uint16Array` → `halves`, `alpha` → `sum`, `uint8ClampedArray` → `dots`, `innerSampler` → `smoothSampler`.

## Facts from the code

- **Used by:** `render/renderer.js`
- **Imports:** `lib/gpu.js`, `lib/maths.js`, `render/lib.js`
