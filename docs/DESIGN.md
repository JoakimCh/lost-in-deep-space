# Design

## The feeling

Bleak, slow and strangely beautiful. There is no combat and no quest marker. The pull is always the next doorway. Survival exists to give walking a rhythm: go out, find parts, come back, sleep.

**Is he alone?** Never answered. The game only leaves signs: a mug still warm, a terminal used three hours ago, fresh tally marks, a door you left open now closed, footsteps, knocks that answer you, and a light walking along the far wall of the Hollow that goes out when you point your lamp at it. `Game.hint()` schedules them minutes apart.

## Rendering: "the ship is a function"

`src/ship/` maps integer coordinates to rooms, and nothing else is stored. Everything visible is evaluated from that at three ranges.

### 1. Near (0–35 m): real geometry, one material
- `rooms.js` builds each room in a worker as **one merged mesh**, so a room is one draw call. Rooms are culled by walking through open doorways and shrinking a screen rectangle (portals).
- One uber-shader (`render/lib.js`) covers everything. Twelve materials are baked on the GPU at startup into texture arrays (`bake.js`).
- **The biome field.** `field()` exists twice, in JS and in WGSL, reading the same 32³ noise. It says how overgrown, rusted, wet or fleshy any point is. The generator uses it to place plants; the shader uses it to eat paint, pool water and creep moss over edges. They always agree.
- Medium and high tiers add parallax-stepped surfaces and micro detail within arm's reach.

### 2. Light (48 × 12 × 48 m around you): the voxel light field
- Rooms also produce 25 cm voxels, written into a **toroidal** 3D texture that scrolls with the player (`lightfield.js`).
- A compute pass path-traces 221,000 probes, one slice per frame, into L1 spherical harmonics with multiple bounces.
- That one structure supplies indirect light, soft shadows for every lamp, reflections in wet surfaces, and a froxel fog volume. No lightmaps or screen-space passes, and the cost does not depend on scene complexity.
- The hand lamp has a real shadow map plus one virtual bounce light where the beam lands.

### 3. Far (everything vast): far memory
- The Hollow (a canyon 190 m wide and 280 m high, running the length of the ship) and the outside of the hull are **never drawn per frame**. They are signed-distance worlds (`farmemory.js`).
- A compute pass ray-marches a few 128² tiles per frame into an octahedral panorama storing **colour and distance**. The screen recalls it with a few fetches per pixel, using the distance to correct parallax as you walk.
- When you move far enough, a second panorama is computed in the background and cross-faded in.
- So a forest, hanging roots, footbridges, light shafts and thousands of rooms cost a fixed, small amount per frame. That is what makes it plausible on a phone.

### Tiers
`TIERS` in `renderer.js` sets texture size, far-memory size, rays, fog resolution, lamp count and plant density. Resolution also floats at runtime to hold the frame rate.

## The ship

- 167 frames × 60 decks × 10 rows of 48 m sectors, about 44 rooms each: over four million rooms.
- `layout.js`, per sector: reserve ladders, two-deck halls and overlooks; path corridors with random-cost shortest paths; fill the rest with rooms; connect with a spanning tree plus a few loops.
- Shared edges are hashed from both sides, so any sector can be generated alone and still fit its neighbours.
- Footbridges cross the Hollow every ten decks and every eight frames. The far-memory world has the same bridges in the same places.

## Known limits

- Developed against a software WebGPU adapter. Frame rate on real phones and GPUs still needs measuring, and the tiers will need tuning.
- The far walls' lit windows are decorative and do not match actual rooms.
- Cats and rats do not leave the room they spawned in.
- Loot, notes and lore are a first pass.

## Next

1. Profile on real phones, tune tiers.
2. More room types: chapel, morgue, cryo hall, school, flooded decks, crawlspaces between walls.
3. Trams and lifts for long distances. Doors that need power or a tool.
4. Drivable restoration: bring a sector back and see its lights in the Hollow.
5. A longer arc for the other presence, still without answers.
6. Landmarks with authored interiors: the bridge, the drive, the ring.
