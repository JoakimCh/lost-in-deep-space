# game/pack.js

[Source](../../src/game/pack.js) · 373 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 8 | 8 | 8 | 8 |

**What it does.** What he carries, what it weighs, putting down and picking up.

**Bug, caused by the renaming.** *(corrected, see below)* `offer` hands back `{ label, sub, finish: act }` in five places. The button calls `act()`. **Nothing that lies about can be picked up: the game stops with an error.** It must be `act`.

**Names.** *(corrected, see below)* `gun` in `load`, `lay` and `gone` is any thing that lies somewhere. `worldPo` is a number. `innerGun` is the gun he is about to take. `at` in `falls` and `lay` is a time.

**Dead or redundant.** `EASY` and `MAX` are used by the bag; fine.

**Shortcomings.** `WEIGHT` is one of three tables with the same kinds (see `game/game`).

<!-- first scores 3 8 7 8 6 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Bugs:** fixed.
- **Names:** `innerGun` → `wanted`, `gun` → `kind` or `thing`, `worldPo` → `v`.

## Facts from the code

- **Used by:** `game/game.js`, `game/ui.js`
- **Imports:** `game/items.js`, `ship/guns.js`, `ship/geo.js`, `ship/lair.js`, `lib/chance.js`, `lib/clock.js`
