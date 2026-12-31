# ship/bots.js

[Source](../../src/ship/bots.js) · 376 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 8 | 6 | 7 | 7 |

**What it does.** The shapes of the ship's robots (floor scrubber, gardener, collector, welder), the hatches they come out of, and where the hatches go.
**Names.** `want` is how many hatches, `plan` where they may go, `step` how many are done, `index` which try. `share` and `placed` in `ordered` are two plain numbers. `inner`, `middle`, `outer` are layers in the gardener and angles in the scrubber.
**Shortcomings.** `homes` is 130 lines and also decides where. Its last part, a robot that never got back, is a function of its own in all but name.
**Good.** `lift`, `tip`, `scoop` and `leg` let `game/robots.js` mark the parts that move, so the shape is written only once.

## Facts from the code

- **Used by:** `game/hide.js`, `game/robots.js`, `game/welders.js`, `render/poses.js`, `ship/botbay.js`, `ship/crawlway.js`, `ship/rooms.js`
- **Imports:** `ship/geo.js`, `ship/signs.js`, `lib/chance.js`, `rooms/index.js`
- **Bound but never used:** `u` (param, line 194), `wallThick` (param, line 194), `sides` (const, line 241)
