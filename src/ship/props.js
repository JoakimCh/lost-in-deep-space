// Furniture and machinery. Each prop is built in a local frame: x along the wall, y up, z into the room, origin on the
// floor at the wall.
import { made } from './made.js'
import { basin, deskchair, schoolchair } from './home.js'
import { tank } from './tanks.js'
import { desk } from './desk.js'
import { couch } from './ward.js'
import { carton } from './carton.js'
import { workbench } from './tools.js'
import { bookcase, pew } from './joiner.js'
import { treadmill, weights } from './gear.js'
import { sysOf, picture, alive } from './screens.js'
import { pile } from './pile.js'
import { cell } from './cells.js'
import { MATERIAL, PLAN, curve, plank } from './geo.js'
import { text } from './signs.js'
import { body } from './shops.js'
import { ARM } from './guns.js'
import { turbine } from './turbine.js'
import { cushion } from './cushion.js'
import { pillow, blanket, mattress } from './bedding.js'
import { Dice, diceFor } from '../lib/chance.js'
import * as V from '../lib/vectors.js'

const { PANEL, STEEL, RUBBER, FABRIC, DIRT, SCREEN, LAMP, CERAMIC, GLOW, PAPER, TIMBER } = MATERIAL
const DARK = [.7, .7, .72]
const BONE = [1.15, 1.1, .95]
const RED = [.9, .25, .18]
const YEL = [1.2, .85, .25]
const TEAL = [.55, .85, .8]
const OLIVE = [.8, .85, .55]
const COPPER = [1.5, .85, .55]

export function cable(site, from, to, sag, radius = .012, tint = [1, 1, 1], count = 9) {
  const geo = site.geo
  const middle = V.mul(V.add(from, to), .5)
  middle[1] -= sag
  geo.set(RUBBER, tint, { grow: .6 }).tube(
    curve([from, [(from[0] + middle[0]) / 2, from[1] * .25 + middle[1] * .75, (from[2] + middle[2]) / 2], middle, [
      (to[0] + middle[0]) / 2,
      to[1] * .25 + middle[1] * .75,
      (to[2] + middle[2]) / 2
    ], to], count),
    radius,
    5
  )
}

// Loose bundle dangling from a point, frayed copper ends
export function dangling(site, x0, len, count) {
  const { geo, dice } = site
  for (let i = 0; i < count; i++) {
    const list = len * dice.between(.4, 1)
    const dx = dice.between(-.3, .3)
    const dz = dice.between(-.3, .3)
    const rad = dice.between(.006, .02)
    const start = [x0[0] + dx, x0[1] - list, x0[2] + dz]
    geo.set(RUBBER, dice.pick([[1, 1, 1], [1, 1, 1], [5, .9, .6], [4, 3.4, .8], [1, 2, 4]]), { grow: .7 })
    geo.tube(
      curve([x0, [x0[0] + dx * .2, x0[1] - list * .4, x0[2] + dz * .3], [x0[0] + dx * 1.4, x0[1] - list * .85,
        x0[2] + dz], start], 9),
      rad,
      5
    )
    geo.set(STEEL, COPPER, { rust: .2 }).cyl(start, [start[0] + dice.between(-.02, .02), start[1] - .04, start[2]],
      rad * .5, rad * .2, 5, false)
  }
}

export function pipe(...args) {
  return made('iron', pipe_, args)
}

// straight runs with elbows, flanges and brackets
function pipe_(site, pts, radius, tint = DARK, layer = STEEL) {
  const { geo } = site
  geo.set(layer, tint, { rust: .75 })
  const points = [pts[0]]
  for (let i = 1; i < pts.length - 1; i++) {
    const y0 = V.unit(V.sub(pts[i - 1], pts[i]))
    const dir = V.unit(V.sub(pts[i + 1], pts[i]))
    const bend = radius * 2.2
    for (let index = 0; index <= 4; index++) {
      const u = index / 4
      points.push(V.add(pts[i], V.add(V.mul(y0, bend * (1 - u) * (1 - u)), V.mul(dir, bend * u * u))))
    }
  }
  // for bullets (game/steam.js); i: which line it is part of
  points.push(pts[pts.length - 1])
  geo.tube(points, radius, radius > .06 ? 12 : 8)
  if (site.tubes) {
    const tubeCount = site.tubes.length
    for (let index = 1; index < pts.length; index++) {
      site.tubes.push({ from: geo.point(pts[index - 1]), to: geo.point(pts[index]), radius, index: tubeCount })
    }
  }
  for (let i = 0; i < pts.length - 1; i++) {
    const leg = V.sub(pts[i + 1], pts[i])
    const count = V.len(leg)
    const line = V.unit(leg)
    if (count > 1) {
      for (let index = .5; index < count; index += site.dice.between(1.3, 2.4)) {
        const point = V.add(pts[i], V.mul(line, index))
        geo.set(STEEL, [.8, .7, .6], { rust: .9 }).cyl(V.add(point, V.mul(line, -.025)),
          V.add(point, V.mul(line, .025)), radius * 1.45, radius * 1.45, 12)
      }
    }
  }
}

const front = (...args) => made('wood', front_, args)

// a laminate door: raised frame round a panel, a bar handle on two feet, two hinges
const front_ = (geo, tint, left, right, height, knobX, knobY, up) => {
  const broad = right - left
  const painted = { rust: .3, grow: .16, variant: 4 }
  const width = .05
  geo.set(CERAMIC, tint.map(v => v * .92), painted).slab(left, 0, 0, right, height, .015, .003)
  geo.set(CERAMIC, tint, painted).slab(left, 0, .015, left + width, height, .021, .002).slab(right - width, 0, .015,
    right, height, .021, .002).slab(left + width, 0, .015, right - width, width, .021, .002).slab(left + width,
      height - width, .015, right - width, height, .021, .002)
  geo.set(STEEL, [1.2, 1.2, 1.15], { rust: .3, grow: .05 })
  const x0 = y0 => up ? [knobX, knobY + y0, .05] : [knobX + y0, knobY, .05]
  geo.tube([[...x0(0).slice(0, 2), .02], x0(0), x0(.12), [...x0(.12).slice(0, 2), .02]], .0065, 6)
}

// the collar where a pipe goes into the wall
export const rose = (geo, x, y, z, radius0) => {
  const was = geo.solid
  geo.solid = false
  geo.set(STEEL, [1.3, 1.3, 1.3], { rust: .4 }).cyl([x, y, z - .012], [x, y, z + .008], radius0, radius0 * .92, 18)
  geo.solid = was
}

export function valve(...args) {
  return made('iron', valve_, args)
}

function valve_(site, x, y, z, radius = .11) {
  const { geo } = site
  geo.push().move(x, y, z)
  geo.set(STEEL, DARK, { rust: .9 }).cyl([0, 0, -.1], [0, 0, 0], .02)
  const wheel = () => {
    geo.set(PANEL, RED, { rust: .8 })
    const ring = []
    for (let i = 0; i <= 18; i++) {
      ring.push([Math.cos(i / 18 * 6.2832) * radius, Math.sin(i / 18 * 6.2832) * radius, 0])
    }
    geo.tube(ring, .012, 6)
    for (let i = 0; i < 3; i++) {
      const y0 = i * 1.047
      geo.cyl([Math.cos(y0) * radius, Math.sin(y0) * radius, 0], [-Math.cos(y0) * radius, -Math.sin(y0) * radius, 0],
        .008, .008, 6, false)
    }
  }
  if (site.part) {
    site.part([0, 0, 0], 'spin', wheel, { axis: [0, 0, 1], name: 'handwheel' })
  } else {
    wheel()
  }
  geo.pop()
}

export function gauge(site, x, y, z) {
  const { geo } = site
  geo.set(STEEL, [1.3, 1.2, 1], { rust: .4 }).cyl([x, y, z - .05], [x, y, z], .07, .075, 18)
  geo.push().move(x, y, z)
  dialOf(geo)
  geo.pop()
}

// a white dial, looking along +z: marks round three quarters of it, the last stretch red, a needle
export function dialOf(geo) {
  const smooth = { rust: 0, grow: .05, variant: 2 }
  const at = i => (-135 + i * 27) * Math.PI / 180
  const y0 = geo.point([0, 0, 0])
  const face = (angle, inner, outer, width0, width1, z) => {
    const sine = Math.sin(angle)
    const cosine = Math.cos(angle)
    const pointAt = (radius, wide) => [sine * radius + cosine * wide, cosine * radius - sine * wide, z]
    geo.quad(pointAt(inner, -width0), pointAt(inner, width0), pointAt(outer, width1), pointAt(outer, -width1), [0, 0,
      1])
  }
  geo.set(CERAMIC, [.95, .93, .85], smooth).cyl([0, 0, 0], [0, 0, .003], .06, .06, 18)
  geo.set(CERAMIC, [.04, .04, .04], smooth)
  for (let i = 0; i < 11; i++) face(at(i), i % 5 ? .044 : .038, .052, .0014, .0014, .0035)
  face(at((Math.abs(Math.sin(y0[0] * 12.99 + y0[1] * 78.2 + y0[2] * 37.7)) * 97 % 1) ** 2 * 9), -.012, .044, .0026,
    .0006, .0048)
  geo.set(CERAMIC, [.6, .06, .03], smooth)
  for (const i of [8.5, 9.5]) face(at(i), .0535, .0575, .0125, .0132, .0035)
}

// mode: picture() of its system, 0 a still, or left to chance
export function screen(site, x, y, z, width, height, on, tilt = 0, mode, glow = 1) {
  const { geo, dice } = site
  const nth = site.nth = (site.nth || 0) + 1
  let variant = on ? dice.whole(1, 15) : 0
  if (on) variant = mode ?? (alive(site.seed, nth) || variant)
  geo.push().move(x, y, z).rotX(tilt)
  geo.set(PANEL, [1.15, 1.08, .88], { rust: .15, grow: .4 })
  geo.slab(-width / 2 - .05, -height / 2 - .06, -.3, width / 2 + .05, height / 2 + .05, -.02, .03) // CRT shell
  for (const side of [-1, 1]) {
    geo.slab(side * (width / 2 + .025) - .025, -height / 2 - .06, -.03, side * (width / 2 + .025) + .025,
      height / 2 + .05, .02, .012)
  }
  geo.slab(-width / 2, height / 2, -.03, width / 2, height / 2 + .05, .02, .012)
  geo.slab(-width / 2, -height / 2 - .06, -.03, width / 2, -height / 2, .02, .012)
  geo.set(SCREEN, [1, 1, 1], { variant, grow: on ? .1 : .5 }) // bulging glass
  const rows = 6
  const base = geo.vertexCount
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= rows; i++) {
      const u = i / rows * 2 - 1
      const v = j / rows * 2 - 1
      geo.vertex([u * width / 2, v * height / 2, -.012 + .022 * (1 - (u * u + v * v) / 2)],
        V.unit([u * .25, v * .25, 1]), i / rows, 1 - j / rows)
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < rows; i++) {
      const y0 = base + j * (rows + 1) + i
      geo.tri(y0, y0 + 1, y0 + rows + 2)
      geo.tri(y0, y0 + rows + 2, y0 + rows + 1)
    }
  }
  geo.pane(rows * rows)
  geo.pop()
  // in the colour of the picture. glow 0: a set that brings its own light
  if (on && glow) {
    site.lamp([x, y, z + .25], [[.12, .55, .2], [.5, .27, .06], [.27, .38, .46]][Math.min(2, variant >> 5)], 1, 2.5)
  }
}

export function keys(site, x, y, z, width, depth, rows = 4) {
  const { geo, dice } = site
  geo.set(PANEL, [.75, .72, .62], { rust: .1 }).slab(x - width / 2, y, z - depth / 2, x + width / 2, y + .035,
    z + depth / 2, .01)
  const columns = Math.floor(width / .032)
  geo.solid = false
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < columns; i++) {
      if (!dice.chance(.07)) {
        const knobX = x - width / 2 + (i + .5) * width / columns
        const kz = z - depth / 2 + (j + .5) * depth / rows
        geo.set(CERAMIC, dice.chance(.12) ? [.5, .16, .1] : [.62, .6, .5], { rust: 0, grow: .3 }).box(knobX, y + .042,
          kz, width / columns * .8, .02, depth / rows * .78, .005)
      }
    }
  }
  geo.solid = true
}

export function lights(site, x, y, z, count, rows, dx, dy) { // small indicator lamps
  const { geo, dice } = site
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < count; i++) {
      const on = dice.chance(.35)
      const col = dice.pick([[1, .25, .1], [.2, 1, .3], [1, .7, .15], [.8, .9, 1]])
      geo.set(LAMP, on ? col : [.12, .08, .06], { grow: .1,
        variant: on ? dice.pick([1, 1, dice.whole(2, 250), dice.whole(2, 250)]) : 0 })
      const LEFT = x + i * dx
      const TOP = y + j * dy
      const farZ = z + .007
      const y0 = .0075
      // so small a cylinder falls apart on a phone
      if (geo.low) {
        geo.dice?.random()
        geo.quad([LEFT - y0, TOP - y0, farZ], [LEFT + y0, TOP - y0, farZ], [LEFT + y0, TOP + y0, farZ], [LEFT - y0,
          TOP + y0, farZ], [0, 0, 1])
      } else {
        geo.cyl([LEFT, TOP, z], [LEFT, TOP, z + .008], .009, .006, 7)
      }
    }
  }
}

export function clutter(site, x, y, z, wide, deep, count) { // small things on a surface
  const { geo, dice } = site
  geo.solid = false
  for (let i = 0; i < count; i++) {
    geo.push().move(x + dice.between(-wide, wide) / 2, y, z + dice.between(-deep, deep) / 2).rotY(dice.between(0, 6))
    const kind = dice.whole(0, 6)
    if (kind === 0) {
      geo.set(CERAMIC, dice.pick([BONE, TEAL, [.6, .2, .15]]), { grow: .4 }).lathe(0, 0, 0, [[0, .004], [.034, .003], [
        .038,
        .012
      ], [.04, .09], [.037, .092], [.034, .014], [0, .012]], 12)
    }
    if (kind === 1) {
      geo.set(PAPER, [1, .95, .8], { variant: dice.whole(0, 2), grow: .4 }).box(0, .003 + i * .001, 0, .21, .004, .29,
        .001)
    }
    if (kind === 2) geo.set(RUBBER, [2, 2, 2]).cyl([0, .03, -.06], [0, .03, .06], .03, .03, 10)
    if (kind === 3) {
      geo.set(STEEL, [1.3, 1.3, 1.3], { rust: .7 }).lathe(0, 0, 0, [[0, 0], [.033, 0], [.035, .004], [.033, .1], [.035,
        .106], [0, .104]], 12)
    }
    if (kind === 4) geo.set(PANEL, dice.pick([YEL, RED, DARK])).box(0, .04, 0, .2, .08, .12)
    if (kind === 5) {
      geo.set(STEEL, [1.2, 1.2, 1.2], { rust: .6 }).box(0, .012, 0, .02, .02, .22, .004)
    }
    if (kind === 6) {
      geo.set(GLOW, [.05, .12, .1], { rust: 0 }).lathe(0, 0, 0, [[0, 0], [.03, 0], [.034, .02], [.034, .12], [.012,
        .16], [.012, .2], [0, .2]], 12)
    }
    geo.pop()
  }
  geo.solid = true
}

// The four machines he keeps alive share a control cabinet; what stands beside it tells them apart from across the
// room.
const machineBody = {
  power(site, col) { // a generator: wound copper between ribs, three porcelain insulators
    const { geo } = site
    geo.set(PANEL, col, { rust: .7 }).cyl([-.3, .75, .55], [-.05, .75, .55], .46, .46, 26).cyl([.95, .75, .55], [1.15,
      .75, .55], .46, .46, 26)
    geo.set(STEEL, DARK, { rust: .6 }).cyl([-.05, .75, .55], [.95, .75, .55], .36, .36, 26)
    geo.cyl([1.15, .75, .55], [1.3, .75, .55], .2, .16, 18)
    geo.set(STEEL, [3.2, 1.45, .7], { rust: .15 })
    for (let i = 0; i < 3; i++) {
      for (let index = 0; index < (geo.low ? 2 : 4); index++) {
        geo.cyl([.02 + i * .31 + index * (geo.low ? .11 : .055), .75, .55], [
          .02 + i * .31 + index * (geo.low ? .11 : .055) + (geo.low ? .1 : .048),
          .75,
          .55
        ], .41, .41, 26)
      }
    }
    for (const x of [-.1, .85]) {
      geo.set(STEEL, DARK, { rust: .9 }).slab(x, .16, .3, x + .12, .5, .8, .01)
    }
    for (let i = 0; i < 3; i++) {
      const x = .1 + i * .32
      geo.set(CERAMIC, [1.5, 1.35, 1.1], { rust: .1 }).lathe(x, 1.12, .55, [[.05, 0], [.1, .03], [.05, .07], [.09, .1],
        [
          .045,
          .14
        ], [.08, .17], [.03, .21], [0, .22]], 16)
      geo.set(STEEL, [3, 1.4, .7], { rust: .2 })
      pipe(site, [[x, 1.33, .55], [x, 1.62, .5], [x, site.height, .2 + i * .06]], .018, COPPER)
    }
  },
  air(site, col) { // a scrubber: a fan behind a guard, and a wide duct going up
    const { geo } = site
    geo.set(PANEL, col, { rust: .7 }).slab(-.28, .16, .12, 1.25, 1.62, .8, .04)
    geo.set(STEEL, [.25, .26, .27], { rust: .3 }).cyl([.48, .88, .78], [.48, .88, .815], .6, .6, 30)
    geo.solid = false
    geo.set(STEEL, [1.2, 1.2, 1.15], { rust: .5 })
    for (let i = 0; i < 6; i++) {
      const angle = i * 1.047 + .3
      geo.push().move(.48, .88, .83).rotZ(angle)
      geo.push().move(.31, 0, 0).rotX(.5)
      geo.box(0, 0, 0, .46, .19, .012, .004)
      geo.pop()
      geo.pop()
    }
    geo.cyl([.48, .88, .82], [.48, .88, .88], .09, .07, 16)
    geo.set(STEEL, [.8, .8, .8], { rust: .7 })
    for (const index of geo.low ? [.22, .42, .61] : [.15, .27, .38, .5, .61]) {
      const points = []
      for (let i = 0; i <= 26; i++) {
        points.push([.48 + Math.cos(i * .2417) * index, .88 + Math.sin(i * .2417) * index, .92])
      }
      geo.tube(points, index > .6 ? .018 : .007, index > .6 ? 7 : 4)
    }
    for (let i = 0; i < 4; i++) {
      const y0 = i * .785
      geo.cyl([.48 + Math.cos(y0) * .61, .88 + Math.sin(y0) * .61, .92], [.48 - Math.cos(y0) * .61,
        .88 - Math.sin(y0) * .61, .92], .008, .008, 5)
    }
    geo.solid = true
    geo.set(PANEL, [.75, .8, .8], { rust: .6 }).slab(.1, 1.62, .18, .86, site.height, .66, .02)
    geo.set(STEEL, DARK, { rust: .7 })
    for (let y = 2; y < site.height; y += .7) geo.slab(.06, y, .14, .9, y + .05, .7, .008)
  },
  water(site, col) { // a pump: two pressure vessels and a sight glass with something still in it
    const { geo, dice } = site
    for (const x of [.05, .9]) {
      geo.set(PANEL, col, { rust: .7 }).lathe(x, .16, .5, [[.2, 0], [.34, .05], [.36, .14], [.36, 1.12], [.33, 1.24], [
        .22,
        1.33
      ], [0, 1.37]], 24)
      geo.set(STEEL, [1, .95, .9], { rust: .8 })
      for (const y of [.42, 1.1]) geo.cyl([x, y, .5], [x, y + .05, .5], .375, .375, 24)
      pipe(site, [[x, 1.5, .5], [x, 1.85, .45], [.47, 1.85, .4]], .05, COPPER)
    }
    pipe(site, [[.47, 1.85, .4], [.47, site.height, .3]], .07)
    const y = dice.between(.35, .75)
    geo.solid = false
    geo.set(GLOW, [.05, .3, .5], { variant: 1, rust: 0, grow: 0 }).cyl([.47, .5, .84], [.47, .5 + y, .84], .032, .032,
      12)
    geo.set(GLOW, [.02, .035, .045], { variant: 1, rust: 0, grow: 0 }).cyl([.47, .5 + y, .84], [.47, 1.38, .84], .032,
      .032, 12)
    geo.set(STEEL, [2.2, 1.6, .8], { rust: .2 })
    for (const place of [.44, 1.36]) {
      geo.cyl([.47, place, .84], [.47, place + .07, .84], .05, .05, 12).cyl([.47, place + .035, .84], [.47,
        place + .035, .5], .02, .02, 8)
    }
    for (const side of [-1, 1]) {
      geo.cyl([.47 + side * .045, .5, .87], [.47 + side * .045, 1.38, .87], .006, .006, 5)
    }
    geo.solid = true
  },
  heat(site, col) { // an exchanger: a block of fins with a red heart
    const { geo } = site
    geo.set(STEEL, DARK, { rust: .7 }).slab(-.28, .16, .12, 1.25, .34, .9, .02).slab(-.28, 1.36, .12, 1.25, 1.5, .9,
      .02)
    geo.set(GLOW, [1.1, .24, .04], { variant: 1, rust: 0, grow: 0 }).slab(-.2, .36, .42, 1.17, 1.34, .6, .01)
    geo.set(PANEL, col, { rust: .8 })
    const count = geo.low ? 13 : 19
    geo.dice.apart(() => {
      for (let i = 0; i < count; i++) {
        const x = -.25 + i * 1.46 / (count - 1)
        geo.slab(x, .34, .14, x + .022, 1.36, .88, .004)
      }
    })
    geo.set(STEEL, [3, 1.4, .7], { rust: .2 })
    for (const y of [.55, .85, 1.15]) geo.cyl([-.27, y, .8], [1.24, y, .8], .022, .022, 9)
    site.lamp([.5, .85, 1.15], [.9, .26, .06], 1, 3.4)
    pipe(site, [[.1, 1.5, .5], [.1, site.height, .4]], .09)
    pipe(site, [[.85, 1.5, .5], [.85, 1.95, .5], [1.3, 1.95, .3], [1.3, site.height, .3]], .06, COPPER)
  }
}

// The bowl and its cistern, against the wall at x; up: the lid stands open
export function wc(...args) {
  return made('china', wc_, args)
}

function wc_(site, x, up) {
  // the cistern
  const { geo } = site
  const coated = { rust: .2, grow: .2, variant: 4 }
  site.hold?.('water', x, .59, .125, .4, .38, .17, { full: 1 })
  geo.set(CERAMIC, BONE, coated).lathe(x, 0, .42, [[.14, 0], [.13, .03], [.11, .12], [.125, .24], [.18, .34], [.2,
    .385], [.2, .4], [.155, .4], [.13, .33], [.06, .24], [0, .23]], 24).slab(x - .11, .02, .1, x + .11, .36, .36, .03)
    .slab(x - .2, .4, .04, x + .2, .78, .21, .035).slab(x - .21, .775, .03, x + .21, .805, .22, .01)
  geo.set(STEEL, [1.5, 1.5, 1.5], { rust: .2 }).cyl([x, .805, .13], [x, .815, .13], .022, .022, 14)
  site.part([x, .6, .3], 'flush', null, { slide: [0, 0, .13] })
  geo.hit(x, .3, .35, .42, .6, .6)
  const painted = { rust: 0, grow: .1, variant: 4 }
  const was = geo.solid
  geo.solid = false
  geo.set(CERAMIC, [.9, .88, .8], painted)
  geo.tube(Array.from({ length: 27 }, (_, i) => {
    const y0 = -1.95 + i * .15
    return [x + Math.sin(y0 + 3.1416 + 1.57 * 0) * .165, .412, .43 - Math.cos(y0 + 3.1416) * -.185]
  }), .021, 8, true)
  geo.set(CERAMIC, [.12, .16, .15], { ...painted, variant: 2 }).cyl([x, .27, .42], [x, .272, .42], .09, .09, 18)
  site.part([x, .425, .235], 'door', () => {
    geo.push().move(x, .425, .235).rotX(up ? -1.67 : -.0)
    geo.set(CERAMIC, [.93, .91, .84], painted)
    geo.sheet(18, 5, (u, v) => {
      const y0 = u * 6.28319
      const share = v
      return [Math.sin(y0) * .185 * share, .012 + .012 * (1 - share * share), .195 + Math.cos(y0) * .205 * share]
    })
    geo.sheet(18, 5, (u, v) => {
      const y0 = -u * 6.28319
      return [Math.sin(y0) * .185 * v, .004, .195 + Math.cos(y0) * .205 * v]
    })
    geo.pop()
  }, { axis: [1, 0, 0], to: up ? 1.67 : -1.67, open: up ? 1 : 0, name: 'lid', quiet: 1 })
  geo.set(STEEL, [1.4, 1.4, 1.4], { rust: .3 })
  for (const place of [-.07, .07]) {
    geo.cyl([x + place - .018, .425, .23], [x + place + .018, .425, .23], .011, .011, 8)
  }
  pipe(site, [[x + .25, .2, .06], [x + .25, .52, .06], [x + .17, .52, .06]], .011, [1.5, 1.5, 1.5])
  rose(geo, x + .25, .2, .05, .03)
  geo.solid = was
}

// A towel on a hook at (x, y, z): pinched where it hangs, falling open in a few soft folds. facing: which way it faces
export function towel(geo, x, y, z, facing, dice, tint, long = dice.between(.62, .86)) {
  const phase = dice.between(0, 6)
  const line = dice.between(2.3, 3.3)
  const wide = dice.between(.26, .36)
  const lean = dice.between(-.03, .03)
  geo.set(FABRIC, tint, { rust: .15, grow: .22 })
  const surfaceAt = (u, v) => {
    const lay = v ** .6
    const y0 = u * (line + 1.4) * 6.283 + phase
    const wave = .012 + .03 * v ** .5
    const out = Math.abs(u - .5) * 2
    return [x + (u - .5) * (.045 + (wide - .08) * lay) + lean * v + Math.cos(y0) * wave * .5,
      y - v * long * (1 - .1 * out * out + .03 * Math.sin(y0 * .5)),
      z + facing * (.02 + .02 * lay) + Math.sin(y0) * wave]
  }
  geo.sheet(36, 9, surfaceAt, 1).sheet(36, 9, (u, v) => {
    const x0 = surfaceAt(1 - u, v)
    return [x0[0], x0[1], x0[2] - .002]
  }, 1)
}

// A curtain on a rod from x0 to x1: rings, even pleats at the top that loosen on the way down; 'torn' has lost some of
// its rings at one end
export function drape(geo, x0, x1, top, low, z, dice, tint, torn, count = Math.max(4, Math.round(5 + (x1 - x0) * 5))) {
  const phase = dice.between(0, 6)
  const width = x1 - x0
  const amp = Math.min(.05, .16 / width * .16 + .018)
  const sag = u => torn ? Math.max(0, u - .55) ** 2 * 1.5 : 0
  // both sides of it
  geo.set(FABRIC, tint, { rust: .25, grow: .22, variant: 3 })
  const surfaceAt = (u, v) => {
    const y0 = u * count * 6.283 + phase + Math.sin(u * 5 + phase) * v * 1.3
    const wave = amp * (.55 + v * .75)
    return [x0 + width * (u + Math.sin(y0 * .5 + 1) * .01 * v) + Math.cos(y0) * wave * .35,
      top - .03 - sag(u) - (top - low - .03) * v * (1 - .012 * Math.sin(y0 + 1)) + sag(u) * v * .8,
      z + Math.sin(y0) * wave + v * v * .02 * Math.sin(u * 7 + phase)]
  }
  const stepsU = Math.min(72, count * 8)
  const firstVertex = geo.vertexCount
  geo.sheet(stepsU, 10, surfaceAt, width).sheet(stepsU, 10, (u, v) => {
    const x0 = surfaceAt(1 - u, v)
    return [x0[0], x0[1], x0[2] - .002]
  }, width).weave(firstVertex, 3, 3 * (top - low) / width)
  geo.set(STEEL, [1.4, 1.4, 1.35], { rust: .3 })
  for (let i = 0; i <= count; i++) {
    const x = x0 + width * i / count
    if (torn && i / count > .6 && i < count) continue
    geo.tube(
      Array.from({ length: 9 }, (_, i) => [x, top + .006 + Math.cos(i * .7854) * .022, z + Math.sin(i * .7854) * .022]),
      .0028,
      4
    )
  }
}

export const PROPS = {
  terminal(site) { // desk with CRT computer
    const { geo, dice } = site
    const on = dice.chance(.6)
    geo.collide = true
    geo.set(site.timber ? MATERIAL.TIMBER : PANEL, site.timber || site.tint2, { grow: .24 }).slab(-.8, .7, .05, .8, .75,
      .75, .012)
    geo.slab(-.78, 0, .08, -.42, .7, .7, .012)
    geo.collide = false
    geo.set(STEEL, DARK, { grow: .2 }).slab(.74, 0, .1, .78, .7, .14).slab(.74, 0, .64, .78, .7, .68)
    for (let i = 0; i < 3; i++) {
      geo.set(PANEL, site.tint2, { rust: .7 }).slab(-.76, .06 + i * .21, .69, -.44, .25 + i * .21, .715, .008)
      geo.set(STEEL).slab(-.65, .16 + i * .21, .715, -.55, .175 + i * .21, .735, .004)
    }
    geo.hit(0, .4, .4, 1.6, .8, .7)
    const sys = sysOf(site.type, site.seed, (site.nth || 0) + 1)
    screen(site, .1, 1.02, .5, .42, .32, on, -.08, picture(sys))
    keys(site, .1, .75, .66, .46, .15)
    clutter(site, -.5, .75, .4, .4, .4, 3)
    clutter(site, .6, .75, .4, .25, .4, 2)
    cable(site, [.1, .8, .2], [.5, .05, .08], .1)
    cable(site, [.0, .8, .2], [-.3, .02, .06], .1)
    site.use('terminal', [.1, 1, .55], { sid: dice.whole(0, 1e6), system: sys.system, hue: sys.hue, dark: on ? 0 : 1,
      pic: picture(sys) })
    site.surf([-.55, .76, .45])
    PROPS.chair(site, dice.between(-.2, .4), dice.between(.95, 1.3))
  },
  chair(site, x = 0, z = 1) {
    const { geo, dice } = site
    if (Math.min(site.width, site.depth) <= 4) z = Math.min(z, .92)
    geo.push().move(x, 0, z).rotY(dice.between(-1.2, 1.2))
    const down = dice.chance(.25)
    const [foot, top] = deskchair(site)
    if (down) {
      site.part([0, .25, 0], 'tip', () => {
        geo.push().move(0, .25, 0).rotX(1.5)
        foot()
        top()
        geo.pop()
      }, { axis: [1, 0, 0], to: -1.5, slide: [0, -.25, 0], name: 'chair' })
      geo.move(0, .25, 0).rotX(1.5)
    } else {
      foot()
      site.part([0, 0, 0], 'spin', top, { at: [0, .6, .1], name: 'chair' })
    }
    geo.hit(0, .4, 0, .35, .8, .35)
    geo.pop()
  },
  console(site) { // control desk with a bank of screens
    const { dice } = site
    desk(site, { screen, lights, keys, gaugeFlat, dangling })
    if (dice.chance(.7)) {
      site.use('terminal', [0, 1.3, .5], { sid: dice.whole(0, 1e6), ctl: 1, system: 'ship', hue: 'green' })
    }
    PROPS.chair(site, dice.between(-.6, .6), 1.35)
  },
  rack(site) { // server / equipment racks
    const { geo, dice } = site
    site.hold?.('volts', 0, 1.05, .33, 2.3, 2.1, .62)
    for (let index = -1; index <= 1; index++) {
      const x = index * .78
      geo.collide = true
      geo.set(STEEL, DARK, { occlusion: .5 }).slab(x - .36, 0, .05, x + .36, 2.1, .6, .01)
      geo.collide = false
      for (const width of [-.36, .33]) {
        geo.set(PANEL, site.tint2).slab(x + width, 0, .6, x + width + .03, 2.1, .66, .006)
      }
      let y = .08
      while (y < 1.95) {
        const height = dice.pick([.09, .13, .18, .27])
        if (!dice.chance(.18)) {
          geo.set(PANEL, dice.pick([DARK, [.5, .5, .5], site.tint2]), { rust: .4 }).slab(x - .32, y, .6, x + .32,
            y + height - .012, .64 + (dice.chance(.1) ? .12 : 0), .006)
          if (dice.chance(.7)) lights(site, x - .28, y + height * .4, .64, dice.whole(4, 12), 1, .03, .03)
          geo.set(STEEL).slab(x + .2, y + .02, .64, x + .28, y + height - .04, .66, .004)
        } else {
          dangling(site, [x + dice.between(-.2, .2), y + height, .6], .4, 3)
        }
        y += height
      }
      for (let j = 0; j < 4; j++) {
        cable(site, [x + dice.between(-.3, .3), dice.between(.5, 1.9), .65], [x + dice.between(-.3, .3),
          dice.between(.2, 1.6), .65], dice.between(.05, .4), .008,
          dice.pick([[1, 1, 1], [1, 2, 4.5], [5, 1, .8], [4, 3.4, .8]]))
      }
      cable(site, [x, 2.1, .3], [x + dice.between(-.3, .3), site.height, .2], -.1, .025)
    }
  },
  shelf(site) {
    const { geo, dice } = site
    const width = 2.6
    geo.set(PANEL, site.tint2, { rust: .8 })
    for (const x of [-width / 2, 0, width / 2]) {
      for (const z of [.08, .55]) {
        geo.set(STEEL, [.9, .8, .7], { rust: .85 }).slab(x - .02, 0, z - .02, x + .02, 2.05, z + .02, .003)
      }
    }
    for (const y of [.15, .75, 1.35, 1.95]) {
      const sag = dice.chance(.12) ? dice.between(-.12, .12) : 0
      geo.push().rotZ(sag * .5)
      geo.set(STEEL, [1, .95, .85], { rust: .8 }).slab(-width / 2, y, .06, width / 2, y + .03, .57, .004)
      let x = -width / 2 + .2
      while (x < width / 2 - .2) {
        const width = dice.between(.2, .5)
        if (dice.chance(.6)) {
          crate(site, x + width / 2, y + .03, .32, width, dice.between(.15, .42), .4)
        } else {
          clutter(site, x + width / 2, y + .03, .32, width * .8, .3, 2)
          if (dice.chance(.4)) site.surf([x + width / 2, y + .05, .42])
        }
        x += width + .06
      }
      geo.pop()
    }
    geo.hit(0, 1, .32, width, 2, .5)
  },
  crates(site) {
    const { geo, dice } = site
    let x = -1.2
    while (x < 1.2) {
      const width = dice.between(.6, 1)
      const depth = dice.between(.6, .9)
      let y = 0
      for (let index = dice.whole(1, 3); index--;) {
        const height = dice.between(.45, .7)
        geo.push().move(x + width / 2, 0, .1 + depth / 2).rotY(dice.between(-.12, .12))
        const firstIndex = geo.indexCount
        const kind = crate(site, 0, y, 0, width * .95, height, depth)
        geo.hit(0, y + height / 2, 0, width, height, depth)
        if (!index && kind === 'wood') {
          site.crates?.push({ ranges: [firstIndex, geo.indexCount], pos: geo.point([0, y, 0]),
            size: [width, height, depth], hit: geo.colliders.length - 6 })
        }
        geo.pop()
        y += height
      }
      if (dice.chance(.5)) site.surf([x + width / 2, y + .02, .1 + depth / 2])
      x += width + dice.between(.05, .4)
    }
  },
  medbed(site) {
    const { dice } = site
    couch(site)
    screen(site, -1.1, 1.5, .4, .34, .26, dice.chance(.5))
    if (dice.chance(.6)) site.surf([-.1, .73, 1.4])
  },
  // steel drawers on a plinth, a wooden top with a vice, what is used most on hooks above
  toolchest(site) {
    const { geo, dice } = site
    const tint = dice.pick([[.6, .12, .08], [.16, .32, .42], [.85, .6, .12], [.3, .36, .3]])
    const worn = { rust: .7 }
    geo.set(STEEL, DARK, worn).slab(-1.2, 0, .05, 1.2, .1, .55, .01)
    geo.set(PANEL, tint, worn).slab(-1.24, .1, .03, 1.24, .88, .55, .012)
    geo.set(MATERIAL.TIMBER, [1.05, .8, .55], { rust: 0, grow: .1 }).slab(-1.3, .88, .02, 1.3, .94, .64, .01)
    geo.hit(0, .47, .32, 2.56, .94, .6)
    const was = geo.solid
    geo.solid = false
    for (let i = 0; i < 3; i++) {
      for (let j = 0, y = .13; j < (i === 1 ? 5 : 4); j++) {
        const height = i === 1 ? .142 : [.1, .14, .2, .275][3 - j]
        const x = -.8 + i * .8
        const id = site.part([x, y + height / 2, .55], 'slide', () => {
          geo.set(PANEL, tint.map(v => v * .88), worn).slab(x - .37, y, .55, x + .37, y + height - .008, .572, .004)
          geo.set(STEEL, [1.3, 1.3, 1.3], { rust: .4 }).slab(x - .3, y + height - .035, .572, x + .3, y + height - .022,
            .592, .003)
          geo.set(STEEL, DARK, worn).slab(x - .35, y + .01, .2, x + .35, y + .016, .55, 0)
        }, { slide: [0, 0, dice.between(.2, .32)], open: dice.chance(.08) ? 1 : 0, at: [x, y + height / 2, .58],
          name: 'drawer' })
        if (j === 2) site.stash([x, y + .02, .45], id)
        y += height
      }
    }
    geo.push().move(.98, .94, .46)
    geo.set(STEEL, [.5, .62, .7], worn).slab(-.07, 0, -.09, .07, .05, .09, .01).slab(-.055, .05, -.05, .055, .15, 0,
      .008)
      .slab(-.055, .05, .035, .055, .15, .075, .008).cyl([0, .08, .07], [0, .08, .2], .012, .012, 8).cyl([-.08, .08,
        .19], [.08, .08, .19], .006, .006, 6)
    geo.pop()
    geo.set(PANEL, [.62, .64, .58], worn).slab(-1.2, 1.18, .02, 1.2, 1.98, .04, .004)
    for (let i = 0; i < 15; i++) {
      const x = -1.08 + i * .155
      const column = i % 5
      const y = 1.86
      if (dice.chance(.22)) {
        geo.set(STEEL, DARK, worn).cyl([x, y, .04], [x, y, .07], .004, .004, 5)
        continue
      }
      geo.set(STEEL, [1.15, 1.15, 1.18], { rust: .45 })
      if (column === 0) {
        const length = dice.between(.2, .42)
        geo.slab(x - .011, y - length, .05, x + .011, y, .058, .003).cyl([x, y, .05], [x, y, .06], .024, .024, 10).cyl([
          x,
          y - length,
          .05
        ], [x, y - length, .06], .022, .022, 10)
      } else if (column === 1) {
        geo.slab(x - .055, y - .03, .045, x + .055, y + .015, .085, .006)
        geo.set(MATERIAL.TIMBER, [1.3, .95, .6], { rust: 0, grow: .1 }).cyl([x, y - .32, .065], [x, y - .03, .065],
          .014, .011, 8)
      } else if (column === 2) {
        geo.cyl([x, y - .22, .055], [x, y - .08, .055], .004, .004, 6)
        geo.set(CERAMIC, dice.pick([[.8, .15, .1], [.9, .65, .1], [.15, .3, .5]]), { rust: 0, variant: 2 }).cyl([x,
          y - .08, .055], [x, y + .02, .055], .014, .016, 10)
      } else if (column === 3) {
        for (const side of [-1, 1]) {
          geo.tube(
            curve([[x + side * .012, y, .055], [x + side * .004, y - .06, .055], [x + side * .035, y - .13, .055], [
              x + side * .026,
              y - .22,
              .055
            ]], 8),
            .007,
            6
          )
        }
      } else {
        geo.slab(x - .05, y - .3, .05, x + .05, y - .06, .053, .001)
        geo.set(MATERIAL.TIMBER, [1.1, .7, .4], { rust: 0, grow: .1 }).slab(x - .045, y - .06, .045, x + .045, y + .03,
          .062, .008)
      }
    }
    clutter(site, -.2, .94, .36, 1.7, .35, 6)
    geo.solid = was
    site.surf([dice.between(-.9, .6), .95, .4])
  },
  cabinet(site) {
    // what the old, closed front took: the rest of the room must not change
    const { geo, dice: roomDice } = site
    geo.hit(0, .425, .285, 2.4, .85, .53)
    {
      const was = [geo.solid, geo.dice]
      for (let i = 0; i < 9; i++) geo.dice.random()
      geo.dice = diceFor('cupboard front', site.seed)
      geo.solid = false
      geo.set(CERAMIC, site.tint2, { rust: .3, grow: .2, variant: 4 }).slab(-1.2, 0, .02, 1.2, .1, .53, .006).slab(-1.2,
        .1, .02, 1.2, .85, .05, .004).slab(-1.2, .815, .02, 1.2, .85, .55, .006)
      for (let i = 0; i < 5; i++) {
        const x = i ? i === 4 ? 1.19 : -.6 + (i - 1) * .6 : -1.19
        geo.slab(x - .012, .09, .04, x + .012, .83, .548, .004)
      }
      geo.set(CERAMIC, site.tint2.map(v => v * .8), { rust: .3, grow: .1, variant: 4 }).slab(-1.18, .46, .05, 1.18,
        .474, .46, .002)
      geo.solid = true
      geo.slab(-1.15, .02, .06, 1.15, .08, .5, 0)
      ;[geo.solid, geo.dice] = was
    }
    geo.set(CERAMIC, [.6, .62, .6], { rust: .2, grow: .16, variant: 4 }).slab(-1.22, .85, .02, 1.22, .89, .58, .01)
    {
      const was = [geo.dice, geo.solid]
      geo.dice = diceFor('worktop', site.seed)
      geo.solid = false
      geo.slab(-1.22, .89, .02, 1.22, .97, .038, .004)
      geo.set(STEEL, [1.1, 1.1, 1.05], { rust: .4, grow: .1 }).slab(-1.222, .852, .578, 1.222, .888, .584, .001)
      geo.set(RUBBER, [.3, .3, .3], { rust: 0, grow: .1 }).slab(-1.19, 0, .5, 1.19, .09, .505, 0)
      ;[geo.dice, geo.solid] = was
    }
    for (let i = 0; i < 4; i++) { // hung in pairs, so two open away from each other
      const x0 = -1.18 + i * .6
      const list = i % 2 === 0
      const halfX = list ? x0 : x0 + .56
      const dice = diceFor('shelf', site.seed, i, ...geo.spot([x0, 0, 0]))
      const open = dice.chance(.12)
      const angle = (open ? dice.between(.3, 1.5) : 0) * (list ? -1 : 1)
      const jam = !open && dice.chance(.07)
      geo.own(dice)
      const id = site.part([halfX, .1, .555], 'door', () => {
        geo.push().move(halfX, .1, .555)
        if (open) geo.rotY(angle)
        const back = list ? 0 : -.56
        const innerFront = list ? .43 : -.53
        front(geo, site.tint2, back, back + .56, .71, innerFront, .655, 0)
        geo.pop()
      }, { to: open ? -angle : list ? -1.7 : 1.7, open, jam, at: [x0 + .28, .47, .58], name: 'cupboard' })
      for (const y of [.1, .474]) {
        for (let j = 0; j < 3; j++) {
          const x = x0 + .11 + j * .17
          const roll = dice.random()
          if (roll < .3) {
            geo.set(STEEL, dice.pick([[1.2, 1.2, 1.18], [1.8, 1, .55], [.4, .4, .42]]), { rust: .4, grow: 0 }).lathe(x,
              y, .3, [[0, 0], [.075, 0], [.08, .01], [.08, dice.between(.07, .15)], [.074, .1], [.07, .012], [0, .01]],
              14)
          } else if (roll < .5) {
            geo.set(CERAMIC, dice.pick([[.95, .93, .86], [.5, .62, .7], [.85, .7, .45]]), { rust: .05, grow: 0 })
            for (let count = dice.whole(2, 7), height = 0; height < count; height++) {
              geo.lathe(x, y + height * .012, .3, [[0, 0], [.045, 0], [.082, .014], [.08, .018], [.04, .006], [0,
                .006]], 14)
            }
          } else if (roll < .68) {
            geo.set(STEEL, dice.pick([[.9, .3, .2], [.3, .55, .4], [.9, .75, .35]]), { rust: .5, grow: 0 }).cyl([x, y,
              .28], [x, y + .11, .28], .038, .038, 14)
          }
        }
      }
      geo.back()
      if (!open) site.stash([x0 + .3, .48, .42], id, jam)
    }
    geo.set(CERAMIC, site.tint2, { rust: .3, grow: .2, variant: 4 }).slab(-1.2, 1.5, .02, 1.2, 2.2, .06, .006).slab(
      -1.2,
      1.5,
      .02,
      1.2,
      1.52,
      .335,
      .004
    ).slab(-1.2, 2.18, .02, 1.2, 2.2, .335, .004).slab(-1.18, 1.845, .05, 1.18, 1.857, .3, .002)
    for (let i = 0; i < 5; i++) {
      geo.slab(-1.2 + i * .595, 1.5, .02, -1.18 + i * .595, 2.2, .335, .003)
    }
    for (let i = 0; i < 4; i++) {
      const LEFT = -1.18 + i * .6
      const open = roomDice.chance(.3)
      const y0 = open ? roomDice.between(.4, 1.8) : 0
      const id = site.part([LEFT, 1.52, .34], 'door', () => {
        geo.push().move(LEFT, 1.52, .34)
        if (open) geo.rotY(-y0)
        {
          const was = [geo.dice, geo.solid]
          geo.dice = diceFor('cupboard door', site.seed, i)
          geo.solid = false
          front(geo, site.tint2, 0, .57, .66, .545, .05, 1)
          ;[geo.dice, geo.solid] = was
        }
        geo.pop()
      }, { to: open ? y0 : -1.75, open, at: [LEFT + .28, 1.82, .36], name: 'cupboard' })
      const dice = diceFor('cupboard', site.seed, i, ...geo.spot([LEFT, 0, 0]))
      const was = geo.solid
      geo.solid = false
      for (let j = 0; j < 4; j++) {
        const x = LEFT + .09 + j * .125
        const y = j & 1 ? 1.857 : 1.52
        const high = dice.between(.08, .19)
        const radius = dice.between(.025, .045)
        const tint = dice.pick([[.9, .88, .8], [.35, .5, .45], [.75, .4, .22], [.3, .35, .5]])
        if (dice.chance(.75)) {
          geo.set(CERAMIC, tint, { rust: .1, grow: .3 }).lathe(x, y, .2, [[0, 0], [radius, 0], [radius, high * .7], [
            radius * .5,
            high * .85
          ], [
            radius * .5,
            high
          ], [0, high]], 12)
        }
      }
      geo.solid = was
      site.stash([LEFT + .3, 1.525, .23], id)
    }
    clutter(site, 0, .89, .3, 2.2, .4, 8)
    site.surf([roomDice.between(-.9, .9), .9, .35])
    if (roomDice.chance(.5)) site.surf([roomDice.between(-.9, .9), .9, .35])
  },
  galley(site) {
    const { geo, dice } = site
    made('wood', PROPS.cabinet, [site])
    geo.set(STEEL, [1.2, 1.2, 1.2], { rust: .5, grow: .15 }).slab(-.5, .89, .1, .1, .95, .5, .01)
    for (const x of [-.35, -.05]) {
      geo.set(LAMP, [.25, .05, .02], { variant: 0 }).cyl([x, .95, .3], [x, .965, .3], .1, .1, 20)
    }
    site.use('stove', [-.2, 1, .3])
    geo.set(STEEL, [1.1, 1.1, 1.1], { rust: .8 }).lathe(-.35, .97, .3, [[0, 0], [.09, 0], [.1, .01], [.1, .09], [.095,
      .09], [.09, .015], [0, .012]], 18)
  },
  water(site) { // water reclaimer tap
    const { geo, dice } = site
    geo.collide = true
    geo.set(PANEL, TEAL, { rust: .6 }).slab(-.35, 0, .02, .35, 1.7, .5, .03)
    geo.collide = false
    geo.set(STEEL, DARK, { occlusion: .4 }).slab(-.22, .8, .45, .22, 1.2, .51, .01)
    geo.set(STEEL, [1.4, 1.4, 1.3], { rust: .3 }).tube(curve([[0, 1.15, .5], [0, 1.18, .6], [0, 1.08, .62]], 6), .018,
      8)
    geo.slab(-.2, .74, .45, .2, .78, .72, .008)
    gauge(site, -.15, 1.42, .52)
    lights(site, .05, 1.4, .5, 4, 2, .05, .05)
    site.use('water', [0, 1.1, .6])
    pipe(site, [[.25, 1.7, .25], [.25, site.height - .3, .25], [1.4, site.height - .3, .25]], .035, COPPER)
    pipe(site, [[-.25, 1.7, .25], [-.25, site.height, .25]], .05)
  },
  // two cubicles, their doors left standing open. Now and then one is locked, and stays so
  toilet(site) {
    const { geo, dice } = site
    const depth = 1.34
    for (const side of [-1, 1]) {
      const x = side * .72
      const up = dice.chance(.45)
      wc(site, x, up)
      const was = geo.solid
      geo.solid = false
      geo.set(STEEL, [1.5, 1.5, 1.5], { rust: .2 }).tube(
        curve([[x + side * -.3 + side * .92, .9, .72], [x + side * .56, .9, .72], [x + side * .56, .9, .6]], 6),
        .008,
        6
      )
      if (dice.chance(.8)) {
        geo.set(PAPER, [1, .98, .92], { rust: 0, grow: .1, variant: 99 }).cyl([x + side * .57, .87, .6], [
          x + side * .57,
          .87,
          .71
        ], .045, .045, 18)
        geo.slab(x + side * .57 - .046, .72, .605, x + side * .57 - .043, .87, .705, 0)
      }
      geo.solid = was
    }
    const painted = { rust: .15, grow: .12, variant: 4 }
    const LAM = [[.5, .6, .55], [.62, .56, .42], [.42, .5, .6], [.6, .42, .36]][site.seed % 4]
    const shut = dice.chance(.3) ? dice.pick([-1, 1]) : 0
    geo.set(CERAMIC, LAM, painted)
    for (const x of [-1.42, 0, 1.42]) {
      geo.slab(x - .016, .14, .02, x + .016, 2, depth, .004)
      geo.hit(x, 1, depth / 2, .05, 2, depth)
    }
    for (const side of [-1, 1]) {
      for (const [width, y1] of [[0, .36], [1.06, 1.42]]) {
        geo.slab(Math.min(side * width, side * y1), .14, depth - .016, Math.max(side * width, side * y1), 2,
          depth + .016, .004)
        geo.hit(side * (width + y1) / 2, 1, depth, y1 - width, 2, .05)
      }
    }
    geo.set(STEEL, [1.4, 1.4, 1.4], { rust: .4 }).slab(-1.44, 2, depth - .02, 1.44, 2.04, depth + .02, .004)
    for (const x of [-1.42, -1.06, -.36, 0, .36, 1.06, 1.42]) {
      geo.cyl([x, 0, depth - .01], [x, .14, depth - .01], .014, .014, 8).cyl([x, 0, depth - .01], [x, .012,
        depth - .01], .035, .03, 12)
    }
    for (const leftRight of [-1, 1]) {
      const jam = shut === leftRight
      const y0 = jam ? 0 : dice.between(.9, 1.5)
      const high = leftRight * 1.055
      const placed = () => {
        geo.push().move(high, 0, depth).rotY(leftRight * y0)
        geo.set(CERAMIC, LAM.map(v => v * .86), painted).slab(Math.min(0, -leftRight * .69), .16, -.012,
          Math.max(0, -leftRight * .69), 1.98, .012, .004)
        geo.set(STEEL, [1.4, 1.4, 1.4], { rust: .3 })
        for (const side of [-1, 1]) {
          geo.cyl([-leftRight * .62, 1.05, side * .012], [-leftRight * .62, 1.05, side * .024], .03, .028, 16)
        }
        geo.set(CERAMIC, jam ? [.75, .08, .06] : [.15, .5, .25], { rust: 0, grow: 0, variant: 2 }).cyl([
          -leftRight * .62,
          1.05,
          .024
        ], [
          -leftRight * .62,
          1.05,
          .0255
        ], .017, .017, 14)
        geo.set(STEEL, [1.2, 1.2, 1.2], { rust: .4 })
        for (const y of [.4, 1.7]) {
          geo.slab(Math.min(0, -leftRight * .09), y - .03, .012, Math.max(0, -leftRight * .09), y + .03, .018, .001)
        }
        geo.pop()
      }
      site.part([high, 1, depth], 'door', placed, { to: leftRight * (jam ? 1.4 : y0), open: jam ? 0 : 1, jam,
        at: [leftRight * .7, 1.1, depth + .02], name: 'cubicle' })
      if (jam) geo.hit(leftRight * .71, 1, depth, .72, 2, .06)
    }
  },
  sink(site) {
    const { geo, dice } = site
    for (const x of [-.45, .45]) {
      basin(geo, x, .86, BONE)
      geo.set(STEEL, [1.5, 1.5, 1.5], { rust: .3 }).tube(
        curve([[x, .86, .08], [x, 1.02, .1], [x, 1.04, .2], [x, .98, .23]], 8),
        .013,
        8
      )
      pipe(site, [[x, .72, .27], [x, .5, .27], [x, .5, -.04]], .022)
      rose(geo, x, .5, .005, .05)
      site.part([x, .98, .23], 'tap')
    }
    geo.hit(0, .5, .26, 1.8, .8, .5)
    geo.set(CERAMIC, [.5, .5, .5], { rust: 0, grow: 0, variant: 6 }).slab(-.85, 1.15, .02, .85, 1.95, .035, .004)
    geo.set(STEEL, [1.5, 1.5, 1.45], { rust: .5 })
    for (const y of [1.14, 1.95]) geo.slab(-.87, y - .012, .015, .87, y + .012, .045, .004)
    for (const x of [-.86, .86]) geo.slab(x - .012, 1.14, .015, x + .012, 1.95, .045, .004)
    site.use('look', [0, 1.6, .05], { what: 'mirror', label: 'The mirror', facing: [0, 0, 1], halfWidth: .85 })
    if (dice.chance(.4)) site.surf([0, .88, .3])
  },
  tank(site) {
    for (const x of [-.75, .75]) tank(site, x, { pipe, valve, gauge, rose })
  },
  pipes(site) { // dense wall of pipework
    const { geo, dice } = site
    let x = -1.3
    while (x < 1.3) {
      const depth = dice.pick([.03, .045, .07, .11])
      const y = dice.between(.4, 1.6)
      const j = dice.chance(.5) ? dice.between(.2, .6) : 0
      const z = .1 + depth + dice.between(0, .15)
      pipe(site, j && x + j < 1.35
        ? [[x, 0, z], [x, y, z], [x + j, y, z], [x + j, site.height, z]]
        : [[x, 0, z], [x, site.height, z]], depth, dice.pick([DARK, DARK, COPPER, [.9, .5, .35], TEAL]),
        dice.chance(.3) ? PANEL : STEEL)
      if (dice.chance(.35))
        valve(site, x, dice.between(.9, 1.6), z + depth + .1, dice.between(.07, .14))
      if (dice.chance(.3)) gauge(site, x + .1, dice.between(1.3, 1.8), z + depth + .05)
      x += depth * 2 + dice.between(.06, .25)
    }
    geo.hit(0, 1.2, .2, 2.7, 2.4, .35)
  },
  machine(site, kind) { // a life-support machine the player can service
    const { geo, dice } = site
    kind = kind || dice.pick(['power', 'air', 'water', 'heat'])
    const col = { power: YEL, air: TEAL, water: [.5, .65, .95], heat: [1, .5, .3] }[kind]
    geo.collide = true
    geo.set(STEEL, DARK, { rust: .8 }).slab(-1.35, 0, .05, 1.35, .16, 1.15, .02)
    geo.set(PANEL, col, { rust: .8 }).slab(-1.25, .16, .1, -.35, 1.5, .95, .04)
    geo.collide = false
    geo.hit(0, .8, .6, 2.6, 1.6, 1)
    geo.dice.apart(() => machineBody[kind](site, col))
    text(geo, { power: 'POWER', air: 'AIR', water: 'WATER', heat: 'HEAT' }[kind], -.8, .6, .955, .15,
      col.map(v => v * .3), { ink: 0, width: .66 })
    geo.set(STEEL, DARK, { occlusion: .4 }).slab(-1.15, .85, .95, -.45, 1.4, .96, .003)
    gauge(site, -1, 1.25, .99)
    gauge(site, -.8, 1.25, .99)
    lights(site, -1.1, .95, .96, 8, 3, .06, .05)
    valve(site, -.55, 1.05, 1.08, .09)
    dangling(site, [-.4, 1.4, .98], .8, 4)
    cable(site, [-1.2, 1.4, .3], [-1.4, site.height - .1, .1], .2, .03)
    site.use('machine', [-.8, 1.1, 1], { kind })
    if (dice.chance(.4)) site.surf([.3, .18, 1.08])
  },
  workbench: site => workbench(site, clutter),
  hydro(site) { // grow tray, long since gone wild
    const { geo, dice } = site
    for (const y of [.55, 1.45]) {
      geo.set(PANEL, BONE, { rust: .5 }).slab(-1.35, y, .05, 1.35, y + .04, .75, .008)
      for (const z of [.05, .72]) geo.slab(-1.35, y, z, 1.35, y + .2, z + .03, .008)
      geo.set(DIRT, [1, 1, 1], { grow: 1 }).slab(-1.32, y + .04, .08, 1.32, y + .16, .72, .02)
      for (let i = 0; i < 9; i++) {
        site.plant([dice.between(-1.25, 1.25), y + .15, dice.between(.15, .65)], dice.between(.2, .5))
      }
      const variant = site.lampState(.8)
      geo.set(STEEL, DARK).slab(-1.2, y + .78, .3, 1.2, y + .83, .5, .006)
      geo.set(LAMP, variant ? [1, .35, .75] : [.06, .05, .05], { variant }).cyl([-1.1, y + .765, .4], [1.1, y + .765,
        .4], .015, .015, 8, false)
      if (variant) site.lamp([0, y + .7, .55], [2.2, .75, 1.6], variant, 5)
    }
    for (const x of [-1.33, 0, 1.33]) {
      for (const z of [.06, .74]) {
        geo.set(STEEL, [.9, .85, .8], { rust: .8 }).slab(x - .02, 0, z - .02, x + .02, 2.3, z + .02, .004)
      }
    }
    geo.hit(0, .9, .4, 2.7, 1.8, .7)
    if (dice.chance(.7)) site.use('algae', [dice.between(-1, 1), .8, .7])
  },
  sump(site) { // bilge pump: a motor on a volute, two fat pipes, one wheel
    const { geo, dice } = site
    geo.set(STEEL, DARK, { rust: .8 }).slab(-1, 0, .1, 1, .42, .95, .03)
    geo.set(PANEL, [.3, .55, .75], { rust: .8 }).cyl([-.75, .78, .52], [.1, .78, .52], .28, .28, 24)
    for (let i = 0; i < 9; i++) {
      geo.cyl([-.68 + i * .085, .78, .52], [-.66 + i * .085, .78, .52], .315, .315, 24)
    }
    geo.set(PANEL, [.3, .55, .75], { rust: .9 }).cyl([.22, .8, .52], [.62, .8, .52], .38, .38, 28).cyl([.1, .78, .52], [
      .24,
      .79,
      .52
    ], .12, .2, 16)
    geo.set(STEEL, [.9, .9, .9], { rust: .8 })
    for (let i = 0; i < 8; i++) {
      const y0 = i * .785
      geo.cyl([.6, .8 + Math.cos(y0) * .33, .52 + Math.sin(y0) * .33], [.65, .8 + Math.cos(y0) * .33,
        .52 + Math.sin(y0) * .33], .022, .022, 6)
    }
    pipe(site, [[.42, 1.1, .52], [.42, site.height, .52]], .13, [.55, .75, .85])
    pipe(site, [[.62, .8, .52], [.95, .8, .52], [.95, 0, .52]], .13, [.55, .75, .85])
    valve(site, .42, 1.55, .72, .16)
    geo.set(PANEL, BONE, { rust: .5 }).slab(-.85, 1.35, 0, -.2, 1.95, .14, .02)
    geo.set(CERAMIC, [.03, .03, .03], { rust: 0 }).cyl([-.68, 1.7, .14], [-.68, 1.7, .155], .1, .1, 18)
    geo.set(CERAMIC, RED, { rust: 0 }).cyl([-.36, 1.68, .14], [-.36, 1.68, .19], .045, .04, 14)
    lights(site, -.72, 1.45, .145, 3, 1, .1, .1)
    geo.hit(0, .6, .52, 2, 1.2, .85)
    site.use('sump', [0, 1.15, .8])
  },
  table(site) { // free-standing: origin at centre
    const { geo, dice } = site
    geo.set(site.timber ? MATERIAL.TIMBER : PANEL, site.timber || site.tint2, { rust: .5 }).slab(-.9, .72, -.45, .9,
      .77, .45, .02)
    geo.set(STEEL, DARK).cyl([0, 0, 0], [0, .72, 0], .06)
    geo.cyl([0, 0, 0], [0, .03, 0], .35, .33, 20)
    geo.hit(0, .4, 0, 1.7, .8, .85)
    clutter(site, 0, .77, 0, 1.5, .7, 8)
    site.surf([dice.between(-.6, .6), .78, dice.between(-.3, .3)])
    PROPS.chair(site, dice.between(-.5, .5), .9)
    geo.push().rotY(3.14)
    PROPS.chair(site, dice.between(-.5, .5), .9)
    geo.pop()
  },
  // a frame on legs, three seats with a favourite among them, three backs that have sunk a little
  sofa(site) {
    const { geo, dice } = site
    const tint = dice.pick([[.6, .28, .16], [.32, .4, .36], [.55, .45, .25], [.3, .34, .46]])
    const otherLay = { grow: .2 }
    const best = dice.whole(0, 2)
    const lay = (x, y, z, draw) => {
      geo.push().move(x, y, z)
      draw()
      geo.pop()
    }
    geo.set(TIMBER, [1.2, .75, .45], { rust: 0, grow: .05 })
    for (const x of [-1.08, 1.08]) {
      for (const z of [.18, .82]) geo.cyl([x, 0, z], [x, .12, z], .018, .028, 9)
    }
    geo.set(FABRIC, tint.map(v => v * .85), otherLay).slab(-1.12, .11, .12, 1.12, .36, .88, .03)
    geo.set(FABRIC, tint, otherLay)
    lay(0, .3, .17, () => cushion(geo, dice, 2.24, .52, .17, { round: .06, sag: 0, crown: .01, stepsU: 20, stepsV: 8 }))
    for (const side of [-1, 1]) {
      lay(side * 1.17, .11, .5, () =>
        cushion(geo, dice, .2, .54, .82, { round: .085, sag: .012, crown: 0, stepsU: 10, stepsV: 14 }))
    }
    // closed behind, for a sofa in the middle of a room
    for (let i = 0; i < 3; i++) {
      const x = -.7 + i * .7
      const piping = tint.map(v => v * .7)
      geo.set(FABRIC, tint, otherLay)
      lay(x, .35, .57, () => {
        geo.rotY(dice.between(-.03, .03))
        cushion(geo, dice, .69, .19, .66, { sag: i === best ? .06 : .02, crown: .03, piping, split: .1 })
      })
      geo.set(FABRIC, tint, otherLay)
      lay(x, .73 - (i === best ? .02 : 0), .235, () => {
        geo.rotX(1.5708 - .2 + dice.between(-.03, .03)).rotY(dice.between(-.04, .04))
        cushion(geo, dice, .67, .17, .42, { sag: i === best ? .03 : .005, crown: .045, piping })
        geo.set(FABRIC, tint, otherLay).rotX(Math.PI)
        cushion(geo, new Dice(1), .655, .02, .41, { round: .018, sag: 0, crown: .02, stepsU: 6, stepsV: 6 })
      })
    }
    if (dice.chance(.4)) {
      geo.set(FABRIC, dice.pick([[.8, .5, .16], [.75, .72, .62], [.5, .16, .12]]), otherLay)
      pillow(geo, dice, dice.between(-.85, .85), .54, .5, dice.between(-.6, .6), .4, .36, .14)
    }
    geo.hit(0, .3, .5, 2.5, .6, .8)
    site.use('bed', [0, .6, .7])
    site.use('search', [.98, .52, .55], { what: 'sofa' })
    if (dice.chance(.4)) site.surf([.4, .58, .5])
  },
  engine(site, list = 4, radius = 1) {
    turbine(site, list, radius, { pipe, valve, gauge, lights, dangling })
  },
  reactor(site, depth = 1.7) {
    const { geo, dice } = site
    const height = site.height
    pile(site, depth, { pipe, copper: COPPER, yellow: YEL, dark: DARK })
    for (const y of [2.8, height / 2, height - 2.8]) {
      site.lamp([depth * 1.4, y, 0], [.1, .8, 1], 40, 12), site.lamp([-depth * 1.4, y, 0], [.1, .8, 1], 40, 12)
    }
    for (let i = 0; i < 4; i++) {
      geo.push().rotY(i * 1.57 + .8).move(0, 0, depth * 1.75)
      geo.set(PANEL, OLIVE, { rust: .5 }).slab(-.42, .06, 0, .42, .92, .42, .02)
      geo.set(STEEL, DARK).slab(-.4, 0, .02, .4, .06, .4, .004)
      const was = geo.solid
      geo.solid = false
      for (const side of [-1, 1]) {
        geo.set(PANEL, OLIVE.map(v => v * .85), { rust: .5 }).slab(side * .2 - .185, .12, .42, side * .2 + .185, .82,
          .432, .006)
        for (let height = 0; height < 5; height++) {
          geo.set(STEEL, DARK).slab(side * .2 - .12, .18 + height * .035, .432, side * .2 + .12, .195 + height * .035,
            .438, .001)
        }
        geo.set(STEEL, [1.6, 1.2, .7], { rust: .2 }).cyl([side * .05, .55, .432], [side * .05, .55, .46], .016, .014, 8)
      }
      geo.push().move(0, .92, .21).rotX(.42)
      geo.set(PANEL, OLIVE.map(v => v * 1.15), { rust: .4 }).slab(-.42, -.1, -.24, .42, .1, .22, .015)
      for (let index = 0; index < 3; index++) {
        const x = -.27 + index * .27
        geo.set(STEEL, [1.5, 1.45, 1.3], { rust: .2 }).cyl([x, .1, -.09], [x, .118, -.09], .095, .09, 20)
        geo.set(CERAMIC, [1.1, 1.05, .9], { rust: 0, grow: 0, variant: 2 }).cyl([x, .118, -.09], [x, .12, -.09], .078,
          .078, 20)
        const angle = dice.between(-1.1, 1.1)
        geo.set(STEEL, [.7, .08, .05], { rust: 0 }).push().move(x, .122, -.09).rotY(angle).slab(-.003, 0, -.066, .003,
          .002, .014, 0).pop()
      }
      for (let index = 0; index < 6; index++) {
        const left = dice.chance(.5)
        geo.set(LAMP, left ? dice.pick([[1, .25, .1], [.3, 1, .5], [1, .7, .2]]) : [.1, .08, .07], {
          variant: left ? dice.whole(1, 9) : 0
        })
          .cyl([-.3 + index * .12, .1, .11], [-.3 + index * .12, .115, .11], .016, .014, 8)
      }
      geo.pop()
      geo.solid = was
      geo.hit(0, .5, .21, .84, 1, .42)
      geo.pop()
    }
    site.use('machine', [0, 1.2, depth * 1.8], { kind: 'power' })
  },
  longtable(site) { // mess table and benches on one bent-tube frame, the way ships bolt them down
    const { geo, dice } = site
    const TOP_STEEL = [1.05, 1.05, 1.1]
    geo.set(PANEL, [.8, .78, .7], { rust: .3 }).slab(-1.5, .735, -.4, 1.5, .775, .4, .014)
    geo.set(STEEL, TOP_STEEL, { rust: .35 })
    for (const z of [-.41, .41]) geo.slab(-1.51, .728, z - .012, 1.51, .782, z + .012, .006)
    for (const x of [-1.51, 1.51]) geo.slab(x - .012, .728, -.42, x + .012, .782, .42, .006)
    geo.set(STEEL, DARK, { rust: .6 })
    for (const x of [-1.05, 1.05]) {
      geo.tube(curve([[x, .4, -.8], [x, .1, -.66], [x, .05, -.4], [x, .05, .4], [x, .1, .66], [x, .4, .8]], 14), .026,
        8)
      for (const z of [-.24, .24]) {
        geo.cyl([x, .05, z], [x, .73, z * 1.15], .022, .022, 8)
        geo.cyl([x, 0, z * 1.5], [x, .012, z * 1.5], .06, .055, 12)
      }
      geo.slab(x - .04, .715, -.34, x + .04, .735, .34, .004)
      for (const z of [-.8, .8]) geo.slab(x - .035, .4, z - .15, x + .035, .42, z + .15, .004)
    }
    geo.cyl([-1.05, .3, 0], [1.05, .3, 0], .016, .016, 7)
    for (const x of [-1.05, 1.05]) geo.cyl([x, .3, -.25], [x, .3, .25], .016, .016, 7)
    for (const z of [-.8, .8]) {
      for (const depth of [-.09, .09]) {
        geo.set(PANEL, site.tint2, { rust: .4 }).slab(-1.5, .42, z + depth - .08, 1.5, .455, z + depth + .08, .014)
      }
      geo.hit(0, .24, z, 3, .47, .34)
    }
    // supper, never cleared
    for (const z of [-.2, .2]) {
      for (let x = -1.2; x < 1.3; x += .6) {
        if (dice.chance(.3)) {
          geo.push().move(x + dice.between(-.08, .08), .776, z).rotY(dice.between(-.25, .25))
          geo.set(STEEL, TOP_STEEL, { rust: .5 }).box(0, .006, 0, .38, .01, .26, .004)
          for (const index of [-.187, .187]) geo.box(index, .014, 0, .008, .016, .26, .003)
          for (const index of [-.127, .127]) geo.box(0, .014, index, .38, .016, .008, .003)
          geo.box(.04, .013, 0, .005, .012, .25, .002)
          geo.set(DIRT, [.5, .4, .25], { grow: 1 }).box(-.08, .014, .02, dice.between(.08, .16), .014,
            dice.between(.08, .14), .006)
          geo.set(CERAMIC, dice.pick([BONE, TEAL, RED]), { rust: 0 }).cyl([.12, .01, -.06], [.12, .09, -.06], .032,
            .038, 14)
          geo.set(STEEL, TOP_STEEL).box(.23, .005, 0, .018, .004, .17, .001)
          geo.pop()
        }
      }
    }
    geo.hit(0, .4, 0, 3, .8, .8)
    clutter(site, 0, .782, 0, 2.7, .6, 5)
    if (dice.chance(.6)) site.surf([dice.between(-1.2, 1.2), .79, dice.between(-.2, .2)])
  },
  schooldesk(site) { // two small desks facing the board
    const { geo, dice } = site
    for (const x of [-.8, .8]) {
      geo.push().move(x, 0, 0).rotY(dice.between(-.12, .12))
      geo.set(MATERIAL.TIMBER, [1.65, 1.45, 1.12], { rust: .3, grow: .14 }).slab(-.4, .56, -.25, .4, .6, .25, .015)
      geo.set(STEEL, DARK, { rust: .7, grow: .2 })
      for (const index of [-.35, .35]) {
        for (const z of [-.2, .2]) geo.cyl([index, 0, z], [index, .56, z], .014, .014, 7)
      }
      schoolchair(site, 0, .56, dice.pick([[.55, .16, .1], [.2, .42, .4], [.68, .5, .14]]))
      clutter(site, 0, .6, 0, .6, .35, 2)
      geo.hit(0, .3, .1, .8, .6, .8)
      geo.pop()
    }
    if (dice.chance(.3)) site.surf([.8, .61, 0])
  },
  board(site) { // teaching board with a child's drawing of the ship
    const { geo, dice } = site
    geo.set(MATERIAL.TIMBER, [1.54, 1.45, 1.2], { rust: .3 }).slab(-1.3, .85, .02, 1.3, 2.15, .05, .01)
    geo.set(PANEL, [.1, .22, .16], { rust: .1, grow: .2 }).slab(-1.23, .92, .04, 1.23, 2.08, .06, .004)
    geo.solid = false
    geo.set(CERAMIC, [1.2, 1.2, 1.1], { rust: 0, grow: 0 })
    const line = (...x0) =>
      geo.tube(x0.map(([x, y]) => [x + dice.between(-.01, .01), y + dice.between(-.01, .01), .063]), .005, 4)
    line([-.9, 1.5], [.2, 1.55], [.6, 1.4], [.15, 1.22], [-.9, 1.25], [-.9, 1.5])
    for (let i = 0; i < 6; i++) line([-.75 + i * .15, 1.34], [-.7 + i * .15, 1.42])
    line([.75, 1.8], [.85, 1.7], [.75, 1.6], [.65, 1.7], [.75, 1.8])
    for (let i = 0; i < 4; i++) {
      const x = -.6 + i * .16
      line([x, 1.02], [x, 1.12])
      line([x - .04, 1.09], [x + .04, 1.09])
    }
    geo.solid = true
  },
  bookshelf: bookcase,
  weights,
  treadmill(site) {
    for (const x of [-.7, .7]) {
      treadmill(site, x)
      site.use('tread', [x, .81, 1.05], { facing: [0, 0, -1] })
    }
  },
  // tall, white and rounded, humming if there is anything to hum with. Beside it the dry stores
  fridge(site) {
    const { geo, dice: roomDice } = site
    const on = site.lampState(.6)
    const painted = { rust: .35, grow: .36, variant: 4 }
    const ENAMEL = [.93, .92, .88]
    const dice = diceFor('fridge', site.seed)
    geo.hit(-.5, 1, .34, .84, 2, .66)
    geo.hit(.5, 1.05, .3, .92, 2.1, .56)
    geo.set(CERAMIC, ENAMEL, painted).slab(-.9, .06, .02, -.1, 1.95, .1, .02).slab(-.9, .06, .04, -.86, 1.95, .6, .012)
      .slab(-.14, .06, .04, -.1, 1.95, .6, .012).slab(-.9, 1.89, .04, -.1, 1.95, .6, .02).slab(-.9, .06, .04, -.1, .14,
        .6, .015)
    geo.solid = false
    geo.set(CERAMIC, [.75, .8, .8], { rust: 0, grow: .2, variant: 4 })
    for (const y of [.52, .9, 1.28, 1.6]) geo.slab(-.86, y, .1, -.14, y + .008, .54, .001)
    geo.set(LAMP, on ? [.85, .95, 1] : [.09, .09, .09], { rust: 0, grow: 0, variant: on ? 1 : 0 }).slab(-.62, 1.872, .3,
      -.38, 1.888, .36, 0)
    const id = site.part([-.9, 1, .61], 'door', () => {
      geo.set(CERAMIC, ENAMEL, painted).slab(-.9, .1, .61, -.1, 1.95, .68, .03)
      geo.set(STEEL, [1.6, 1.6, 1.6], { rust: .2 }).tube(
        curve([[-.2, .95, .68], [-.2, .98, .735], [-.2, 1.32, .735], [-.2, 1.35, .68]], 8),
        .012,
        8
      )
      geo.set(CERAMIC, [.7, .14, .1], { rust: 0, grow: 0, variant: 2 }).slab(-.78, 1.62, .679, -.6, 1.655, .684, .001)
      geo.set(PAPER, [1, .95, .8], { rust: 0, variant: dice.whole(8, 15) }).slab(-.7, 1.12, .68, -.45, 1.45, .682, 0)
    }, { to: -1.8, at: [-.42, 1.2, .7], name: 'fridge', hum: 1,
      glow: on ? [[-.5, 1.6, .62], [.75, .9, 1], 3.4] : null })
    for (let i = 0; i < 13; i++) {
      const y = [.148, .528, .908, 1.288, 1.608][i % 5]
      const x = -.77 + (i * .37 % 1) * .54
      const high = dice.between(.07, .22)
      const tint = dice.pick([[.9, .88, .8], [.5, .62, .3], [.75, .3, .16], [.35, .5, .6], [.85, .65, .25]])
      if (!dice.chance(.75)) continue
      i % 3
        ? geo.set(CERAMIC, tint, { rust: 0, grow: .5 }).lathe(x, y, .3 + (i % 2) * .1, [[0, 0], [.04, 0], [.04,
          high * .65], [
          .018,
          high * .85
        ], [.018, high], [0, high]], 12)
        : geo.set(MATERIAL.MOSS, [.9, 1, .6], { rust: 0 }).blob(x, y, .34, .07, .035, .06, 9, .3, true)
    }
    site.stash([-.3, .91, .44], id)
    geo.solid = true
    geo.set(PANEL, site.tint2, { rust: .4 }).slab(.06, 0, .02, .94, 2.1, .06, .008).slab(.06, 0, .04, .08, 2.1, .5,
      .005)
      .slab(.92, 0, .04, .94, 2.1, .5, .005).slab(.06, 2.07, .04, .94, 2.1, .5, .005).slab(.06, 0, .04, .94, .1, .5,
        .005)
    geo.solid = false
    for (const y of [.5, .9, 1.3, 1.7]) geo.slab(.08, y, .05, .92, y + .015, .46, .002)
    const ids = [-1, 1].map(side =>
      site.part([.5 + side * .43, 1, .5], 'door', () => {
        geo.set(PANEL, site.tint2, { rust: .45 }).slab(side < 0 ? .07 : .503, .1, .5, side < 0 ? .497 : .93, 2.07, .52,
          .006)
        geo.set(STEEL, [1.2, 1.2, 1.2]).slab(.5 + side * .05 - .008, 1, .52, .5 + side * .05 + .008, 1.18, .54, .004)
      }, { to: side * 1.75, at: [.5 + side * .2, 1.15, .54], name: 'cupboard' })
    )
    for (let i = 0; i < 24; i++) {
      const y = [.1, .515, .915, 1.315, 1.715][i % 5]
      const x = .16 + (i * .618 % 1) * .68
      const radius0 = dice.between(.035, .05)
      const high = dice.between(.09, .14)
      const tint = dice.pick([[1, .9, .65], [.75, .25, .14], [.35, .5, .32], [.8, .6, .25]])
      if (dice.chance(.7)) {
        geo.set(STEEL, [1.3, 1.3, 1.25], { rust: .5 }).cyl([x, y, .28], [x, y + high, .28], radius0, radius0, 14).set(
          PAPER,
          tint,
          {
            rust: 0,
            variant: 99
          }
        ).cyl([x, y + .012, .28], [x, y + high - .012, .28], radius0 + .001, radius0 + .001, 14, false)
      }
    }
    geo.solid = true
    site.stash([.32, .92, .42], ids[0])
    site.stash([.7, .92, .42], ids[1])
    if (roomDice.chance(.4)) site.surf([.5, 2.1, .3])
  },
  washers(site) {
    const { geo, dice } = site
    for (let i = 0; i < 3; i++) {
      const x = -.95 + i * .95
      geo.set(PANEL, BONE, { rust: .5 }).slab(x - .42, 0, .04, x + .42, 1.05, .78, .03)
      geo.set(STEEL, [1.5, 1.5, 1.5], { rust: .4 }).cyl([x, .5, .77], [x, .5, .82], .27, .25, 26)
      geo.set(RUBBER, [.12, .12, .13], { rust: 0, grow: 0 }).cyl([x, .5, .82], [x, .5, .823], .2, .2, 24)
      site.part([x - .24, .5, .83], 'door', () => {
        geo.set(STEEL, [1.6, 1.6, 1.6], { rust: .25 }).cyl([x, .5, .825], [x, .5, .85], .235, .225, 26)
        geo.set(GLOW, [.03, .04, .045], { rust: 0 }).blob(x, .5, .845, .19, .19, .05, 16, 0)
        geo.set(STEEL, [1.5, 1.5, 1.5], { rust: .2 }).slab(x + .2, .47, .845, x + .235, .53, .875, .004)
      }, { to: -1.9, at: [x + .1, .5, .87], name: 'washing machine' })
      lights(site, x - .3, .93, .785, 4, 1, .06, .06)
      geo.set(PANEL, DARK).cyl([x + .25, .93, .78], [x + .25, .93, .81], .04)
    }
    geo.hit(0, .5, .4, 2.8, 1.05, .78)
    geo.set(FABRIC, dice.pick([[.7, .65, .55], [.35, .4, .5]]), { rust: 0 }).blob(dice.between(-1, 1), 1.05, .4, .35,
      .16, .22, 12, .3, true)
    if (dice.chance(.4)) site.surf([.9, 1.06, .4])
  },
  gunrack: site => ARM.rack(site, text),
  vests: site => ARM.vests(site, text, body),
  ammoshelf: site => ARM.rounds(site, text),
  cell,
  airlock(site) { // inner door of a lock, with its warning lamp
    const { geo, dice } = site
    geo.set(STEEL, [.9, .9, .9], { rust: .6 }).cyl([0, 1.2, .02], [0, 1.2, .16], 1.18, 1.12, 40)
    geo.set(PANEL, [1.3, .85, .15], { rust: .6 }).cyl([0, 1.2, .16], [0, 1.2, .24], .95, .92, 40)
    geo.set(GLOW, [.02, .025, .03], { rust: 0 }).cyl([0, 1.45, .24], [0, 1.45, .26], .22, .2, 24)
    valve(site, 0, .9, .34, .26)
    for (let i = 0; i < 10; i++) {
      const y0 = i * .628
      geo.set(STEEL, [1.2, 1.2, 1.2]).cyl([Math.cos(y0) * 1.04, 1.2 + Math.sin(y0) * 1.04, .14], [Math.cos(y0) * 1.04,
        1.2 + Math.sin(y0) * 1.04, .2], .04, .04, 8)
    }
    geo.set(LAMP, [1, .12, .05], { variant: 90 }).blob(0, 2.55, .15, .06, .06, .06, 10, 0)
    site.lamp([0, 2.5, .4], [1, .15, .06], 90, 5)
    geo.hit(0, 1.2, .14, 2.4, 2.4, .3)
    site.use('airlock', [0, 1.2, .5], site.lock ? { outer: 1 } : {})
  },
  bedroll(site) { // someone sleeps here
    const { geo, dice } = site
    {
      const top = mattress(geo, dice, -1, .95, 0, .09, .12, .85, .9)
      blanket(geo, dice, top, -.42, .97, .13, .85, { drop: .085, heap: dice.between(.5, 1) })
      geo.set(FABRIC, [.8, .76, .66], { rust: 0 })
      pillow(geo, dice, -.74, .08, .48, 1.5708 + dice.between(-.3, .3), .54, .36, .12)
    }
    geo.set(FABRIC, [.2, .26, .3], { rust: 0 }).blob(1.25, .12, .4, .2, .2, .2, 12, .25, true)
    geo.hit(0, .06, .48, 1.95, .12, .74)
    for (let variant = 0; variant < 3; variant++) {
      geo.set(PAPER, [.9, .85, .7], { variant }).push().move(-.6 + variant * .24, .1 + variant * .003,
        .95 + variant * .03).rotY(dice.between(-.6, .6))
      geo.box(0, 0, 0, .15, .012, .21, .002)
      geo.pop()
    }
    site.use('bed', [0, .4, .5])
  },
  camp(site) { // a crate, a candle, supper for one
    const { geo, dice } = site
    crate(site, 0, 0, .42, .9, .42, .6, 'wood')
    geo.hit(0, .21, .42, .9, .42, .6)
    geo.set(CERAMIC, [1.1, 1, .75], { rust: 0 }).cyl([.22, .42, .35], [.22, .53, .35], .03, .027, 10).cyl([.33, .42,
      .3], [.33, .47, .3], .025, .022, 10)
    geo.set(LAMP, [1, .55, .2], { variant: 1 }).blob(.22, .56, .35, .008, .022, .008, 7, 0).blob(.33, .5, .3, .007,
      .018, .007, 7, 0)
    site.lamp([.24, .72, .5], [.8, .4, .14], 60, 5)
    geo.set(STEEL, [1.3, 1.2, 1], { rust: .3 })
    for (let i = 0; i < 9; i++) {
      const x = -.95 + (i % 3) * .12 - (i > 5 ? .02 : 0)
      const y = Math.floor(i / 3) * .11
      geo.cyl([x, y, .25 + (i % 2) * .02], [x, y + .105, .25 + (i % 2) * .02], .046, .046, 12)
    }
    geo.set(CERAMIC, [.85, .9, .95], { rust: 0 }).cyl([-.12, .42, .42], [-.12, .5, .42], .036, .04, 14)
    site.use('den', [.05, .5, .55])
    site.surf([-.28, .43, .5])
    site.surf([.8, .01, .5])
    site.surf([-.7, .01, .75])
  },
  drawings(site) { // pinned up with tape
    const { geo, dice } = site
    geo.solid = false
    for (let i = 0; i < 11; i++) {
      const x = -1.05 + (i % 4) * .62 + dice.between(-.1, .1)
      const y = 1.05 + Math.floor(i / 4) * .42 + dice.between(-.06, .06)
      const width = dice.between(.2, .3)
      const height = dice.between(.2, .3)
      geo.push().move(x, y, .04).rotZ(dice.between(-.16, .16))
      geo.set(CERAMIC, [1.15, 1.08, .9], { rust: 0, grow: 0 }).slab(-width / 2, -height / 2, 0, width / 2, height / 2,
        .003, .0008)
      geo.set(STEEL, dice.pick([[.12, .12, .13], [.12, .12, .13], [.5, .1, .07], [.1, .2, .4]]), { rust: 0, grow: 0 })
      const wire = points =>
        geo.tube(points.map(([y0, back]) => [y0 * width * .42, back * height * .42, .005]), .0032, 3)
      const column = i % 5
      if (column === 0) {
        wire([[-.9, .1], [.5, .3], [.95, 0], [.4, -.25], [-.9, -.15], [-.9, .1]])
        for (let index = 0; index < 5; index++) wire([[-.6 + index * .22, 0], [-.52 + index * .22, .02]])
      } else if (column === 1) {
        wire([[-.3, .8], [0, .95], [.3, .8], [.3, .45], [0, .3], [-.3, .45], [-.3, .8]])
        wire([[0, .3], [0, -.4], [-.3, -.95]])
        wire([[0, -.4], [.3, -.95]])
        wire([[-.45, 0], [0, .15], [.45, 0]])
      } else if (column === 2) {
        wire([[-.9, -.8], [-.9, .8], [.9, .8], [.9, -.8], [-.9, -.8]])
        wire([[-.9, 0], [.2, 0], [.2, .8]])
        wire([[.4, -.5], [.7, -.2]])
        wire([[.7, -.5], [.4, -.2]])
      } else if (column === 3) {
        wire([[-.7, -.3], [-.3, .3], [.3, .3], [.7, -.3], [-.7, -.3]])
        wire([[-.3, .3], [-.25, .65], [-.1, .35]])
        wire([[.3, .3], [.25, .65], [.1, .35]])
        wire([[.7, -.3], [.95, .3]])
      } else {
        for (let index = 0; index < 6; index++) {
          wire([[-.8, .8 - index * .3], [dice.between(.3, .9), .8 - index * .3 + dice.between(-.05, .05)]])
        }
      }
      geo.pop()
    }
    geo.solid = true
    site.use('drawing', [0, 1.45, .1])
  },
  directory(site, text) { // a numbered plan with the names beside it, and a red dot where it hangs
    const { geo } = site
    const breadth = site.plan.cellSize || .087
    const wide = -1.13
    const tall = 2.1
    const nameCount = site.plan.names.length
    const height = Math.min(.088, 1.04 / nameCount)
    const thick = Math.min(.08, height * .96)
    const css = col => [1, 3, 5].map(i => (parseInt(col.slice(i, i + 2), 16) / 255) ** 2.2 * 1.7)
    const line = [.12, .5, .26]
    const off = site.cut
    const GLASS = off ? CERAMIC : GLOW
    const smooth = off ? { rust: 0, grow: 0, variant: 2 } : { rust: 0, grow: 0, variant: 1 }
    geo.set(STEEL, [.9, .9, .9], { rust: .4 }).slab(-1.2, .98, 0, 1.2, 2.32, .05, .015)
    geo.set(PANEL, [.08, .1, .09], { rust: 0, grow: .1 }).slab(-1.16, 1.02, .04, 1.16, 2.13, .058, .004)
    geo.solid = false
    // each has a small light of its own behind the glass
    const field = (layer, kind = PLAN) => {
      const firstIndex = geo.indexCount
      const firstVertex = geo.vertexCount
      const was = geo.tough
      geo.tough = 1
      layer()
      geo.tough = was
      if (!off) geo.lit(kind, firstIndex, firstVertex)
    }
    for (const [x, y, index, first, col, amount, gates = []] of site.plan.rooms) {
      field(() => {
        const x0 = wide + x * breadth
        const y1 = tall - y * breadth
        const x1 = x0 + index * breadth
        const y0 = y1 - first * breadth
        geo.set(GLASS, css(col), smooth).slab(x0, y0, .0582, x1, y1, .0595, .0003)
        geo.set(GLASS, line, smooth)
        for (const [wide, tall, width, height] of [[x0, y0, x1, y0], [x0, y1, x1, y1], [x0, y0, x0, y1], [x1, y0, x1,
          y1]])
        {
          geo.slab(wide - .0015, tall - .0015, .058, width + .0015, height + .0015, .061, .0005)
        }
        // doorways
        geo.set(GLASS, [1.1, 1, .8], smooth)
        for (const [width, height] of gates) {
          geo.slab(wide + width * breadth - .005, tall - height * breadth - .005, .058, wide + width * breadth + .005,
            tall - height * breadth + .005, .0616, .0003)
        }
        if (amount >= 0) {
          text(geo, String(amount + 1), (x0 + x1) / 2, (y0 + y1) / 2, .0612, Math.min(.058, breadth * .8), [.015, .02,
            .018], {
            lamp: off ? 0 : 1,
            ink: off ? 0 : 2,
            pad: .06
          })
        }
      })
    }
    site.plan.names.forEach(([name, col], i) => {
      const y = tall - height * (i + .5)
      const line = String(i + 1).padStart(2, ' ') + ' ' + name
      field(() => {
        geo.set(GLASS, css(col), smooth).slab(.0, y - height * .36, .0582, .035, y + height * .36, .0595, .0003)
        text(geo, line, .05 + line.length * thick * .26, y, .0594, thick, [.015, .02, .018], { lamp: off ? 0 : 1,
          ink: off ? 0 : 2, pad: 0 })
      })
    })
    const [hereX, hereZ] = site.plan.me
    field(
      () =>
        geo.set(GLASS, [1, .08, .04], smooth).cyl([wide + hereX * breadth, tall - hereZ * breadth, .058], [
          wide + hereX * breadth,
          tall - hereZ * breadth,
          .0635
        ], .015, .015, 14),
      MATERIAL.SIGN
    )
    geo.solid = true
    site.use('plan', [0, 1.55, .1])
  },
  pew,
  candles(site) { // an altar of small lights, tended or not
    const { geo, dice } = site
    const on = dice.chance(.6)
    geo.set(MATERIAL.TIMBER, [1.32, 1.16, 0.96], { rust: .4 }).slab(-1.1, 0, .08, 1.1, .95, .6, .03)
    geo.set(FABRIC, [.5, .1, .08], { rust: 0 }).slab(-.5, .93, .06, .5, .965, .63, .01)
    geo.hit(0, .5, .34, 2.2, 1, .55)
    geo.set(STEEL, [2.2, 1.6, .7], { rust: .2 })
    const ring = []
    for (let i = 0; i <= 26; i++) {
      ring.push([Math.cos(i * .2417) * .5, 1.85 + Math.sin(i * .2417) * .5, .05])
    }
    geo.tube(ring, .025, 8)
    geo.cyl([0, 1.2, .05], [0, 2.5, .05], .018, .018, 8)
    for (let i = 0; i < 13; i++) {
      const x = -.95 + i * .158
      const height = dice.between(.04, .17)
      const z = dice.between(.2, .5)
      geo.set(CERAMIC, [1.1, 1, .75], { rust: 0 }).cyl([x, .96, z], [x, .96 + height, z], .024, .022, 9)
      if (on && dice.chance(.55)) {
        geo.set(LAMP, [1, .55, .2], { variant: 1 }).blob(x, .98 + height, z, .007, .018, .007, 6, 0)
      }
    }
    if (on) site.lamp([0, 1.35, .5], [1.3, .65, .23], 60, 5)
    site.surf([.7, .97, .3])
  }
}

// ---- what the creatures leave. half: hatched, open and dry
export function eggshell(...args) {
  return made('soft', eggshell_, args)
}

function eggshell_(geo, dice, x, y, z, scale, open = true) {
  const was = geo.solid
  geo.solid = false
  const hue = dice.pick([[1.5, 1.35, 1], [1.3, 1.1, .85], [1.1, 1.05, .9]])
  const cut = open ? dice.between(.35, .6) : 1
  const prof = []
  geo.push().move(x, y, z).rotY(dice.between(0, 6)).rotX(open ? dice.between(-.5, .5) : dice.between(-.1, .1))
  for (let i = 0; i <= 8; i++) {
    const share = i / 8 * cut
    const y0 = share * Math.PI
    prof.push([Math.sin(y0) * scale * .62 * (1 + .12 * Math.cos(y0)), (1 - Math.cos(y0)) * scale * .85 - .02])
  }
  if (open) {
    for (let i = 7; i > 1; i--) prof.push([prof[i][0] * .92, prof[i][1] + .01])
  }
  geo.set(CERAMIC, hue, { rust: 0, grow: .1 }).lathe(0, 0, 0, prof, 16)
  if (open) {
    const top = prof[8]
    for (let i = 0; i < 9; i++) {
      const y0 = i * .698
      geo.set(CERAMIC, hue, { rust: 0, grow: .1 }).leaf([Math.cos(y0) * top[0] * .97, top[1] - .02,
        Math.sin(y0) * top[0] * .97], [Math.cos(y0) * .35, 1, Math.sin(y0) * .35], scale * dice.between(.15, .5),
        scale * .42, -.4, 2, 0)
    }
    geo.set(MATERIAL.FLESH, [.9, .6, .4], { rust: 0, grow: 0 }).blob(0, .02, 0, scale * .5, scale * .16, scale * .5, 10,
      .2, true)
  }
  geo.pop()
  if (open) {
    for (let i = dice.whole(2, 5); i--;) {
      const angle = dice.between(0, 6.3)
      const width = scale * dice.between(.7, 1.8)
      geo.set(CERAMIC, hue, { rust: 0, grow: .1 }).push().move(x + Math.cos(angle) * width, y + .008,
        z + Math.sin(angle) * width).rotY(angle)
      geo.box(0, 0, 0, scale * .3, .01, scale * .22, .003)
      geo.pop()
    }
  }
  geo.solid = was
}

function gaugeFlat(site, x, y, z) {
  const { geo } = site
  geo.set(STEEL, [1.2, 1.2, 1.1], { rust: .3 }).cyl([x, y, z], [x, y + .015, z], .07, .065, 18)
  geo.push().move(x, y + .014, z).rotX(-Math.PI / 2)
  dialOf(geo)
  geo.pop()
}

// small ones for shelves: a carton or a tin. Big ones: a steel locker, a slatted wooden crate, or a ribbed case
function crate(site, x, y, z, wide, rise, deep, only) {
  let kindOf = ''
  const { geo, dice } = site
  const was = geo.solid
  geo.solid = false
  geo.push().move(x, y, z)
  const width = wide / 2
  const depth = deep / 2
  const board = (x0, back, out, width, height, depth, bevel) => geo.slab(x0, back, out, width, height, depth, bevel)
  if (wide <= .4 || rise < .34) {
    if (dice.chance(.6)) {
      carton(geo, dice, wide, rise, deep)
    } else {
      const paint = dice.pick([OLIVE, [.75, .7, .6], YEL, site.tint2, [.4, .5, .56], [.62, .2, .14]])
      geo.set(PANEL, paint, { rust: .6 })
      board(-width * .94, 0, -depth * .92, width * .94, rise * .7, depth * .92, .012)
      board(-width * .97, rise * .7, -depth * .95, width * .97, rise * .95, depth * .95, .014)
      geo.set(STEEL, [1.2, 1.15, 1], { rust: .4 })
      board(-.03, rise * .58, depth * .93, .03, rise * .78, depth * .99, .003)
    }
  } else {
    const thisKindOf = kindOf = only || dice.weighted({ locker: 4, wood: 4, ribbed: 3 })
    const code = dice.pick(['EREB', 'STORE', 'DECK', 'SPARE', 'KEEP', 'HOLD']) + ' ' + dice.whole(10, 99)
    const tall = Math.min(.1, rise * .16)
    if (thisKindOf === 'locker') {
      const paint = dice.pick([OLIVE, OLIVE, [.42, .5, .54], YEL, site.tint2, [.68, .64, .55]])
      const length = rise * .76
      geo.set(PANEL, paint, { rust: .6 })
      board(-width * .95, .03, -depth * .95, width * .95, length - .008, depth * .95, .02)
      board(-width * .97, length, -depth * .97, width * .97, rise - .012, depth * .97, .025)
      geo.set(STEEL, DARK, { rust: .7 })
      for (const leftRight of [-1, 1]) {
        for (const side of [-1, 1]) {
          for (const height of [0, rise - .07]) {
            geo.box(leftRight * width * .95, height + .035, side * depth * .95, .07, .07, .07, .012)
          }
        }
        board(leftRight * width * .55 - .03, length - .07, depth * .95, leftRight * width * .55 + .03, length + .05,
          depth * .95 + .022, .004)
        board(leftRight * width * .97 - .012, rise * .4, -.09, leftRight * width * .97 + .012, rise * .43, .09, .004)
        geo.cyl([leftRight * (width + .025), rise * .36, -.07], [leftRight * (width + .025), rise * .36, .07], .01, .01,
          6)
      }
      text(geo, code, 0, rise * .38, depth * .95 + .003, tall, paint.map(v => v * .8))
    } else if (thisKindOf === 'wood') {
      const parts = [1.35, 1.05, .72].map(v => v * dice.between(.75, 1.05))
      const count = Math.max(3, Math.round(rise / .13))
      const height = rise / count
      geo.set(MATERIAL.TIMBER, parts.map(v => v * .35), { rust: 0 })
      board(-width * .9, .02, -depth * .9, width * .9, rise * .97, depth * .9, .002)
      for (let i = 0; i < count; i++) {
        geo.set(MATERIAL.TIMBER, plank(dice, parts, .85, 1.1), { rust: 0 })
        board(-width * .97, i * height + .005, depth * .9, width * .97, (i + 1) * height - .007, depth * .95, .003)
        board(-width * .97, i * height + .005, -depth * .95, width * .97, (i + 1) * height - .007, -depth * .9, .003)
        for (const side of [-1, 1]) {
          board(side * width * .94 - .01, i * height + .005, -depth * .93, side * width * .94 + .01,
            (i + 1) * height - .007, depth * .93, .003)
        }
      }
      for (let i = 0; i < 4; i++) {
        geo.set(MATERIAL.TIMBER, plank(dice, parts, .85, 1.1), { rust: 0 })
        board(-width * .97, rise - .022, -depth * .95 + i * depth * .475 + .005, width * .97, rise,
          -depth * .95 + (i + 1) * depth * .475 - .005, .003)
      }
      geo.set(MATERIAL.TIMBER, parts.map(v => v * .8), { rust: 0 })
      for (const leftRight of [-1, 1]) {
        for (const side of [-1, 1]) {
          board(leftRight * width * .86 - .04, 0, side * depth * .97 - .014, leftRight * width * .86 + .04, rise,
            side * depth * .97 + .014, .004)
        }
      }
      const distance = Math.hypot(width * 1.6, rise * .86)
      geo.push().move(0, rise / 2, depth * .97).rotZ(Math.atan2(rise * .8, width * 1.55) * (dice.chance(.5) ? 1 : -1))
      geo.box(0, 0, 0, distance * .93, .07, .022, .004)
      geo.pop()
    } else {
      const tint = dice.pick([[.2, .22, .24], [.75, .28, .12], [.24, .36, .5], [.8, .62, .2], [.7, .7, .66]])
      const count = Math.max(3, Math.round(wide / .16))
      geo.set(PANEL, tint.map(v => v * .85), { rust: .15 })
      board(-width * .92, 0, -depth * .92, width * .92, rise * .82, depth * .92, .03)
      for (let i = 0; i < count; i++) {
        const x = -width * .8 + (i + .5) * width * 1.6 / count
        for (const side of [-1, 1]) {
          board(x - .022, .04, side * depth * .92 - .02, x + .022, rise * .8, side * depth * .92 + .02, .008)
        }
      }
      geo.set(PANEL, tint, { rust: .15 })
      board(-width * .98, rise * .82, -depth * .98, width * .98, rise * .97, depth * .98, .025)
      board(-width * .8, rise * .965, -depth * .8, width * .8, rise, depth * .8, .01)
      geo.set(PAPER, [1, .92, .74], { variant: dice.whole(0, 2) })
      const u = dice.between(-width * .6, width * .2)
      board(u, rise * .35, depth * .92 + .02, u + .15, rise * .35 + .11, depth * .92 + .024, .001)
    }
  }
  geo.pop()
  geo.solid = was
  return kindOf
}
