# ship/rail.js

[Source](../../src/ship/rail.js) · 169 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** The rail under the ceiling with the arm that has an eye, the two arms that hold tools, and the tools.
**Names.** *(corrected, see below)* `rail(key)`: `key` is the kit. `groups` in `gripper` and `jaws` is the drawing kit. `status` and `state` in `board` are places along the rail; `count` is its far end. `list` is a length.
**Dead or redundant.** `geo.tough = false` twice in a row. Comments: "beside the big lamp..." stands at the top, belongs at `if (over)`.
**Good.** Every tool sits in the same ring, so any tool fits any arm.

<!-- first scores 9 8 6 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `key` → `kit`, `groups` → `geo`, `status` → `from`, `state` → `to`, `count` → `end`, `list` → `long`.

## Facts from the code

- **Used by:** `game/railarm.js`, `ship/raise/extras.js`
- **Imports:** `ship/geo.js`
