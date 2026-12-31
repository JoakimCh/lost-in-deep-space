# ship/craft.js

[Source](../../src/ship/craft.js) · 488 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 8 | 8 | 6 | 7 |

**What it does.** Chapel (round window of coloured glass, candles, name plates), laundry lines, and workshops (rowing boat, carousel horse, lathe).
**Names.** *(corrected, see below)* `scale` and `share` are the two directions of a cloth in `drape`; the comment calls them s and t. `col` is a colour here, elsewhere a column. `lines` is half the length of the boat and the length of a shirt. `halfDeep` is handed to `laundry` and `workshop` and not used.
**Dead or redundant.** The wall is asked for by `site.who[1] % 4` twice, once for the glass and once for the colour of its light: one table with both would hold them together.
**Shortcomings.** Three subjects in one file, each big enough for its own. The boat alone is 75 lines in a chain of `if`.
**Good.** The coloured windows are little functions that answer "what colour is it here".

<!-- first scores 8 8 6 6 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `scale` → `s`, `share` → `t`, `lines` → `halfLong`, `s` → `across`, `t` → `down`.

## Facts from the code

- **Used by:** `ship/mess.js`, `ship/rooms.js`
- **Imports:** `ship/geo.js`, `ship/props.js`, `ship/middle.js`, `ship/carve.js`, `ship/turner.js`, `ship/folding.js`, `lib/chance.js`
- **Bound but never used:** `x` (param, line 28), `y` (param, line 28), `corner` (param, line 72), `out` (param, line 72), `at` (const, line 217), `halfDeep` (param, line 261), `eased` (const, line 357)
