# Lost in Deep Space

A first-person exploration and survival game on a large, overgrown, derelict ship. Straight on WebGPU with a small library of our own (`src/lib/`), runs in the browser, also on phones. Everything is made by code from a seed.

This file holds what always applies. **New here? Read [docs/notes/README.md](docs/notes/README.md) first:** how the game hangs together, and the words used. Then read the page that fits before you change something.

| About to change | Read first |
|---|---|
| a new kind of room, or what a kind is like (`src/rooms/`) | [new-room.md](docs/notes/new-room.md) |
| a room, furniture, anything drawn | [building.md](docs/notes/building.md), and [rooms.md](docs/notes/rooms.md) for what exists |
| the plan of the ship, its map, water, power, lifts, trams, windows | [ship.md](docs/notes/ship.md) |
| anything taken from the owner's other project | [best-of-both.md](docs/notes/best-of-both.md) |
| materials, moss, rust, dirt | [look.md](docs/notes/look.md) |
| lamps, shadows, fog, glass, the dark | [light.md](docs/notes/light.md) |
| a small helper, a sum, a search, chance | [library.md](docs/notes/library.md) |
| shaders, speed, loading, memory | [renderer.md](docs/notes/renderer.md), [SLOW-DEVICES.md](docs/SLOW-DEVICES.md) |
| animals, creatures, robots | [creatures.md](docs/notes/creatures.md) |
| survival, weapons, using things, menus, touch | [play.md](docs/notes/play.md) |
| the computers he can use (`src/computer/`) | [computers.md](docs/notes/computers.md) |
| sound | [sound.md](docs/notes/sound.md) |
| large parts of the code at once | [state-of-the-code.md](docs/notes/state-of-the-code.md) |
| how to test and measure | [testing.md](docs/notes/testing.md) |

How it all fits together: [DESIGN.md](docs/DESIGN.md). How an improvement run goes: [IMPROVE.md](docs/IMPROVE.md). Loose ideas: [IDEAS.md](docs/IDEAS.md).

`src/rooms/` says what every kind of room is like, `src/ship/` builds the ship (in workers), `src/plan/` plans it, `src/game/` is play, `src/computer/` the ship's computers close up, `src/render/` is the picture, `src/looks/` how materials are painted, `src/material-lab/` a clean room for new materials, `src/lib/` is our library (sums, chance, maths, shapes, materials, passes), `tools/` is for testing.

**No build tools, no packages.** The game is plain modern JavaScript that any web server can hand out as it lies there: no `package.json`, no `node_modules`, nothing to install. The tools and tests use Node by itself.

# Decided by the owner

The owner is the person whose game this is. Only they change these. "He" is the player's character.

## Working together
- **Never hold back for backwards compatibility.** Change layouts, seeds and saves freely when the game gets better for it. No migrations: raise `SAVE` in `src/game/save.js` and let old saves start over.
- A finished step is committed and published with `node tools/publish.mjs`. **No workflows on GitHub:** it only hands out static files, and everything before a release happens on our own computer. The owner tests only there, often on a phone. Check that it arrived and give the build number.
- **Gaps in walls and doors, black streaks:** one change at a time, a picture with BEFORE or AFTER written on it, and the owner decides before anything more is changed or published. An obvious fix, such as two surfaces that flicker, is published without asking. If a fix changes something elsewhere, say so and show it.
- Do not go through everything and change models. For jagged edges only broken black lines matter.
- Performance: smarter code, not a worse picture. Test an assumption before making a shader slower.
- Never more than one test at a time on a device, and never on a phone or tablet with another tab open. Do not close the owner's tabs: say how many are open and ask. The tablet may be woken and unlocked whenever it is needed; the phone may not.
- "Do an improvement run" means the way of working in `docs/IMPROVE.md`.
- Code is laid out by a formatter, and every name is one a human can read and understand. No scripts that rename things. The code stays lean: nothing unused, nothing written twice, files and documents short. The rules stand under Habits below.

## The game
- Bleak yet beautiful, mindful, immersive. It should feel like being on a real, planned ship.
- The world must be one you can look at and believe. Ask of everything what it would do in the real world: moss needs damp and something rough, dirt gathers where hands, feet and water go, things stand on something and are the right size. Nothing stays spotless in an overgrown room. Things blend where they meet.
- Variation: light, condition and rooms differ from place to place, from clean to disgusting. Some system in the layout, always with surprises.
- The ship's own tech is white, smooth and modern. What people added is old and worn. Most computers are green, each with its own system. Robots are high tech and peaceful: no jokes, and they never visibly repair the ship.
- Everywhere he can see must be reachable where it looks reachable.
- Light only comes from real lamps. Dark rooms are wanted. No lit fan discs on walls: big fans belong in real ventilation tunnels.
- No day or night, no bells or chimes, no announcements.
- No warning signs about creatures. Eggs, shells and claw marks are the warning. Ordinary signs, plan boards and a map are wanted.
- His map names and colours a room only once he has been there. A copied plan adds outlines only.
- Small insects and spiders are harmless. Cats are never hurt.
- Only bullets leave bullet holes and blood, never the crowbar.
- Death is final. Only the record of lives outlives him, and the best scores on the home computers.
- Everything is generated: no image, model or sound files. The one exception is `posters/`, pictures the owner makes.
- Huge halls of different sizes and purposes (docks for smaller ships, cargo, heavy machinery), and cinemas, shops and diners.
- Water belongs in the lowest parts, which he climbs down into, and something believable keeps it there (watertight doors).
- Windows look out on a realistic deep space: distant stars all but stand still, a few closer ones move.
- Waking from the pod is text only, no camera animation.
- It must run on a phone.

## The story
- He wakes from cryo-sleep long after everybody else and does not know what happened. **Why is unknown.** Do not decide it, and do not hint at an accident or at somebody's decision, until the owner says so.
- Whether he is alone is hinted at and never answered. A hint is never explained.
- The ship carries a settlement that lives its whole life on board, on a journey of several hundred years.

## The screen
- As little on it as possible. Bars show only when they matter. Anything new goes in the menu (`game.menu`).
- Touch: no fire or aim button. With a weapon out, one finger turns and a second one outside the stick fires.

## The ship
- It is planned once, as a whole, the way the owner's other project `procedural-webgpu-voxel-engine` does it. World, map and signs only read that plan.
- **Best of both is the rule:** take what that project does better, keep what is more real here, and make it better on the way where there is need.
- **The ship matches the blueprint.** Where the blueprint is flawed, the blueprint is mended (`src/plan/`), not the ship. No door leads to anything that does not exist, locked or not, and no grille is without a duct.
- Longer, wider and with a few more decks than the 396 m and five decks of that project. Size, seed and what is aboard can be set. What is optional is marked, and a smaller ship does without it. Rooms are no larger than in that project; larger halls are an experiment for later.
- Lookouts lie at the hull and look out into space. Most rooms along the hull have windows, and so do corridors that end there. Space is seen all the way round.
- No sunlight and no hard starlight: this is deep space. No bright, perfect halls or rooms.
- Air tunnels with fans: large ones to walk in, small ones to crawl in between the decks. Spiders live in some of them.
- The grid stays 4 m. Crawlways for robots run in one wall of the main corridors; side corridors have none.
- Robots may mend each other in their own bays. The ship itself they never visibly repair.
- A ship this size can run out, so replicators slowly make more ammunition and other supplies.
- Ladders, map and minimap work as in that project, with our own additions.
- A large ship has some shops and a few kiosks, a small one a single shop and several kiosks. Our kiosks are our own design.
- The colour of a section shows on some things, such as ribs and door frames, always worn.
- No tally marks on the walls.
- Every pod but his own stood open long before he woke. Nobody sleeps in them.

# How the work is done

Habits that have paid off. Change them when something better turns up.

- **Layout of the code:** `dprint fmt` puts it in order by the rules in `dprint.json`. It is a program on this computer (`npm install -g dprint`), not a part of the project: without it everything still works. One thing on each line. Shaders and CSS inside strings are laid out by hand in the same way.
- **Names say what a thing is,** so that somebody who has never seen the file can read it.
  - A whole word: `distance`, not `d`; `loaded` for a loaded room, `site` for what a builder of furniture gets, `geo` for the drawing kit, `dice` for chance, `renderer`, `game`, `world`, `save`.
  - Short is fine only for places and directions (`x`, `y0`, `dz`), `u` and `v` on a surface, counters `i` and `j`, `dt`, and `a`, `b` in a comparison on one line.
  - The same thing has the same name everywhere, and one name never means two things in one file.
  - No name of a type or a number where the meaning is known: `side`, not `value` or `size2`. A wrong name is worse than a short one: if the use changes, change the name.
  - A thing that is stored or handed over by name is renamed in every place at once: search for `.name`, `name:` and `{ name }`, then run `node tools/bench/explore.mjs all`. JavaScript does not complain about a field that is not there.
  - **No script renames things.** One that did broke some 25 things. By hand, one name at a time, knowing what it is.
  - `node tools/short.mjs` stops names that are too short, `node tools/names.mjs` those that are never used.
- **Look in `src/lib/` before writing a helper:** [library.md](docs/notes/library.md) says what is there. When new code has a part others could use (a sum, a search, a way of placing or drawing), put it in the library, use it wherever the same was done by hand, and add it to that page.
- **One file, one subject.** `game.js` and `world.js` only hold things together: what belongs to a subject goes in the file of that subject beside them, as a function that takes `game` or `world`. A room is built step by step in `src/ship/raise/`.
- **Comments** say why, or what a number means. Not what the line already says.
- **Before every push:** `node tools/before-push.mjs`. Git runs the part without the browser by itself and stops the push when something is wrong; switch that on once on a new computer: `git config core.hooksPath tools/hooks`. Never push with `--no-verify`. Run by hand it does all the checks, a share of the rooms that changes every day, and starts the real page; it must end with All good. When only the labs and notes have changed it leaves the game untested by itself: the owner wants no whole rounds for a lab. What each check is for: [testing.md](docs/notes/testing.md). Look at what was changed in the running game, menus too.
- **Before and after a change to the picture:** `node tools/bench/bench.mjs --ref HEAD`. Under half a millisecond is noise.
- Say plainly what was not tested, above all on a phone.
- A build the player can notice gets a line in `src/game/news.js`.
- Commit without touching the git configuration.
- **Notes:** write for somebody who has never seen the project, in short sentences, and explain words that only make sense here. Write down what the code cannot say: why, what fails, what was tried and gained nothing. What a file does stands in the comment at its top. Correct or remove the old note instead of adding a second one. It goes in `docs/notes/`; this file only gets what always applies. Anything measured on a phone or tablet goes in `docs/SLOW-DEVICES.md`, also what gained nothing: the owner wants it for later games too.

## Traps that cost the most time
- What a kind of room is like goes in its file in `src/rooms/`, never in a list of room names somewhere else. Only lifts, shafts, tunnels and trams still stand in such lists, as exceptions.
- No `Math.random`, `setTimeout` or `performance.now` in the game itself: chance comes from `src/lib/chance.js` by name, later moments from `src/lib/clock.js`. `node tools/repeat.mjs` proves that a journey repeats.
- A shader that does not compile draws nothing and says nothing. The test browser prints SHADERS THAT DO NOT COMPILE when it closes.
- Every `slab`, `cyl`, `tube`, `lathe` and `blob` throws the dice once. One more or fewer changes everything that comes after it in the room, and phone and computer must throw equally often.
- `slab` alone stops nobody: anything solid needs `geo.hit`, the call that makes a box he bumps into.
- `World.solid` without a room as its last argument only knows the room he is in and its neighbours.
- `what` of a use, a field on a loaded room (`loaded.name`) and an entry in `PROPS` are shared names: search before taking one.
- The test page (`?test`) has no sound and always starts in the first bay. Anything with sound is tried on the real page.
