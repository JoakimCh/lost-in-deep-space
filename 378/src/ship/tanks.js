// Pressure tanks: a welded shell on three feet, with a manhole, a level glass, a drain cock and the line that goes away
// through the ceiling.
import { made } from './made.js'
import { MATERIAL } from './geo.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'
import { TAU } from '../lib/numbers.js'
import * as V from '../lib/vectors.js'

const { STEEL, CERAMIC } = MATERIAL
const PAINT = [[.36, .42, .27], [.72, .54, .13], [.62, .64, .6], [.28, .38, .44], [.5, .17, .11], [.2, .24, .24]]
const LIQUIDS = [['WATER', [.1, .22, .2]], ['COOLANT', [.06, .24, .13]], ['BRINE', [.2, .2, .15]], ['OIL', [.16, .09,
  .03]], ['GREY WATER', [.12, .13, .1]], ['FEED', [.2, .15, .05]]]
export function tank(...args) {
  return made('iron', tank_, args)
}

function tank_(site, x, { pipe, valve, gauge, rose }) { // upright, its middle .65 from the wall
  const { geo } = site
  const dice = diceFor('plant tank', site.seed, ...geo.spot([x, 0, 0]))
  const tankRadius = dice.between(.42, .53)
  const y0 = .3
  const tall = Math.min(site.height - .75, 2.35)
  const farZ = .65
  const tint = dice.pick(PAINT)
  const [name, juice] = dice.pick(LIQUIDS)
  const painted = { rust: .55, grow: .16, variant: 4 }
  const worn = { rust: .5, grow: .1 }
  const at = (angle, y, radius) => [x + Math.sin(angle) * radius, y, farZ + Math.cos(angle) * radius]
  site.hold?.('water', x, tall / 2 + .1, farZ, tankRadius * 2, tall - .3, tankRadius * 2)
  geo.own(dice)
  const dome = [[0, 0], [.35, .012], [.62, .04], [.82, .085], [.94, .14], [1, .21]]
  geo.set(CERAMIC, tint, painted).lathe(x, 0, farZ, [...dome.map(([share, end]) => [share * tankRadius, y0 + end]), [
    tankRadius,
    y0 + .24
  ], [tankRadius, tall * .55], [tankRadius, tall - .24],
    ...dome.slice().reverse().map(([share, end]) => [share * tankRadius, tall - end])], 36)
  // welds
  const hoop = (y, radius, hereY) =>
    geo.tube(Array.from({ length: 37 }, (_, i) => at(i / 36 * TAU, y, hereY)), radius, 5)
  geo.set(CERAMIC, tint.map(v => v * .8), painted)
  for (const y of [y0 + .225, tall * .52, tall - .225]) hoop(y, .009, tankRadius + .001)
  geo.tube([at(2.3, y0 + .23, tankRadius), at(2.3, tall - .23, tankRadius)], .007, 5)
  for (let i = 0; i < 3; i++) {
    const angle = i * TAU / 3 + .55
    const points = at(angle, 0, tankRadius * .84)
    geo.set(STEEL, [.42, .42, .42], worn).tube([[points[0], 0, points[2]], [points[0], y0 + .2, points[2]]], .038, 8)
    geo.slab(points[0] - .075, 0, points[2] - .075, points[0] + .075, .014, points[2] + .075, .003)
    for (const side of [-1, 1]) {
      geo.cyl([points[0] + side * .053, .014, points[2] + side * .05], [points[0] + side * .053, .028,
        points[2] + side * .05], .012, .012, 6)
    }
  }
  // the manhole
  {
    const y = tall * .66
    const FRONT = farZ + tankRadius
    geo.set(CERAMIC, tint.map(v => v * .9), painted).cyl([x, y, FRONT - .07], [x, y, FRONT + .045], .165, .165, 26)
    geo.set(CERAMIC, tint.map(v => v * .7), painted).cyl([x, y, FRONT + .045], [x, y, FRONT + .062], .2, .2, 28).cyl([x,
      y, FRONT + .066], [x, y, FRONT + .084], .2, .195, 28).tube([[x - .06, y - .05, FRONT + .08], [x - .06, y - .05,
        FRONT + .12], [x + .06, y - .05, FRONT + .12], [x + .06, y - .05, FRONT + .08]], .009, 6)
    geo.set(STEEL, [.5, .48, .44], worn)
    for (let i = 0; i < 12; i++) {
      const angle = i / 12 * TAU
      geo.cyl([x + Math.cos(angle) * .18, y + Math.sin(angle) * .18, FRONT + .082], [x + Math.cos(angle) * .18,
        y + Math.sin(angle) * .18, FRONT + .098], .0125, .0125, 6)
    }
  }
  // how much is left
  {
    const angle = .82
    const lower = y0 + .32
    const upper = tall * .82
    const level = lower + (upper - lower) * dice.between(.1, .75)
    const place = y => at(angle, y, tankRadius + .075)
    geo.set(STEEL, [1.2, 1.15, 1], { rust: .25 })
    for (const y of [lower, upper]) {
      geo.cyl(at(angle, y, tankRadius - .02), place(y), .014, .014, 8).cyl([place(y)[0], y - .03, place(y)[2]], [
        place(y)[0],
        y + .03,
        place(y)[2]
      ], .021, .021, 10)
    }
    geo.set(CERAMIC, juice, { rust: 0, grow: 0, variant: 2 }).cyl(place(lower + .02), place(level), .0125, .0125, 10)
    geo.set(CERAMIC, [.5, .53, .5], { rust: 0, grow: 0, variant: 2 }).cyl(place(level), place(upper - .02), .0125,
      .0125, 10)
    geo.set(STEEL, [.9, .88, .8], { rust: .2 })
    for (const place of [-.02, .02]) {
      const end = at(angle + place / tankRadius, 0, tankRadius + .076)
      geo.cyl([end[0], lower, end[2]], [end[0], upper, end[2]], .004, .004, 5, false)
    }
  }
  {
    const depth = farZ + tankRadius
    const y = y0 + .3
    geo.set(STEEL, [.7, .68, .64], worn).cyl([x, y, depth - .04], [x, y, depth + .12], .028, .028, 12).cyl([x, y,
      depth + .005], [x, y, depth + .02], .055, .055, 16).blob(x, y, depth + .12, .045, .05, .045, 12, 0).tube([[x, y,
        depth + .12], [x, y - .1, depth + .13], [x, y - .16, depth + .13]], .022, 9)
    geo.push().move(x, y + .1, depth + .12).rotX(-Math.PI / 2)
    valve({ geo }, 0, 0, 0, .07)
    geo.pop()
  }
  {
    const from = geo.vertexCount
    const height = .1
    const middle = geo.point([x, 0, farZ])
    const z = geo.point([x, 0, farZ + 1]).map((v, i) => v - middle[i])
    const right = geo.point([x + 1, 0, farZ]).map((v, i) => v - middle[i])
    const light = tint[0] + tint[1] + tint[2] > 1.15
    geo.push().move(x, tall * .4, farZ)
    text(geo, name, 0, 0, 0, height, tint.map(v => v * (light ? .8 : .3)), { ink: light ? 1 : 0, pad: .25 })
    geo.pop()
    for (let vertex = from; vertex < geo.vertexCount; vertex++) {
      const pos = [0, 1, 2].map(axis => geo.pos[vertex * 3 + axis] - middle[axis])
      const angle = V.dot(pos, right) / tankRadius
      for (const place of [0, 2]) {
        geo.pos[vertex * 3 + place] = middle[place] +
          (right[place] * Math.sin(angle) + z[place] * Math.cos(angle)) * (tankRadius + .004)
      }
    }
  }
  {
    const end = at(-.75, tall * .8, tankRadius + .05)
    geo.set(STEEL, [.9, .88, .8], worn).cyl(at(-.75, tall * .8, tankRadius - .02), end, .014, .014, 8).cyl([end[0],
      end[1], end[2]], [end[0], end[1] + .06, end[2]], .012, .012, 8)
    gauge(site, end[0], end[1] + .12, end[2] + .03)
  }
  geo.set(STEEL, [.7, .68, .64], worn).cyl([x, tall - .02, farZ], [x, tall + .05, farZ], .1, .1, 18).cyl([x,
    tall + .055, farZ], [x, tall + .08, farZ], .1, .1, 18)
  pipe(site, [[x, tall + .05, farZ], [x, site.height - .25, farZ], [x, site.height - .25, .05]], .06)
  rose(geo, x, site.height - .25, .055, .1)
  geo.back()
  geo.hit(x, 1, farZ, tankRadius * 1.8, 2.2, tankRadius * 1.8)
}
