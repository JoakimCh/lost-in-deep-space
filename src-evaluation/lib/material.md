# lib/material.js

[Source](../../src/lib/material.js) · 159 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 7 | 8 | 8 |

**What it does.** Puts a shader together from what is special about a material and makes the ways to draw it: in the picture, as a shadow, and depth only.

**Bugs.** None found.

**Dead or redundant.** `own` is taken out of `options` in the constructor and never used; `this.own` is set to `null` and filled in from outside (`renderer.js`). Two meanings of `own` side by side: the layout (option) and the group (field).

**Names.** `Way` is a pipeline and its lists; `way()` makes one; `ways` holds them. Consistent, but it needs the comment. `members(fields)` guesses the WGSL type by falling back on `vec4f`, which deserves a line of comment.

**Shortcomings.** `colour`/`color` are both used in one file: `colour` for ours, `color` for WebGPU's. Workable, but worth writing down as a rule.

## Facts from the code

- **Used by:** `render/renderer.js`, `tools/wgsl.mjs`
- **Imports:** `lib/gpu.js`
- **Bound but never used:** `own` (const, line 122)
