// Freight containers: walls pressed in folds, a frame with a casting at every corner, and two doors held by four bars.
// Used by the cargo bay and by its crane.
import { made } from './made.js'
import { MATERIAL } from './geo.js'
import { text } from './signs.js'
import { Dice } from '../lib/chance.js'

const { PANEL, STEEL, RUBBER, CERAMIC } = MATERIAL
const RUSTY = { rust: .34, grow: .14 }
const WORN = { rust: .55, grow: .1 }
const DEEP = .036

// A folded wall from (x0, z0) to (x1, z1), its outer face there; it faces the right hand of somebody walking from the
// first point to the second... seen from above with z towards you
export function folds(geo, x0, z0, x1, z1, y0, y1, pitch = .28) {
  const len = Math.hypot(x1 - x0, z1 - z0)
  const dx = (x1 - x0) / len
  const dz = (z1 - z0) / len
  const normalX = dz
  const normalZ = -dx
  const count = Math.max(1, Math.round(len / (geo.low ? pitch * 1.5 : pitch)))
  const width = len / count
  const wallPoint = (u, deep, y) => [x0 + dx * u - normalX * deep, y, z0 + dz * u - normalZ * deep]
  const face = (from, startDeep, to, deep) => {
    const wide = to - from
    const slope = deep - startDeep
    const distance = Math.hypot(wide, slope)
    const normal = [(normalX * wide + dx * slope) / distance, 0, (normalZ * wide + dz * slope) / distance]
    geo.quad(wallPoint(to, deep, y0), wallPoint(from, startDeep, y0), wallPoint(from, startDeep, y1),
      wallPoint(to, deep, y1), normal, [to, y0, from, y0, from, y1, to, y1])
  }
  for (let i = 0; i < count; i++) {
    const u = i * width
    face(u, 0, u + width * .36, 0)
    face(u + width * .36, 0, u + width * .5, DEEP)
    face(u + width * .5, DEEP, u + width * .86, DEEP)
    face(u + width * .86, DEEP, u + width, 0)
  }
}

export function castings(geo, x0, z0, x1, z1, y0, y1) { // the eight corners the crane takes hold of
  for (const x of [x0, x1]) {
    for (const z of [z0, z1]) {
      for (const y of [y0, y1]) {
        const dirX = x === x0 ? 1 : -1
        const dirZ = z === z0 ? 1 : -1
        const dirY = y === y0 ? 1 : -1
        const width = x - dirX * .006
        const depth = z - dirZ * .006
        const height = y - dirY * .004
        geo.set(STEEL, [.62, .6, .56], WORN).slab(Math.min(width, width + dirX * .17),
          Math.min(height, height + dirY * .12), Math.min(depth, depth + dirZ * .16),
          Math.max(width, width + dirX * .17), Math.max(height, height + dirY * .12),
          Math.max(depth, depth + dirZ * .16), .008)
        if (!geo.low) {
          geo.set(RUBBER, [.03, .03, .03], { rust: 0, grow: 0 }).slab(width + dirX * .055, height + dirY * .06 - .025,
            depth - .0015, width + dirX * .055 + dirX * .07, height + dirY * .06 + .025, depth + .0015, 0).slab(
              width - .0015,
              height + dirY * .06 - .025,
              depth + dirZ * .05,
              width + .0015,
              height + dirY * .06 + .025,
              depth + dirZ * .115,
              0
            )
        }
      }
    }
  }
}

// how much higher the next one stands: its lower castings on the upper ones of this one
export const STACKED = 2.51

// the beams the lowest one stands on
export function beams(geo, list, deep = 2.5) {
  geo.set(MATERIAL.TIMBER, [.8, .66, .48], { rust: .3, grow: .3 })
  for (const share of [.04, .5, .96]) {
    const x = .1 + (list - .2) * share
    geo.slab(x - .07, 0, .04, x + .07, .052, deep - .04, .006)
  }
}

export function container(...args) {
  return made('iron', container_, args)
}

// from the corner at the origin; the doors at the far end. swung: thrown open, back along its sides, and lined inside
function container_(geo, dice, y, tint, code, list = 6.1, swung = 0) {
  const was = geo.dice
  geo.dice = new Dice(dice.whole(0, 1e9))
  const DEEP = 2.5
  const bottom = y + .05
  const top = y + 2.55
  const dim = tint.map(v => v * .82)
  const plate = tint.map(v => v * .22)
  geo.solid = false
  geo.set(PANEL, dim, RUSTY)
  for (const x of [0, list - .13]) {
    for (const z of [0, DEEP - .13]) geo.slab(x, bottom, z, x + .13, top, z + .13, .006)
  }
  for (const z of [0, DEEP - .1]) {
    geo.slab(.1, bottom, z, list - .1, bottom + .15, z + .1, 0).slab(.1, top - .09, z, list - .1, top, z + .1, 0)
  }
  for (const x of [0, list - .1]) {
    geo.slab(x, bottom, .1, x + .1, bottom + .15, DEEP - .1, 0).slab(x, top - .1, .1, x + .1, top, DEEP - .1, 0)
  }
  geo.set(PANEL, tint, RUSTY)
  folds(geo, .13, .015, list - .13, .015, bottom + .15, top - .09)
  folds(geo, list - .13, DEEP - .015, .13, DEEP - .015, bottom + .15, top - .09)
  folds(geo, .015, DEEP - .13, .015, .13, bottom + .15, top - .1)
  geo.slab(.05, top - .05, .05, list - .05, top - .02, DEEP - .05, 0).slab(.05, bottom + .1, .05, list - .05,
    bottom + .13, DEEP - .05, 0)
  castings(geo, 0, 0, list, DEEP, bottom, top)
  if (swung) {
    const depth = .06
    const darker = tint.map(v => v * .75)
    geo.set(PANEL, darker, RUSTY)
    folds(geo, list - .13, depth, .13, depth, bottom + .15, top - .09)
    folds(geo, .13, DEEP - depth, list - .13, DEEP - depth, bottom + .15, top - .09)
    folds(geo, depth, .13, depth, DEEP - .13, bottom + .15, top - .1)
    geo.set(MATERIAL.TIMBER, [.95, .74, .5], { rust: .2, grow: .1 })
    for (let j = 0; j < 9; j++) {
      geo.slab(.1, bottom + .13, .1 + j * (DEEP - .2) / 9, list - .06, bottom + .155,
        .1 + (j + 1) * (DEEP - .2) / 9 - .008, .002)
    }
  }
  geo.push().move(list - .02, 0, DEEP / 2).rotY(Math.PI / 2)
  for (const side of [-1, 1]) {
    geo.push()
    if (swung) geo.move(side * 1.16, 0, .03).rotY(side * (4.2 - .07 * (side + 1))).move(-side * 1.16, 0, 0)
    const x0 = side < 0 ? -1.11 : .006
    const x1 = side < 0 ? -.006 : 1.11
    geo.set(PANEL, tint, RUSTY).slab(x0, bottom + .16, -.05, x1, top - .11, -.012, .006)
    for (let i = 0; i < 4; i++) {
      const height = (top - bottom - .4) / 4
      const v = bottom + .23 + i * height
      geo.slab(x0 + .07, v, -.02, x1 - .07, v + height - .07, .006, .008)
    }
    geo.set(RUBBER, [.12, .12, .12], { rust: 0, grow: .1 }).slab(side < 0 ? -.012 : 0, bottom + .16, -.02,
      side < 0 ? 0 : .012, top - .11, -.004, 0)
    geo.set(STEEL, [.75, .74, .7], WORN)
    for (const u of [.2, .78]) {
      const x = side * u
      geo.cyl([x, bottom + .1, .035], [x, top - .05, .035], .017, .017, 6)
      for (const v of geo.low ? [bottom + .3, top - .3] : [bottom + .3, bottom + .95, bottom + 1.55, top - .3]) {
        geo.slab(x - .045, v, .004, x + .045, v + .05, .056, 0)
      }
      for (const v of [bottom + .08, top - .1]) geo.slab(x - .04, v, .01, x + .04, v + .05, .06, 0)
      if (!swung) {
        geo.push().move(x, bottom + (u < .5 ? 1.12 : 1.02), .058)
        geo.slab(Math.min(0, side * .34), -.016, 0, Math.max(0, side * .34), .016, .014, 0).slab(side * .3 - .03, -.05,
          -.05, side * .3 + .03, .04, .002, 0)
        geo.pop()
      }
    }
    if (!geo.low) {
      for (let i = 0; i < 4; i++) {
        geo.slab(Math.min(side * 1.08, side * 1.17), bottom + .32 + i * .6, -.02, Math.max(side * 1.08, side * 1.17),
          bottom + .44 + i * .6, .016, 0)
      }
    }
    geo.pop()
  }
  if (!swung) {
    text(geo, code, .56, top - .36, .012, .09, plate, { width: .74 })
    geo.set(CERAMIC, [.8, .78, .66], { rust: .3, grow: .1, variant: 4 }).slab(.5, bottom + .5, .006, .7, bottom + .64,
      .012, .001)
  }
  geo.pop()
  const str = String(dice.whole(1, 96)).padStart(2, '0')
  for (const end of [0, 1]) {
    geo.push()
    if (end) geo.move(list, 0, DEEP).rotY(Math.PI)
    geo.move(list / 2, y, .009).rotY(Math.PI)
    text(geo, code, -list / 2 + 1.15, 2.2, 0, .2, plate, { width: 1.3 })
    text(geo, str, list / 2 - .62, 1.95, 0, .52, plate, { pad: .14 })
    geo.pop()
  }
  geo.solid = true
  geo.dice = was
}
