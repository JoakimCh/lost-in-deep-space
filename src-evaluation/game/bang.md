# game/bang.js

[Source](../../src/game/bang.js) · 78 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 10 | 8 | 8 | 9 | 9 |

**What it does.** Works out the sound of a shot, sample by sample, for four guns and three takes each.

**Names.** *(corrected, see below)* `keys` is the kind of gun. `radius` is the strength of a filter, `number` a frequency, `index` how many samples the click of the slide lasts, `width` a slight change of pitch.

**Good.** The table `VOICES` with one remark per gun is a pleasure to read, and one function does the rest.

**Bugs.** None found.

<!-- first scores 10 8 6 9 9 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `keys` → `kind`, `radius` → `strength`, `number` → `freq`, `width` → `pitch`.

## Facts from the code

- **Used by:** `game/audio.js`
- **Imports:** nothing
