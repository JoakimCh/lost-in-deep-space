# ship/pipes.js

[Source](../../src/ship/pipes.js) · 821 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 8 |

**What it does.** Draws pipes, cable trays and air ducts from the plan and nothing else, and leads branches to everything that asked for water, power or cooling.
**Names.** *(corrected, see below)*
- The comment on `branches` says `lo` and `hi`; the code reads `min` and `max`.
- `for (const [round, total, scale] of joined)` is from, to and how many hang on it.
- `v => ...` in `outlet` is a place; `.filter(depth => ...)` goes over places too. `end` in `runs[end]` is an axis (0 or 1) and a few lines on also a place.
- `{ room: line }`: the nodes of the plan are stored under `room`, and later unpacked as `room`, hiding the real room inside that loop.
- `code` is the place across, `high` half a width, `y` in the cables a place across.
- `sgn` is only used in the last lines.
**Shortcomings.** `plumb` is 340 lines with four systems in one loop, each with its own supports, collars and steps. One function per system would cut it to size.
**Good.** The comment on the lanes makes the whole thing understandable, and the ship matches its blueprint because nothing is made up here.

<!-- first scores 9 8 6 7 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `round` → `from`, `total` → `to`, `scale` → `hanging`, `code` → `across`, `high` → `half`, `depth` → `place` or `v`.

## Facts from the code

- **Used by:** `ship/raise/begin.js`, `ship/raise/furnish.js`, `ship/raise/kit.js`, `ship/raise/shell.js`, `ship/raise/walls.js`, `ship/raise/wells.js`, `ship/vents.js`
- **Imports:** `ship/geo.js`, `ship/core.js`, `ship/fittings.js`, `ship/sections.js`, `lib/chance.js`, `rooms/index.js`
