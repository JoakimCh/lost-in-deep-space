# game/tracker.js

[Source](../../src/game/tracker.js) · 140 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 9 | 9 |

**What it does.** The motion tracker: a dot for each large thing that moves, a beep that comes faster when it is near, and a battery that runs down.
**Names.** *(corrected, see below)* `fade` is a walker in `update`. `get size` hands back the tracker itself. The comment "metres, and seconds of a full cell" stands after `LIFE`, but is about both constants.
**Good.** Short, clear, does one thing.

<!-- first scores 9 9 7 9 9 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `rot` → `angle`, `fade` → `walker`, `strength` → `charge`, `get size` → `get saved`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** nothing
- **Bound but never used:** `pos` (const, line 65)
