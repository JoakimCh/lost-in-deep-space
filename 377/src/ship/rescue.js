// The rescue line beside a ladder well: a board with a coil of rope over two pegs, a snap hook and a sling. Its own
// dice (stream 370), so nothing after it changes.
import { MATERIAL } from './geo.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'
import { TAU } from '../lib/numbers.js'

const { STEEL, CERAMIC, FABRIC } = MATERIAL

export function rescue(geo, seed, thick) { // x along the wall from its middle, z out into the room
  const dice = diceFor('rescue', seed)
  const was = [geo.dice, geo.solid]
  const z = thick + .05
  geo.dice = dice
  geo.solid = false
  geo.set(CERAMIC, dice.pick([[.62, .13, .05], [.7, .3, .04], [.55, .53, .47]]), { variant: 4, rust: .3, grow: .15 })
    .slab(-.3, .86, z, .3, 1.78, z + .022, .012)
  geo.set(STEEL, [.7, .7, .7], { rust: .4, grow: 0 })
  for (const x of [-.25, .25]) {
    for (const y of [.92, 1.72]) geo.cyl([x, y, thick], [x, y, z + .03], .013, .013, 7)
  }
  text(geo, 'RESCUE LINE', 0, 1.67, z + .024, .062, [.9, .88, .8], { ink: 1, width: .44 })
  geo.set(STEEL, [1.2, 1.2, 1.2], { rust: .25, grow: 0 })
  for (const x of [-.055, .055]) {
    geo.tube([[x, 1.5, z + .02], [x, 1.5, z + .13], [x, 1.515, z + .148], [x, 1.55, z + .15]], .011, 7)
  }
  const rope = dice.pick([[1.5, 1.35, 1], [1.5, .75, .2], [.5, .85, 1.3]])
  const count = 6
  geo.set(FABRIC, rope, { rust: 0, grow: .08 })
  // laid over the pegs, so it hangs narrow at the top and wide at the foot
  for (let i = 0; i < count; i++) {
    const width = .13 + dice.between(-.012, .02)
    const height = .25 + dice.between(-.015, .035)
    const farZ = z + .04 + i * .0155
    const wobble = dice.between(-.012, .012)
    geo.tube(Array.from({ length: 21 }, (_, step) => {
      const angle = step / 20 * TAU + Math.PI / 2
      const sine = Math.sin(angle)
      return [Math.cos(angle) * width * (1 - sine * .22) + wobble * (1 - sine), 1.518 - height + sine * height + .008,
        farZ + Math.cos(angle * 2 + i) * .003]
    }), .0085, 6)
  }
  // the end wound round to keep it together
  for (let i = 0; i < 4; i++) {
    const y = 1.36 + i * .019
    geo.tube(Array.from({ length: 13 }, (_, i) => {
      const angle = i / 12 * TAU
      return [Math.cos(angle) * .118, y + Math.sin(angle) * .006, z + .08 + Math.sin(angle) * .062]
    }), .0085, 6)
  }
  geo.tube([[.118, 1.36, z + .08], [.15, 1.3, z + .1], [.165, 1.2, z + .09], [.17, 1.12, z + .07]], .0085, 6)
  geo.set(STEEL, [1.25, 1.25, 1.25], { rust: .12, grow: 0 }).tube(Array.from({ length: 15 }, (_, i) => {
    const angle = i / 14 * TAU + Math.PI / 2
    return [.17 + Math.cos(angle) * .024, 1.07 + Math.sin(angle) * .05, z + .068]
  }), .006, 6)
  geo.solid = was[1]
  geo.dice = was[0]
  geo.hit(0, 1.32, thick + .09, .62, .94, .18)
}
