# game/shards.js

[Source](../../src/game/shards.js) · 688 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 6 | 8 | 6 | 7 |

**What it does.** All glass that is not a window: lids of the pods (crack, then teeth), fish tanks (hole, jet, crack, flood), and stars in mirrors, screens and the hull.
**Bugs, caused by the renaming.** *(corrected, see below)*
1. A leaking tank is written with `shift`, but `render/numbers.js:125` reads `tank.color`. The first bullet hole in a fish tank throws an error in every picture from then on.
2. Line 658, `this.stars.shift().m`: the field is `mesh` now. From the 31st star on the oldest is never taken away from the scene.
**Names.** *(corrected, see below)* `hole` is the name of a function, of its third argument (the direction), and in `shape`, `whole`, `solid` it is a **lid**. `scratche` is a broken word. `edgeX` is the code number of a tank's glass, `innerAcross` the uv list, `third` the middle of a screen or a ring of points, `geo` in `aside` a lid. `leak.w` was left short.
**Dead or redundant.** `swirl` is written into the save and never read. `unit`, `cross`, `dot`, `alongRay` are written out here as in many other files; `ship/vector.js` or `lib/maths.js` could give them.
**Shortcomings.** The saved holes are arrays of ten numbers where place 6, 7, 8 and 9 mean seed, reach, bar and kind. Named fields would cost a few bytes.
**Good.** Cracks really follow the shape of what is there, and a tank runs out only down to its lowest hole.

<!-- first scores 5 6 5 6 6 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Bugs:** fixed, both.
- **Names:** `geo` → `lid`, `innerAcross` → `uvs`, `hole` → `normal` or `lid`, `otherHole` → `hole`, `edgeX` → `glassNumber`, `scratche` → `scratch`, `leak.w` → `leak.water`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `lib/maths.js`, `lib/things.js`, `lib/geometry.js`, `render/glass.js`, `ship/geo.js`, `ship/aqua.js`, `render/shape.js`, `game/crawl.js`, `lib/chance.js`
- **Bound but never used:** `v` (param, line 579)
