# Drawing and loading

How a picture is made, and how rooms arrive without the game stopping. What was measured on a phone or tablet is in [SLOW-DEVICES.md](../SLOW-DEVICES.md). How to measure is in [testing.md](testing.md).

| File in `src/render/` | What |
|---|---|
| `renderer.js` | what is on the graphics chip, and the order of a picture |
| `picture.js` | how the scene is drawn: depth first, then plain, then the rare surfaces, then glass |
| `finish.js` | what is done to it afterwards: glow, outer space behind it, film grain, measuring how bright it is |
| `numbers.js` | the list of numbers every shader can ask for with `gl(i)` |
| `lib.js` | the text of the shaders |
| `shine.js` | how a surface answers light and how light becomes a picture: sums the game shares with the material lab |
| `special.js` | a piece of the surface shader: screens, water, signs, mirrors and the like |
| `finished.js` | the lab's materials in the game, a trial: one way of drawing for each ([look.md](look.md)) |
| `shape.js` | from what a builder made to a shape that can be drawn |
| `bake.js`, `atlas.js`, `prints.js` | make the materials, screens, papers and prints at the start |
| `lightfield.js`, `shade.js` | bounced light, haze, lamp shadows |
| `farmemory.js` | outer space |
| `poses.js` | how animals and robots move |
| `glass.js`, `scar.js` | clear glass, bullet marks and sparks |
| `gfx.js`, `pick.js` | settings, and the choice between 16 and 32 bits |

## Our own library

Everything stands on `src/lib/`. It knows nothing about the ship. Until build 336 this was Three.js, a large library for all kinds of 3D pages. We used a small part of it and changed six things inside it.

| File in `src/lib/` | What |
|---|---|
| `maths.js` | points, turns, matrices, what lies in view |
| `things.js` | a thing with a place, groups, meshes, the camera, a ray that asks what it meets |
| `geometry.js` | the shape of a thing: lists of numbers for its corners |
| `material.js` | what a surface looks like: a shader and how it goes into the picture |
| `gpu.js` | WebGPU without the paperwork: pictures, passes, what a shader is given |
| `send.js`, `carry.js` | sending large things to the graphics chip in pieces |

The small helpers for everybody (sums, places, chance, finding a way) stand in [library.md](library.md).

What one needs to know to use it:

- **Changed numbers have to be sent:** call `attribute.touch()` after changing a list.
- **A shader is given its things in three groups.** 0 is the same for the whole picture (`GIVEN` in `lib.js`). 1 is the mesh: its place, `rest`, `number`. 2 belongs to one material or mesh: a poster, a film. Set `mesh.own` or `material.own` for it.
- **A new kind of surface** is `renderer.material({...})`; what can stand in it is written at the top of `material.js`. `cinema.js` and `tram.js` in `src/game/` are short examples.
- **Shaders are always made in the background.** Until one is ready, nothing is drawn with it and the game goes on. `renderer.wait` holds those still being made.
- **Nobody gives his place back.** Each mesh has a slot in one long buffer (`Slots` in `picture.js`). Only what has moved is sent. A slot not used for ten seconds goes to another mesh.
- A mesh that throws no shadow has `shadowless`, one that never moves has `fixed`, and `rest` is the spot in the ship its dirt belongs to.
- A canvas must have been drawn on, or at least opened with `getContext`, before `renderer.picture2d` can copy it.

What it gave, build 335 against 336, on the computer: the pictures are the same (0.03 to 0.18 of 255 apart), the graphics chip needs the same time, the processor 1.2 instead of 1.7 ms in the kitchen on Low and 2.3 instead of 3.2 in a corridor on Medium. The game's file went from 4.5 to 3.6 MB.

## The surface shader

Nearly all the graphics time is spent in `uber()` in `src/render/lib.js`. It is one function put together from three texts: a look from `src/looks/` (what a surface looks like, see [look.md](look.md)), `special.js` (things that are more than a surface), and the light, which stands in `uber()` itself and knows no materials. What a look gets and must give stands at the top of `src/looks/common.js`. Being text, the seams cost nothing.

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
- Each device times both kinds behind the menu and uses the faster one from the next start (`src/render/pick.js`). Raise `VERSION` there after a large change to the shader.

### Other rules

- Where something lands in the picture is counted from the eye (`wp - eye.at` in `src/lib/material.js`), never from the middle of the ship. At 250 m the rounding of 32-bit numbers is as large as the 2 or 3 mm between a plate and its letters: until build 352 signs flickered in patches, and only far from the middle.
- The picture is stored squeezed. Anything that reads it goes through `hdr()`.
- What is solid and large needs a way to draw only its depth first (`depthWay` in `material.js`), as `surfaces()` in `renderer.js` does for the ship.
- Values that change every picture are read with `gl(i)`. The list of them stands at the top of `lib.js`.
- Everything that moves in numbers (rats, insects, robots) shares one material. How each kind moves is a function in `src/render/poses.js`. Each kind having its own used to mean 47 shaders to make instead of 12.
- In `poses.js`, mark a function that robots use to come out of a hatch with `/*hatch*/`.

## Holes with a space behind them

Robot hatches and rat holes look as if there was a passage behind them. Nothing is built: `cubby` and `burrow` in `lib.js` draw it on a flat plate. They have a small shader of their own, `HOLE`: kept in the big one, every rare surface paid for them. The plate stands 7.6 cm out, or the wall's light strip crosses the opening. Robots driving in are shown through the opening by `through` in `poses.js`, one hatch at a time.

## Settings

`src/render/gfx.js` holds every graphics setting (`DIALS`) and the presets made from them.

- The rest of the game asks `renderer.tier` for a number by name, never for the name of the preset.
- A new setting needs a line in `DIALS` and a choice in every preset. `live: 1` means it works at once, the others after a restart.
- If a setting replaces a fixed number, check every place that compared with that number.
- To try something for one visit: `?gfx=medium,lights:14`.

## What gets drawn

- `World.cull` walks from the player's room through open doors and finds what can be seen, and in which part of the picture. It stops at shut doors, except kinds one can look through, such as fans. A new kind with openings must be added there.
- What is out of sight does not have its place in the world worked out (`Thing.updateMatrixWorld`). Whoever needs `matrixWorld` of something hidden calls `updateMatrixWorld()` on it first.
- It runs once more just before drawing, when the camera has its final place.
- A room's triangles are in blocks of 256, each with a box round it, so that only the visible blocks are drawn. This works because rooms are built thing by thing: keep it that way.
- An opening whose far side is not loaded gets a dark board (`World.boards`), so that corridors end in haze and never in nothing.
- To find out whether one of these shortcuts is to blame for a fault, turn it off in the console: `G.world.beam = false`, `G.world.few = false`, `G.renderer.picture.once = true` (no depth first).

Traps:

- **An empty shape is allowed, but pointless.** Nothing is drawn and nothing breaks (with Three.js the view froze). Better to leave the mesh out.

## The loading bar

`src/game/waking.js`. The bar is the ship from the side, with the windows of the plan. Each step in `src/main.js` calls `wake.step(name)`. A step gets the share of the bar that it took of the time on this device at the last start (`erebos.waking` in the browser's store). A new step needs a line in `STEPS`, `FIRST` and `PHONE`.

The outline is kept as well (`erebos.outline`), since the ship is only planned halfway through loading. It belongs to one ship and one build, so the very first start shows a plain line until then. The browser moves the windows by itself (a transition of `transform`), or the bar would stand still whenever the game's thread is busy.

## Loading without a stop

The rule: **the main thread builds nothing large.** Workers make rooms, doors and plans, and the main thread takes in at most one heavy thing in each picture.

- How far ahead rooms are loaded is a graphics setting (`ahead`): 24, 32 or 44 m along corridors.
- `World.ahead()` and `World.outer` have the sections around the player planned in good time. Calling `layout()` on the main thread for an unplanned section makes a visible stop.
- **Work that can wait** goes through `World.soon(loaded, draw)`: one piece in each picture. Anything over a millisecond or two when a room loads belongs there. It runs later, so check first that the thing is still wanted.
- Large rooms go to the graphics chip in pieces (`src/lib/send.js`), and other large data through `src/lib/carry.js`. A new texture format needs a line in `TEXEL` there.
- **Shaders** are all made behind the loading screen, later ones in the background. A shape that is first made when needed goes in the `later` list in `src/game/game.js`, or the first cat stops the game for a tenth of a second.
- The first picture's shaders are made side by side (`renderer.together`), not one after the other. An older Brave on the phone did not remember shaders made in the background; 1.101 on the tablet does, as long as they fit in its store, and ours do not: see [SLOW-DEVICES.md](../SLOW-DEVICES.md), the new ship on the old tablet.
- An animal kind that is not in view must have `mesh.visible` off, not only a count of 0.
- Animals behind walls think only every fourth picture. A new animal that is heavy to work out should do the same.

`Game.update` also runs behind the start menu. What it uses there must be made in the constructor, or the menu is black.

## Memory

When a shape goes for good, call `geometry.dispose()`: that takes it off the graphics chip. Meshes need nothing. Check with `node tools/bench/leak.mjs`: on Low the numbers must stay the same from the second round on.

## Outer space

The ship's hull and the sky are painted onto a panorama around the player by `src/render/farmemory.js`, a few tiles in each picture. `RECALL` in `finish.js` shifts it to where he stands.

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
