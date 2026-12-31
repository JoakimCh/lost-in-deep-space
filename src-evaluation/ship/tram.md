# ship/tram.js

[Source](../../src/ship/tram.js) · 506 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** The car, the tunnel, the rail, the shut gates and the lamps of the tram.
**Names.** *(corrected, see below)* `along` is a function, and in `tube` a colour. In `car`, `wide` and `width` are the two ends of a piece; `near, width` too. `amount` is a direction. `dent` in `gate` is the size of the door. In `lampsAlong` and `rail`, `farX, count` are from and to. `doors` in `back` and `front` is an outline.
**Dead or redundant.** `CAR`, `MIDDLE_Z`, `TRACK` and `belly` are exported and used only here (`belly` has no user). `TRACK` is another name for `MIDDLE_Z`.
**Shortcomings.** `car` is 250 lines. The comment "the same places as in TUBELAMPS" names something that is now `lampsAlong`.

<!-- first scores 9 8 7 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `along` → `color`, `wide` → `from`, `width` → `to` or `side`, `index` → `from`, `near` → `from`, `amount` → `side`, `dent` → `size`, `farX` → `from`, `count` → `to`, `doors` → `outline`.
- `belly`, which nobody called, is gone.

## Facts from the code

- **Used by:** `game/tram.js`, `ship/doors.js`, `ship/rooms.js`
- **Imports:** `ship/geo.js`, `ship/signs.js`, `ship/props.js`
- **Exported, imported by nobody:** `CAR` (local 15), `MIDDLE_Z` (local 11), `TRACK` (local 10), `belly` (NOWHERE)
- **Bound but never used:** `room` (param, line 420)
