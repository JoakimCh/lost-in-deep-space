// Bookcases with real books in them, and pews: joiner's work.
import { made } from './made.js'
import { MATERIAL } from './geo.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const { TIMBER, FABRIC, CERAMIC, PAPER, STEEL } = MATERIAL
const CLEAN = { rust: 0, grow: .08 }
const CLOTH = [[.3, .06, .05], [.07, .11, .2], [.07, .16, .1], [.42, .3, .1], [.2, .11, .06], [.24, .25, .25], [.5, .46,
  .36], [.05, .05, .055], [.12, .24, .26], [.36, .15, .08], [.26, .1, .2]]
const GOLD = [.62, .46, .16]
const CREAM = [.74, .68, .52]
// one volume standing on its lower edge: x from 0 to w, its back towards +z
export function volume(...args) {
  return made('soft', volume_, args)
}

function volume_(geo, wide, height, deep, tint, { round, mark, top }) {
  const bulge = round && !geo.low ? wide * .24 : 0
  const count = geo.low || !round ? 1 : 4
  const id = []
  geo.set(FABRIC, tint, CLEAN)
  for (let i = 0; i <= count; i++) {
    const u = i / count
    const shade = u * 2 - 1
    const near = round ? shade * .8 : 0
    for (const y of [0, height]) {
      id.push(
        geo.vertex([u * wide, y, bulge * (1 - shade * shade)], [Math.sin(near), 0, Math.cos(near)], u * wide * 5, y * 5)
      )
    }
  }
  for (let i = 0; i < count; i++) {
    const here = id[i * 2]
    const next = id[i * 2 + 2]
    geo.tri(here, next, next + 1)
    geo.tri(here, next + 1, here + 1)
  }
  const uvs = [0, 0, deep * 5, 0, deep * 5, height * 5, 0, height * 5]
  geo.quad([wide, 0, 0], [wide, 0, -deep], [wide, height, -deep], [wide, height, 0], [1, 0, 0], uvs)
  geo.quad([0, 0, -deep], [0, 0, 0], [0, height, 0], [0, height, -deep], [-1, 0, 0], uvs)
  if (top) {
    const margin = Math.min(.0025, wide * .15)
    geo.quad([0, height - .003, 0], [wide, height - .003, 0], [wide, height - .003, -deep], [0, height - .003, -deep], [
      0,
      1,
      0
    ])
    geo.set(CERAMIC, CREAM, { ...CLEAN, variant: 4 }).quad([margin, height - .0025, -.004], [wide - margin,
      height - .0025, -.004], [wide - margin, height - .0025, -deep], [margin, height - .0025, -deep], [0, 1, 0])
  }
  const farZ = bulge + .0006
  const strip = (y, shade, half, lift = 0) =>
    geo.quad([wide * (.5 - half), y - shade, farZ + lift], [wide * (.5 + half), y - shade, farZ + lift], [
      wide * (.5 + half),
      y + shade,
      farZ + lift
    ], [wide * (.5 - half), y + shade, farZ + lift], [0, 0, 1])
  if (mark === 1 || mark === 3) {
    geo.set(CERAMIC, GOLD, { ...CLEAN, variant: 2 })
    strip(height * .72, height * .055, .3)
    if (!geo.low) {
      strip(height * .9, .0012, .4)
      strip(height * .12, .0012, .4)
    }
  } else if (mark === 2) {
    geo.set(PAPER, CREAM, { ...CLEAN, variant: 99 })
    strip(height * .78, height * .07, .4)
  }
  if (mark === 3) {
    geo.set(FABRIC, tint.map(v => v * .35), CLEAN)
    strip(height * .72, height * .04, .24, .0012)
  }
}

export function bookcase(site) { // against the wall, 2.6 m wide, two bays of five shelves
  const { geo } = site
  const dice = diceFor('joiner bench', site.seed, ...geo.spot())
  const spot = site.dice.chance(.4) ? site.dice.between(-1, 1) : null
  const tint = dice.pick([[1.05, .92, .74], [.62, .46, .34], [.86, .66, .46]])
  const worn = { rust: .3, grow: .12 }
  const lib = site.type === 'library'
  geo.own(dice)
  geo.set(TIMBER, tint.map(v => v * .62), worn).slab(-1.28, .06, .012, 1.28, 2.18, .024, 0)
  geo.set(TIMBER, tint, worn)
  for (const x of [-1.3, 0, 1.3]) geo.slab(x - .016, 0, .015, x + .016, 2.19, .36, .003)
  geo.slab(-1.34, 2.19, .005, 1.34, 2.222, .385, .006).slab(-1.325, 2.165, .355, 1.325, 2.192, .372, .004)
  geo.set(TIMBER, tint.map(v => v * .8), worn).slab(-1.284, 0, .32, 1.284, .055, .335, .002)
  geo.set(TIMBER, tint, worn)
  for (let i = 0; i < 5; i++) {
    for (const side of [-1, 1]) {
      geo.slab(side < 0 ? -1.284 : .016, .055 + i * .42, .024, side < 0 ? -.016 : 1.284, .08 + i * .42, .352, .003)
    }
  }
  const wider = site.far ? 1.9 : 1
  let no = dice.whole(1, 60)
  for (let i = 0; i < 5; i++) {
    for (const side of [-1, 1]) {
      const y = .08 + i * .42
      const width = side < 0 ? -1.284 : .016
      const nextAngle = width + 1.268
      const seen = y < 1.65
      let x = width + .004
      let last = 0
      const full = dice.random() < .12 ? dice.between(.1, .4) : dice.between(.62, 1)
      const end = width + 1.268 * full
      const gap = i === 1 && spot !== null ? [spot - .13, spot + .13] : null
      if (lib) {
        dice.apart(() => {
          const shelfMark = no
          no += dice.whole(4, 19)
          if (geo.low) return
          geo.push().move(0, 0, .3535)
          text(geo, String(shelfMark).padStart(3, '0') + '-' + String(no).padStart(3, '0'), width + .634, y - .0125, 0,
            .015, [.75, .7, .56], { ink: 1, pad: .2 })
          geo.pop()
          geo.set(TIMBER, tint, worn)
        })
      }
      const put = (broad, high, deep, tint, look, lean = 0) => {
        const wide = lean ? high * Math.sin(lean) + broad * Math.cos(lean) : broad
        if (x + wide > nextAngle - .004) return false
        if (gap && x + wide > gap[0] && x < gap[1]) {
          x = gap[1]
          last = 0
          return true
        }
        geo.push().move(lean ? x + high * Math.sin(lean) : x, y, look.z)
        if (lean) geo.rotZ(lean)
        volume(geo, broad - .0008, high, deep, tint, { ...look, top: seen })
        geo.pop()
        x += wide
        last = lean ? 0 : high
        return true
      }
      while (x < end) {
        const roll = dice.random()
        const look = () => ({ round: dice.chance(.7), mark: dice.pick([0, 1, 1, 2, 3]),
          z: .325 + dice.between(-.018, .006) })
        // a set
        if (roll < .22) {
          const count = dice.whole(3, 9)
          const width = dice.between(.022, .045) * wider
          const high = dice.between(.21, .31)
          const depth = high * .68
          const parts = dice.pick(CLOTH)
          const thisLook = look()
          for (let j = 0; j < count && x < end; j++) {
            if (dice.chance(.93) &&
              !put(width, high - dice.random() * .001, depth, parts, { ...thisLook,
                z: thisLook.z + dice.between(-.004, .004) }))
            {
              break
            }
          }
        } // a few lying down
        else if (roll < .28 && x + .3 < end && !(gap && x + .3 > gap[0] && x < gap[1])) {
          let farY = y
          for (let j = dice.whole(2, 5); j--;) {
            const wide = dice.between(.02, .045)
            const width = dice.between(.2, .27)
            const thisLook = look()
            geo.push().move(x + width + dice.between(0, .015), farY, thisLook.z - .02).rotZ(Math.PI / 2)
            volume(geo, wide - .001, width, width * .7, dice.pick(CLOTH), { ...thisLook, top: true })
            geo.pop()
            farY += wide
          }
          x += .29
          last = 0
        } else if (roll < .33) {
          x += dice.between(.04, .22)
          last = 0
        } else {
          const height = dice.between(.17, .325)
          const shade = dice.between(.8, 1.15)
          if (!put(dice.between(.012, .05) * wider, height, height * dice.between(.6, .72), dice.pick(CLOTH).map(v =>
            v * shade
          ), look())) {
            break
          }
        }
      }
      // the last ones lean on the rest
      if (last && dice.chance(.75)) {
        for (let j = dice.whole(1, 2), index = dice.between(.12, .3); j--; index += .03) {
          const innerLast = Math.min(last, dice.between(.18, .3))
          if (!put(dice.between(.015, .035) * wider, innerLast, innerLast * .66, dice.pick(CLOTH), { round: 1, mark: 1,
            z: .32 }, index))
          {
            break
          }
        }
      } else if (last && x < nextAngle - .1 && !(gap && x + .1 > gap[0] && x < gap[1])) {
        geo.set(STEEL, [.5, .5, .5], { rust: .3, grow: .05 }).slab(x, y, .14, x + .002, y + .15, .27, 0).slab(x, y, .14,
          x + .09, y + .002, .27, 0)
      }
    }
  }
  geo.back()
  geo.hit(0, 1.1, .19, 2.6, 2.2, .36)
  site.hold?.('books', 0, 1.1, .19, 2.56, 2.1, .34)
  site.use('book', [0, 1.35, .3])
  if (spot !== null) site.surf([spot, .51, .25])
}

// free-standing, facing -z: a hollowed seat, a leaning back, ends sawn to a curve, and a ledge for the books of the row
// behind
export function pew(site) {
  const { geo } = site
  const dice = diceFor('joiner saw', site.seed, ...geo.spot())
  const tint = [1.05, .84, .64]
  const fullWorn = { rust: .35, grow: .12 }
  const worn = { rust: .35, grow: .06 }
  geo.own(dice)
  const LONG = 1.36
  const back = y => .155 + (y - .43) * .19
  // seen from the side: front depth and back depth by height
  const side = [[0, -.24, .25], [.06, -.24, .25], [.1, -.2, .23], [.3, -.19, .2], [.44, -.27, .205], [.6, -.285, .23], [
    .655,
    -.27,
    .24
  ], [.68, -.2, .245], [.7, -.05, .25], [.76, .05, .262], [.9, .11, .29], [.98, .15, .305], [1.01, .19, .3]]
  geo.set(TIMBER, tint.map(v => v * .82), fullWorn)
  for (const leftRight of [-1, 1]) {
    const x0 = leftRight * LONG - .025
    const x1 = leftRight * LONG + .025
    for (let i = 1; i < side.length; i++) {
      const [y0, near, far] = side[i - 1]
      const [y1, nextNear, nextFar] = side[i]
      const uvs = [far, y0, near, y0, nextNear, y1, nextFar, y1]
      geo.quad([x1, y0, far], [x1, y0, near], [x1, y1, nextNear], [x1, y1, nextFar], [1, 0, 0], uvs)
      geo.quad([x0, y0, near], [x0, y0, far], [x0, y1, nextFar], [x0, y1, nextNear], [-1, 0, 0], [near, y0, far, y0,
        nextFar, y1, nextNear, y1])
      geo.quad([x1, y0, near], [x0, y0, near], [x0, y1, nextNear], [x1, y1, nextNear], null)
      geo.quad([x0, y0, far], [x1, y0, far], [x1, y1, nextFar], [x0, y1, nextFar], null)
    }
    geo.quad([x0, 1.01, .3], [x1, 1.01, .3], [x1, 1.01, .19], [x0, 1.01, .19], [0, 1, 0])
  }
  const length = LONG - .025
  geo.set(TIMBER, tint, worn)
  const top = z => .438 - Math.sin(Math.min(1, Math.max(0, (z + .24) / .4)) * Math.PI) * .012
  const axisZ = [-.255, -.24, -.17, -.09, 0, .08, .16]
  for (let i = 1; i < axisZ.length; i++) {
    const near = axisZ[i - 1]
    const far = axisZ[i]
    const y0 = i === 1 ? .425 : top(near)
    const y1 = top(far)
    geo.quad([-length, y0, near], [-length, y1, far], [length, y1, far], [length, y0, near], null, [0, near, 0, far,
      2 * length, far, 2 * length, near])
  }
  geo.quad([length, .4, -.255], [-length, .4, -.255], [-length, .425, -.255], [length, .425, -.255], [0, 0, -1])
  geo.quad([-length, .4, -.255], [length, .4, -.255], [length, .4, .16], [-length, .4, .16], [0, -1, 0])
  // two boards and a rail
  for (const [y0, y1] of [[.5, .7], [.708, .93]]) {
    geo.push().move(0, y0, back(y0)).rotX(.19)
    geo.slab(-length, 0, 0, length, y1 - y0, .02, .004)
    geo.pop()
  }
  geo.slab(-length, .925, back(.93) - .02, length, .955, back(.93) + .05, .01)
  geo.set(TIMBER, tint.map(v => v * .82), fullWorn)
  geo.slab(-length, .32, -.02, length, .4, .002, .003).slab(-.02, 0, -.17, .02, .4, .17, .004)
  const height = .72
  const depth = back(height) + .02
  geo.slab(-length, height, depth, length, height + .014, depth + .1, .003).slab(-length, height + .012, depth + .088,
    length, height + .045, depth + .1, .002)
  for (let i = 0; i < 6; i++) {
    if (dice.chance(.4)) {
      const x = -1.1 + i * .42 + dice.between(-.08, .08)
      geo.push().move(x, height + .015, depth + .045).rotX(.08)
      geo.rotY(-Math.PI / 2 + dice.between(-.03, .03))
      volume(geo, .024, .17, .115, dice.pick([[.3, .06, .05], [.05, .05, .055], [.07, .11, .2]]), { round: 1, mark: 0,
        top: true })
      geo.pop()
    }
  }
  geo.back()
  geo.hit(0, .45, 0, 2.8, .9, .5)
  if (site.dice.chance(.3)) site.surf([site.dice.between(-1, 1), .445, -.05])
}
