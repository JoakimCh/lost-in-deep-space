# ship/variants.js

[Source](../../src/ship/variants.js) · 33 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** A shop's display, and the way from a room to its sort (`VARIANTS` in src/rooms).
**Dead or redundant.** Passes on `VARIANTS`, `CROPS` and `cropWall` from elsewhere; whoever needs them could import them where they are.
**Shortcomings.** The header explains a table that now stands in src/rooms.

## Facts from the code

- **Used by:** `ship/raise/begin.js`, `ship/rooms.js`
- **Imports:** `rooms/index.js`, `ship/crops.js`, `ship/shops.js`, `ship/geo.js`
