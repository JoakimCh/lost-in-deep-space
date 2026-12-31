// A sitting room for people who live on the ceiling. The walls, the floorboards and the furniture are turned over (flip
// in walls.js); only the door knows better.
import { MATERIAL, curve } from './geo.js'
import { cushion } from './cushion.js'
import { diceFor } from '../lib/chance.js'
import { TAU } from '../lib/numbers.js'

const { STEEL, CERAMIC, TIMBER, FABRIC, LAMP, PAPER, CARPET } = MATERIAL
const CLEAN = { rust: 0, grow: .03 }
const PAINTED = { rust: 0, grow: .03, variant: 4 }
const BRASS = [2, 1.4, .6]

// turned legs, a stuffed seat, a back with three slats; its back is at its own +z
function chair(geo, dice, x, z, yaw, wood, seat) {
  geo.push().move(x, 0, z).rotY(yaw)
  geo.set(TIMBER, wood, CLEAN)
  for (const place of [-.18, .18]) {
    geo.lathe(place, 0, -.17, [[.011, 0], [.016, .05], [.012, .1], [.02, .28], [.02, .43]], 10)
    geo.tube(curve([[place, 0, .2], [place, .43, .175], [place * .97, .7, .195], [place * .94, .93, .245]], 10), .015,
      7)
  }
  geo.slab(-.2, .4, -.195, .2, .435, .2, .01)
  for (const y of [.18]) {
    geo.cyl([-.18, y, -.17], [-.18, y, .19], .008, .008, 6).cyl([.18, y, -.17], [.18, y, .19], .008, .008, 6)
  }
  for (const y of [.62, .74, .88]) {
    geo.sheet(8, 2, (u, v) => {
      const angle = (u - .5) * .35
      return [angle, y + (v - .5) * -.06 + .012 * Math.cos(angle * 9),
        .185 + (y - .6) * .17 + .03 * Math.cos(angle * 8) - .012]
    }).sheet(8, 2, (u, v) => {
      const angle = (.5 - u) * .35
      return [angle, y + (v - .5) * -.06 + .012 * Math.cos(angle * 9),
        .185 + (y - .6) * .17 + .03 * Math.cos(angle * 8)]
    })
  }
  geo.set(FABRIC, seat, CLEAN).push().move(0, .434, 0)
  cushion(geo, dice, .39, .045, .38, { sag: .008, crown: .012, stepsU: 10, stepsV: 10 })
  geo.pop()
  geo.pop()
}

const lathe = (geo, tint, glaze, x, y, z, profile, segments = 20) =>
  geo.set(CERAMIC, tint, glaze).lathe(x, y, z, profile, segments)

function laid(geo, dice, wood) { // for two, with the good cups
  geo.set(TIMBER, wood, CLEAN).lathe(0, 0, 0, [[.26, 0], [.27, .02], [.1, .06], [.045, .12], [.06, .35], [.04, .6], [
    .12,
    .7
  ], [.12, .72]], 20)
  const linen = dice.pick([[.9, .87, .78], [.62, .2, .14], [.4, .55, .52]])
  geo.set(TIMBER, wood, CLEAN).cyl([0, .72, 0], [0, .742, 0], .455, .455, 36)
  let firstVertex = geo.vertexCount
  geo.set(FABRIC, linen, CLEAN).sheet(48, 10, (u, v) => {
    const angle = u * TAU
    const round = Math.max(0, (v - .55) / .45)
    const radius = v < .55 ? .512 * v / .55 : .512 + .012 * Math.sin(angle * 9) * round + .02 * round
    const square = 1 + .25 * Math.abs(Math.cos(angle * 2))
    return [Math.cos(angle) * radius, .746 - .2 * round * square, Math.sin(angle) * radius]
  }).laid(firstVertex, 3)
  for (const side of [-1, 1]) {
    const z = side * .3
    const y = .748
    const glaze = { rust: 0, grow: 0, variant: 2 }
    lathe(geo, [1, .97, .88], glaze, 0, y, z, [[.06, .002], [.12, .014], [.122, .016], [.075, .007], [0, .006]], 28)
    geo.set(CERAMIC, [.12, .22, .42], glaze).tube(
      Array.from({ length: 25 },
        (_, i) => [Math.cos(i * TAU / 24) * .113, y + .0135, z + Math.sin(i * TAU / 24) * .113]),
      .0016,
      4
    )
    lathe(geo, [1, .97, .88], glaze, side * .2, y, z - side * .06, [[.04, .002], [.066, .01], [.04, .006], [0, .005]],
      20)
    lathe(geo, [1, .97, .88], glaze, side * .2, y + .006, z - side * .06, [[.018, 0], [.022, .006], [.036, .05], [.034,
      .05], [
      .02,
      .01
    ], [0, .008]], 18)
    lathe(geo, [.16, .07, .03], glaze, side * .2, y + .046, z - side * .06, [[.032, 0], [0, 0]].reverse(), 16)
    geo.set(STEEL, [1.6, 1.6, 1.55], { rust: .05, grow: 0 })
    for (const [x, width] of [[-.155, .012], [.15, .008]]) {
      geo.slab(x * side - width / 2, y, z - .08, x * side + width / 2, y + .004, z + .08, .0015)
    }
  }
  geo.set(STEEL, BRASS, CLEAN).lathe(-.05, .748, 0, [[.045, 0], [.045, .008], [.012, .015], [.01, .09], [.02, .1]], 16)
  lathe(geo, [1.1, 1, .8], PAINTED, -.05, .845, 0, [[.011, 0], [.011, .13], [0, .133]], 10)
  lathe(geo, [.2, .36, .42], { rust: 0, grow: 0, variant: 2 }, .1, .748, .02, [[.03, 0], [.045, .03], [.04, .08], [.018,
    .11], [.022, .125]], 18)
  for (let i = 0; i < 4; i++) {
    const angle = i * 1.7 + .4
    const pos = [.1 + Math.cos(angle) * .07, 1.02 + (i % 2) * .05, .02 + Math.sin(angle) * .07]
    geo.set(FABRIC, [.12, .24, .08], CLEAN).tube(
      curve([[.1, .85, .02], [.1 + Math.cos(angle) * .02, .95, .02 + Math.sin(angle) * .02], pos], 6),
      .003,
      4
    )
    geo.set(FABRIC, dice.pick([[.9, .75, .2], [.85, .8, .7], [.7, .2, .15]]), CLEAN).blob(...pos, .024, .016, .024, 10,
      .1)
  }
}

function sideboard(geo, dice, wood) {
  geo.set(TIMBER, wood, CLEAN).slab(-.75, .12, .02, .75, .8, .46, .008).slab(-.79, .8, 0, .79, .835, .5, .01)
  for (const x of [-.68, .68]) {
    for (const z of [.08, .4]) geo.cyl([x, 0, z], [x, .12, z], .016, .026, 9)
  }
  for (let i = 0; i < 3; i++) {
    const x = -.49 + i * .49
    geo.set(TIMBER, wood.map(v => v * dice.between(.86, 1.05)), CLEAN).slab(x - .23, .58, .46, x + .23, .77, .475, .005)
      .slab(x - .23, .15, .46, x + .23, .56, .475, .005)
    geo.set(STEEL, BRASS, CLEAN).cyl([x, .675, .475], [x, .675, .5], .013, .016, 10).cyl([x + .18, .38, .475], [x + .18,
      .38, .5], .01, .013, 10)
  }
}

let unhung = [] // no picture hangs there twice before all have been up

const another = dice => {
  if (!unhung.length) unhung = [9, 10, 13, 15, 8, 11, 12, 14]
  return unhung.splice(Math.floor(dice.random() * unhung.length), 1)[0]
}

const picture = (geo, dice, x, y, width, tall) => {
  const tint = dice.pick([[1.6, 1.1, .5], [.5, .3, .18], [.12, .1, .09]])
  const height = .035
  geo.set(TIMBER, tint, CLEAN).slab(x - width / 2, y - tall / 2, 0, x + width / 2, y - tall / 2 + height, .025, .005)
    .slab(x - width / 2, y + tall / 2 - height, 0, x + width / 2, y + tall / 2, .025, .005).slab(x - width / 2,
      y - tall / 2, 0, x - width / 2 + height, y + tall / 2, .025, .005).slab(
      x + width / 2 - height,
      y - tall / 2,
      0,
      x + width / 2,
      y + tall / 2,
      .025,
      .005
    )
  geo.set(PAPER, [1, .95, .82], { rust: 0, grow: 0, variant: another(dice) }).slab(x - width / 2 + height,
    y - tall / 2 + height, 0, x + width / 2 - height, y + tall / 2 - height, .008, 0)
}

export function upside(kit, PROPS) {
  unhung = []
  const { site: otherSite, geo, width, depth, height: roomHeight } = kit
  const dice = diceFor('overgrown', otherSite.seed)
  const site = { ...otherSite, dice, use() {}, surf() {}, lamp() {}, stash() {}, part(part, kind, draw) {
    draw()
  } }
  const farY = roomHeight - .1
  const x = width / 2
  const z = depth / 2
  const wood = dice.pick([[.62, .36, .19], [.36, .19, .1], [.85, .56, .3]])
  const seat = dice.pick([[.6, .16, .1], [.16, .32, .28], [.55, .42, .15]])
  geo.own(dice)
  geo.push().move(x, farY, z).rotZ(Math.PI)
  const rug = dice.pick([[.5, .13, .09], [.12, .22, .32]])
  const firstVertex = geo.vertexCount
  geo.set(FABRIC, rug, CLEAN).sheet(40, 2, (u, v) => {
    const angle = u * TAU
    return [Math.cos(angle) * v * 1.3, .004, Math.sin(angle) * v * 1.3]
  }).laid(firstVertex, 3)
  geo.set(FABRIC, [.75, .62, .38], CLEAN)
  for (const place of [1.18, .8]) {
    const vertexCount = geo.vertexCount
    geo.sheet(40, 1, (u, v) => {
      const angle = u * TAU
      const radius = place + (v - .5) * .05
      return [Math.cos(angle) * radius, .0065, Math.sin(angle) * radius]
    }).laid(vertexCount, 3)
  }
  // one of them pushed back, as if somebody had got up
  laid(geo, dice, wood)
  chair(geo, dice, .03, -.8, Math.PI + .1, wood, seat)
  const out = dice.between(.15, .45)
  chair(geo, dice, .1 + out * .4, .82 + out * .3, out, wood, seat)
  // the way he went
  geo.set(CARPET, [.13, .1, .08], CLEAN)
  for (let i = 0; i < 7; i++) {
    const depth = i % 2 ? 1 : -1
    const points = [.45 + i * .3 * Math.min(1, x / 3), 1.15 - i * .05]
    if (points[0] > x - .5) break
    geo.push().move(points[0], .009, points[1] + depth * .08).rotY(-1.4 + dice.between(-.1, .1))
    for (const [inner, outer, y] of [[.045, .085, -.05], [.034, .042, .085]]) {
      geo.sheet(12, 1, (u, v) => {
        const angle = u * TAU
        return [Math.cos(angle) * v * inner, 0, Math.sin(angle) * v * outer + y]
      })
    }
    geo.pop()
  }
  geo.pop()
  const order = dice.shuffle(['sofa', 'bookshelf', 'sideboard', 'piano'])
  let count = 0
  kit.each((u, i) => {
    geo.push().move(0, farY, 0).rotZ(Math.PI)
    const what = order[count++]
    geo.solid = false
    if (what === 'sideboard') {
      sideboard(geo, dice, wood)
      picture(geo, dice, 0, 1.55, .5, .7)
      lathe(geo, [.6, .2, .12], PAINTED, .45, .835, .24, [[.05, 0], [.09, .06], [.07, .15], [.03, .2], [.04, .23]], 20)
    } else if (!what) {
      picture(geo, dice, -.7, 1.5, .44, .62)
      picture(geo, dice, 0, 1.56, .5, .7)
      picture(geo, dice, .72, 1.5, .62, .44)
    } else {
      PROPS[what](site)
      if (what === 'sofa') {
        picture(geo, dice, -.5, 1.5, .44, .62)
        picture(geo, dice, .3, 1.52, .62, .44)
      }
    }
    geo.pop()
  })
  // what they would call the ceiling: a plaster rose, and the lamp that hangs up from it
  const farX = x
  const farZ = z
  geo.set(CERAMIC, [.95, .9, .78], { rust: 0, grow: .05, variant: 4 }).lathe(farX, 0, farZ, [[.36, .004], [.34, .02], [
    .3,
    .022
  ], [
    .27,
    .036
  ], [.2, .03], [.17, .05], [.07, .055], [.05, .075], [0, .08]], 36)
  for (let i = 0; i < 16; i++) {
    const angle = i * TAU / 16
    geo.blob(farX + Math.cos(angle) * .235, .034, farZ + Math.sin(angle) * .235, .026, .012, .026, 8, 0)
  }
  geo.set(MATERIAL.RUBBER, [1.2, .8, .5], CLEAN).cyl([farX, .07, farZ], [farX, .62, farZ], .005, .005, 6, false)
  geo.set(STEEL, BRASS, CLEAN).lathe(farX, .6, farZ, [[.012, 0], [.03, .02], [.035, .06], [.02, .07]], 14)
  const profile = [[.05, .64], [.1, .66], [.21, .78], [.24, .86]]
  geo.set(LAMP, [.5, .26, .09], { variant: 1 }).lathe(farX, 0, farZ, profile, 30)
  geo.set(LAMP, [1, .82, .5], { variant: 1 }).lathe(farX, 0, farZ,
    profile.map(([radius, height]) => [radius - .004, height]).reverse(), 30)
    .blob(farX, .72, farZ, .04, .055, .04, 14, 0)
  otherSite.lamp([farX, 1.2, farZ], [.85, .63, .38], 1, 12)
  geo.back()
  geo.hit(farX, .45, farZ, .44, .9, .44)
  otherSite.use('look', [x, farY - .75, z], { what: 'upside', label: 'The table is laid' })
  otherSite.use('look', [farX, .7, farZ], { what: 'updown', label: 'Hanging lamp' })
}
