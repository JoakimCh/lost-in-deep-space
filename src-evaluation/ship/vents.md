# ship/vents.js

[Source](../../src/ship/vents.js) · 154 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 6 | 5 | 5 | 6 |

**What it does.** The air handler, fan guards and frames, and the outlets high on a wall in rooms where the plan brings air.
**Bugs, caused by the renaming.** *(corrected, see below)* In the part that is never reached (see below) one thing has two names: `ductLane` gives `reach`, `burns` and `weight`, `airways` reads `radius`, `size` and `w`. No harm today, but it would break the day somebody took the code back into use.
**Names.** What comes back from `ductLane` is `{ radius: dice, insulin: outlets }`: the names were `r` and `ins`, and mean dice and what the plan brings in.
**Dead or redundant.** `ductLane` returns before its second half, and since then the long duct in `airways` is dead: about 80 lines. `seen` is always false. pipes.js draws the ducts now.

<!-- first scores 7 6 5 5 5 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Bugs:** fixed, the dead half is gone.
- The long duct that was never drawn, `ductLane` and `seen` are gone, some 100 lines. `airways` only hangs the outlets now.

## Facts from the code

- **Used by:** `ship/raise/extras.js`, `ship/tunnels.js`
- **Imports:** `ship/geo.js`, `ship/props.js`, `ship/modern.js`, `ship/pipes.js`, `lib/chance.js`, `lib/numbers.js`, `rooms/index.js`
