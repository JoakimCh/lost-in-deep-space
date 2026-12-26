# Ideas

Loose suggestions, not plans. Nothing here is decided. Do not build one until the owner asks for it.

## Bigger ideas
- **A distant signal.** An old radio in the starting section picks up a faint repeating tone that gets clearer as you get closer. Following it takes days, across districts, by tram, ladder and plan board. What is there raises a new question instead of answering one.
- **A home you build up** (first version built: sleep twice in a cabin). Pick any room, clean it, get light and heat working, grow food, hang up things you have found. A warm, lit place to come back to.
- **A cat that chooses you** (built: `src/game/cats.js`). Feed the same cat a few times and it follows you. It stares at doors with something behind them, hunts rats, sleeps on your bunk.

## From the owner, wanted but not designed yet
- **Teleporters** (built: transfer plates, `padsIn` in plan.js) throughout the ship: jump to a random place (perhaps with a wait before the next jump) or to one visited before. Fast travel, and a push towards new places.
- **More room types** (built: odd.js, data halls): labs, large retro server rooms, cosy rooms, weird technical rooms with hatches leading on into specialised, stranger ones.
- **Kitchens and freezer rooms** (built: `src/ship/food.js`). A freezer sits next to its kitchen where it can; seven in ten are still cold.
- **Dock, cargo bays, machine works, cinema, arcade, diner, hull windows** (built: `giant.js`, `town.js`, `nearStars`). The crane in a cargo bay can be worked (`src/game/crane.js`). Still open: halls bigger than one section.
- **Terminals** (built: camera, find, doors) with different things on their screens, some able to operate equipment.
- **Seeds and options** (built: the test panel, `src/game/dev.js`), perhaps only during development, to try out what is fun.

## More to discover
- **Lives in the rooms** (built: `src/game/lives.js`). Follow one crew member through cabin, workplace, notes and locker. Personal stories only, nothing about why he was left asleep.
- **Spacewalks.** (The owner likes this, but not for now.) Suit up at an airlock and cross the hull to sections that cannot be reached from inside. Near silence, breathing, stars.
- **Zero-gravity sections.** Float through rooms of drifting objects and water drops. *(Built: the flying hall.)*
- **The great garden** (built: `arbor` in giant.js). A rare, huge, overgrown hall with its own rain. Somewhere beautiful to rest.

## Atmosphere
- **Music you find** (built: `src/game/tapes.js`). Tapes and a small player, with quiet generated music.
- **A sketchbook** (built: `src/game/sketch.js`). Sit down at a view and he draws it, so you collect the places you have been.
- **Sound as a guide** (built: `src/game/hear.js`). Knocking pipes, distant machinery and dripping water that lead to things.

## Better left out
- Crafting trees, experience points, lots more enemies. They would make a quiet game busy.
- Baked light for small glows (owner asked, 2026-12-26): work out once per room how much plants, small screens and indicator lamps light walls and air, in a coarse grid the fog can read too. Real lamps stay for ceilings, the flashlight and whatever moves, flickers or casts shadows. Not tried: measure the gain first.
