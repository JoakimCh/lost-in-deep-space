# game/cats.js

[Source](../../src/game/cats.js) · 1019 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 7 | 8 | 8 | 8 |

**What it does.** Strays, and the cat that takes to him: it walks in his own footsteps, sits, sleeps, hunts rats, hides from creatures, and cannot be hurt.

**Bugs, both caused by the renaming.** *(corrected, see below)* Together they mean that the cat he has fed hardly follows him.
- **Line 380:** a footstep is stored as `{ …, r: room }` and read as `.room` (lines 398 and 467). `appear` and `join` therefore find only the first step of a trail, the one written on line 372 with `room`.
- **Lines 346, 400 against 472 to 757:** which footstep the cat is on is stored as `stepCount` by `make` and `appear`, and read as `normal` everywhere else. After `appear` it is not known where the cat stands on the trail.

**Names** *(corrected, see below)*
- `cat` in `wrap` is an angle and in `clamp` the lower limit. `shift` in `whim` is a rat, in `mine` what frightens the cat, in `part` a weight.
- `normal` should be `stepCount`. `cats` in `appear` is a distance. `phL`, `phR` are phases.
- `z` in `steps` is the last footstep.
- `mine` is both the method for his own cat and a truth value.

**Good.** Walking in his footsteps is a cheap and safe way to get about. The writing is lovely.

**Shortcomings.** `mine` is 170 lines with nine states in a row of `if`. A method per state would read better.

<!-- first scores 4 7 6 8 6 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Bugs:** fixed, both.
- **Names:** `cat` → `angle` or `low`, `before` → `high`, `shift` → `weights` or `threat`, `cats` → `distance`, `phL` → `phaseLeft`, `phR` → `phaseRight`, `z` → `lastStep`, `mine` → `isMine`, `rat2` → `other`, `normal (step of the trail)` → `stepCount`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `render/poses.js`, `ship/geo.js`, `game/insects.js`, `game/fauna.js`, `ship/core.js`, `lib/chance.js`, `lib/clock.js`, `lib/geometry.js`
- **Bound but never used:** `u` (param, line 222), `u` (param, line 240)
