# ship/sections.js

[Source](../../src/ship/sections.js) · 510 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 6 | 7 |

**What it does.** Turns the plan of the ship into rooms, doors, windows, trams and sections, once. Also answers questions about it afterwards: which room is here, where does the lift stop, what is ahead in a corridor, which rooms have power, what changes when he mends something.
**Names.** *(corrected, see below)*
- `link(cellX, to, ...)`: `cellX` is a whole cell (x, z, deck) and should be `from`; inside, `halfDeep` is the other cell in the game's order.
- `wall` is the key of a section (`"3,1,0"`), `cellZ` a neighbouring cell, `counts` a length, `_Door` a door, `amount` a cell, `dirX, face` the direction along x and z, `code` and `key` rooms, `key` also a number in `secX`.
- `nearRoom` is a room of the plan in one loop and one of the game in the next.
- `room.height` of the plan is depth along z, of the game height in decks: `make(type, nearRoom, x, z, nearRoom.width, nearRoom.height)` is right but reads as a mistake.
**Dead or redundant.** `lx`, `lz` and `buried` on a room are written and never read. `cellsLong` is taken out of the plan twice.
**Shortcomings.** Two jobs in one file: building the sections (`usePlan`, 280 lines in one function) and the power and water questions. They could be two files. Comments shifted: "watertight" stands above the door instead of `door.lock`, "home: ... parts: ..." after the variables.
**Good.** The world, map and signs all read from here, so they cannot disagree.

<!-- first scores 9 7 6 6 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `cellX` → `cellA` or `nextX`, `to` → `cellB`, `halfDeep` → `to`, `from` → `here`, `cellZ` → `there` or `nextZ`, `wall` → `service` or `index` or `key`, `counts` → `steps`, `_Door` → `door` or `other`, `amount` → `cell`, `face` → `dirZ`, `code` → `room`, `key` → `index`, `room` → `kind` or `planned`, `nearRoom` → `room` or `planned`.

## Facts from the code

- **Used by:** `game/below.js`, `game/dev.js`, `game/game.js`, `game/grid.js`, `game/levels.js`, `game/map.js`, `game/riding.js`, `game/term.js`, `game/terminals.js`, `game/tram.js`, `game/using.js`, `game/waking.js`, `game/world.js`, `main.js` and 13 more
- **Imports:** `plan/manifest.js`, `plan/aboard.js`, `plan/cells.js`, `plan/power.js`, `ship/core.js`, `rooms/index.js`, `ship/later.js`, `lib/chance.js`
