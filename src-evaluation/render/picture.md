# render/picture.js

[Source](../../src/render/picture.js) · 352 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 9 | 9 |

**What it does.** The order in which the scene is drawn: depth first, then everything plain, then the rare surfaces once more in full, then holes, then see-through things from far to near. `Slots` keeps the place of every mesh in one long buffer and sends only what moved.

**Names.** *(corrected, see below)* `dir` in `put` is the list of numbers and `object` where the mesh begins in it. `count` in `send` is a slot, `before` the last slot of a run. `near` and `late` are the two sorting rules. `once` means "without depth first", which one cannot guess.

**Good.** Short, fast and well explained. `sendAhead` is a good answer to pictures that came late.

**Bugs.** None found.

<!-- first scores 9 8 7 9 9 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `dir` → `numbers`, `object` → `start`, `before` → `last`, `count` → `slot`, `near` → `nearFirst`, `late` → `drawnLater`.

## Facts from the code

- **Used by:** `render/renderer.js`
- **Imports:** `lib/maths.js`, `ship/geo.js`
