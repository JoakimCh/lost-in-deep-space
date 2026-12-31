# rooms/pottery.js

[Source](../../src/rooms/pottery.js) · 156 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 8 | 7 | 8 | 8 |

**What it does.** The pottery: a record like the others, and the only room file that also draws furniture (`pieces`: the kiln, the wheel, the shelves with pots).

**Bugs** *(corrected, see below)*
- **Lines 94 to 96, caused by the renaming.** Two loops inside each other are now both called `side`: `geo.both(side => geo.both(side => …))`. They used to be `s` and `e`. The inner one hides the outer one, so both the x and the z of a leg come from the same number. The potter's wheel has two pairs of legs on one diagonal in place of four legs in the corners. Fix: name them `side` and `end`.

**Names.** Apart from that the drawing code is clear.

**Good.** Proof that a room can bring its own furniture without `ship/props` knowing about it. More rooms could do this; see the overview.

**Shortcomings.** Drawing and data are in one file here and apart everywhere else. Either is fine, but the rule should be written down in `docs/notes/new-room.md`.

<!-- first scores 5 8 7 8 6 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Bugs:** fixed.

## Facts from the code

- **Used by:** `rooms/index.js`
- **Imports:** nothing
- **Bound but never used:** `side` (param, line 94)
