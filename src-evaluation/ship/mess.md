# ship/mess.js

[Source](../../src/ship/mess.js) · 514 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 8 |

**What it does.** Mess halls in three moods (any day, a birthday, closed), the serving counter, and the things of a school: cubbies, nature table, framed teams, pictures on a line.
**Names.** *(corrected, see below)* `halfLong` and `seatZ` in `cake` are angles. `pointAt(tint, height)` there takes an angle called `tint`. `board(tint, halfLong, b, width, height, z)` in `gallery` are four edges of a rectangle, `b` still one letter. `width` in loops is a place, in `cubbies` even a throw of the dice.
**Shortcomings.** Mood is a bare number (0, 1, 2, 3); names would read better. A mess hall and a school have little to do with each other.
**Good.** At a birthday one table has the cake, and only that one is laid differently.

<!-- first scores 9 8 6 7 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `halfLong` → `angle` or `x0` or `x1`, `seatZ` → `angle1`, `tint` → `angle`, `b` → `y0` or `y1`, `width` → `x1` or `x` or `roll` or `offset`, `height` → `y1`.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `ship/made.js`, `ship/geo.js`, `ship/props.js`, `ship/middle.js`, `ship/craft.js`, `ship/signs.js`
- **Bound but never used:** `dice` (param, line 163), `index` (const, line 192)
