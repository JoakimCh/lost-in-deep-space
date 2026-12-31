# render/prints.js

[Source](../../src/render/prints.js) · 294 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 10 | 8 | 8 | 7 | 8 |

**What it does.** Draws the eight printed sheets on the walls: the newspaper, the missing cat, a film, a dance, the tram times, two posters and a child's drawing.

**Names.** *(corrected, see below)* `seconds` in `mid` is how far the text is stretched sideways. `amount` and `index` in the newspaper are x and y the wrong way round (`index` is x, `amount` is y). `distance` in the drawing is x, `amount` the height of a person.

**Shortcomings.** One function with eight `if` blocks. A list of eight small functions would read better and could not fall through.

**Bugs.** None found.

<!-- first scores 10 8 7 7 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `seconds` → `stretch`, `index` → `x`, `amount` → `y` or `tall`, `distance` → `x`.

## Facts from the code

- **Used by:** `render/atlas.js`
- **Imports:** nothing
