# rooms/office.js

[Source](../../src/rooms/office.js) · 46 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 10 | 9 | 9 | 9 | 9 |

**What it does.** Says what the room with the sign OFFICE is like. It is a record of data, no code.

- **Placed:** zone command, 2 x 2 cells of 4 m
- **Sorts** (rooms that inherit from it): `security`, `briefing`, `doctor`, `bayoffice`, `tally`
- **Kinds** (variations of the same room): purser, navigation office, crew office, supply office, council office, duty office, survey office, school office, works office
- **Also set here:** `lining`, `wall`, `centre`, `posters`, `screens`, `loot`, `tapes`, `seeds`, `pages`

**Remarks.** Eight kinds, five sorts. Some kinds are called like a room (`purser`, `council office`), which is fine as text but makes searching harder.

**Bugs.** None found.

## Facts from the code

- **Used by:** `rooms/index.js`
- **Imports:** nothing
