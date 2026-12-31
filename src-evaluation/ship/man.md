# ship/man.js

[Source](../../src/ship/man.js) · 158 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 9 | 9 |

**What it does.** Himself, when he is dead: a man drawn between joints, so that any pose works.
**Names.** *(corrected, see below)* `add(knuckle, tip, amount)`, `sub`, `cross`: these are plain vectors; the names of a finger came along. `keys` in `limb` is a point on the bent line. `right` is the two thicknesses. `spots` is the direction of the shin. `halfDepth` is the direction of the head. `value` and `innerVertexCount` are counters.
**Good.** A pose is ten lines of points; the comment says which way is up in each.

<!-- first scores 9 9 7 9 9 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `knuckle` → `a` or `near`, `tip` → `b` or `far`, `keys` → `bent`, `right` → `thick`, `spots` → `shin`, `halfDepth` → `headDir`, `innerVertexCount` → `before`, `value` → `axis`, `a` → `first`, `b` → `second`.

## Facts from the code

- **Used by:** `game/death.js`, `game/outside.js`
- **Imports:** `ship/geo.js`, `ship/shops.js`, `lib/vectors.js`
