# ship/viewports.js

[Source](../../src/ship/viewports.js) · 203 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 8 | 9 |

**What it does.** The windows in the hull: six styles, each with frame, sill and shutter.
**Names.** *(corrected, see below)* `corners`: `site` is a corner. `rows` in `rim` is the part of the direction towards the room. `hole.port` is the style, also when it is not `port`. `[here, here2]`, `[next, third]`.
**Good.** Says why phone and computer throw the dice equally often.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `site` → `corner`, `rows` → `inward`, `here` → `cornerA`, `here2` → `cornerB`, `next` → `cornerC`, `third` → `cornerD`.

## Facts from the code

- **Used by:** `ship/raise/openings.js`, `ship/raise/windows.js`
- **Imports:** `ship/geo.js`
