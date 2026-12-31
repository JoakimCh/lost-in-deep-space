# Building rooms and things

Read this before adding or changing anything that is drawn in a room. To find an existing thing, see [rooms.md](rooms.md).

## How a room is made

`buildRoom` in `src/ship/rooms.js` draws the walls, floor and ceiling, then furniture along the walls, then the middle of the room, then loose things and wall decorations. Everything ends up in one mesh. What grows is in `growth.js`, cobwebs and nests in `nest.js`.

A piece of furniture is a function. Pieces along a wall are listed in `PROPS` (`props.js`; `furniture.js`, `machinery.js` and others add theirs to it), pieces in the middle of a room in `MIDDLE` (`middle.js`). A wall piece is drawn as if it stood at the origin: `x` along the wall, `y` up, `z` out into the room.

The function is given `site`, which holds all it may use:

| | |
|---|---|
| `site.geo` | the drawing kit |
| `site.dice` | the dice |
| `site.lamp(...)` | adds a lamp |
| `site.use(kind, pos, data)` | adds something to press the button on |
| `site.part(spot, kind, draw, options)` | a piece that opens or moves: door, drawer, wheel. It becomes a mesh of its own only when touched |
| `site.stash(pos, part)` | room for a find behind a part. Give the place where it lies when the part stands open, just over what it lies on: nothing moves it. (A find on a `surf` is moved aside when it would hang in the air or stick in something, `lay` in `raise/loot.js`) |
| `site.front(x, z, width, depth)` | floor that must stay free in front of the piece |
| `site.turning(pos, draw, axis)` | something that keeps turning |
| `site.hold(kind, ...)` | says what is kept inside (water, gas, books), for when it is shot |
| `site.keep` | keeps pipes and steel ribs off a stretch of wall |

`site` also tells about the room: its size in metres (`site.width`, `site.depth`, `site.height`), type, seed, and whether the player restored the power (`site.live`).

**A new kind of room, or a piece of furniture for it: see [new-room.md](new-room.md).** What a room is like stands in its file in `src/rooms/`, and nowhere else. A room that must contain something, such as a toilet, belongs in the fixed list in `furnish`: chance alone left a third of the washrooms without one.

## The drawing kit

`src/ship/geo.js`. Choose a material with `geo.set(MATERIAL.STEEL, tint, { rust, grow, variant })`, then draw.

| Call | Draws |
|---|---|
| `slab`, `box` | a box with bevelled edges |
| `cyl`, `tube`, `lathe` | a cylinder, a pipe along points, a turned shape |
| `blob` | an uneven ball |
| `sheet(stepsU, stepsV, shape)` | a smooth surface from a function. For cloth and anything curved |
| `press` | a plate whose edges sink. For panels and drawer fronts side by side |
| `quad` | one flat square |
| `hit` | nothing visible: a box that stops the player |
| `text` (`signs.js`) | letters |

Ready-made pieces to use instead of boxes: `cushion` (`cushion.js`) for anything stuffed, `bedding` (`bedding.js`) for beds, `pad` (`theatre.js`) for many cheap seats, `body` (`shops.js`) and `skin` (`carve.js`) for rounded bodies, `leaf` (`doors.js`) for heavy doors, `carton` (`carton.js`) for cardboard boxes.

## The dice

All chance comes from seeds, so that the ship is the same every time.

- `site.dice` is the room's dice. **`slab`, `cyl`, `tube`, `lathe` and `blob` also throw it, once each.** One shape more or fewer changes everything drawn after it in that room.
- To keep a change from reshuffling the rest, give the thing its own dice, by name: `diceFor('loot', room.seed)`. The name says what it is for, and what follows says where. One name, one purpose. No numbers to keep count of.
- Draw a piece with other dice: `geo.loose(dice, draw)`, or `geo.own(dice)` … `geo.back()`. The room's own dice are untouched, and he does not bump into the piece.
- `chanceOf('steam', room.seed)` gives one random number without touching any dice. Use it in the list in `furnish`, which every room reads.
- **Phone and computer must throw equally often**, or the same room is furnished differently on the two. Anything that draws less on a phone, or draws differently with the power on, goes inside `dice.apart(() => ...)`.

`node tools/dice.mjs` checks this and names the line where the two part.

## Rules that must hold

- **Solid things need `geo.hit`.** Drawing alone stops nobody. Flat things on a wall need a thin one too, or posters and cables hang across them. For an upright cylinder the kit finds out by itself that the box is really round.
- **Everything must be reachable.** After furnishing, `access.js` walks through the room and leaves out a piece that shuts something off. `node tools/reach.mjs` checks the same with separate code. Keep the two independent.
- **A spot that can never be reached costs loading time.** `access.js` then builds the room again up to twelve times, each time without another piece. Cinema, mall, pool and planetarium did that until build 355: it did not know steps, nor `rim` (a big round thing is used from its edge), and the planetarium's rows were too close together to walk between. `node tools/waste.mjs` finds such rooms.
- **Something drawn a hundred times over** gets a name as the last argument of `sheet`: its shape is then worked out once. A `blob` without bumps does that by itself. Real instancing of cinema chairs was considered: it would save some 5 MB in the cinema, but the graphics chip draws as many corners, and moss, dirt and bullet holes are kept per corner of the room's own shape.
- **Nothing stands inside anything.** Wall furniture goes through `stand`, which moves or removes it. Loose bits go through `free`.
- **A row in the middle of a room ends 3 m from the walls**, or it meets the furniture there and cuts the room in two. `node tools/floor.mjs <room>` draws the floor plan.
- **Fewer shapes on weak devices.** `geo.low` is 0 (full), 1 (simple) or 2 (simplest). It may never change dice or colliders. At 2, details thinner than a dot turn into specks: leave them out, close the gap or make them wider.
- **Say what smooth things are made of.** CERAMIC is only a look, used for plastic, painted iron, cardboard and china. Without a word it counts as plastic when hit. See `made.js`.
- **Never two faces in the same plane** where both can be seen: they flicker. That goes for the ends and sides of boxes too, not only the fronts. 2 mm between them is enough for letters on a plate, 4 mm for something seen from across a hall. `node tools/bench/fight.mjs` finds them.
- **Put settings back.** `geo.tough` makes what is drawn unbreakable, and `plant()` leaves its own material behind.
- **No imports in a circle.** `middle.js` and `covered.js` must not import anything that imports `modern.js`. If the game does not start after a new import, look there first.
- **Nothing in the workers may look up a file by itself** (`import.meta.url`). It stops them all, and rooms are then quietly built on the main thread.

## Walls

- **Anything flat on a wall** starts 2 cm out, because moulded walls have raised plates. Reaching below 1 m it starts 3.5 cm out, and a back panel 5 cm, because of the rail.
- **In main corridors** ask `nearFrame` first, or a steel frame stands in front of it.
- **Torn walls:** a wall piece with a picture or chart of its own belongs in `HUNG`, which keeps it off torn spots.
- **Writing and scratches:** `site.whole(pos)` says whether the wall there is free.
- **Joints between panels:** use `press`, never an open slit. From across the room a slit is a broken black line.
- **Tiles** share one grid along the wall, taken from their position. Let tiled pieces begin and end on a joint.
- **Sliding doors** go into the wall towards their own `+x`. Nothing on them may stick out past the edges.
- **Pipes end in something:** a wall, a tank or the deck, finished with `rose()`. No short loose cables on walls (owner's decision).
- **Under the ceiling** ducts, pipes, lamps and signs keep out of each other's way through `ductLane`, `runs`, `lit` and `clear`. Anything new and long up there must join in.
- **Ladder wells:** keep the walls free, the deck signs need them.
- **Big flat surfaces** need corners every few metres, because moss and dirt are stored in the corners. `Geo.long` cuts boxes and squares over 5 m by itself. A large `sheet` needs enough rows.

## When it looks wrong

| You see | Likely cause |
|---|---|
| a `sheet` is black, or missing | it faces the wrong way: use `1 - u` instead of `u` |
| a dark spot where a `sheet` runs out to one point | it has no slope there: set the normal |
| black patches on a `sheet` | its function rounds or jumps. It must be smooth |
| cloth as coarse as a net | `uv` runs 0 to 1 over the whole sheet: about 3 per metre is right (`geo.weave`) |
| a tank or glass looks like a black hole | do not draw glass as a solid dark face. Draw the glow on the far side only, or use the clear glass in `glass.js` |
| a thin puddle is black | WATER is for deep water. A puddle is a patch of the same floor (`leak.js`) |
| STEEL looks like dark wood | nothing bright is near to reflect. Use CERAMIC `variant: 4` in grey |
| letters show their own patches | put blank `text` rows of the same colour under all of them |
| pale things under a lamp burn out | darken their tint. GLOW squares its colour: stay under .7 |
| rows of the same stain | see [look.md](look.md) |
| a box of marks on the floor looks pasted on | draw a patch of the same floor, darker, fading at the rim (`tracks` in `bots.js`) |

## Paper, posters and letters

- PAPER `variant` picks the printed sheet. 0 to 2 are forms, 4 to 7 door plates, 8 to 15 prints, 99 blank.
- Letters can only use the characters in `GLYPHS` (`signs.js`). On a light plate use `ink: 1`.
- The owner's pictures lie in `posters/`, made ready with `node tools/posters/prep.mjs picture name`. `src/ship/posters.js` says which sheet each replaces. Each copy is worn differently by `src/ship/sheets.js`. Check the text of a new picture: no real dates or places on Earth.

## Things that break or give light

- Lamps, screens and small round china break by themselves when hit. Set `geo.tough` while drawing something that has a reaction of its own.
- Something lit that can be shot out is marked with `geo.lit(kind, firstIndex, firstVertex)` right after it is drawn.
- `screen` (`controls.js`) brings its own lamp. Pass 0 as its last argument (`glow`) if the thing round it already has one.
- Expensive: mirrors and lit street lamps, about 1 ms each on the computer. The kitchen, the largest laboratory and the lookouts are already heavy: remove triangles there before adding any.
