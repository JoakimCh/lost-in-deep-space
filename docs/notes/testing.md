# Testing and measuring

## Before every push

`node tools/publish.mjs` publishes a commit, and runs these checks first.

`node tools/before-push.mjs` runs everything that has to be right, and must end with All good. With `quick` after it, it leaves out the browser. When only the labs and notes have changed (`LABS` in that file), it checks the code and starts the labs (`tools/bench/labs.mjs`), and nothing of the game. The checks one by one:

| Command | Checks | Time |
|---|---|---|
| `dprint check` | the layout of the code. `dprint fmt` puts it right | 1 s |
| `node tools/short.mjs` | no names of one or two letters that say nothing | 5 s |
| `node tools/names.mjs` | names used where they are not known, made and never used, defined twice, or hiding the game or the world, and imports the other file does not have | 1 s |
| `node tools/fields.mjs` | nothing new is read that nobody gives (`use.normal`, where a use has a `number`). Compares with the last push and goes by names, so it catches most such mistakes and not all: 17 of 20 that were tried. What is right all the same: `node tools/fields.mjs fine use.normal` | 3 s |
| `node tools/dice.mjs 0` | rooms are the same on phone and computer: every ninth room, 0 to 8 says which. Must say 0 differ | about a minute |
| `node tools/rooms.mjs` | the files of the rooms are in order: spelling, furniture, sizes. With a name after it: where that room lies. Must say 0 wrong | a second |
| `node tools/same.mjs keep`, then `node tools/same.mjs` | a rewrite that should change nothing: remembers every ninth room as it is, and compares afterwards. A number from 0 to 8 says which. Must say 0 differ | 25 seconds |
| `node tools/repeat.mjs 200` | the same steps give the same journey: three runs of the walk, the last one held up at random. Animals, robots, save, lamps and pictures must agree | half a minute |
| `node tools/plan.mjs` | the plan, 40 ships of all sizes: every room reachable, nothing missing. Must say All ships are fine | ten seconds |
| `node tools/reach.mjs 0 low` | everything can be reached, every ninth room in the same way. Must list nothing | about a minute |
| `node tools/waste.mjs 0` | what is built and thrown away again: whole rooms, and pieces that found no place (under half a percent, so nothing to win there). `all` for every room, `--seed 3` for another ship. Must say 0 wrong | a minute |
| `node tools/loose.mjs 0` | does everything he can pick up lie on something? Until build 359 some 300 finds hung in the air. `all` for every room. Must say 0 wrong | a minute |
| `node tools/bench/start.mjs` | how long a start takes, and how long it waits for the ship to be planned | half a minute |
| `node tools/ways.mjs`, `node tools/fit.mjs` | the ship is the one on the blueprint; nothing stands without the pipe, drain or air it needs | a minute |
| `node tools/bench/check.mjs` | the real page starts with sound, every menu page opens, and his save is taken up again | under a minute |
| `node tools/bench/explore.mjs` | goes to a sixth of the rooms, uses everything there, presses the buttons, fires and strikes. `all` for every room: after a change to names or to anything stored | 40 seconds, `all` 5 minutes |

Those that need no browser can run at the same time. `far` or `more` instead of `low` checks other sections.

## Looking at the game

| Command | For |
|---|---|
| `node tools/bench/scene.mjs scene.js --ref HEAD` | one scene, photographed before and after. What the script may use stands at the top of `tools/bench/scene.mjs` |
| `node tools/bench/survey.mjs` | many rooms, small. Look close up before deciding that something is wrong |
| `node tools/bench/fight.mjs` | surfaces that flicker because they lie too close together: he turns by a third of a dot, and it names the lines of code that drew what jumps. `--rooms mess,lab`, `--part 0` to `5` for a share of all kinds, `--here 'HERE ...'` for a place the owner sent. A few dozen dots are nothing. A picture that has just been loaded can count as one jump: run it again |
| `node tools/bench/computers.mjs` | the computers close up: random keys on a hundred of them, and a picture of every kind. `--size 412x800` as on a phone |
| `node tools/bench/shots.mjs` | the pictures in the README |
| `node tools/floor.mjs <room>` | a floor plan |
| `node tools/bare.mjs` | walls with nothing on them. It also counts walls with windows |
| `node tools/dice.mjs find quarters pegs` | rooms of a kind that hold a certain thing |
| `models.html` | one model in two versions, and its cost |
| `texture-lab.html` | every material and its variations in a furnished room, a switch between the present way of painting and a proposal, and what each costs. See [look.md](look.md#the-texture-lab) |

Tests run in Brave, Chrome or Chromium without a window. Add `--window` to see it. The tool stops if the browser draws without the real graphics chip. **Never run two at once.**

## The test page

`?test` gives `G`, with `G.find(kind, [section])` to find a room. It never touches a save. Mind these:

- It has no sound. Anything with sound must be tried on the real page, after a real click.
- It always starts in the first bay.
- After loading, wait a second and a half before the first jump, and check that it arrived: the jump can fail silently.
- After a jump, set `game.fade = game.fadeTo = 0` and let at least 8 pictures pass. The flashlight needs 45 to catch up.
- The `uses` and `parts` of a loaded room hold positions relative to the room. Add its `origin`.
- Switch off the walkers, or one ends up in the picture. The tools do.

**A place sent by the owner** looks like `HERE x y z look yaw pitch ...`. It comes from the test panel. Stand there with `toSpot(game, line)` from `src/game/lightinfo.js` before guessing.

**The test panel** (Settings, and the start menu) jumps to any kind of room, changes how much there is of things, and shows frame times and lights. New room types appear in it by themselves.

## Measuring on the computer

`node tools/bench/bench.mjs --ref HEAD` compares with an earlier version: graphics time in some rooms, a walk, and how much the pictures differ. It takes about a minute. Use it before and after every change to the picture.

`node tools/bench/duel.mjs --ref HEAD` answers a harder question: is one version really faster, or was it luck? It runs both four times by turns (A B B A) and works out how often chance alone would give the difference. `--a medium --b medium,surf:0` compares two sets of settings instead. Use it when `bench` shows less than a millisecond. The same room varied by 2 ms from run to run on the PC, so a single run says little. First answer, 30 December 2026: the fine detail close up (`surf`) costs nothing that can be measured on the PC in a corridor and a kitchen.

`node tools/bench/versus.mjs --dir <the voxel engine>` times our renderer against that of the owner's other project: see [best-of-both.md](best-of-both.md#the-duel).

How far to trust it:

- The same build against itself differs by up to half a millisecond. Repeat three times before believing less.
- The chip changes its speed. If everything grows together, it is that. A room can move 5 ms between runs.
- Low varies the most, 1 to 2 ms.
- Pictures can differ a lot in one spot because a robot hatch happened to be open. Look before worrying.
- One shape more or fewer can furnish the starting room differently and change the time of the walk.
- **For something small,** switch between old and new every four frames in the same page, and compare medians.
- Wrapping a function in a timer, with pauses in between, gives far too high numbers.
- **To find stops,** slow the processor four times and look at the longest pictures. Averages hide them.

`node tools/bench/leak.mjs` checks memory over a long journey.

## Measuring on a phone or tablet

`node tools/phone/phone.mjs <what>` drives the game over adb on a device connected to the computer. The commands are described at the top of `tools/phone/phone.mjs`.

| What | For |
|---|---|
| `passes` | where the graphics time goes |
| `walk`, `route` | the length of a corridor, or the same walk every time |
| `duel "edge:on" ""` | is there really a difference? Five walks each, and it works out whether it could be luck |
| `rally "a;b;c"` | several builds (addresses) or settings on the same walk by turns: which of several changes costs what |
| `features glass,cloud` | what single things cost close up: `glass`, `pods`, `cloud`, `holes`, `hatch`, `shot`; `blast` and `bridge` only give a time, for comparing builds. A new effect gets a test of its own in `tools/phone/features.js` |
| `lab A B` | two builds (addresses) by turns in the standard views of the texture lab. For changes to how surfaces are painted: no walk, so little luck |
| `eval file.js` | a piece of code in the page that is open there. With `wall-lab.html` open (`window.wallLab`): materials, wear and changed shaders timed on a bare wall in seconds, see [look.md](look.md) |
| `try file.js` | runs a piece of code of your own in a fresh test page |
| `shader`, `look`, `compile` | versions of the surface shader from `tools/phone/edits.js` |
| `hitches` | the slowest pictures of a walk, and why |
| `loads 3,22,2` | how long rooms take to build |
| `tour room,room` | photographs |
| `shimmer room,room` | what blinks when he turns a little |

Rules:

- **No other tab may be open.** The tool refuses. Do not close the owner's tabs: ask.
- Never unlock the phone. The tablet may be: `adb shell input keyevent KEYCODE_WAKEUP`, then `adb shell wm dismiss-keyguard`. Its screen goes dark after five minutes, so send the first one now and then during a long test. The tool stops with a message when a device is dark or locked.
- With more than one device connected, add `--serial`.
- It uses the published page, so publish first. The browser may keep the old one for ten minutes.
- To compare two versions of the surface shader, compare two builds. Swapping shaders within one page gave 4.6 ms once and 1.5 the next time for the same change.
- `check` and `scene` run on the computer, but `node tools/wgsl.mjs` uses the phone or tablet: never while something is being measured there.
- The first round often lies. Never believe one or two walks.
- For `shimmer`: only broken black lines matter to the owner. Moss and dirt that shimmer do not.
- Write the result in [SLOW-DEVICES.md](../SLOW-DEVICES.md), also when nothing was gained.

Comparing with build 343 or older (`--ref`) does not work: nearly every name in the code changed after it, and the tools look things up by name. Check out the old version as a whole, with its own tools, and compare by hand.

## The same journey every time

All chance comes from `src/lib/chance.js`, and everything that happens later in the game from `src/lib/clock.js`. `Math.random`, `setTimeout` and `performance.now` have no place in the game itself, only in the page round it (menus, fingers, loading). `repeat.mjs` names what differs first if one slips in.

- **The ship:** `diceFor`, `chanceOf`, `numberOf`, by name and place. Always the same for one ship.
- **While playing:** `luckOf('rats')`, dice that go on from throw to throw, one set for each kind of thing. A creature gets its own with `luck.split()`, so one rat more does not change the others. `seedPlay` says which journey it is.
- **The picture** may differ by one step of 255 in one pixel of a thousand. That is the graphics chip rounding, not chance.

The test walk repeats because every step is a thirtieth of a second. In real play a step is as long as the picture took (never more than a twentieth of a second: below 20 pictures a second the game slows down instead of skipping). The odds stay the same, since chances that come up in every picture are scaled by time, but the order of things does not.

**Still missing for several players:** steps of a fixed length, apart from the drawing; creatures that live round every player and not round one (they are made and removed by distance to him, and by what he sees); and the same rooms loaded in the same order.
