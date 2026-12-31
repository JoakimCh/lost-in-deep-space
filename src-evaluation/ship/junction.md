# ship/junction.js

[Source](../../src/ship/junction.js) · 88 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 8 | 8 |

**What it does.** Junction boxes and district boards, each a real part of the ship's grid; open and dead, or shut with a small lamp.
**Names.** *(corrected, see below)* `use: (tint, piece)` are the kind of use and the place, not a colour and a piece. `{ id: part }` calls the number of the part `part`. One-letter `a` for how far the door stands open.
**Shortcomings.** Swaps `site.dice` and `geo.dice` by hand, where others use `geo.loose`.
**Good.** What is wrong with a part is what is seen on it: flooded, burnt, fuses gone.

<!-- first scores 9 9 7 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `tint` → `kind`, `piece` → `pos`, `part` → `id`, `a` → `opened`.

## Facts from the code

- **Used by:** `ship/raise/furnish.js`, `ship/raise/kit.js`, `ship/raise/shell.js`, `ship/raise/voxels.js`, `ship/raise/walls.js`, `ship/raise/wells.js`
- **Imports:** `ship/geo.js`, `ship/props.js`, `ship/fittings.js`, `ship/signs.js`, `lib/chance.js`
