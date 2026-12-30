# Design

The idea of the game and how it is built, in broad strokes. Words such as section, kept and foul are explained in [notes/README.md](notes/README.md), and details stand in the notes there.

> **A new ship is on its way.** The 8 km ship with the Hollow, described here, is what the game still has. It will be replaced by a smaller ship that is planned as a whole: see [notes/new-ship.md](notes/new-ship.md).

## The feeling

Bleak, slow and strangely beautiful. There is no quest marker, only short aims that come when he needs something, and danger is local: it leaves traces, can be avoided, and can be ended. The pull is always the next doorway. Survival exists to give walking a rhythm: go out, find parts, come back, sleep.

**The premise.** He wakes from cryo-sleep 118 years after everybody else was released. The pod gives no reason and no fault code, and he does not know what happened. Why he was left, and why now, is deliberately open and should stay consistent with that.

**Is he alone?** Never answered. The game only leaves signs: a mug still warm, a terminal used three hours ago, fresh tally marks, a door you left open now closed, footsteps, knocks that answer you, a second chalk mark beside his own, and a light walking along the far wall of the Hollow that goes out when you point your lamp at it. `Game.hint()` schedules them minutes apart.

## Rendering: "the ship is a function"

`src/ship/` maps integer coordinates to rooms, and nothing else is stored. Everything visible is evaluated from that at three ranges.

### 1. Near (0–35 m): real geometry, one material
- `rooms.js` builds each room in a worker as **one merged mesh**, so a room is one draw call. Rooms are culled by walking through open doorways and shrinking a screen rectangle (portals).
- One uber-shader (`render/lib.js`) covers everything. Fifteen materials are baked on the GPU at startup into texture arrays (`bake.js`).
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
`src/render/gfx.js` holds every graphics setting and the presets made from them (texture size, far-memory size, rays, fog, lamps, plants and so on). Resolution also floats at runtime to hold the frame rate.

## The ship

- 167 frames × 60 decks × 10 rows of 48 m sectors, about 44 rooms each: over four million rooms.
- `plan.js` decides what each part was for and what became of it. Rows run outward from the Hollow (homes, then farms and labs, then freight and engines); low and aft decks lean industrial, high decks lean command. District names, colours and section codes ("FARM 42C") come from here.
- **Condition.** Every section is kept, worn, overgrown or foul, and single rooms can differ. Rust and growth are scaled per vertex; grime and flesh travel in the unused fourth byte of the normal, so it costs nothing extra.
- `layout.js`, per sector: a straight main street along the ship and streets across it, ladders at the crossroads, halls in the blocks between, then doors as a spanning tree plus a few loops.
- **Programmes.** Each of the four blocks between the streets draws a programme from `plan.js`: rooms that belong together (mess, galley and stores; armoury, brig and office), biggest first and preferably on a street, then filler such as cabins.
- **Nests.** `nestAt()` marks some foul sections, never near the start. It is a pure function, so shells and claw marks can spill into the next section. There are no signs: nobody was left to hang them. `brood.js` runs the creatures: hearing, routes through open doors only, eggs that hatch if you linger. `arms.js` runs the guns.
- **Moods.** `moodOf()` gives each section its own lighting (amber, bright, alarm red, dying, dark), and some rooms ignore it. There is no day or night.
- **Secrets** (`secrets()` in `layout.js`): crawl hatches, dead doors that take a battery, and hideouts, which are lockers whose only way in is a hatch. They use their own random stream, so they never move a wall.
- **Insects** (`insects.js`) are instanced decoration tied to lamps and room condition. Crickets go quiet when you are hunted.
- **Ship time.** There are no bells and no announcements (the owner had them removed). Frames are numbered from the stern, the engines are louder aft, and the hull shifts now and then.
- `signs.js` hangs direction boards and names doors. Arrows are computed by searching the real doors, so they are always right.
- **Section boards** take one fuse and relight a section for good (rooms are rebuilt in the background and swapped in place). **Trams** link stops along both sides of the Hollow every four sectors and every five decks. **Caretakers** are why kept places are still kept.
- Shared edges are hashed from both sides, so any sector can be generated alone and still fit its neighbours.
- Footbridges cross the Hollow every ten decks and every eight frames. The far-memory world has the same bridges in the same places.

## How some of it works

**Water.** `floodAt` in `plan.js` says which sections can hold water (the lowest decks), `levelAt` how deep it stands at first; `save.tide` holds what has changed since. Water is one quad per room in the shared material (`WATER`), so `World.lv` can move the surface while a pump runs or two sections even out (`pour`, `mix`, `joined`). Above deck 0 a coaming keeps it out of the ladder shafts. `World.lockGeo` builds the watertight doors and is rebuilt when a lamp changes.

**Lifts and plates.** The lift cab has the same seed, state and lamps on every deck, so `liftTick` can move him by whole decks while the gate is shut and the lamps drop out; the target cab is loaded first (`World.hold`). Transfer plates (`padsIn`) are lit through `World.live`, the same way as relit sections.

**Ships and amounts.** `configure` in `core.js` sets `SEED` and `OPT` once, before anything is generated, in the page and in each worker. One save per ship name.

**Hideouts live.** `save.dens` holds when each was last left. After five ship hours something small has changed; a can left there is answered with something useful. Who answers is never shown.

## Play

- He gets hungry, thirsty, cold, tired and ill, and death ends the life for good (`death.js`, `body.js`, `warmth.js`). The next life begins in another suspension bay. [SURVIVAL.md](SURVIVAL.md) has the owner's wish for all of it.
- Dangerous are the brood in the nests, the weavers in some tunnels and the walkers on patrol. Everything else that moves is harmless.
- Robots come out of hatches in the walls and go about their work.
- What he changes (broken glass, moved furniture, plants, a cabin of his own) is kept in the save, by room.

Details are in [notes/](notes/), one file for each subject.

## Known limits

- The far walls' lit windows are decorative and do not match actual rooms.
- Stray cats and rats do not leave the room they came in. The cat that knows him does.
- Measured on one computer with an Intel chip, one phone and one old tablet only.
