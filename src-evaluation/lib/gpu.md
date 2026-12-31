# lib/gpu.js

[Source](../../src/lib/gpu.js) · 277 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** WebGPU without the paperwork: device, buffers, textures with mipmaps, render targets, bind groups written as one list (`Given`), full-picture passes and compute passes.

**Bugs.** None found. `Target.resize` destroys the old textures and rebuilds only on a real change of size.

**Names** *(corrected, see below)*
- `Pipeline`: the rejected promise's argument is called `entry`; it is the `error`.
- `compile`: `i` is the compilation info.
- `Given` (class), `given` (function) and `given` (option of `Pass`) are three things one letter apart.
- `sampler(...)`: `word` is the address mode.

**Shortcomings**
- A pipeline that fails stays "not ready" for ever. It is logged, but whoever waits for it cannot tell "still being made" from "never will be".
- `shrink` keeps one pass per device, made for the format of the first texture. All pictures are `rgba8unorm` today; another format would fail.

<!-- first scores 9 8 7 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `i` → `info`, `word` → `mode`, `entry` → `error`.

## Facts from the code

- **Used by:** `game/cinema.js`, `lib/carry.js`, `lib/geometry.js`, `lib/material.js`, `render/bake.js`, `render/farmemory.js`, `render/finish.js`, `render/lightfield.js`, `render/renderer.js`, `render/shade.js`, `tools/wgsl.mjs`
- **Imports:** nothing
