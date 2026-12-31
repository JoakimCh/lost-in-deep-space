# lib/vectors.js

[Source](../../src/lib/vectors.js) · 22 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 10 | 9 | 9 | 10 | 9 |

**What it does.** Places and directions as plain lists, [x, y, z]. Every one of these makes a new list and leaves what it gets alone. Vec3 in maths.js is the other kind: an object that is changed in place, for whatever happens in every picture.

**Worth knowing.** Makes a new list each time. That is safe, but wrong for what happens hundreds of times in every picture: there `maths.js` is meant.

## Facts from the code

- **Used by:** `game/cats.js`, `game/crawl.js`, `game/gore.js`, `game/impact.js`, `game/perch.js`, `game/react.js`, `game/shards.js`, `game/steam.js`, `game/welders.js`, `ship/bedding.js`, `ship/boat.js`, `ship/carve.js`, `ship/controls.js`, `ship/craft.js` and 11 more
- **Imports:** nothing
