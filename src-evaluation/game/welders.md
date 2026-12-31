# game/welders.js

[Source](../../src/game/welders.js) · 1051 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 6 | 8 | 5 | 7 |

**What it does.** The six-legged robots on walls and ceilings: planning a way over the coarse grid of the room, feeling for what stands out, placing one foot at a time, falling down and getting up again. The most difficult movement in the game, and it works.
**Names.** *(corrected, see below)* `fullSize` is how far it has walked along its line. `a` and `z` on a point are the way from and to the end of a leg. `feet0` is the list of places to climb up at, `side0` means "has begun to turn over". `radius` and `slope` in `node` are plain steps of a division. `space` in `rise` is how far something stands out. `mean(line)` calls a point `welder`. `sparks` keep their speed in `worldPos`.
**Bugs, small, from the renaming.** *(corrected, see below)* `Object.assign(thisWelder, welder, { L: … })` stores the lamp under a name nobody reads, and the two points made in `tumble` carry `size` where the way needs `gone`. Neither does harm today.
**Shortcomings.** 1050 lines with the general mathematics, the way-finding, the legs and the drawing. `add`, `sub`, `dot`, `cross`, `unit` are written out here once more. The search for the nearest free place in `ashore` stands there twice.
**Good.** The header explains the whole idea in ten lines, and the costly rays are counted out per picture.

<!-- first scores 8 6 6 5 6 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Bugs:** fixed.
- **Names:** `space` → `standing`, `welder` → `point`, `point` → `spot`, `a` → `x`, `node` → `goal`, `this.round` → `this.renderer`, `worldPos (sparks)` → `velocity`, `fullSize` → `walked`, `feet0` → `untried`, `side0` → `rolled`.

## Facts from the code

- **Used by:** `game/robots.js`
- **Imports:** `render/poses.js`, `game/fauna.js`, `game/insects.js`, `ship/geo.js`, `ship/core.js`, `ship/bots.js`, `game/crawl.js`, `lib/chance.js`, `lib/geometry.js`
- **Bound but never used:** `origin` (const, line 663), `i` (param, line 943)
