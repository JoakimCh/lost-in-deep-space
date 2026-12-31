# ship/tools.js

[Source](../../src/ship/tools.js) · 312 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 9 | 9 |

**What it does.** Hand tools on a board with their outlines painted behind them, a vice, and the workbench.
**Names.** *(corrected, see below)* `steel(geo, kind)`: `kind` is how bright. In `saw`, `[step, index]` is a place. In `vice`, `site` is the direction of the handle. `was[1]` is the dice that must be put back.
**Dead or redundant.** `wall` and `vice` need not be exported.
**Good.** Tools are a table: a width, an outline and a way to draw it. A new one is ten lines.

<!-- first scores 9 9 7 9 9 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `kind` → `shade`, `step` → `x`, `index` → `y`, `site` → `handleDir`, `was` → `kept`.

## Facts from the code

- **Used by:** `ship/props.js`
- **Imports:** `ship/geo.js`, `ship/guns.js`, `lib/chance.js`
- **Exported, imported by nobody:** `wall` (local 3), `vice` (local 2)
