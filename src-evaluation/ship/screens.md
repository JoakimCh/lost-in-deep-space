# ship/screens.js

[Source](../../src/ship/screens.js) · 152 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** Decides which system a computer runs and what its glass shows, and puts flat white screens in the walls.
**Names.** *(corrected, see below)* `diceOf` is the table of chances from the rooms, not dice. `sysOf(type, seed, normal)`: `normal` is the how-manieth screen. `wall(paint)`: `paint` is a shift sideways. `clear` is also used the other way round, to find out that there IS a wall.
**Shortcomings.** The numbers of pictures (18, 22, 23, 20 ...) are named only in render/lib.js.

<!-- first scores 9 8 7 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `diceOf` → `chancesOf`, `normal` → `number`, `paint` → `shift`.

## Facts from the code

- **Used by:** `ship/controls.js`, `ship/machinery.js`, `ship/middle.js`, `ship/raise/extras.js`
- **Imports:** `ship/geo.js`, `ship/signs.js`, `lib/chance.js`, `rooms/index.js`
