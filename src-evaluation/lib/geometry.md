# lib/geometry.js

[Source](../../src/lib/geometry.js) · 176 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 9 | 8 |

**What it does.** A shape as lists of numbers (`Attribute`) and an index (`Geometry`): sending changed parts to the chip, bounds, a copy round its own middle, and `crowd` for many instances of one shape.

**Possible bugs** *(corrected, see below)*
- `centred()` shares every list but the positions with the original, buffers included. `dispose()` on either takes them from the other too; they are sent again when next drawn, so it costs time and does not break anything.
- `crowd` does not check that `things` fits in the lists. Too many would draw past the end of the instance buffer.

**Names** *(corrected, see below)*
- `Attribute.send`: `count` is how many numbers fit in four bytes, while `this.count` is the number of corners. `perWord` or similar.
- `boundingSphere`: `cells` is the middle of the box. **Wrong name** (from `c`). `centred()` calls the same thing `mid`.
- `index` runs over the three axes in `bounds`, in a class whose `index` is the triangle list: `axis`.
- `four(array, i, x, y, z, width)`: the fourth number is not a width in general: `w`.
- The comment above `crowd` still says `put(a, i)`; it is `put(thing, places, hows, i)`.

**Shortcomings.** `crowd`'s first argument `herd` comes from the animals but is used for drips, brass and more: `{ mesh, geometry, ip, ia }` deserves a class or a neutral name.

<!-- first scores 9 8 6 9 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Bugs:** fixed, the second one.
- **Names:** `count` → `perWord`, `cells` → `middle`, `index` → `axis`.

## Facts from the code

- **Used by:** `game/brass.js`, `game/cats.js`, `game/cinema.js`, `game/drips.js`, `game/fauna.js`, `game/impact.js`, `game/shards.js`, `game/tram.js`, `game/walkers.js`, `game/welders.js`, `render/shape.js`
- **Imports:** `lib/maths.js`, `lib/gpu.js`
