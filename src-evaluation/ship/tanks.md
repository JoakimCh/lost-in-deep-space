# ship/tanks.js

[Source](../../src/ship/tanks.js) · 132 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** A pressure tank with manhole, level glass, drain and a label that is bent round the shell.
**Names.** *(corrected, see below)* `at(a, y, hereY)`: the last is a radius, also in `hoop`. `width` is the radius of the tank. `source` is a corner's number, `lay` the middle, `lev` the level, `lum` whether the paint is light.
**Shortcomings.** `pipe`, `valve`, `gauge`, `rose` are handed over to avoid a circular import with props.js.

<!-- first scores 9 8 6 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `hereY` → `radius`, `a` → `angle`, `width` → `tankRadius`, `source` → `vertex`, `lay` → `middle`, `lev` → `level`, `lum` → `light`, `y` → `axis`.

## Facts from the code

- **Used by:** `ship/machinery.js`
- **Imports:** `ship/made.js`, `ship/geo.js`, `ship/signs.js`, `lib/chance.js`, `lib/numbers.js`, `lib/vectors.js`
