# lib/things.js

[Source](../../src/lib/things.js) · 282 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** The scene: `Thing`, `Group`, `Mesh`, `Camera`, and `Ray` with an exact hit test against a mesh. A thing works out its matrix only when it has moved; hidden branches are skipped until seen.

**Bugs.** None found. The change test with ten remembered numbers, and `moves`/`saw` between parent and child, hold together.

**Names** *(corrected, see below)*
- `Ray.hit`: `dir` is the **starting point** of the ray in the shape's own space, not a direction (that is `dx, dy, dz`). Misleading in the one place where it matters most.
- In the ball test `distance` is the squared length of the direction.
- `first(meshes)`: the loop variable is `meshe`, a typo made by a machine.
- `cornerA/B/C` are offsets into the position list in the loop and corner numbers below it.
- `Mesh.number` is "for its shader, to use as it likes": honest, but impossible to search for.

**Dead or redundant.** `Ball` is imported and not used. `Thing` is exported and only used here.

**Shortcomings.** `Ray.hit` inverts the mesh's matrix at every call, and `first` calls it for each mesh. Bullets are rare enough.

<!-- first scores 9 8 6 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `distance` → `squared`, `start2` → `startInside`, `meshe` → `mesh`.

## Facts from the code

- **Used by:** `game/arms.js`, `game/balls.js`, `game/body.js`, `game/chalk.js`, `game/cinema.js`, `game/crane.js`, `game/death.js`, `game/drift.js`, `game/fauna.js`, `game/fishing.js`, `game/game.js`, `game/grow.js`, `game/impact.js`, `game/laundry.js` and 17 more
- **Imports:** `lib/maths.js`
- **Exported, imported by nobody:** `Thing` (local 3)
- **Bound but never used:** `Ball` (import, line 3)
