# game/world.js

[Source](../../src/game/world.js) · 1567 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 6 | 7 |

**What it does.** The world around him: which rooms are wanted, asking the workers for them, putting them up a piece at a time, taking them away; doors; water levels; what is in view through the doorways; which lamps get a place; what is solid; and rays.
**Names.** *(corrected, see below)* `u`, `v`, `width` in `inSight` are places. `depth`, `width`, `count` in `reaches` are a squared distance, how much is left of the light, and a distance. `matrix` in `mix` is the mean level and `matrix` in `sheet` is a module. `shut` is a doorway cell, a colour and "his own room". `key`, `item`, `one` are lamps in `collectLamps`. `ax` is a list of lamps, and a box in `solid`. `near1`. `height` in `solid` is the south side. `draw` is a box in `stamp`. `loaded` in `reorigin` is how far everything moves.
**Shortcomings.** 1560 lines and at least five subjects: streaming, doors, visibility, lamps, collisions. They share only `rooms` and `doors`, so they could be five files. The long comment about who gets a place among the lamps stands above `reaches`; it belongs above `collectLamps`. The change to the camera's view (`elements[0] * farX + …`) is written out five times.
**Dead or redundant.** Two imports are not used (`Vec3`, `BLOCK`).
**Good.** `solid` and `ray` make nothing new in a picture, and say so. Every number that matters has its reason beside it. Everything that is costly is spread over pictures.

<!-- first scores 9 7 6 6 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `matrix` → `pictures` or `mean`, `depth` → `squared`, `width` → `left`, `count` → `distance`, `shut` → `cell` or `own`, `key` → `lamp`, `ax` → `glowing` or `x0` or `bounds6`, `draw` → `box`, `height` → `southZ`, `near1` → `firstToStay`, `one` → `a` or `lamp`, `sky2` → `starlight`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `render/glass.js`, `render/shape.js`, `lib/maths.js`, `lib/things.js`, `ship/cab.js`, `ship/core.js`, `ship/geo.js`, `ship/layout.js`, `ship/rooms.js`, `ship/tunnels.js`, `ship/doors.js`, `ship/sections.js`, `ship/plan.js`, `lib/chance.js` and 3 more
- **Bound but never used:** `Vec3` (import, line 4), `BLOCK` (import, line 8), `layout` (import, line 9), `error` (catch, line 117), `dist` (const, line 686), `key` (const, line 689), `size` (const, line 1203), `pos` (param, line 1341)
