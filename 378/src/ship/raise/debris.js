// What has fallen down or was left lying.
// One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.
import { curve, MATERIAL } from '../geo.js'

const { PANEL, STEEL, RUBBER, DIRT, PAPER } = MATERIAL

export function debris(build) {
  const { roomDice, geo, fullWidth, fullDepth, cond, thick, wallTint } = build
  const count = Math.round(fullWidth * fullDepth * .45 * cond.debris)
  geo.solid = false
  for (let i = 0; i < count; i++) { // rubble collects along the walls
    const roll = roomDice.random()
    const x = roll < .35
      ? thick + roomDice.between(.05, .4)
      : roll < .7
      ? fullWidth - thick - roomDice.between(.05, .4)
      : roomDice.between(thick, fullWidth - thick)
    const z = roll < .7
      ? roomDice.between(thick, fullDepth - thick)
      : roomDice.chance(.5)
      ? thick + roomDice.between(.05, .4)
      : fullDepth - thick - roomDice.between(.05, .4)
    geo.push().move(x, 0, z).rotY(roomDice.between(0, 6.3))
    const kind = roomDice.whole(0, 7)
    const width = roomDice.between(.03, .13)
    if (kind < 2) {
      geo.set(PANEL, wallTint, { rust: 1 }).rotX(roomDice.between(-.12, .12)).box(0, .01, 0, width * 2.4, .012,
        width * 1.6, .003)
    } else if (kind === 2) {
      geo.set(STEEL, [1, .9, .8], { rust: 1 }).cyl([-width * 2, .015, 0], [width * 2, .015, 0], .014, .014, 8)
    } else if (kind < 5) {
      geo.set(DIRT, [1, 1, 1], { grow: .8 }).blob(0, 0, 0, width, width * .5, width * .8, 7, .3, true)
    } else if (kind === 5) {
      geo.set(PAPER, [1, .95, .8], { variant: roomDice.whole(0, 2) }).box(0, .004, 0, .21, .003, .29, .001)
    } else if (kind === 6) {
      geo.set(RUBBER, [1, 1, 1]).tube(
        curve([[0, .012, 0], [.2, .012, roomDice.between(-.2, .2)], [.45, .012, roomDice.between(-.3, .3)], [.8, .012,
          roomDice.between(-.4, .4)]], 9),
        .012,
        5
      )
    } else {
      geo.set(STEEL, [1.3, 1.2, 1.1], { rust: .7 }).cyl([0, 0, 0], [0, .012, 0], .015, .013, 6)
    }
    geo.pop()
  }
  geo.solid = true
}
