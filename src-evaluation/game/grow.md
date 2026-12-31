# game/grow.js

[Source](../../src/game/grow.js) · 283 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 7 | 8 | 8 |

**What it does.** Seeds, plants and what grows wild, and how they look in five stages.

**Names.** *(corrected, see below)* `drop(kind)` gets a key. `mesh` in `update` is a record with a `mesh` in it (`mesh.mesh`). `height` of a plant is hours grown, as the comment says; `grown` would be plain.

**Shortcomings.** `build` is 150 lines of `if (kind === …)`: one function for each plant would read better.

**Bugs.** None found.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `kind` → `key`, `mesh` → `shown`.

## Facts from the code

- **Used by:** `game/game.js`, `game/planting.js`, `game/taking.js`, `game/ui.js`
- **Imports:** `lib/things.js`, `ship/geo.js`, `render/shape.js`, `lib/chance.js`
