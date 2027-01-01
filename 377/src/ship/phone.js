// A telephone for the wall: a body with a waist, a dial with ten holes, a handset on its hook or hanging from its cord.
import { MATERIAL, curve } from './geo.js'
import { body } from './shops.js'
import { diceFor } from '../lib/chance.js'
import { TAU } from '../lib/numbers.js'

const { STEEL, CERAMIC, GLOW, PAPER } = MATERIAL
const PAINTED = { rust: 0, grow: .05, variant: 4 }
const CARD = [.72, .69, .58]

export function phone(site, x, y, z, { hot, off }) { // on a board whose face is at z
  const { geo } = site
  const was = [geo.solid, geo.dice]
  const dice = geo.dice = diceFor('telephone', site.seed, ...geo.spot([x, y, z]))
  const color = hot
    ? [.62, .05, .035]
    : dice.weighted({ black: 6, ivory: 1, green: 1 }) === 'black'
    ? [.045, .043, .042]
    : dice.pick([[.55, .5, .38], [.13, .2, .15]])
  geo.solid = false
  geo.push().move(x, y, z)
  // a flat disc: a small cylinder loses its sides on a phone
  const dot = (x, y, z, radius, stepsU) =>
    geo.sheet(stepsU, 1, (u, v) => [x + Math.cos(u * TAU) * v * radius, y - Math.sin(u * TAU) * v * radius, z])
  geo.set(CERAMIC, color.map(v => v * .8), PAINTED).slab(-.095, -.15, 0, .095, .15, .012, .004)
  geo.set(CERAMIC, color, PAINTED)
  body(geo, 0, 0, 0, [[-.142, .082, .02, .03], [-.13, .088, .034, .043], [-.09, .086, .036, .045], [0, .076, .03, .039],
    [
      .06,
      .07,
      .026,
      .035
    ], [.095, .072, .027, .036], [.112, .064, .02, .03], [.118, .04, .01, .028]], geo.low ? 12 : 18)
  // the dial, tipped a little upwards
  geo.push().move(0, -.045, .073).rotX(-.1)
  geo.set(STEEL, [1.2, 1.2, 1.16], PAINTED).cyl([0, 0, 0], [0, 0, .009], .058, .055, 26)
  geo.set(PAPER, CARD, { rust: 0, grow: 0, variant: 99 })
  dot(0, 0, .0095, .052, 20)
  const wheel = color[0] < .1 ? [.09, .088, .085] : color.map(v => v * .6)
  const dialTurn = dice.between(-.05, .05)
  geo.set(CERAMIC, wheel, PAINTED)
  dot(0, 0, .0132, .0485, 20)
  for (let i = 0; i < 10; i++) {
    const angle = 1.05 + dialTurn + i * .5
    const u = Math.cos(angle) * .0355
    const v = Math.sin(angle) * .0355
    geo.set(PAPER, CARD, { rust: 0, grow: 0, variant: 99 })
    dot(u, v, .0138, .0076, 7)
    geo.set(CERAMIC, [.06, .05, .05], PAINTED).slab(u - .0009, v - .0028, .0138, u + .0009, v + .0028, .014, 0)
  }
  geo.set(PAPER, [.85, .82, .7], { rust: 0, grow: 0, variant: 99 })
  dot(0, 0, .0142, .0185, 14)
  geo.set(STEEL, [1.3, 1.3, 1.25], PAINTED).tube([[.056, -.022, .006], [.053, -.021, .017], [.036, -.012, .0165]],
    .0018, 5)
  geo.pop()
  geo.set(STEEL, [1.2, 1.2, 1.16], PAINTED)
  for (const side of [-1, 1]) {
    geo.tube(curve([[side * .034, .088, .055], [side * .036, .092, .085], [side * .037, .106, .098]], 6), .0045, 6)
  }
  geo.set(GLOW, hot ? [.9, .06, .03] : [.04, .035, .03], { rust: 0, grow: 0 }).cyl([.052, .06, .062], [.052, .06, .07],
    .007, .006, 10)
  const col = color.map(v => v * 1.15)
  const handY = off ? -.62 - dice.between(0, .12) : .1
  const handZ = off ? .035 : .098
  const lean = off ? dice.between(-.5, .5) + 1.57 : dice.between(-.05, .05)
  geo.push().move(off ? dice.between(-.05, .05) : 0, handY, handZ).rotZ(lean)
  geo.set(CERAMIC, col, PAINTED).tube(
    curve([[-.086, -.012, .004], [-.06, .011, .008], [0, .019, .011], [.06, .011, .008], [.086, -.012, .004]], 10),
    u => .0125 + .003 * Math.abs(u - .5) * 2,
    8
  )
  for (const side of [-1, 1]) {
    geo.cyl([side * .088, .004, .004], [side * .094, -.026, .002], .026, .031, 18).cyl([side * .094, -.026, .002], [
      side * .0955,
      -.033,
      .0015
    ], .031, .026, 18)
    geo.set(CERAMIC, [.02, .02, .02], PAINTED).cyl([side * .0955, -.033, .0015], [side * .0957, -.0338, .0015], .018,
      .018, 12)
    geo.set(CERAMIC, col, PAINTED)
  }
  geo.pop()
  // the cord: a spring, drawn out by its own weight when the handset hangs from it
  const from = [-.06, -.14, .04]
  const to = off ? [0, handY + .09, handZ] : [-.094, .075, .1]
  const way = off
    ? [from, [-.05, -.3, .05], [.01, handY + .3, .04], to]
    : [from, [-.12, -.26, .05], [-.165, -.2, .06], [-.14, -.02, .09], to]
  const path = curve(way, 60)
  const count = geo.low ? 54 : 130
  const width = off ? 16 : 19
  const corners = []
  for (let i = 0; i <= count; i++) {
    const at = i / count * (path.length - 1)
    const j = Math.min(path.length - 2, at | 0)
    const share = at - j
    const points = path[j].map((v, index) => v + (path[j + 1][index] - v) * share)
    const dir = path[j + 1].map((v, index) => v - path[j][index])
    const distance = Math.hypot(...dir) || 1
    const u = [dir[1] / distance, -dir[0] / distance, 0]
    const angle = i / count * width * TAU
    const radius = .0068 * Math.min(1, i / count * 12, (1 - i / count) * 12)
    corners.push([points[0] + u[0] * Math.cos(angle) * radius, points[1] + u[1] * Math.cos(angle) * radius,
      points[2] + Math.sin(angle) * radius])
  }
  geo.set(CERAMIC, color.map(v => v * .9), PAINTED).tube(corners, .0024, 3)
  geo.pop()
  ;[geo.solid, geo.dice] = was
}
