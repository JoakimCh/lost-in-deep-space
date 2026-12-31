# Light

Lamps, shadows, bounced light, haze, glass and the dark.

There are three kinds of light in a room:

1. **Direct light** from the nearest lamps, with shadows.
2. **Bounced light**, which walls and floors give back. It is worked out slowly over many pictures (`src/render/lightfield.js`).
3. **Haze** in the air, lit by the lamps.

## Which lamps count

- A surface only sees a few lamps at once: 5, 7 or 10, by preset (`lights` in `src/render/gfx.js`). `collectLamps` in `src/game/lighting.js` picks them.
- 40% of the places are kept for ceiling lamps. The rest go to the nearest lamps and glowing plants, the player's own room first.
- A light keeps its place for a while after leaving the picture, so nothing changes when he only turns his head.
- Small lights fade in and out over about a second. **Ceiling lamps never fade** (owner's decision).
- Lamps without a place still light the haze and the bounced light.
- Each light in view costs up to half a millisecond on the computer.
- In rooms with four or more ceiling lamps, sensors switch them on as he or a walker moves (`src/game/sensors.js`). That keeps the number within the limit. They go out after 45 seconds without movement.

To see why a light is on or off: Settings, Test panel, Show lights.

## Adding a lamp

- `site.lamp(pos, colour, seed, range)` in a room. `seed` 0 is dead, 1 steady, above that it flickers. 60 (`FLAME`) is a candle or fire.
- A range over 5 m gives about three times the light. A candle stays at 5 or less. The light switch takes lamps with a range of 4 or more for ceiling lamps.
- `lampGrid` gives at most one ceiling lamp for about 24 square metres, and `lampShare` often fewer. Fewer lamps are not made stronger.
- Light falls off with the distance squared. One lamp standing for two table lamps hangs well above them, or it burns a white spot between them.
- **A light that lasts a moment**, such as a shot, goes through `renderer.extra(...)` with `brief: 1`. Then it leaves no glow behind.
- A lamp put into `renderer.lamps` by hand needs `distance`, how far away it is. Without it the sound code stops every picture.
- Lamps on things that move carry `own: 1`, and the light switch leaves them alone.

## Light and walls

- A lamp reaches half a metre past its own room, so that it can shine through doorways. The shader then checks whether the light really came through an opening. A new kind of opening must be in `doorsOf` or `panesOf`, or no light passes.
- Lamp shadows are remembered (`src/render/shade.js`) and only worked out again when the lamp or something solid near it changes.

## When a light goes out

Bounced light is an average over many pictures, so by itself it would glow on for several seconds. `LightField.cut` starts it afresh for that room.

- Anything that puts a lamp on or out must call `Parts.was(loaded)` **before** the change.
- Do not use this for lamps that flicker or move.
- The flashlight has the same (`Parts.unlit`), but only in dark rooms: in a lit room the cut would show.

## The dark

- The picture's brightness follows what is seen, as eyes do (`game.eye`, `game.glare`).
- Before making a lamp stronger in a dark room, check that its light reaches the surfaces at all.
- How dark a dark room looks is the player's own setting (`dusk`, .4 unless changed). The owner wants dark rooms.

## Haze and distance

- The haze looks at the same depths in every picture. Random depths flicker, and a kept picture of the haze hangs before the eyes like a burn-in. The owner wants the haze, so it cannot be switched off.
- Thin things in the haze, such as a steam jet, must be measured at the point nearest to them within each layer. Otherwise they turn into separate white balls.
- The detailed light only reaches 24 m from the player. Beyond that `BEYOND` in `lib.js` takes over. Check anything far from 40, 30, 20 and 10 m: it must not change on the way.

## Glass and mirrors

- **Clear glass** is one see-through material (`src/render/glass.js`). Each piece is a mesh of its own, so only a few to a room.
- **Mirrors** are traced through the coarse light field, with a soft figure for the player. Once in the whole game somebody else stands in one (`src/game/glass.js`). Never explain it, never give it a sound.

## Tried and thrown out

- Sharing one light between neighbouring lamps: bright spots where no lamp hangs.
- Fading out the outermost lamp: not realistic (owner).
- Small lights baked into the walls: slower on the owner's computer.
- Checking walls for smoke as for glass: 16 to 22% slower in thick smoke, so smoke right at a wall may catch a little light from the next room.
