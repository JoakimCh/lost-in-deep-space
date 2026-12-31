// The ship from outside, seen once: a stretch of the hull round an open lock. Own dice (stream 345). x along the ship,
// y up, z out into space, the lock at the origin.
import { MATERIAL } from './geo.js'
import { text } from './signs.js'
import { diceFor, numberOf } from '../lib/chance.js'
import { TAU } from '../lib/numbers.js'

const { CERAMIC, STEEL, LAMP, GLOW, PANEL, RUBBER } = MATERIAL
const PAINTED = { rust: .3, grow: 0, variant: 4 }
const WORN = { rust: .45, grow: 0 }
export const FLOODS = [[-7.2, 5.4, 1.5], [7.4, 5.2, 1.5]] // working lights on arms, still burning
const swell = y => -y * y / 520 // the side of the ship is a little round

export function hull(geo, seed, low) {
  const dice = diceFor('hull', seed)
  geo.own(dice)
  const width = low ? 130 : 210
  const count = low ? 72 : 108
  const plate = (x0, y0, x1, y1, lay) => {
    const z0 = swell(y0) + lay
    const z1 = swell(y1) + lay
    const normal = [0, -(z1 - z0), y1 - y0]
    const distance = Math.hypot(...normal)
    geo.quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y1, z1], normal.map(v => v / distance))
  }
  // what shows between the plates
  geo.set(CERAMIC, [.045, .047, .05], PAINTED)
  for (let y = -count; y < count; y += 6) {
    if (y === -6 || !y) {
      plate(-width, y, -1.3, y + 6, -.09)
      plate(1.3, y, width, y + 6, -.09)
    } else {
      plate(-width, y, width, y + 6, -.09)
    }
  }
  const lit = []
  for (let y = -count; y < count - .1; y += 3) {
    let x = -width + dice.between(-3, 0)
    const belt = Math.abs((y / 3) % 8) === 3
    while (x < width) {
      const breadth = belt ? 8 : dice.pick([4, 6, 6, 8, 10])
      const x1 = x + breadth
      const near = x < 2.1 && x1 > -2.1 && y < 1.6 && y + 3 > -1.6
      const win = !near && !belt && dice.chance(.2)
      const tint = belt ? [.3, .13, .07] : dice.chance(.07) ? [.2, .21, .23] : [.42, .44, .45]
      const shade = dice.between(.8, 1.12)
      const offset = dice.chance(.1) ? .05 : 0
      geo.set(CERAMIC, tint.map(v => v * shade), PAINTED)
      const wide = .035
      if (near) {
        x = x1
        continue
      }
      if (win) { // plates round a row of windows
        plate(x + wide, y + wide, x1 - wide, y + .95, offset)
        plate(x + wide, y + 2.25, x1 - wide, y + 3 - wide, offset)
        const count = Math.max(1, Math.floor(breadth / 2))
        const on = dice.chance(.45)
        for (let i = 0; i <= count; i++) {
          const hereX = x + wide + (breadth - 2 * wide) * i / count
          plate(Math.max(x + wide, hereX - .28), y + .95, Math.min(x1 - wide, hereX + .28), y + 2.25, offset)
        }
        const tint = dice.pick([[.5, .36, .17], [.55, .42, .24], [.3, .42, .5], [.5, .2, .1]])
        for (let i = 0; i < count; i++) {
          const width = x + wide + (breadth - 2 * wide) * (i + .5) / count
          const lit = on && dice.chance(.7)
          geo.set(GLOW, lit ? tint.map(v => v * dice.between(.5, 1)) : [.01, .012, .014], { rust: 0, grow: 0 })
          plate(width - breadth / count / 2 + .28, y + .95, width + breadth / count / 2 - .28, y + 2.25, -.05)
        }
      } else {
        plate(x + wide, y + wide, x1 - wide, y + 3 - wide, offset)
      }
      if (!win && !low && Math.abs(x) < 40 && Math.abs(y) < 24 && dice.chance(.25)) {
        geo.set(CERAMIC, tint.map(v => v * .7), PAINTED)
        const width = x + dice.between(.6, breadth - 1.4)
        const height = y + dice.between(.5, 1.7)
        plate(width, height, width + .8, height + .7, offset + .03)
      }
      x = x1
    }
  }
  // the plate the lock sits in
  {
    geo.set(CERAMIC, [.42, .44, .45], PAINTED)
    const count = 40
    for (let i = 0; i < count; i++) {
      const placeAt = away => {
        const angle = away / count * TAU
        const cosine = Math.cos(angle)
        const sine = Math.sin(angle)
        const height = Math.min(12.2 / Math.max(.001, Math.abs(cosine)), 3 / Math.max(.001, Math.abs(sine)))
        return [[cosine * 1.4, sine * 1.4, .03], [cosine * height, sine * height, swell(sine * height) + .03]]
      }
      const [corner1, corner2] = placeAt(i)
      const [corner4, corner3] = placeAt(i + 1)
      geo.quad(corner1, corner2, corner3, corner4, [0, 0, 1])
    }
  }
  // the lock: collar, a short bright tunnel, and the leaf swung wide open
  geo.set(PANEL, [1.3, .85, .15], { rust: .4, grow: 0 }).tube(
    Array.from({ length: 41 }, (_, i) => [Math.cos(i / 40 * TAU) * 1.3, Math.sin(i / 40 * TAU) * 1.3, .1]),
    .13,
    low ? 6 : 10
  )
  {
    geo.set(CERAMIC, [.75, .76, .72], PAINTED)
    const count = 32
    for (let i = 0; i < count; i++) {
      const angle = i / count * TAU
      const nextAngle = (i + 1) / count * TAU
      const cosine = Math.cos(angle) * 1.2
      const sine = Math.sin(angle) * 1.2
      const nextCosine = Math.cos(nextAngle) * 1.2
      const nextSine = Math.sin(nextAngle) * 1.2
      const middle = (angle + nextAngle) / 2
      geo.quad([cosine, sine, .1], [nextCosine, nextSine, .1], [nextCosine, nextSine, -1.6], [cosine, sine, -1.6], [
        -Math.cos(middle),
        -Math.sin(middle),
        0
      ])
    }
  }
  geo.set(GLOW, [.42, .37, .27], { rust: 0, grow: 0 }).quad([-1.2, -1.2, -1.6], [1.2, -1.2, -1.6], [1.2, 1.2, -1.6], [
    -1.2,
    1.2,
    -1.6
  ], [0, 0, 1])
  geo.set(RUBBER, [.3, .3, .3], WORN)
  for (const x of [-.8, .8]) geo.slab(x - .16, -1.1, -1.58, x + .16, .75, -1.45, .02)
  geo.set(CERAMIC, [.3, .3, .3], PAINTED).slab(-1.2, -1.2, -1.58, 1.2, -.95, -.9, .02)
  geo.push().move(-1.42, 0, .2).rotY(-2.1)
  geo.set(CERAMIC, [.62, .63, .6], PAINTED).cyl([1.3, 0, -.09], [1.3, 0, .09], 1.22, 1.22, 40)
  geo.set(STEEL, [.9, .9, .9], WORN).tube(
    Array.from({ length: 25 }, (_, i) => [1.3 + Math.cos(i / 24 * TAU) * .3, Math.sin(i / 24 * TAU) * .3, .2]),
    .022,
    8
  )
  for (let i = 0; i < 4; i++) {
    const angle = i * TAU / 4 + .4
    geo.cyl([1.3, 0, .16], [1.3 + Math.cos(angle) * .3, Math.sin(angle) * .3, .2], .014, .014, 6)
  }
  geo.cyl([1.3, 0, .08], [1.3, 0, .2], .05, .05, 12)
  for (const y of [-.5, .5]) geo.slab(-.12, y - .1, -.06, .3, y + .1, .06, .02)
  geo.pop()
  // rungs, going down out of sight
  geo.set(STEEL, [1.2, .9, .3], WORN)
  for (const side of [-1, 1]) {
    geo.tube([[side * 2.4 - .35, -1.2, .02], [side * 2.4 - .35, -1.2, .22], [side * 2.4 - .35, 1.2, .22], [
      side * 2.4 - .35,
      1.2,
      .02
    ]], .022, 7)
  }
  for (let y = -13; y < -1.8; y += .42) {
    geo.tube([[-.28, y, swell(y)], [-.28, y, swell(y) + .16], [.28, y, swell(y) + .16], [.28, y, swell(y)]], .016, 6)
  }
  const no = String(1 + numberOf('hull number', seed) % 48).padStart(2, '0')
  text(geo, 'LOCK ' + no, 0, 1.95, .02, .5, [.42, .44, .45], { ink: 1, pad: .1 })
  for (const [x, y, z] of FLOODS) {
    const sine = Math.sign(x)
    geo.set(STEEL, [.5, .5, .5], WORN).tube([[x + sine * .6, y + .5, swell(y)], [x + sine * .4, y + .5, .8], [x, y, z]],
      .05, 8)
    geo.push().move(x, y, z).rotY(-sine * .6).rotX(.7)
    geo.set(CERAMIC, [.2, .2, .2], PAINTED).slab(-.34, -.2, -.22, .34, .2, 0, .03)
    geo.set(LAMP, [.85, .93, 1], { rust: 0, grow: 0, variant: 1 }).slab(-.29, -.15, 0, .29, .15, .012, .003)
    geo.pop()
  }
  for (let i = 0; i < (low ? 5 : 10); i++) {
    const x = dice.between(-width, width) * .8
    const y = dice.between(-count, count) * .7
    if (Math.hypot(x, y) < 14) continue
    const z = swell(y)
    geo.set(CERAMIC, [.3, .31, .32], PAINTED)
    if (dice.chance(.5)) {
      const height = dice.between(3, 8)
      geo.cyl([x, y, z], [x, y, z + height], .12, .05, 8)
      for (let index = 1; index < 4; index++) {
        geo.cyl([x - .9 + index * .15, y, z + height * index / 4], [x + .9 - index * .15, y, z + height * index / 4],
          .03, .03, 5)
      }
    } else {
      geo.cyl([x, y, z], [x, y, z + 1.6], .16, .14, 8)
      geo.push().move(x, y, z + 1.6).rotX(dice.between(.5, 2.2)).rotZ(dice.between(-.6, .6))
      geo.lathe(0, 0, 0, [[0, 0], [.5, .06], [1, .24], [1.5, .56], [1.52, .6], [1, .3], [.5, .11], [0, .05]], 24)
      geo.pop()
    }
  }
  // the frames of the ship
  for (let x = -192; x <= 192; x += 48) {
    if (Math.abs(x) > width) continue
    geo.set(CERAMIC, [.24, .25, .26], PAINTED)
    for (let y = -count; y < count; y += 6) {
      const width = x === 0 ? 20 : 0
      const z = swell(y + 3)
      geo.slab(x + width - .5, y, z - .3, x + width + .5, y + 5.94, z + .34, .05)
    }
  }
  geo.back()
  return geo
}

// What was not fastened down: goes out with him
export const LOOSE = 7

export function loose(geo, variant) {
  const clean = { rust: 0, grow: 0 }
  geo.solid = false
  if (variant < 3) {
    geo.set(MATERIAL.PAPER, [1, .97, .88], { ...clean, variant }).box(0, 0, 0, .21, .004, .29, .001)
  } else if (variant === 3) {
    geo.set(CERAMIC, [1.6, 1.5, 1.3], { ...clean, variant: 2 }).lathe(0, 0, 0, [[0, .004], [.034, .003], [.038, .012], [
      .04,
      .09
    ], [.037, .092], [.034, .06], [0, .058]], 18)
  } else if (variant === 4) {
    geo.set(CERAMIC, [1.1, 1.08, .98], { ...clean, variant: 4 }).tube([[0, 0, 0], [0, .1, .01], [0, .19, 0]], v =>
      .05 + .012 * Math.sin(v * 3), 12, true).tube([[-.05, .18, 0], [-.07, .24, .02]], .014, 8, true)
  } else if (variant === 5) {
    geo.set(RUBBER, [.5, .48, .45], clean).tube([[0, .26, 0], [0, .1, 0], [0, .03, -.02], [0, .02, -.2]], nextSine =>
      .062 - nextSine * .014, 12, true)
  } else {
    geo.set(MATERIAL.STEEL, [1, 1, 1], clean).box(0, 0, 0, .26, .03, .03, .006)
  }
  return geo
}
