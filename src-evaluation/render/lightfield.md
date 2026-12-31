# render/lightfield.js

[Source](../../src/render/lightfield.js) · 534 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 8 | 8 |

**What it does.** The indirect light. A box of voxels (4 per metre) follows him through the ship; rays are traced in it a slice at a time and averaged into a coarse grid of light. Haze, soft shadows and reflections read the same grid. `cut` throws the average away in a room whose lamps have just changed.

**Names** *(corrected, see below)*
- `normal` is the size of a box, in `fill`, `writeRoom`, `door` and `upload`. It is the most repeated wrong name here.
- `count` in `copy` is where a row ends, `wide` in `blank` is a z, `target` in `recenter` is how far the window moved, `before` the strip that is new.
- `ubs`, `fogp`, `solo` are short but bearable.

**Dead or redundant.** `this.uniforms` (line 318) is a buffer nobody writes or reads.

**Shortcomings**
- `brief` and `nobeam` are set from outside (`renderer`, `game`) on the object. The comment above `update` describes them as if they were its arguments.
- The grid sizes (192, 48, 96, 24) stand in the shaders as numbers although `VOXELS` and `PROBES` exist.

**Bugs.** None found.

<!-- first scores 9 7 6 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `normal` → `size`, `target` → `shift`, `before` → `strip`, `wide` → `cellZ`, `count` → `rowEnd`.
- The buffer nobody used is gone.

## Facts from the code

- **Used by:** `render/renderer.js`
- **Imports:** `render/lib.js`, `lib/gpu.js`, `ship/core.js`
