# game/lives.js

[Source](../../src/game/lives.js) · 151 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 9 | 9 |

**What it does.** Ten people with five diary pages each, and which section has whom.

**Names.** *(corrected, see below)* `otherLife` is the number of the life.

**Dead or redundant.** `LIVES` is exported and only used here.

**Good.** Moving, and entirely data.

**Bugs.** None found.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `otherLife` → `number`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `lib/chance.js`
- **Exported, imported by nobody:** `LIVES` (local 4)
