# Drawing and loading

How a picture is made, and how rooms arrive without the game stopping. What was measured on a phone or tablet is in [SLOW-DEVICES.md](../SLOW-DEVICES.md). How to measure is in [testing.md](testing.md).

| File in `src/render/` | What |
|---|---|
| `renderer.js` | the order of a picture, and most shortcuts |
| `lib.js` | the shaders |
| `bake.js`, `atlas.js`, `prints.js` | make the materials, screens, papers and prints at the start |
| `lightfield.js`, `shade.js` | bounced light, haze, lamp shadows |
| `farmemory.js` | outer space |
| `poses.js` | how animals and robots move |
| `glass.js`, `scar.js`, `glow.js` | clear glass, bullet marks, the glow round lamps |
| `gfx.js`, `pick.js` | settings, and the choice between 16 and 32 bits |
| `send.js`, `carry.js`, `gpu.js` | getting data to the graphics chip |

## The surface shader

Nearly all the graphics time is spent in `uber()` in `src/render/lib.js`.

- **The size of the shader costs every dot on the screen, also the parts a dot never runs.** So there are several versions of it: the ordinary one, a `full` one for rare surfaces such as mirrors and screens, and a `bare` one for the `old` preset.
- **Avoid a lookup whose place depends on another lookup.** Every dot then waits for the first one. In build 303 the bounced light was looked up that way, for the backs of things by a wall. Look up at the ordinary place at once, and a second time only where it is needed.
- **Light that changes slowly can be worked out in the corners** of the mesh (`varying`) instead of in every dot. Glass, smoke and dust do it (`EVEN` in `glass.js` and `scar.js`). The flashlight has an edge and stays with the dots.
- Something large that few surfaces need goes in the `full` half. `isRare()` in `src/ship/geo.js` must then name its material, so that those triangles are drawn with it.
- Never sort a room's triangles. `frag`, `parts` and `crates` remember places in the list.
- A room has at most 64 stretches of rare triangles. Long stretches pull ordinary walls into the big shader.
- `node tools/wgsl.mjs` tries every version on the phone within a second.

**A shader that does not compile draws nothing and says nothing.** The test browser prints SHADERS THAT DO NOT COMPILE when it closes. Look for that line.

### Small numbers

Phones calculate much faster with 16-bit numbers, the owner's computer slightly slower. So the shader has its own names for them, `hf h2 h3 h4` and `lf l2 l3 l4`, which become 16 or 32 bits.

- Positions, texture coordinates and the normal always stay `f32`.
- The two cannot be mixed: wrap with `hf(...)` or `f32(...)`. `select(0., 1., x)` is `f32`, so write `select(hf(0.), hf(1.), x)`.
- 16 bits end at 65504, so every light is held under 4000.
- Each device times both kinds behind the menu and uses the faster one from the next start (`src/render/pick.js`). Raise `V` there after a large change to the shader.

### Other rules

- The picture is stored squeezed. Anything that reads it goes through `hdr()`.
- New materials for solid things come from `makeMaterial`, which makes all versions, also the one that draws depth first.
- Values that change every picture are read with `gl(i)`. The list of them stands at the top of `lib.js`.
- Everything that moves in numbers (rats, insects, robots) shares one material. How each kind moves is a function in `src/render/poses.js`. Each kind having its own used to mean 47 shaders to make instead of 12.
- In `poses.js`, mark a function that robots use to come out of a hatch with `/*hatch*/`.

## Holes with a space behind them

Robot hatches and rat holes look as if there was a passage behind them. Nothing is built: `cubby` and `burrow` in `lib.js` draw it on a flat plate. They have a small shader of their own, `HOLE`: kept in the big one, every rare surface paid for them. The plate stands 7.6 cm out, or the wall's light strip crosses the opening. Robots driving in are shown through the opening by `through` in `poses.js`, one hatch at a time.

## Settings

`src/render/gfx.js` holds every graphics setting (`DIALS`) and the presets made from them.

- The rest of the game asks `R.t` for a number by name, never for the name of the preset.
- A new setting needs a line in `DIALS` and a choice in every preset. `live: 1` means it works at once, the others after a restart.
- If a setting replaces a fixed number, check every place that compared with that number.
- To try something for one visit: `?gfx=medium,lights:14`.

## What gets drawn

- `World.cull` walks from the player's room through open doors and finds what can be seen, and in which part of the picture. It stops at shut doors, except kinds one can look through, such as fans. A new kind with openings must be added there.
- It runs once more just before drawing, when the camera has its final place.
- A room's triangles are in blocks of 256, each with a box round it, so that only the visible blocks are drawn. This works because rooms are built thing by thing: keep it that way.
- An opening whose far side is not loaded gets a dark board (`World.boards`), so that corridors end in haze and never in nothing.
- To find out whether one of these shortcuts is to blame for a fault, turn it off in the console: `G.game.w.beam = false`, `G.game.w.few = false`, `G.R.calm = false`, `G.R.sure = false`, `G.R.glow = null`.

Traps:

- **Never give a mesh an empty geometry.** It causes an error in every picture and the view freezes. Take the mesh away instead.
- A material with its own `positionNode`, or its own texture for each mesh, must not be marked `calm`.
- If a material's blending or depth is changed while the game runs, raise `material.version` too.

## Loading without a stop

The rule: **the main thread builds nothing large.** Workers make rooms, doors and plans, and the main thread takes in at most one heavy thing in each picture.

- How far ahead rooms are loaded is a graphics setting (`ahead`): 24, 32 or 44 m along corridors.
- `World.ahead()` and `World.outer` have the sections around the player planned in good time. Calling `layout()` on the main thread for an unplanned section makes a visible stop.
- **Work that can wait** goes through `World.soon(d, f)`: one piece in each picture. Anything over a millisecond or two when a room loads belongs there. It runs later, so check first that the thing is still wanted.
- Large rooms go to the graphics chip in pieces (`src/render/send.js`), and other large data through `src/render/carry.js`. A new texture format needs a line in `TEXEL` there.
- **Shaders** are all made behind the loading screen, later ones in the background. A shape or shader that is first made when needed goes in the `later` list in `src/game/warmup.js`, or the first cat stops the game for a tenth of a second.
- The first picture's shaders are made side by side (`R.together`), not one after the other. An older Brave on the phone did not remember shaders made in the background; 1.101 on the tablet does, as long as they fit in its store, and ours do not: see [SLOW-DEVICES.md](../SLOW-DEVICES.md), the new ship on the old tablet.
- An animal kind that is not in view must have `mesh.visible` off, not only a count of 0.
- Animals behind walls think only every fourth picture. A new animal that is heavy to work out should do the same.

`Game.update` also runs behind the start menu. What it uses there must be made in the constructor, or the menu is black.

## Memory

Three.js keeps a record of every mesh it ever drew until the *mesh* is disposed of. Throwing away the geometry is not enough. `forget` in `renderer.js` takes care of it. Check with `npm run leak`: on Low the numbers must stay the same from the second round on, and `lost` must be empty.

## Outer space

The ship's hull and the sky are painted onto a panorama around the player by `src/render/farmemory.js`, a few tiles in each picture. `recall` in `renderer.js` shifts it to where he stands.

- It is painted from where he will be, so that the shift stays small. Check changes while walking, not only standing still.
- The bridge he stands on is real, and is left out of the painting for 40 m each way.
- With no view near, the painting may lag behind by up to 6 m.
- Known: thin outlines tear a little in the first second after he sets off, and walls close by are soft.

## Colliders

- `World.solid` **without a room as its last argument only knows the room the player is in and its neighbours.** Anything that moves elsewhere must hand over its own room, or it walks through everything.
- Colliders that are changed in place must stay inside the room's box (`World.bounds`). Anything reaching further needs a new list.

## Tried, and gained nothing

Do not try these again without a new reason. All were measured on the computer unless noted.

- Skipping shadows of weak lamps, or leaving out dead lamps.
- Splitting the surface shader further by material.
- Leaving out relief, the haze lookup, or some of the pattern noise.
- Simpler texture reads (`textureSample`).
- Leaving out triangles only a few dots big.
- Sending scene, glow and finish off in one go.
- Smaller copies of the pattern noise for distance: 40% less shimmer in overgrown rooms, but nobody saw it.
- On the phone: branches that skip a noise read, and taking leaves out of the plain shader. Both were slower.
- Animals in a worker, and WebAssembly. Numbers in [SLOW-DEVICES.md](../SLOW-DEVICES.md).

The lookouts are the slowest places, 21 to 24 ms on the computer (Medium). There is no single cause: it is dots times lamps.

## Doing without Three.js (looked into on 30 December 2026, not decided)

The owner's other project talks to WebGPU directly. What it would take here, and give:

- **How much hangs on it:** 41 of our files import it. Most only use a small part: meshes, groups, vectors, turns, a ray. The hard part is `renderer.js` and `world.js`. The shaders are nearly all our own WGSL already; Three only wraps them (15 `wgslFn`) and hands them their numbers and textures.
- **We already work against it:** `ranges`, `calmly`, `settled`, `forget`, `softly` and `DepthFirst` in `renderer.js` all change how Three works inside. Any new version of Three can break them.
- **Size:** 835 KB of 4.6 MB, 224 KB of 1.6 MB when packed for the download.
- **Processor time per picture, computer, Medium:** 1.3 to 1.4 ms of 2.8 to 4.3. Part of that is WebGPU itself and would stay. Old tablet: about 8 of 36 ms, measured earlier (SLOW-DEVICES.md).
- **Graphics chip:** nothing to win. The shaders stay the same.
- **Start:** little by itself. The tablet's browser runs out of room for finished shaders, not for text, so sharing one text between them gains nothing ([SLOW-DEVICES.md](../SLOW-DEVICES.md), "What fills the store").
- **How:** small classes of our own with the same names (mesh, group, vector), so the game files hardly change, then our own drawing under them. Beside the old one until `npm run bench` finds the same pictures.
