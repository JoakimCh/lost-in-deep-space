# build.js

[Source](../src/build.js) · 3 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 10 | 10 | 7 | 10 | 9 |

**What it does.** Holds the build number and date, written in by the publishing workflow. `n` could be `number`, but `.github/workflows/pages.yml` writes this file, so both would have to change together.

## Facts from the code

- **Used by:** `game/ui.js`, `main.js`, `plan/worker.js`
- **Imports:** nothing
