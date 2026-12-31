# game/lore.js

[Source](../../src/game/lore.js) · 772 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 8 | 9 |

**What it does.** Words: loose notes, what he thinks of every kind of thing, drawings, telephone calls, what robots say. Also the map on a terminal.

**Dead or redundant.** `ALL` is exported and only used here.

**Shortcomings.** `LOOKS` has over 200 entries here, while newer furniture carries its words in its own file in `src/rooms/` (`look`). Two places for one thing; the newer one is the better.

**Bugs.** None found.

## Facts from the code

- **Used by:** `game/arriving.js`, `game/pastimes.js`, `game/riding.js`, `game/taking.js`, `game/terminals.js`, `game/using.js`
- **Imports:** `ship/core.js`, `ship/layout.js`, `ship/plan.js`, `game/notes.js`, `ship/names.js`, `lib/chance.js`, `rooms/index.js`
