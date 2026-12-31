# game/game.js

[Source](../../src/game/game.js) · 3131 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 5 | 8 | 4 | 6 |

**What it does.** The centre of play: makes every system, holds the save, the needs, what he looks at and can use, lifts, trams, sleep, the terminals, the menu, and the order of everything in a picture.

**Bugs, caused by the renaming** *(corrected, see below)*
- Line 1209, in `scoping`: `renderer.far.aim = { depth: player.dir(), half }`. `render/farmemory` reads `aim.dir`. Looking through a telescope gives an error.
- Line 3099: `this.dead?.m`. The body in `game/death` is now called `mesh`, so the colours no longer fade when he is dead.

**Older mistakes, not from the renaming**
- `read`: `u.room.seed` does not exist (`u.room` is the loaded room; the seed is in `u.room.room.seed`). Which book he takes down does not depend on the room.
- `use.what === 'model'` in `useOf`: the place of the red light is worked out as if the ship lay round zero (`cx / 12 / SECTIONS_X + 1) / 2`, `cz > 0` for starboard). The new ship begins at zero, so it never says stern, and always starboard.
- `terminal`, CREW: `DECK ${room.cy - 3}` gives a deck below zero on the three lowest decks.

**Names.** *(corrected, see below)* `it` for an item in most places. `props` is an angle, a spider and a drawing kit. `eye` in `consume` is what a food gives. `value` in `update` is the ship hours gone by. `textContent` in `liftMenu` is a deck, `mesh` is a sentence in the list of needs, `roll` is a key. `pitch`, `lum` and `ease` are fine. `minH` and `quakeT`, `saveT`, `hintT`, `logN` are half words.

**Shortcomings**
- 3130 lines. `update` is 453 lines, `useOf` 460, `geo` 190. Each of these is a file of its own waiting to be cut out: shapes of items (`geo`), growing (`plot`), machines and terminals (`terminal`), sitting and drawing, lift and tram.
- `useOf` is a row of seventy `if (use.type === …)`. A table by type, as in `game/deeds`, would let every system register its own uses.
- `consume` holds a table of foods in the middle of a method; `pack` has another table of the same kinds with weights, `ui` a third with names. One table of things would do.
- `this.weight = undefined` in `sleep` (and in `game/body`) is a field nobody has.
- `layout` is imported and not used.

**Good.** The texts, the order of the picture, and the comments on why things happen in that order.

<!-- first scores 6 5 6 4 5 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Bugs:** fixed, both.
- **Names:** `props` → `angle` or `animal`, `eye` → `GIVES`, `value` → `hours`, `textContent` → `deck`, `mesh` → `sentence`, `it` → `item`.

## Facts from the code

- **Used by:** `game/death.js`, `game/sketch.js`, `main.js`
- **Imports:** `game/impact.js`, `game/shards.js`, `game/sheets.js`, `lib/things.js`, `ship/core.js`, `ship/layout.js`, `game/climb.js`, `ship/plan.js`, `ship/geo.js`, `game/world.js`, `render/shape.js`, `game/player.js`, `game/fauna.js`, `game/cats.js` and 77 more
- **Bound but never used:** `layout` (import, line 7), `coat` (param, line 249), `book` (param, line 1222), `tape` (param, line 1534), `sx` (const, line 2095), `sz` (const, line 2095), `dice` (const, line 2466), `day` (const, line 2478), `sec` (const, line 2866)
