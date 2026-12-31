# ship/guns.js

[Source](../../src/ship/guns.js) · 1122 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 7 | 7 |

**What it does.** The guns and the crowbar as they lie, hang and are held; the hand in its glove with the sleeve; magazines; and what stands in an armoury (the board, the vests, the cartridges). `GUNS` also holds the numbers of play: damage, kick, noise.
**Names.** *(corrected, see below)* Outside clear (`gunGeo`, `magGeo`, `held`, `plate`). Inside:
- `before` is an angle in most places, and a point in `sub`, `unit` and `ears`.
- `corner` in `paint(corner)`, `skin(corner)`, `leather(corner)` is how bright; in `plate` a vertex or a normal.
- `STEPS` is the scale of the picture in `plate` and a vertex in the crowbar.
- `slide` is a number in `GUNS` (how far it flies back) and a yes or no in `gunGeo`.
- In the crowbar `area` and `halfDeep` are the points before and after; `side(i, before, scale)` gives a point.
- `vests(after, ...)`: `after` is the site.
- `next` in `rack` is how far the shutter is down. Options of `hand` still have `m`.
**Dead or redundant.** `shadow` and `hand` are exported but only used here. `edge ? 1.0 : 1.0`, `+ 0` in `loft`.
**Shortcomings.** 1120 lines with three subjects: numbers of play, shapes, and furniture of the armoury. The numbers belong in a small file of their own: `game/` now loads all shapes to know how loud a pistol is. Several comments stand one thing too high or too low (above `MAG`, `WRIST`, `hand`).
**Good.** `plate` is a real little tool: an outline becomes a part with rounded, worn edges. Cutting into triangles is short and has a guard against running forever.

<!-- first scores 9 7 5 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `before` → `a` or `v` or `previous` or `point` or `angle`, `here` → `b`, `after` → `c` or `following` or `site`, `area` → `previous`, `halfDeep` → `following`, `corner` → `shade`, `STEPS` → `vertex`, `slide` → `withSlide`, `next` → `shutter`, `b` → `here`, `a` → `corner1`, `c` → `corner3`.

## Facts from the code

- **Used by:** `game/arms.js`, `game/dev.js`, `game/game.js`, `game/gore.js`, `game/loader.js`, `game/pack.js`, `game/reload.js`, `game/replicator.js`, `game/ui.js`, `ship/props.js`, `ship/tools.js`
- **Imports:** `ship/geo.js`
- **Exported, imported by nobody:** `shadow` (local 1), `hand` (local 22)
- **Bound but never used:** `y` (const, line 335), `tint` (param, line 844)
