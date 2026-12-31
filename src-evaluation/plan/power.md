# plan/power.js

[Source](../../src/plan/power.js) · 188 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 7 | 8 | 7 | 7 |

**What it does.** Electricity as a tree: reactor, switchboards, boards, boxes, fuses, with a second feed for boards. `wearOut` breaks some parts, `settle` works out which rooms are live and why not.

**Possible bugs**
- `settle`: a part with no parent counts as live (`!circuit || ...`). That is right for the reactor, but a board that no cable reached (`dist > 1e8`) would then have power out of nothing.
- A fuse without a box gets the name `Fundefined`.

Both need a district cut off from the switchboards, which the planner should not produce.

**Names** *(corrected, see below)*
- `settle`: `circuit` is the parent and `node` the spare, while the part itself is `thisNode`. `box` is a battery. `spare` (the map) holds batteries by board.
- `wall`: `[dx, box]` is a step in x and z.
- `frame` in the fuse loop is a fuse.
- `node` is both a function and, inside it, its result.

**Shortcomings.** The second-feed block repeats what `hang` does, with a string key.

<!-- first scores 8 7 6 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `dx` → `u`, `box` → `v` or `battery`, `frame` → `fuse`, `circuit` → `parent`, `node` → `spareFeed`.

## Facts from the code

- **Used by:** `blueprint/viewer.js`, `plan/lines.js`, `plan/planner.js`, `ship/sections.js`
- **Imports:** nothing
