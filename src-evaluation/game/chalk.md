# game/chalk.js

[Source](../../src/game/chalk.js) · 255 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 7 | 7 | 8 | 8 |

**What it does.** Chalk marks on walls: he picks a sign, draws it, wipes it off, and sometimes one is answered.

**Bugs, both caused by the renaming** *(corrected, see below)*
- **Lines 229 to 232:** `put` uses `geo.sign` and `geo.worldPos`. There `geo` is the word for the class imported at the top of other files; here it does not exist, so drawing stops with an error. It must be `drawn`. The mark is already saved by then, but the sound, the mark on the map and the first remark are lost.
- **Line 133:** `load` compares `geo.turned` with the room, but the mark is saved with `room`. Marks he has drawn never come back when he returns to a room or loads a save.

**Names.** *(corrected, see below)* In `load` and `mesh`, `geo` is a mark. `mark.mark` is the saved record of a mark. `worldPo` and `innerWorldPo` in `wipe` are z and x: broken words. `kind` in `mesh` is a scale. In `cat.pos` style, `pos` in `show` is a list of pieces.

**Good.** The strokes with gaps look like chalk and cost little.

<!-- first scores 2 7 5 8 5 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Bugs:** fixed, both.
- **Names:** `innerWorldPo` → `x`, `worldPo` → `z`, `geo` → `mark`, `kind` → `scale`, `pos` → `pieces`.

## Facts from the code

- **Used by:** `game/game.js`, `game/ui.js`
- **Imports:** `lib/maths.js`, `lib/things.js`, `ship/geo.js`, `render/shape.js`, `lib/chance.js`, `lib/clock.js`
- **Bound but never used:** `loaded` (param, line 107)
