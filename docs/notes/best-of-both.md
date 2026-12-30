# Best of both

The owner has two projects that ask the same question: what is it like to be alone on a derelict ship? This game, and `procedural-webgpu-voxel-engine`, where he tried another way of building it. We are bringing the best of that project into this one.

**The rule (owner's decision, 30 December 2026): best of both.** Take over what they do better. Keep what is more real here. Where neither is good enough, make it better while it is being moved. Both projects are his, so code may be copied. The other project is only read, never changed.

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
| Observation rooms at the hull | a lounge | lookouts too: benches, planters, coin viewers and a chart of the sky. They took the place of the overlooks on the Hollow | `lookout` in `src/ship/middle.js` |

## What we kept, because ours was better

- **Bullets.** Holes, ricochets, dust and what lies behind the wall: ours does more. Theirs lets a mark wrap round an edge, which would be nice to have.
- **Furniture, creatures, sound, survival.**
- **The materials themselves.** Both paint them once at the start. Theirs had the better idea only for close up.

## Pipes: how the two compare

Their planner is clever where it counts: every line is a way from a source (air plant, water treatment, coolant plant, reactor) to a room that needs it, and is as thick as the number of rooms behind it. Our plan has worked the same way from the start of the new ship, and adds large air tunnels with fans, which they do not have. But until 30 December 2026 the rooms ignored it: pipes were laid by dice, and stopped in the middle of nowhere. Now `pipes.js` draws what the plan says.

What they thought of that we still lack:
- **Ducts to crawl in are real spaces** with fans, dampers and grilles one kicks out. In our plan (`lofts` in `air.js`), not built yet.
- **A burst pipe is planned**, and the damp comes from it. Our plan knows the leaks too; the rooms still put theirs by dice.
- **`tools/built.mjs`**, which walks through what was built and compares it with the plan.

The old ship still lays its pipes by dice. It goes when the new one is ready.

## Tools worth having

| Theirs | What it does | Here |
|---|---|---|
| `duel.mjs` | runs two versions A B B A and works out how likely the difference is luck | not yet: `bench.mjs` compares once |
| `built.mjs` | is the ship one walks through the one that was planned? | partly `reach.mjs` |
| `holes.mjs` | do the openings between decks fit? | not yet |
| `device.mjs` | the same check on several devices at once | `tools/phone` does one |
| `checks/` | small play-throughs: climb, lift, roam | the best way to test what a player does. Not yet |

## Their shaders against ours

See [the duel](#the-duel). How they are organised:

- **One file with all shaders**, one list of helpers in half precision, and *variants*: a room without glass, sun or a robot's lamp is drawn by a shader that lacks them, because unused code still costs registers on a phone. We have two variants (rare surfaces or not) and half precision as one switch.
- **Effects are one table**: a row for each effect, its levels, and what each preset picks. Ours (`gfx.js`) works alike.
- **A cost test in the menu** replays the same pictures with one feature left out at a time. We have nothing like it.
- **Far rooms have no geometry**: a ray walks through a small table and asks only "wall, floor or doorway?".

