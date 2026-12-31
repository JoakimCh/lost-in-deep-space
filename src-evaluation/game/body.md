# game/body.js

[Source](../../src/game/body.js) · 577 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 7 | 7 |

**What it does.** What the body needs and suffers: toilet, accidents, five illnesses, drink, falling asleep where he stands, and what is left on the floor of all this (puddles, vomit, turds, drawn here).

**Names** *(corrected, see below)*
- `this.facing` and `this.world` hold the food and the water of the picture before. They have nothing to do with facing or the world.
- `height` in `update` is how much game time has passed. `time` in the soil part is hours since the accident.
- In `drop(kind, on, renderer, room, tint)` the parameter `renderer` is a radius. In `pool`, `depth` is a determinant, `walker` an angle. `game` is the drawing kit in `turd`, `pool`, `poke`.
- `mark.z` is how far a puddle has spread; the local `z` is a scale.

**Dead or redundant.** `game.weight = undefined` in `collapse`: nobody reads `weight`.

**Shortcomings.** `update` is 110 lines with six subjects (needs, soil, swallowed water, illness, drink, sleep). Each could be a method. The drawing of marks could be its own file.

**Bugs.** None found.

<!-- first scores 9 7 5 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `walker` → `list` or `angle`, `renderer` → `radius`, `game` → `geo`, `time` → `soiledFor`, `depth` → `determinant`, `hours2` → `hoursPassed`, `this.facing` → `this.lastFood`, `this.world` → `this.lastWater`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `lib/things.js`, `ship/geo.js`, `ship/plan.js`, `render/shape.js`, `game/insects.js`, `game/crawl.js`, `lib/chance.js`, `lib/clock.js`, `lib/numbers.js`
