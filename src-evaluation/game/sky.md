# game/sky.js

[Source](../../src/game/sky.js) · 252 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 7 | 7 |

**What it does.** The shows in the planetariums: three skies, the lines between the stars, and a voice on a tape.
**Names.** *(corrected, see below)* In `place`, `seed` is the height angle, `loaded` a direction, `from` the compass angle: three plain wrong names in ten lines. `first` in `update` is when the lines begin to be drawn. `env.dome.loaded` is four numbers about the size of the dome (`size`), and `render/numbers.js` reads it under that name. `dome.V` was left short.
**Shortcomings.** The formatter tore the tables of stars apart in the middle of a pair. The first line of the file is an import that stands above the header comment.
**Good.** Only the data and the clock are here; drawing is the shader's.

<!-- first scores 9 7 6 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `seed` → `height`, `from` → `compass`, `loaded` → `dir`, `first` → `linesFrom`, `dome.loaded` → `dome.size`, `dome.V` → `dome.height`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `lib/chance.js`
- **Bound but never used:** `room` (const, line 186)
