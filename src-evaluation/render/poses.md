# render/poses.js

[Source](../../src/render/poses.js) · 55 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 10 | 8 | 8 | 9 | 9 |

**What it does.** Collects the movement functions of all animals, robots and loose things, and makes one shader out of them, told apart by a number. That avoids making a big shader for every kind.

**Names.** *(corrected, see below)* `state` is the source text of a function. `HOLE` here is the opening of a robot's hatch from `ship/bots`; `render/lib` and `ship/lair` export another `HOLE`. Three different things with one name.

**Shortcomings.** A pose must be announced while the modules load. The error text says so, which is good.

**Bugs.** None found.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `state` → `source`.

## Facts from the code

- **Used by:** `game/air.js`, `game/birds.js`, `game/brass.js`, `game/cats.js`, `game/doorlights.js`, `game/drips.js`, `game/fauna.js`, `game/insects.js`, `game/parts.js`, `game/robots.js`, `game/stream.js`, `game/tracks.js`, `game/weaver.js`, `game/welders.js` and 3 more
- **Imports:** `ship/bots.js`
