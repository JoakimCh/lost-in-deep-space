// What people left standing along the corridors. The corridors were streets: benches, boots outside the door, a bed on
// wheels nobody fetched.
// Origin at the foot of the wall, z outwards; nothing is deeper than 45 cm, so there is always room to pass. Own random
// stream.
import { MATERIAL, curve, plank } from './geo.js'
import { post } from './post.js'
import { shoe } from './home.js'
import { boot, bust, chairs, wheelchair } from './left.js'
import { mattress, pillow, blanket } from './bedding.js'
import { chanceOf } from '../lib/chance.js'

const { PANEL, STEEL, RUBBER, FABRIC, CERAMIC, TIMBER, LEAF, PAPER } = MATERIAL
const WOOD = [1.4, 1.15, .85]
const DARK = [.6, .6, .62]
const WORN = { rust: .25, grow: .3 }
const CLEAN = { rust: 0, grow: .2 }
const CLOTH = [[.6, .28, .16], [.32, .4, .36], [.55, .45, .25], [.3, .34, .46], [.5, .22, .3]]
const GAY = [[.85, .2, .12], [1, .72, .15], [.2, .45, .6], [.3, .55, .3]]

const wheel = (geo, x, y, z, radius0, wide = .025, segments) => {
  geo.set(RUBBER, [1.2, 1.2, 1.2], CLEAN).cyl([x, y, z - wide], [x, y, z + wide], radius0, radius0,
    segments || (geo.low ? 12 : 18))
  geo.set(STEEL, [1.2, 1.2, 1.2], WORN).cyl([x, y, z - wide - .002], [x, y, z + wide + .002], radius0 * .6,
    radius0 * .6, 12)
}

const plant = (geo, dice, x, y, z, scale) => {
  const tint = [.42, .72, .28]
  for (let i = 0; i < 9; i++) {
    const angle = i * 2.4
    geo.set(LEAF, tint.map(v => v * dice.between(.75, 1.15)), { rust: 0 }).leaf([x, y, z], [Math.cos(angle),
      dice.between(1, 3.2), Math.sin(angle) + .3], scale * dice.between(.7, 1.1), scale * .3, .9, 4, .5)
  }
}

const box = (geo, dice, x, y, z, width, height, depth) => {
  geo.set(TIMBER, plank(dice, WOOD, .8, 1.1), WORN)
  const count = 3
  for (let i = 0; i < count; i++) {
    for (const side of [-1, 1]) {
      geo.slab(x - width / 2, y + i * height / count + .004, z + side * depth / 2 - .008, x + width / 2,
        y + (i + 1) * height / count - .012, z + side * depth / 2 + .008, .003)
    }
  }
  for (const side of [-1, 1]) {
    geo.slab(x + side * (width / 2 - .012) - .012, y, z - depth / 2, x + side * (width / 2 - .012) + .012,
      y + height - .008, z + depth / 2, .003)
  }
  geo.slab(x - width / 2 + .01, y + .01, z - depth / 2 + .01, x + width / 2 - .01, y + .03, z + depth / 2 - .01, .002)
}

// A coat hanging from its loop: shoulders dropped, folds that deepen towards the hem, sleeves straight down
function coat(geo, tint, length, wide, phase) {
  const widthAt = v =>
    v < .06
      ? .05 + v / .06 * .05
      : v < .17
      ? .1 + (wide - .1) * Math.sin((v - .06) / .11 * 1.57)
      : wide * (1 + (v - .17) * .22)
  const pointAt = (u, v0) => {
    const v = 1 - v0
    const angle = (u - .5) * 3.5
    const radius = widthAt(v)
    const fold = Math.sin(angle * 5 + phase + v * 1.3) * .013 * v + Math.sin(angle * 9 + phase * 2) * .006 * v
    return [Math.sin(angle) * (radius + fold), -.015 - v * length,
      Math.max(-.05, Math.cos(angle) * (.045 + .028 * Math.min(1, v * 5) + fold) - .01)]
  }
  geo.set(FABRIC, tint, CLEAN).sheet(22, 12, pointAt, length)
  for (const side of [-1, 1]) {
    geo.tube(
      curve([[side * (wide - .035), -.115, .004], [side * (wide + .012), -.2, .012], [side * (wide + .03), -.42, .018],
        [side * (wide + .022), -.66, .03]], 9),
      v => .036 + .008 * v,
      9
    )
  }
  geo.set(FABRIC, tint.map(v => v * .7), CLEAN).tube([[-.05, -.03, -.02], [-.055, -.045, .03], [0, -.075, .052], [.055,
    -.045, .03], [.05, -.03, -.02]], .014, 7)
  geo.set(CERAMIC, tint.map(v => v * .35 + .04), CLEAN)
  for (let i = 0; i < 4; i++) {
    const v = .24 + i * .15
    const pos = pointAt(.53, 1 - v)
    geo.blob(pos[0], pos[1], pos[2] + .003, .009, .009, .004, 8, 0)
  }
}

export const LEFT = {
  rods(site, geo, dice) { // cane rods in a tub, a net, a bucket. People came down here for the quiet
    const segments = geo.low ? 14 : 20
    geo.set(TIMBER, [1.1, .8, .55], WORN)
    for (let i = 0; i < 14; i++) {
      const angle = i / 14 * 6.2832
      geo.push().move(-.2 + Math.cos(angle) * .165, .23, .22 + Math.sin(angle) * .165).rotY(-angle)
      geo.box(0, 0, 0, .022, .46, .071, .003)
      geo.pop()
    }
    geo.set(STEEL, [1.5, 1.15, .7], WORN)
    for (const y of [.09, .36]) {
      geo.cyl([-.2, y, .22], [-.2, y + .025, .22], .181, .181, segments, false)
    }
    geo.set(RUBBER, [.2, .2, .2], CLEAN).cyl([-.2, .05, .22], [-.2, .06, .22], .155, .155, segments)
    for (let i = 0; i < 4; i++) {
      const angle = i * 1.7 + .4
      const x = -.2 + Math.cos(angle) * .09
      const z = .22 + Math.sin(angle) * .08
      const farX = -.2 + Math.cos(angle) * dice.between(.2, .32)
      const farZ = .13 + Math.sin(angle) * .09
      const height = dice.between(1.75, 2.05)
      const at = share => [x + (farX - x) * share, .07 + (height - .07) * share, z + (farZ - z) * share]
      geo.set(TIMBER, [1.7, 1.15, .6], CLEAN).cyl(at(0), at(1), .009, .003, 8)
      geo.set(TIMBER, [1.5, 1.15, .8], CLEAN).cyl(at(.02), at(.17), .0145, .0135, 10)
      geo.set(STEEL, [2, 1.45, .7], WORN).cyl(at(.2), at(.2).map((v, index) => v + [.035, 0, .012][index]), .032, .032,
        14)
      geo.set(FABRIC, [.5, .1, .08], CLEAN)
      for (const share of [.4, .6, .8]) geo.cyl(at(share), at(share + .006), .009, .009, 7)
    }
    geo.set(TIMBER, WOOD, WORN).cyl([.12, .02, .2], [.2, 1.15, .07], .013, .012, 8)
    geo.set(STEEL, [1.2, 1.2, 1.2], WORN).tube(
      Array.from({ length: 17 }, (_, i) => [.213 + Math.cos(i * .3927) * .15, 1.31 + Math.sin(i * .3927) * .17, .055]),
      .007,
      6
    )
    geo.set(FABRIC, [.6, .62, .5], CLEAN)
    for (let i = -3; i < 4; i++) {
      const y = i * .042
      const height = Math.sqrt(Math.max(0, .0225 - y * y)) * 1.13
      geo.tube([[.213 + y, 1.31 + height, .055], [.213 + y * .7, 1.3, .13], [.213 + y, 1.31 - height, .055]], .002, 4)
        .tube([[
          .213 - height * .88,
          1.31 + y * 1.1,
          .055
        ], [.213, 1.3 + y * .8, .13], [.213 + height * .88, 1.31 + y * 1.1, .055]], .002, 4)
    }
    geo.set(PANEL, [.35, .5, .55], { rust: .5 }).lathe(.5, 0, .22, [[0, 0], [.1, 0], [.14, .27], [.147, .275], [.133,
      .27], [.095, .015], [0, .015]], segments)
    geo.set(STEEL, DARK, WORN).tube(curve([[.36, .26, .22], [.4, .36, .3], [.6, .36, .3], [.64, .26, .22]], 9), .005, 5)
    geo.set(PAPER, [1.05, 1, .85], { ...CLEAN, variant: 1 }).push().move(-.2, .24, .405).slab(-.06, -.05, 0, .06, .06,
      .002, 0)
      .pop()
    geo.hit(0, .35, .22, .9, .7, .4)
    site.use('rods', [-.15, .95, .22], { facing: [0, 0, -1] })
  },
  post(site, geo, dice) {
    if (site.posted || site.busy) return LEFT.pigeonholes(site, geo, dice)
    site.posted = 1
    post(site, geo, dice)
  },
  bench(site, geo, dice) {
    const width = dice.between(.55, .8)
    geo.set(TIMBER, WOOD, WORN)
    for (let i = 0; i < 3; i++) geo.slab(-width, .42, .07 + i * .115, width, .45, .17 + i * .115, .006)
    geo.set(STEEL, DARK, WORN)
    for (const x of [-width + .1, width - .1]) {
      geo.slab(x - .02, 0, .08, x + .02, .42, .1, .004).slab(x - .02, 0, .36, x + .02, .42, .38, .004).slab(x - .02,
        .39, .08, x + .02, .42, .38, .004)
    }
    if (dice.chance(.6)) {
      geo.set(FABRIC, dice.pick(CLOTH), CLEAN).push().move(dice.between(-.3, .3), .5, .2).rotX(-.25).box(0, 0, 0, .38,
        .1, .36, .045)
        .pop()
    }
    geo.hit(0, .23, .22, width * 2, .46, .38)
    site.use('seat', [0, .58, .24], { what: 'bench', facing: [0, 0, 1] })
  },
  shoes(site, geo, dice) {
    geo.set(TIMBER, WOOD, WORN)
    for (const y of [.13, .36]) {
      for (const z of [.08, .16, .24, .32]) {
        geo.slab(-.5, y, z - .02, .5, y + .018, z + .02, .003)
      }
    }
    for (const x of [-.5, .5]) geo.slab(x - .014, 0, .05, x + .014, .5, .35, .005)
    for (const y of [.148, .378]) {
      for (let i = 0; i < 4; i++) {
        if (dice.chance(.6)) {
          const width = dice.chance(.25) ? .62 : 1
          const tint = dice.pick([[2.2, 1.2, .7], [.9, .85, .8], [3, .7, .5], [.8, 1.3, 2]])
          geo.push().move(-.36 + i * .24, y, .17).rotY(dice.between(-.1, .1))
          if (width === 1 && i % 3) {
            const tint = dice.pick([[.035, .03, .028], [.22, .11, .055], [.13, .07, .045], [.3, .29, .27]])
            shoe(geo, -.052, 0, .02, tint)
            shoe(geo, .055, 0, .03, tint)
          } else {
            boot(geo, -.055 * width, 0, .13 * width, tint, width)
            boot(geo, .055 * width, .01, .13 * width, tint, width)
          }
          geo.pop()
        }
      }
    }
    geo.hit(0, .28, .2, 1.04, .56, .32)
    if (dice.chance(.5)) {
      site.use('look', [0, .45, .3], { what: 'shoes', label: 'Shoes outside a door' })
    }
  },
  boots(site, geo, dice) {
    for (let i = 0; i < 4; i++) {
      if (dice.chance(.8)) {
        geo.push().move(-.5 + i * .33, 0, .16).rotY(dice.between(-.2, .2))
        if (dice.chance(.2)) geo.move(0, .05, 0).rotZ(1.45)
        const tint = dice.pick([[.7, 1.5, .8], [.8, .8, .8], [3, 2.3, .6]])
        boot(geo, -.06, 0, .34, tint)
        boot(geo, .06, .01, .34, tint)
        geo.pop()
      }
    }
    geo.set(TIMBER, WOOD, WORN)
    for (let i = 0; i < 3; i++) {
      const x = .72 + i * .14
      geo.cyl([x, .02, .24], [x + .03, 1.35, .05], .014, .014, 7)
      geo.set(STEEL, [.9, .85, .8], { rust: .6 })
      if (i === 0) {
        geo.push().move(x - .001, .12, .235).rotX(-.14).slab(-.09, -.12, -.006, .09, .14, .006, .003).pop()
      } else {
        for (let index = 0; index < (i === 1 ? 4 : 9); index++) {
          geo.cyl([x - .07 + index * (i === 1 ? .047 : .0175), .02, .25], [x - .07 + index * (i === 1 ? .047 : .0175),
            i === 1 ? .28 : .09, .22], .005, .005, 5)
        }
      }
      geo.set(TIMBER, WOOD, WORN)
    }
  },
  trike(site, geo, dice) {
    const tint = dice.pick(GAY)
    geo.push().move(dice.between(-.3, .3), 0, .26).rotY(dice.between(-.25, .25) + (dice.chance(.5) ? 3.14 : 0))
    wheel(geo, .27, .16, 0, .16, .016)
    for (const z of [-.12, .12]) wheel(geo, -.24, .1, z, .1, .014)
    geo.set(PANEL, tint, { rust: .35, grow: .2 }).tube(curve([[.27, .16, .03], [.24, .36, .012], [.2, .44, 0]], 6),
      .013, 7)
      .tube(curve([[.23, .38, 0], [.05, .27, 0], [-.24, .12, 0]], 8), .016, 7).tube(
        curve([[.2, .43, 0], [.17, .5, -.06], [.12, .51, -.15]], 6),
        .01,
        6
      ).tube(curve([[.2, .43, 0], [.17, .5, .06], [.12, .51, .15]], 6), .01, 6).cyl([-.24, .1, -.12], [-.24, .1, .12],
        .01, .01, 6)
    geo.set(RUBBER, [1, 1, 1], CLEAN).blob(-.08, .32, 0, .1, .03, .075, 10, 0)
    geo.set(FABRIC, [1.1, .9, .3], CLEAN)
    for (const z of [-.15, .15]) {
      for (let i = 0; i < 3; i++) {
        geo.tube([[.12, .51, z], [.08, .46 - i * .01, z * (1.05 + i * .06)], [.07, .4 - i * .02, z * (1.1 + i * .08)]],
          .0025, 4)
      }
    }
    geo.hit(0, .2, 0, .6, .4, .28)
    site.use('look', [0, .45, 0], { what: 'trike', label: 'A tricycle' })
    geo.pop()
  },
  umbrellas(site, geo, dice) {
    geo.set(STEEL, [1.5, 1.2, .8], WORN)
    for (const y of [.02, .3, .56]) {
      geo.tube(Array.from({ length: 17 }, (_, i) => [Math.cos(i * .3927) * .13, y, .2 + Math.sin(i * .3927) * .13]),
        .008, 6)
    }
    for (let i = 0; i < 6; i++) {
      geo.cyl([Math.cos(i * 1.047) * .13, 0, .2 + Math.sin(i * 1.047) * .13], [Math.cos(i * 1.047) * .13, .57,
        .2 + Math.sin(i * 1.047) * .13], .005, .005, 5)
    }
    for (let i = 0; i < 4; i++) {
      const angle = i * 1.6 + .4
      const start = [Math.cos(angle) * .05, .03, .2 + Math.sin(angle) * .05]
      const end = [Math.cos(angle) * .15, .74, .2 + Math.sin(angle) * .11]
      geo.set(FABRIC, i ? dice.pick([[.12, .12, .14], ...CLOTH]) : [.95, .75, .2], CLEAN).cyl(start, end, .012, .036, 9)
      geo.set(TIMBER, WOOD, WORN).tube(
        curve([end, [end[0] * 1.15, .85, end[2]], [end[0] * 1.15 + .05, .88, end[2]], [end[0] * 1.15 + .07, .82,
          end[2]]], 8),
        .01,
        6
      )
    }
    geo.hit(0, .3, .2, .3, .6, .3)
    site.use('look', [0, .75, .2], { what: 'umbrellas', label: 'Umbrellas' })
  },
  pigeonholes(site, geo, dice) {
    site.hold?.('books', 0, 1.28, .11, 1.24, .66, .22)
    const count = 6
    const layers = 4
    const width = .2
    geo.set(TIMBER, WOOD, WORN).slab(-.62, .95, 0, .62, 1.61, .02, .004)
    for (let i = 0; i <= count; i++) {
      geo.slab(-.61 + i * width - .006, .96, .01, -.61 + i * width + .006, 1.6, .22, .003)
    }
    for (let layer = 0; layer <= layers; layer++) {
      geo.slab(-.62, .95 + layer * .16, .01, .62, .962 + layer * .16, .225, .003)
    }
    for (let i = 0; i < count; i++) {
      for (let index = 0; index < layers; index++) {
        if (dice.chance(.4)) {
          const y = .964 + index * .16
          for (let layer = dice.whole(1, 4); layer--;) {
            geo.set(PAPER, [1, dice.between(.88, .97), dice.between(.65, .85)], { ...CLEAN, variant: 99 }).push().move(
              -.51 + i * width + dice.between(-.02, .02),
              y + .004 + layer * .006,
              .13
            ).rotY(dice.between(-.12, .12)).box(0, 0, 0, .15, .004, .18, 0).pop()
          }
        }
      }
    }
    geo.hit(0, 1.28, .11, 1.24, .66, .22)
    site.use('look', [0, 1.3, .2], { what: 'letters', label: 'Letter rack' })
  },
  planter(site, geo, dice) {
    const width = dice.between(.4, .65)
    geo.set(TIMBER, WOOD, WORN)
    for (let i = 0; i < 3; i++) {
      geo.slab(-width, .03 + i * .13, .33, width, .15 + i * .13, .35, .004).slab(-width, .03 + i * .13, .05, width,
        .15 + i * .13, .07, .004)
    }
    for (const x of [-width, width - .02]) geo.slab(x, .03, .06, x + .02, .41, .34, .004)
    geo.set(MATERIAL.DIRT, [.7, .6, .5], { grow: .9 }).slab(-width + .02, .05, .07, width - .02, .36, .33, .01)
    for (let x = -width + .14; x < width - .05; x += .22) {
      if (dice.chance(.8)) plant(geo, dice, x, .36, .2, dice.between(.25, .55))
    }
    if (chanceOf('street plot', site.seed, Math.round(width * 1e4)) < .6) {
      site.use('plot', [width - .16, .365, .24], {
        wild: chanceOf('street plant', site.seed) < .5 ? 'radish' : 'strawberry'
      })
    }
    geo.hit(0, .21, .2, width * 2, .42, .31)
  },
  coats(site, geo, dice) {
    geo.set(TIMBER, WOOD, WORN).slab(-.7, 1.62, 0, .7, 1.72, .022, .006)
    for (let i = 0; i < 6; i++) {
      const x = -.58 + i * .232
      geo.set(STEEL, [1.6, 1.2, .7], WORN).tube(curve([[x, 1.66, .02], [x, 1.65, .07], [x, 1.69, .085]], 5), .006, 5)
      if (dice.chance(.4)) {
        const color = dice.pick([...CLOTH, [.16, .17, .2]])
        const length = dice.between(.6, .95)
        const width = dice.between(.13, .17)
        geo.push().move(x, 1.66, .075).rotY(dice.between(-.15, .15))
        coat(geo, color, length, width, dice.random() * 6)
        geo.pop()
      }
    }
    if (dice.chance(.4)) LEFT.umbrellas(site, geo, dice)
  },
  chairs(site, geo, dice) {
    const tint = dice.pick([[.62, .3, .1], [.2, .34, .36], [.55, .5, .4], [.42, .13, .1]])
    const count = dice.whole(2, 3)
    chairs(geo, count, tint)
    geo.hit(0, .23, .23, count * .5, .46, .4)
    site.use('seat', [0, .58, .24], { what: 'bench', facing: [0, 0, 1] })
  },
  gurney(site, geo, dice) {
    geo.set(STEEL, [1.3, 1.3, 1.3], WORN)
    for (const z of [.06, .4]) geo.cyl([-.85, .62, z], [.85, .62, z], .014, .014, 7)
    for (const x of [-.65, .65]) {
      for (const z of [.06, .4]) geo.cyl([x, .09, z], [x, .62, z], .012, .012, 6)
      geo.cyl([x, .3, .06], [x, .3, .4], .009, .009, 5)
      for (const z of [.06, .4]) wheel(geo, x, .055, z, .055, .014, 10)
    }
    {
      const top = mattress(geo, dice, -.84, .84, .63, .08, .05, .41, .5)
      geo.set(FABRIC, [.98, .96, .9], CLEAN)
      pillow(geo, dice, -.62, .7, .23, 1.5708 + dice.between(-.2, .2), .34, .27, .09)
      if (dice.chance(.6)) {
        blanket(geo, dice, top, dice.between(-.3, 0), .85, .055, .41, { drop: dice.between(.15, .3),
          heap: dice.chance(.5) ? .7 : 0, colour: dice.pick([[.7, .72, .68], [.55, .68, .7]]) })
      }
    }
    geo.hit(0, .38, .23, 1.72, .76, .42)
    site.surf([.5, .735, .23])
  },
  wheelchair(site, geo, dice) {
    geo.push().move(dice.between(-.3, .3), 0, .235).rotY(1.57 + (dice.chance(.5) ? 3.14 : 0))
    wheelchair(geo, dice)
    geo.hit(0, .4, 0, .5, .8, .62)
    geo.pop()
    site.use('look', [0, .5, .25], { what: 'wheelchair', label: 'A wheelchair' })
  },
  bottles(site, geo, dice) {
    const count = dice.whole(2, 4)
    for (let i = 0; i < count; i++) {
      const x = (i - (count - 1) / 2) * .27
      const tint = dice.pick([[.25, .5, .3], [.2, .3, .5], [.6, .2, .12], [.75, .72, .62]])
      const height = dice.between(1.15, 1.35)
      const firstIndex = geo.indexCount
      geo.set(PANEL, tint, { rust: .4 }).lathe(x, 0, .19, [[0, 0], [.105, 0], [.11, .02], [.11, height - .12], [.07,
        height - .03], [
        .03,
        height
      ], [0, height]], geo.low ? 12 : 18)
      geo.set(STEEL, [1.6, 1.3, .8], WORN).cyl([x, height, .19], [x, height + .08, .19], .02, .016, 8).cyl([x - .035,
        height + .06, .19], [
        x + .035,
        height + .06,
        .19
      ], .012, .012, 6)
      site.hold?.('gas', x, height / 2 + .04, .19, .22, height + .08, .22, { ranges: [firstIndex, geo.indexCount],
        fuel: tint[0] === .6 ? 1 : 0 }) /* the red ones burn */
    }
    geo.set(STEEL, [1, 1, 1], { rust: .6 }).tube(
      curve([[-count * .15, .8, .02], [-count * .13, .78, .3], [0, .74, .315], [count * .13, .78, .3], [count * .15, .8,
        .02]], 16),
      .007,
      5
    )
    geo.hit(0, .65, .19, count * .27, 1.3, .25)
  },
  trolley(site, geo, dice) {
    const tint = dice.pick([[.85, .87, .8], [.4, .5, .42], [.75, .5, .15]])
    geo.set(PANEL, tint, { rust: .4 })
    for (const y of [.18, .5, .82]) {
      geo.slab(-.4, y, .04, .4, y + .02, .42, .006).slab(-.4, y + .02, .41, .4, y + .06, .42, .003)
    }
    geo.set(STEEL, [1, 1, 1], WORN)
    for (const x of [-.39, .39]) {
      for (const z of [.05, .41]) {
        geo.cyl([x, .1, z], [x, .88, z], .011, .011, 6)
        wheel(geo, x, .05, z, .05, .012, 10)
      }
    }
    geo.tube(curve([[.39, .88, .05], [.5, .95, .06], [.5, .95, .4], [.39, .88, .41]], 8), .011, 6)
    for (let i = 0; i < 6; i++) {
      const y = dice.pick([.2, .52, .84])
      const x = -.3 + i * .12
      const height = dice.between(.08, .2)
      dice.chance(.5)
        ? geo.set(CERAMIC, dice.pick([[.5, .25, .12], [.8, .82, .75], [.2, .35, .3]]), CLEAN).lathe(x, y,
          dice.between(.14, .3), [[0, 0], [.035, 0], [.035, height * .6], [.014, height * .8], [.014, height], [0,
          height]], 10)
        : geo.set(PANEL, dice.pick(GAY).map(v => v * .7), WORN).slab(x - .045, y, .12, x + .045, y + height * .7, .3,
          .006)
    }
    geo.hit(0, .45, .23, .84, .9, .4)
    site.surf([.1, .845, .3])
  },
  drum(site, geo, dice) {
    const radius0 = dice.between(.32, .42)
    const tint = dice.pick([[1, 1, 1], [5, 1, .7], [4, 3, .6]])
    geo.push().move(dice.between(-.2, .2), radius0, .04)
    geo.set(TIMBER, WOOD, WORN).cyl([0, 0, 0], [0, 0, .035], radius0, radius0, geo.low ? 18 : 28).cyl([0, 0, .33], [0,
      0, .365], radius0, radius0, geo.low ? 18 : 28)
    geo.set(RUBBER, tint, CLEAN)
    for (let i = 0; i < 8; i++) {
      geo.cyl([0, 0, .037 + i * .0365], [0, 0, .0725 + i * .0365], radius0 * .74, radius0 * .74, geo.low ? 14 : 22)
    }
    geo.tube(
      curve([[radius0 * .7, 0, .2], [radius0 * .85, -radius0 * .6, .3], [radius0 * 1.4, -radius0 + .012, .34], [
        radius0 * 2.1,
        -radius0 + .012,
        .22
      ], [radius0 * 1.7, -radius0 + .012, .1]], 16),
      .013,
      6
    )
    geo.set(STEEL, DARK, WORN).cyl([0, 0, .36], [0, 0, .38], .05, .05, 12)
    geo.hit(0, 0, .18, radius0 * 1.8, radius0 * 1.9, .37)
    geo.pop()
  },
  crates(site, geo, dice) {
    let x = -.62
    for (let i = 0; i < 3; i++) {
      const wide = dice.between(.36, .48)
      const layers = dice.whole(1, 3)
      for (let layer = 0; layer < layers; layer++) {
        geo.push().move(x + wide / 2 + dice.between(-.02, .02), layer * .28, .22).rotY(dice.between(-.05, .05))
        box(geo, dice, 0, 0, 0, wide, .27, .34)
        if (layer === layers - 1 && dice.chance(.6)) {
          const tint = dice.pick([[.5, .32, .16], [.7, .2, .1], [.45, .5, .2], [.9, .6, .2]])
          geo.set(CERAMIC, tint, CLEAN)
          for (let width = 0; width < 8; width++) {
            geo.blob(-wide * .3 + (width % 4) * wide * .2, .2 + dice.between(0, .03), -.08 + (width >> 2) * .15, .05,
              .045, .05, 7, .25)
          }
        }
        geo.pop()
      }
      geo.hit(x + wide / 2, layers * .14, .22, wide, layers * .28, .36)
      x += wide + .03
    }
  },
  sacks(site, geo, dice) {
    for (const [x, y, z] of [[-.42, 0, .2], [.06, 0, .22], [.5, 0, .19], [-.18, .2, .19], [.28, .2, .2]]) {
      if (y === 0 || dice.chance(.7)) {
        geo.set(FABRIC, [.62, .5, .32].map(v => v * dice.between(.85, 1.1)), { rust: 0, grow: .5 }).blob(x, y + .11, z,
          .27, .125, .18, 14, .12)
        site.hold?.('grain', x, y + .11, z, .5, .22, .34)
      }
    }
    geo.hit(0, .16, .21, 1.35, .36, .38)
    if (dice.chance(.3)) site.surf([.05, .34, .2])
  },
  churns(site, geo, dice) {
    for (let i = 0; i < 3; i++) {
      if (dice.chance(.8)) {
        const x = -.34 + i * .34
        geo.set(STEEL, [1.6, 1.65, 1.6], { rust: .3 }).lathe(x, 0, .2, [[0, 0], [.13, 0], [.135, .02], [.135, .36], [
          .085,
          .46
        ], [.085, .52], [.11, .55], [.11, .58], [.03, .6], [0, .6]], geo.low ? 14 : 20)
        for (const side of [-1, 1]) {
          geo.tube(curve([[x + side * .13, .33, .2], [x + side * .19, .4, .2], [x + side * .1, .45, .2]], 6), .009, 5)
        }
      }
    }
    geo.hit(0, .3, .2, .95, .6, .27)
  },
  bust(site, geo, dice) {
    geo.set(TIMBER, [.85, .62, .48], WORN).slab(-.17, 0, .04, .17, .08, .38, .01).slab(-.13, .08, .08, .13, 1.0, .34,
      .008)
      .slab(-.16, 1.0, .05, .16, 1.04, .37, .008)
    geo.push().move(0, 1.04, .2)
    bust(geo)
    geo.pop()
    geo.set(STEEL, [1.9, 1.35, .7], { rust: .1, grow: .1 }).slab(-.05, .72, .335, .05, .78, .345, .002)
    geo.hit(0, .75, .21, .34, 1.5, .34)
    site.use('look', [0, 1.25, .25], { what: 'bust', label: 'A bronze head' })
  },
  buckets(site, geo, dice) {
    geo.set(PANEL, [.75, .1, .07], { rust: .4 }).slab(-.5, 1.18, 0, .5, 1.27, .03, .005)
    for (let i = 0; i < 3; i++) {
      const x = -.32 + i * .32
      if (dice.chance(.15)) continue
      geo.set(STEEL, DARK, WORN).tube(curve([[x, 1.22, .03], [x, 1.2, .16], [x, 1.23, .18]], 5), .008, 5)
      geo.set(PANEL, [.8, .1, .07], { rust: .5 }).lathe(x, .86, .16, [[0, 0], [.085, 0], [.125, .22], [.132, .225], [
        .118,
        .22
      ], [.08, .01], [0, .01]], 14)
      geo.set(STEEL, [1, 1, 1], WORN).tube(
        curve([[x - .125, 1.08, .16], [x - .06, 1.2, .16], [x + .06, 1.2, .16], [x + .125, 1.08, .16]], 8),
        .004,
        4
      )
    }
  }
}

const PIECES = {
  habitat: { post: 1.1, bench: 2, shoes: 4, trike: 1, umbrellas: 1, pigeonholes: 1.2, planter: 2, coats: 2.5 },
  command: { post: 1.3, bust: 1.4, chairs: 2, planter: 1.5, coats: 1.5, umbrellas: .5, pigeonholes: 1 },
  medical: { post: 1, gurney: 3, wheelchair: 1.5, chairs: 3, trolley: 2, planter: .7 },
  science: { post: 1, bottles: 2, trolley: 3, coats: 1.5, chairs: 1, planter: .7 },
  farm: { post: .5, crates: 3, sacks: 2, boots: 3, churns: 2, planter: 1, bench: .7 },
  engineering: { post: .5, drum: 2, bottles: 2, buckets: 2, crates: 1, bench: .7 },
  cargo: { post: .7, crates: 4, drum: 1.4, sacks: 1, buckets: 1, trolley: .8 },
  social: { post: 1, bench: 3, chairs: 2, planter: 3, umbrellas: 1, coats: 2, bust: .4, trike: .5 }
}

// the names the plan has for the rooms along a corridor (src/plan/streets.js)
Object.assign(PIECES, { homes: PIECES.habitat, care: PIECES.medical, grow: PIECES.farm, plant: PIECES.engineering,
  store: PIECES.cargo })

export function street(site, dice, district) {
  const { geo } = site
  geo.own(dice, site)
  if (site.rods && !site.rodded) {
    site.rodded = 1
    LEFT.rods(site, geo, dice)
  } else {
    LEFT[dice.weighted(PIECES[district] || PIECES.cargo)](site, geo, dice)
  }
  geo.back()
}

// The floor between the walls: what was laid over the steel, along x if X.
export const underfoot = lin =>
  !lin
    ? null
    : { papered: [MATERIAL.CARPET, lin.paper.map(v => v * .7)], boards: [TIMBER, [1.25, 1.05, .85]],
      panelled: [MATERIAL.CARPET, [.5, .2, .18]], slats: [MATERIAL.CARPET, [.36, .36, .4]],
      moulded: [MATERIAL.TILE, [.85, .87, .88]], tiled: [MATERIAL.TILE, [1, .95, .85]],
      poured: [MATERIAL.WALLPAPER, [.5, .48, .45], { variant: 11 }] }[lin.kind]
