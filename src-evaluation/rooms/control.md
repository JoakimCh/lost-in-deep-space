# rooms/control.js

[Source](../../src/rooms/control.js) · 34 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 10 | 9 | 9 | 9 | 9 |

**What it does.** Says what the room with the sign CONTROL is like. It is a record of data, no code.

- **Placed:** called "reactor control" on the plan, zone engineering, 3 x 2 cells of 4 m
- **Sorts** (rooms that inherit from it): `bridge`, `comms`, `plotting`, `gauges`, `cryocontrol`, `flight`
- **Also set here:** `lining`, `wall`, `centre`, `behind`, `screens`, `loot`, `tapes`, `worth`, `pages`

**Remarks.** Six sorts under one roof (`bridge`, `comms`, `plotting`, `gauges`, `cryocontrol`, `flight`). Clear, but the bridge is important enough that somebody will look for `bridge.js`; a comment at the top would help.

**Bugs.** None found.

## Facts from the code

- **Used by:** `rooms/index.js`
- **Imports:** nothing
