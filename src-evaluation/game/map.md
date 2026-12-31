# game/map.js

[Source](../../src/game/map.js) · 468 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 7 | 7 |

**What it does.** The map he fills in, the small round one, and the page with zoom and lists.

**Names** *(corrected, see below)*
- `deck` in `add` and in the list of colours is a kind of mark or a district. `mesh` in `draw` is a kind of mark, and in `title` a piece of text. `color` in `add` is a cell.
- `tags` are arrays with names that do not say what they are: `[type, first, amount, innerHigh, high, col, low]` is type, x, z, width, depth, colour, whether it has marks.
- `out[mark].c` is the way there counted with decks. It is the only one-letter field left here.
- `room.z` in `mapPanel` is the zoom.

**Dead or redundant.** `pad` (Transfer plate) in `MARKS`: check whether the new ship has any. `layout` is imported and not used. `MARKS` is exported and only used here. `C` stands for both Replicator and Photo booth.

**Bugs.** None found.

<!-- first scores 9 7 5 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `first` → `x`, `amount` → `z`, `innerHigh` → `wide`, `high` → `deep`, `col` → `color`, `low` → `marked`, `color` → `cell` or `letter`, `mesh` → `kind` or `word`, `deck` → `kind` or `deckBeyond` or `district`, `c` → `away`.
- The photo booth has the letter K, and an unused mark is gone.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `ship/core.js`, `ship/plan.js`, `ship/layout.js`, `game/ui.js`, `ship/sections.js`, `plan/draw.js`, `plan/aboard.js`
- **Exported, imported by nobody:** `MARKS` (local 4)
- **Bound but never used:** `layout` (import, line 4)
