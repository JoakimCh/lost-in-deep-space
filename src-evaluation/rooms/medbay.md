# rooms/medbay.js

[Source](../../src/rooms/medbay.js) · 44 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 10 | 9 | 9 | 9 | 9 |

**What it does.** Says what the room with the sign MEDBAY is like. It is a record of data, no code.

- **Placed:** no `plan` of its own
- **Sorts** (rooms that inherit from it): `sickbay`, `surgery`, `quarantine`, `ward`, `dentist`, `exam`, `revival`
- **Also set here:** `wall`, `behind`, `posters`, `screens`, `loot`, `robots`, `worth`, `pages`

**Remarks.** Only sorts (`sickbay`, `surgery`, `ward`, `dentist` …) and no `plan` of its own: `medbay` is a base the others inherit from. That is a good use, but not said.

**Bugs.** None found.

## Facts from the code

- **Used by:** `rooms/index.js`
- **Imports:** nothing
