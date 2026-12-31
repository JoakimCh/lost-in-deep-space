# rooms/quarters.js

[Source](../../src/rooms/quarters.js) · 38 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 10 | 9 | 9 | 9 | 9 |

**What it does.** Says what the room with the sign BUNKS is like. It is a record of data, no code.

- **Placed:** no `plan` of its own
- **Sorts** (rooms that inherit from it): `cabins`, `cabin`, `bunks`, `officer`, `senior`
- **Also set here:** `lining`, `wall`, `centre`, `posters`, `screens`, `loot`, `tapes`, `seeds`, `robots`, `pages`

**Remarks.** Only sorts (`cabins`, `cabin`, `bunks`, `officer`, `senior`), no `plan` of its own, like `medbay`. `cabins` and `cabin` differ by one letter: `cabin row` would be safer.

**Bugs.** None found.

## Facts from the code

- **Used by:** `rooms/index.js`
- **Imports:** nothing
