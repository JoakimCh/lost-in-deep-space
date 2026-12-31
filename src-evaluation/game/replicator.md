# game/replicator.js

[Source](../../src/game/replicator.js) · 184 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 7 | 7 |

**What it does.** The machines that slowly make food, cells and rounds. One thing at a time, by ship hours; the plate shows it growing.
**Names.** *(corrected, see below)* `this.herd` is the moving head of the machine, not a herd. `radius` in `draw` and `distance` in `update` are how far the job is, 0 to 1.
**Good.** Works on while he is elsewhere without anything running: it is only sums with the ship's clock.

<!-- first scores 9 7 6 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `radius` → `done`, `distance` → `done`, `this.herd` → `this.head`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `lib/things.js`, `game/ui.js`, `game/items.js`, `ship/guns.js`, `ship/geo.js`, `render/shape.js`, `ship/replicator.js`, `lib/chance.js`
