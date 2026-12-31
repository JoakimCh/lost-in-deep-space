# ship/walker.js

[Source](../../src/ship/walker.js) · 311 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 7 | 7 |

**What it does.** The walkers: three kinds, their shape, and the shader that bends hips, knees, arms and neck.
**Names.** *(corrected, see below)* `otherKind` is the numbers of this kind. `normal` is how many sides a limb has. `info` is x. `distance` in the ribs is how deep. `turnSource` writes shader text.
**Dead or redundant.** `q *= mix(ip.w * 0. + 1., 1., isN)` multiplies by one. `POSE` need not be exported.
**Shortcomings.** `grown` changes the measures by searching the shader's text for `(number) * k`; anybody who writes a measure in another way loses the growth without a word. The formatter has torn the shader's lines apart. Handing the size in as a number would solve both.

<!-- first scores 9 7 7 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `otherKind` → `looks`, `normal` → `segments`, `distance` → `rib`, `info` → `x`.

## Facts from the code

- **Used by:** `game/drink.js`, `game/walkers.js`
- **Imports:** `render/poses.js`, `ship/geo.js`, `ship/shops.js`, `game/insects.js`
- **Exported, imported by nobody:** `POSE` (local 3)
- **Bound but never used:** `x` (param, line 169), `index` (const, line 211), `info` (param, line 241), `info` (param, line 298)
