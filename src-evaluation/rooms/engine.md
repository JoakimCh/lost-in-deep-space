# rooms/engine.js

[Source](../../src/rooms/engine.js) · 43 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 10 | 9 | 7 | 9 | 9 |

**What it does.** Says what the room with the sign ENGINES is like. It is a record of data, no code.

- **Placed:** called "machinery" on the plan, zone engineering, 3 x 2 cells of 4 m
- **Sorts** (rooms that inherit from it): `coolant`
- **Kinds** (variations of the same room): generator room, compressor room, heat exchangers, gear room, flywheel room, condenser room, ballast pumps, hydraulics
- **Also set here:** `wall`, `centre`, `behind`, `steam`, `screens`, `loot`, `robots`

**Remarks.** Eight kinds of machinery, one line each. The type is called `engine`, the plan name `machinery`, the sign ENGINES; the real engines are the sort `engines` of `machinehall`. Easy to mix up.

**Bugs.** None found.

## Facts from the code

- **Used by:** `rooms/index.js`
- **Imports:** nothing
