# Start here

These notes are for whoever changes the game. Read this page once, then only the page about what you are changing.

| Page | About |
|---|---|
| [new-room.md](new-room.md) | adding a kind of room or a piece of furniture, step by step |
| [building.md](building.md) | how a room is made, the drawing kit, and its rules |
| [rooms.md](rooms.md) | which file draws what |
| [ship.md](ship.md) | how the ship is planned, and what is made of the plan: rooms, water, power, lifts, windows |
| [look.md](look.md) | materials, moss, rust, dirt |
| [light.md](light.md) | lamps, shadows, bounced light, haze, glass |
| [library.md](library.md) | small helpers for everybody: sums, places, chance, finding a way |
| [renderer.md](renderer.md) | shaders, what is drawn, loading, memory |
| [creatures.md](creatures.md) | animals, monsters, robots |
| [play.md](play.md) | body, items, weapons, damage, controls, menu |
| [computers.md](computers.md) | the ship's computers: glass, letters, programs |
| [sound.md](sound.md) | sound |
| [plan-blueprint.md](plan-blueprint.md) | **a plan, not built yet:** water, drains, pipes and corridor windows as on the blueprint |
| [best-of-both.md](best-of-both.md) | what may still come from the owner's other project, and what was skipped |
| [state-of-the-code.md](state-of-the-code.md) | what is good, what could be better, and what goes wrong easily |
| [testing.md](testing.md) | tools, and how to trust a measurement |

The notes say **why** things are as they are, and what goes wrong. What a file draws or does stands in the comment at its top, so read that too.

## How the game hangs together

1. **The plan.** `src/rooms/` says what kinds of room there are, a file for each. `src/plan/` plans the whole ship once: corridors, rooms, doors, windows, pipes. `src/ship/sections.js` cuts it into sections, and `layout.js` answers what lies where.
2. **The rooms.** `src/ship/rooms.js` turns one room into a single mesh with its walls, furniture, lamps, colliders and things to use. The steps stand in `src/ship/raise/`, a file for each. This runs in background workers (`worker.js`).
3. **The world.** `src/game/world.js` loads rooms round the player, removes them again, and decides which can be seen. Its parts stand beside it: `sight.js` (what can be seen), `lighting.js` (which lamps count), `solids.js` (what stops something), `doorways.js`, `levels.js` (water).
4. **The rules.** `src/game/game.js` starts everything, and its `update` runs every picture and calls the other files in `src/game/`. What he can use is found in `finding.js` and done in `using.js`; his needs are in `living.js`, what he carries in `items.js` and `taking.js`, the save in `save.js`.
5. **The picture.** `src/render/renderer.js` draws it. One large shader in `src/render/lib.js` colours nearly every surface.

Nothing is stored about the ship itself. The same seed always gives the same ship. The save only holds what the player has changed.

## Words used in the code and the notes

| Word | Meaning |
|---|---|
| he | the player's character |
| the owner | the person whose game this is. "Owner's decision" means: ask before changing it |
| section | a block of 48 x 48 m on one deck, written `sx,sy,sz`. Middle number: the deck. `3,22,2` is on deck 22 |
| kept, worn, green, foul | the four conditions a section or room can be in. Green means overgrown |
| bilge | the lowest decks, where the water is |
| nest, brood | a section taken over by egg-laying creatures, and those creatures |
| walker, weaver | the two other dangerous creatures: a tall figure on patrol, a large tunnel spider |
| ship hour | an hour on the ship's clock: two and a half minutes of play |
| seed, dice, stream | see [building.md](building.md#the-dice) |
| use | something the player can press the button on |
| part | a piece of furniture that opens or moves |
| `grow`, `rust`, `variant` | numbers on every surface: how mossy, how rusty, and which variant of the material. The shader calls the last one `ex` |
| `site` | what a builder of furniture is handed: the drawing kit, the dice, the size of the room, and calls for lamps and parts ([building.md](building.md#how-a-room-is-made)) |
| `geo` | the drawing kit |
| `loaded` | a room that is loaded just now, with its mesh, lamps and uses. `loaded.room` is the plain room of the plan |
| rare surface | a surface only the large version of the shader can draw, such as a mirror or a screen |
| preset | a set of graphics settings: `old`, `low`, `medium`, `high`. The menu calls them Old phone or tablet, Phone, Laptop, Desktop |
| the computer, the phone, the tablet | the owner's own: a PC with an Intel Iris Plus 655, a Galaxy A26, and an old tablet. All times were measured on these |

Everything is in metres. `y` is up.
