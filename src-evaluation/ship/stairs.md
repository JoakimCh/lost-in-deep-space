# ship/stairs.js

[Source](../../src/ship/stairs.js) · 120 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** One deck of a stairwell: half a flight, a landing, half a flight back.
**Names.** *(corrected, see below)* In `box` and `plate`, `x0, innerEdge, roomWidth, edge` are x0, z0, x1, z1. `step(x0, inside, ...)`: `inside` is x1. `height` in `flight` is a z. `deep` and `depth` in `rail` are the shares where a piece begins and ends.
**Dead or redundant.** The exports `EDGE`, `RUN`, `STEPS_EACH` are used only here.
**Good.** Returns a function for the parts that must be drawn later, and a landing that others can count on.

<!-- first scores 9 8 7 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `innerEdge` → `z0`, `roomWidth` → `x1`, `edge` → `z1`, `inside` → `x1`, `height` → `middleZ`, `deep` → `from`, `depth` → `to`.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `ship/core.js`, `ship/geo.js`
- **Exported, imported by nobody:** `EDGE` (local 15), `RUN` (local 13), `STEPS_EACH` (local 5)
- **Bound but never used:** `site` (param, line 20)
