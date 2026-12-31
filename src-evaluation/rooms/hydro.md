# rooms/hydro.js

[Source](../../src/rooms/hydro.js) · 61 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 10 | 9 | 9 | 9 | 9 |

**What it does.** Says what the room with the sign GROW BAY is like. It is a record of data, no code.

- **Placed:** called "grow bay" on the plan, zone life, 3 x 2 cells of 4 m
- **Sorts** (rooms that inherit from it): `algae`, `mushrooms`, `fish`
- **Kinds** (variations of the same room): lettuce bay, growing drums, bean bay, tomato house, wheat bay, citrus house, herb bay, flower house, seedling bay, berry bay
- **Also set here:** `wall`, `centre`, `behind`, `moss`, `steam`, `posters`, `screens`, `loot`, `robots`, `pages`

**Remarks.** Ten kinds of growing bay plus the sorts `algae`, `mushrooms`, `fish`. `kinds.farm` is `0`, which switches a kind off without saying so. `GROWING` is shared by three records: good.

**Bugs.** None found.

## Facts from the code

- **Used by:** `rooms/index.js`
- **Imports:** nothing
