// The fans in their rooms, and the collars where a duct meets a ladder shaft.
// One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.
import { diceFor } from '../../lib/chance.js'
import { MATERIAL } from '../geo.js'
import { litter } from '../lair.js'
import { collar, TUBE, fanFrame, fanSwitch } from '../tunnels.js'

const { PANEL } = MATERIAL

// the frame, its switch, a striped line on the floor, and old silk
export function fans(build) {
  const { room, geo, thick, site, sides, inWall } = build
  for (const side in sides) {
    for (const hole of sides[side]) {
      if (hole.kind === 'fan') {
        inWall(side, len => {
          fanFrame(site, hole.along, thick, hole.width / 2, hole.height)
          const half = hole.width / 2 + .4
          const width = (hole.width + .3) / 9
          fanSwitch(site, hole.along + (hole.along + half + .25 < len ? half : -half), thick, hole.dead)
          const was = geo.solid
          geo.solid = false
          for (let i = 0; i < 9; i++) {
            geo.set(PANEL, i & 1 ? [.1, .1, .1] : [1.3, .9, .18], { rust: .4 }).slab(
              hole.along - width * 4.5 + i * width,
              .002,
              thick + .5,
              hole.along - width * 3.5 + i * width,
              .008,
              thick + .66,
              0
            )
          }
          // somebody has been eating
          if (room.web) {
            const ownDice = geo.dice
            const dice = geo.dice = diceFor('old silk', room.seed)
            for (let i = Math.ceil(room.web * 3); i--;) {
              geo.push().move(hole.along + dice.between(-1, 1) * (hole.width / 2 + .3), .01,
                thick + dice.between(.35, 1)).rotY(dice.between(0, 6.3))
              litter(geo, dice)
              geo.pop()
            }
            geo.dice = ownDice
          }
          geo.solid = was
        })
      }
    }
  }
}

// round the mouth of each duct
export function collars(build) {
  const { room, geo, sides, inWall } = build
  for (const side in sides) {
    for (const hole of sides[side]) {
      if (hole.kind === 'duct') {
        inWall(side, () => {
          const solid = geo.solid
          geo.solid = false
          collar(geo, hole.along, .012, hole.width / 2, hole.height, TUBE[+!!room.big].radius - .005,
            TUBE[+!!room.big].y)
          geo.solid = solid
        })
      }
    }
  }
}
