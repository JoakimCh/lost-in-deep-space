# game/crawl.js

[Source](../../src/game/crawl.js) · 471 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 8 | 8 |

**What it does.** Beetles, cockroaches and spiders walk over the triangles that are really drawn. `touch` finds the nearest triangle along a line and is used all over the game. `step` finds the next foothold, `facing` packs a direction into one number for the shader.

**Names.** *(corrected, see below)* `inverse` in `seen` is where he looks. `thick` in `one` is the time. `dir` in `touch` is a corner of the triangle. `leaving` and `body` are the foothold he comes from and the one he goes to. `life` is how far between the two. `bug` in `base` and `put` is a direction and an angle. `facing(normal, heading)` returns two numbers, while in `step` `facing` is the normal.

**Dead or redundant.** `bug.spin` is written in `kill` and read nowhere. The method `open` is not called by anyone. `step` is exported and only used here.

**Good.** Boxes within boxes make the search fast, and the purse of footholds keeps the cost fixed however many beetles there are.

**Bugs.** None found.

<!-- first scores 9 7 6 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `inverse` → `gaze`, `thick` → `time`, `dir` → `corner`, `bug` → `dir` or `angle`, `leaving` → `fromHold`, `body` → `toHold`, `life` → `between`, `normal` → `up`.

## Facts from the code

- **Used by:** `game/acoustics.js`, `game/arms.js`, `game/body.js`, `game/death.js`, `game/drips.js`, `game/fauna.js`, `game/impact.js`, `game/insects.js`, `game/parts.js`, `game/perch.js`, `game/shards.js`, `game/stream.js`, `game/welders.js`
- **Imports:** `ship/geo.js`, `lib/chance.js`
- **Exported, imported by nobody:** `step` (local 13)
- **Bound but never used:** `origin` (const, line 280), `size` (const, line 350)
