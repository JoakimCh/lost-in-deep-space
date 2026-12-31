# ship/steam.js

[Source](../../src/ship/steam.js) · 83 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 8 | 8 | 8 | 8 |

**What it does.** Decides where a pipe has burst, and draws the pipe, the hole and the handwheel that shuts it.
**Bugs.** *(corrected, see below)* `!room.along?.air`: `along` is a letter (`x` or `z`), so this part is always true and does nothing. Rooms that carry air have `room.air`. Harmless as long as `DAMP` has no number for them.
**Names.** *(corrected, see below)* `depth` is the radius of the pipe. `place` a height.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Bugs:** fixed.
- **Names:** `depth` → `pipeRadius`, `place` → `height`.

## Facts from the code

- **Used by:** `ship/raise/furnish.js`
- **Imports:** `ship/geo.js`, `ship/fittings.js`, `lib/chance.js`, `rooms/index.js`
