# Best of both

The owner has two projects that ask the same question: what is it like to be alone on a derelict ship? This game, and `procedural-webgpu-voxel-engine`, where they tried another way of building it. We bring the best of that project into this one.

**The rule (owner's decision, 30 December 2026):** take over what they do better, keep what is more real here, and where neither is good enough, make it better while it is being moved. Code may be copied. The other project is only read, never changed.

Taken over so far: the ship as one plan, map and minimap, climbing, walkways round tall halls, corridors that differ by district, boards with distances, leaking aquariums, fine detail close up, robot bays, the camera behind the start menu, shops and kiosks, coloured lines to the sickbay. Where each of them stands is in [ship.md](ship.md) and [rooms.md](rooms.md).

## Still to take over

Best first within each group. Tick nothing: remove what is done.

**In the blueprint first** (the ship matches the blueprint), where rooms still make things up by themselves:
- Pipes and coils along the walls, on no line at all
- Air machines in rooms that no air plant or duct explains
- Sinks, tanks and coolers in rooms without water
- Drains: water comes to a tap, but nothing takes it away except the thick pipes in the corridors
- Which socket, lamp and machine hangs on which fuse, so that a blown fuse takes the right things
- Windows between a room and the corridor
- Fans and dampers in the crawl tunnels, and the way in from a plant room
- How well people lived (`comfort`) shows only in cabins

**The ship**
- Robots with errands: a battery that runs down, a way to the bay on foot or through the walls, and a real position all the time
- Dead lifts and blocked stairs with a sign to the nearest ladder
- The arm on a rail that mends robots, as a surgeon over an operating table
- A lift car that really moves in a shaft one can look into
- Machines at tram stops
- Name plates beside the cabins, with the family's name
- Bedrooms by rank, from bunkroom to captain (the plan has them, the furniture only partly)
- A side corridor that ends in a window, with carpet and lamps leading up to it

**Checks**
- Do the openings between decks fit?
- Small play-throughs that climb, ride and roam by themselves

## Rules for whoever adds something

- Plan it first: what takes up space, leads somewhere or has a name belongs in the plan, never in the building of one room.
- One place for each shape: builder, map, movement and check use the same function, so they cannot disagree.
- Every room can be reached without power, and whatever is stuck can be forced.

## Unsure

To be tried or measured first, or for the owner to decide.
- **A lighter format for the large picture** (32 bits a dot instead of 64). About .3 ms on the computer, which is noise. A phone may gain more: not measured. Ours keeps in the fourth number where windows are, which would need another place.
- **Fewer numbers from corners to dots.** Gave their phone 1 ms. Ours stand in `SURFACE` in `src/render/renderer.js`.
- **A cost test in the menu**, which leaves out one feature at a time.
- **Far rooms without geometry:** a ray walks through a small table and asks only "wall, floor or doorway?". Cheap, but plain: a far corridor of ours has lamps, pipes and signs.
- **True mirrors** that break into pieces. 1 ms on the phone, 1.9 on the tablet. *Owner decides.*
- **Locked doors and key cards.** They have them as an option. *Owner decides.*
- **Bullet marks that wrap round an edge.**

## Skipped, and why

- **Counted days on the walls, notes about running to the pods, burnt rooms:** they hint at what happened. The owner has decided that nothing does.
- **Robots that mend the ship.** They may mend each other in their bays.
- **Wet floors that mirror:** too dear for old devices, see [SLOW-DEVICES.md](../SLOW-DEVICES.md).
- **Hard light from a near star, bright and perfect halls, a nebula in blue and violet:** this is deep space, and our mood stays.
- **One lamp in the middle of every room.** Ours differ, and dark rooms are wanted.
- **Colour over a whole pipe.** Real plants mark a pipe with bands.
- **Their light, from voxels.** Ours has the softer shadows and the dark we want.
- **Their furniture, creatures and guns.** Ours are further along.
- **6 m cells.** Our rooms are made for 4 m.
- **More shader variants:** each large one costs an old tablet about 3 s at every start.
- **Reading one stored size of a picture instead of blending two; lamp shadows worked out in the corners.** They tried both: no gain, or slower.

## The duel

`node tools/bench/versus.mjs --dir ../procedural-webgpu-voxel-engine` runs both in the same test browser by turns: eight kinds of room, two of each, turning round once. It puts the pictures side by side in `.bench/versus.jpg`.

Computer with Intel Iris Plus 655, medium, 1920 x 900, 30 December 2026. Milliseconds a picture:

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

They are not the same rooms, and ours hold far more things. They also draw fewer dots on medium (1792 x 840): for a million dots the large pass takes 7.4 ms there and 9.1 here. Their time hardly changes from room to room, but their single worst pictures are as slow as ours.
