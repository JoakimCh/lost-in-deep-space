# plan/manifest.js

[Source](../../src/plan/manifest.js) · 118 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** Says what each piece of furniture must be connected to, and works out from what may stand in a room which pipes that room asks for. `supplied` is the other half: whether a piece may stand where these lines are.

**Bugs.** None found.

**Names** *(corrected, see below)*
- `nearRoom`/`room` as in the planner.
- `has.has('water')`: a set called `has`. `lines` would read naturally.
- `reduce((sum, b) => ...)` inside a constant that is itself called `sum`.
- `OWN` is "no air of their own"; the name says the opposite: `NO_AIR`.

**Shortcomings.** `NEED` holds furniture by name for the older pieces, while newer ones bring `needs` in their own file. Moving the rest over would empty the table.

<!-- first scores 9 8 6 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `room` → `kind`, `nearRoom` → `room`, `OWN` → `NO_AIR`, `has` → `lines`, `sum` → `added`.

## Facts from the code

- **Used by:** `plan/sketch.js`, `ship/raise/begin.js`, `ship/raise/kit.js`, `ship/sections.js`
- **Imports:** `plan/aboard.js`, `rooms/index.js`
