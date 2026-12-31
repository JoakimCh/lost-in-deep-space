# ship/stop.js

[Source](../../src/ship/stop.js) · 300 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 7 | 7 |

**What it does.** What makes a deck a tram stop: studs, columns, clock, lights, bins, line maps, ticket machines, a timetable.
**Names.** *(corrected, see below)* Here the renaming went furthest astray: `beat` is a size, `minutes` a direction, then a colour, then really minutes; `hereX` is a z; `lampA`, `width` and `lampB` are the places of the map, the machines and the timetable; `measure` is minutes and `height` the hour on the clock; `length` the x of the line; `width` a column of the timetable. `col` is a column.
**Shortcomings.** The option `c: site` and `L` are still single letters. "Own stream (294)" in the header no longer exists. A line's colours are written twice.

<!-- first scores 9 7 5 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `hereX` → `hereZ`, `beat` → `size` or `y1` or `share`, `minutes` → `dir` or `color`, `hereX0` → `z0`, `lampA` → `mapX`, `width` → `machineX` or `column`, `lampB` → `timetableX`, `measure` → `minute`, `height` → `hour`, `length` → `lineX`, `option c` → `site`, `option L` → `line`.

## Facts from the code

- **Used by:** `ship/raise/wells.js`, `ship/walls.js`
- **Imports:** `ship/geo.js`, `ship/signs.js`, `ship/clocks.js`, `lib/chance.js`
