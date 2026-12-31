# ship/lockers.js

[Source](../../src/ship/lockers.js) · 192 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 8 |

**What it does.** Six lockers in a row, with what hangs in them, a jammed one now and then, and bones in at most one.
**Names.** *(corrected, see below)* `turn` is `Math.PI`. `radius` in `geo.times(5, radius => ...)`, `height` and `width` in others are plain counters. `[step, index, width, height]` are the four edges of a strip. `HIGH` is a height that changes every time. `span` is where the row begins (negative). `in1` is the colour inside.
**Shortcomings.** A single function of 170 lines. Comments have moved one item up: "a kit bag, laced up" and "a cap" stand above the throw of the dice, not above the thing.
**Good.** Every locker has dice of its own by place, so one more thing in one does not change the next.

<!-- first scores 9 8 7 7 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `turn` → `PI`, `step` → `x0`, `index` → `y0`, `width` → `x1` or `index`, `height` → `y1` or `index`, `radius` → `index`, `HIGH` → `high`, `span` → `startX`, `in1` → `inside`.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `ship/geo.js`, `ship/props.js`, `ship/lair.js`, `ship/modern.js`, `ship/home.js`, `ship/left.js`, `ship/shared.js`, `ship/signs.js`, `lib/chance.js`
- **Bound but never used:** `round` (const, line 13)
