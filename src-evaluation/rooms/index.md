# rooms/index.js

[Source](../../src/rooms/index.js) · 193 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** Reads all room files and makes the tables the rest of the game asks: `KINDS` (what a room type is like, with its sorts merged in), `PLANNED` (what the planner may place), `VARIANTS` (the kinds of one room), `each` and `those` (walk over all rooms and pick out those that have a certain field). A drawing function that a room file brings along gets the room name in front (`pottery.kiln`).

**Why it matters.** This is the best structural idea in the project: to add a room, one adds a file. `tools/rooms.mjs` checks the result: 67 kinds, 149 the planner can place, 150 variations, 0 wrong.

**Names** *(corrected, see below)*
- `count` is the name of a drawing piece, not a number.
- `keys` is one kind, `otherName` is the id of the sort, `innerOwn` is the room's own pieces with the prefix. All three come from the renaming.
- `vary` and `place` are good.

**Possible bugs**
- `VARIANTS` is keyed by the name of the kind alone. Two rooms that both have a kind with the same name share one record, and which one wins depends on the order of the imports. Today the doubles are given `{}` by hand to avoid it. Nothing checks this.

**Shortcomings.** The imports are a hand-written list of 67 files. A browser cannot read a folder, so that is right, but a forgotten line is silent. `tools/rooms.mjs` should compare the list with the folder.

<!-- first scores 9 8 7 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `innerOwn` → `pieces`, `count` → `piece`, `keys` → `kind`, `otherName` → `id`.

## Facts from the code

- **Used by:** `game/lore.js`, `game/steam.js`, `game/term.js`, `game/tour.js`, `game/warmth.js`, `plan/aboard.js`, `plan/manifest.js`, `plan/rules.js`, `plan/sketch.js`, `ship/bots.js`, `ship/doors.js`, `ship/innards.js`, `ship/later.js`, `ship/made.js` and 10 more
- **Imports:** `rooms/aquarium.js`, `rooms/arbor.js`, `rooms/armory.js`, `rooms/atrium.js`, `rooms/brig.js`, `rooms/cargobay.js`, `rooms/chapel.js`, `rooms/cinema.js`, `rooms/clockroom.js`, `rooms/closet.js`, `rooms/control.js`, `rooms/corridor.js`, `rooms/cryo.js`, `rooms/datahall.js` and 53 more
- **Bound but never used:** `plan` (param, line 177)
