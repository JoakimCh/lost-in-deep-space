# game/react.js

[Source](../../src/game/react.js) · 668 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 6 | 8 | 5 | 7 |

**What it does.** What a hit sets off besides a mark: a drum runs out to the height of the hole, a sack trickles, a gas bottle burns or bursts, an extinguisher fills the room with white, a cable spits, a piano answers. Also what a bullet goes through.
**Bugs, caused by the renaming.** *(corrected, see below)* Line 141 asks `turn.swing === 'swing'`, but the kind of movement is stored as `look` (`world.js:921`, `ship/rooms.js`). A clock that is hit does not stop, and the line about the watch is never said. Line 580 stores `offset`, but `parts.js:1373` reads `overhang`: feathers and leaves get no place at all (NaN) from the first moment they fall slowly.
**Names.** *(corrected, see below)* `index`, `step`, `harm`, `tank` and `creature` are used as plain counters for x, y, z in `burst`. `loss` is a use, a lamp and a distance. `freq` in `burst` is how much of the blast reaches him, in `update` it is where the water lands. `once(what, strength)`: the second is the text. `innerLight` is the lamp. A comment speaks of NO where the code says `NONE`.
**Redundant.** `for (let i = 0; i < 1; i++)` in `update` runs once.
**Shortcomings.** `burst` is 110 lines and knows walkers, brood, weavers, robots, windows, balls and candles. An event "something blew up here" that each of them listens for would undo that knot.

<!-- first scores 6 6 5 5 6 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Bugs:** fixed, both.
- **Names:** `strength` → `text`, `innerLight` → `lamp`, `tank` → `v`, `harm` → `jet` or `axis` or `spray`, `creature` → `axis`, `freq` → `share` or `landing`, `loss` → `fitting` or `lamp` or `distance` or `apart`.

## Facts from the code

- **Used by:** `game/game.js`, `game/steam.js`
- **Imports:** `ship/geo.js`, `lib/chance.js`, `lib/clock.js`
- **Bound but never used:** `i` (param, line 415), `loaded` (param, line 591)
