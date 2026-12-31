# game/arms.js

[Source](../../src/game/arms.js) · 1110 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 6 | 7 | 6 | 7 |

**What it does.** Guns and the crowbar in his hands: which one is out, loading, aiming, shooting, what a bullet meets on its way, the blow of the bar, and how all of it is drawn. 1111 lines, the largest class of its kind.

**Names.** *(corrected, see below)* This file suffered most from the renaming so far.
- `beyond(foe, loaded, kind, …)`: `foe` is where the bullet hit, `loaded` is the direction it flies in.
- `place(foe, kind, mesh)`: `foe` is the name of a hand position, `mesh` the four numbers of the magazine's place.
- `for (const room of this.game.fauna.rats.list)` (twice): `room` is a rat.
- `sunk(pts, mesh)` and `wield(dt, mesh)`: `mesh` is the camera. `owned` is the length of a vector in one and the points along the bar in the other.
- `butt`: `flash` is how far the gun is pushed forward. `play`: `best` is the second hand position. `geoOf(factor)`: `factor` is a function that draws.
- `sounds` in `reload` are the ways in which loading can go wrong. `groups` in `update` is the pose of the gun.

**Shortcomings**
- The comment above `sunk` begins with a paragraph that belongs to `wield`.
- Rats that flee are written out twice; a method on the rats would do.
- `shoot` and `update` are about 110 and 175 lines. Looking for a target (`lands`, `beyond`, `creature`, `toys`, `strike`) could be a file of its own, the drawing of hands and guns another.

**Dead or redundant.** `this.sway` is set and never read. In `update`, `if (this.act && !(this.act && gun && !gun.melee))` says `this.act` twice.

**Bugs.** None found that change play.

<!-- first scores 8 6 4 6 6 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `factor` → `draw`, `foe` → `spot` or `at`, `mesh` → `magPlace` or `camera`, `room` → `rat`, `loaded` → `dir`, `owned` → `reach`, `best` → `second` or `b`, `sounds` → `mishaps`, `groups` → `gunPose`.

## Facts from the code

- **Used by:** `game/game.js`, `game/goals.js`
- **Imports:** `lib/maths.js`, `lib/things.js`, `ship/geo.js`, `ship/guns.js`, `render/shape.js`, `game/brass.js`, `game/crawl.js`, `game/reload.js`, `lib/chance.js`, `lib/clock.js`
- **Bound but never used:** `gun` (param, line 429), `pos` (const, line 602)
