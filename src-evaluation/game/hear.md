# game/hear.js

[Source](../../src/game/hear.js) · 179 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 8 | 7 | 9 | 7 |

**What it does.** Useful things are heard before they are seen, through the doors and along the way he would have to walk.

**Bugs, caused by the renaming** *(corrected, see below)*
- Line 173: `values.play(…)`, while every voice in the table is called `act`. As soon as the first sound is due the game stops with an error. The test page has no sound, so the tests do not see it.
- Line 119: `key: id + ':' + use.normal`. It must be `use.number`. Without it all things in a room share one key and one waiting time.

**Names.** *(corrected, see below)* `muffle` is the number of the nearest open room. `values` is the voice.

**Shortcomings.** The imports stand above the comment of the file, which is broken in an odd place.

**Good.** A real search through the rooms, five times cheaper than it sounds because it runs every .7 seconds.

<!-- first scores 3 8 7 9 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Bugs:** fixed, both.
- **Names:** `muffle` → `doorway`, `values` → `voice`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `lib/chance.js`, `lib/clock.js`
