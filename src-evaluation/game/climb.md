# game/climb.js

[Source](../../src/game/climb.js) · 100 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 10 | 9 | 8 | 9 | 9 |

**What it does.** Holding on to a ladder and moving along the line it was built from.

**Names.** *(corrected, see below)* `otherPlace` is forward or back on the stick, `pace` in `along` is the number of the piece of line. `len` is a list of lengths.

**Bugs.** None found.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `len` → `lengths`, `otherPlace` → `forward`, `pace` → `piece`.

## Facts from the code

- **Used by:** `game/finding.js`, `game/loft.js`, `game/player.js`
- **Imports:** nothing
