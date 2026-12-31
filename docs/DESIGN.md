# Design

The idea of the game and how it is built, in broad strokes. Words such as section, kept and foul are explained in [notes/README.md](notes/README.md), and details stand in the notes there.

## The feeling

Bleak, slow and strangely beautiful. There is no quest marker, only short aims that come when he needs something, and danger is local: it leaves traces, can be avoided, and can be ended. The pull is always the next doorway. Survival exists to give walking a rhythm: go out, find parts, come back, sleep.

**The premise.** He wakes from cryo-sleep 118 years after everybody else was released. The pod gives no reason and no fault code, and he does not know what happened. Why he was left, and why now, is deliberately open and should stay consistent with that.

**Is he alone?** Never answered. The game only leaves signs: a mug still warm, a terminal used three hours ago, a door you left open now closed, footsteps, knocks that answer you, and a second chalk mark beside his own. `Game.hint()` schedules them minutes apart.

## Rendering

The ship is planned once from a seed (`src/plan/`) and kept as a small plan. What a room looks like is not stored: it is built from the plan and the room's own seed when he comes near, and is the same every time.

### 1. Near (0–35 m): real geometry, one material
- `rooms.js` (its steps are in `raise/`) builds each room in a worker as **one merged mesh**, so a room is one draw call. Rooms are culled by walking through open doorways and shrinking a screen rectangle (portals).
- One uber-shader (`render/lib.js`) covers everything. Fifteen materials are baked on the GPU at startup into texture arrays (`bake.js`).
- **The biome field.** `field()` exists twice, in JS and in WGSL, reading the same 32³ noise. It says how overgrown, rusted, wet or fleshy any point is. The generator uses it to place plants; the shader uses it to eat paint, pool water and creep moss over edges. They always agree.
- Medium and high tiers add parallax-stepped surfaces and micro detail within arm's reach.

### 2. Light (48 × 12 × 48 m around you): the voxel light field
- Rooms also produce 25 cm voxels, written into a **toroidal** 3D texture that scrolls with the player (`lightfield.js`).
- A compute pass path-traces 221,000 probes, one slice per frame, into L1 spherical harmonics with multiple bounces.
- That one structure supplies indirect light, soft shadows for every lamp, reflections in wet surfaces, and a froxel fog volume. No lightmaps or screen-space passes, and the cost does not depend on scene complexity.
- The hand lamp has a real shadow map plus one virtual bounce light where the beam lands.

### 3. Far (outer space): far memory
- The outside of the hull, the galaxy and its clouds are **never drawn per frame**. They are a signed-distance world and a painted sky (`farmemory.js`).
- A compute pass ray-marches a few 128² tiles per frame into an octahedral panorama storing **colour and distance**. The screen recalls it with a few fetches per pixel, using the distance to correct parallax as you walk. The stars are added on top, sharp.
- When you move far enough, a second panorama is computed in the background and cross-faded in.

### Tiers
`src/render/gfx.js` holds every graphics setting and the presets made from them (texture size, far-memory size, rays, fog, lamps, plants and so on). Resolution also floats at runtime to hold the frame rate.

## The ship

- 480 x 92 m on seven decks, about 3,000 rooms. [notes/new-ship.md](notes/new-ship.md) says how it is planned.
- `src/plan/` makes the blueprint: corridors, shafts, rooms, doors, windows, pipes, cables, air. `src/ship/sections.js` cuts it into sections, and `layout.js` answers questions about it. `src/ship/plan.js` knows districts, conditions and names.
- **Condition.** Every section is kept, worn, overgrown or foul, and single rooms can differ. Rust and growth are scaled per vertex; grime and flesh travel in the unused fourth byte of the normal, so it costs nothing extra.
- **Nests.** `later.js` marks some foul sections, never near the start. `nestAt()` tells the rooms around, so shells and claw marks can spill into the next section. There are no signs: nobody was left to hang them. `brood.js` runs the creatures: hearing, routes through open doors only, eggs that hatch if you linger. `arms.js` runs the guns.
- **Moods.** `moodOf()` gives each section its own lighting (amber, bright, alarm red, dying, dark), and some rooms ignore it. There is no day or night.
- **Secrets** (`later.js`): crawl hatches, dead doors that take a battery, and hideouts, which are lockers whose only way in is a hatch. They use their own random stream, so they never move a wall.
- **Insects** (`insects.js`) are instanced decoration tied to lamps and room condition. Crickets go quiet when you are hunted.
- **Ship time.** There are no bells and no announcements (the owner had them removed). Frames are numbered from the stern, the engines are louder aft, and the hull shifts now and then.
- `signs.js` hangs direction boards and names doors. Arrows are computed by searching the real doors, so they are always right.
- **Section boards** take one fuse and relight a section for good (rooms are rebuilt in the background and swapped in place). A **tram** runs the length of the ship below the great halls. **Caretakers** are why kept places are still kept.

## How some of it works

**Water.** The bow end of the lowest deck stands under water behind watertight doors (`src/plan/basin.js`); `save.tide` holds what the pump has changed since. Water is one quad per room in the shared material (`WATER`), so `World.waterLevels` can move the surface while the pump runs (`pour`, `mix`). `World.lockGeo` builds the watertight doors and is rebuilt when a lamp changes.

**Lifts.** The lift cab has the same seed, state and lamps on every deck, so `liftTick` can move him by whole decks while the gate is shut and the lamps drop out; the target cab is loaded first (`World.hold`).

**Ships and amounts.** `configure` in `core.js` sets `SEED` and `OPT` once, before anything is generated, in the page and in each worker. One save per ship name.

**Hideouts live.** `save.dens` holds when each was last left. After five ship hours something small has changed; a can left there is answered with something useful. Who answers is never shown.

## Play

- He gets hungry, thirsty, cold, tired and ill, and death ends the life for good (`death.js`, `body.js`, `warmth.js`). The next life begins in another suspension bay. [SURVIVAL.md](SURVIVAL.md) has the owner's wish for all of it.
- Dangerous are the brood in the nests, the weavers in some tunnels and the walkers on patrol. Everything else that moves is harmless.
- Robots come out of hatches in the walls and go about their work.
- What he changes (broken glass, moved furniture, plants, a cabin of his own) is kept in the save, by room.

Details are in [notes/](notes/), one file for each subject.

## Known limits

- Stray cats and rats do not leave the room they came in. The cat that knows him does.
- Measured on one computer with an Intel chip, one phone and one old tablet only.
