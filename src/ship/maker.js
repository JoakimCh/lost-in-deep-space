// Two tables with somebody's work on them: the model maker's, with the next ship half planked, and the one in the room
// with the jars.
import { MATERIAL, curve, BLANK } from './geo.js'
import { spin } from './shared.js'
import { TOOLS } from './lab.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'
import { TAU } from '../lib/numbers.js'

const { STEEL, TIMBER, CERAMIC, FABRIC, GLOW, LAMP, PAPER } = MATERIAL
const WOOD = [1.2, .9, .58]
const PALE = [1.5, 1.22, .82]
const CLEAN = { rust: 0, grow: .06 }
const WORN = { rust: .15, grow: .04 }
const SMOOTH = { rust: 0, grow: .05, variant: 2 }
const PAINTED = { rust: .15, grow: .12, variant: 4 }
const BRASS = [1.7, 1.25, .6]
const CHROME = [1.4, 1.4, 1.38]
// the same lines as the finished one in odd.js
const fishShape = share => Math.min(1, .6 + share * 9) * (share < .62 ? 1 : 1 - .82 * ((share - .62) / .38) ** 1.7)

const line = (geo, x0, y0, x1, y1, z, width = .0014) => {
  const distance = Math.hypot(x1 - x0, y1 - y0) || 1
  const x = -(y1 - y0) / distance * width
  const otherZ = (x1 - x0) / distance * width
  geo.quad([x0 - x, y0 - otherZ, z], [x1 - x, y1 - otherZ, z], [x1 + x, y1 + otherZ, z], [x0 + x, y0 + otherZ, z], [0,
    0, 1])
}

export function maker(site) {
  const { geo } = site
  const on = site.lampState(.85)
  site.geo.loose(diceFor('violin bench', site.seed), (geo, dice) => {
    geo.set(TIMBER, WOOD, CLEAN).slab(-1.2, .73, .03, 1.2, .775, .7, .006)
    for (const x of [-1.1, 1.1]) {
      for (const z of [.1, .62]) geo.slab(x - .035, 0, z - .035, x + .035, .73, z + .035, .004)
    }
    geo.slab(-1.1, .16, .08, 1.1, .185, .6, .003)
    // two boxes of offcuts on the shelf under it
    for (const [x, wood] of [[-.62, [.5, .34, .2]], [.35, [.3, .36, .32]]]) {
      geo.set(CERAMIC, wood, PAINTED).slab(x - .24, .185, .14, x + .24, .2, .54, 0)
      for (const side of [-1, 1]) {
        geo.slab(x + side * .24 - .008, .185, .14, x + side * .24 + .008, .39, .54, .002).slab(x - .24, .185,
          .34 + side * .2 - .008, x + .24, .39, .34 + side * .2 + .008, .002)
      }
      geo.set(TIMBER, PALE, CLEAN)
      for (let i = 0; i < 7; i++) {
        geo.push().move(x + dice.between(-.12, .12), .23 + i * .016, .34 + dice.between(-.08, .08)).rotY(
          dice.between(-.6, .6)
        ).rotZ(dice.between(-.2, .3))
          .slab(-.13, 0, -.012, .13, .012, .012, 0).pop()
      }
    }
    // the drawing it is built from
    {
      const wide = -.18
      const tall = 1.62
      const z = .0225
      const width = .74
      const height = .32
      const draw = (x, hereZ, width, height, thick) =>
        line(geo, wide + x, tall + hereZ, wide + width, tall + height, z, thick)
      geo.set(TIMBER, WOOD.map(v => v * .7), CLEAN).slab(wide - width - .02, tall - height - .02, .008,
        wide + width + .02, tall + height + .02, .018, .003)
      geo.set(CERAMIC, [.03, .07, .16], SMOOTH).slab(wide - width, tall - height, .018, wide + width, tall + height,
        .0215, 0)
      geo.set(CERAMIC, [.72, .78, .84], SMOOTH)
      const curveAt = share => -.66 + share * 1.02
      const heightAt = share => .1 * (.35 + .65 * fishShape(share))
      const widthAt = share => .085 * fishShape(share)
      const count = 30
      for (const [y, wide] of [[.14, heightAt], [-.15, widthAt]]) {
        for (let i = 0; i < count; i++) {
          for (const side of [-1, 1]) {
            draw(curveAt(i / count), y + side * wide(i / count), curveAt((i + 1) / count),
              y + side * wide((i + 1) / count))
          }
        }
        for (const end of [0, 1]) draw(curveAt(end), y - wide(end), curveAt(end), y + wide(end))
        for (let i = 1; i < 26; i++) {
          draw(curveAt(i / 26), y - wide(i / 26), curveAt(i / 26), y + wide(i / 26), .0005)
        }
        draw(curveAt(0) - .03, y, curveAt(1) + .03, y, .0005)
      }
      for (const place of [-.5, 0, .5]) draw(curveAt(0), .14 + place * .1, curveAt(.66), .14 + place * .1, .0005)
      // cut across, with the long hall in the middle
      {
        const x = .54
        const y = .13
        const ring = Array.from({ length: 33 }, (_, i) => {
          const angle = i / 32 * TAU
          const cosine = Math.cos(angle)
          const sine = Math.sin(angle)
          const distance = (Math.abs(cosine) ** 5 + Math.abs(sine) ** 5) ** -.2
          return [x + cosine * distance * .1, y + sine * distance * .12]
        })
        for (let i = 0; i < 32; i++) draw(...ring[i], ...ring[i + 1])
        for (let i = -4; i <= 4; i++) draw(x - .1, y + i * .025, x + .1, y + i * .025, .0005)
        for (const place of [-.03, .03]) draw(x + place, y - .12, x + place, y + .12, .0011)
      }
      draw(.4, -.13, .4, -.28)
      draw(.4, -.13, .7, -.13)
      draw(.7, -.13, .7, -.28)
      draw(.4, -.28, .7, -.28)
      text(geo, 'HULL', wide + .55, tall - .165, z, .03, [.03, .07, .16], { ink: 2, pad: 0, grow: .05 })
      text(geo, 'SHEET ' + dice.whole(2, 9), wide + .55, tall - .215, z, .024, [.03, .07, .16], { ink: 2, pad: 0,
        grow: .05 })
    }
    // strips of wood on two pegs, under the drawing
    geo.set(STEEL, BRASS, WORN)
    for (const x of [-.75, .4]) {
      geo.tube([[x, 1.12, .01], [x, 1.12, .1], [x, 1.14, .108]], .005, 6)
    }
    geo.set(TIMBER, PALE, CLEAN)
    for (let i = 0; i < 9; i++) {
      const width = dice.between(-.08, .08)
      const y = 1.127 + (i / 5 | 0) * .007
      const z = .022 + (i % 5) * .015
      geo.slab(-.95 + width, y, z, .62 + width + dice.between(-.1, .1), y + .005, z + .011, 0)
    }
    // the next one: ribs on a keel, planked from the stern, painted only a little way
    {
      const long = 1.3
      const KEEL = .985
      const height = .125
      const width = .13
      const xAt = share => -1.02 + share * long
      const cut = u => {
        const angle = u * TAU
        const cosine = Math.cos(angle)
        const sine = Math.sin(angle)
        const distance = (Math.abs(cosine) ** 5 + Math.abs(sine) ** 5) ** -.2
        return [Math.max(-.93, Math.min(.93, cosine * distance)), Math.max(-.86, Math.min(.86, sine * distance)) / .86]
      }
      const at = (share, u, scale = 1) => {
        const [x, z] = cut(u)
        const wide = fishShape(share)
        return [xAt(share), KEEL + z * height * (.35 + .65 * wide) * scale, .36 + x * width * wide * scale]
      }
      geo.set(TIMBER, PALE, CLEAN)
      for (let i = 5; i < 19; i++) {
        const share = i / 18
        geo.tube(Array.from({ length: 25 }, (_, i) => at(share, i / 24, .97)), .0042, 4)
      }
      for (const u of [.25, .75, .13, .37, .63, .87, 0, .5]) {
        geo.tube(Array.from({ length: 16 }, (_, i) => at(.02 + i / 15 * .98, u, .985)),
          u === .25 || u === .75 ? .006 : .0032, 4)
      }
      for (const [x, amount, wood] of [[0, .13, [.27, .28, .28]], [.13, .2, [.62, .6, .55]]]) {
        geo.set(CERAMIC, wood, SMOOTH).sheet(44, 6, (u, v) => at(x + (amount - x) * v, -u))
        if (!x) {
          geo.sheet(28, 2, (u, v) => {
            const angle = Math.max(.001, v)
            const [x, y] = cut(-u)
            return [xAt(0), KEEL + y * height * (.35 + .65 * fishShape(0)) * angle,
              .36 + x * width * fishShape(0) * angle]
          })
        }
      }
      const from = geo.vertexCount
      geo.set(TIMBER, PALE.map(v => v * .85), CLEAN).sheet(44, 6, (u, v) => at(.2 + .14 * v, -u))
      geo.weave(from, 1.2, .3)
      // planks that run on ahead
      for (let i = 0; i < 6; i++) {
        const u = .06 + i * .16
        const innerAt = .34 + dice.between(.05, .16)
        const from = geo.vertexCount
        geo.set(TIMBER, PALE.map(v => v * dice.between(.75, .95)), CLEAN).sheet(2, 5, (hereU, v) =>
          at(.34 + (innerAt - .34) * v, -(u + hereU * .035), 1.004))
        geo.weave(from, .2, .3)
      }
      geo.set(TIMBER, WOOD.map(v => v * .8), CLEAN)
      for (const share of [.12, .7]) {
        geo.slab(xAt(share) - .02, .775, .2, xAt(share) + .02, KEEL - height * (.35 + .65 * fishShape(share)) + .002,
          .52, .004)
      }
    }
    // mat, knife, paint, brushes
    geo.set(CERAMIC, [.06, .2, .15], SMOOTH).slab(.36, .776, .3, .92, .779, .66, .001)
    geo.set(CERAMIC, [.3, .5, .42], SMOOTH)
    for (let i = 1; i < 11; i++) {
      geo.quad([.36 + i * .051, .7794, .66], [.361 + i * .051, .7794, .66], [.361 + i * .051, .7794, .3], [
        .36 + i * .051,
        .7794,
        .3
      ], [0, 1, 0])
    }
    for (let i = 1; i < 7; i++) {
      geo.quad([.36, .7794, .301 + i * .051], [.92, .7794, .301 + i * .051], [.92, .7794, .3 + i * .051], [.36, .7794,
        .3 + i * .051], [0, 1, 0])
    }
    geo.push().move(.6, .784, .5).rotY(dice.between(-.9, .5))
    geo.set(STEEL, CHROME, WORN).cyl([-.06, 0, 0], [.05, 0, 0], .0045, .005, 8)
    geo.quad([.05, .001, .004], [.085, .001, .001], [.08, .001, -.004], [.05, .001, -.004], [0, 1, 0])
    geo.pop()
    geo.set(TIMBER, PALE, CLEAN)
    for (let i = 0; i < 5; i++) {
      geo.push().move(dice.between(.42, .86), .781, dice.between(.34, .62)).rotY(dice.between(0, 6)).slab(-.05, 0,
        -.004, .05, .003, .004, 0).pop()
    }
    for (let i = 0; i < 9; i++) {
      const x = .4 + (i % 5) * .072 + (i > 4 ? .03 : 0)
      const z = i > 4 ? .2 : .12
      const wood =
        [[.27, .28, .28], [.09, .1, .1], [.75, .2, .13], [.78, .5, .14], [.16, .4, .52], [.86, .84, .76], [.2, .32, .2],
          [.5, .3, .18], [.12, .12, .3]][i]
      geo.push().move(x, .775, z)
      geo.set(CERAMIC, [.8, .8, .76], SMOOTH)
      spin(geo, 18, [[.026, 0], [.026, .04]])
      geo.set(CERAMIC, wood, SMOOTH)
      spin(geo, 18, [[.0262, .008], [.0262, .03]])
      if (i === 5) { spin(geo, 18, [[.024, .034], [.0004, .034]]) }
      else {
        spin(geo, 18, [[.028, .038], [.028, .05]])
        spin(geo, 18, [[.028, .05], [.0004, .051]])
      }
      geo.pop()
    }
    geo.push().move(.84, .775, .15)
    geo.set(CERAMIC, [.66, .6, .48], PAINTED)
    spin(geo, 20, [[.034, 0], [.036, .09]])
    spin(geo, 20, [[.032, .09], [.03, .01]])
    for (let i = 0; i < 6; i++) {
      const x = i * 1.05
      const point = [Math.cos(x) * .045, .19 + dice.between(-.02, .02), Math.sin(x) * .045]
      geo.set(TIMBER, i % 2 ? [.7, .16, .1] : WOOD, CLEAN).tube([[Math.cos(x) * .01, .02, Math.sin(x) * .01], point],
        .0028, 5)
      geo.set(FABRIC, [.3, .2, .12], CLEAN).tube([point, [point[0] * 1.12, point[1] + .022, point[2] * 1.12]], wood =>
        .0036 * (1.1 - wood), 5)
    }
    geo.pop()
    // a lens in a ring of light, on an arm from the back of the bench
    {
      const ring = [[1.05, .775, .12], [1.05, 1.22, .12], [.78, 1.32, .34], [.64, 1.16, .46]]
      geo.set(CERAMIC, [.78, .78, .72], PAINTED)
      geo.cyl([1.05, .775, .12], [1.05, .8, .12], .05, .045, 16)
      for (let i = 0; i < 3; i++) {
        for (const x of i < 1 ? [0] : [-.012, .012]) {
          geo.tube([forwardBy(ring[i], x), forwardBy(ring[i + 1], x)], .006, 6)
        }
      }
      geo.set(STEEL, CHROME, WORN)
      for (const u of ring.slice(1)) {
        geo.cyl([u[0], u[1], u[2] - .02], [u[0], u[1], u[2] + .02], .013, .013, 10)
      }
      geo.push().move(.64, 1.14, .47).rotX(.35)
      geo.set(CERAMIC, [.78, .78, .72], PAINTED)
      for (const profile of [[[.09, -.02], [.1, .0]], [[.1, .0], [.095, .02]], [[.095, .02], [.068, .02]], [[.066, .02],
        [
          .066,
          -.012
        ]]])
      {
        spin(geo, 28, profile)
      }
      geo.set(LAMP, on ? [1, .93, .8] : [.1, .1, .1], { rust: 0, grow: 0, variant: on ? 1 : 0 })
      spin(geo, 28, [[.066, -.013], [.09, -.02]])
      geo.set(GLOW, [.06, .075, .08], { rust: 0, grow: 0 })
      spin(geo, 22, [[.066, .006], [.0004, .012]])
      geo.pop()
      if (on) site.lamp([.64, 1.08, .48], [.62, .56, .46], on, 3)
    }
    // shavings, and a stool pushed back
    geo.set(TIMBER, PALE, CLEAN)
    for (let i = 0; i < 7; i++) {
      const x = dice.between(-.9, .9)
      const z = dice.between(.75, 1.2)
      const hereX = dice.between(0, 6)
      const from = geo.vertexCount
      geo.sheet(9, 1, (u, v) => {
        const turns = u * 7
        const radius = .012 + u * .006
        return [x + Math.cos(hereX) * (v * .012) + Math.cos(turns) * radius * -Math.sin(hereX),
          .016 + Math.sin(turns) * radius * .8,
          z + Math.sin(hereX) * v * .012 + Math.cos(turns) * radius * Math.cos(hereX)]
      })
      geo.weave(from, .3, .1)
    }
    geo.push().move(.25, 0, 1.0).rotY(dice.between(0, 6))
    geo.set(TIMBER, WOOD.map(v => v * .85), CLEAN)
    for (const profile of [[[.15, .5], [.165, .51]], [[.165, .51], [.165, .535]], [[.165, .535], [.0004, .53]], [[.0004,
      .5], [.15, .5]]])
    {
      spin(geo, 26, profile)
    }
    for (let i = 0; i < 3; i++) {
      const x = i * TAU / 3
      geo.tube([[Math.cos(x) * .1, .505, Math.sin(x) * .1], [Math.cos(x) * .19, 0, Math.sin(x) * .19]], .014, 8)
    }
    geo.tube(Array.from({ length: 16 }, (_, i) => [Math.cos(i / 15 * TAU) * .16, .17, Math.sin(i / 15 * TAU) * .16]),
      .007, 6)
    geo.pop()
  })
  geo.hit(0, .39, .37, 2.4, .78, .68)
  geo.hit(-.35, .97, .36, 1.4, .36, .28)
  geo.hit(-.18, 1.62, .012, 1.52, .68, .024)
  geo.hit(.25, .27, 1, .34, .54, .34)
  site.surf([1.0, .78, .5])
  site.use('look', [-.35, 1.0, .5], { what: 'nextmodel', label: 'A ship, half built' })
  site.use('look', [-.18, 1.62, .1], { what: 'hullplan', label: 'A drawing' })
}

const forwardBy = (u, shift) => [u[0], u[1], u[2] + shift]

// The table among the jars: cold, with a gutter round it. Somebody drew what they saw
export function slab(kit, lamp) {
  const { site, width: roomWidth, depth: roomDepth, height: roomHeight } = kit
  if (Math.min(roomWidth, roomDepth) < 7) return
  const shelfSite = { ...site, geo: site.geo, seed: kit.room.seed }
  site.geo.push().move(roomWidth / 2, 0, roomDepth / 2)
  if (roomWidth < roomDepth) site.geo.rotY(Math.PI / 2)
  shelfSite.geo.loose(diceFor('violin', shelfSite.seed), (geo, dice) => {
    const width = 1.15
    const depth = .46
    const height = .9
    geo.set(CERAMIC, [.72, .76, .72], PAINTED).slab(-.72, .1, -.33, .72, .845, .33, .02)
    geo.set(STEEL, [.2, .2, .2], WORN).slab(-.68, 0, -.28, .68, .1, .28, 0)
    geo.set(CERAMIC, [.6, .64, .6], PAINTED)
    for (const side of [-1, 1]) {
      for (const x of [-.48, 0, .48]) {
        geo.slab(x - .225, .15, side * .33 - .012, x + .225, .75, side * .33 + .012, .005)
      }
    }
    geo.set(STEEL, CHROME, WORN)
    for (const side of [-1, 1]) {
      for (const x of [-.3, .18, .66]) {
        geo.slab(x - .008, .4, side * .355 - .006, x + .008, .54, side * .355 + .006, .002)
      }
    }
    // the raised middle; the gutter runs round it
    geo.set(CERAMIC, [.46, .49, .49], { rust: .1, grow: .08, variant: 4 }).slab(-width, height - .06, -depth, width,
      height - .02, depth, .006)
    for (const side of [-1, 1]) {
      geo.slab(-width, height - .02, side * (depth - .02) - .02, width, height + .012, side * (depth - .02) + .02, .005)
        .slab(side * (width - .02) - .02, height - .02, -depth, side * (width - .02) + .02, height + .012, depth, .005)
    }
    geo.slab(-width + .1, height - .02, -depth + .1, width - .1, height, depth - .1, .004)
    const put = (instrument, x, z, angle) => {
      geo.push().move(x, height, z).rotY(angle)
      TOOLS[instrument](geo, dice, 0)
      geo.pop()
    }
    put('microscope', .72, -.1, dice.between(-.3, .3))
    put('dishes', .3, -.2, dice.between(-.3, .3))
    put('rack', -.72, -.2, dice.between(-.2, .2))
    // the page
    geo.push().move(.2, height + .001, .17).rotY(dice.between(-.2, .2)).rotX(-Math.PI / 2)
    geo.set(PAPER, [1, .97, .88], { rust: 0, grow: .04, variant: BLANK }).quad([-.15, -.105, 0], [.15, -.105, 0], [.15,
      .105, .002], [-.15, .105, .002], [0, 0, 1])
    geo.set(CERAMIC, [.1, .1, .11], SMOOTH)
    const ring = Array.from({ length: 19 }, (_, i) => {
      const angle = i / 18 * TAU
      return [-.07 + Math.cos(angle) * .024 * (1 + .1 * Math.sin(angle * 3)), .045 + Math.sin(angle) * .034]
    })
    const draw = (points, width) => {
      for (let i = 0; i + 1 < points.length; i++) line(geo, ...points[i], ...points[i + 1], .0032, width)
    }
    draw(ring, .0009)
    for (let j = 0; j < 7; j++) {
      const x = -.088 + j * .006
      const at = dice.between(-.03, .03)
      draw(
        curve([[x, .014, 0], [x + (j - 3) * .006, -.02, 0], [x + (j - 3) * .011 + at * .4, -.05, 0], [
          x + (j - 3) * .008 + at,
          -.085,
          0
        ]], 9).map(u => [u[0], u[1]]),
        .0007
      )
    }
    for (let i = 0; i < 6; i++) {
      draw([[.0, .06 - i * .02], [dice.between(.08, .13), .06 - i * .02]], .0008)
    }
    for (const y of [.05, -.03]) draw([[-.045, y], [-.005, y + .01]], .0004)
    geo.pop()
    geo.push().move(.4, height + .006, .26).rotY(.5)
    geo.set(TIMBER, [1.2, .7, .15], CLEAN).cyl([-.07, 0, 0], [.06, 0, 0], .0035, .0035, 6)
    geo.set(TIMBER, PALE, CLEAN).cyl([.06, 0, 0], [.075, 0, 0], .0035, .0006, 6)
    geo.pop()
    // a tray of instruments, a jar with nothing in it, its lid beside it
    geo.push().move(-.42, height, .16).rotY(dice.between(-.12, .12))
    geo.set(STEEL, CHROME, WORN).slab(-.17, 0, -.1, .17, .006, .1, .002)
    for (const side of [-1, 1]) {
      geo.slab(-.17, .004, side * .1 - .003, .17, .02, side * .1 + .003, 0).slab(side * .17 - .003, .004, -.1,
        side * .17 + .003, .02, .1, 0)
    }
    for (let i = 0; i < 5; i++) {
      if (!dice.chance(.85)) continue
      const x = -.12 + i * .06
      geo.push().move(x, .01, 0).rotY(dice.between(-.06, .06))
      geo.set(STEEL, CHROME, WORN).tube([[0, 0, .075], [0, .002, -.02], [i % 2 ? .008 : 0, 0, -.07]], wood =>
        .004 * (1.25 - wood), 6)
      if (i === 2) geo.tube([[.006, 0, .075], [.012, .002, 0], [.002, 0, -.07]], .0025, 5)
      geo.pop()
    }
    geo.pop()
    geo.push().move(-.18, height, -.2)
    geo.set(GLOW, [.05, .07, .065], { rust: 0, grow: 0 })
    for (const profile of [[[.075, 0], [.075, .2]], [[.075, .2], [.06, .225]], [[.06, .225], [.063, .24]]]) {
      spin(geo, 26, profile)
    }
    geo.set(GLOW, [.3, .36, .34], { rust: 0, grow: 0, variant: 1 })
    for (const index of [0, Math.PI]) {
      for (const [first, amount] of [[-.7, .05], [-.45, .02], [.9, .03]]) {
        geo.sheet(2, 1, (u, v) => {
          const angle = index + first + u * amount * 2
          return [Math.sin(angle) * .0756, .012 + v * .182, Math.cos(angle) * .0756]
        })
      }
    }
    geo.set(GLOW, [.2, .24, .23], { rust: 0, grow: 0, variant: 1 })
    spin(geo, 26, [[.0635, .236], [.0635, .24]])
    geo.pop()
    geo.push().move(-.0, height, -.26)
    geo.set(CERAMIC, [.12, .13, .13], PAINTED)
    spin(geo, 24, [[.068, 0], [.068, .018]])
    spin(geo, 24, [[.068, .018], [.0004, .02]])
    geo.pop()
  })
  site.geo.hit(0, .45, 0, 2.3, .92, .92)
  site.surf([-.75, .91, .2])
  site.use('look', [.2, .95, .25], { what: 'sketched', label: 'A drawing' })
  site.geo.pop()
  if (site.lampState(.7))
    lamp(kit, roomWidth / 2, Math.min(roomHeight - .35, 2.3), roomDepth / 2, [.75, .85, .8], 6)
}
