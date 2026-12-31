# game/parts.js

[Source](../../src/game/parts.js) · 1414 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 5 | 7 | 4 | 6 |

**What it does.** Everything in a room that moves or breaks: drawers, doors of cupboards, valves, taps, lamps, plates, bottles, chairs. Loose pieces fly, settle and stay. 1400 lines, the largest class of the game after `game.js` and `ui.js`.
**Bugs, caused by the renaming.** *(corrected, see below)* Line 129 asks `air.time === 'steam'`, but the ship writes `air.kind` (`ship/steam.js:79`). A steam valve he had shut is therefore open again when he comes back to the room.
**Names.** *(corrected, see below)* `frag` is a flat list with eleven numbers per breakable thing, and `frag[key + 5 + i]` stands all over: little functions such as `lowOf(frag, key)` would explain it. `start` and `begin` are a loose piece. `chip` is a centre, a direction, and a bit that flies. `fitting`, `kind` and `key` are all places in `frag`. `game` is a geometry in several functions, `ship` is the world. `begin.geometry` is a lamp. `sounds` is a list of broken things and the length of a rope. `normal` is a count. `count` is a side, minus one or one. `type` in `load` is an hour.
**Shortcomings.** Very long functions (`use` about 140 lines, `blank` 100, `hit` 85, `touch` 65) that branch on the kind of part. A table with one entry per kind would let each be read by itself.

<!-- first scores 7 5 4 4 5 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Bugs:** fixed.
- **Names:** `begin` → `loose`, `fitting` → `part`, `count` → `side`, `normal` → `times`, `type` → `hour`, `ship` → `world`, `chip` → `bit` or `center` or `dir` or `colors`, `sounds` → `length`, `worldPo` → `v`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `render/poses.js`, `lib/maths.js`, `lib/things.js`, `game/crawl.js`, `ship/geo.js`, `ship/core.js`, `render/shape.js`, `game/fauna.js`, `game/insects.js`, `lib/chance.js`, `lib/clock.js`
- **Bound but never used:** `i` (param, line 517), `here` (const, line 1187), `index` (param, line 1290)
