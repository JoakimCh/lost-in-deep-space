# Lost in Deep Space: working notes

Design and architecture are in `docs/DESIGN.md`. Loose suggestions are in `docs/IDEAS.md`; the owner has asked for the best of them to be worked in. This file holds the standing decisions made by the project owner.

## How we work
- **Never hold back for backwards compatibility.** The game is in development. Change ship layouts, seeds, save formats and systems freely when the game gets better for it. No migrations: bump the save version (`v` in `fresh()` and `loadSave()` in `src/game/game.js`) and let old saves start over.
- The owner tests only on GitHub Pages, often on a phone. A finished step is committed and pushed to `main`, which deploys. Check that the deploy succeeded and give the build number (shown on the start menu, also in `version.json`).
- It must run on a phone with WebGPU. Watch vertex counts in big rooms.
- Everything is generated: no image, model or sound files.

- **"Do an improvement run"** means the way of working in `docs/IMPROVE.md`: look (`npm run survey`), judge, list, fix in stages, prove, publish.

## What the game should be
- Bleak yet beautiful, mindful, immersive. It should feel like being on a real, planned ship.
- Variation adds immersion: lighting, condition and room types should differ from place to place, from clean to disgusting.
- No day or night cycle. Lighting varies by section and room instead.
- No warning signs about the creatures: nobody was around to put them up. Hatched eggs and claw marks are the warning.
- Ordinary ship signs, plan boards and a readable map are wanted, for finding your way.
- The player's own map names and colours a room only after it has been explored. A copied section plan adds bare outlines; the room names are listed on the plan board on the wall, so planning a route takes some memory.
- The test panel (start menu and bag) sets the ship name, the amounts, jumps to any kind of room and collects fun/boring notes that the owner pastes back. New room types show up in it by themselves; new amounts go in `OPT` (core.js) and `DIAL` (dev.js), and must not move walls.
- Water lies only in the bilges, the lowest decks (`bilgeTop`, `levelAt` in plan.js), and is climbed down into. Every section there is closed off by watertight doors (`d.lock`) with a lamp showing what is behind; opening one lets the two levels even out, and a pump drains everything opened to each other. The rows along the Hollow are dry.
- One lift shaft per six sections along the Hollow runs from deck 0 to 59 (`liftAt`). The cab must stay identical on every deck: he is moved while the gate is shut.
- Rooms that do not belong (`src/ship/odd.js`, placed by `oddities` in layout.js) lie behind hatches in plant rooms, each step in stranger than the last, or now and then behind an ordinary door. Plan boards call them UNLISTED; the map names them once explored. Add a room by adding a builder, a depth, a style, a name and a map group.
- Kitchens and freezers are in `src/ship/food.js`, same builder kit as odd.js. `coldRoom` in plan.js says whether a freezer still runs (cold, costs warmth) or has thawed (foul).
- Rooms on the hull may have panes (`room.port`, set in layout.js) or be viewports and promenades (`observation`). The sky is baked in `farmemory.js`; near stars drift aft in `nearStars` (renderer.js).
- Halls four decks high (`giantAt` in plan.js, builders in `src/ship/giant.js`): dock, cargo bay, machine works and the great garden (`arbor`, with its own rain in `src/game/rain.js`), against the hull. Lamps up high need far higher values than room lamps: light falls off with distance squared. The town (`isTown`, `src/ship/town.js`): diner, cinema, arcade.
- What stands in the middle of ordinary rooms is in `src/ship/middle.js`, on its own random stream, always with room to walk around it.
- Big free-standing shapes need `g.hit(...)`; `slab` alone does not block. Check new rooms by comparing what is drawn at body height with the colliders.
- Terminals each do one clear extra thing (`src/game/term.js`): camera view, find the nearest, or release a dead door.
- Waking from the pod is text only, no camera animation (the owner restarts often while testing).
- Crew stories are in `src/game/lives.js`: five diary pages per person, spread over one section (`pages` in layout.js), nobody twice in a save. Ordinary lives only.
- Tapes (`src/game/tapes.js`) are composed from a few numbers and a seed, played from the bag, and must stay quieter than the ship's own loud sounds.
- Home: two nights in the same cabin make it his (`save.home`, `homeWall` in middle.js). `World.live(id)` returns a string for it, and the room is rebuilt when that string changes. Its furniture must not move.
- Garden halls: `src/ship/yard.js` (own stream 91) puts grass, flowers, a stone path and benches round the tree. Benches keep 3.2 m from every door.
- Sitting: `c.use('seat', p, { what, f })`, where f is the way he looks. `src/game/sketch.js` turns what is on screen into a pencil page, kept under its own storage key and never in the save.
- `src/game/hear.js`: things worth finding make a quiet noise that comes from the doorway leading to them. A new useful thing gets a line in `VOICE`. No bells or chimes.
- Platforms and the telephone exchange are furnished in `src/ship/wait.js`.
- Paper (`M.PAPER`): `ex` picks the sheet (0-7 forms and plates in atlas.js, 8-15 prints in `src/render/prints.js`), and a box or cylinder cap shows the whole sheet upright. `POSTERS` in rooms.js says what hangs where. No warnings about creatures.
- Loose notes: `src/game/notes.js`, grouped by kind of room; `save.read` holds the numbers already read, so none repeats before all are read.
- Flying hall (`drift`, two decks high): `src/ship/flying.js` builds it, `Player.fly` moves him without weight, `src/game/drift.js` floats loose things. No rats, insects, nests or water in it.
- The four life-support machines get their own shape from `machineBody` in props.js.
- Big store rooms: `src/ship/stores.js`, one kind of thing to a room, all of it packed for the arrival. Signs only have the letters in `GLYPHS` (no comma); `ink: 1` on light plates.
- Growing: `src/game/grow.js` (kinds, stages, small plant meshes), `seedbox` in middle.js gives a `plot` use, state in `save.plots`. Plants wait when dry and never die. Sometimes somebody else has watered them.
- Lined rooms also get a fitted `ceiling` and matching lamp `fitting` (walls.js); wallpaper `ex: 11` is plaster. `ex` is interpolated across a surface: round it (`ex + .5`) in shaders before using it as a number.
- Corridors: `src/ship/street.js` holds the floor laid over the steel (`underfoot`, none in foul or wet places) and what stands along the walls (`LEFT`, chances per district in `BY`). Nothing deeper than 45 cm.
- Wet footprints: `src/game/prints.js`. Laid in a loaded corridor nobody can see, at most one trail every 5 ship hours, dry up while he is there. Hints like this never explain themselves.
- Bare metal rooms and corridors wear two-tone gloss paint (`DUO` in rooms.js, one pair per section for corridors). `src/ship/industry.js`: machinery in the middle of utility and server rooms, on a plinth inside a yellow line.
- Doors: `src/ship/doors.js`, timber, shell or metal by the room behind (`kindOf`).
- Wall linings and floors: `src/ship/walls.js` (papered, boards, panelled, slats, moulded, tiled; `metal` = bare). Chances by room type in `BY`, corridors by section and district in `STREET`. Baked materials are layers 0-11 and 22-24 (`bk` in lib.js): `TIMBER` for anything wooden (`BARK` only for plants), `WALLPAPER`, `CARPET`. `CERAMIC` with `ex: 2` stays cleaner.
- Insects and spiders are harmless. Only the egg-laying brood is dangerous.
- Whether he is alone is hinted at, never answered.

## The ship (being decided)
- It carries a settlement that lives its whole life on board while relocating very far away, over several hundred years.
- The great hall in the middle (the Hollow) stays. The owner also wants huge halls of different sizes and purposes (docking and repair of smaller ships, cargo, heavy machinery), and cinemas, shopping malls, diners.
- Today's 8 km is probably too big. A lift shaft should let the player explore height and depth.
- Windows along the hull look out on a fascinating but realistic deep space: distant stars all but stand still, some closer ones move.
- Outer shape and layout are chosen with `blueprint.html` (data in `src/blueprint/ships.js`). The owner leans towards the Long Hall, but **nothing is written in stone**: do not detail it extensively yet.
- Some system in the layout, but always with random parts and surprises, so exploring stays fun. We find out by trying what works and what does not.
- Water belongs in the lower parts, sections you descend into. There must be a believable reason it does not run into a pumped section (the owner suggested automatically closing doors). Today's floods on middle decks do not follow this yet.

## Story
- He wakes from cryo-sleep long after everybody else and does not know what happened.
- **Why is unknown, for now.** Do not decide it, and do not hint at an accident or at somebody's decision, until the owner says so.

## Interface rules
- As little on screen as possible. Touch shows lamp and crouch; the hand button appears only when something can be used, the gun button only once he owns a gun, and fire takes the corner only while a gun is out. Vitals stay hidden until one is under 45 or just jumped.
- Anything new goes in the one menu (`game.menu(tab)`: map, bag, notes, settings), not on the HUD.
- No bells or watch announcements.

## Picture rules
- The scene target is stored squeezed (`c / (1 + max)`), so anything that reads it must go through `hdr()` (renderer.js).
- Exposure follows the picture itself: `R.lum` is metered a few times a second, `game.eye` opens in the dark, `game.glare` closes in the light. Do not brighten a dark room by raising its lamps before checking that its light really reaches the surfaces.
- When testing pictures, set `g.fade = g.fadeTo = 0` and let 8+ frames run after a jump.

## Loading rules (keep walking smooth on a phone)
- The main thread never generates: rooms, door leaves, water litter and section plans are made in `ship/worker.js`. `World.work()` does at most one heavy thing per frame, and sends each room to the graphics chip before it can be seen.
- `World.ahead()` has the sections around him planned before anything asks. Calling `layout()` for an unplanned section on the main thread costs a visible hitch.
- `Geo.low` is phone detail (no bevels on small parts, fewer sides). It must not change the random stream, solids or colliders.
- Extra lighting passes (`light.warm`) are only for rooms in view.
- Settings, Test panel, "Show frame times" shows what a real phone does. The test browser here cannot measure that.
- `armory` and `engineroom` (industry.js): the bench with the stripped pistol and the sign-out book; the kerb, line and engine telegraph round a turbine (own stream 118).
- Telescopes (`peer`, `scoping` in game.js): while he looks, `FarMemory.aim` is set and the spare panorama paints only the small piece he is pointed at (`peek`), so it comes into focus. `room()` in the far shader draws what is behind lit panes, only when zoomed. Standing still, the ordinary panorama is painted 9 times with small offsets and averaged (`LOOKS`).
- Cargo bays: `src/game/crane.js`. `cargobay` in giant.js keeps one cell clear (`land`), marks one stack (`lift`) and hands over a `rig` with the `crane` use; the bridge, hook and that container are separate meshes, its colliders are appended to the room's. `save.crates[room]`: 1 down, 2 opened. What is inside: `LOADS`.
- Chalk: `src/game/chalk.js`. Signs are picked in the bag, drawn where a ray meets the room mesh, kept in `save.chalk`. After 12 ship hours one in four gets an answer (`a`), decided once when the room loads.
- `TILE` with `ex` 1–3 is laid in a pattern (checkers, dark dots, crosses) in the shader; `TILED` in rooms.js picks floor, pattern and wall colour per tiled room (stream 119).
- Photo booth: built by `booth()` in town.js (one per arcade, streams 123–125), played by `src/game/booth.js`, which draws the strips on a canvas and keeps them in the sketchbook.
- Pneumatic post: the station is `src/ship/post.js` (placed by `street`, about one per section, kept clear of deck signs with `c.busy`), what is sent and what comes back is `src/game/post.js`. Answers arrive only while he stands near a station.
- Fishing: `src/game/fishing.js`. Rods come from tubs (`LEFT.rods` in street.js: some corridors on the first dry deck, and by the garden pond). Any flooded room over 12 cm deep, or a `pond` use, takes a cast. A room goes quiet for 12 ship hours the more is taken.
- `World.boards`: dark boards placed by `cull` in openings whose far side is not loaded, so long corridors end in haze and never in a black hole. Not used towards bridges and lookouts.
- `src/game/news.js` is the "What's new" list on the start menu. Add a line there for every build the player can notice, with where to find it.
- Grow bays: `src/ship/farm.js`. `c.turning(p, f)`: what `f` draws goes round its x axis while the section has power. It is cut out of the room mesh into `d.turns` and turned by `World.cull`.
- Lounges and sickbays: `src/ship/parlour.js` (wall pieces added to `PROPS`, middle pieces called from middle.js). `src/game/parlour.js`: the piano tune, which now and then goes on by itself far away, and billiards (`save.tables`). `c.turning(p, f, 'y', v)` turns always, power or not (the fish).
- Cabins: `src/ship/cabin.js`. `cabinOf(seed)` gives the wall pieces in order (bed, hobby, three more) or null for a bunk room. Streams 130 to 133. Number of shapes drawn must not depend on power, every shape takes from `g.rng`.
- Suspension pods: `src/ship/pods.js` (`capsule`), smooth surfaces by `sheet`: rows from the wall outwards face out, reversed rows face in.
- Closets and washrooms: `src/ship/closet.js` (`ODDS` is the throw of the dice, by `c.who[0]`).
- Trees: `Geo.stem` (ridged trunk), `Geo.cords` (roots winding round it), `twig`/`rosette` in giant.js; `plant(..., far)` / `g.far` = coarse on a phone, `g.flat` = always the 4-point leaf. Call `g.set` again after `plant()`: it leaves its own material behind.
- Cinemas: `src/game/cinema.js` (five films drawn in WGSL, `PLAN` = running order; the screen has its own material, its light is two lamps pushed into `d.lampsW`; the beam is on layer 1 so it casts no shadow).
- Chapels, laundries, workshops: `src/ship/craft.js` (`GLASS` = pictures for the round window, `drape` = cloth seen from both sides); candles: `src/game/wicks.js`.
- Mess halls and schools: `src/ship/mess.js` (three moods: any day, a birthday, closed).
- Robots: shapes, hatches and dead ones in `src/ship/bots.js`, behaviour in `src/game/robots.js`. Peaceful. They must not visibly repair anything (owner's wish). `buildRoom` returns `hatches`, `tears` (torn wall) and `pots` (what `c.plant` put out).
- Direction (owner): the ship's own tech is white, smooth and modern, what people added is old and worn; mix the two. Most computers green, each with its own system; Snake/Tetris on some.
- Computers: which system (`sysOf`) and how it looks from afar (`picture`, CRT material `ex` 16-23 = live pictures in `crt()` of render/lib.js, +32 amber, +64 white) in `src/ship/screens.js`, with the flat wall screens; the programs (Snake, Blocks, hex, traces, star chart) in `src/game/screens.js`. `c.seed`, `c.type` and `c.nth` are there for props.
- Ventilation: `src/ship/vents.js` (ducts and outlets `airways`, prop handler/airbox), `src/game/air.js` (ribbons, hum, the pulsing light). `c.airs` collects them; `c.turning(..., 'z')` turns round the local z axis.
- Modern things: `src/ship/modern.js` (sleeper, eggs, printer, scanner, holo; `guides` = light along the corridor floors). `alone()` gives a prop its own dice, needed when it draws more with the power on.
- Owner: no lit fan discs on walls (looked out of place). Big fans belong in real ventilation tunnels.
- Air tunnels: `ductAt()` in plan.js decides where (row z 11, two to four decks, ladders by `airDrop()`; each deck big or crawl height by `airBig()`: `room.big`, `door.big`; owner likes both), layout.js `airDoors`, geometry in `src/ship/tunnels.js`. Fans are doors of kind `fan` (`world.spin`), never saved; `dead` ones stand still and open.
- Weavers: big funnel spiders in some tunnel decks. `weaverAt()` in plan.js picks the section (never kept ones); `room.web` 0-1 is nearness, `room.lair` its own tunnel. Silk, bones, dead rats: `src/ship/lair.js` (returns `sheets`, the trip webs). Animal and rules: `src/game/weaver.js` (wakes by steps and silk, lamp drives it into its hole, never crosses a fan). Killed: `save.taken[room + ':w']`.
- White room `core` (odd.js): made in `airDoors()` by taking the only door away from a leaf room beside a tunnel, so the crawl hatch is the one way in; always kept, silent, `bare` in rooms.js (no pipes, ribs, torn panels). Torn wall insides and door plates: `src/ship/innards.js`; the plates' light: `src/game/doorlights.js` (`keypads` from buildRoom).
- Moving and breaking (`src/game/parts.js`): `c.part(p, kind, draw, opts)` in rooms.js marks a piece he can move (door, slide, spin, swing, tip; flush and tap have no shape); it is lifted out of the room's mesh only when touched. `c.stash(p, k)` is room for a find behind part k. Lamps, screens and small round china are breakable by themselves (`Geo.fragile`; set `g.tough` to opt out); what is broken is kept by position in `save.broken`. New furniture with doors, drawers or a pivot should use `c.part`.
- Crowbar: a melee entry in `GUNS` (arms.js); `Parts.touch` picks the sound from the material that was hit. Weavers with `mad` do not flee from the lamp, and a shy one goes mad after being driven off twice.
- Light switches: `lightSwitch` (innards.js), `Parts.light` darkens a room's big lamps, kept in `save.dark`; now and then a light he turned off is on again when he returns (a hint, never explained). Lamps that belong to a moving thing carry `own: 1` and are left alone.
- Baths: hall type `pool` in `src/ship/bath.js` (own stream 217). WATER with `ex` from 2 up is clear pool water: `ex` holds the basin size and whether it is lit, `uv` is metres from the middle plus 10 (see id 21 in `src/render/lib.js`). `d.pool` tells game.js where he wades. `g.slab` alone stops nobody: anything he should stand on or bump into needs `g.hit`.
- Aquariums: `src/ship/aqua.js` draws only the glass (`glass(g, x, z, ix, iz, on)`, WATER with `ex` 132-251 = size and direction). Everything inside is traced in `aqua()` in `src/render/lib.js`. The glass always runs from .6 to 2.3 m above the deck. Keep them rare: they light the whole room blue-green.
- Cloth: `g.sheet(nu, nv, f)` makes a smooth surface from a function. Use it rather than slabs for coats, curtains and towels.
- Books: `src/game/books.js`. Balls: `c.balls.push({ k, p, s })` in a room builder, physics in `src/game/balls.js`. Wet footprints: `src/game/tracks.js`. Hints that happen once in the whole game and are never explained: bare wet prints by a lit pool (`felt.tracks`), and the red ball that rolls back out of the dark (`felt.ball`).
- Ceiling rail arm: track and shapes in `src/ship/rail.js`, behaviour in `src/game/railarm.js`. Two green lights in the white room's column (`src/game/core.js`): his own deck, and somebody else's. Never explain them.
- White ship housings use CERAMIC with `ex: 4`: they take dirt, rust and moss from the room (the owner disliked spotless machines in mossy rooms). `ex: 2` stays clean, for small personal things and signs.
- Inner windows: `windows()` / `panesOf()` in layout.js, kept in `L.panes`, never in `L.doors` (nothing walks or hears through them; `world.others(r, 1)` counts them for loading and sight). Drawn in `windowWall` (rooms.js, `h.pane`).
- Dreams: `src/game/dreams.js`, each once per game, chosen by what he has done. Never a word about why he was left.
- Mirrors: CERAMIC with `ex: 6`, traced in `mirr()` (lib.js) through the light field, with a soft standing figure `manD()` for himself. `env.ghost` = [x, y, z, strength] is a second figure, seen only in mirrors; `src/game/glass.js` uses it once per game. Never explain it, never add a sound.
- `drape()` (curtain on rings) and `towel()` in props.js.
- Wind-up toys: `src/game/windup.js`, placed through `c.balls` with `ps` (spots to try). Microphone in control rooms: `src/game/speak.js`. Both have one unexplained answer in the whole game (`felt.toy`, `felt.paback`).
- Planetarium: hall type `planetarium`, `src/ship/dome.js` (CERAMIC `ex: 7` is the inside of the dome), sky drawn by `sky9()` in lib.js from `env.dome` (G slots 121-124, stars and lines from 130), run by `src/game/sky.js` (three skies and what the voice says). Seen from inside, so east and west are swapped compared to a map. Nothing may hang from the ceiling in there.
- Round colliders: colliders stay boxes (6 numbers), `rounds[i]` is the radius if the thing is really a cylinder. `g.rounds()` finds that out by itself from the upright `cyl`/`lathe`/`blob` drawn at the same place. `world.solid` gives such a hit a 7th number.
- Nothing stands in anything: furniture goes through `stand(slot, draw, must)` (moves it along the wall, or takes it away), loose bits of the walls through `free(box, fn)` and `late` (drawn last, only where there is room).
- Jump: `Player.jump`, `bars()` decides what he cannot get over (railings and glass, too high, too near the ceiling). `pl.hurdle` shows the phone button.
- Dark computers: use `terminal` with `dark: 1, pic`, started by `src/game/boot.js`, kept in `save.booted`. `off` means smashed. `out` on a use: only from the side it faces.
- Menus: `freeze()` sets `game.still`; main.js then updates once a second. `audio.hold` silences everything for the bag, map, notes, settings; terminals keep their sound.
- Birds: `src/game/birds.js`, perches from `c.perch` in the arbor (x, y, z, 1 = on the path, 2 = bench).
- Speed of the picture (measured on an Intel Iris Plus 655 in Brave, timestamp queries): nearly all GPU time is the surface shader in `src/render/lib.js`. **The size of that shader costs every pixel, also what a pixel never runs.** Anything big that only a few surfaces need goes in the `full` half of `uber(full)`, and `isRare()` in `ship/geo.js` must then name its material and `ex`; those triangles are drawn once more on top with the full shader. Mirrors, domes, aquariums and live screens were in there for everybody and more than doubled the cost.
- `DepthFirst` (renderer.js) draws depth before colour in the same pass, so hidden surfaces are never shaded. New materials for solid things come from `makeMaterial`, which makes all three versions.
- Tried and measured as no gain: skipping shadows of weak lamps, a one-byte copy of the voxels for shadows, skipping dead lamps, leaving out parallax.
- `?test` gives `G.find(kind, [section])` to find a room to jump to.
- Lamp shadows are remembered: `src/render/shade.js` works out one box of cells per lamp that lights surfaces, and again only when the lamp moves or something solid changes in its box (`LightField.upload` tells it). At most two refreshes a frame; a new lamp gets its shadows at once.
- Per-frame state (`gl(i)` in the shaders) is a uniform buffer, not a texture: about 10% off the frame on Medium. Three materials get it by being handed `state0` and including `GL_DRAW`, our own compute passes by `GL_COMPUTE` (binding 0).
- Also measured as no gain (build 90): splitting the surface shader further by material, plain instead of explicit texture gradients, fewer noise reads, no fog lookup. What is left is spread evenly; edge smoothing (4x) is 1-3 ms and stays, because jagged edges show.
- `Low` is measured while the graphics chip clocks itself down, so single results there vary by 1-2 ms: repeat in alternating order before believing them. The washroom's picture differs by up to 9 between two runs of the same build.
- **Measure before and after every change to the picture:** `npm run bench -- --ref HEAD` (tools/bench, about a minute) gives graphics time per room, a walk, and how much the pictures differ. It opens one maximized Brave window with one tab; never run two at once. Room times are steady, the walk is not.
- `/v2renderer/` (`v2renderer/index.html` has `data-renderer="v2"`, main.js picks by that): `src/v2/renderer.js` extends today's `Renderer` and shares its surfaces and light. It draws 2/3 of the width and height, shifted a little each frame, and `resolve.js` builds the finished picture from history. History is trusted where the depth fits (`t`), movers (doors, fans, the gun) are followed exactly by `movers.js`, and creatures, screens and mirrors are marked by alpha .5 and never trusted. `R.scale` there is the drawn size, `t.out` the finished one.
- v2 against today's: `npm run bench -- --vs v2renderer/`. The graphics chip lowers its clock when it has less to do, which hides savings: compare frames drawn back to back at the same clock (`/sys/class/drm/card0/gt_act_freq_mhz`). First version, flat out at 950 MHz on Medium: corridor 14.3 -> 11.0 ms, kitchen 19.7 -> 15.5, garden 20.5 -> 19.0. Known flaws: a little softer in fast turns, a thin rough edge along the gun when what is behind it moves.
- Checking v2 needs movement, not only stills: turn, walk, and open a sliding door while standing still.
- Plan (owner, 2026-12-25): first make the present renderer as good as it gets, then try a rewrite as a separate test page, `/v2renderer`, with the old one left in place, and compare both for speed and looks (`--page v2renderer/`).
- Dirt on things that move: the pattern is looked up at `ap` in `uber()`, not at the place in the ship. A mesh with `userData.fixed` (rooms, water) uses where it is; every other mesh keeps the spot where it was first seen, or `userData.rest`. Without that, stains drift over doors like shadows of clouds.
- Fog (`FOG` in lightfield.js): each cell looks at the same depth in every picture. A new random depth per picture made it flicker, and a fixed random one leaves blotches on the screen. V switches the fog off (`game.clear`), so the owner can judge whether it is needed.
- v2 is parked (owner, 2026-12-25): v1 is the one he prefers. Known flaws in v2: the thread of a hanging spider flickers when standing still, moving edges are rough, a faint outline of the muzzle flash stays for a few frames. Thin lines need their own test: averages over the whole picture hide them.
- Moss (`gm` in `uber()`): one tile, but every patch of ground takes another piece of it (`pk`, from the slow noise) and a tint of its own. Any other tile that shows rows can be done the same way.
- Triangles cost: up to 5 of 14 ms in the kitchen when measured alone (picture shrunk to 64x64), four fifths of them in rooms seen through a doorway. A room mesh has a box per 256 triangles (`boxesOf` in geo.js, made in the worker); `World.trim` keeps the runs inside the part of the screen the room shows up in (`seen`), in `mesh.runs`, and for his lamp in `mesh.lit`. It works because things are built one after the other: keep it that way. `cull` runs a second time just before drawing (`R.preDraw`), when the camera is final.
- That halves the triangles, but only saves about 2-6% of the scene time on the Intel chip, which works on triangles and pixels side by side. Not measured on a phone.
- The path in the great garden is a boardwalk (`boards` in giant.js, own stream 232): TIMBER with low `grow`. Things people walk on or use need a `grow` well under .3, or the moss swallows them and they cannot be told from the ground.
- Floors in overgrown rooms (`patchy`, `mossAt`, `pieces` in rooms.js, stream 233): cut into squares of a metre with their own `grow` at each corner. `t` in `mossAt` is how much shows. Beside a wall it is what the foot of that wall has (`foot`), then it thins out into patches: wall and floor must never disagree where they meet (owner: things should blend). Long planks are cut up too (`put` in `boards`), or the moss stops at a plank's edge. Gardens, grow bays and bridges keep their full cover.
- Nothing may stay spotless in an overgrown room (owner): large white things (wall panels, ceilings, table tops, worktops, toilets, sinks) use CERAMIC `ex: 4` with `grow` .15-.3. `ex: 2` is only for small personal things. `grow` over .4 on furniture turns it into a hedge.
- Realism (owner, 2026-12-25): the world must be one you can look at and believe. Ask of everything what it would do in the real world: moss needs damp and something rough to hold on to, so steel gets rust and grease and only a little green (`grow` about .15); dirt gathers where hands, feet and water go; things stand on something, hang from something and are the right size.
- Welders (`climb` in robots.js): never long in one place (owner). They walk over the bare wall between torn spots; `d.vox` tells them what is wall and what stands in the way. They only weld inside a torn spot, elsewhere they just look.
- Surfaces (`uber()`): rust on decks (`deck`) is flat, dark and starts at the welds every 2 m; paint in kept rooms is smooth (`even`); wood with `grow` in damp rooms rots (id 22, `damp`), so personal wooden things that should stay nice take `grow: 0`. Pool water turns green with the room's grime (`mu`). `g.kd` is the default `grow`: .5 for walls and floors, .16 for everything standing in the room. Tint planks with `plank(r, tint, a, b)` (geo.js), never each colour channel by itself.
- `src/ship/shops.js`: one builder per shop window of the arcade (`SHOP`, own stream 234) and the pressure suit (`suit`). `body(g, x, y, z, rows)` makes a smooth body from rows of [height, half width, half depth, forward]; `g.sheet` faces outwards when it runs clockwise seen from above.
- Tram: `isStation` (plan.js) is every 4th section and 5th deck, one deck under the footbridges, never in their sections. The car is a room of its own (`type 'tram'`, void section, same seed everywhere) and must look the same at every stop, because he is moved to the next one while the door is shut (like the lift). The car never moves: `src/game/tram.js` moves the scenery, two passing lamps and the point the far picture is painted from (`R.ride`), and `light.solo(car)` takes the rest of the ship out of the light window meanwhile. Shapes, all in the car's own frame (wall at z = 4, Hollow at -z): `src/ship/tram.js`.
- Guns: `src/ship/guns.js` holds numbers (`GUNS`), finishes (`LOOK`), shapes (`gunGeo`, cut out of side views with `plate()`), the painted outlines (`shadow`), his hand (`hand`, `held`: glove, bare fingertips, sleeve) and what hangs in armouries (`ARM`). A new gun needs a line in each and a sound in `audio.shot`. Which finish he has is in `save.finish`. `fine()` makes a cloth's weave smaller for things held close to the eye.
- The Hollow's picture is painted from one spot and shifted to where he is (`recall` in renderer.js: a short search outwards along the line of sight through the stored distances; it only runs while he is away from that spot, about 1.7 ms). `FarMemory.ahead` paints it from where he will be, so the shift stays small. The bridge he stands on is left out of the painting for 40 m each way, because it is there for real. Check it with pictures taken while walking, not only standing still. Known: the first second after setting off still tears a little, and walls close by are soft (one dot of the picture is about a quarter of a degree).
- A pipe ends in the wall, a tank or the deck, never in the air: finish it with `rose()` (props.js). What hangs flat on a wall is listed in `HUNG` (rooms.js) and is never put over a torn spot; wall screens need whole wall behind their full width (`wallscreens`). Big halls get `toolchest`, not `cabinet` (a kitchen unit).
