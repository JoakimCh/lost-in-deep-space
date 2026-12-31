# main.js

[Source](../src/main.js) · 355 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 6 | 8 | 5 | 7 |

**What it does.** Starts the game: settings from storage, the title screen, planning the ship, the renderer, the first rooms and shaders, then the frame loop with automatic resolution. Also sets up `window.G` for the test page and hands over to `models.js` on the model page.

**Possible bugs** *(corrected, see below)*
- `sessionStorage` is read without the `try` that guards `localStorage`. In a browser with storage blocked the page ends with "Could not start".
- `audio.vol = +(store.get('erebos.vol') ?? 1)`: anything unreadable in storage gives NaN. The same holds for `sens` and `dusk`.

**Names** *(corrected, see below)*
- `lid` / `lidT`: a ceiling for the resolution and when it runs out. `ceiling`, `ceilingUntil`.
- `frameTest` is `game.update` under another name; `G.frame` could be given directly.
- `restart` is imported from the clock while `screen.opts.restart` reloads the page: import it as `restartClock`.
- Storage keys still say `erebos`, an earlier name of the game.

**Dead or redundant.** The first argument of the `init` callback (`state`) is not used.

**Shortcomings.** `boot()` is some 190 lines doing eight jobs: settings object, title, renderer, input table, test page, loading, start and restart after death. `applyGraphics` and the resolution logic in `frame` belong in a small class of their own. The chained `times.length = slow = fast = lidT = 0` is clever rather than clear.

<!-- first scores 8 6 7 5 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Bugs:** fixed, both.
- **Names:** `lid` → `ceiling`, `lidT` → `ceilingUntil`, `frameTest` → `oneFrame`.

## Facts from the code

- **Used by:** no import (started by a page)
- **Imports:** `render/renderer.js`, `build.js`, `render/gfx.js`, `render/pick.js`, `game/ui.js`, `game/audio.js`, `game/input.js`, `game/game.js`, `game/tour.js`, `game/death.js`, `game/sketch.js`, `game/dev.js`, `ship/sections.js`, `game/waking.js` and 4 more
- **Bound but never used:** `state` (param, line 232)
