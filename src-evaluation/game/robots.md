# game/robots.js

[Source](../../src/game/robots.js) · 920 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 6 | 8 | 5 | 7 |

**What it does.** Scrubbers, gardeners, the collector that fetches dead rats, and the welders (`welders.js`). They come out of hatches, find their way round the furniture, work, and go home.
**Names.** *(corrected, see below)* The speed of sparks and drops is called `worldPos`. `rightLeaf` is the wait until the next drop from a leaking tank. `gift`, `round` (has rounded the corner) and `id` (how far the neck is up) are fields nobody can guess; the last one because the shader reads that slot. `blocked` is a robot in all the filters. `hisPos` in `way` is the path, in `drive` it is him. `near1`.
**Shortcomings.** `drive` (140 lines) and `collect` (90) are state machines written as long rows of `if`. One function for each state would read better. The way-finding (`grid`, `flood`, `way`) is general and could be a file of its own: welders, cats and walkers each have something like it.
**Dead or redundant.** `robot.on ??= 0` in `carry` is read by nobody. `grid` hands back `nx`, `nz`.
**Good.** They step aside, wait, and never do anything he could call repair.

<!-- first scores 8 6 6 5 6 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `blocked` → `robot`, `hisPos` → `path`, `worldPos (drops)` → `velocity`, `rightLeaf` → `pourWait`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `render/poses.js`, `game/fauna.js`, `game/insects.js`, `ship/geo.js`, `game/welders.js`, `lib/maths.js`, `ship/bots.js`, `lib/chance.js`, `lib/clock.js`
- **Bound but never used:** `luck` (const, line 14), `columns` (const, line 315), `shown` (const, line 365)
