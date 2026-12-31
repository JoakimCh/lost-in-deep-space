# ship/rooms.js

[Source](../../src/ship/rooms.js) · 3606 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 5 | 8 | 3 | 6 |

**What it does.** Builds one room from its description: shell with doors, windows and wall panels, floor and ceiling, pipes and lamps, furniture against the walls and in the middle, damage, moss and rust, loot, voxels for the light. Everything a room needs goes through here.
**How it runs.** `buildRoom` asks `reachable` (access.js) to call `raise` until he can get everywhere. `raise` makes the state (about 40 lists), then shell, then furniture (`furnish`) or a builder of its own (`BUILD`), then loose bits (`runLate`), nests, tunnels of air, screens, ribs, robots' hatches, leaks, loot, and at last moss and rust over all that was drawn (`even`). `finish` makes the voxels and the answer.
**Bugs (older than the renaming).** *(corrected, see below)*
- Loot numbers clash. A page of the diary and a packet of seeds are both number 95; a crowbar and a nodding figure both 97. What was taken is remembered by room and number, so picking one up removes the other.
- The tape for the first page of the diary is tied to section 0, deck 25, side 2: a place of the old ship. It can never be found on the new one.
**Names.** *(corrected, see below)*
- Names such as `innerFloor0`, `innerWall`, `innerSeed`, `innerChance` come from the renaming; plain `vertex`, `wall`, `seed`, `chance` would do.
- `lin` is the lining of the wall, `tide` the depth of the water, `sheets` the tunnel's sheet metal, `stood` what was put down, `slots` the free places on walls. The first should be written out.
- `const list` is a length in at least six places. `hold` is how well moss sticks. `halfDeep` in the ribs is a list of boxes. `lampPlan` is the table of things that stand in the middle, not lamps.
- `cond` is a set of numbers here and a word (`kept`) in every helper that is called with `cond: condName`.
- `turn` is an angle, `go` a shift. `hand` in `place` is a list of counts to go back to. `near(list, side, u)` weighs the choices; `clear` finds a free place for a lamp.
- `use: (tint, part) => ...` for the sofa of the observation room is kind and place.
- Slots are lists: `slot[0]` side, `[1]` place, `[2]` name, `[3]` limits, `[4]` left empty.
**Dead or redundant.**
- `room.web`, `room.lair` and `room.giant` are never set by the new ship: silk under the fans, the last visitor's bag, and three choices for giant halls.
- `const width = fullWidth` before the ports, `normal ? .4 : .4`, `big ? 2 : 2`, an empty `if (holes.length < 1 || corr)`, `facade` that nobody reads, a piece of code left in a comment (`if (room.den) s = 0`).
- Some dice are thrown for nothing, on purpose, so that rooms stay as they were. The owner has said old seeds need not be kept, so these can all go when the file is reworked.
**Shortcomings.**
- 3600 lines, and one function of 3300 with everything in shared variables. Whoever changes one thing has to know them all.
- `furnish` is 570 lines with a chain of exceptions by name of room (`quarters`, `washroom`, `lab`, `workshop` ...), which the project's own rule says belong in `src/rooms/`.
- `place` lists every kind of thing that can be moved (18 lists by number). A new kind of thing that is forgotten there stays behind when the furniture is moved. That is the most fragile spot of the ship.
**How it could be cut up**, without changing a picture: `shell.js` (wall, bays, torn, nameplate, windowWall, highDoors), `floors.js` (flat, pieces, laid), `stand.js` (place, stand, meets, free, late), `ladder.js`, `station.js`, `loot.js`, `voxels.js` (finish), `mossed.js` (dampen, even). The state would become one object handed on.
**Good.** `place` moves furniture along the wall until it fits and takes everything back if it does not: simple and strong. Nothing is hung before what is in the way is known.

<!-- first scores 7 5 5 3 5 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Bugs:** fixed, both.
- **Names:** `innerFloor0` → `vertex`, `innerWall` → `side`, `innerSeed` → `pictureSeed`, `innerChance` → `lit`, `lin` → `lining`, `tint` → `kind`, `part` → `pos`, `lampPlan` → `middles`, `halfDeep` → `boxes` or `deep`, `list` → `long` or `half`, `key` → `kit`, `place` → `half`.
- What asked for `ductLane` and `room.giant` is gone.

## Facts from the code

- **Used by:** `game/dev.js`, `game/term.js`, `game/world.js`, `models.js`, `ship/worker.js`, `tools/bare.mjs`, `tools/crawl.mjs`, `tools/dice.mjs`, `tools/fit.mjs`, `tools/reach.mjs`, `tools/same.mjs`
- **Imports:** `ship/extinguisher.js`, `plan/manifest.js`, `rooms/index.js`, `plan/streets.js`, `ship/kit.js`, `ship/viewports.js`, `ship/made.js`, `ship/rescue.js`, `ship/lab.js`, `ship/still.js`, `ship/stop.js`, `ship/posters.js`, `ship/core.js`, `ship/geo.js` and 73 more
- **Bound but never used:** `layout` (import, line 19), `BARK` (const, line 93), `LEAF` (const, line 93), `SCREEN` (const, line 93), `EYE` (const, line 93), `lush` (const, line 1556), `phase` (const, line 1557), `reach` (const, line 1560), `shows` (const, line 1561), `width` (const, line 773), `len` (param, line 1447), `body` (const, line 2267), `y` (param, line 2336), `tint` (param, line 2769), `me` (const, line 2903)
