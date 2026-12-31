# rooms/observation.js

[Source](../../src/rooms/observation.js) · 22 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 10 | 9 | 9 | 9 | 9 |

**What it does.** Says what the room with the sign VIEWPORT is like. It is a record of data, no code.

- **Placed:** called "observation lounge" on the plan, zone living, 4 x 2 cells of 4 m, one for every 700 people, only on ships from 1500 people
- **Sorts** (rooms that inherit from it): `lookout`
- **Also set here:** `lining`, `wall`, `worth`, `pages`

**Remarks.** `hull` and `view` make the planner put it at the outside. Matches the rule in CLAUDE.md that lookouts lie at the hull.

**Bugs.** None found.

## Facts from the code

- **Used by:** `rooms/index.js`
- **Imports:** nothing
