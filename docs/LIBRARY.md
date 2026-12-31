# A library of our own

Begun on 30 December 2026. **Done, in build 336: the half that draws.** Three.js is gone, and `src/lib/` has taken its place: what is in it and how to use it stands in [renderer.md](notes/renderer.md#our-own-library). **Not begun: the half that builds and plays** (`shape.js`, `play.js`, `page.js`, `parts.js` below), apart from the small sums, places, searches and ways round furniture, which came on 31 December 2026: [library.md](notes/library.md) says what there is.

## What it is for

**One standard way of doing each thing, so the game is steadier.** The owner's goal. Now many files solve the same small problem anew, each a little differently, and a mistake mended in one stays in the others. Fewer letters are a bonus.

- **One way for each job.** Going somewhere and drawing, own dice, finding the nearest thing, putting a mesh in the scene and taking it out again: each is written once, tested once, mended once.
- **The old way goes at the same time.** A helper only counts as done when no file does it by hand any more. Two ways side by side are worse than one bad one.
- **A check keeps it so.** `node tools/standard.mjs`, run before every push, lists code that does by hand what the library does: a bare `g.push()`, dice swapped by hand, `scene.add` outside the library, a second `pick` or `ease`. It must list nothing. What has good reason to differ says why in a comment.
- **The library has tests of its own**, small and quick, for what everything else leans on: the way back after `at`, the dice after `loose`, nothing left in the scene when a room goes.

## What our code is made of

3.3 million letters. Measured, not guessed:

| | letters | |
|---|---|---|
| What people read (news, notes, thoughts) and other long texts | 400 000 | content |
| Comments | 268 000 | they explain why, keep |
| Numbers (sizes, places, colours) | 389 000 | this *is* the furniture |
| Rooms and furniture, `src/ship/`, all of it | 1 671 000 | half of the code |
| The game, `src/game/`, all of it | 1 221 000 | |

The rows overlap. The code is large because the ship is full of different things, not mainly because it repeats itself.

## What can be saved

| Helper | Saves |
|---|---|
| `sin`, `max`, `hypot` without `Math.` in front | 25 000 |
| `times(n, i => ...)` for counting loops | 15 000 |
| One shared list of finishes (167 different ones now, under 52 names) | 10 000 |
| `both(s => ...)` for left and right | 5 000 |
| `at(x, y, z, turn, () => ...)` for go there, draw, come back | 5 000 |
| Greys and shades by name | 5 000 |
| **Together** | **65 000, or 2%** |

Tried on a whole file: `lockers.js` came out 3% shorter, and the 342 rooms compared were built exactly as before.

Larger blocks do more, but in fewer places. `update` in `replicator.js` went from 1573 letters to 848 on paper (written, not run). Finding, placing and making meshes is about 35 000 letters in all of `src/game/`.

**A fair guess for everything together is 3 to 5%.** A library will not make this code small. It can make it clear, safe and quick to add to, and that is the reason to do it.

## What really makes it hard to read

Lines were far too full, and a few functions did too much. **Cured on 31 December 2026:** a formatter breaks the lines, and the largest files are cut by subject: building a room (`src/ship/raise/`), the furniture, the planner, `game.js` and `world.js`. It gave more lines, not fewer letters.

## What the library does

Small files, each with one job. Those marked *done* are in `src/lib/`. Something goes in when a second file needs it, or plainly will.

| File | What it does | Instead of |
|---|---|---|
| `maths.js`, `numbers.js`, `vectors.js`, *done but for follow* | sin, max, clamp, ease, follow (come nearer smoothly), wrap an angle, vectors, turns, pick by chance | the same few lines written anew: smooth steps in 7 places, picking in 10, 82 kinds of "follow smoothly", 111 flat distances |
| `shape.js` | `Geo` as it is, with `at`, `both`, `times`, `loose` (own dice, nothing to bump into) and the named finishes | 831 pairs of push and pop, 790 times solid off and on, a dozen copies of `own` and `quiet` |
| `things.js`, `geometry.js`, `material.js`, `gpu.js`, *done* | meshes, groups, many of one kind, materials, passes, all straight on WebGPU | Three.js and our six changes to its insides. Still to do: 38 places subtract the camera by hand |
| `play.js` | the nearest thing of a kind, what comes and goes with a room and cleans up after itself, small props | 60 times in and out of the scene, 23 hooks on rooms |
| `page.js` | a button, a row, a paragraph, a bar | 46 buttons and 26 paragraphs built by hand |
| `parts.js` | a cup, a bottle, a book, legs, a frame, a knob, a wheel | cups drawn in 6 files, books in 7, pots in 7, wheels in 6 |

The four gains that count more than size:

1. **Mistakes that cannot be made.** `at` always comes back, `loose` always gives the dice back, a prop always leaves the scene with its room. Forgotten dice have cost us the most time of all.
2. **The camera is taken off in one place.**
3. **Finishes have names.** "Worn steel" is the same worn steel everywhere, and can be mended everywhere at once.
4. **One better cup makes every cup better.**

## Shaders: one text, switches set when it is made

Looked at in the owner's other project on 30 December 2026. It does not cut its shaders together in JavaScript: there is one text for everything drawn in the ship, with switches in it (`override`, part of WebGPU). They are set when a shader is made, and what is switched off is compiled out. The room shader is made four times: with everything, without flashlight, without sun, without both, and each picture takes the one it needs. Graphics settings are switches too.

Ours is cut together in JavaScript, in two sizes (`PLAIN`, `FULL`), each also in a simpler version for old devices (`uber()` in `src/render/lib.js`). The flashlight is not a switch: it is asked for in every dot of every picture. Counted in the text, not in what runs, and theirs without the helpers it calls:

| | letters | if | texture reads | tests for a material |
|---|---|---|---|---|
| Theirs, room | 11 000 | 30 | 12 | 7 |
| Ours, plain | 18 200 | 47 | 27 | 36 |
| Ours, full | 26 500 | 69 | 37 | 45 |

**What was tried on 30 December 2026** (numbers in `SLOW-DEVICES.md`, "What fills the store"):

- 498 000 letters of shader text are sent on the preset Old. 285 000 are really used. The rest is comments and the toolbox (`LIB`), which every shader gets whole, twice.
- Halving the text did not make the tablet start faster. What costs is each large shader made, about 3 s, however short its text.
- So their four versions of the room shader are not for us: every further version of our large one costs the tablet about 3 s to make and room in the browser's store, and one without flashlight gave about 1 ms.

So the shaders were left as they are: what is not used is compiled away anyway (owner).

## What it must not do

- Become a framework. If a helper needs explaining, the plain code was better.
- Change how anything looks without the owner seeing it. `parts.js` does change things (one kind of cup instead of six), so it comes last, with pictures, BEFORE and AFTER.
- Level out variety. Shared parts take size, colour, wear and shape, or the ship gets duller.

## The rooms, done in build 338

What a kitchen is like used to stand in some 30 lists in as many files. Now it stands in `src/rooms/kitchen.js`, and the lists read from there (`each`, `those` in `src/rooms/index.js`). Proof: 1344 rooms built exactly as before. Furniture can be written in the room's file too (`src/ship/pieces.js`), and there the traps are taken care of: own dice, solid, pipes, the right way round. How: [new-room.md](notes/new-room.md).

It also showed what nobody read any more: entries for a bridge, an engine room and a music room that no longer exist under those names.

## Three.js looked back at (build 339)

What it did well: things that stand in other things, shapes and materials kept apart, and a turn that can be written as angles or as a quaternion. We kept those ideas. What it does because it must suit everybody, and we need not:

- It asks everything in every picture whether it has moved, seen or not. We leave alone what is out of sight.
- It draws one thing at a time with its own state. We draw all in one pass, with one long list of where things stand.
- It decides about whole things. A room here is one thing, so we decide about pieces of 32 triangles.

Measured in [SLOW-DEVICES.md](SLOW-DEVICES.md). The five copies of "write a list of many alike" are one now (`crowd` in `src/lib/geometry.js`), and it sends only as many as there are.

**Left as they are on purpose:** the 380 places that switch `solid` off by hand. They are right, new furniture in `src/rooms/` does not need it, and changing them gains nobody anything.

## What is left, and how it is proven

| Step | Proof |
|---|---|
| `shape.js`, file by file, breaking the lines on the way. The check (`standard.mjs`) starts here and grows with every step | the fingerprint of every room is the same |
| `play.js` and `page.js` | the page check, and the same pictures |
| `parts.js` | the owner looks |

Each step is merged into the game as soon as it is proven. A copy that lives long drifts away from the game.
