# render/farmemory.js

[Source](../../src/render/farmemory.js) · 385 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 7 | 7 | 7 | 7 |

**What it does.** Paints what lies outside the windows (the hull, the galaxy, one cloud on either side) a few tiles at a time into a panorama that also stores distance. The finished picture looks it up instead of drawing it. Standing still it gets clearer; walking it is painted from where he will be. With a telescope the spare picture is spent on the small piece he looks at.

**Bugs** *(corrected, see below)*
- **The telescope throws.** `peek` reads `this.aim.dir` (line 263), but `game/game.js:1209` sets `renderer.far.aim = { depth: …, half }`. `octE(undefined)` then fails with a TypeError. The key was `d` on both sides before the renaming. Fix: `dir` in `game/game.js`.

**Names** *(corrected, see below)*
- `off` is three things in one class: a shift along z, a function that measures how far a place is from the middle, and part of `win`.
- `tile` is a tile, the zoom of the telescope (`win.tile`) and how many looks there have been (`this.tile`).
- `share` is a tile number in the last loop. `speed` in `octE` is a sum of lengths. `this.j` is the jitter, `tpf` tiles per picture.

**Shortcomings**
- The shader knows the size of the ship as numbers (335.6, 42, -3, 2600, 34). The ship can now have any size (`set(…, off)` shifts for it). Height and length of the painted hull do not follow.
- `octE` exists here in JavaScript and in `render/lib` as a shader. That is needed, but neither mentions the other.

**Good.** The idea itself, and comments that say what was measured.

<!-- first scores 4 7 7 7 6 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Bugs:** fixed, in `game/game`.
- **Names:** `speed` → `sum`.

## Facts from the code

- **Used by:** `render/renderer.js`
- **Imports:** `render/lib.js`, `lib/gpu.js`
