# ship/pods.js

[Source](../../src/ship/pods.js) · 231 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 8 | 8 | 7 | 7 |

**What it does.** The sleeping pods: shell, padding, lid, frost, sleeper, and his own with its lights on.
**Names.** *(corrected, see below)* `radius` and `radius2` in `sheet` are directions along the surface, and further down numbers of points; `innerThird` and `third` are two more points. `count` and `total` are steps round. `turn` is how far the lid is open. `droop` is a throw of the dice.
**Dead or redundant.** `droop = dice.random() * .19`, then `open = droop < .2` and `on = droop > .7`: every pod is open and dark, always. The sleeper, the shut lid and the lamp in `pod` can never appear, though the comment says "a few are not". It has been so since before the renaming and may well be meant (nobody else is asleep); then the comment is wrong and some 20 lines can go. `capsule` needs no export.

<!-- first scores 8 8 7 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `radius` → `alongU` or `cornerA`, `radius2` → `alongV` or `cornerB`, `innerThird` → `cornerC`, `third` → `cornerD`, `count` → `steps`, `turn` → `lidOpen`, `droop` → `roll`.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `ship/geo.js`, `ship/props.js`, `ship/signs.js`, `lib/chance.js`
- **Exported, imported by nobody:** `capsule` (local 3)
