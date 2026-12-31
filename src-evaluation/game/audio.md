# game/audio.js

[Source](../../src/game/audio.js) · 845 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 7 | 7 |

**What it does.** All sounds, made from noise and tones: steps, doors, guns, creatures, radio, organ, and the ship's own hum. `noise` and `tone` are the two bricks; `out` places a sound in the room.

**Names** *(corrected, see below)*
- `gun(pos, kind)`: `pos` is the name of an event (`'release'`, `'slap'`), not a place. Every other method has a place there.
- `list` is a duration in `clang`, `screech` and `roar`. `loaded` is a delay and `cells` a chord in `organ`. `source` is a note in `radio`. `index` is a frequency in `start`.
- `gainOf` is a function in `start` and a sound node in `out`.
- `radius` in `start` is how many seconds an echo lives.

**Dead or redundant.** `loop` also returns `filter`, which nobody uses.

**Shortcomings**
- About 60 sounds as methods of one class. Most of them could be a table, or a second file, with the engine left here.
- `game/screens` asks for `audio.buzz?.()`. There is no `buzz`; the question mark hides it.

**Bugs.** None found here. `game/hear` calls the sound table under a wrong name, see there.

<!-- first scores 9 7 5 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `pos` → `what`, `list` → `seconds`, `loaded` → `wait`, `cells` → `chord`, `source` → `note`, `index` → `freq` or `amount`, `gainOf` → `gain` or `volume`, `radius` → `seconds`.

## Facts from the code

- **Used by:** `main.js`
- **Imports:** `game/bang.js`, `lib/chance.js`, `lib/clock.js`
- **Bound but never used:** `pos` (param, line 759)
