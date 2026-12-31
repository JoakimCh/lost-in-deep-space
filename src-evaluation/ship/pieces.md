# ship/pieces.js

[Source](../../src/ship/pieces.js) · 29 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 9 | 9 | 9 |

**What it does.** Takes the furniture that rooms bring along in their own files and makes it stand in the ship like any other piece.
**Names.** *(corrected, see below)* `item` is a kind of room. The rest reads well.
**Good.** This is how all furniture should be made: whoever writes a piece only draws. It also refuses two pieces of one name.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `item` → `kind`.

## Facts from the code

- **Used by:** `ship/raise/common.js`, `ship/raise/furnish.js`
- **Imports:** `ship/geo.js`, `ship/props.js`, `rooms/index.js`, `lib/chance.js`
