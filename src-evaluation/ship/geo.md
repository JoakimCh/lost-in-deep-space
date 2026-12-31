# ship/geo.js

[Source](../../src/ship/geo.js) · 1370 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 6 | 7 |

**What it does.** The drawing kit everything on the ship is made with: boxes, plates, cloth, cylinders, tubes, trunks, turned shapes, lumps and leaves, all into one mesh per room. It also keeps the boxes he bumps into, the list of things that can break, what is really made of what, and which triangles need the expensive shader.
**Names.** *(corrected, see below)* Clear on the outside (`slab`, `cyl`, `tube`, `at`, `own`, `back`), poor on the inside:
- `VARIANT` holds the vector functions and is exported as `V`. It has nothing to do with `variant`, the fourth byte of a material, and in the code a `variant` is a third thing: a direction.
- `corner` and `turn` are the two vectors handed to them; `corner` is an angle in `cyl`, `tube` and `lathe`, and the number of a vertex a few lines on.
- `ways` is a length in `cyl` and `long`, a layer in `carry`, a list of points in `cords`, and the last index in `curve`.
- `size` in `carry` says which way a face looks (true or false). `kind` there is six numbers of a mapping. `lobes` is the normal of a cloth in `sheet` and a block length in `boxesOf`.
- `distance` in `sphereOf` is the largest x; the other five are `x0`, `y1` and so on.
- `how` in `set` is how it is worn, in the shapes a shift of the picture.
- Options still have one letter: `press({ c })`, `stem({ n })`.
**Dead or redundant.** `FAR` and `isRare` are exported and used only here. `VOX` is passed on for no reason.
**Shortcomings.** Material numbers are written out (`=== 10`, `22`, `19`) although `MATERIAL` stands in the same file. Two comments share one place above `TILED`: the first belongs to `plank`, further down. The header says the class is tiny; it has 1150 lines and several subjects (shapes, colliders, breakable things, wear that runs on). `FAR` and `rareOf` and `boxesOf` could be a file "what is drawn when".
**Good.** Every shape throws its dice whether the phone leaves things out or not. `cyl` and `box` take care of level of detail in one place, so the rooms do not have to. `long` splits neighbours alike, so no gaps.

<!-- first scores 9 7 6 6 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `variant` → `alongV` or `outward` or `dir`, `ways` → `long` or `layer` or `strands` or `last`, `size` → `upper`, `lobes` → `blockLength` or `normal`, `distance` → `x1`, `this.c` → `this.color`, `option c` → `cut`, `option n` → `lobes`, `L` → `layer`.

## Facts from the code

- **Used by:** `game/acoustics.js`, `game/air.js`, `game/arms.js`, `game/balls.js`, `game/birds.js`, `game/body.js`, `game/boot.js`, `game/brass.js`, `game/brood.js`, `game/cats.js`, `game/chalk.js`, `game/crane.js`, `game/crawl.js`, `game/doorlights.js` and 172 more
- **Imports:** `ship/core.js`
- **Exported, imported by nobody:** `isRare` (local 1), `FAR` (local 6), `VOX` (local 1)
- **Bound but never used:** `caps` (param, line 900)
