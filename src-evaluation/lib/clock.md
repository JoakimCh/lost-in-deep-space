# lib/clock.js

[Source](../../src/lib/clock.js) · 35 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 9 | 8 | 9 | 8 |

**What it does.** The game's own clock: `after` for things that happen later, `stop` to call one off, `tick` once a picture, `restart` for the test page.

**Possible bugs** *(corrected, see below)*
- `tick` takes everything that is due off the list before running it. If one act throws, the others due in the same tick are lost.
- For the same reason `stop()` has no effect on something due in the same tick, when an earlier act of that tick calls it.
- `restart` sets `count` back to 0, so a number kept from before could stop something new. Only matters on the test page.

**Names.** *(corrected, see below)* `innerDue` is an automatic name; the outer `due` is a list, so `due` for the item and `dueNow` for the list would read better. `stop(order)` takes the number `after` gave: `ticket` or `id`.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Bugs:** fixed, all three.
- **Names:** `innerDue` → `item`, `due` → `item` or `ready`, `order` → `ticket`.

## Facts from the code

- **Used by:** `game/arms.js`, `game/arriving.js`, `game/audio.js`, `game/body.js`, `game/boot.js`, `game/cats.js`, `game/chalk.js`, `game/cinema.js`, `game/death.js`, `game/deeds.js`, `game/dens.js`, `game/drift.js`, `game/drink.js`, `game/fishing.js` and 22 more
- **Imports:** nothing
