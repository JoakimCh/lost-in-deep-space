# game/crane.js

[Source](../../src/game/crane.js) · 532 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 7 | 7 | 7 |

**What it does.** The crane of a cargo bay: container, bridge, trolley, rope and hook as moving pieces, five kinds of load, and the program that brings the container down.

**Names** *(corrected, see below)*
- In `load` and `unload`, `geo` is the crane itself; in the rest of the class it is called `crane`. In `make(geo => …)` inside `load` the same word is the drawing kit.
- `width` in `shell` and `place` is an overhang, a place, or +1 and -1. `port` in `run` is what is left to go. `hook2` is the place of the hook, because `hook` is its mesh.
- `crane` in `crate` is a colour.

**Shortcomings.** The drawing of the five loads is half of the file and would sit better beside the other furniture in `src/ship/`.

**Bugs.** None found.

<!-- first scores 9 7 5 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `geo` → `crane`, `crane` → `tint`, `width` → `angle` or `x`, `port` → `remaining`, `hook2` → `hookAt`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `lib/things.js`, `ship/geo.js`, `ship/signs.js`, `ship/box.js`, `render/shape.js`, `lib/chance.js`
