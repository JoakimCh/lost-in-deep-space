# blueprint/main.js

[Source](../../src/blueprint/main.js) · 91 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 9 | 9 | 9 |

**What it does.** The ship map page: a form for size, seed and what is aboard, kept in the address, and the drawing from `viewer.js`. Short and readable.

**Bugs.** None found. `Math.random` for a new seed is right here: it is outside the game.

**Names.** `node as element` on import, because `node` is also a word of the power net. Renaming the export to `element` would settle it.

## Facts from the code

- **Used by:** started by the page
- **Imports:** `plan/planner.js`, `plan/cells.js`, `plan/aboard.js`, `blueprint/viewer.js`
