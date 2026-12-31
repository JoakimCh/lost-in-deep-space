# What we learned from slow devices

Written to be of use for other games too. Only things that were measured, with how sure we are.

The devices: an old tablet (Lenovo TB310FU, Mali-G52 MC2, 4 GB, Android 13) and a phone (Galaxy A26, Mali, power saving on), against a laptop with an Intel Iris Plus 655. WebGPU in Brave.

## In short
The old tablet went from 13.5 pictures a second to about 34. A good part of that is less than half as many dots (320x444 instead of 496x688); the rest is below. What holds for other games on such devices:
1. **Dots times what each dot costs is nearly everything.** Fewer dots helps at once. Next comes a cheaper surface shader.
2. **Size and memory of the shader count, not only what it does.** On phone chips a dot also pays for code it hardly ever runs, because room is set aside for all numbers held at once. Put rare materials in a shader of their own, use 16-bit numbers where they do, and read noise and textures fewer times.
3. **Work something out in the corners of the triangles** instead of in every dot, whenever it changes slowly (where dirt, rust and moss are).
4. **Smooth edges cost 5 to 8 ms here.** Four samples a dot are said to be almost free on phone chips. Not with this shader on this one.
5. **Triangles come third**: 0.05 to 0.09 ms for a thousand of them. Fewer sides and no bevels, chosen by one number in the shape builder, gave most of it without drawing a model again.
6. **Hiccups are a processor matter**: one job in every picture, never all at once; workers make things; shaders and buffers are ready before they are seen.
7. **Bump maps and texture sizes hardly matter**, though they are what one would turn down first.
8. **Every setting is a dial of its own, and each is measured.** Presets are only a choice of dials. Half of what we had turned down by guess gained nothing.

## Rules for measuring on a tablet or phone
`node tools/phone/phone.mjs duel A B` follows these by itself.

1. **One tab**, nothing else open. The tool refuses otherwise.
2. **The same walk, dice and rooms** every time. Nothing is read from a save.
3. **Throw the first walk away.** It is colder than the rest, and the browser still prepares things.
4. **Take turns in the order A B B A.** With A B A B the second one always runs on a warmer device. Heat costs up to 15% within one series, more than most of what we look for.
5. **Five walks each, at least four.** One and the same build gave between 30 and 36 pictures a second. With fewer walks luck alone gives a "difference" too often.
6. **Ask how often luck would do it.** Deal the walks to two heaps in every possible way. If more than 5% of them differ as much, say "no difference one can be sure of".
7. **For a small change to a shader, do not walk.** Stand still and switch by turns within one page (`shader`), with a control that changes nothing. Whatever the control shows is the error.
8. **Watch three numbers**: the average, how many pictures took over 50 ms, and the longest one.
9. **Rooms and walking apart**: turning round in a loaded room and going where new rooms load have different causes and cures.
10. **Once with everything running** as in the real game (`--live`), once with loading taken out.
11. **When two results disagree, stop and find out why** before measuring more. Repeating a spoiled test only makes it look sure.
12. **Combinations too.** Savings do not add up.
13. Heat and battery go in the log. Leave the charger as it is during a series.
14. A find on one chip is a guess on the next: 16-bit numbers doubled the phone's speed and slowed the laptop down.

## The old tablet
On the Phone preset (496x688) it began with 13.5 pictures a second on the walk. On its own preset (Old phone or tablet, 320x444) single walks give 30 to 38, about 34 on average.

Settings, with only one tab open, each between two runs of the base (28 to 31 pictures a second, about 34 ms):

| What | Costs | How sure |
|---|---|---|
| Sharpness 50% instead of 40% | 7 ms | twice, the other time 9.5 |
| **Smooth edges (4 samples a dot) instead of softened** | 5.5 to 8 ms | three times, and a duel of five walks each: 5.2 ms, and 55 pictures over 50 ms instead of 18; against rough edges 4.6 |
| Shapes simple instead of simplest | 3 ms | twice, the other time 1 |
| Shadows from the flashlight (512) | 2 ms, 2.6 of the processor's | many times |
| 5 lights instead of 3 | nothing | three times |
| Plants 45% instead of 20% | nothing | once; another time 3 |

Within one view, versions switched by turns (corridor, scene 33 ms, "nothing changed" came out at -1.3, so take that off):

| What | Saves |
|---|---|
| Flat colour instead of all shading | 26 of 36 ms: this is where the time goes |
| 3D models (view drawn with almost no dots) | 6 of 25 ms in a corridor (117,000 triangles), 9 of 26 in a kitchen (105,000) |
| No bump mapping | about 3 ms: not worth how flat it looks |
| Textures of half size | about 2 ms |
| Textures of a quarter or an eighth | no more than that |

So: first the number of dots times what each dot costs, then how edges are smoothed, then triangles, and textures and bump maps last.

**Mistakes we made on the way, and would make again:**
- Measuring with a second tab of the game open without knowing it. It changed not only the speed but the *answers*: smooth edges looked free (they cost 5 to 8 ms), sending data looked terribly slow (it is not), and the same setting gave 35 one time and 52 the next. The 52 was never explained and never came back.
- Trusting a result because it was repeated four times, all in the same spoiled setting.
- Turning everything down at once as a guess. Some of it had been lowered for nothing.

**Simpler models without drawing them again:** the builder of the shapes has three levels (`Geo.low`): fewer sides on round things, no bevels. Full to simple halves the triangles, simple to simplest takes another 28%, and in four rooms side by side simplest could not be told from simple. Close up, large round things show corners first (the door of a washing machine). See `models.html`.

## Long stops, and a second tab nobody had noticed
For a while the walk stopped for 0.3 to 1.9 seconds at a time, always where a room was being sent to the graphics chip. The time was spent inside `writeBuffer` and `writeTexture`. Standing still, 384 KB in every picture (typical / worst time of the call):

| | `writeBuffer` | mapped buffer, then a copy |
|---|---|---|
| A second tab with the game open | 16 / 197 ms | 1.1 / 1.7 ms |
| Only one tab | 1.1 / 1.4 ms | 1.8 / 2.6 ms |

With one tab the stops are gone in the old build too (worst picture 93 and 105 ms on the walk, 85 and 106 in the new one). So it was the second tab, as far as we can tell: both share a small space with the browser's graphics process. Our own tool had opened it.

`src/render/carry.js` sends everything over 16 KB through a mapped buffer. With one tab that gains nothing and costs about 0.7 ms in pictures where a room is sent. It stays as an insurance for players who have other heavy tabs open.

**Before measuring anything: one tab, and let the tool check it.** We believed for an hour that we had found something big.

## Hiccups while walking
- They came from the processor, not the graphics chip: everything a new room needs was done in the one picture in which it arrived. The slowest were path-finding for a robot and making the shapes of things lying about.
- The cure is to put such work in a line and do one thing in every picture (`World.soon`). Slowest arrivals on a slowed-down computer: 45, 34 and 32 ms before, about 20 after. On the tablet itself it makes no difference one can measure: five walks each, by turns, one tab, workers running: 33.5 pictures a second and 26 over 50 ms on the way before, 33.0 and 24 after. Single walks of the same build go from 30 to 36, so one or two walks prove nothing.
- **What an ordinary picture costs decides most of the hiccups.** With smooth edges the same walk had 80 to 119 pictures over 50 ms instead of 15 to 54: when an ordinary picture already takes 33 ms there is no room left for anything extra, and the screen then waits for its next turn on top.
- Making a shader or a buffer the moment something is first seen is the other classic. Do it beforehand, with nothing drawn.

## Making the shading cheaper on the tablet
Milliseconds of a whole picture (33 to 36), versions switched by turns, the same shader against itself within 0.7.

**What the parts cost**, each left out alone (corridor / kitchen). They overlap, so do not add them up:

| Part | Corridor | Kitchen |
|---|---|---|
| Everything but a flat colour | 17 | 16 |
| Lamps (5 at once) | 6.3 | 9.5 |
| Dirt and rust | 4.0 | 6.3 |
| Baked textures | 4.4 | nothing |
| Pattern noise | 3.8 | 2.8 |
| Flashlight | 3.6 | 3.3 |
| Moss | 2.8 | 1.8 |
| Bounced light, haze, special materials | nothing | 0 to 1.5 |

**Tried with the same look, and gained nothing:**
- Lamps with everything worked out once before the loop: 1.6 ms *slower*. Numbers held in hand cost more here than working them out again.
- Testing the distance to a lamp before its box, or the other way round.
- The whole light in 16-bit numbers instead of only the surface (the surface already was, and that had been a big gain on the phone).
- Bounced light and flashlight before the lamps, so fewer numbers are in hand while they run (about 1 ms at best, not sure).
- Tables as constants.
- **Taking out code that never runs on this preset** (relief close up, traced reflections): 2 to 6 ms *slower*, five times of five in the corridor. We do not know why. Never assume that less code is faster.
- Drawing everything once instead of depth first, then colour: 1.5 ms slower.
- The dirt pattern not read in the corners of the triangles: within the error.

So once the big wastes are gone, only doing less helps.

**Done less, and hardly to be seen** (`surf: simple`): no thin films of dust and grease, streaks without a pattern of their own, no run-off under rust, moss and rust without a relief, lamps that light things up but make no shine. One by one 1 to 7 ms, all together 6.5 to 7.
On the real walk (`duel`, four or five walks each): 28.0 -> 24.9 ms a picture, 35.7 -> 40.2 pictures a second, luck alone 2%. Late pictures 13 -> 9 a walk, which is not certain (15%). The walk gains less than the standing test, because the processor's share stays the same.

**A trap in measuring:** when the tool waits for the chip after every picture, the chip lowers its clock in between and a cheaper shader can come out dearer. `shader` now sends eight pictures off at once and takes the time until the last is done.

## The processor's side, and whether WASM would help
Tablet, old preset, a picture of 36 ms with the profiler on: 15 ms waiting for the graphics chip, about 8 Three, 3.5 `world.js`, 2 all animals and robots, the rest in small bits. `node tools/phone/phone.mjs profile --map <main-….js.map>` sorts the time by source file (build with `--sourcemap hidden`).

**Animals in a worker: not worth it.** Upper limits, five walks each:

| | ms a picture | luck alone |
|---|---|---|
| Animals and robots switched off entirely | -2.1 | 1% |
| They think as always, but are never drawn | -1.4 | 6% |

So about .7 ms is thinking, and a worker would keep part of that for messages. Letting far ones think in every second picture gained nothing either (.18 to .17 ms on the computer).

**Drawing them was the cost.** A kind was drawn whole as soon as one of it might be in view. Now each animal is tested by itself (`World.inSight`): on the walk 27,200 -> 7,700 triangles of animals a picture on the old preset, 74,000 -> 15,000 on Laptop, no dot different.
On the tablet's walk: 26.1 -> 24.5 ms a picture, but luck alone does that in 17% of cases, so it is likely and not proven. On the computer no difference in time.

**The flashlight's shadow** drew everything in its cone in every room in view, also what the walls round a doorway hide. It now follows the doorways (`World.through`): 30 to 50% fewer triangles in that pass, same shadows.

| Tablet, old preset, five walks each | ms a picture | luck alone |
|---|---|---|
| Soft shadows (512): doorways followed, against everything drawn | 26.6 against 27.6 | 17%, likely but not proven |
| Soft shadows on, against none | 27.0 against 24.3 | 2%, real |

So they still cost about 2.6 ms there (37 instead of 41 pictures a second, and 13 instead of 8 late pictures a walk): the old preset stays without them. On the computer the change gained 0 to .4 ms.

**WASM (Indy) against JavaScript**, in Node on the computer (the test itself is no longer kept here): the function that feels for surfaces (`touch`) takes .60 to .63 of the time, with identical answers, both fully optimized, order swapped every round, six fresh starts. SIMD for the box tests added nothing. But that function is .3 ms of a picture on the tablet, so it would save .1. Building rooms (19 ms each, in workers) is spread thinly: no function over 10%, all shape helpers together a third. WASM pays for something new and heavy that stays inside one function, not here.

## Tricks for 3D models, not tried yet
Thought through, **not measured**. The model page is the place to try them, with the old model beside the new one.

| Trick | Good for | What speaks against it |
|---|---|---|
| **More sides only on large round things** | doors of washing machines, tanks, big pipes | almost nothing: a hundred triangles more cost less than 0.01 ms |
| **A block with painted detail** (a row of books, tins, drawers) | anything in rows, seen from a few metres | flat from the side and close up, so real pieces are needed nearby; books one can take must stay real |
| **Two versions by distance** | whole rooms seen through a door | twice the memory, and a visible jump if they differ too much |
| **Round shape cut out of a square in the shader** | flat discs, holes, grilles, leaves | throwing dots away stops the chip from skipping what is hidden, and the shape must be cut in the depth pass and in shadows too. It saves triangles and costs dots, the wrong way round for this tablet |
| **True round bodies worked out in the shader** | many balls or pipes | the same, and each dot must also write its own depth |
| **One triangle in place of a square** | voxel worlds with millions of small squares | half of the triangle lies outside and must be cut or covered. Here most time goes to dots |

## Making the lowest settings look better for nothing (build 255)

Looking at the same rooms at the lowest and the ordinary preset, one under the other, shows what the low one does badly. At 320 dots across, nearly all of it was the same fault: **details thinner than a dot**. They do not fade, they break up into specks, dotted lines and stairs, and that catches the eye far more than a missing detail does.

- Gaps of a few millimetres between boards: closed.
- Piping on cushions, hair-thin runs on glass: left out, or twice as thick where the line matters (white on red).
- Slats two or three dots wide: half as many, twice as wide. The wavy bands were gone, and so was half their geometry.
- Rings and discs keep at least 14 corners. Fewer read as "octagon" at once; clothes and other uneven shapes may go lower.
- Letters may read a sharper copy of their texture than the chip would choose.

Triangles went down a little (4.13 to 4.11 million in five sections). Tablet, ten walks in the order A B B A: 25.1 ms with it and 24.3 without, by luck alone in 38% of cases, so no difference one can be sure of. That was measured with 1.5% more triangles than the finished version has.

## Thin dark lines (2026-12-27)
- A gap or an unlit edge thinner than a dot does not get fainter with distance, as a line in a texture does: it breaks up into black dashes. Give joints a soft, sloping edge (3 cm at 320 dots across) whose colour is darkened in the corners of the mesh. No cost that could be measured on the old tablet (five walks each, .9 ms apart, luck alone does that in 40% of cases).
- Finding them: turn by a third of a dot at a time and look for dots that go dark, light and dark again (`node tools/phone/phone.mjs shimmer`).
- Two builds with the same shader and .05% more triangles came out 1.6 ms apart, with "1% by luck": small differences between builds are furniture on the way, not speed. Repeat with another pair before believing them.

## Moss, rust and rot by place (build 259)
How damp each spot is, is worked out once per room in the worker and painted into the corners of the finished mesh; the surface shader has nothing more to do. Old tablet, preset Old, build 258 against 259:

- Building the 40 rooms of a damp section, one at a time, two runs each: 69 and 80 ms a room before, 63 and 63 now. Runs of one build differ more than that, so: no difference. On the computer it is 13% more (55 -> 62 ms).
- A walk through a damp corridor with rooms loading on the way as in the real game (`duel ... --live --sec 3,22,2 --steps 1100`, five walks each): 25.9 -> 25.5 ms a picture (luck alone: 64%), 9.8 -> 11.6 pictures over 50 ms a walk out of 1100 (68%). The longest picture of a walk was 61 to 88 ms before, 58 to 104 now: too few to say anything.
- About 30 rooms arrive during such a walk, half of them within .12 to .16 s of being asked for, the slowest after .4 to .5 s, in both builds. The nearest one was still 2.8 m away when it stood there.

## What builds 260 to 303 cost, and getting it back (build 304)
Old tablet, preset Old, the same walk by turns, five walks each (`node tools/phone/phone.mjs rally`):

| | ms a picture | pictures over 50 ms a walk | processor, ms |
|---|---|---|---|
| Build 259 | 24.0 | 5.2 | 13.9 |
| Build 303 | 28.3 | 16.2 | 16.9 |
| Build 304 | 24.9 | 7.4 | 15.5 |

What it was:

- **A lookup that depends on another lookup.** To keep light from the next room off the backs of things by a wall, the place where bounced light is looked up depended on a first lookup. Every dot waited for it. Now all dots look it up at once and only those by a wall do so again; the preset Old makes it dark there instead. Together with the next point, most of the 4 ms.
- **Rare code in a shared shader.** The inside of robot hatches and rat holes was in the shader for screens, signs and lamps. It has its own now. By itself this gained nothing one could be sure of; together with the first point it did.
- **Bounced light** looked for walls in the way also for lamps behind the surface, which give nothing. About 1 ms at most is left in that search.
- **Welding robots** feel for the wall 10 times a second instead of 20 on the presets for old devices.

Things measured by themselves, switched on and off in one spot (`node tools/phone/phone.mjs features`):

| | before | now |
|---|---|---|
| Window glass filling most of the picture (1.1 m away) | 8.8 ms | 6.0 |
| Extinguisher cloud, 25 puffs over each other | 14.7 ms | 7.3 |
| Extinguisher cloud, 8 puffs | 3.2 ms | 2.9 |
| 60 bullet holes in the wall in front | 1.6 ms | 0 to 1.5 |
| Lids of 15 pods | 1.0 ms | 0 to 2 |
| Rat hole or robot hatch, from 60 cm | nothing | nothing |

Glass and clouds take the even light of lamps from the corners of their mesh now. What is left of the glass is the bright spots of lamps (2.5 ms) and the dirt.

**A shot** takes the processor 5 to 15 ms, the first two or three up to 40. Running the search for what was hit 150 times beforehand made shots two and three shorter (30 to 39 -> 17 to 24 ms) and nothing after that, so it is not done. The search itself is .2 to .4 ms, which is also why WASM would not help. Skipping rooms the bullet cannot reach gained nothing.

## The new ship on the old tablet (build 334)
Preset Old (320x444), one tab, on the charger, 15 to 20 degrees. The walk with rooms loading as in the real game (`node tools/phone/phone.mjs route --live --gfx old`), five walks after one that was thrown away:

| | pictures a second | ms a picture | over 50 ms a walk | processor, ms (middle one) |
|---|---|---|---|---|
| Build 334 | 43.6 (40.3 to 45.7) | 23.0 | 5.2 | 13.3 |

It is another ship and so another walk than in the tables above: do not read it as a gain over build 304. Rooms arrive .15 to .18 s after being asked for, the slowest .4, with 3.1 m left to the nearest. The long pictures come when a room arrives (its textures and buffers are sent over), as before.

**Starting**, the real page, from address to playable:

| | s | |
|---|---|---|
| First start of a build | 16.4 | two starts. Planning the ship takes 3.2 s beside the page; the page waits 1.6 s of it |
| Later starts | 15.1 | four starts. The kept plan is read in .2 to .3 s |

About ten of these seconds are one wait: after the first picture has been sent off, for the graphics chip to be done with it (`onSubmittedWorkDone` in `src/main.js`). **It is shaders being made, again at every start, because the browser's store for them is too small for ours.** How that was found (Brave 1.101 on the tablet):

- A recording of the graphics process (Chrome's `Tracing`, categories `gpu`, `gpu.dawn`) shows it making one shader after another the whole time: 9.7 s for drawing, 2.1 s for computing. The two large surface shaders (`uber()` in `src/render/lib.js`, 57 KB of text each) take 2.8 and 2.6 s.
- The text of all 33 pieces is the same from start to start, so the browser could know them again. It finds none, and stores 105 results anew every time.
- On an empty page of the same site the store works: 48 ms instead of 475 on the second load. After one start of the game those shaders are gone from it.
- The game started twice with its largest shaders left out (the picture is broken then, only the time counts):

| Left out | Text left | Second start | Third, after 12 s of running |
|---|---|---|---|
| nothing | 375 KB | 15 s | |
| one of the two large ones | 319 KB | 12.6 s | 12.9 s |
| both | 263 KB | 4.0 to 4.2 s | 9.5 s |

The store is full of finished shaders, not of text: see "What fills the store" below. When they do not fit, nothing is kept that helps: each new one pushes out the one needed next. The last column says that fitting at the start is not enough, for what is made while the game runs pushes them out too (probably the 16 and 32-bit trial, `tryBoth`). How large the store is on the phone or on a computer has not been measured.

**Made side by side instead (after build 334).** `R.together` in `src/render/renderer.js` asks for the surface shaders with `createRenderPipelineAsync`, waits for all, and draws the first picture again. Both versions served from the computer over adb, by turns, seconds from address to playable:

| | starts | average | |
|---|---|---|---|
| One after the other | 5 | 16.0 | 13.8 to 18.3 |
| Side by side | 8 | 11.5 | 9.9 to 13.2 |

The long wait goes from about 10 s to between 3.5 and 5.6. It cannot go below the slowest shader, 2.8 s by itself and up to 5.6 beside the others. With the two large shaders left out, so that the rest fits in the store, later starts are as quick either way (4.1 to 4.3 s): this browser keeps those made in the background too. Not measured on the phone or a computer.

**What fills the store (30 December 2026, build 335).** It was first believed that the length of the text decides, about 260 KB. That was wrong. Tried on the tablet with builds served over adb, 16-bit; seconds from "Waking the ship" to playable, which is nearly all shaders being made (another 5 to 7 s go before it):

| | text at the start | starts | seconds |
|---|---|---|---|
| As it is | 475 KB | 11 | 6.3 (4.2 to 8.1) |
| Text halved: comments and every function nobody calls taken out | 243 KB | 11 | 6.3 (3.7 to 7.8) |
| As it is, measured again beside the next | 475 KB | 6 | 7.0 (5.4 to 8.2) |
| Halved, and the two large shaders made the same text | 240 KB | 6 | 6.5 (5.5 to 8.1) |
| One of the two large ones replaced by a flat colour | 504 KB | 3 | 3.7 |
| The same with halved text | 261 KB | 3 | 3.5 |
| Both replaced, once they are in the store | 532 KB | 3 | .6 to .7 |
| Both replaced and 180 KB of unused text added | 713 KB | 3 | .6 to .8 |

- Shorter text gains nothing: the browser throws out what is unused before it makes the shader, and then keeps the result.
- The same text used in two pipelines (a pipeline is a shader for the corners and one for the dots, made together) is made twice.
- **What counts is how many large pipelines there are.** Each costs about 3 s at every start and room in the store. So no more versions of the large shader at the start.
- The first of the two is for things that stand still. The second is for animals and is made behind the loading screen on purpose (`many` in `src/render/renderer.js`). Making it after the start menu is up should save about 3 s. Not tried.
- The flashlight's code left out while the lamp is off: 1.4 ms less of 28 in the long corridor, against .4 for the same shader compared with itself (24 rounds, 320x444). About 1 ms, for one more large pipeline.

Single rooms, standing still, time of the graphics chip with a wait after every picture (dearer than while playing): long corridor 46 ms, nest 40, flooded room 37, replicator 32 (flashlight off), pump room 25.

## Without Three.js (build 336)

Our own drawing (`src/lib/`, `src/render/picture.js`) against build 335 with Three.js, both served from the computer over adb, by turns. Old tablet, 31 December 2026.

| | 335, Three.js | 336, our own |
|---|---|---|
| Seconds from address to playable, three starts each | 13.6, 13.7, 14.3 | 9.5, 9.8, 9.3 |
| The fixed walk, preset Low, four walks each: ms a picture | 61.5 | 60.3 |
| Processor, ms a picture | 23.8 | 22.3 |

- **The start got faster because of when shaders are made, not because of less code.** All of them are asked for as the first thing, and are made while the surfaces are being baked. Before, they came when that was done.
- **The walk gained less than hoped.** The graphics chip sets the pace there. Drawing, with the browser's part of it, is about 8 of the 29 ms the profiler counts (it slows things down itself). `src/game/world.js` alone is another 8: which rooms and triangles can be seen, and which lamps matter. That is the next place to look.
- **A trap:** while the graphics process is busy making shaders it collects nothing, and a page that goes on sending data runs out of shared memory. `createBuffer` with `mappedAtCreation` then throws `RangeError ... too large for the implementation`. It happened once in the test page, which did not wait for the shaders. Now it waits, and both places that open such buffers fall back to the plain way (`openBuffer` in `src/lib/gpu.js`). Not seen in the ten walks after that.

## Was there still something of Three.js in how we draw? (build 339)

Old tablet, preset Low, 31 December 2026. Milliseconds of the processor for one picture, standing still, build 338 and 339 served from the computer:

| | corridor | atrium |
|---|---|---|
| picking the triangles in view (`src/game/inview.js`) | 3.5 -> 2.4 | 4.1 -> 3.0 |
| where everything stands (`Thing.updateMatrixWorld`) | 1.5 -> .7 | 1.7 -> .7 |

- **Do not work out what nobody sees.** Three.js asks every thing in the scene in every picture whether it has moved. Now what is out of sight is left alone and catches up when it is seen again.
- **A small box need only be held against the edges that its large box crosses**: mostly one of five.
- **It does not give more pictures a second there.** On the walk the processor waits 54 of 70 ms for the graphics chip. It saves battery and heat, and helps where the processor is the slower half. On the computer: nothing one can measure.
- Gained nothing: skipping the lamps of rooms far away; merging the runs of triangles in one go instead of one by one (faster on the computer only).
- Not tried: one list with everything for each corner instead of five. Setting the lists takes about .4 ms a picture on the tablet, so there is little to win, and the depth pass wants the places by themselves.

## Would shut doors help? (build 339, not built)

The owner's idea: doors that shut by themselves, more of them in the corridors. Old tablet, Low, 31 December 2026. The same view by turns with every door open and every door shut, four times each, milliseconds for a whole picture flat out:

| | all open | all shut | in view |
|---|---|---|---|
| long corridor | 98 | 89 | 14 -> 5 rooms, 461 000 -> 162 000 triangles |
| atrium | 97 | 92 | 11 -> 7 rooms |
| lounge, facing its door | 66 | 63 | 2 -> 1 rooms |

- **5 to 10 % at the very most.** In the game about four doors in five start shut already, so it is less. The time goes into colouring dots, and a shut door has as many dots as the room behind it.
- What it could really save is loading (a room takes about a quarter of a second, at worst .6) and memory. Not measured.

## Taken over from ChatGPT's copy (build 306)
ChatGPT worked on a copy of build 305. These numbers are its own, from the same tablet on the preset Old; they have not been measured again:

| | before | after |
|---|---|---|
| An explosion and an electric arc at once | 52.5 ms | 35.7 ms |
| Walking across the bridge | 29.8 ms | 24.2 ms |
| The ordinary walk, its whole version | 37.3 pictures a second | 36.9, chance |
| Standing in a corridor, its whole version | 32.5 ms | 33.7 ms, cause not found |

- A light that only fades must stay the same object from picture to picture. `Shade` knows lamps by the object, so a new one each time had its shadows worked out again every time.
- The distance is mixed from two paintings. When only one counts, the other must not be read: it costs time and may be half made.
- Graphics, Edges, Calm: 17% fewer blinking dots in the corridor and 26% at the pool, no faster.
- Graphics, Finished picture, Dot for dot: 0 to .5 ms on the computer, rougher slanting lines. Not measured on the tablet.

## The phone, and 16-bit numbers (builds 243 to 245)

Galaxy A26, preset Phone at full size (476x800), power saving on, looking down a long corridor. It began at 15 pictures a second, 71 to 75 ms for the scene and 15 ms for the processor.

What each part cost, left out alone. They overlap, so do not add them up:

| Part | Before | After the 16-bit numbers |
|---|---|---|
| Everything but a flat colour | about 60 ms | 35 ms |
| Pattern noise | 48 | 19 |
| Special materials (mirrors, screens, water) | 29 | 22 |
| Dirt and rust | 26 | 12 |
| Moss | 20 | 12 |
| Lamps | 15 | 8 |
| Bounced light | 14 | nothing |
| Reflections | 12 | not measured |
| Flashlight | 12 | 7 |
| Baked textures | 11 | nothing |
| Haze | 4 | 2 |

- **What helped:** 16-bit numbers for dirt, rust and moss alone gave 28 to 32 ms, with no difference to be seen. After that, special materials got a shader of their own, and the pattern noise was read fewer times.
- **Why:** on this chip the cost follows how many numbers the shader must hold at once, also in code that hardly ever runs. The laptop's chip does not behave like that.
- **Where it ended:** 28 to 35 pictures a second in the corridor from the last step alone. The kitchen went from 36 to 18 ms (not quite the same view) and the garden from 27 to 16.
- **On the computer** the last step saved 0 to 1.5 ms.
- **Nothing gained:** tables as constants, and reading the noise more coarsely.

**A second, upside-down picture for wet floors** (tablet, 30 December 2026, Medium, 640 x 888). Only the least it could cost was measured: the scene once more from below the floor, a third as wide and high, with the flashlight's plain depth shader, no colours. About 8 ms in a long corridor (320 000 triangles) and 4 ms in a great hall (116 000). The rounds differ a lot (3 to 24 ms, and two in the hall came out below zero), so take it as several milliseconds and no more exact than that. Colours would come on top. Not built.
