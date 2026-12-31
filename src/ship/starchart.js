// The two star charts on the planetarium's walls: the sky they left, with its figures, and the way they are going.
// Everything lies flat: thin quads, no dice from the shapes.
import { MATERIAL } from './geo.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'
import { TAU } from '../lib/numbers.js'

const { CERAMIC, TIMBER } = MATERIAL
const FLAT = { rust: 0, grow: .05, variant: 2 }
const NIGHT = [.035, .055, .14]
const PALE = [.95, .92, .78]
const FAINT = [.12, .17, .32]
const GOLD = [1.1, .78, .25]

// figures as [stars as x, y, size], [lines between them]. North is up, as on any chart
const FIGURES = [
  // the Plough
  [[[0, 0, 3], [.01, -.075, 3], [-.085, -.1, 2], [-.105, -.035, 2], [-.175, -.02, 3], [-.235, -.005, 3], [-.3, -.055,
    3]], [0, 1, 1, 2, 2, 3, 3, 0, 3, 4, 4, 5, 5, 6], .2, .16],
  // the W
  [[[0, .03, 3], [.05, -.03, 3], [.1, .015, 3], [.155, -.035, 2], [.205, .02, 2]], [0, 1, 1, 2, 2, 3, 3, 4], -.36, .22],
  // the hunter
  [[[-.075, .12, 4], [.06, .105, 3], [-.03, -.008, 3], [0, 0, 3], [.03, .01, 3], [-.05, -.13, 2], [.075, -.12, 4], [0,
    .165, 1]], [0, 2, 1, 4, 2, 3, 3, 4, 2, 5, 4, 6, 0, 7, 7, 1], -.17, -.23],
  // the swan
  [[[0, .11, 4], [0, .035, 2], [0, -.12, 2], [-.085, .06, 2], [.09, .0, 2]], [0, 1, 1, 2, 3, 1, 1, 4], .12, -.2],
  // the lyre
  [[[0, 0, 4], [-.03, -.04, 1], [.015, -.045, 1], [.0, -.09, 1], [-.045, -.085, 1]], [0, 1, 1, 2, 2, 3, 3, 4, 4, 1],
    .33, -.08]
]

export function starchart(geo, seed, way) { // round (0, 0), 1 m wide and 1.2 high, its back at z = 0
  const dice = diceFor('star chart', seed, way)
  geo.own(dice)
  const z = .031
  const cy = .06
  const radius = .44
  const line = (from, to, width, lift = 0) => {
    const distance = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1
    const x = -(to[1] - from[1]) / distance * width
    const y = (to[0] - from[0]) / distance * width
    geo.quad([from[0] - x, from[1] - y, z + lift], [to[0] - x, to[1] - y, z + lift], [to[0] + x, to[1] + y, z + lift], [
      from[0] + x,
      from[1] + y,
      z + lift
    ], [0, 0, 1])
  }
  const dot = (x, y, size, lift = .0012) => {
    const points = Array.from({ length: 8 },
      (_, i) => [x + Math.cos((i + .5) / 8 * TAU) * size, y + Math.sin((i + .5) / 8 * TAU) * size, z + lift])
    for (const [x0, y0, x1, index] of [[0, 1, 2, 3], [0, 3, 4, 7], [4, 5, 6, 7]]) {
      geo.quad(points[x0], points[y0], points[x1], points[index], [0, 0, 1])
    }
  }
  const ring = (x, y, size, width, count = 40) => {
    for (let i = 0; i < count; i++) {
      line([x + Math.cos(i / count * TAU) * size, y + Math.sin(i / count * TAU) * size], [
        x + Math.cos((i + 1) / count * TAU) * size,
        y + Math.sin((i + 1) / count * TAU) * size
      ], width)
    }
  }
  const width = .5
  const height = .6
  geo.set(TIMBER, [.42, .25, .14], { rust: 0, grow: .05 }).slab(-width, -height, 0, width, -height + .035, .04, .006)
    .slab(-width, height - .035, 0, width, height, .04, .006).slab(-width, -height + .035, 0, -width + .035,
      height - .035, .04, .006).slab(width - .035, -height + .035, 0, width, height - .035, .04, .006)
  geo.set(CERAMIC, NIGHT, FLAT).slab(-width + .03, -height + .03, 0, width - .03, height - .03, .03, 0)
  geo.set(CERAMIC, FAINT, FLAT)
  for (const place of [.33, .66, 1]) ring(0, cy, radius * place, place === 1 ? .003 : .0012)
  for (let i = 0; i < 12; i++) {
    const angle = i / 12 * TAU
    line([Math.cos(angle) * radius * .08, cy + Math.sin(angle) * radius * .08], [Math.cos(angle) * radius,
      cy + Math.sin(angle) * radius], .0009)
  }
  geo.set(CERAMIC, PALE, FLAT)
  for (let i = 0; i < 90; i++) {
    const angle = dice.between(0, TAU)
    const width = Math.sqrt(dice.random()) * radius * .97
    dot(Math.cos(angle) * width, cy + Math.sin(angle) * width, dice.pick([.0016, .0016, .0022, .003]))
  }
  if (!way) {
    for (const [STARS, links, x, y] of FIGURES) {
      const at = i => [STARS[i][0] + x, STARS[i][1] + y + cy]
      geo.set(CERAMIC, [.38, .46, .62], FLAT)
      for (let i = 0; i < links.length; i += 2) line(at(links[i]), at(links[i + 1]), .0014, .0006)
      geo.set(CERAMIC, PALE, FLAT)
      STARS.forEach((star, i) => dot(...at(i), .0025 + star[2] * .0018, .0016))
    }
  } // a long bend from a small yellow star to a ring drawn round one of the others, with a mark for every fifty years
  else {
    const placeAt = share => [-.31 + share * .6, cy - .2 + share * .42 + Math.sin(share * Math.PI) * -.075]
    const count = 9
    geo.set(CERAMIC, GOLD, FLAT)
    for (let i = 0; i < 30; i++) line(placeAt(i / 30), placeAt((i + 1) / 30), .0018, .0006)
    for (let i = 1; i < count; i++) {
      const here = placeAt(i / count - .01)
      const next = placeAt(i / count + .01)
      const distance = Math.hypot(next[0] - here[0], next[1] - here[1])
      const x = -(next[1] - here[1]) / distance * .013
      const y = (next[0] - here[0]) / distance * .013
      const points = placeAt(i / count)
      line([points[0] - x, points[1] - y], [points[0] + x, points[1] + y], .0016, .0008)
    }
    dot(...placeAt(0), .012, .0018)
    geo.set(CERAMIC, PALE, FLAT)
    dot(...placeAt(1), .008, .0018)
    ring(...placeAt(1), .022, .0014, 16)
  }
  text(geo, way ? 'THE WAY' : 'THE SKY WE LEFT', 0, -.485, z + .001, .06, PALE, { ink: 1, width: .8, grow: .05 })
  geo.back()
  geo.hit(0, 0, .03, width * 2, height * 2, .06)
}
