# Testing and measuring

The tools, the traps, and how to believe a number.

## Checks without a browser

- `node tools/names.mjs` a second. `node tools/dice.mjs` and `node tools/reach.mjs low` about a minute each, and they can run side by side. What they check is in [building.md](building.md). `node tools/floor.mjs <room>` draws a floor plan, `node tools/bare.mjs` lists empty walls.
- `node tools/names.mjs` (a second) lists names that are used but defined nowhere in their file. The build does not notice a forgotten import: that kept the bag shut in builds 199 and 200. Run it before every push, and open what was changed on the real page, menus too.

## Pictures and tests in the browser

- `npm run check`: does the real page start, with sound, and does every page of the menu open? Run it before every push.
- `npm run scene -- scene.js --ref HEAD`: sets up one scene from a small script and writes BEFORE and AFTER on the pictures. What the script may use stands at the top of `tools/bench/scene.mjs`.
- Browser tests are headless. Without a window Brave turns the graphics chip off unless it gets `--enable-gpu`; `browser.mjs` prints what it really draws with and stops if that is software. Same times as in a window, within half a millisecond.
- When testing pictures, set `g.fade = g.fadeTo = 0` and let 8+ frames run after a jump.
- `?test` gives `G.find(kind, [section])` to find a room to jump to.
- A test page (`?test`, models.html) neither reads nor writes a save (`game.trial`).
- `?test` always wakes in the first bay, and his own bay is furnished differently: to see another one as he does, `start` in `fresh()` must be set before the workers start.
- Test pictures: the flashlight follows him with a delay. Let 45 frames run after moving him, or the light is still somewhere else.
- In test snippets `D.uses` and `D.parts` positions are relative to the room: add `D.org`.
- Survey pictures are small: look close up before deciding that something is wrong (the cubicles had doors all along). `ONCE` in rooms.js lists wall pieces that come one to a room.
- The survey starts with half-closed eyes and lets them settle: a room that is burnt out in an older survey picture may be fine.
- `HERE x y z look yaw pitch room id ship name tier doors key=1`: the place line in Show lights and in the test panel (`spotOf`, `toSpot` in lightinfo.js). When the owner sends one, stand there with `toSpot(g, line)` before guessing. `o.std` is how a door stood before anybody touched it.
- Test panel, Show lights: `src/game/lightinfo.js` outlines every light with why it is on or off, the budget and the latest changes. It only reads what `collectLamps` (`World.budget`), `inView` and `Shade` decided; a new rule there needs its reason in `state`.
- Settings, Test panel, "Show frame times" shows what a real phone does. The test browser here cannot measure that.
- **Model page** `models.html` (`src/models.js`; owner's wish): one model in two versions side by side in a real room, and what 30 of each cost on that device against the empty room. Everything in `PROPS` is there by itself. Before redrawing a model, keep the old one in `src/ship/before.js` and it can be chosen there. `room.show` in `furnish` empties the room. A piece may only use what `c` gives it (`who`, `g`, `r`, ...).
- `npm run shots` takes the README's pictures again (docs/pictures, never used by the game).
- The survey, bench and shots tools switch walkers off, or one of them ends up in the picture.

## Measuring on this computer

- **Measure before and after every change to the picture:** `npm run bench -- --ref HEAD` (tools/bench, about a minute) gives graphics time per room, a walk, and how much the pictures differ. It runs in Brave without a window (`--window` shows one), so the owner can go on working; never run two at once. Room times are steady, the walk is not.
- The bench differs by up to half a millisecond when a build is compared with itself. Repeat three times before believing less than that.
- To measure something small, switch between old and new every four frames in the same page and compare medians. Two page loads differ by 1-2 ms by themselves.
- Timing a function by wrapping it in a test with pauses gives far too high numbers (2.3 ms for .5): the processor slows down in between. Compare old and new in the same run.
- The Intel chip's clock moves a room by up to 5 ms between two runs of the same build (utility: 13.0 to 18.7). When all passes grow together it is the clock.
- `Low` is measured while the graphics chip clocks itself down, so single results there vary by 1-2 ms: repeat in alternating order before believing them. The washroom's picture differs by up to 9 between two runs of the same build.
- Slow frames in the bench's walk: drawing one shape more or fewer shifts the dice, so the test ship's starting room can come out furnished differently and cost up to 3 ms more or less. Look at both starting rooms before blaming a change. The welders feel for the wall (`touch`) only every .05 s on the way and every .5 s standing: doing it every picture cost milliseconds.
- Bench pictures on Low can differ by 90 in one spot: look first, it is usually a robot hatch that happens to be open.
- The bounced light settles a little differently every run: the lookout and the pool can differ by 3 on average between two runs of the same build.
- Walks in the bench and in hitch tests end up in different places every time, so what they load differs: to compare loading, send the same rooms again and again by turns, standing still.
- Finding hitches: slow the processor four times (`Emulation.setCPUThrottlingRate`) to imitate a phone, time the parts of every picture, and look at the longest ones. Averages hide them.
- **The fixed walk** (`tools/bench/route.mjs`, `walk.js`): the same steps, dice and rooms every time; `print` is its fingerprint. It reports turning round in loaded rooms and being on the way separately. Used by `npm run bench` and `npm run phone -- route` (`--live`: without waiting for the workers, as in the real game), `hitches`, `profile` and `versus "sharp:50;edge:on" --gfx old`. On the tablet the fingerprint now and then differs by itself; not found out why.
- A long game does not get slower: lists, save (1 KB) and time per system stayed level through 18 minutes of game time in one place (`npm run leak` does the travelling). In the test browser sound is suspended unless the page gets a real click (`Input.dispatchMouseEvent`); the time `audio.update` takes then grows by itself and means nothing.

## Phone and tablet

- **Phone and tablet: never measure with another tab open** (owner, 2026-12-27). `phone.mjs` reuses the game's tab at any address and refuses when there is another. The second tab it used to open spoiled a day's numbers.
- Measuring on a real phone: `npm run phone` (tools/phone; `npm run phone -- help` lists them). It drives the game's one tab in Brave over adb: `passes`, `walk` (length of a corridor), `shader` (versions of the surface shader from `edits.js`, swapped in just before drawing and measured by turns with today's), `look` (pictures of each), `compile`. Add a version to a set in `edits.js` before changing `lib.js`. Every set has a control that changes nothing: it must come out near 0.
- The phone's link uses port 9444, never 9333: that is the computer's test browser, and with the link open there a computer test once drove a tab on the phone. `browser.mjs` now refuses when something else answers.
- `npm run phone` stops with a message when the phone is dark or locked; it never unlocks it. The first round of a run often lies, also for the control: use 4 rounds. A test set must not name anything `G`: that is the game.
- Is there a difference on the tablet? `npm run phone -- duel "edge:on" "" --gfx old` (or two addresses, for two builds): five walks each in the order A B B A, the first thrown away, and it says itself whether luck could have done it. The rules behind it stand in `docs/SLOW-DEVICES.md`. Never believe one or two walks.
- `npm run phone -- hitches`: a walk of 30 seconds in the real game (press start first) that lists the slow pictures with what took the time in each. With more than one device on adb, add `--serial` (`adb devices`).
- `npm run phone -- tour room,room [--views 3]` photographs rooms on the device into `.bench/tour`. A room needs about 40 pictures after a jump before it is there: earlier it is black, which is not a fault.
- `npm run phone -- shimmer room,room`: turns by a third of a dot and marks what blinks (red) and dark lines that come and go (blue), with the worst spots blown up. **Only broken black streaks bother the owner** (2026-12-27); shimmer in moss and dirt does not, and models are not to be redrawn for it. The count is a pointer to places, not a verdict: lamps and torn walls move it more than a fix does.
- `npm run phone -- loads 3,22,2 [address address]` times the worker room by room on the device, and `--sec 3,22,2` takes the walk of `route`, `duel`, `hitches` and the others through another section (3,22,2 is damp, with leaks and a steam jet; the ordinary walk is dry). Every walk also reports `load`: rooms that arrived, ms from asking to standing there (half, 95%, longest), and how near he was to the nearest one by then.
