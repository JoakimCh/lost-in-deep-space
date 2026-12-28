# Sound

Everything heard is made by code in `src/game/audio.js` and the files below. No bells, chimes or announcements (owner's decision).

| File | What |
|---|---|
| `audio.js` | the ship's own sounds, steps, impacts |
| `acoustics.js` | how each room echoes, and what the floor sounds like |
| `hear.js` | quiet noises from things worth finding |
| `bang.js` | gunshots, worked out once each |
| `tapes.js` | music on tapes |

- **Two settings:** Simple, the usual one on phones, and Advanced. Simple has one echo instead of three, more delay, and leaves out faint sounds when many play. It exists because the owner heard crackling on a phone.
- **Echo:** on entering a room, 26 rays find out what is around the player. A new material needs a line in `EATS` (how much sound it swallows) and `FLOOR` (steps).
- **Sound from other rooms** comes from the doorway that leads to it, and is dulled by the doors between.
- **A new useful thing** gets a line in `VOICE` in `hear.js`.
- **A new thing to hit** needs the right material, see `made.js` in [building.md](building.md).
- **Start sounds `lead` ahead of now**, or their soft beginning is lost.
- **Phone calls stop the sound clock.** `audio.lost` counts for how long. New code that makes its own sound nodes must stop while it is over .5, or everything plays at once afterwards.
- **Testing:** the test page `?test` is silent. Use the real page and a real click on start. To check a sound for clipping, render it with an `OfflineAudioContext`.
