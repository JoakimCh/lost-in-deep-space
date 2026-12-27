# What we learned from slow devices

Written to be of use for other games too. Only things that were measured, with how sure we are.

The devices: an old tablet (Lenovo TB310FU, Mali-G52 MC2, 4 GB, Android 13) and a phone (Galaxy A26, Mali, power saving on), against a laptop with an Intel Iris Plus 655. WebGPU in Brave.

## How to measure
- **The same walk every time.** Same rooms, same animals, same steps (`npm run phone -- route`). Free walks take different ways and cannot be compared.
- **A device that warms up gets slower.** The same setting gave 36.8 pictures a second at the start of a series and 31.4 at the end. So never compare the first run with the last: put every candidate between two runs of the base (`versus`), or switch by turns within one page (`shader`), and always carry a control that changes nothing.
- **Standing in a loaded room and walking while new ones load are two benchmarks.** They have different causes and different cures. The walk reports both.
- **Look at the slowest pictures, not only the average.** Averages hide hiccups.
- **Draw the same view with almost no dots** (`shapes`). What is left is the cost of the 3D models.
- Start every run from the same state. Ours loaded what the run before had saved.
- What is slow on one graphics chip may be free on another. Shader work that gained nothing on the Intel chip halved the time on the phone, and 16-bit numbers in the shader made the phone draw in half the time and the laptop slower. Measure on the device itself.

## The old tablet
On the Phone preset (496x688) it began with 13.5 pictures a second on the walk. On its own preset (Old phone or tablet, 320x444) it does about 35 to 38.

All numbers here were taken again with only one tab open. Settings, each between two runs of the base (28 to 31 pictures a second, about 34 ms):

| What | Costs | How sure |
|---|---|---|
| Sharpness 50% instead of 40% | 7 ms | twice, the other time 9.5 |
| **Smooth edges (4 samples a dot) instead of softened** | 5.5 to 8 ms | three times; against rough edges 4.6 |
| Shapes simple instead of simplest | 3 ms | twice, the other time 1 |
| Shadows from the flashlight (512) | 2 ms, 2.6 of the processor's | many times |
| 5 lights instead of 3 | nothing | three times |
| Plants 45% instead of 20% | nothing | once; another time 3 |

Within one view, versions switched by turns (corridor, scene 33 ms, "nothing changed" came out at -1.3, so take that off):

| What | Saves |
|---|---|
| Flat colour instead of all shading | 54 of 62 ms: this is where the time goes |
| 3D models (view drawn with almost no dots) | 7 of 34 ms in a corridor (160,000 triangles), 12 of 32 in a kitchen (138,000) |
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
