# ship/wait.js

[Source](../../src/ship/wait.js) · 319 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 8 |

**What it does.** The tram platform's seats, departures, kiosk and luggage; the telephone exchange, front and back.
**Names.** *(corrected, see below)* `text` in `switchboard` is a socket and hides the function `text`. `innerStr, str` are where to and when. In `behind`, `wide, width` are the two edges.
**Dead or redundant.** A loop over one value (`[mid - 4.6]`). The header speaks of a stream "given in as r".

<!-- first scores 9 8 7 7 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `innerStr` → `destination`, `str` → `time`, `wide` → `left` or `right`, `width` → `right` or `left`, `text` → `socket`.

## Facts from the code

- **Used by:** `ship/odd.js`, `ship/rooms.js`
- **Imports:** `ship/geo.js`, `ship/props.js`, `ship/seats.js`, `ship/signs.js`, `lib/chance.js`
- **Bound but never used:** `col` (param, line 17), `clean` (param, line 17), `site` (param, line 177)
