// What is behind the small doors. The first wall of a closet is a throw of the dice: mops, linen, tins, and one time in
// three something somebody kept there.
// Also the better half of the washrooms. Wall pieces: origin at the wall, z out into the room.
import { MATERIAL, curve } from './geo.js'
import { PROPS } from './props.js'
import { towel } from './bedding.js'
import { CUPBOARD } from './cupboard.js'

const { PANEL, STEEL, FABRIC, LAMP, CERAMIC, PAPER, TIMBER, DIRT } = MATERIAL
const CLEAN = { rust: 0, grow: 0 }
const WORN = { rust: .3, grow: .2 }
const WOOD = [1.2, .9, .6]
const DARK = [.7, .7, .72]
const TIN = [1.2, 1.2, 1.2]
const COPPER = [1.9, .95, .5]
const LINEN = [[1, .97, .88], [.8, .86, .86], [.92, .82, .62], [.62, .72, .68], [.85, .7, .66]]

const rack = (geo, heights, depth = .45, width = 1.05) => {
  geo.set(TIMBER, WOOD, WORN)
  for (const y of heights) {
    geo.slab(-width, y, .03, width, y + .025, depth, .004)
    geo.hit(0, y, depth / 2, width * 2, .05, depth)
  }
  for (const x of [-width, width]) geo.slab(x - .02, 0, .03, x + .02, heights.at(-1) + .35, depth, .004)
}

const SECRET = { ...CUPBOARD, mops(site) { // the tools of a war that was lost by inches
  const { geo, dice } = site
  geo.set(TIMBER, WOOD, WORN).slab(-1.05, 1.62, .01, 1.05, 1.72, .035, .006)
  geo.solid = false
  for (let i = 0; i < 6; i++) {
    const x = -.9 + i * .36
    const kind = dice.whole(0, 3)
    const width = dice.between(-.05, .05)
    const depth = dice.between(.12, .24)
    if (dice.random() < .14) continue
    geo.set(TIMBER, [1.5, 1.15, .75], CLEAN).cyl([x, 1.68, .06], [x + width, .28, depth], .013, .013, 7)
    if (kind === 0) {
      geo.set(FABRIC, [.8, .78, .7], CLEAN)
      for (let j = 0; j < 11; j++) {
        const angle = j * .571
        geo.tube(
          curve([[x + width, .3, depth], [x + width + Math.cos(angle) * .07, .2, depth + Math.sin(angle) * .06], [
            x + width + Math.cos(angle) * .1,
            .02,
            depth + Math.sin(angle) * .09
          ]], 5),
          .013,
          4
        )
      }
    } else if (kind < 3) {
      geo.set(TIMBER, WOOD, CLEAN).slab(x + width - .15, .22, depth - .03, x + width + .15, .27, depth + .03, .006)
      geo.set(FABRIC, dice.pick([[.75, .55, .25], [.2, .3, .25], [.7, .2, .15]]), CLEAN)
      for (let j = 0; j < 9; j++) {
        geo.slab(x + width - .145 + j * .032, .05, depth - .025, x + width - .12 + j * .032, .22, depth + .025, .004)
      }
    } else { geo.set(STEEL, TIN, WORN).slab(x + width - .12, .02, depth - .05, x + width + .12, .3, depth + .01, .008) }
  }
  geo.solid = true
  for (const [x, z, color] of [[-.5, .62, [.7, .85, .95]], [.55, .55, [.95, .8, .3]]]) {
    geo.set(PANEL, color, WORN).lathe(x, 0, z, [[0, .01], [.13, 0], [.17, .27], [.18, .27], [.165, .275], [.125, .02], [
      0,
      .02
    ]], 20)
    geo.set(STEEL, TIN, CLEAN).tube(
      curve([[x - .17, .27, z], [x - .1, .4, z + .08], [x + .1, .4, z + .08], [x + .17, .27, z]], 10),
      .005,
      5
    )
    geo.hit(x, .14, z, .32, .28, .32)
  }
  site.surf([.05, .02, .7])
  return ['mops', 'Mops and brooms', [0, 1.2, .2]]
}, linen(site) { // still folded
  const { geo, dice } = site
  rack(geo, [.3, .78, 1.26, 1.74])
  geo.solid = false
  for (const y of [.325, .805, 1.285, 1.765]) {
    for (let i = 0; i < 4; i++) {
      const x = -.78 + i * .52
      const rows = dice.whole(0, 6)
      const parts = dice.pick(LINEN)
      for (let j = 0; j < rows; j++) {
        geo.push().move(x + dice.between(-.015, .015), y + j * .057, .24).rotY(dice.between(-.04, .04))
        towel(geo, dice, 0, 0, 0, .42, .34, parts)
        geo.pop()
      }
    }
  }
  geo.solid = true
  site.surf([.52, .33, .3])
  return ['linen', 'Folded linen', [0, 1.2, .3]]
}, tins(site) { // paint, one of every colour the ship was ever meant to be
  const { geo, dice } = site
  rack(geo, [.3, .75, 1.2, 1.65])
  geo.solid = false
  const place = [[.85, .3, .15], [.2, .42, .4], [.95, .8, .35], [.9, .86, .74], [.3, .4, .55], [.45, .5, .3], [.7, .35,
    .4]]
  for (const y of [.325, .775, 1.225, 1.675]) {
    for (let i = 0; i < 7; i++) {
      if (dice.random() < .24) continue
      const x = -.88 + i * .29
      const color = dice.pick(place)
      const z = .24 + dice.between(-.05, .05)
      geo.set(STEEL, TIN, WORN).cyl([x, y, z], [x, y + .2, z], .095, .095, 18)
      geo.set(CERAMIC, [1, .97, .88], { ...CLEAN, variant: 2 }).cyl([x, y + .04, z], [x, y + .16, z], .0965, .0965, 18,
        false)
      geo.set(CERAMIC, color, CLEAN).cyl([x, y + .2, z], [x, y + .206, z], .08, .08, 18).slab(x - .035, y + .07,
        z + .094, x + .035, y + .13, z + .099, .001)
    }
  }
  geo.solid = true
  site.surf([0, .02, .7])
  return ['tins', 'Tins of paint', [0, 1.1, .3]]
}, fort(site) { // a blanket, a broom, a lantern: the best place on the ship, once
  const { geo, dice } = site
  const tint = dice.pick([[.6, .28, .16], [.3, .42, .5], [.5, .5, .28]])
  geo.set(TIMBER, WOOD, CLEAN).cyl([-.95, 1.3, .35], [.95, 1.34, .4], .014, .014, 7)
  for (const x of [-.95, .95]) {
    geo.set(STEEL, DARK, WORN).cyl([x, 0, .37], [x, 1.32, .37], .016, .016, 7)
  }
  geo.solid = false
  geo.set(FABRIC, tint, CLEAN)
  const count = 14
  const pointAt = (i, scale) => {
    const x = -.92 + i / count * 1.84
    const width = Math.sin(i * 1.7) * .03
    return [[x, 1.33, .37], [x + width, .62, .37 + scale * .42 + width], [x + width * 2, .02,
      .37 + scale * (.66 + Math.cos(i * 2.1) * .04)]]
  }
  for (const side of [1, -1]) {
    for (let i = 0; i < count; i++) {
      if (side > 0 && i > 8 && i < 13) continue
      const here = pointAt(i, side * (side < 0 ? .48 : 1))
      const next = pointAt(i + 1, side * (side < 0 ? .48 : 1))
      for (const end of [0, 1]) {
        const corner = side > 0
          ? [here[end + 1], next[end + 1], next[end], here[end]]
          : [next[end + 1], here[end + 1], here[end], next[end]]
        geo.quad(...corner)
        geo.quad(corner[3], corner[2], corner[1], corner[0])
      }
    }
  }
  geo.set(FABRIC, [.9, .84, .7], CLEAN).slab(-.8, 0, .12, .85, .06, .95, .025)
  geo.set(FABRIC, [.8, .3, .25], CLEAN).blob(-.45, .12, .5, .22, .08, .17, 12, .06)
  geo.set(STEEL, [1.6, 1.2, .6], CLEAN).cyl([.38, .06, .55], [.38, .09, .55], .06, .06, 14).cyl([.38, .25, .55], [.38,
    .28, .55], .05, .06, 14)
  geo.set(LAMP, [1, .62, .28], { variant: 1 }).cyl([.38, .09, .55], [.38, .25, .55], .042, .042, 12)
  site.lamp([.4, .42, .8], [1.5, .85, .4], 1, 4)
  for (let i = 0; i < 4; i++) {
    geo.set(PAPER, [1, .93, .8], { ...CLEAN, variant: i % 3 }).push().move(.05 + dice.between(-.12, .12),
      .065 + i * .002, .75 + dice.between(-.08, .08)).rotY(dice.between(0, 6)).slab(-.1, 0, -.14, .1, .002, .14, 0)
      .pop()
  }
  for (let i = 0; i < 5; i++) {
    geo.set(CERAMIC, dice.pick([[.2, .5, .8], [.9, .3, .2], [.3, .7, .4]]), { ...CLEAN, variant: 2 }).blob(
      .62 + dice.between(-.08, .08),
      .075,
      .72 + dice.between(-.08, .08),
      .013,
      .013,
      .013,
      9,
      0
    )
  }
  geo.solid = true
  site.surf([.1, .08, .6])
  return ['fort', 'A tent made of blankets', [.35, .6, .7]]
}, still(site) { // potatoes in, courage out
  const { geo, dice } = site
  geo.set(TIMBER, WOOD, WORN).slab(-1, .5, .03, 1, .54, .62, .008)
  for (const x of [-.94, .94]) {
    for (const z of [.08, .56]) geo.slab(x - .03, 0, z - .03, x + .03, .5, z + .03, .005)
  }
  geo.hit(0, .27, .32, 2, .54, .6)
  geo.solid = false
  geo.set(STEEL, COPPER, { rust: .2, grow: 0 }).lathe(-.55, .62, .32, [[0, 0], [.16, 0], [.23, .08], [.24, .22], [.17,
    .36], [.07, .44], [.045, .56], [0, .56]], 28).tube(
      curve([[-.55, 1.16, .32], [-.5, 1.34, .32], [-.25, 1.36, .32], [.1, 1.22, .32], [.3, 1.12, .32]], 18),
      angle => .032 - angle * .018,
      9
    )
  geo.set(STEEL, DARK, WORN).cyl([-.55, .54, .32], [-.55, .62, .32], .1, .13, 14)
  geo.set(STEEL, COPPER, CLEAN).tube(
    Array.from({ length: 80 }, (_, i) => [.42 + Math.cos(i * .4) * .1, 1.12 - i * .0052, .32 + Math.sin(i * .4) * .1]),
    .011,
    6
  ).tube(curve([[.52, .71, .32], [.62, .69, .36], [.72, .68, .4]], 6), .011, 6)
  geo.set(CERAMIC, [.66, .74, .72], CLEAN)
  for (const place of [0, 1, 2, 3]) {
    geo.cyl([.42 + Math.cos(place * 1.571) * .15, .54, .32 + Math.sin(place * 1.571) * .15], [
      .42 + Math.cos(place * 1.571) * .15,
      1.16,
      .32 + Math.sin(place * 1.571) * .15
    ], .006, .006, 5)
  }
  for (let i = 0; i < 5; i++) {
    const x = .72 + (i % 2) * .13
    const z = .14 + i * .1
    geo.set(CERAMIC, [.78, .84, .82], CLEAN).lathe(i ? x : .74, .54, i ? z : .42, [[0, 0], [.045, 0], [.05, .02], [.05,
      .1], [.034, .125], [.036, .145], [0, .146]], 12)
  }
  geo.set(PAPER, [1, .93, .76], { ...CLEAN, variant: 1 }).slab(-.2, 1.5, .004, .06, 1.85, .008, 0)
  geo.set(FABRIC, [.7, .58, .4], WORN).blob(-.6, .16, .4, .26, .2, .2, 12, .12)
  geo.solid = true
  site.surf([.2, .55, .5])
  return ['still', 'A copper still', [-.3, .95, .5]]
}, cranes(site) { // one paper bird for each of something
  const { geo, dice } = site
  geo.solid = false
  const bird = (x, y, z, radius0, angle) => {
    const tint = dice.pick([[1, .95, .85], [1, .95, .85], [.95, .75, .6], [.7, .82, .85], [.95, .88, .55]])
    geo.push().move(x, y, z).rotY(angle)
    geo.set(CERAMIC, tint, { ...CLEAN, variant: 2 })
    for (const side of [1, -1]) {
      const halfWide = [0, 0, -.03 * radius0]
      const halfDeep = [0, 0, .035 * radius0]
      const corner3 = [side * .1 * radius0, .07 * radius0, .01 * radius0]
      const corners = side > 0 ? [halfWide, halfDeep, corner3, corner3] : [halfDeep, halfWide, corner3, corner3]
      geo.quad(...corners, [side * -.5, .86, 0], [0, 0, 1, 0, 1, 1, 1, 1])
      geo.quad(corners[1], corners[0], corner3, corner3, [side * .5, -.86, 0], [0, 0, 1, 0, 1, 1, 1, 1])
    }
    geo.cyl([0, 0, .03 * radius0], [0, .075 * radius0, .085 * radius0], .007 * radius0, .002 * radius0, 4, false).cyl([
      0,
      0,
      -.025 * radius0
    ], [0, .06 * radius0, -.09 * radius0], .008 * radius0, .001 * radius0, 4, false).cyl([0, .075 * radius0,
      .085 * radius0], [0, .06 * radius0, .115 * radius0], .003 * radius0, .001 * radius0, 4, false)
    geo.pop()
  }
  for (let i = 0; i < 17; i++) {
    const x = dice.between(-1.35, 1.35)
    const z = dice.between(.18, 1.75)
    const y0 = dice.between(1.35, 2.1)
    const rows = Math.max(1, Math.round((site.height - y0) / .3))
    geo.set(STEEL, [1, 1, 1], CLEAN).cyl([x, y0, z], [x, site.height, z], .0009, .0009, 3, false)
    for (let j = 0; j < rows; j++) {
      bird(x, y0 + j * .3 + dice.between(-.04, .04), z, dice.between(.85, 1.15), dice.between(0, 6.28))
    }
  }
  geo.set(TIMBER, WOOD, WORN).slab(-.35, .3, .1, .35, .34, .5, .008)
  for (const x of [-.3, .3]) geo.slab(x - .02, 0, .14, x + .02, .3, .46, .004)
  geo.set(CERAMIC, [.95, .9, .78], { ...CLEAN, variant: 2 }).slab(-.2, .34, .2, 0, .4, .4, .001)
  geo.set(LAMP, [1, .7, .38], { variant: 1 }).cyl([.18, .34, .3], [.18, .44, .3], .035, .035, 12)
  site.lamp([.1, .8, .8], [1.5, 1, .6], 1, 5)
  geo.solid = true
  geo.hit(0, .17, .3, .7, .34, .4)
  site.surf([.02, .345, .42])
  return ['cranes', 'Paper birds', [0, 1.6, .8]]
}, mushrooms(site) { // logs in a row, wetted every day by someone
  const { geo, dice } = site
  rack(geo, [.35, .95, 1.55], .5)
  geo.solid = false
  for (const y of [.375, .975, 1.575]) {
    for (let i = 0; i < 2; i++) {
      const x = -.52 + i * 1.04
      const width = .44
      geo.set(TIMBER, [.75, .55, .38], WORN).slab(x - width, y, .08, x + width, y + .13, .46, .008)
      geo.set(DIRT, [.6, .5, .42], { rust: 0, grow: .3 }).slab(x - width + .02, y + .03, .1, x + width - .02, y + .125,
        .44, .01)
      for (let j = 0; j < 3; j++) {
        site.plant([x - .28 + j * .28, y + .12, .27 + dice.between(-.06, .06)], dice.between(.2, .32), 'shroom')
      }
    }
  }
  site.lamp([0, 1.3, .8], [.3, .75, .6], 1, 3.4)
  geo.solid = true
  site.hold?.('spores', 0, 1.05, .28, 2, 2, .5)
  site.use('algae', [0, 1.05, .45])
  return ['mushrooms', 'Trays of mushrooms', [0, 1.5, .4]]
} }

const ODDS = ['mops', 'darkroom', 'mops', 'linen', 'lost', 'tins', 'arrival', 'mops', 'mushrooms', 'fort', 'still',
  'cranes', 'darkroom', 'linen', 'fort', 'tins', 'lost', 'mushrooms', 'arrival']

Object.assign(PROPS, {
  secret(site) {
    const [what, label, spot] = SECRET[ODDS[site.who[0] % ODDS.length]](site)
    site.use('look', spot, { what, label, facing: [0, 0, -1] })
  },
  tub(site) { // a long bath with feet
    const { geo, dice } = site
    const count = 36
    const overgrown = dice.random() < .22
    const wet = dice.random() < .6
    const smooth = { rust: .25, grow: .3, variant: 2 }
    const pointAt = (i, radius, hereY, y) => {
      const angle = i / count * 6.28319
      return [Math.sign(Math.cos(angle)) * Math.abs(Math.cos(angle)) ** .8 * radius,
        y + (Math.cos(angle) > .5 ? (Math.cos(angle) - .5) * .12 : 0), .52 + Math.sin(angle) * hereY]
    }
    const face = (profile, scale) => {
      for (let j = 0; j < profile.length - 1; j++) {
        for (let i = 0; i < count; i++) {
          const corner = [pointAt(i, ...profile[j]), pointAt(i + 1, ...profile[j]), pointAt(i + 1, ...profile[j + 1]),
            pointAt(i, ...profile[j + 1])]
          scale ? geo.quad(...corner) : geo.quad(corner[1], corner[0], corner[3], corner[2])
        }
      }
    }
    geo.set(CERAMIC, dice.pick([[1.05, 1.04, .98], [.8, .95, .92], [1.05, .9, .85]]), smooth)
    face([[.55, .22, .16], [.74, .33, .26], [.82, .38, .45], [.86, .41, .58]], false)
    face([[.79, .345, .585], [.74, .31, .42], [.6, .24, .24], [.05, .03, .21]], false)
    geo.solid = false
    geo.tube(Array.from({ length: count + 1 }, (_, i) => pointAt(i, .83, .38, .59)), .028, 7)
    geo.set(STEEL, [2, 1.5, .62], WORN)
    for (const x of [-.5, .5]) {
      for (const z of [.32, .72]) {
        geo.tube(
          curve([[x, .2, z], [x * 1.12, .13, z + (z > .5 ? .05 : -.05)], [x * 1.1, .02, z + (z > .5 ? .04 : -.04)]], 6),
          .022,
          7
        ).blob(x * 1.1, .025, z + (z > .5 ? .05 : -.05), .035, .025, .04, 9, 0)
      }
    }
    geo.set(STEEL, [1.5, 1.5, 1.5], WORN).tube(
      curve([[-.78, .1, .2], [-.78, .8, .16], [-.7, .86, .3], [-.66, .78, .4]], 12),
      .014,
      7
    )
    for (const place of [-.08, .08]) {
      geo.cyl([-.78, .72, .18 + place], [-.78, .72, .18 + place * 1.9], .02, .02, 8)
    }
    if (overgrown) {
      geo.set(DIRT, [.7, .6, .5], { rust: 0, grow: 1 }).lathe(0, .4, .52, [[.33, 0], [.33, .02], [0, .06]], 22)
      for (let i = 0; i < 7; i++) {
        site.plant([-.55 + i * .19, .42, .52 + dice.between(-.16, .16)], dice.between(.3, .6))
      }
    } else {
      geo.set(CERAMIC, wet ? [.12, .2, .17] : [.9, .88, .8], { ...CLEAN, variant: 2 }).slab(-.62, wet ? .4 : .232, .32,
        .62, wet ? .404 : .234, .72, 0)
      geo.set(FABRIC, dice.pick(LINEN), CLEAN).slab(.3, .6, .86, .7, .625, .97, .008).slab(.3, .3, .945, .7, .62, .965,
        .006)
    }
    geo.solid = true
    geo.hit(0, .31, .52, 1.74, .62, .84)
    if (dice.random() < .4) site.surf([.95, .02, .5])
    site.use('look', [0, .6, .55], { what: overgrown ? 'tubgreen' : wet ? 'tubwet' : 'tub', label: 'A bath',
      facing: [0, 0, -1] })
  },
  vanity(site) { // three basins under one long glass with bulbs round it
    const { geo, dice } = site
    geo.set(CERAMIC, [.95, .96, .9], { ...WORN, variant: 2 }).slab(-1.25, .78, .02, 1.25, .84, .52, .015)
    geo.set(PANEL, site.tint2, WORN).slab(-1.25, .72, .46, 1.25, .78, .52, .006)
    for (const x of [-1.15, 0, 1.15]) {
      geo.set(STEEL, TIN, WORN).cyl([x, 0, .42], [x, .74, .42], .02, .02, 8)
    }
    geo.hit(0, .42, .27, 2.5, .84, .5)
    geo.solid = false
    geo.push().move(0, 0, .1)
    geo.set(CERAMIC, [.16, .19, .19], { rust: 0, grow: 0, variant: 6 }).slab(-1.2, 1.15, .012, 1.2, 1.92, .02, 0)
    site.use('look', [0, 1.6, .05], { what: 'mirror', label: 'The mirror', facing: [0, 0, 1], halfWidth: 1.2 })
    geo.set(STEEL, TIN, WORN).slab(-1.23, 1.92, .01, 1.23, 1.99, .05, .006).slab(-1.23, 1.1, .01, 1.23, 1.15, .06, .006)
    let lit = 0
    for (let i = 0; i < 8; i++) {
      const variant = site.lampState(.75)
      const x = -1.05 + i * .3
      if (variant) lit = variant
      geo.set(LAMP, variant ? [1, .84, .6] : [.16, .15, .14], { variant }).blob(x, 1.955, .085, .032, .032, .032, 10, 0)
    }
    geo.pop()
    if (lit) site.lamp([0, 1.9, .75], [.5, .4, .27], lit, 5)
    for (const x of [-.8, 0, .8]) {
      geo.set(CERAMIC, [1.1, 1.1, 1.06], { ...WORN, variant: 2 }).lathe(x, .835, .27, [[.21, 0], [.215, .03], [.195,
        .035], [.17, .012], [.05, .006], [0, .006]], 24)
      geo.set(STEEL, [1.6, 1.6, 1.6], WORN).tube(curve([[x, .84, .06], [x, 1, .06], [x, 1.02, .12], [x, .96, .19]], 9),
        .012, 7)
      for (const side of [-1, 1]) {
        geo.cyl([x + side * .075, .84, .06], [x + side * .075, .89, .06], .016, .02, 9)
      }
      geo.set(CERAMIC, dice.pick([[.85, .5, .4], [.35, .55, .6], [.95, .9, .7]]), CLEAN).lathe(x + .27, .84, .12, [[0,
        0], [
        .032,
        0
      ], [.036, .09], [.032, .09], [.028, .01], [0, .01]], 12)
      for (let j = dice.whole(0, 3); j--;) {
        geo.set(CERAMIC, dice.pick([[.9, .25, .2], [.2, .5, .7], [.95, .85, .4]]), CLEAN).cyl([x + .27, .85, .12], [
          x + .27 + dice.between(-.05, .05),
          1,
          .12 + dice.between(-.03, .05)
        ], .004, .004, 5)
      }
    }
    geo.set(PAPER, [1, .97, .85], { ...CLEAN, variant: 1 }).slab(.42, 1.4, .121, .56, 1.58, .123, 0)
    geo.solid = true
    site.surf([-.4, .845, .3])
    site.use('look', [.5, 1.5, .05], { what: 'glass', label: 'The mirror', facing: [0, 0, -1] })
  }
})
