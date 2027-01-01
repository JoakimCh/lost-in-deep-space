// Public seating: the moulded shells of the platforms and the reclining chairs of the planetarium. And suitcases, which
// stand next to both.
import { MATERIAL, curve } from './geo.js'
import { pad } from './theatre.js'

const { STEEL, FABRIC, CERAMIC, PAPER } = MATERIAL
const NEAT = { rust: .15, grow: .14 }
// front lip, seat, bend, back, rolled edge: [z, y]
const PATH = curve([[.235, -.055, 0], [.225, -.005, 0], [.12, .012, 0], [-.06, -.012, 0], [-.18, .03, 0], [-.235, .16,
  0], [-.285, .37, 0], [-.303, .435, 0], [-.322, .452, 0], [-.342, .444, 0]], 28)

// one piece of pressed plastic, .54 wide, the seat at y = 0, looking along +z
export function shell(geo, tint, { rust = .04 } = {}) {
  const count = PATH.length - 1
  const at = (u, v, thick) => {
    const at = Math.min(count - .001, Math.max(0, v * count))
    const i = at | 0
    const from = PATH[i]
    const to = PATH[i + 1]
    const share = at - i
    const dz = to[0] - from[0]
    const dy = to[1] - from[1]
    const distance = Math.hypot(dz, dy) || 1
    const place = u * 2 - 1
    const lift = .045 * Math.abs(place) ** 3.4 * Math.min(1, (1 - v) * 5) * Math.min(1, v * 6) + thick
    const width = .27 * (1 - .16 * Math.max(0, v * 6 - 5) ** 2 - .1 * Math.max(0, 1 - v * 7) ** 2)
    return [place * width, from[1] + dy * share - dz / distance * lift, from[0] + dz * share + dy / distance * lift]
  }
  geo.set(CERAMIC, tint, { rust, grow: .12, variant: 4 }).sheet(8, 20, (u, v) => at(u, v, 0), .8).sheet(8, 20,
    (u, v) => at(1 - u, v, -.009), .8)
  geo.set(CERAMIC, [.04, .04, .04], { rust: 0, grow: 0 })
  for (const x of [-.12, .12]) geo.cyl([x, .0, .02], [x, .006, .02], .012, .012, 8)
  geo.set(STEEL, [.7, .7, .72], NEAT).slab(-.16, -.05, -.12, .16, -.022, .12, .004)
}

// planetarium: seat at .4, the sitter looks along -z, leaning `back` from upright. A stuffed seat and back in moulded
// shells, on one foot
export function recliner(geo, dice, red, back) {
  const white = [CERAMIC, [.88, .87, .83], { rust: .2, grow: .12, variant: 4 }]
  const iron = [STEEL, [.5, .5, .52], NEAT]
  geo.set(...iron).lathe(0, 0, .02, [[.2, 0], [.2, .015], [.07, .04], [.05, .08], [.05, .3], [0, .3]], 20)
  geo.push().rotY(Math.PI)
  geo.push().move(0, .335, .3).rotX(-Math.PI / 2 + .07)
  pad(geo, red, .54, .56, { top: .05, foot: .11, soft: .085, shell: .04, wrap: .015, sag: .25, back: white })
  geo.pop()
  geo.push().move(0, .33, -.2).rotX(-back)
  pad(geo, red, .54, 1.02, { top: .17, foot: .05, soft: .07, shell: .045, wrap: .012, sag: .2, stepsV: 14,
    back: white })
  geo.push().move(0, .71, .045)
  pad(geo, red.map(v => v * 1.5 + .05), .34, .2, { top: .06, foot: .06, soft: .07, shell: .02, wrap: .004, sag: .12,
    stepsU: 9, stepsV: 10, back: [FABRIC, red, NEAT] })
  geo.pop()
  geo.pop()
  for (const side of [-1, 1]) {
    geo.set(...iron).tube(
      curve([[side * .16, .305, 0], [side * .29, .31, 0], [side * .325, .4, .01], [side * .325, .53, .03]], 9),
      .015,
      7
    )
    geo.set(CERAMIC, [.12, .11, .1], { rust: 0, grow: .1, variant: 4 }).tube(
      curve([[side * .325, .52, .25], [side * .325, .55, .2], [side * .325, .56, 0], [side * .325, .55, -.17], [
        side * .325,
        .52,
        -.22
      ]], 9),
      .028,
      9
    )
  }
  geo.pop()
}

// standing or lying: the handle side is up, the lid towards +z
export function suitcase(geo, dice, width, height, depth, color) {
  const clean = { rust: 0, grow: .16 }
  const dark = color.map(v => v * .42)
  geo.set(FABRIC, color, clean).box(0, height / 2, 0, width, height, depth, Math.min(.04, depth * .2))
  const GAP = .004
  const z = depth * .22
  // where the lid closes
  geo.set(CERAMIC, dark, { rust: 0, grow: .1, variant: 4 })
  geo.tube([[-width / 2 - GAP, .03, z], [-width / 2 - GAP, height - .03, z], [-width / 2 + .03, height + GAP, z], [
    width / 2 - .03,
    height + GAP,
    z
  ], [width / 2 + GAP, height - .03, z], [width / 2 + GAP, .03, z]], .007, 5)
  for (const leftRight of [-1, 1]) {
    for (const end of [0, 1]) {
      for (const side of [-1, 1]) {
        geo.box(leftRight * (width / 2 - .035), end ? height - .035 : .035, side * (depth / 2 - .035), .082, .082, .082,
          .025)
      }
    }
  }
  for (const x of [-.27, .27]) geo.box(x * width, height / 2, 0, .034, height + .012, depth + .012, .008)
  geo.set(STEEL, [1.5, 1.25, .8], NEAT)
  for (const x of [-.27, .27]) geo.box(x * width, height * .72, depth / 2 + .009, .05, .04, .006, .002)
  for (const x of [-.16, .16]) geo.box(x * width, height + .006, z, .05, .012, .035, .003)
  geo.set(CERAMIC, dark, { rust: 0, grow: .1, variant: 4 }).tube(
    curve([[-.075, height, 0], [-.065, height + .042, 0], [.065, height + .042, 0], [.075, height, 0]], 9),
    .012,
    8
  )
  if (dice.chance(.6)) {
    geo.push().move(width * dice.between(-.12, .12), height * dice.between(.4, .6), depth / 2 + .002).rotZ(
      dice.between(-.2, .2)
    )
    geo.set(PAPER, dice.pick([[1, .95, .8], [.8, .3, .2], [.3, .5, .6]]), { rust: 0, variant: dice.whole(0, 7) % 3 })
      .slab(-.055, -.04, 0, .055, .04, .0015, 0)
    geo.pop()
  }
}
