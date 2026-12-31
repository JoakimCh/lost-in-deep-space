# render/lib.js

[Source](../../src/render/lib.js) · 1669 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 6 | 7 | 5 | 7 |

**What it does.** The shared shader code. Noise, the busy computer screens (`crt`), the person in the mirror (`body`), the light helpers, the inside of an aquarium (`aqua`), mirrors (`mirr`), the planetarium sky (`sky9`), holes in walls (`cubby`, `burrow`), and `uber`: the one shader that draws nearly every surface of the ship.

**Names.** JavaScript names are good (`GL_DRAW`, `BEYOND`, `OPENING`). In the shaders `sky9`, `field9`, `disc9`, `k9`, `w9` carry a 9 only so as not to clash. `gl(i)` is a good trick, but the numbers in `gl(121)` can only be read with the table in `render/numbers` beside it.

**Shortcomings**
- 1670 lines and at least six subjects. `aqua`, `mirr`, `sky9` and the holes could each be a file of 100 to 200 lines. They are already separate pieces of text, so nothing would change on screen.
- `uber` is one function of about 750 lines with the materials as numbers (`id == 15`, `ex > 5.5`). The numbers are those of `MATERIAL` in `ship/geo` but written out. Constants made from that table would let one search for them.
- The slots of the number list are plain numbers in the shaders (120, 121 to 126, 130, 170, 256, 288).
- The comment above `FIELD` has lost a full stop between two sentences, and several comments now stand in the middle of a line after the formatting (`/* a flattened spot … */ let px`).

**Good.** Measured decisions stand beside the code: what it cost, on which device, and why it is so.

**Bugs.** None found.

## Facts from the code

- **Used by:** `render/farmemory.js`, `render/finish.js`, `render/glass.js`, `render/lightfield.js`, `render/numbers.js`, `render/renderer.js`, `render/scar.js`, `render/shade.js`, `tools/phone/phone.mjs`, `tools/wgsl.mjs`
- **Imports:** nothing
