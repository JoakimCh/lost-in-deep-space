# ship/over.js

[Source](../../src/ship/over.js) · 237 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** The sitting room upside down: table laid for two, one chair pushed back, footsteps that walk away on the ceiling.
**Names.** *(corrected, see below)* `lathe(geo, angle, glaze, ...)`: `angle` is a colour. `lin` is linen. `left` (pictures not hung yet) reads as a side. `what === order[count++]` is fine. `normal = 20` is the number of sides.
**Shortcomings.** `left` lives in the module, but is emptied at the start of each room, so a room still comes out the same. The dice are named 'overgrown', which has nothing to do with the room. A loop over the one height `[.18]`.
**Good.** The kit is handed on with its `use`, `lamp` and `stash` silenced, so ordinary furniture can hang from the ceiling without being usable.

<!-- first scores 9 8 7 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `angle` → `tint`, `normal` → `segments`, `lin` → `linen`, `left` → `unhung`.

## Facts from the code

- **Used by:** `ship/odd.js`
- **Imports:** `ship/geo.js`, `ship/cushion.js`, `lib/chance.js`
- **Bound but never used:** `part` (param, line 143), `kind` (param, line 143), `u` (param, line 191), `i` (param, line 191)
