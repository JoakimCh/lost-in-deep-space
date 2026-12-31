# ship/corner.js

[Source](../../src/ship/corner.js) · 102 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 8 | 9 |

**What it does.** What stands in the corners of small rooms whose walls are all doors: toilet, basin, mop and bucket, boxes.
**Names.** Fine. `corners(type)` gives the three things to put there.
**Good.** Short, and the header says why it is there at all.

## Facts from the code

- **Used by:** `ship/raise/floor.js`, `ship/raise/furnish.js`
- **Imports:** `ship/geo.js`, `ship/lavatory.js`, `ship/fittings.js`, `ship/home.js`, `ship/carton.js`
