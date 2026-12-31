# game/walkers.js

[Source](../../src/game/walkers.js) · 794 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 7 | 8 | 6 | 7 |

**What it does.** The large creatures that walk their few sections: rounds, noticing, searching, hunting, running away, resting. They go through doors and are somewhere also when their rooms are not loaded.
**Bugs, caused by the renaming.** *(corrected, see below)* Line 687 changes `best.time`, which does not exist: the field is `distance`. Aimed at the head, the distance is up to 12 cm too long. Hardly noticed.
**Names.** *(corrected, see below)* The renderer is called `round`. In `look`, `width` and `depth` are section numbers and `blocked` is the list of areas that somebody walks in. `turn` in `route` is an entry in the queue. `look2`, `innerLow`. `place` is an angle.
**Dead or redundant.** `ready` always says yes. `const choices = (this.mine, this.reach(walker))` has a leftover before the comma. `room.lair` in `mine` is never set by the new ship.
**Shortcomings.** `act` is 170 lines of states. One function for each state, in a table, would let `game.js` and `dev.js` show them too.
**Good.** The states read like a story, and it never cheats: it knows only what it saw or heard.

<!-- first scores 8 7 6 6 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Bugs:** fixed.
- **Names:** `innerLow` → `low` or `stoop`, `width` → `sx`, `depth` → `sz`, `blocked` → `claimed` or `beat`, `turn` → `entry`, `place` → `bearing`, `this.round` → `this.renderer`, `look2` → `doubt`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `ship/geo.js`, `ship/core.js`, `ship/plan.js`, `ship/layout.js`, `ship/walker.js`, `game/fauna.js`, `game/insects.js`, `lib/chance.js`, `lib/geometry.js`
- **Bound but never used:** `sx` (param, line 45), `sy` (param, line 45), `sz` (param, line 45), `sectionKey` (const, line 145), `walker` (param, line 628), `save` (const, line 702)
