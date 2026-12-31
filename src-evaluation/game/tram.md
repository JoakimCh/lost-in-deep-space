# game/tram.js

[Source](../../src/game/tram.js) · 343 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 6 | 8 | 5 | 7 |

**What it does.** The tram ride. The car stands still and the tunnel moves past; he is put down in the other car in the dark between closing doors and starting.
**Names.** *(corrected, see below)* `mesh` in `build` is a material. `otherNumbers`, `innerNumbers`, `numbers` are places, directions and uvs. `list` in `build` makes an attribute. `items` hold `{ m: mesh }`. `ride.V` is the top speed. `section` in the end of `ride` is worked out and not used.
**Dead or redundant.** That `section`, `audio` in `update`, and `this.live`, `this.lit` seem to be read by nobody.
**Shortcomings.** `ride` is one function for the whole journey; it is a state machine with the states closing, dark, going, arriving.
**Good.** The trick itself is explained at the top, and it is a good one.

<!-- first scores 8 6 6 5 6 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `mesh` → `material`, `otherNumbers` → `places`, `innerNumbers` → `directions`, `numbers` → `uvs`, `list` → `attributeOf`, `ride` → `trip`, `m` → `mesh`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `lib/maths.js`, `lib/things.js`, `lib/geometry.js`, `ship/geo.js`, `ship/core.js`, `ship/layout.js`, `ship/plan.js`, `ship/sections.js`, `ship/tram.js`, `render/shape.js`, `game/dev.js`, `lib/chance.js`, `lib/clock.js`
- **Bound but never used:** `Vec3` (import, line 5), `audio` (const, line 180), `section` (const, line 337)
