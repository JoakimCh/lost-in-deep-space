# ship/odd.js

[Source](../../src/ship/odd.js) · 725 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 6 | 8 | 6 | 7 |

**What it does.** Rooms that do not belong: the hearth with a painted view, the ship as a model, clocks, the quiet chamber, jars, telephones, the tank, the valves and the hall of memory.
**Bugs.** *(corrected, see below)* `modelroom` puts the red light "where the room is" with the numbers of the old ship: 8 km long, 336 m wide, zero in the middle (`SCALE = 3.3 / 8000`, `room.cx * 4 * SCALE`). The new ship starts at zero and is far smaller, so the light always stands near the middle of the model and off to one side. The sign says SCALE 1:2400. The text on using the model (game.js, 'model') has the same mistake.
**Names.** *(corrected, see below)* `from` is an angle in at least five places; `site` is a colour in `sky`; `POWER` is a phase in `hill` and a list of points in `tri`; `angle` in the stream and in `quiet` is a width and a counter; `wide` in the jars is which creature is in it; `otherCurveAt` is how full the hull is; `deep`, `high`, `height` in the model are half depth, full height, half height; `str`, `yy`, `zz`. `valves(otherSite)` is the kit, and `kit` in it is a set of functions. `scale => upside(scale, PROPS)` is the kit.
**Shortcomings.** `modelroom` and `datahall` are 150 and 90 lines in one go. The local `clock` is not used by the clock room any more (it uses `clocks.js`).
**Good.** The meadow painted on glass and the foam wedges of the quiet room are lovely ideas, cheaply done.

<!-- first scores 7 6 5 6 6 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Bugs:** fixed.
- **Names:** `from` → `angle`, `site` → `color`, `POWER` → `phase` or `squareness` or `points`, `angle` → `half` or `index`, `wide` → `creature`, `otherCurveAt` → `fullnessAt`, `deep` → `halfDeep`, `str` → `word`, `yy` → `lampY`, `zz` → `lampZ`, `kit` → `draw`, `otherSite` → `kit`, `scale` → `kit`.

## Facts from the code

- **Used by:** `ship/later.js`, `ship/rooms.js`
- **Imports:** `ship/phone.js`, `ship/geo.js`, `ship/manifold.js`, `ship/props.js`, `ship/wait.js`, `ship/mainframe.js`, `ship/clocks.js`, `ship/clockmaker.js`, `ship/over.js`, `ship/maker.js`, `ship/signs.js`, `ship/ingle.js`, `ship/core.js`, `lib/chance.js`
- **Bound but never used:** `clock` (const, line 31), `u` (param, line 104), `wallThick` (const, line 153), `room` (const, line 368), `dice` (const, line 391), `wallThick` (const, line 571), `mine` (const, line 573)
