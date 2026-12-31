# game/brood.js

[Source](../../src/game/brood.js) · 544 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 7 | 7 |

**What it does.** The egg layers and their young: how they look, where they live, hearing and seeing, finding a way through open doors, attacking, laying eggs, and when a section counts as cleared.

**Names.** *(corrected, see below)* `room` and `nearRoom` are fine here. In `walk`, `nearRoom` is the radius of the animal. In `beast` and `egg`, `creature` is an angle. In `aim`, `hatchling` is any point. `time` counts up for eggs, down for animals.

**Dead or redundant.** `this.noiseAt` is written in `hear` and read by nobody.

**Shortcomings.** `update` is 150 lines: eggs, hearing, hunting, wandering. The way of finding a path (`path`, `pass`, `route`) is used by others too and could stand by itself. Turning towards an angle (`atan2(sin, cos)`) is written out in most animal files.

**Bugs.** None found.

<!-- first scores 9 7 7 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `nearRoom` → `radius`, `creature` → `angle`, `hatchling` → `point`.
- `noiseAt` is gone.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `ship/geo.js`, `ship/layout.js`, `ship/eggs.js`, `ship/plan.js`, `render/shape.js`, `game/fauna.js`, `lib/chance.js`, `lib/numbers.js`, `lib/search.js`
