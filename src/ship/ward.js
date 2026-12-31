// The sickbay's couch: a pumped column on castors, a frame in two parts with the back raised, rails that fold, a drip
// stand and the lamp over it. Head end at the wall (small z).
import { MATERIAL, curve } from './geo.js'
import { cushion } from './cushion.js'
import { pillow, blanket } from './bedding.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'
import { TAU } from '../lib/numbers.js'
import * as V from '../lib/vectors.js'

const { STEEL, CERAMIC, RUBBER, PAPER, FABRIC, LAMP } = MATERIAL
const WORN = { rust: .25, grow: .08 }
const PAINTED = { rust: .35, grow: .14, variant: 4 }
const WHITE = [.78, .76, .7]
const CHROME = [1.35, 1.35, 1.3]
const HEM = [[.8, .78, .7], [.5, .66, .62], [.56, .62, .7]]

const castor = (geo, x, z, angle) => {
  geo.push().move(x, 0, z).rotY(angle)
  geo.set(RUBBER, [1.2, 1.2, 1.2]).cyl([-.012, .042, -.03], [.012, .042, -.03], .042, .042, 14)
  geo.set(STEEL, CHROME, WORN).cyl([-.016, .042, -.03], [.016, .042, -.03], .016, .016, 8)
  for (const side of [-1, 1]) {
    geo.quad([side * .019, .03, -.045], [side * .019, .03, -.01], [side * .019, .1, .012], [side * .019, .1, -.03], [
      side,
      0,
      0
    ]).quad([
      side * .019,
      .1,
      -.03
    ], [side * .019, .1, .012], [side * .019, .03, -.01], [side * .019, .03, -.045], [-side, 0, 0])
  }
  geo.cyl([0, .095, 0], [0, .12, 0], .024, .024, 10)
  geo.pop()
}

// a sheet with a temperature curve, facing +z, (x, y) its middle
export function chart(geo, dice, x, y, z, width, height, name) {
  geo.set(PAPER, [1, .97, .88], { rust: 0, grow: .03, variant: 99 }).slab(x - width / 2, y - height / 2, z,
    x + width / 2, y + height / 2, z + .001, 0)
  text(geo, name, x - width * .22, y + height * .41, z + .0014, height * .1, [1, .97, .88], { ink: 1, pad: 0 })
  const farZ = z + .0018
  const bar = (x0, right, bottom, top, tint) => {
    geo.set(CERAMIC, tint, { rust: 0, grow: 0, variant: 2 }).quad([x0, bottom, farZ], [right, bottom, farZ], [right,
      top, farZ], [
      x0,
      top,
      farZ
    ], [0, 0, 1])
  }
  const left = x - width * .42
  const right = x + width * .42
  const bottom = y - height * .12
  const upper = y + height * .32
  for (let i = 0; i < 6; i++) {
    bar(left, right, bottom + (upper - bottom) * i / 5, bottom + (upper - bottom) * i / 5 + height * .003, [.45, .62,
      .68])
  }
  for (let i = 0; i < 9; i++) {
    bar(left + (right - left) * i / 8, left + (right - left) * i / 8 + height * .003, bottom, upper, [.45, .62, .68])
  }
  const count = 16
  const top = dice.between(3, 7)
  const at = i => bottom + (upper - bottom) * (.24 + .62 * Math.exp(-(((i - top) / 2.6) ** 2)) + (i & 1 ? .05 : -.03))
  const place = Array.from({ length: count + 1 }, (_, i) => [left + (right - left) * i / count, at(i)])
  const thick = height * .008
  geo.set(CERAMIC, [.62, .1, .07], { rust: 0, grow: 0, variant: 2 })
  for (let i = 0; i < count; i++) {
    const [x0, y0] = place[i]
    const [x1, y1] = place[i + 1]
    geo.quad([x0, y0 - thick, farZ + .0003], [x1, y1 - thick, farZ + .0003], [x1, y1 + thick, farZ + .0003], [x0,
      y0 + thick, farZ + .0003], [0, 0, 1])
  }
  // and what was written under it
  for (let i = 0; i < 5; i++) {
    bar(left, left + (right - left) * dice.between(.45, 1), y - height * (.2 + i * .055), y - height * (.19 + i * .055),
      [.2, .22, .3])
  }
}

// five feet, a pole with two hooks, and what is left in the bag
export function drip(site, dice, x, z, to, bag = true) {
  const { geo } = site
  const height = 1.95
  for (let i = 0; i < 5; i++) {
    const angle = i * TAU / 5 + .3
    const points = [x + Math.cos(angle) * .24, z + Math.sin(angle) * .24]
    geo.set(STEEL, CHROME, WORN).tube([[x, .15, z], [x + Math.cos(angle) * .12, .125, z + Math.sin(angle) * .12], [
      points[0],
      .09,
      points[1]
    ]], .012, 6)
    castor(geo, points[0], points[1], dice.between(0, 6))
  }
  geo.set(STEEL, CHROME, WORN).cyl([x, .12, z], [x, 1.1, z], .014, .014, 10).cyl([x, 1.1, z], [x, height, z], .009,
    .009, 8)
  geo.set(RUBBER, [1.3, 1.3, 1.3]).cyl([x, 1.06, z], [x, 1.13, z], .023, .023, 12)
  geo.set(STEEL, CHROME, WORN)
  for (const side of [-1, 1]) {
    geo.tube(
      curve([[x, height - .01, z], [x + side * .08, height + .03, z], [x + side * .13, height + .01, z], [
        x + side * .135,
        height - .03,
        z
      ], [
        x + side * .115,
        height - .03,
        z
      ]], 10),
      .005,
      6
    )
  }
  if (!bag) return
  const farX = x + .125
  const y = height - .06
  const sag = dice.between(.25, .8)
  const bottom = side => (u, v) => {
    const across = (u - .5) * 2
    const round = Math.sqrt(Math.max(0, 1 - across * across)) * Math.sin(Math.min(1, v * 1.08 + .04) * Math.PI) ** .5
    return [farX + side * across * .055 * (1 - .15 * Math.max(0, v - .85) / .15), y - v * .2,
      z + side * round * (.006 + .016 * v)]
  }
  for (const side of [1, -1]) {
    const firstVertex = geo.vertexCount
    geo.set(CERAMIC, [.5, .5, .4], { rust: 0, grow: 0, variant: 2 }).sheet(12, 12, bottom(side))
    geo.paint(firstVertex, (u, v) => v > sag ? [.42, .4, .2] : [.62, .64, .58])
  }
  geo.set(PAPER, [.9, .9, .82], { rust: 0, grow: 0, variant: 99 }).quad([farX - .03, y - .12, z + .0255], [farX + .03,
    y - .12, z + .0255], [farX + .03, y - .06, z + .022], [farX - .03, y - .06, z + .022], [0, 0, 1])
  geo.set(CERAMIC, [.6, .62, .58], { rust: 0, grow: 0, variant: 2 }).cyl([farX, y - .2, z], [farX, y - .235, z], .004,
    .004, 6).cyl([
      farX,
      y - .235,
      z
    ], [farX, y - .3, z], .01, .009, 10)
  geo.set(CERAMIC, [.5, .5, .42], { rust: 0, grow: 0, variant: 2 }).tube(
    curve([[farX, y - .3, z], [farX + .01, .95, z + .02], [farX + .06, .62, z + .05], [(farX + to[0]) / 2, .56,
      (z + to[2]) / 2], [
      to[0],
      to[1] + .06,
      to[2]
    ], to], 26),
    .0028,
    5
  )
}

export function couch(site) {
  const { geo } = site
  const dice = diceFor('ward bed', site.seed, ...geo.spot([0, 0, 1.1]))
  const farZ = 1.1
  const farY = .545
  const hinge = -.24
  const lift = dice.pick([.12, .45, .62, .8])
  const pad = dice.pick([[.2, .36, .33], [.15, .23, .3], [.3, .12, .08], [.34, .31, .24]])
  geo.own(dice)
  geo.push().move(0, 0, farZ)
  // the foot: a white cover over the pump, and the bellows it rises on
  geo.set(CERAMIC, WHITE, PAINTED)
  const foot = (y0, y1, radius0, radius1, taper) => {
    const vertexStart = geo.vertexCount
    geo.sheet(32, 5, (u, v) => {
      const angle = -u * TAU
      const square = Math.max(Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle))) ** .82
      const scale = v < .75 ? 1 - v / .75 * taper : (1 - taper) * (1 - (v - .75) / .25)
      const y = v < .75 ? y0 + (y1 - y0) * v / .75 : y1
      return [Math.cos(angle) / square * radius0 * scale, y, Math.sin(angle) / square * radius1 * scale]
    })
    for (let firstVertex = vertexStart; firstVertex < geo.vertexCount; firstVertex++) geo.uv[firstVertex * 2] *= 2
  }
  foot(.1, .2, .3, .62, .06)
  foot(.2, .27, .2, .32, .1)
  geo.set(RUBBER, [1.5, 1.5, 1.5])
  {
    const profile = []
    for (let i = 0; i <= 14; i++) profile.push([i % 2 ? .125 : .15, .265 + i * .0165])
    geo.push().move(0, 0, 0)
    geo.lathe(0, 0, 0, profile, 24)
    geo.pop()
  }
  // up and down, by foot
  for (const x of [-.25, .25]) {
    for (const z of [-.54, .54]) castor(geo, x, z, dice.between(0, 6))
  }
  for (const side of [-1, 1]) {
    geo.set(STEEL, CHROME, WORN).tube([[.24, .15, .12 * side], [.4, .115, .12 * side]], .009, 6)
    geo.set(RUBBER, [1.3, 1.3, 1.3]).slab(.36, .1, .12 * side - .045, .45, .125, .12 * side + .045, .008)
  }
  // the frame
  geo.set(CERAMIC, WHITE, PAINTED).slab(-.22, .485, -.3, .22, .515, .34, .01)
  geo.set(STEEL, CHROME, WORN)
  for (const x of [-.32, .32]) geo.slab(x - .014, .5, hinge, x + .014, .545, .92, .004)
  for (const z of [hinge + .03, .3, .9]) {
    geo.slab(-.32, .505, z - .012, .32, .53, z + .012, .003)
  }
  geo.cyl([-.35, .535, hinge], [.35, .535, hinge], .013, .013, 8)
  geo.set(CERAMIC, pad.map(v => v * 1.15), { rust: 0, grow: .1, variant: 4 }).push().move(0, farY, (hinge + .93) / 2)
  const seat = cushion(geo, dice, .7, .075, .93 - hinge - .02, { sag: .012, crown: .006, stepsU: 12, stepsV: 16,
    split: .3, piping: pad })
  geo.pop()
  geo.push().move(0, .535, hinge).rotX(lift)
  geo.set(STEEL, CHROME, WORN)
  for (const x of [-.32, .32]) geo.slab(x - .014, -.035, -.68, x + .014, .008, 0, .004)
  geo.slab(-.32, -.03, -.66, .32, -.006, -.636, .003)
  geo.set(CERAMIC, WHITE, PAINTED).slab(-.33, -.004, -.69, .33, .01, -.01, .004)
  geo.set(CERAMIC, pad.map(v => v * 1.15), { rust: 0, grow: .1, variant: 4 }).push().move(0, .01, -.35)
  cushion(geo, dice, .7, .075, .68, { sag: .014, crown: .006, stepsU: 12, stepsV: 10, split: .2, piping: pad })
  geo.pop()
  geo.set(FABRIC, [.92, .9, .82], { grow: .15 })
  pillow(geo, dice, 0, .088, -.46, dice.between(-.12, .12), .5, .32, .1)
  geo.pop()
  // what holds the back up
  {
    const point = [.0, .3, hinge + .1]
    const end = [0, .535 + Math.sin(lift) * .42 - .03, hinge - Math.cos(lift) * .42]
    geo.set(STEEL, [.5, .5, .5], WORN).cyl([0, .49, -.06], [(0 + end[0]) / 2, (.49 + end[1]) / 2, (-.06 + end[2]) / 2],
      .017, .017, 10)
    geo.set(STEEL, CHROME, WORN).cyl([0, .49, -.06], end, .009, .009, 8)
  }
  // over the foot end, a blanket; a drawn sheet of paper where nobody has lain since
  geo.push().rotY(-Math.PI / 2)
  if (dice.chance(.65)) {
    blanket(geo, dice, () => farY + .08, dice.between(.1, .32), .9, -.36, .36, { drop: dice.between(.14, .26),
      heap: dice.chance(.45) ? .8 : 0, colour: dice.pick(HEM) })
  }
  geo.pop()
  // rails at the sides, one folded down
  {
    const down = dice.whole(0, 2)
    for (const side of [-1, 1]) {
      const lowered = down === (side + 1) / 2
      const y = lowered ? -.3 : 0
      const x = side * .385
      geo.set(STEEL, CHROME, WORN)
      const LEFT = -.12
      const RIGHT = .5
      const lower = .58 + y
      const upper = .84 + y
      const THICK = .05
      geo.tube(
        curve([[x, lower, LEFT], [x, upper - THICK, LEFT], [x, upper, LEFT + THICK], [x, upper, (LEFT + RIGHT) / 2], [x,
          upper, RIGHT - THICK], [x, upper - THICK, RIGHT], [x, lower, RIGHT]], 22),
        .011,
        7
      ).cyl([x, lower + .11, LEFT], [x, lower + .11, RIGHT], .007, .007, 6)
      for (const z of [LEFT, RIGHT]) {
        geo.slab(Math.min(x, side * .33), .505, z - .014, Math.max(x, side * .33), .53, z + .014, .003).slab(x - .012,
          Math.min(.505, lower - .02), z - .016, x + .012, Math.max(.53, lower + .02), z + .016, .004)
      }
    }
  }
  // whose bed it was, at the foot
  geo.set(STEEL, CHROME, WORN).slab(-.12, .3, .93, .12, .61, .937, .003).slab(-.03, .585, .934, .03, .62, .952, .004)
  chart(geo, dice, 0, .4525, .9375, .21, .275, 'CHART')
  drip(site, dice, -.72, -.72, [-.2, .66, .1], dice.chance(.75))
  geo.pop()
  // the lamp: a joint in the ceiling, two arms and a bowl that is turned towards the bed
  const start = [.72, site.height - .16, .55]
  const finish = [.62, 2.28, .72]
  const end = [.12, 2.12, 1.12]
  const normal = V.unit([-.12, -1, .02])
  geo.set(CERAMIC, WHITE, PAINTED).lathe(.72, 0, .55,
    [[.1, site.height], [.1, site.height - .03], [.045, site.height - .07], [.045, site.height - .16], [0,
      site.height - .17]].reverse(), 20).cyl(start, finish, .026, .022, 12).cyl(finish, end, .02, .018, 12)
  geo.set(STEEL, [.55, .55, .55], WORN)
  for (const scale of [finish, end]) geo.blob(...scale, .036, .036, .036, 12, 0)
  geo.push().move(end[0], end[1] - .06, end[2]).rotZ(.12)
  geo.set(STEEL, [.55, .55, .55], WORN).cyl([0, 0, 0], [0, .06, 0], .012, .012, 8)
  geo.set(CERAMIC, WHITE, PAINTED).lathe(0, 0, 0, [[.235, -.1], [.25, -.105], [.255, -.09], [.215, -.03], [.12, .005], [
    0,
    .012
  ]], 30)
  geo.set(CERAMIC, [.95, .94, .88], { rust: .1, grow: 0, variant: 4 }).lathe(0, 0, 0, [[0, -.02], [.11, -.026], [.2,
    -.05], [
    .235,
    -.1
  ]], 30)
  geo.set(STEEL, CHROME, WORN).tube(
    curve([[-.235, -.08, .04], [-.3, -.1, .04], [-.31, -.11, 0], [-.3, -.1, -.04], [-.235, -.08, -.04]], 12),
    .009,
    6
  )
  const variant = site.lampState()
  geo.set(LAMP, variant ? [1, .95, .8] : [.1, .1, .1], { variant }).cyl([0, -.055, 0], [0, -.05, 0], .1, .09, 22)
  geo.set(STEEL, [.6, .6, .6], WORN).cyl([0, -.075, 0], [0, -.056, 0], .05, .035, 14)
  geo.pop()
  if (variant) site.lamp([end[0], end[1] - .25, end[2]], [1, .95, .85], variant, 6)
  geo.back()
  geo.hit(0, .4, farZ, .85, .8, 1.9)
  geo.hit(-.72, 1, farZ - .72, .3, 2, .3)
}
