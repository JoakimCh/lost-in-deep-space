# Best of both

The owner has two projects that ask the same question: what is it like to be alone on a derelict ship? This game, and `procedural-webgpu-voxel-engine`, where he tried another way of building it. We are bringing the best of that project into this one.

**The rule (owner's decision, 30 December 2026): best of both.** Take over what they do better. Keep what is more real here. Where neither is good enough, make it better while it is being moved. Both projects are his, so code may be copied. The other project is only read, never changed.

## Checklist

Ticked when it is in the game and on `main`. Keep it current: it is the one place that says how far this has come.

### Done
- [x] The ship planned once, as a whole, larger and with more decks (new ship)
- [x] Optional rooms, so that a small ship leaves some out (new ship)
- [x] Side corridors (new ship)
- [x] The map and the minimap (new ship)
- [x] Climbing ladders by hand, stairs to walk up (new ship)
- [x] Walkways round tall halls (new ship)
- [x] Lifts that go where the plan says, some of them stuck (new ship)
- [x] Pipes, cable trays and air ducts from their plant to who needs them (new ship)
- [x] Lookouts and observation lounges at the hull, facing space (new ship)
- [x] Corridors that differ by district: dark plates by the engines, concrete by the holds, tiles by the wards, papered walls and floorboards among the homes. Door frames and name plates in the colour of what lies behind (new ship)
- [x] Boards with distances: halls, lifts and stairs along the whole corridor, not only this piece of it (new ship)
- [x] Maps on the corridor walls. Theirs, the whole deck, with the ship seen from the side under it; ours, the rooms nearby, on the opposite wall (new ship)
- [x] Aquariums that leak
- [x] Fine detail close up
- [x] A camera that explores by itself, behind the start menu
- [x] The two renderers measured against each other: `node tools/bench/versus.mjs`, [results](#the-duel)
- [x] `node tools/bench/duel.mjs`: is one version really faster, or was it luck?

### To take over
Best first within each group. Their design document was read from start to end for this on 30 December 2026.

**Already worked out by our plan, but nothing in the world reads it yet**
- [x] Emergency lamps: dim red on the ways out, from the battery of the district
- [x] Power: every junction box and district board he sees is one in the grid (`src/ship/junction.js`, `src/game/grid.js`), says what is wrong and where, and can be mended. It takes one press, not a few seconds as in the other project
- [x] Burst pipes where the plan has them, and the damp that spreads from them. Shutting the valve stops the steam; the walls do not dry
- [x] Crawlways and their hatches, inside a thicker wall, also those into the rooms behind it
- [x] Air ducts to crawl in, with gratings one can see and climb through
- [ ] Fans and dampers in them, and the way in from a plant room
- [ ] Into the blueprint, where rooms still make things up by themselves (the owner, 30 December 2026: the ship matches the blueprint):
  - pipes and coils along the walls, on no line at all
  - air machines in rooms that no air plant or duct explains
  - sinks, tanks and coolers in rooms without water
  - drains: water comes to a tap, but nothing takes it away except the thick pipes in the corridors
  - which socket, lamp and machine hangs on which fuse, so a blown fuse takes the right things
  - windows between a room and the corridor: the old ship had them, the new one has none
  - fire: extinguishers, hoses and sprinklers
- [ ] How well people lived (`comfort`)

**The ship**
- [ ] Painted strips on the floor that lead to the sickbay and the labs
- [x] Robot bays with charging docks and spare parts (`src/ship/botbay.js`)
- [ ] Robots with errands: a battery that runs down, a way to the bay on foot or through the walls, and a real position all the time
- [ ] Dead lifts and blocked stairs with a sign to the nearest ladder
- [x] An arm on a rail that mends robots
- [ ] The same rail as a surgeon
- [x] The tram in its tunnel through the ship. The service doors into the tunnel are not built
- [ ] A lift car that really moves in a shaft one can look into
- [ ] Kiosks in the great halls, machines at tram stops
- [ ] Name plates beside the cabins
- [ ] Bedrooms by rank, from bunkroom to captain (the plan has them, the furniture only partly)

**What the eye notices** (both games photographed on the tablet, 30 December 2026, their build 41 against our 334). Decided by the owner the same day
- **Wet floors that mirror: tried, too dear for old devices.** One small upside-down picture of the deck serves every puddle there, because every floor is the same plane (`fsMirror` in their `js/shaders.js`). Their rooms are few triangles, ours are not: numbers in [SLOW-DEVICES.md](../SLOW-DEVICES.md). Not built. On a computer it was not measured
- [x] **The section's colour, old and chipped,** on the ribs of the corridors and on the door frames towards a corridor (`codeTint` in `src/ship/raise/common.js`). The frame of a door in a corridor still wears the colour of what lies behind it
- [x] **Shops and kiosks by the size of the ship** (`src/plan/kiosks.js`): a large ship has some shops and a few kiosks, a small one a single shop and several kiosks. The kiosks are our own design, containers cut open (`src/ship/kiosk.js`): theirs are not copied
- [x] **Coloured lines on the floor of the medical decks** with boards that explain them (`src/plan/trails.js`, `src/ship/trails.js`). Sickbay, examination, wards and dentist: where patients go. Never red, which is the colour of the section
- [x] **Mushrooms on a wall turn upwards.** Ours stuck straight out
- [ ] **A side corridor that ends in a window**, with a carpet leading up to it. Our plan has windows at such ends; whether carpet and lamps lead the eye there has not been looked at
- [ ] Family names beside the cabin doors (see The ship)
- Not taken: hard light from a near star (we are in deep space, and starlight is too weak for it), their bright and perfect halls and rooms (our own mood stays), their nebula in blue and violet, writing that counts days

**Behind the scenes**
- [ ] `built`: is the ship one walks through the one that was planned?
- [ ] `holes`: do the openings between decks fit?
- [ ] Small play-throughs that climb, ride and roam by themselves

**Rules for whoever adds something**
- [ ] Plan it first: what takes up space, leads somewhere or has a name belongs in the plan, never in the building of one room
- [ ] One place for each shape: builder, map, movement and check use the same function, so they cannot disagree
- [ ] Every room can be reached without power, and whatever is stuck can be forced
- [ ] Their list of nine steps, from planning a thing to the check that walks through it

### Unsure
To be tried or measured first, or for the owner to decide.
- [ ] **A lighter format for the large picture** (32 bits a point instead of 64). On the PC about 0.3 ms, which is within the noise. A phone is shorter of memory traffic and may gain more: not measured. Ours also keeps in the fourth number where windows are, which would need another place
- [ ] **Fewer numbers from corners to points.** Gave their phone 1 ms. Ours stand in `SURFACE` in `src/render/renderer.js` and can be changed there now
- [ ] **More shader variants**, for rooms without glass or screens. Helps phones; costs time at the first start
- [ ] **A cost test in the menu**, one feature left out at a time
- [ ] **Far rooms without geometry.** Cheap, but plain: a far corridor of ours has lamps, pipes and signs
- [ ] **True mirrors** that break into pieces. 1 ms on the phone, 1.9 on the tablet. Perhaps as a setting. *Owner decides*
- [ ] **Locked doors and key cards.** They have them as an option of the ship. *Owner decides*
- [ ] **Bullet marks that wrap round an edge.** Nice, small, not urgent

### Skipped, and why
- **Counted days on the walls, notes about running to the pods, burnt rooms:** they hint at what happened. The owner has decided that nothing does
- **Robots that mend the ship.** They may mend each other in their bays, never visibly the ship
- **One lamp in the middle of every room.** Ours differ, and dark rooms are wanted
- **Colour over a whole pipe.** Real plants mark a pipe with bands
- **Their light, from voxels.** Ours has the softer shadows and the dark we want
- **Their furniture, creatures and guns.** Ours are further along
- **6 m cells.** Our rooms are made for 4 m
- **Reading one stored size of a picture instead of blending two; lamp shadows worked out per corner.** They tried both: no gain, or slower

## The two in one glance

| | The voxel engine | This game |
|---|---|---|
| The ship | planned once, as a whole; every pipe and door has a reason | each section made from its place alone, 8 km of it |
| Things in the rooms | simple shapes, few of them | thousands of detailed objects that open, break, age and can be used |
| Light | probes and rays through 25 cm voxels | lamps with soft shadows, bounced light and haze, slow eyes |
| Survival, creatures, story | hardly any | the heart of it |

So: **their plan, our world.**

## What has moved

| What | Theirs | What we made of it | Where |
|---|---|---|---|
| The ship as one plan | yes | larger, more decks, 4 m cells, crawlways on one side, side corridors without, optional rooms, no two alike side by side, air tunnels one can walk in | `src/plan/`, [new-ship.md](new-ship.md) |
| Map and minimap | yes | one painter for page, map and minimap; rooms get their name once he has been there | `src/plan/draw.js`, `src/game/map.js` |
| Climbing ladders | yes | the same way of moving, on our ladders | `src/game/climb.js` |
| Walkways round tall halls | yes | the same idea; ours leave room for cranes and screens | `src/ship/gallery.js` |
| Leaking aquarium | yes | our fish and weed; the fish go down with the water and the room remembers | `src/game/shards.js` |
| Fine detail close up | a picture for every material | the same idea, painted anew; brushed steel only where feet polish it | [look.md](look.md#close-up) |
| Pipes, ducts and cables that follow the plan | yes, plain shapes with one colour for each system | their lanes; our metal, rust, flanges, missing lengths, ribbons at the outlets, and marking bands in place of all-over paint, as in a real plant | `src/ship/pipes.js` |
| A camera that explores by itself | a tour from cell to cell | behind the start menu. It finds its way round furniture, looks ahead of its feet, lights the lamp when the picture is dark, and leaves no trace in the save | `src/game/tour.js` |
| Plan of the deck on the wall | one plate with the whole deck | an enamel plate with the deck, and under it the ship from the side with this deck marked. On the opposite wall hangs our own lit and numbered board of the rooms nearby, turned so that what is to his right is on the right | `src/ship/shipmap.js` |
| Corridors by district | plates, concrete, tiles, cream paint | the same idea in our materials: bolts, straps, marks of the formwork, a plank against trolleys | `WAYS` in `src/ship/walls.js` |
| Observation rooms at the hull | a lounge | lookouts too: benches, planters, coin viewers and a chart of the sky. They took the place of the overlooks on the Hollow | `lookout` in `src/ship/middle.js` |

## What we kept, because ours was better

- **Bullets.** Holes, ricochets, dust and what lies behind the wall: ours does more. Theirs lets a mark wrap round an edge, which would be nice to have.
- **Furniture, creatures, sound, survival.**
- **The materials themselves.** Both paint them once at the start. Theirs had the better idea only for close up.

## Pipes: how the two compare

Their planner is clever where it counts: every line is a way from a source (air plant, water treatment, coolant plant, reactor) to a room that needs it, and is as thick as the number of rooms behind it. Our plan has worked the same way from the start of the new ship, and adds large air tunnels with fans, which they do not have. But until 30 December 2026 the rooms ignored it: pipes were laid by dice, and stopped in the middle of nowhere. Now `pipes.js` draws what the plan says.

What they thought of that we still lack: ducts to crawl in that are real spaces (our plan has them in `lofts` in `air.js`, not built yet), and a tool that compares what was built with the plan.



## Their shaders against ours

See [the duel](#the-duel). How they are organised:

- **One file with all shaders**, one list of helpers in half precision, and *variants*: a room without glass, sun or a robot's lamp is drawn by a shader that lacks them, because unused code still costs registers on a phone. We have two variants (rare surfaces or not) and half precision as one switch.
- **Effects are one table**: a row for each effect, its levels, and what each preset picks. Ours (`gfx.js`) works alike.
- **A cost test in the menu** replays the same pictures with one feature left out at a time. We have nothing like it.
- **Far rooms have no geometry**: a ray walks through a small table and asks only "wall, floor or doorway?".

## The duel

`node tools/bench/versus.mjs --dir ../procedural-webgpu-voxel-engine` runs both in the same test browser and times them the same way: eight kinds of room, two rooms of each kind, turning round once, by turns (ours, theirs, theirs, ours). It puts the pictures side by side in `.bench/versus.jpg`.

PC with Intel Iris Plus 655, medium, window 1920 x 900, 30 December 2026. Our side is the new ship. Milliseconds a picture:

| Room | Ours, graphics | Theirs, graphics | Ours, processor | Theirs, processor |
|---|---|---|---|---|
| corridor | 17.4 | 15.7 | 4.4 | 0.4 |
| cabin | 20.8 | 14.8 | 3.5 | 0.4 |
| lab | 19.4 | 15.4 | 3.1 | 0.4 |
| library | 16.6 | 14.7 | 3.0 | 0.4 |
| garden | 24.7 | 15.5 | 5.4 | 0.4 |
| great hall | 23.7 | 14.6 | 7.5 | 0.4 |
| server room | 18.0 | 15.4 | 2.9 | 0.3 |
| medbay | 22.9 | 14.4 | 6.0 | 0.4 |

How to read it:
- **They are not the same rooms**, and ours hold far more things. It says what each way of drawing costs in its own world, not which is better made.
- **They draw fewer points on medium**, 1792 x 840 against our 1920 x 900. For a million points the large pass takes 7.4 ms there and 9.1 here, so about a fifth less.
- **Their time hardly changes from room to room**; ours goes from 17 to 25. But their single worst pictures are as slow as ours.
- **The largest gap is the processor**: 3 to 7 ms against 0.4. Ours went through Three.js until build 336 (our own drawing takes a quarter to a third less) and runs a whole game for each picture (the time includes the rules, not only the drawing). What exactly takes it has not been looked into. On a phone this is the first place to look.
- Our last pass (sharpening, haze, grain) costs 1.9 ms, theirs 1.0.
- Nothing here was measured on a phone or tablet.
