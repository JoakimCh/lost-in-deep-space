// What a fan room is for: the blower that feeds the small ducts, and the filters everything has to pass. Drawn round
// the middle of the room, long along x.
import { made } from './made.js'
import { MATERIAL } from './geo.js'
import { Dice } from '../lib/chance.js'
import { TAU } from '../lib/numbers.js'

const { PANEL, STEEL, RUBBER, FABRIC, PAPER, TIMBER } = MATERIAL
const BARE = [1.05, 1.03, .98]
const DARK = [.45, .45, .47]
const WORN = { rust: .25, grow: .1 }

// the inlet looks towards +z, the outlet goes up through the ceiling at -x
function blower(site, geo, dice, height) {
  // a snail: the wall draws away from the wheel all the way round
  const col = dice.pick([[.5, .62, .58], [.86, .66, .24], [.6, .66, .74]])
  const y = 1.08
  const reach = .36
  const skin = { rust: .35, grow: .12 }
  const radiusAt = angle => .52 + .34 * angle / TAU
  const count = geo.low ? 26 : 44
  const at = angle => [Math.cos(Math.PI - angle) * radiusAt(angle), y + Math.sin(Math.PI - angle) * radiusAt(angle)]
  geo.set(PANEL, col, skin)
  const place = Array.from({ length: count + 1 }, (_, i) => at(TAU - i / count * TAU))
  for (let i = 0; i < count; i++) {
    const [turn, next] = [place[i], place[i + 1]]
    const distance = Math.hypot(next[0] - turn[0], next[1] - turn[1])
    const across = [(turn[1] - next[1]) / distance, (next[0] - turn[0]) / distance]
    const side = across[0] * (turn[0]) + across[1] * (turn[1] - y) < 0 ? -1 : 1
    const normal = [across[0] * side, across[1] * side, 0]
    const angle = i * .1
    const corner1 = [turn[0], turn[1], reach]
    const corner2 = [next[0], next[1], reach]
    const corner3 = [next[0], next[1], -reach]
    const corner4 = [turn[0], turn[1], -reach]
    side > 0
      ? geo.quad(corner1, corner2, corner3, corner4, normal, [angle, 0, angle + .1, 0, angle + .1, .72, angle, .72])
      : geo.quad(corner4, corner3, corner2, corner1, normal, [angle, 0, angle + .1, 0, angle + .1, .72, angle, .72])
  }
  for (const side of [-1, 1]) {
    const hole = side > 0 ? .36 : .05
    geo.sheet(count, 1, (u, v) => {
      const angle = (side > 0 ? u : 1 - u) * TAU
      const [farX, farY] = at(angle)
      const end = v
      const holeX = Math.cos(Math.PI - angle) * hole
      const holeY = y + Math.sin(Math.PI - angle) * hole
      return [holeX + (farX - holeX) * end, holeY + (farY - holeY) * end, side * reach]
    })
  }
  // the seams
  geo.set(STEEL, BARE, WORN)
  for (const side of [-1, 1]) geo.tube(place.map(point => [point[0], point[1], side * reach]), .018, 6)
  // the cloth joint that keeps the shaking out of the ducts
  const x1 = -.86
  const deep = .3
  geo.set(PANEL, col, skin).slab(x1, y - .05, -reach, x1 + .46, y + .75, reach, .015).slab(x1 + .02, y + .75, -deep,
    x1 + .44, height, deep, .012)
  geo.set(STEEL, BARE, WORN).slab(x1 - .05, y + .72, -reach - .05, x1 + .51, y + .78, reach + .05, .006).slab(x1 - .03,
    height - .06, -deep - .05, x1 + .49, height, deep + .05, .006)
  geo.set(FABRIC, [.3, .29, .27], { rust: 0, grow: .1 })
  for (let i = 0; i < 4; i++) {
    geo.slab(x1 + .005, y + .95 + i * .06, -deep - .015, x1 + .455, y + 1 + i * .06, deep + .015, .02)
  }
  geo.push().move(0, y, reach)
  geo.set(STEEL, BARE, WORN).push().rotX(Math.PI / 2).lathe(0, 0, 0, [[.36, -.1], [.36, 0], [.42, .07], [.45, .075], [
    .45,
    .06
  ], [.39, 0]], count).pop()
  geo.set(STEEL, [.05, .05, .05], WORN).cyl([0, 0, -.6], [0, 0, -.58], .5, .5, 24)
  site.turning([0, 0, 0], () => {
    const own = geo.dice
    geo.dice = new Dice(7)
    geo.set(STEEL, [.8, .78, .72], { rust: .3, grow: 0 })
    const count = geo.low ? 14 : 26
    for (let i = 0; i < count; i++) {
      geo.push().rotZ(i / count * TAU).move(0, .31, -.2).rotY(.5)
      geo.slab(-.004, -.045, -.16, .004, .045, .16, .002)
      geo.pop()
    }
    geo.cyl([0, 0, -.38], [0, 0, -.36], .36, .36, 26).cyl([0, 0, -.36], [0, 0, -.1], .05, .035, 12)
    for (let i = 0; i < 3; i++) {
      geo.push().rotZ(i * TAU / 3)
      geo.slab(-.014, 0, -.06, .014, .34, -.045, .003)
      geo.pop()
    }
    geo.dice = own
  }, 'z')
  geo.set(STEEL, BARE, WORN)
  for (const place of [.1, .2, .3, .4]) {
    geo.tube(
      Array.from({ length: 29 }, (_, i) => [Math.cos(i / 28 * TAU) * place, Math.sin(i / 28 * TAU) * place, .085]),
      .0045,
      4
    )
  }
  for (let i = 0; i < 4; i++) {
    geo.cyl([Math.cos(i * .785) * .42, Math.sin(i * .785) * .42, .085], [-Math.cos(i * .785) * .42,
      -Math.sin(i * .785) * .42, .085], .006, .006, 5)
  }
  geo.pop()
  // the frame on springs, and the motor that drives it through a belt
  geo.set(STEEL, DARK, { rust: .45, grow: .1 })
  for (const side of [-1, 1]) geo.slab(-.85, .1, side * .36 - .04, 1.55, .19, side * .36 + .04, .006)
  for (const x of [-.75, .35, 1.45]) {
    geo.slab(x - .04, .1, -.36, x + .04, .18, .36, .005)
    for (const side of [-1, 1]) {
      geo.cyl([x, 0, side * .36], [x, .02, side * .36], .07, .07, 10)
      geo.tube(
        Array.from({ length: 22 },
          (_, i) => [x + Math.cos(i * 1.1) * .035, .02 + i * .0038, side * .36 + Math.sin(i * 1.1) * .035]),
        .006,
        4
      )
    }
  }
  geo.slab(-.1, .19, -.33, .1, .34, .33, .01)
  geo.set(PANEL, [.28, .36, .46], WORN).push().move(1.15, .47, .1).rotX(Math.PI / 2)
  geo.lathe(0, -.28, 0, [[0, 0], [.13, 0], [.19, .03], [.2, .07], [.2, .46], [.19, .5], [.1, .53], [0, .53]], 24)
  geo.pop()
  for (let i = 0; i < 12; i++) {
    const angle = i * TAU / 12
    geo.push().move(1.15, .47, 0).rotZ(angle)
    geo.slab(-.006, .19, -.12, .006, .225, .3, .002)
    geo.pop()
  }
  geo.slab(.98, .19, -.16, 1.32, .27, .34, .01).slab(1.07, .66, -.02, 1.23, .76, .16, .01)
  const depth = -.52
  const pulley = (x, farY, radius0) =>
    geo.set(STEEL, [.75, .74, .7], WORN).cyl([x, farY, depth - .035], [x, farY, depth + .035], radius0, radius0, 26)
      .cyl([x, farY, depth - .045], [x, farY, -.3], .025, .025, 10)
  pulley(0, y, .3)
  pulley(1.15, .47, .1)
  {
    const turn = Math.atan2(.47 - y, 1.15)
    const distance = Math.hypot(1.15, .47 - y)
    const lean = Math.asin(.2 / distance)
    geo.set(RUBBER, [.35, .35, .35], { rust: 0, grow: 0 })
    for (const side of [-1, 1]) {
      const angle = turn + side * (Math.PI / 2 - lean)
      geo.push()
      const points = [Math.cos(angle) * .3, y + Math.sin(angle) * .3]
      const end = [1.15 + Math.cos(angle) * .1, .47 + Math.sin(angle) * .1]
      for (const place of [-.017, .017]) {
        geo.cyl([points[0], points[1], depth + place], [end[0], end[1], depth + place], .011, .011, 6, false)
      }
      geo.pop()
    }
  }
  geo.set(PANEL, [1.05, .78, .15], { rust: .5, grow: .05 }).slab(-.36, y - .02, depth - .075, .36, y + .02,
    depth - .068, .003)
    .slab(1.0, .45, depth - .075, 1.3, .49, depth - .068, .003)
  geo.set(STEEL, BARE, WORN).tube([[1.15, .76, .07], [1.15, .95, .07], [1.35, 1.0, .07], [1.6, .6, .07], [1.6, .02,
    .07]], .014, 6)
  geo.hit(-.05, .95, 0, 1.7, 1.9, 1)
  geo.hit(-.63, height / 2, 0, .5, height, .66)
  geo.hit(1.15, .4, 0, .75, .8, 1)
}

// a cassette: paper folded in and out in a frame. dirt: 0 as delivered, 1 no air gets through any more
function pleats(geo, dice, x, y, z, wide, height, dirt, face) {
  const folds = geo.low ? 9 : 15
  const firstVertex = geo.vertexCount
  const phase = dice.between(0, 6)
  geo.set(FABRIC, [1, 1, 1], { rust: 0, grow: .05 }).sheet(folds * 2, 6, (u, v) => {
    const stripe = Math.round(u * folds * 2)
    const farX = (u - .5) * wide * .92
    return [x + (face > 0 ? farX : -farX), y + (v - .5) * height * .92,
      z + face * ((stripe & 1 ? .028 : .062) + .004 * Math.sin(v * 9 + phase + stripe))]
  }).paint(firstVertex, (u, v) => {
    const stripe = Math.round(u * folds * 2) & 1
    const deep = Math.min(1, dirt * (.65 + .5 * v + .25 * Math.sin(u * 5 + phase)))
    return [0, 1, 2].map(i => (1.15 - i * .05) * (1 - deep) * (stripe ? .7 : 1) + [.06, .052, .045][i] * deep)
  })
}

const cassette = (geo, dice, x, y, z, width, height, dirt) => {
  geo.set(TIMBER, [1.3, 1, .7], { rust: 0, grow: .05 }).slab(x - width / 2, y - height / 2, z - .07, x + width / 2,
    y - height / 2 + .025, z + .07, .004).slab(x - width / 2, y + height / 2 - .025, z - .07, x + width / 2,
      y + height / 2, z + .07, .004).slab(x - width / 2, y - height / 2, z - .07, x - width / 2 + .025, y + height / 2,
      z + .07, .004).slab(x + width / 2 - .025, y - height / 2, z - .07, x + width / 2, y + height / 2, z + .07, .004)
  for (const side of [-1, 1]) pleats(geo, dice, x, y, z, width, height, side > 0 ? dirt : dirt * .55, side)
}

export function fanroom(...args) {
  return made('iron', drawFanroom, args)
}

function drawFanroom({ site, geo, dice }, fullHeight, halfLong) {
  const own = geo.dice
  geo.dice = new Dice(dice.whole(0, 1e9))
  geo.push().move(-halfLong + 1.1, 0, 0)
  blower(site, geo, dice, fullHeight)
  geo.pop()
  // the wall of filters: three across, two high, and somebody was half way through changing them
  const x = Math.min(halfLong - 1.35, 1.7)
  const wide = .72
  const tall = .84
  geo.push().move(x, 0, 0)
  geo.set(STEEL, DARK, { rust: .35, grow: .1 })
  for (const width of [-1.5, -.5, .5, 1.5]) {
    geo.slab(width * (wide + .05) - .022, 0, -.09, width * (wide + .05) + .022, 1.98, .09, .005)
  }
  for (const y of [.12, 1.02, 1.93]) geo.slab(-1.18, y - .03, -.09, 1.18, y + .03, .09, .005)
  for (const side of [-1, 1]) geo.slab(side * 1.155 - .05, 0, -.36, side * 1.155 + .05, .05, .36, .006)
  const gone = dice.whole(0, 5)
  const fresh = dice.whole(0, 5)
  for (let i = 0; i < 6; i++) {
    const width = (i % 3 - 1) * (wide + .05)
    const height = .58 + (i / 3 | 0) * .9
    if (i === gone) continue
    cassette(geo, dice, width, height, 0, wide, tall, i < fresh ? dice.between(.05, .2) : dice.between(.8, 1))
    geo.solid = false
    geo.set(PAPER, [1, .95, .8], { rust: 0, variant: 99 }).slab(width - .09, height - tall / 2 + .002, .071,
      width + .09, height - tall / 2 + .024, .073, 0)
    geo.solid = true
  }
  geo.hit(0, 1, 0, 2.4, 2, .2)
  // the one that came out, leaning against the rest
  geo.push().move(dice.between(.2, .5), 0, .5).rotX(-.26)
  cassette(geo, dice, 0, .44, 0, wide, tall, 1)
  geo.pop()
  geo.hit(.35, .4, .45, .75, .8, .3)
  geo.push().move(-.75, 0, .75).rotY(dice.between(-.3, .3))
  for (let i = 0, count = dice.whole(1, 3); i < count; i++) {
    geo.push().move(dice.between(-.02, .02), .08 + i * .15, 0).rotX(Math.PI / 2)
    cassette(geo, dice, 0, 0, 0, wide, tall * .9, 0)
    geo.pop()
  }
  geo.hit(0, .2, 0, .74, .4, .78)
  geo.pop()
  geo.pop()
  geo.dice = own
  site.use('look', [x, 1.3, .15], { what: 'filters', label: 'The filters' })
}
