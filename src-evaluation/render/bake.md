# render/bake.js

[Source](../../src/render/bake.js) · 531 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 8 | 8 |

**What it does.** Makes all materials on the graphics chip at the start: 15 layers (paint, steel, rust, deck plate, grating, rubber, moss, flesh, bark, cloth, tile, soil, timber, wallpaper, carpet). For each a picture of colour and height, one of slope, roughness and metal, and a close-up of scratches and threads.

**Names.** *(corrected, see below)* In the shaders the short names are fine, they are local and beside a comment. In JavaScript `fullTexture` is the height map, `otherTexture` the close-ups, `ping` and `pong` are not a ping-pong but the two results A and B, `point` holds the three numbers for one layer, `scale` is steepness.

**Dead or redundant**
- `gone` is always 0 in the tile layer. Three lines of the shader still work with it. The missing tiles are done in `uber` now.
- `17.3 * f32(i) * 0.` in `fbm` is always 0.

**Shortcomings**
- The order of the layers is kept by hand in five places: `PASS1`, `CLOSE1`, `CLOSE`, `bump` here, and `LMAP` and `USC` in `render/lib`. A single list of layers with a name for each would make a new material safe to add.
- The comment "hair cracks in the glaze" stands above layer 4, which is grating. It belongs to layer 10.
- The small buffers made per layer are never destroyed. That costs next to nothing.

**Bugs.** None found.

<!-- first scores 9 7 7 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `ping` → `textureA`, `pong` → `textureB`, `fullTexture` → `heightMap`, `otherTexture` → `closeUps`, `scale` → `steepness`, `point` → `numbers`.

## Facts from the code

- **Used by:** `render/renderer.js`
- **Imports:** `lib/gpu.js`
