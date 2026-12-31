# ship/shared.js

[Source](../../src/ship/shared.js) · 199 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 8 | 8 |

**What it does.** The wall of a shared galley: mugs on hooks with names, tins, whose turn it is, notes and cloths. Also `spin`, one band of a turned shape.
**Names.** *(corrected, see below)* `u` is a glaze colour in `mug`, `normal` the lines of a note, `place` a list of numbers, `str` a word, `depth` the radius of a tin.
**Redundant.** The list of names is a second one beside ship/names.js. `for (const i of [0, 1, 2, 3, 4])` could count.

<!-- first scores 9 9 7 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `u` → `glaze`, `normal` → `lines`, `str` → `word`, `depth` → `radius`, `place` → `order`.

## Facts from the code

- **Used by:** `ship/bathroom.js`, `ship/cupboard.js`, `ship/keeper.js`, `ship/leak.js`, `ship/lockers.js`, `ship/maker.js`, `ship/rooms.js`, `ship/solace.js`, `ship/spares.js`, `ship/supper.js`, `ship/turner.js`
- **Imports:** `ship/geo.js`, `ship/props.js`, `ship/cloth.js`, `ship/modern.js`, `ship/signs.js`, `lib/numbers.js`, `ship/names.js`
