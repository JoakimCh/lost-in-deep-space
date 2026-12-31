# game/ui.js

[Source](../../src/game/ui.js) · 1803 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 7 | 8 | 4 | 7 |

**What it does.** Everything on the screen that is not the picture: the style sheet (900 lines of CSS), bars, prompt, messages, the start screen, the menu with its pages, terminals, the death screen, and the table of all things he can carry.
**Bugs, caused by the renaming.** *(corrected, see below)* The tracker's page reads `save.tracker.charge` (lines 1427–1431), but `tracker.js` stores `strength`. The bag shows "NaN% left" and never offers to load a cell. `pack.js:226` reads `charge` too, so a tracker that is laid down loses what it had.
**Names.** *(corrected, see below)* `scale` is a key in nearly every small function (`[scale, name]`). `weight` is a wait, a date and a description. `loaded` is an element of the page. `fedBack` is the bar of what he hit, `glassFrame` the list of goals: both are invented words. `say1`, `bars_`. `perf` in `toggle` is a promise. `event` is an entry in a filter.
**Dead or redundant.** `fold` is exported and used only here and handed to the help page. Several rules in the CSS are written twice: an old look, and further down "the menu", which overrides it (`.btn`, `.panel h2`, `.it`, `.sys`, `.tabs`). The three blocks `@media (max-width:640px)` in a row can be one.
**Shortcomings.** Four files in one: style, things he can carry, the menu, the heads-up display. The start text says "seven decks", but the size of the ship can be set.
**Good.** No library, and still tidy: each page is one method, and sections remember whether they were open.

<!-- first scores 6 7 6 4 6 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Bugs:** fixed.
- **Names:** `loaded` → `section` or `row`, `scale` → `key` or `kind` or `mark` or `tab` or `does`, `event` → `entry` or `element`, `weight` → `text` or `wait`, `perf` → `measured`, `fedBack` → `foeBar`, `glassFrame` → `goalList`.

## Facts from the code

- **Used by:** `game/dev.js`, `game/game.js`, `game/input.js`, `game/loader.js`, `game/map.js`, `game/pack.js`, `game/railarm.js`, `game/record.js`, `game/replicator.js`, `main.js`
- **Imports:** `game/help.js`, `build.js`, `render/gfx.js`, `game/grow.js`, `game/sketch.js`, `game/chalk.js`, `game/news.js`, `game/tapes.js`, `game/death.js`, `ship/guns.js`, `game/pack.js`, `game/input.js`
- **Exported, imported by nobody:** `fold` (local 14)
- **Bound but never used:** `game` (param, line 1508)
