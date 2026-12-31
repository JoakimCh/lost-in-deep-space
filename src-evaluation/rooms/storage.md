# rooms/storage.js

[Source](../../src/rooms/storage.js) · 117 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 8 | 9 |

**What it does.** Says what the room with the sign STORES is like. It is a record of data, no code.

- **Placed:** zone cargo, 3 x 3 cells of 4 m
- **Sorts** (rooms that inherit from it): `mail`, `archive`, `pantry`, `shop`, `pharmacy`, `samples`, `supplies`, `compost`, `packing`, `drying`, `seeds`, `tools`, `fire`, `parts`, `shelter`, `cold`, `sorting`, `crates`, `stores`
- **Kinds** (variations of the same room): dry goods, furniture store, crate store, cloth store, timber store, sheet store
- **Also set here:** `wall`, `centre`, `behind`, `moss`, `steam`, `posters`, `seeds`, `pages`

**Remarks.** The biggest of all: nineteen sorts and six kinds. Several names stand both as a kind and as a sort in another file (`crate store`, `linen store`, `cable store`, `glass store`); they are given an empty record on purpose so that they do not overwrite each other. That works only because of the order in which `rooms/index` reads them. It deserves a check in `tools/rooms.mjs`.

**Bugs.** None found.

## Facts from the code

- **Used by:** `rooms/index.js`
- **Imports:** nothing
