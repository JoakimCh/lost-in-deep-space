// The stacks in the cargo holds, and the one container that stands open: a family's things, tied down and kept for the
// arrival.
import { MATERIAL, curve, plank } from './geo.js'
import { PROPS } from './props.js'
import { text } from './signs.js'
import { beams, container, STACKED } from './box.js'
import { carton } from './carton.js'
import { folded } from './bedding.js'
import { LEFT } from './street.js'
import { diceFor } from '../lib/chance.js'
import { TAU } from '../lib/numbers.js'

const { STEEL, TIMBER, CERAMIC, FABRIC, CARPET } = MATERIAL
const WOOD = [[1.25, .92, .6], [.78, .5, .32], [1.0, .68, .42]]
const CLEAN = { rust: 0, grow: .05 }
const WORN = { rust: .2, grow: .04 }
const BRASS = [1.5, 1.12, .6]
const SCALE = .84
const PAINT = [[1.1, .45, .12], [.18, .4, .5], [.75, .68, .5], [.5, .12, .08], [.28, .36, .2]]
const STRAP = [.62, .34, .1]

function chest(geo, dice, parts, width, tall, depth) { // four drawers, wrapped round the middle so they stay shut
  geo.set(TIMBER, parts, CLEAN).slab(-width / 2, .06, 0, width / 2, tall, depth, .004).slab(-width / 2 - .015, tall,
    -.005, width / 2 + .015, tall + .022, depth + .02, .005)
  for (const x of [-width / 2 + .03, width / 2 - .03]) {
    for (const z of [.03, depth - .03]) {
      geo.slab(x - .022, 0, z - .022, x + .022, .06, z + .022, .003)
    }
  }
  const count = 4
  const height = (tall - .1) / count
  for (let i = 0; i < count; i++) {
    const y = .08 + i * height
    geo.set(TIMBER, plank(dice, parts, .9, 1.12), CLEAN).slab(-width / 2 + .02, y + .008, depth, width / 2 - .02,
      y + height - .008, depth + .014, .004)
    geo.set(STEEL, BRASS, WORN)
    for (const x of [-width * .28, width * .28]) {
      geo.push().move(x, y + height / 2, depth + .014).rotX(Math.PI / 2).lathe(0, 0, 0, [[.007, 0], [.007, .012], [.017,
        .02], [
        .014,
        .03
      ], [0, .032]], 12).pop()
    }
  }
}

export function chair(geo, dice, wood) { // plain and well made
  geo.set(TIMBER, wood, CLEAN)
  for (const side of [-1, 1]) {
    geo.cyl([side * .17, 0, .17], [side * .155, .43, .15], .014, .018, 8)
    geo.tube([[side * .17, 0, -.2], [side * .155, .43, -.16], [side * .15, .66, -.18], [side * .14, .88, -.225]], .016,
      8)
    geo.cyl([side * .164, .2, .16], [side * .163, .2, -.18], .009, .009, 6)
  }
  geo.cyl([-.163, .2, -.01], [.163, .2, -.01], .009, .009, 6)
  geo.sheet(12, 10, (u, v) => {
    const x = (u - .5) * 2
    const z = (v - .5) * 2
    const curve = 1 - .1 * z ** 2
    return [x * .195 * curve, .455 - .014 * Math.exp(-(x * x + z * z) * 2.2), z * .185]
  }, .5)
  geo.slab(-.18, .428, -.175, .18, .443, .175, .003)
  for (const y of [.62, .72, .82]) {
    geo.sheet(8, 2, (u, v) => [(u - .5) * .29, y + v * .05, -.172 - (y - .6) * .2 - .022 * Math.sin(u * Math.PI)], .3)
      .sheet(8, 2, (u, v) => [(.5 - u) * .29, y + v * .05, -.182 - (y - .6) * .2 - .022 * Math.sin(u * Math.PI)], .3)
  }
}

function cradle(geo, dice, wood) { // along x, on two rockers
  const width = .37
  const depth = .2
  for (const side of [-1, 1]) {
    geo.set(TIMBER, wood, CLEAN).tube(
      curve([[side * .28, .075, -.28], [side * .28, .02, -.12], [side * .28, .008, 0], [side * .28, .02, .12], [
        side * .28,
        .075,
        .28
      ]], 11),
      .013,
      7
    )
    geo.slab(side * .28 - .012, .02, -.03, side * .28 + .012, .16, .03, .002)
  }
  geo.set(TIMBER, wood, CLEAN).slab(-width, .15, -depth + .02, width, .165, depth - .02, .002)
  for (const side of [-1, 1]) {
    geo.push().move(0, .155, side * depth).rotX(side * .16)
    geo.slab(-width, 0, -.008, width, .24, .008, .004)
    geo.pop()
    geo.push().move(side * width, .155, 0)
    geo.slab(-.008, 0, -depth - .03, .008, side < 0 ? .42 : .28, depth + .03, .006)
    geo.pop()
  }
  geo.set(FABRIC, [1.5, 1.45, 1.3], CLEAN).slab(-width + .02, .17, -depth + .01, width - .02, .22, depth - .01, .02)
  folded(geo, dice, .14, .22, 0, .3, .28, [.62, .5, .26])
}

function rolled(geo, dice, high, radius0) {
  const tint = dice.pick([[.5, .14, .12], [.2, .3, .42], [.24, .34, .24]])
  geo.set(CARPET, tint, CLEAN).cyl([0, 0, 0], [0, high, 0], radius0, radius0, 20)
  geo.set(FABRIC, [.85, .78, .6], CLEAN)
  for (const y of [high * .25, high * .72]) {
    geo.tube(
      Array.from({ length: 17 },
        (_, i) => [Math.cos(i / 16 * TAU) * (radius0 + .004), y, Math.sin(i / 16 * TAU) * (radius0 + .004)]),
      .006,
      5
    )
  }
}

function lamp(geo, dice) { // for beside a chair that is packed further in
  const tint = dice.pick([[.9, .72, .42], [.5, .62, .55], [.8, .42, .3]])
  geo.set(STEEL, BRASS, WORN).lathe(0, 0, 0, [[.13, 0], [.13, .014], [.03, .03], [.011, .05], [.011, 1.3], [0, 1.3]],
    20)
  geo.set(FABRIC, tint, CLEAN).lathe(0, 1.22, 0, [[.19, 0], [.11, .24]], 26).lathe(0, 1.22, 0, [[.108, .238], [.188,
    0]], 26)
  geo.tube(curve([[.12, .02, 0], [.05, .3, .03], [-.02, .6, .018], [.02, .9, -.018], [0, 1.15, .014]], 14), .004, 5)
}

// floor at y = 0, the back at -x, the doors at +x; 2.7 by 1.9 and 1.85 high. A way in is left down the middle
function goods(site) {
  // flat webbing: w is half its width
  const { geo } = site
  const dice = diceFor('household', site.seed)
  const parts = dice.pick(WOOD)
  geo.own(dice)
  const at = (x, y, z, angle, draw) => {
    geo.push().move(x, y, z).rotY(angle)
    draw()
    geo.pop()
  }
  const strap = (place, half) => {
    geo.set(FABRIC, STRAP, CLEAN)
    const boxes = place.map(row => [row.map((v, index) => v - half[index]), row.map((v, index) => v + half[index])])
    for (let step = 0; step < place.length - 1; step++) {
      const [corner1, corner2] = boxes[step]
      const [corner4, corner3] = boxes[step + 1]
      const length = Math.hypot(...place[step + 1].map((v, index) => v - place[step][index])) * 3
      geo.quad(corner1, corner2, corner3, corner4, null, [0, 0, .1, 0, .1, length, 0, length])
      geo.quad(corner2, corner1, corner4, corner3, null, [.1, 0, 0, 0, 0, length, .1, length])
    }
  }
  at(-1.33, 0, -.42, Math.PI / 2, () => {
    chest(geo, dice, parts, .86, .84, .44)
    geo.push().move(-.16, .862, .2)
    carton(geo, dice, .44, .3, .34, 'CURTAINS')
    geo.move(.02, .3, 0)
    carton(geo, dice, .4, .24, .32, 'FRAGILE')
    geo.pop()
    geo.push().move(.28, .862, .2).rotY(.4)
    geo.set(CERAMIC, dice.pick([[.62, .3, .2], [.3, .42, .5]]), { rust: 0, grow: .05, variant: 2 }).lathe(0, 0, 0, [[0,
      0], [.05, 0], [.085, .06], [.09, .12], [.05, .2], [.036, .23], [.045, .26], [.036, .258], [.028, .23], [0, .2]],
      22)
    geo.pop()
  })
  at(-1.2, 0, .32, .1, () => {
    geo.push().rotX(.05)
    rolled(geo, dice, 1.72, .105)
    geo.pop()
  })
  at(-1.14, 0, .72, 0, () => lamp(geo, dice))
  at(-.38, 0, -.67, 0, () => {
    carton(geo, dice, .56, .4, .46, 'BOOKS')
    geo.move(.02, .4, 0).rotY(.05)
    carton(geo, dice, .54, .38, .44, 'KITCHEN')
    geo.move(-.03, .38, .01).rotY(-.09)
    carton(geo, dice, .46, .3, .4, dice.pick(['WINTER', 'LETTERS', 'SUNDAYS']))
  })
  at(.27, 0, -.68, .04, () => {
    carton(geo, dice, .58, .42, .44, 'BOOKS')
    geo.move(-.01, .42, 0).rotY(-.06)
    carton(geo, dice, .48, .3, .4, 'BALCONY')
  })
  at(-.5, 0, .7, Math.PI, () => {
    chair(geo, dice, parts)
    geo.push().move(0, .915, .02).rotZ(Math.PI)
    chair(geo, dice, parts)
    geo.pop()
  })
  at(.22, 0, .69, Math.PI, () => cradle(geo, dice, parts))
  for (const x of [-.52, -.24]) {
    strap([[x, 1.1, -.94], [x, 1.1, -.46], [x, .79, -.44], [x, .02, -.425]], [.018, 0, 0])
  }
  for (const x of [.12, .42]) {
    strap([[x, .74, -.94], [x, .74, -.47], [x, .43, -.455], [x, .02, -.45]], [.018, 0, 0])
  }
  strap([[-1.36, .52, -.862], [-.868, .52, -.862], [-.868, .52, .022], [-1.36, .52, .022]], [0, .018, 0])
  strap([[-.78, .62, .95], [-.7, .62, .5], [-.3, .62, .5], [-.22, .62, .95]], [0, .018, 0])
  geo.push().move(1.02, 1.28, -.965)
  geo.set(CERAMIC, [.8, .77, .66], { rust: .1, grow: .08, variant: 4 }).slab(-.26, -.17, -.012, .26, .17, -.001, .002)
  const back = [.8, .77, .66]
  for (let y = -.15; y < .13; y += .05) {
    text(geo, ' ', 0, y + .025, 0, .05, back, { ink: 1, pad: 0, width: .5 })
  }
  text(geo, 'HOUSEHOLD ' + dice.whole(12, 988), 0, .1, .001, .055, back, { ink: 1, pad: 0 })
  text(geo, dice.whole(2, 6) + ' PERSONS', 0, .015, .001, .036, back, { ink: 1, pad: 0 })
  text(geo, 'OPEN ON ARRIVAL', 0, -.085, .001, .044, back, { ink: 1, pad: 0 })
  geo.pop()
  if (dice.chance(.7)) at(.72, 0, .62, Math.PI / 2, () => LEFT.trike(site, geo, dice))
  geo.back()
  geo.hit(-1.12, .7, -.42, .48, 1.4, .88)
  geo.hit(-1.18, .85, .5, .36, 1.7, .72)
  geo.hit(-.04, .55, -.68, 1.24, 1.1, .5)
  geo.hit(-.1, .45, .7, 1.2, .9, .46)
  site.surf([-.1, .725, -.62])
  site.surf([.62, .01, -.25])
  site.use('look', [-.5, 1.05, 0], { what: 'household', label: "Somebody's things" })
}

PROPS.containers = (site, home) => { // freight, up to three high
  const { geo, dice } = site
  const count = Math.max(dice.whole(1, 3), home ? dice.whole(1, 3) : 1)
  let y = 0
  for (let i = 0; i < count; i++) {
    const open = home && !i
    const tint = dice.pick(PAINT)
    const painted = (open ? 'HOME' : dice.pick(['EREB', 'HAUL', 'FARM', 'COLD', 'SEED', 'HOME'])) + ' ' +
      dice.whole(1000, 9999)
    geo.push().move(dice.between(-.08, .08), y, dice.between(-.08, .08)).rotY(dice.between(-.03, .03))
    if (!open && dice.chance(.5)) geo.rotY(Math.PI)
    geo.push().move(-1.45, 0, -1.05).basis([SCALE, 0, 0], [0, SCALE, 0], [0, 0, SCALE])
    if (!i) beams(geo, 2.9 / SCALE)
    container(geo, dice, 0, tint, painted, 2.9 / SCALE, open ? 1 : 0)
    geo.pop()
    if (open) {
      geo.hit(0, .09, 0, 2.9, .18, 2.1)
      geo.hit(0, 2.12, 0, 2.9, .1, 2.1)
      for (const side of [-1, 1]) {
        geo.hit(0, 1.1, side * 1.02, 2.9, 2.15, .07)
        geo.hit(1.02, 1.1, side * 1.28, .86, 2.1, .42)
      }
      geo.hit(-1.41, 1.1, 0, .08, 2.15, 2.1)
      geo.push().move(0, .176, 0)
      goods(site)
      geo.pop()
    } else {
      geo.hit(0, 1.1, 0, 2.9, 2.2, 2.1)
    }
    geo.pop()
    y += STACKED * SCALE
  }
  if (!home && dice.chance(.4)) site.surf([1.8, .01, .3])
}
