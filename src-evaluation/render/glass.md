# render/glass.js

[Source](../../src/render/glass.js) · 136 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 7 | 8 | 8 |

**What it does.** The material for clear glass: pod lids and window panes. Dirt, film, cracks and mirrored lamps.

**Names.** *(corrected, see below)* `voronoi` makes smooth value noise, not a Voronoi pattern. `speck`, `rag`, `fine` are good.

**Dead or redundant.** `cloud` works out by hand exactly what `voronoi('cloud', 'at.xy * 9. + at.zy * 5.')` would write. The same noise stands a third time as `vn2` in `render/scar`.

**Bugs.** None found.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `voronoi` → `valueNoise`.

## Facts from the code

- **Used by:** `game/panes.js`, `game/shards.js`, `game/world.js`
- **Imports:** `render/lib.js`
