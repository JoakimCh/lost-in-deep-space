# render/gfx.js

[Source](../../src/render/gfx.js) · 164 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 10 | 9 | 8 | 9 | 9 |

**What it does.** The graphics settings. `DIALS` holds every setting with its choices and what each choice means in numbers, `PRESETS` the four ready sets, `Gfx` one choice of settings that can be written as a short text.

**Names.** *(corrected, see below)* In `read`, `innerBase` is the first word and `dir` is the rest of the words (it was `rest`-like before). `v` in `put` could be `choice`.

**Good.** Adding a setting is one record. The texts explain in plain words what a player gains and loses. This is how the other tables in the game should look.

**Bugs.** None found.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `innerBase` → `first`, `v` → `choice`, `dir` → `rest`.

## Facts from the code

- **Used by:** `game/ui.js`, `main.js`, `render/renderer.js`
- **Imports:** nothing
