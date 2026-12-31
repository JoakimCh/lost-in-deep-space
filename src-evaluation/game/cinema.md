# game/cinema.js

[Source](../../src/game/cinema.js) · 638 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 7 | 7 |

**What it does.** Five short silent films drawn by a shader while they run, their title cards, the beam of light through the dust, the lamps that light the seats, and the piano music.

**Names.** *(corrected, see below)* `start` in `update` is the number of seconds the shader gets. `innerMode` is how far into the shot he is, `lum` the brightness, `count` the flicker of the lamp and `chord` the colour of the film. `measure` in `hit` is a note. `kind` is the kit made by `kit()`. `corner` in `sound` is the time and is never used.

**Shortcomings.** Films are arrays: `film[1][other[2]]`, `film[6]`. With field names (`title`, `shots`, `cards`, `tint`, `root`, `scale`, `thought`) the comment above them would not be needed.

**Good.** One buffer, one shader, one small music player, and it tells five stories.

**Bugs.** None found.

<!-- first scores 9 7 6 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `measure` → `note`, `innerMode` → `intoShot`, `start` → `seconds`, `lum` → `bright`, `count` → `flicker`, `chord` → `filmColor`, `corner` → `time`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `lib/things.js`, `lib/geometry.js`, `lib/gpu.js`, `lib/chance.js`, `lib/clock.js`
- **Bound but never used:** `corner` (param, line 605)
