// The middle of a bigger cabin, where a family lived: a table with a jigsaw nobody finished, a den made of two chairs
// and a blanket, washing on a line.
import { MATERIAL, curve } from './geo.js'
import { MIDDLE, rug, pendant } from './middle.js'
import { cable } from './props.js'
import { chair } from './household.js'
import { rabbit, picturebook } from './playroom.js'
import { leg } from './turner.js'
import { cushion } from './cushion.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, TIMBER, CERAMIC, FABRIC } = MATERIAL
const TAU = Math.PI * 2
const CLEAN = { rust: 0, grow: .05 }
const SMOOTH = { rust: 0, grow: .06, variant: 2 }
const WOOD = [[1.25, .92, .6], [.8, .52, .33], [1.0, .68, .42]]
const GAY = [[.75, .18, .12], [.2, .36, .5], [.85, .65, .2], [.3, .45, .25], [.8, .42, .18]]
const WOOL = [[.5, .16, .12], [.2, .3, .42], [.55, .42, .2], [.3, .38, .26]]
const WASH = [[1.45, 1.4, 1.25], [.85, 1.05, 1.2], [1.2, .8, .6], [1.1, 1.0, .7], [.7, .9, .72]]

const smooth = (reach, deep, v) => {
  const share = Math.max(0, Math.min(1, (v - reach) / (deep - reach)))
  return share * share * (3 - 2 * share)
}

const both = (geo, stepsU, stepsV, shape) => {
  geo.sheet(stepsU, stepsV, shape)
  geo.sheet(stepsU, stepsV, (u, v) => shape(1 - u, v))
}

// 11 by 8 pieces of 32 mm: sky, hill, house. The gaps are where the last seven go
function jigsaw(geo, dice) {
  const wide = .032
  const count = 11
  const rows = 8
  const gone = new Set()
  while (gone.size < 7) gone.add(dice.whole(2, 7) + dice.whole(2, 5) * count)
  const at = (x, y) => {
    const height = 3 + Math.sin(x * .55) * .8
    if (y > height + 2 && Math.hypot(x - 8.6, y - 6.2) < 1) return [.95, .82, .4]
    if (x > 2.6 && x < 5.5 && y > height - .6 && y < height + 1.4) {
      return Math.abs(x - 4.5) < .5 && y < height + .8 ? [.3, .2, .16] : [.9, .85, .72]
    }
    if (y >= height + 1.2 && y < height + 2.4 && Math.abs(x - 4) < 2.1 - (y - height - 1.2) * 1.3) {
      return [.62, .2, .13]
    }
    return y > height ? [.42 + y * .02, .6, .74] : [.24 + y * .03, .42 + y * .02, .17]
  }
  geo.set(CERAMIC, [.25, .2, .15], CLEAN).slab(-.21, 0, -.16, .21, .004, .16, .001)
  const bit = (i, j, y) => {
    const half = wide / 2 - .0008
    const x = (i - count / 2 + .5) * wide
    const z = -(j - rows / 2 + .5) * wide
    const pointAt = (reach, deep) => [x + reach * half, y, z + deep * half]
    geo.set(CERAMIC, at(i, j), SMOOTH).quad(pointAt(-1, 1), pointAt(1, 1), pointAt(1, -1), pointAt(-1, -1), [0, 1, 0])
    const thick = .0055
    if ((i + j) % 2) {
      for (const [first, amount] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        const farX = x + first * (half + thick * .5)
        const farZ = z + amount * (half + thick * .5)
        geo.quad([farX - thick, y + .0002, farZ + thick], [farX + thick, y + .0002, farZ + thick], [farX + thick,
          y + .0002, farZ - thick], [farX - thick, y + .0002, farZ - thick], [0, 1, 0])
      }
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < count; i++) {
      if (!gone.has(i + j * count)) bit(i, j, .0058)
    }
  }
  for (const index of gone) {
    const angle = dice.between(-.8, .9)
    const width = dice.between(.27, .36)
    geo.push().move(Math.cos(angle) * width, -.003, Math.sin(angle) * width * .75).rotY(dice.between(0, 6))
    geo.move(-((index % count) - count / 2 + .5) * wide, 0, ((index / count | 0) - rows / 2 + .5) * wide)
    bit(index % count, index / count | 0, .0058)
    geo.pop()
  }
}

function table(kit, dice, tint) {
  const { site, geo } = kit
  const width = .82
  const deep = .47
  for (const leftRight of [-1, 1]) {
    for (const side of [-1, 1]) {
      geo.push().move(leftRight * (width - .1), .74, side * (deep - .09)).rotZ(-Math.PI / 2)
      geo.set(TIMBER, tint, CLEAN)
      leg(geo)
      geo.pop()
    }
  }
  geo.set(TIMBER, tint, CLEAN).slab(-width + .1, .64, -deep + .08, width - .1, .735, -deep + .1, .003).slab(-width + .1,
    .64, deep - .1, width - .1, .735, deep - .08, .003).slab(-width + .09, .64, -deep + .1, -width + .11, .735,
      deep - .1, .003).slab(width - .11, .64, -deep + .1, width - .09, .735, deep - .1, .003)
  for (let i = 0; i < 5; i++) {
    const depth = deep * 2 / 5
    geo.set(TIMBER, tint.map(v => v * [.94, 1.04, .98, 1.07, .92][i]), CLEAN).slab(-width, .735,
      -deep + i * depth + .0006, width, .765, -deep + (i + 1) * depth - .0006, .004)
  }
  // one of them sat on a cushion to reach
  geo.hit(0, .38, 0, width * 2, .77, deep * 2)
  const small = dice.whole(0, 3)
  for (let i = 0; i < 4; i++) {
    const depth = i < 2 ? 1 : -1
    const x = (i % 2 ? .4 : -.4) + dice.between(-.05, .05)
    const out = dice.chance(.3) ? dice.between(.25, .4) : dice.between(0, .1)
    geo.push().move(x, 0, depth * (deep + .1 + out)).rotY(depth > 0 ? Math.PI : 0).rotY(
      out > .2 ? dice.between(-.5, .5) : dice.between(-.06, .06)
    )
    chair(geo, dice, tint)
    geo.hit(0, .44, 0, .38, .88, .38)
    if (i === small) {
      geo.move(0, .452, .01)
      geo.set(FABRIC, dice.pick(WOOL), CLEAN)
      cushion(geo, dice, .34, .09, .33)
    }
    geo.pop()
  }
  geo.push().move(-.2, .7655, .06).rotY(dice.between(-.1, .1))
  jigsaw(geo, dice)
  geo.pop()
  for (const [x, z] of [[.5, -.2], [.28, .33]]) {
    const color = dice.pick(GAY)
    geo.set(CERAMIC, color, SMOOTH).lathe(x, .765, z, [[0, 0], [.03, 0], [.038, .085], [.034, .085], [.027, .008], [0,
      .008]], 16)
      .tube(curve([[x + .036, .833, z], [x + .062, .82, z], [x + .056, .791, z], [x + .033, .787, z]], 7), .005, 6)
  }
  // the lid of its box
  geo.push().move(.56, .765, .14).rotY(.3)
  geo.set(CERAMIC, [.16, .3, .42], SMOOTH).slab(-.13, 0, -.1, .13, .034, .1, .002)
  geo.set(CERAMIC, [.42, .6, .72], SMOOTH).slab(-.11, .034, -.08, .11, .0346, .08, 0)
  geo.set(CERAMIC, [.24, .42, .17], SMOOTH).slab(-.11, .0346, .01, .11, .0352, .08, 0)
  geo.pop()
  site.surf([.62, .775, -.3])
  site.use('look', [-.2, .8, .06], { what: 'jigsaw', label: 'The jigsaw' })
  pendant(kit, 0, 0, 1.75, [1, .74, .42])
}

function den(kit, dice, tint) { // two chairs back to back with a blanket over, open in front
  const { site, geo } = kit
  const wool = dice.pick(WOOL)
  const width = .62
  const height = .95
  for (const side of [-1, 1]) {
    geo.push().move(side * (width + .2), 0, 0).rotY(side * Math.PI / 2)
    chair(geo, dice, tint)
    geo.hit(0, .44, 0, .38, .88, .38)
    geo.pop()
  }
  const phase = dice.between(0, 6)
  const surfaceAt = (u, v) => {
    const x = (u - .5) * 2 * (width + .12)
    const place = v * 2 - 1
    const top = height - .13 * Math.cos(Math.min(1, Math.abs(x) / width) * Math.PI / 2) ** 1.4
    const length = smooth(.4, 1, Math.abs(place))
    const end = place > 0 ? .42 + .2 * smooth(-.5, .6, x) : .012
    const fold = .022 * Math.sin(x * 15 + phase) * length
    return [x * (1 + .05 * length), top + (end - top) * Math.max(0, (Math.abs(place) - .4) / .6) + .012 * (1 - length),
      Math.sign(place) * (Math.min(.4, Math.abs(place)) * .45 + length * (place > 0 ? .19 : .4) + fold)]
  }
  // two pale stripes
  const vertexCount = geo.vertexCount
  geo.set(FABRIC, wool, CLEAN)
  both(geo, 34, 26, surfaceAt)
  geo.weave(vertexCount, 4.5, 4.5)
  const band = v0 => {
    const firstVertex = geo.vertexCount
    geo.set(FABRIC, [1.2, 1.1, .85], CLEAN).sheet(34, 2, (u, v) => {
      const pos = surfaceAt(1 - u, v0 + v * .035)
      return [pos[0], pos[1] + .0035, pos[2] + (v0 > .5 ? .0035 : -.0035)]
    })
    geo.weave(firstVertex, 4.5, .3)
  }
  band(.86)
  band(.92)
  geo.set(FABRIC, dice.pick(WOOL), CLEAN)
  geo.push().move(-.12, .004, .02).rotY(.2)
  cushion(geo, dice, .62, .1, .46)
  geo.pop()
  geo.push().move(-.2, .09, -.06).rotY(.25)
  rabbit(geo, dice, dice.pick([[.8, .7, .55], [.62, .6, .62], [.75, .5, .42]]))
  geo.pop()
  geo.push().move(.24, .02, -.06).rotY(-.2)
  picturebook(geo, dice, 0, 0, 0)
  geo.pop()
  // the torch, long flat
  geo.push().move(.16, .031, .36).rotY(-.7)
  geo.set(CERAMIC, [.75, .16, .1], SMOOTH).cyl([-.08, 0, 0], [.05, 0, 0], .017, .017, 14).cyl([.05, 0, 0], [.085, 0, 0],
    .018, .03, 16)
  geo.set(STEEL, [1.3, 1.3, 1.25], CLEAN).cyl([.0852, 0, 0], [.087, 0, 0], .027, .027, 16)
  geo.pop()
  geo.hit(0, .45, -.08, width * 2, .9, .6)
  site.use('look', [0, .5, .3], { what: 'den', label: 'Under the blanket' })
}

function train(kit, dice) { // on its wooden loop, waiting
  const { geo } = kit
  const width = .72
  const on = (reach, draw) => {
    geo.push().move(Math.cos(reach) * width, .02, Math.sin(reach) * width * .8).rotY(-reach + Math.PI / 2)
    draw()
    geo.pop()
  }
  geo.set(TIMBER, [1.25, .92, .6], CLEAN)
  for (let i = 0; i < 20; i++) {
    on(i * TAU / 20, () =>
      geo.slab(-.115, 0, -.04, .115, .012, -.026, .002).slab(-.115, 0, .026, .115, .012, .04, .002).slab(-.115, 0, -.03,
        .115, .006, .03, 0))
  }
  for (let i = 0; i < 4; i++) {
    on(1 + i * .26, () => {
      geo.move(0, .028, 0)
      geo.set(CERAMIC, GAY[i], SMOOTH).slab(-.075, 0, -.03, .075, i ? .045 : .03, .03, .006)
      if (!i) {
        geo.cyl([-.06, .05, 0], [.05, .05, 0], .024, .024, 16).slab(-.075, .03, -.03, -.03, .1, .03, .005)
        geo.set(CERAMIC, [.1, .1, .1], SMOOTH).cyl([.03, .07, 0], [.03, .105, 0], .009, .013, 12)
      }
      geo.set(TIMBER, [.7, .45, .28], CLEAN)
      for (const x of [-.045, .045]) {
        for (const side of [-1, 1]) geo.cyl([x, 0, side * .03], [x, 0, side * .037], .016, .016, 14)
      }
    })
  }
  const place = []
  for (let i = 0; i < 11; i++) {
    const tint = dice.pick(GAY)
    const under = i > 7 ? place[i - 8] : null
    const pos = under
      ? [under[0] + dice.between(-.008, .008), under[1] + .055, under[2] + dice.between(-.008, .008)]
      : [-.34 + (i % 4) * .2 + dice.between(-.05, .05), .018, (i < 4 ? -.18 : .14) + dice.between(-.06, .06)]
    place.push(pos)
    geo.push().move(...pos).rotY(dice.between(0, 3))
    geo.set(CERAMIC, tint, SMOOTH).slab(-.027, 0, -.027, .027, .055, .027, .005)
    geo.pop()
  }
}

function washing(kit, dice, halfWide) { // a line across the room, a hundred years dry
  const { site, geo, height: roomHeight } = kit
  const reach = Math.min(halfWide + 1, 2.7)
  const y = 1.98
  cable(site, [-reach, y + .1, -.2], [reach, y + .1, .2], .12, .005, [3, 3, 2.6])
  geo.solid = false
  for (const side of [-1, 1]) {
    geo.set(STEEL, [.6, .6, .62], CLEAN).cyl([side * reach, y + .08, side * .2], [side * reach, roomHeight, side * .2],
      .008, .008, 7).cyl([side * reach, roomHeight - .012, side * .2], [side * reach, roomHeight, side * .2], .035,
        .035, 14)
  }
  for (let x = -reach + .42; x < reach - .35;) {
    const kind = dice.weighted({ towel: 2, shirt: 3, small: 2 })
    const scale = kind === 'small' ? .58 : 1
    const tint = dice.pick(WASH)
    const width = kind === 'towel' ? dice.between(.2, .27) : .235 * scale
    const height = kind === 'towel' ? dice.between(.6, .85) : .66 * scale
    const y0 = y - .025 + .1 * (x / reach) ** 2
    const z = x / reach * .2
    const phase = dice.between(0, 6)
    const widthAt = v =>
      kind === 'towel' ? width : width + .17 * scale * (1 - smooth(.24, .36, v)) * smooth(-.12, .16, v)
    const surfaceAt = (u, v) => {
      const place = (u - .5) * 2
      const neck = kind === 'towel' ? 0 : .07 * scale * Math.exp(-((place * 3.6) ** 4)) * (1 - v)
      const arm = kind === 'towel' ? 0 : .1 * scale * smooth(.45, 1, Math.abs(place)) * (1 - smooth(.24, .36, v))
      return [x + place * widthAt(v), y0 - v * height - neck - arm,
        z + .02 * Math.sin(place * 5 + phase) * (.3 + v) + .012 * Math.sin(place * 11 + phase * 2) * v]
    }
    const vertexCount = geo.vertexCount
    geo.set(FABRIC, tint, CLEAN)
    both(geo, 22, 18, surfaceAt)
    geo.weave(vertexCount, 2.4 * scale, 2.6 * scale)
    geo.set(TIMBER, [1.1, .8, .52], CLEAN)
    for (const side of [-1, 1]) {
      geo.slab(x + side * width * .7 - .006, y0 - .05, z - .012, x + side * width * .7 + .006, y0 + .045, z + .012,
        .002)
    }
    x += width * 2 + (kind === 'towel' ? .1 : .42 * scale) + dice.between(.02, .16)
  }
}

MIDDLE.quarters = (kit, halfWide) => {
  const { site, geo } = kit
  const dice = diceFor('family table', site.seed)
  const wood = dice.pick(WOOD)
  const roll = dice.random()
  const key = { ...kit, dice }
  geo.own(dice, site)
  const at = (x, draw) => {
    geo.push().move(x, 0, 0)
    geo.solid = false
    draw()
    geo.pop()
  }
  if (roll < .45) {
    rug(key, 0, 0, 2.6, 2.1)
    geo.solid = false
    table(key, dice, wood)
  } else if (roll < .7) {
    washing(key, dice, halfWide)
  } else if (roll < .87) {
    rug(key, 0, 0, 2.3, 1.8)
    geo.solid = false
    den(key, dice, wood)
  } else {
    rug(key, 0, 0, 2.2, 1.9)
    geo.solid = false
    train(key, dice)
  }
  geo.back()
}
