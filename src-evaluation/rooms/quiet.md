# rooms/quiet.js

[Source](../../src/rooms/quiet.js) · 9 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 9 | 8 | 8 |

**What it does.** Says what the room with the sign QUIET CHAMBER is like. It is a record of data, no code.

- **Placed:** no `plan` of its own

**Remarks.** **No `plan` and no sorts.** The planner never places it; only `ship/later` can (`DEPTH` in `ship/odd`). It is also handled by name in `game/game` (silence, 2800 and 2965), `ship/leak`, `ship/pipes`, `ship/vents`, `ship/rooms`. The plan of the ship knows it only as whatever room it replaced.

**Bugs.** None found.

## Facts from the code

- **Used by:** `rooms/index.js`
- **Imports:** nothing
