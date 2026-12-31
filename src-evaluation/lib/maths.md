# lib/maths.js

[Source](../../src/lib/maths.js) · 465 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 7 | 8 | 8 |

**What it does.** Vectors, Euler angles, quaternions, 4x4 matrices, a ball, the six sides of a camera's view (`Sight`) and half floats. Modelled on three.js.

**Bugs.** None found in the formulas. `Euler` handles only the orders `XYZ` and `YXZ` and says so by throwing.

**Names (several wrong ones)** *(corrected, see below)*
- `Mat4.invert`: `depth` is the **determinant**.
- `Mat4.multiplyMatrices`: `element` is the fourth number of the column (`w`).
- `Sight.from`: `letter` is the offset of a side in the list, `scale` is a sign. The comment "k = 4" speaks of a variable now called `index`.
- `fromHalf(height)`: the argument is the 16-bit number itself: `bits`.
- `Quat.setFromEuler`: `from` is half the angle.
- `Mat4.copy` and `extractRotation` use `parts` for the target in one and for the source in the other.

**Shortcomings**
- `extractRotation` gives NaN for a thing squeezed to nothing in one direction.
- The comment "straight back: any way round will do" stands above the line that is not that case.
- Most of `Vec3` makes no garbage, but `Mat4.lookAt`, `makeBasis` and `invert` allocate each time. Only worth touching if a profile says so.

<!-- first scores 9 8 5 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `depth` → `determinant`, `element` → `w`, `letter` → `side`, `scale` → `sign`, `height` → `bits`, `from` → `half`, `parts` → `source`.

## Facts from the code

- **Used by:** `game/arms.js`, `game/balls.js`, `game/brass.js`, `game/chalk.js`, `game/fishing.js`, `game/impact.js`, `game/lightinfo.js`, `game/parts.js`, `game/railarm.js`, `game/robots.js`, `game/shards.js`, `game/sight.js`, `game/world.js`, `lib/geometry.js` and 6 more
- **Imports:** nothing
