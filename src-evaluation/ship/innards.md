# ship/innards.js

[Source](../../src/ship/innards.js) · 334 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 8 | 8 | 7 | 7 |

**What it does.** What shows behind a missing wall panel: electronics, wiring, coolant, water pipes, wool or bare ribs, by the kind of room (`behind` in `src/rooms`). Also the plate beside a door and the light switch.
**Names.** *(corrected, see below)* `kindFor(type, amount)`: `amount` is a throw of the dice. In the table of chances `home` is any row. `slack` in the rack is the lamp's rhythm. `list` is how far a loose wire hangs. `lay` in `water` is the finish. `wearRoll` in `doorPlate` is a point one metre in front of the wall, no roll at all; in `wool` it is the bulge. `paint(tiltRoll)` takes a colour. `cellWide`, `cellHigh` in `wool` are the left and right edge.
**Shortcomings.** `innards` has 13 parameters by position. Wiring and coolant are written out inside it while wool, water and ribs have functions of their own: the wiring alone is 60 lines. "`behind` in src/rooms" stands loose under the comment it belongs to.
**Good.** The mix of kinds is a table of chances per kind of room, set in that room's own file.

<!-- first scores 8 8 5 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `amount` → `roll`, `home` → `row`, `slack` → `rhythm`, `list` → `long`, `wearRoll` → `front` or `bulge`, `tiltRoll` → `color`, `cellWide` → `left`, `cellHigh` → `right`, `lay` → `finish`.

## Facts from the code

- **Used by:** `ship/raise/torn.js`, `ship/raise/walls.js`
- **Imports:** `ship/made.js`, `ship/geo.js`, `lib/chance.js`, `rooms/index.js`, `lib/numbers.js`
