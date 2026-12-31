# ship/industry.js

[Source](../../src/ship/industry.js) · 506 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 7 |

**What it does.** The middle of the technical rooms: pumps, boiler, transformer, blower; the double row of tape cabinets; the armourer's bench; the kerb and telegraph round a turbine.
**Names.** *(corrected, see below)* `halfWide` is an angle in `bolts` and half a width everywhere else. `wide` is an angle in the pumps, the blower and the telegraph. `list` in the boiler and in `engineroom` is a length. `radius0` where there is no second radius. `lead` in `engineroom` is whether this is the turbine that gets the telegraph.
**Shortcomings.** `armory` is the armourer's bench, while the armoury's walls are in `guns.js`. `plinth` paints its line with the solid switch off and on by hand, like most files here: a `geo.soft(() => ...)` would do it once.
**Good.** Pumps lead to the pipes of the ceiling. One of them stands without its guard.

<!-- first scores 9 8 6 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `halfWide` → `angle`, `wide` → `angle`, `list` → `halfLong`, `radius0` → `radius`, `lead` → `withTelegraph`.

## Facts from the code

- **Used by:** `ship/middle.js`, `ship/rooms.js`
- **Imports:** `ship/made.js`, `ship/geo.js`, `ship/signs.js`, `ship/mainframe.js`, `ship/props.js`
- **Bound but never used:** `halfWide` (param, line 181), `site` (const, line 228), `dice` (const, line 457)
