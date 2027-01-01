// The laundry's folding table: stacks folded in three, a shirt somebody got halfway with, odd socks waiting for the
// other one, and a canvas cart.
import { MATERIAL } from './geo.js'
import { towel } from './lock.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'
import { TAU } from '../lib/numbers.js'

const { STEEL, CERAMIC, RUBBER, FABRIC, TIMBER } = MATERIAL
const PAINTED = { rust: .3, grow: .14, variant: 4 }
const WORN = { rust: .3, grow: .05 }
const CLEAN = { rust: 0, grow: .05 }
const CHROME = [1.35, 1.35, 1.32]
const WASH = [[1.5, 1.46, 1.34], [1.5, 1.46, 1.34], [.8, 1, 1.12], [1.15, .72, .58], [.78, .98, .78], [.42, .5, .68]]

const cloth = (geo, color, stepsU, stepsV, shape, shade = 3) => {
  const firstVertex = geo.vertexCount
  geo.set(FABRIC, color, CLEAN).sheet(stepsU, stepsV, shape)
  return geo.laid(firstVertex, shade)
}

// thrown down: a heap of folds on y
function crumple(geo, dice, x, y, z, radius, height, color) {
  const phase1 = dice.between(0, 6)
  const phase = dice.between(0, 6)
  const flat = dice.between(.75, 1)
  const count = dice.whole(3, 5)
  cloth(geo, color, 26, 9, (u, v) => {
    const angle = -u * TAU
    const side = 1 - v
    const width = side * (1 + .13 * Math.sin(angle * 2 + phase1) + .07 * Math.sin(angle * count + phase))
    return [x + Math.cos(angle) * width * radius,
      y + height * (1 - side ** 3.5) * (.8 + .2 * Math.sin(angle * 2 + phase) * side) +
      height * .26 * Math.sin(Math.cos(angle) * side * 6 + Math.sin(angle) * side * 3 + phase1) *
        (1 - side ** 4) +
      height * .13 * Math.sin(Math.sin(angle) * side * 13 - Math.cos(angle) * side * 5 + phase) *
        (1 - side ** 4), z + Math.sin(angle) * width * radius * flat]
  })
}

function sock(geo, dice, x, y, z, color) { // flat, toe to the right
  const shade = dice.between(.92, 1.05)
  const place = v =>
    v < .5
      ? [0, -.13 + v * .4]
      : [Math.sin(Math.min(1, (v - .5) * 3) * 1.45) * .045 + Math.max(0, v - .8) * .55,
        .07 + Math.sin(Math.min(1, (v - .5) * 3) * 1.5708) * .045]
  cloth(geo, color, 5, 18, (u, v) => {
    const [hereX, hereY] = place(v)
    const [nextX, nextY] = place(Math.min(1, v + .01))
    const [beforeX, beforeY] = place(Math.max(0, v - .01))
    const distance = Math.hypot(nextX - beforeX, nextY - beforeY) || 1
    const width = .042 * (v > .93 ? Math.sqrt(Math.max(.02, 1 - ((v - .93) / .07) ** 2)) : 1)
    const across = (.5 - u) * 2
    return [x + (hereX - (nextY - beforeY) / distance * -across * width) * shade,
      y + .008 * (1 - Math.abs(across) ** 4), z + (hereY + (nextX - beforeX) / distance * -across * width) * shade]
  }, 5)
}

function shirt(geo, dice, x, y, z, color) { // on its back, one sleeve folded in already
  const phase = dice.between(0, 6)
  const wrinkle = (x, y) => .004 * Math.sin(x * 22 + y * 9 + phase) * Math.sin(y * 17 + phase)
  const arm = (side, len, turn, y0) => {
    const cosine = Math.cos(turn)
    const sine = Math.sin(turn)
    cloth(geo, color, 7, 10, (u, v) => {
      const length = v * len
      const width = (.085 - .03 * v) * (u - .5) * 2
      const legX = side * (.2 + length * cosine - width * sine * side)
      const farZ = -.22 + length * sine + width * cosine * side
      return [x + legX, y + y0 + .014 * (1 - Math.abs(u * 2 - 1) ** 5) + wrinkle(legX, farZ), z + farZ]
    }, 4)
  }
  arm(1, .5, .75, 0)
  cloth(geo, color, 16, 16, (u, v) => {
    const place = (u - .5) * 2
    const width = .235 - .012 * Math.sin(v * Math.PI)
    const top = Math.abs(place) < .3 ? .02 * (1 - (place / .3) ** 2) : -.05 * (Math.abs(place) - .3)
    const farZ = .33 - v * (.63 + top)
    return [x + place * width, y + .02 * (1 - Math.abs(place) ** 8) + wrinkle(place * .3, farZ), z + farZ]
  }, 4)
  arm(-1, -.36, -.5, .02)
  geo.set(FABRIC, color.map(v => v * .8), CLEAN).slab(x - .014, y + .02, z - .26, x + .014, y + .0245, z + .31, .001)
  geo.set(CERAMIC, [.95, .93, .86], { ...CLEAN, variant: 2 })
  for (let i = 0; i < 6; i++) {
    geo.cyl([x, y + .024, z - .22 + i * .095], [x, y + .0265, z - .22 + i * .095], .0055, .0055, 8)
  }
  geo.set(FABRIC, color, CLEAN)
  for (const side of [-1, 1]) {
    geo.push().move(x + side * .04, y + .024, z - .275).rotY(side * -.6).slab(-.045, 0, -.022, .045, .008, .022, .004)
      .pop()
  }
}

export function cart(site, dice) { // canvas in a steel frame, on castors
  const { geo } = site
  const tint = dice.pick([[.95, .9, .74], [.5, .62, .7], [.66, .7, .52]])
  const width = .4
  const depth = .28
  const curveAt = cosine => Math.sign(cosine) * Math.abs(cosine) ** .55
  const firstVertex = geo.vertexCount
  geo.set(FABRIC, tint, { rust: .2, grow: .08 }).sheet(36, 9, (u, v) => {
    const angle = -u * TAU
    const shade = .86 + .14 * v + .035 * Math.sin(v * Math.PI) * (1 + .5 * Math.sin(angle * 5))
    return [curveAt(Math.cos(angle)) * width * shade, .2 + v * .6, curveAt(Math.sin(angle)) * depth * shade]
  })
  geo.weave(firstVertex, 7, 2.4)
  // and its inside
  {
    const firstVertex = geo.vertexCount
    geo.sheet(36, 3, (u, v) => {
      const angle = u * TAU
      const shade = .94 + .05 * v
      return [curveAt(Math.cos(angle)) * width * shade, .56 + v * .24, curveAt(Math.sin(angle)) * depth * shade]
    })
    geo.weave(firstVertex, 7, 1)
  }
  const rim = Array.from({ length: 29 }, (_, i) => {
    const angle = i / 28 * TAU
    return [curveAt(Math.cos(angle)) * (width + .008), .8, curveAt(Math.sin(angle)) * (depth + .008)]
  })
  geo.set(STEEL, CHROME, WORN).tube(rim, .013, 7)
  geo.slab(-width * .86, .165, -depth * .86, width * .86, .2, depth * .86, .01)
  for (const leftRight of [-1, 1]) {
    for (const side of [-1, 1]) {
      const x = leftRight * width * .8
      const z = side * depth * .8
      geo.set(STEEL, CHROME, WORN).cyl([x, .1, z], [x, .17, z], .01, .01, 7).slab(x - .02, .05, z - .024, x + .02, .105,
        z - .02, .001).slab(x - .02, .05, z + .02, x + .02, .105, z + .024, .001)
      geo.set(RUBBER, [.25, .25, .26], CLEAN).cyl([x, .045, z - .015], [x, .045, z + .015], .045, .045, 14)
    }
  }
  text(geo, 'LAUNDRY', 0, .55, depth * 1.045, .075, [.5, .48, .42], { ink: 1, pad: .02 })
  const heap = dice.whole(3, 5)
  crumple(geo, dice, 0, .62, 0, .36, .1, dice.pick(WASH))
  for (let i = 0; i < heap; i++) {
    crumple(geo, dice, dice.between(-.17, .17), .68 + i * .022, dice.between(-.08, .08), dice.between(.15, .21),
      dice.between(.08, .13), dice.pick(WASH))
  }
  // one that did not go all the way in
  const x = dice.between(-.18, .12)
  const shade = dice.pick(WASH)
  const phase = dice.between(0, 6)
  const hangs = (u, v) => {
    const share = Math.min(1, v * 2.2)
    const lower = Math.max(0, v - .4545) / .5455
    return [x + (u - .5) * .24 + .012 * Math.sin(v * 7 + phase), .775 + .045 * Math.sin(share * 2.4) - lower * .3,
      .1 + share * (depth - .075) + .012 * Math.sin(u * 14 + phase) * lower + .02 * Math.sin(lower * 1.6)]
  }
  {
    const firstVertex = geo.vertexCount
    geo.set(FABRIC, shade, CLEAN).sheet(12, 14, (u, v) => hangs(1 - u, v))
    geo.weave(firstVertex, .8, 1.6)
  }
  geo.hit(0, .42, 0, .86, .84, .62)
}

export function folding(site, halfLong) { // the table lies along x, a = half its length
  const { geo } = site
  const dice = diceFor('folding table', site.seed)
  const height = .9
  const fullDepth = .48
  geo.own(dice, site)
  geo.set(CERAMIC, dice.pick([[.88, .87, .8], [.62, .74, .74], [.86, .8, .64]]), PAINTED).slab(-halfLong, height - .032,
    -fullDepth, halfLong, height, fullDepth, .008)
  geo.set(STEEL, CHROME, WORN)
  for (const z of [-fullDepth, fullDepth]) {
    geo.slab(-halfLong + .004, height - .028, z - .004, halfLong - .004, height - .006, z + .004, .002)
  }
  for (const x of [-halfLong, halfLong]) {
    geo.slab(x - .004, height - .028, -fullDepth + .004, x + .004, height - .006, fullDepth - .004, .002)
  }
  const wide = halfLong - .1
  const depth = fullDepth - .07
  geo.set(CERAMIC, [.5, .54, .55], PAINTED)
  for (const leftRight of [-1, 1]) {
    for (const side of [-1, 1]) {
      geo.slab(leftRight * wide - .02, .02, side * depth - .02, leftRight * wide + .02, height - .032,
        side * depth + .02, .005)
    }
  }
  for (const side of [-1, 1]) {
    geo.slab(-wide, height - .085, side * depth - .012, wide, height - .032, side * depth + .012, .003).slab(-wide, .2,
      side * depth - .012, wide, .235, side * depth + .012, .003)
  }
  for (const side of [-1, 1]) {
    geo.slab(side * wide - .012, height - .085, -depth, side * wide + .012, height - .032, depth, .003).slab(
      side * wide - .012,
      .2,
      -depth,
      side * wide + .012,
      .235,
      depth,
      .003
    )
  }
  geo.set(RUBBER, [.25, .25, .25], CLEAN)
  for (const leftRight of [-1, 1]) {
    for (const side of [-1, 1])
      geo.cyl([leftRight * wide, 0, side * depth], [leftRight * wide, .022, side * depth], .026, .022, 10)
  }
  geo.set(TIMBER, [1.35, 1.08, .74], { rust: .1, grow: .08 })
  for (let i = 0; i < 7; i++) {
    const z = -depth + .05 + i * (depth * 2 - .1) / 6
    geo.slab(-wide - .01, .235, z - .045, wide + .01, .253, z + .045, .003)
  }
  const stack = (x, y, z, count, width = .27, depth = .36) => {
    const cloth = dice.pick(WASH)
    const back = dice.chance(.5)
    geo.push().move(x, y, z).rotY((back ? Math.PI : 0) + dice.between(-.07, .07))
    for (let i = 0; i < count; i++) {
      const shade = dice.chance(.75) ? cloth : dice.pick(WASH)
      towel(geo, dice, 0, i * .062, 0, width, depth, shade)
      geo.slab(-width / 2 + .012, i * .062 + .005, -depth / 2 - .003, width / 2 - .012, i * .062 + .055,
        -depth / 2 + .03, .008)
    }
    geo.pop()
  }
  // along the table: finished at one end, the work in the middle, what is left over at the other
  const finished = dice.chance(.5) ? 1 : -1
  const end = halfLong - .26
  stack(finished * end, height, -.2, dice.whole(3, 6))
  stack(finished * end, height, .21, dice.whole(1, 4))
  if (halfLong > 1.2) stack(finished * (end - .36), height, -.2, dice.whole(1, 4))
  geo.push().move(finished * (halfLong > 1.2 ? .22 : .1), height + .001, .08).rotY(dice.between(-.12, .12))
  shirt(geo, dice, 0, 0, 0, dice.pick([[.42, .6, .85], [.9, .42, .32], [.5, .68, .48]]))
  geo.pop()
  const odd = dice.whole(3, halfLong > 1.2 ? 5 : 3)
  for (let i = 0; i < odd; i++) {
    geo.push().move(-finished * (halfLong - .15 - i * .175), height + .001, .27).rotY(dice.between(-.1, .1))
    sock(geo, dice, 0, 0, 0, dice.pick([[.5, .52, .58], [.9, .3, .22], [.2, .22, .3], [.32, .5, .42], [.95, .75, .3]]))
    geo.pop()
  }
  crumple(geo, dice, -finished * (halfLong - .36), height, -.2, .24, .1, dice.pick(WASH))
  crumple(geo, dice, -finished * (halfLong - .46), height + .03, -.14, .16, .09, dice.pick(WASH))
  stack(-wide + .3, .253, 0, dice.whole(3, 6), .34, .5)
  stack(wide - .3, .253, 0, dice.whole(2, 5), .34, .5)
  {
    const tint = dice.pick([[.2, .42, .62], [.75, .24, .14], [.24, .5, .34]])
    geo.push().move(dice.between(-.12, .12), .253, .1).rotY(dice.between(-.4, .4))
    geo.set(CERAMIC, tint, { rust: .1, grow: .06, variant: 4 }).slab(-.1, 0, -.055, .1, .27, .055, .004)
    for (const angle of [0, Math.PI]) {
      geo.push().rotY(angle)
      text(geo, 'SOAP', 0, .17, .0565, .07, tint, { ink: 2, pad: .01 })
      geo.pop()
    }
    geo.pop()
  }
  geo.back()
  geo.hit(0, height / 2, 0, halfLong * 2, height, fullDepth * 2)
  site.surf([-finished * .1, height + .01, -.3])
  site.use('look', [-finished * (halfLong - .35), height + .05, .3], { what: 'folding', label: 'The folding table' })
}
