// Cabins that were somebody's. Three in five are furnished as a home instead of a bunk room, and one wall in them
// belongs to whatever the owner did
// when the shift was over. Wall pieces: origin at the wall, z out into the room.
import { garment, shoe } from './home.js'
import { mattress, pillow, blanket } from './bedding.js'
import { MATERIAL, curve } from './geo.js'
import { PROPS } from './props.js'
import { clutter } from './loose.js'
import { cable } from './fittings.js'
import { numberOf } from '../lib/chance.js'

const { PANEL, STEEL, RUBBER, FABRIC, LAMP, CERAMIC, PAPER, TIMBER, LEAF, GLOW } = MATERIAL
const CLEAN = { rust: 0, grow: 0 }
const WORN = { rust: .2, grow: .2 }
const BRASS = [2, 1.5, .62]
const DARK = [.7, .7, .72]
const WOODS = [[.62, .36, .2], [1.2, .85, .52], [.42, .26, .18], [1.35, 1.1, .8]]
const QUILT = [[[.6, .22, .16], [.9, .78, .55], [.3, .38, .42]], [[.25, .4, .5], [.85, .85, .78], [.75, .5, .2]], [[.4,
  .46, .26], [.85, .65, .3], [.6, .28, .16]], [[.5, .28, .42], [.85, .75, .7], [.28, .3, .45]]]

const pot = (geo, x, y, z, size, colors = [.8, .38, .24]) =>
  geo.set(CERAMIC, colors, CLEAN).lathe(x, y, z, [[0, 0], [size * .7, 0], [size, size * 1.5], [size * 1.06, size * 1.5],
    [size * 1.06, size * 1.75], [
    size * .9,
    size * 1.75
  ], [size * .85, size * 1.4], [0, size * 1.35]], 14)

const frame = (geo, x, y, width, height, wood, z = .012) => {
  geo.set(TIMBER, wood, CLEAN)
  for (const side of [-1, 1]) {
    geo.slab(x + side * width / 2 - .02, y - height / 2 - .02, 0, x + side * width / 2 + .02, y + height / 2 + .02,
      z + .012, .003).slab(
        x - width / 2,
        y + side * height / 2 - .02,
        0,
        x + width / 2,
        y + side * height / 2 + .02,
        z + .012,
        .003
      )
  }
}

const sea = (geo, x, y, width, rise, z, dice) => {
  const colors = dice.pick([[[.55, .68, .75], [.16, .34, .42]], [[.95, .62, .35], [.2, .25, .4]], [[.75, .78, .72], [
    .35,
    .42,
    .4
  ]]])
  const lay = { ...CLEAN, variant: 2 }
  for (let i = 0; i < 6; i++) {
    const tall = i / 6
    const height = (i + 1) / 6
    const site = colors[i >= 3 ? 0 : 1]
    const scale = i >= 3 ? 1.1 - (i - 3) * .13 : .75 + i * .2
    geo.set(CERAMIC, site.map(v => v * scale), lay).slab(x - width / 2, y - rise / 2 + rise * tall, z, x + width / 2,
      y - rise / 2 + rise * height, z + .003, 0)
  }
  geo.set(CERAMIC, [1.2, .95, .6], lay).blob(x + dice.between(-.3, .3) * width, y + rise * dice.between(.1, .3),
    z + .003, width * .06, width * .06, .003, 10, 0)
}

const HOBBY = [
  function painter(site) { // the sea, again
    const { geo, dice } = site
    const wood = WOODS[1]
    geo.solid = false
    geo.push().move(-.35, 0, .72).rotY(dice.between(-.3, .3))
    geo.set(TIMBER, wood, WORN).cyl([-.34, 0, .12], [-.05, 1.75, -.06], .016, .013, 7).cyl([.34, 0, .12], [.05, 1.75,
      -.06], .016, .013, 7).cyl([0, 0, -.45], [0, 1.68, -.07], .016, .013, 7).slab(-.36, .78, .03, .36, .81, .12, .005)
    geo.push().move(0, .815, .075).rotX(-.1)
    geo.set(FABRIC, [1.1, 1.05, .95], CLEAN).slab(-.37, 0, -.02, .37, .56, 0, .003)
    sea(geo, 0, .28, .72, .54, .001, dice)
    geo.pop()
    geo.pop()
    geo.solid = true
    geo.hit(-.35, .6, .65, .6, 1.2, .5)
    geo.solid = false
    for (let i = 0; i < 4; i++) {
      const height = dice.between(.4, .65)
      const width = dice.between(.45, .7)
      const x = .55 + i * .12
      geo.push().move(x, 0, .1 + i * .035).rotX(-.13)
      geo.set(FABRIC, [1.05, 1, .9], CLEAN).slab(-width / 2, 0, -.02, width / 2, height, 0, .003)
      sea(geo, 0, height / 2, width - .02, height - .02, .001, dice)
      geo.pop()
    }
    frame(geo, -.6, 1.72, .5, .36, wood)
    sea(geo, -.6, 1.72, .48, .34, .008, dice)
    frame(geo, .45, 1.6, .62, .44, wood)
    sea(geo, .45, 1.6, .6, .42, .008, dice)
    geo.set(TIMBER, wood, WORN).slab(.2, .4, .55, .65, .43, .9, .006)
    for (const x of [.23, .62]) {
      for (const z of [.58, .87]) geo.cyl([x, 0, z], [x, .4, z], .013, .013, 6)
    }
    for (let i = 0; i < 6; i++) {
      const tint = dice.pick([[.2, .4, .5], [.9, .55, .25], [1, .95, .85], [.12, .16, .28], [.6, .15, .1]])
      geo.set(STEEL, [1.2, 1.2, 1.2], WORN).cyl([.28 + i * .06, .43, .65 + (i % 2) * .1], [.28 + i * .06, .48,
        .65 + (i % 2) * .1], .024, .024, 10).set(CERAMIC, tint, { ...CLEAN, variant: 2 }).cyl([.28 + i * .06, .48,
          .65 + (i % 2) * .1], [.28 + i * .06, .4815, .65 + (i % 2) * .1], .021, .021, 10)
    }
    geo.solid = true
    geo.hit(.42, .22, .72, .45, .44, .35)
    return [-.35, 1.1, .75]
  },
  function moths(site) { // wings under glass, every one of them with a date
    const { geo, dice } = site
    geo.solid = false
    for (const [x, width, height, count, rows] of [[-.55, .9, .7, 4, 3], [.55, .8, .56, 3, 2]]) {
      const y = 1.55
      frame(geo, x, y, width, height, WOODS[0], .03)
      geo.set(CERAMIC, [1, .96, .84], { ...CLEAN, variant: 2 }).slab(x - width / 2, y - height / 2, .004, x + width / 2,
        y + height / 2, .01, 0)
      for (let i = 0; i < count; i++) {
        for (let j = 0; j < rows; j++) {
          const u = x + (i - (count - 1) / 2) * width / count
          const v = y + (j - (rows - 1) / 2) * height / rows + .01
          const scale = dice.between(.055, .085)
          const tint = dice.pick([[.75, .5, .25], [.35, .45, .6], [.6, .55, .45], [.8, .7, .3], [.3, .2, .15], [.65, .3,
            .25]])
          const gone = dice.random() < .08
          if (!gone) {
            const face = (side, pts, mirror) => {
              geo.set(CERAMIC, tint.map(foot => foot * mirror), { ...CLEAN, variant: 2 })
              const hobby = pts.map((
                [across, to]
              ) => [u + side * across * scale, v + to * scale, .02 + across * scale * .12])
              geo.quad(...(side > 0 ? hobby : hobby.reverse()), [0, 0, 1], [0, 0, 1, 0, 1, 1, 0, 1])
            }
            for (const side of [-1, 1]) {
              face(side, [[.03, -.05], [.62, .12], [.98, .78], [.05, .2]], 1)
              face(side, [[.03, -.2], [.55, -.75], [.8, -.12], [.03, .05]], .78)
              face(side, [[.6, .36], [.7, .38], [.74, .48], [.62, .46]], 1.7)
            }
            geo.set(FABRIC, [.2, .15, .1], CLEAN).blob(u, v, .02, .005, scale * .32, .005, 7, 0)
          }
          geo.set(PAPER, [1, .95, .8], { ...CLEAN, variant: 1 }).slab(u - .025, v - .095, .011, u + .025, v - .082,
            .0125, 0)
        }
      }
    }
    geo.solid = true
    geo.set(TIMBER, WOODS[0], WORN).slab(-1, .74, .03, 1, .78, .5, .01)
    for (const x of [-.92, .92]) geo.slab(x - .03, 0, .06, x + .03, .74, .47, .006)
    geo.hit(0, .39, .27, 2, .78, .46)
    geo.solid = false
    geo.set(STEEL, BRASS, CLEAN).cyl([.3, .78, .3], [.3, .8, .3], .06, .055, 14).cyl([.3, .8, .3], [.3, 1.02, .3], .006,
      .006, 6).tube(
        Array.from({ length: 19 },
          (_, i) => [.36 + Math.cos(i * .349) * .06, 1.02 + Math.sin(i * .349) * .015, .3 + Math.sin(i * .349) * .058]),
        .006,
        5
      )
    geo.set(CERAMIC, [.75, .82, .82], CLEAN).lathe(-.4, .78, .3, [[0, 0], [.05, 0], [.05, .13], [.03, .16], [0, .165]],
      14)
    geo.set(TIMBER, WOODS[1], CLEAN).cyl([.62, .8, .12], [1.02, .8, .45], .009, .009, 7)
    geo.set(FABRIC, [.9, .9, .82], CLEAN).tube(
      curve([[.58, .8, .1], [.42, .81, .16], [.4, .8, .02], [.52, .79, -.0], [.6, .8, .09]], 14),
      .006,
      5
    )
    clutter(site, -.7, .78, .28, .3, .25, 3)
    geo.solid = true
    site.surf([0, .785, .35])
    return [-.4, 1.5, .1]
  },
  function strings(site) { // a guitar on its nail, a fiddle case, a stand with the page still open
    const { geo, dice } = site
    const tint = dice.pick([[1.4, .85, .4], [.75, .3, .16], [1.5, 1.2, .8]])
    geo.solid = false
    geo.push().move(-.5, 1.25, .07).rotZ(dice.between(-.12, .12))
    geo.set(TIMBER, tint, CLEAN)
    const out = [[0, -.24], [.12, -.225], [.185, -.14], [.18, -.05], [.135, .03], [.145, .1], [.12, .18], [.04, .215]]
    const place = [...out, [0, .22], ...out.slice(1).reverse().map(([x, y]) => [-x, y])]
    for (const [z, amount] of [[.045, 1], [-.045, -1]]) {
      geo.set(TIMBER, amount > 0 ? tint : tint.map(v => v * .6), CLEAN)
      for (let i = 0; i < place.length; i++) {
        const point = place[i]
        const to = place[(i + 1) % place.length]
        geo.quad([0, 0, z], [amount < 0 ? to[0] : point[0], amount < 0 ? to[1] : point[1], z], [
          amount < 0 ? point[0] : to[0],
          amount < 0 ? point[1] : to[1],
          z
        ], [0, 0, z], [0, 0, amount], [.5, .5, 1, 0, 1, 1, .5, .5])
      }
    }
    geo.set(TIMBER, tint.map(v => v * .55), CLEAN)
    for (let i = 0; i < place.length; i++) {
      const point = place[i]
      const to = place[(i + 1) % place.length]
      const across = [to[1] - point[1], point[0] - to[0]]
      const distance = -Math.hypot(...across)
      geo.quad([to[0], to[1], -.045], [point[0], point[1], -.045], [point[0], point[1], .045], [to[0], to[1], .045], [
        across[0] / distance,
        across[1] / distance,
        0
      ], [0, 0, 1, 0, 1, 1, 0, 1])
      geo.quad([point[0], point[1], -.045], [to[0], to[1], -.045], [to[0], to[1], .045], [point[0], point[1], .045], [
        -across[0] / distance,
        -across[1] / distance,
        0
      ], [0, 0, 1, 0, 1, 1, 0, 1])
    }
    geo.set(RUBBER, [.12, .1, .08], CLEAN).cyl([0, .05, .045], [0, .05, .047], .045, .045, 18)
    geo.set(TIMBER, [.4, .24, .15], CLEAN).slab(-.022, .1, .043, .022, .62, .062, .003).slab(-.036, .62, .035, .036,
      .78, .052, .004).slab(-.06, -.115, .045, .06, -.095, .056, .002)
    geo.set(STEEL, [2, 2, 1.8], CLEAN)
    for (let i = 0; i < 6; i++) {
      const x = -.015 + i * .006
      if (dice.random() < .82) geo.cyl([x * 1.5, -.1, .06], [x, .64, .066], .0008, .0008, 3, false)
      geo.cyl([i < 3 ? -.036 : .036, .65 + i % 3 * .045, .044], [i < 3 ? -.056 : .056, .65 + i % 3 * .045, .044], .005,
        .006, 6)
    }
    geo.pop()
    geo.set(RUBBER, [.35, .3, .28], WORN).push().move(.15, 0, .16).rotX(-.14)
    geo.slab(-.12, 0, -.06, .12, .78, .05, .05)
    geo.set(STEEL, BRASS, CLEAN)
    for (const y of [.2, .56]) geo.slab(.1, y, -.02, .128, y + .04, .01, .003)
    geo.pop()
    geo.set(STEEL, DARK, WORN).cyl([.75, .35, .6], [.75, 1.1, .6], .009, .009, 7)
    for (let i = 0; i < 3; i++) {
      const angle = i * 2.094 + .4
      geo.cyl([.75, .4, .6], [.75 + Math.cos(angle) * .27, 0, .6 + Math.sin(angle) * .27], .007, .007, 6)
    }
    geo.push().move(.75, 1.08, .6).rotY(.35).rotX(-.4)
    geo.slab(-.24, 0, -.01, .24, .3, 0, .003).slab(-.24, 0, -.01, .24, .015, .04, .002)
    geo.set(PAPER, [1, .96, .84], { ...CLEAN, variant: 1 }).slab(-.21, .015, .001, -.005, .29, .003, 0).slab(.005, .015,
      .001, .21, .29, .003, 0)
    geo.pop()
    geo.solid = true
    geo.hit(.75, .6, .6, .3, 1.2, .3)
    geo.hit(.15, .4, .14, .28, .8, .2)
    PROPS.chair(site, -.45, .95)
    return [-.5, 1.3, .1]
  },
  function boats(site) { // small boats, for people who never saw water they could not drink
    const { geo, dice } = site
    geo.set(TIMBER, WOODS[1], WORN).slab(-1.1, 1.32, .02, 1.1, 1.35, .3, .006).slab(-1.1, .74, .03, 1.1, .78, .52, .01)
    for (const side of [-1, 1]) geo.slab(side - .03, 0, .06, side + .03, .74, .48, .006)
    geo.hit(0, .39, .27, 2.2, .78, .5)
    geo.solid = false
    const boat = (x, y, z, width, wideSail) => {
      geo.push().move(x, y, z).rotY(dice.between(-.25, .25))
      const tint = dice.pick([[.7, .16, .1], [.16, .3, .42], [1, .95, .8], [.2, .38, .25]])
      geo.set(TIMBER, tint, CLEAN)
      const count = 8
      for (const side of [-1, 1]) {
        for (let i = 0; i < count; i++) {
          const share = i / count
          const to = (i + 1) / count
          const widthAt = v => Math.sin(Math.PI * Math.min(1, v * .85 + .15)) * .16 * width * side
          const xAt = v => (v - .5) * width
          const corner4 = [xAt(share), .15 * width + share * share * .04 * width, widthAt(share)]
          const corner3 = [xAt(to), .15 * width + to * to * .04 * width, widthAt(to)]
          const corner2 = [xAt(to) * .82, .03 * width, widthAt(to) * .25]
          const corner1 = [xAt(share) * .82, .03 * width, widthAt(share) * .25]
          side > 0
            ? geo.quad(corner1, corner2, corner3, corner4, [0, -.3, .95], [0, 0, 1, 0, 1, 1, 0, 1])
            : geo.quad(corner2, corner1, corner4, corner3, [0, -.3, -.95], [0, 0, 1, 0, 1, 1, 0, 1])
        }
      }
      geo.set(TIMBER, WOODS[1], CLEAN).slab(-.42 * width, .13 * width, -.09 * width, .3 * width, .14 * width,
        .09 * width, .002).slab(-.2 * width, 0, -.05 * width, -.14 * width, .06 * width, .05 * width, .002).slab(
          .12 * width,
          0,
          -.05 * width,
          .18 * width,
          .06 * width,
          .05 * width,
          .002
        ).cyl([0, .13 * width, 0], [0, width * 1.05, 0], .009 * width, .006 * width, 6)
      geo.set(FABRIC, [1.05, 1, .88], CLEAN)
      {
        geo.quad([.01 * width, .24 * width, 0], [(wideSail ? .42 : .36) * width, .24 * width, .05 * width], [
          .02 * width,
          1 * width,
          .01 * width
        ], [.01 * width, .98 * width, 0], [0, 0, 1], [0, 0, 1, 0, 1, 1, 0, 1])
        geo.quad([(wideSail ? .42 : .36) * width, .24 * width, .05 * width], [.01 * width, .24 * width, 0], [
          .01 * width,
          .98 * width,
          0
        ], [.02 * width, 1 * width, .01 * width], [0, 0, -1], [0, 0, 1, 0, 1, 1, 0, 1])
        geo.quad([-.42 * width, .2 * width, .02 * width], [-.02 * width, .24 * width, 0], [-.01 * width, .82 * width,
          0], [-.02 * width, .82 * width, 0], [0, 0, 1], [0, 0, 1, 0, 1, 1, 0, 1])
        geo.quad([-.02 * width, .24 * width, 0], [-.42 * width, .2 * width, .02 * width], [-.02 * width, .82 * width,
          0], [-.01 * width, .82 * width, 0], [0, 0, -1], [0, 0, 1, 0, 1, 1, 0, 1])
      }
      geo.pop()
    }
    boat(-.72, 1.35, .16, .42, 1)
    boat(-.12, 1.35, .15, .34, 0)
    boat(.48, 1.35, .16, .46, 1)
    boat(-.35, .78, .4, .62, 0) // in front of the shelf: its mast is taller than the space below
    geo.set(PAPER, [.75, .85, 1], { ...CLEAN, variant: 1 }).slab(.15, .782, .12, .6, .784, .44, 0)
    for (let i = 0; i < 5; i++) {
      geo.set(TIMBER, WOODS[1], CLEAN).slab(.7 + i * .03, .78, .14 + dice.between(0, .04), .72 + i * .03, .79, .4, .002)
    }
    geo.set(STEEL, [1.8, 1.8, 1.8], CLEAN).cyl([.5, .79, .2], [.6, .79, .34], .004, .004, 5)
    geo.solid = true
    site.surf([.92, .785, .3])
    return [-.3, 1.2, .3]
  },
  function radio(site) { // built at a kitchen table out of everything that was not nailed down
    const { geo, dice } = site
    const on = site.lampState(.7)
    geo.set(TIMBER, WOODS[2], WORN).slab(-1.05, .74, .03, 1.05, .78, .62, .01)
    for (const x of [-.98, .98]) {
      for (const z of [.08, .56]) geo.slab(x - .025, 0, z - .025, x + .025, .74, z + .025, .005)
    }
    geo.hit(0, .39, .32, 2.1, .78, .58)
    geo.solid = false
    geo.set(STEEL, [.6, .66, .6], WORN).slab(-.75, .78, .1, .05, 1.2, .42, .008)
    geo.set(CERAMIC, on ? [1, .8, .45] : [.35, .34, .3], CLEAN).cyl([-.45, 1.04, .42], [-.45, 1.04, .426], .1, .1, 26)
    geo.set(RUBBER, [.2, .2, .2], CLEAN).cyl([-.45, 1.04, .426], [-.38, 1.09, .429], .003, .003, 4)
    for (const [x, y, radius0] of [[-.12, 1.04, .045], [-.66, .87, .03], [-.52, .87, .03], [-.38, .87, .03], [-.12, .87,
      .04]])
    {
      geo.cyl([x, y, .42], [x, y, .455], radius0, radius0 * .85, 16)
    }
    for (let i = 0; i < 4; i++) {
      const x = .2 + i * .12
      geo.set(RUBBER, [.5, .35, .25], CLEAN).cyl([x, .78, .25], [x, .82, .25], .03, .03, 12)
      geo.set(GLOW, on ? [.55, .22, .05] : [.08, .08, .08], { variant: 1, ...CLEAN }).lathe(x, .82, .25, [[.026, 0], [
        .03,
        .05
      ], [
        .02,
        .1
      ], [0, .115]], 12)
    }
    geo.set(STEEL, [1.9, 1, .5], CLEAN).tube(
      Array.from({ length: 90 },
        (_, i) => [.72 + i * .002, .86 + Math.cos(i * .7) * .05, .25 + Math.sin(i * .7) * .05]),
      .004,
      4
    )
    cable(site, [.05, .85, .2], [.2, .8, .25], .02, .004)
    cable(site, [-.7, 1.2, .2], [-.95, site.height - .1, .04], .1, .004)
    geo.set(RUBBER, [.3, .3, .3], CLEAN).tube(
      curve([[-.28, .8, .52], [-.24, .84, .62], [-.12, .84, .62], [-.08, .8, .52]], 10),
      .008,
      6
    )
    for (const x of [-.28, -.08]) geo.cyl([x, .78, .52], [x, .815, .52], .04, .035, 14)
    geo.set(PAPER, [1, .95, .82], { ...CLEAN, variant: 1 })
    for (let i = 0; i < 7; i++) {
      geo.push().move(-.8 + i * .27, 1.62 + dice.between(-.08, .08), .006).rotZ(dice.between(-.08, .08)).slab(-.09,
        -.12, 0, .09, .12, .002, 0).pop()
    }
    if (on) site.lamp([0, 1.05, .8], [1, .6, .3], on, 3.5)
    geo.solid = true
    PROPS.chair(site, -.3, 1.05)
    site.surf([.85, .785, .5])
    return [-.35, 1.02, .45]
  },
  function wool(site) { // a scarf, begun one winter that did not end
    const { geo, dice } = site
    const quilt = dice.pick(QUILT)
    geo.set(FABRIC, [.42, .34, .24], WORN).slab(-.95, .1, .12, -.15, .42, .9, .06).slab(-.95, .4, .08, -.15, 1.05, .3,
      .09)
      .slab(-1.08, .1, .1, -.92, .66, .9, .06).slab(-.18, .1, .1, -.02, .66, .9, .06)
    geo.hit(-.55, .33, .5, 1.05, .66, .8)
    geo.solid = false
    const place = curve([[-.55, .5, .6], [-.5, .45, .92], [-.3, .03, 1.05], [.2, .02, .95], [.5, .02, .55], [.9, .02,
      .5], [
      1.05,
      .02,
      .8
    ], [.7, .03, .98], [.35, .035, .75], [.55, .045, .4], [1, .05, .3]], 60)
    const wide = .11
    for (let i = 0; i < 60; i++) {
      const point = place[i]
      const to = place[i + 1]
      const dir = [to[0] - point[0], to[2] - point[2]]
      const distance = Math.hypot(...dir) || 1
      const across = [-dir[1] / distance * wide, dir[0] / distance * wide]
      geo.set(FABRIC, quilt[(i / 4 | 0) % 3], CLEAN)
      const quad = [[point[0] - across[0], point[1], point[2] - across[1]], [point[0] + across[0], point[1],
        point[2] + across[1]], [
        to[0] + across[0],
        to[1],
        to[2] + across[1]
      ], [
        to[0] - across[0],
        to[1],
        to[2] - across[1]
      ]]
      geo.quad(...quad, [0, 1, 0], [0, 0, 1, 0, 1, .3, 0, .3])
      geo.quad(quad[3], quad[2], quad[1], quad[0], [0, -1, 0], [0, 0, 1, 0, 1, .3, 0, .3])
    }
    geo.set(STEEL, [1.7, 1.7, 1.7], CLEAN).cyl([-.75, .52, .62], [-.42, .56, .52], .005, .005, 6).cyl([-.7, .56, .5], [
      -.4,
      .52,
      .62
    ], .005, .005, 6)
    geo.set(TIMBER, [1.3, .95, .6], WORN).lathe(.45, 0, .32, [[.17, 0], [.24, .24], [.25, .24], [.235, .25], [.16, .02],
      [0, .02]], 18)
    for (let i = 0; i < 8; i++) {
      geo.set(FABRIC, quilt[i % 3], CLEAN).blob(.45 + dice.between(-.12, .12), .17 + (i > 4 ? .12 : 0),
        .32 + dice.between(-.11, .11), .075, .07, .075, 10, .06)
    }
    frame(geo, .35, 1.55, .36, .46, WOODS[0])
    geo.set(PAPER, [1, .92, .78], { ...CLEAN, variant: 99 }).slab(.17, 1.32, .004, .53, 1.78, .008, 0)
    geo.solid = true
    site.surf([-.55, .43, .7])
    return [-.3, .6, .75]
  },
  function nursery(site) { // a cot, and a thing that turns above it
    const { geo, dice } = site
    const wood = WOODS[3]
    const x0 = -.85
    const x1 = .35
    const z0 = .12
    const z1 = .74
    geo.set(TIMBER, wood, WORN).slab(x0, .32, z0, x1, .36, z1, .006)
    for (const x of [x0, x1]) {
      for (const z of [z0, z1]) geo.slab(x - .02, 0, z - .02, x + .02, 1, z + .02, .006)
    }
    for (const z of [z0, z1]) {
      geo.slab(x0, .94, z - .014, x1, .98, z + .014, .006)
      for (let i = 1; i < 14; i++) {
        geo.cyl([x0 + i * (x1 - x0) / 14, .36, z], [x0 + i * (x1 - x0) / 14, .94, z], .008, .008, 6, false)
      }
    }
    for (const x of [x0, x1]) geo.slab(x - .012, .5, z0, x + .012, .98, z1, .006)
    geo.set(FABRIC, [1, .96, .88], CLEAN).slab(x0 + .02, .36, z0 + .02, x1 - .02, .45, z1 - .02, .025)
    geo.set(FABRIC, dice.pick(QUILT)[dice.whole(0, 2)], CLEAN).slab(x0 + .45, .44, z0 + .03, x1 - .03, .475, z1 - .03,
      .014)
    geo.hit(-.25, .5, .43, 1.25, 1, .68)
    geo.solid = false
    geo.set(FABRIC, [.85, .6, .35], CLEAN).blob(-.62, .52, .42, .07, .085, .06, 12, .03).blob(-.62, .64, .42, .055,
      .052, .052, 12, .02)
    for (const side of [-1, 1]) {
      geo.blob(-.62 + side * .045, .685, .42, .02, .02, .012, 8, 0).blob(-.62 + side * .075, .54, .46, .025, .045, .025,
        8, 0)
        .blob(-.62 + side * .045, .465, .48, .028, .026, .055, 8, 0)
    }
    geo.set(RUBBER, [.1, .1, .1], CLEAN)
    for (const width of [-.02, .02]) geo.blob(-.62 + width, .652, .47, .006, .006, .004, 6, 0)
    geo.set(STEEL, BRASS, CLEAN).tube(curve([[x0, 1, z0], [x0, 1.75, z0], [-.4, 1.95, .35], [-.25, 1.9, .43]], 16),
      .009, 6)
    site.turning([-.25, 1.7, .43], () => {
      geo.set(TIMBER, wood, CLEAN).cyl([-.25, 1.88, .43], [-.25, 1.78, .43], .003, .003, 4)
      for (const index of [0, 1.571]) {
        geo.cyl([-.25 - Math.cos(index) * .24, 1.78, .43 - Math.sin(index) * .24], [-.25 + Math.cos(index) * .24, 1.78,
          .43 + Math.sin(index) * .24], .006, .006, 6)
      }
      ;[[1.3, .95, .35], [.75, .3, .2], [.3, .45, .6], [.95, .9, .8]].forEach((tint, i) => {
        const angle = i * 1.571
        const x = -.25 + Math.cos(angle) * .24
        const z = .43 + Math.sin(angle) * .24
        const y = 1.56 - (i % 2) * .07
        geo.set(STEEL, [1, 1, 1], CLEAN).cyl([x, 1.78, z], [x, y + .04, z], .0012, .0012, 3, false)
        geo.set(CERAMIC, tint, { ...CLEAN, variant: 2 }).blob(x, y, z, .042, .042, .042, 12, 0)
        if (i === 0) {
          geo.tube(
            Array.from({ length: 21 },
              (_, i) => [x + Math.cos(i * .314) * .068, y + Math.sin(i * .314) * .02, z + Math.sin(i * .314) * .068]),
            .005,
            5
          )
        }
      })
    }, 'y', 3)
    geo.solid = true
    for (let i = 0; i < 6; i++) {
      const tint = [[.8, .16, .1], [.95, .7, .15], [.2, .4, .65], [.3, .55, .25]][i % 4]
      geo.push().move(.72 + dice.between(-.12, .12) * (i < 4 ? 1.4 : .3), (i > 3 ? .1 : 0) + (i > 4 ? .1 : 0),
        .45 + dice.between(-.15, .15) * (i < 4 ? 1.4 : .2)).rotY(dice.between(0, 3))
      geo.set(TIMBER, tint, CLEAN).slab(-.05, 0, -.05, .05, .1, .05, .006)
      geo.pop()
    }
    site.surf([.95, .02, .35])
    return [-.3, .7, .75]
  },
  function windowsill(site) { // pots, on every surface that would hold one
    const { geo, dice } = site
    const variant = site.lampState(.85)
    geo.set(TIMBER, WOODS[3], WORN)
    for (const [y, depth] of [[.45, .42], [.95, .32], [1.45, .26]]) {
      geo.slab(-1.05, y, .02, 1.05, y + .03, depth, .006)
      geo.hit(0, y, depth / 2, 2.1, .06, depth)
    }
    for (const x of [-1.03, 1.03]) {
      geo.slab(x - .02, 0, .02, x + .02, 1.95, .06, .004).slab(x - .02, 0, .36, x + .02, .45, .4, .004)
    }
    geo.solid = false
    for (const [y, amount, count] of [[.48, .24, 6], [.98, .19, 6], [1.48, .15, 5]]) {
      for (let i = 0; i < count; i++) {
        const x = -.85 + i * 1.7 / (count - 1) + dice.between(-.05, .05)
        const radius = dice.between(.06, .085)
        const roll = dice.random()
        const sz = dice.between(.2, .36)
        pot(geo, x, y, amount, radius, dice.pick([[.8, .38, .24], [.8, .38, .24], [.9, .88, .8], [.25, .4, .42]]))
        if (roll < .82) {
          site.plant([x, y + radius * 1.4, amount], sz, dice.pick(['broad', 'fern', 'blade', 'broad']))
        }
        if (y > 1.2 && roll < .5) site.vine([x, y + radius * 1.6, amount + radius], dice.between(.35, .8))
      }
    }
    geo.set(PANEL, [.9, .9, .82], WORN).slab(-.95, 1.98, .1, .95, 2.03, .24, .008)
    geo.set(LAMP, variant ? [1, .86, .66] : [.1, .09, .08], { variant }).cyl([-.9, 1.97, .17], [.9, 1.97, .17], .013,
      .013, 8)
    if (variant) site.lamp([0, 1.85, .5], [1.6, 1.3, .9], variant, 5)
    geo.solid = true
    site.surf([.95, .485, .3])
    return [0, 1.1, .35]
  },
  // a telescope with no window to point it at, so the sky was painted where it could see it
  function stars(site) {
    const { geo, dice } = site
    geo.solid = false
    geo.push().move(0, 0, .018) /* clear of the raised plates in a moulded wall */
    geo.set(CERAMIC, [.035, .045, .09], { ...CLEAN, variant: 2 }).slab(-1.15, .95, .004, 1.15, 2.25, .01, 0)
    frame(geo, 0, 1.6, 2.3, 1.3, WOODS[0])
    const slots = []
    for (let i = 0; i < 46; i++) {
      const x = dice.between(-1.08, 1.08)
      const y = 1.6 + dice.between(-.58, .58)
      const radiusX = dice.between(.003, .009) * (i < 7 ? 1.9 : 1)
      if (i < 12) slots.push([x, y])
      geo.set(GLOW, [.55, .62, .6], { variant: 1, ...CLEAN }).blob(x, y, .011, radiusX, radiusX, .002, 7, 0)
    }
    slots.sort((a, b) => a[0] - b[0])
    geo.set(STEEL, [1.6, 1.5, 1], CLEAN)
    for (let i = 0; i < 11; i++) {
      if (i % 4 !== 3) geo.cyl([...slots[i], .012], [...slots[i + 1], .012], .0018, .0018, 3, false)
    }
    geo.pop()
    const foot = [.35, 1.12, .8]
    geo.set(TIMBER, WOODS[0], WORN)
    for (let i = 0; i < 3; i++) {
      const angle = i * 2.094 + .5
      geo.cyl([foot[0], 1.05, foot[2]], [foot[0] + Math.cos(angle) * .34, 0, foot[2] + Math.sin(angle) * .34], .014,
        .012, 7)
    }
    geo.set(STEEL, BRASS, WORN).cyl([foot[0], 1.02, foot[2]], [foot[0], 1.12, foot[2]], .03, .03, 12)
    geo.cyl([foot[0] - .22, 1.32, .5], [foot[0] + .16, 1.05, .97], .035, .035, 18).cyl([foot[0] - .27, 1.355, .44], [
      foot[0] - .19,
      1.3,
      .54
    ], .043, .043, 18).cyl([foot[0] + .16, 1.05, .97], [foot[0] + .23, 1, 1.055], .022, .022, 14).cyl([foot[0] + .23, 1,
      1.055], [foot[0] + .25, .985, 1.08], .028, .028, 14)
    geo.solid = true
    geo.hit(0, 1.6, .03, 2.3, 1.3, .06)
    geo.hit(foot[0], .6, foot[2], .5, 1.2, .5)
    site.lamp([0, 1.6, .7], [.28, .36, .5], 1, 3.6)
    return [-.3, 1.6, .05]
  }
]

// A drawer in the front of something solid: its box is inside the wood until it is pulled out. x middle, y underside, z
// the front
const pull = (site, x, y, z, wide, height, depth, wood) => {
  const { geo } = site
  const width = wide / 2
  const id = site.part([x, y + height / 2, z], 'slide', () => {
    geo.push().move(x, y, z)
    geo.set(TIMBER, wood.map(v => v * .92), WORN).slab(-width, 0, 0, width, height, .016, .004)
    geo.set(TIMBER, wood.map(v => v * .6), WORN).slab(-width + .015, .012, -depth, width - .015, .02, 0, 0).slab(
      -width + .015,
      .012,
      -depth,
      -width + .024,
      height - .025,
      0,
      0
    ).slab(width - .024, .012, -depth, width - .015, height - .025, 0, 0).slab(-width + .015, .012, -depth,
      width - .015, height - .025, -depth + .008, 0)
    geo.set(STEEL, BRASS, CLEAN).blob(0, height * .55, .028, .013, .013, .013, 8, 0).cyl([0, height * .55, .014], [0,
      height * .55, .026], .005, .005, 6)
    geo.pop()
  }, { slide: [0, 0, depth * .72], at: [x, y + height / 2, z + .03], name: 'drawer' })
  site.stash([x + width * .3, y + .022, z + depth * .36], id)
}

Object.assign(PROPS, {
  single(site) { // a bed somebody made in the morning, with a shelf and a lamp beside it
    const { geo, dice } = site
    const wood = WOODS[site.who[1] % 4]
    const quad = QUILT[site.who[1] % 4]
    const variant = site.lampState(.7)
    const x0 = -1.2
    const x1 = .85
    const z0 = .1
    const z1 = 1.12
    geo.set(TIMBER, wood, WORN).slab(x0, .18, z0, x1, .36, z1, .012).slab(x0 - .04, 0, z0 - .02, x0 + .02, .95,
      z1 + .02, .012)
      .slab(x1 - .02, 0, z0 - .02, x1 + .04, .58, z1 + .02, .012)
    geo.hit((x0 + x1) / 2, .27, .6, 2.05, .54, 1)
    geo.solid = false
    const top = mattress(geo, dice, x0 + .03, x1 - .03, .34, .17, z0 + .02, z1 - .03, .45)
    const back = dice.random() < .4
    const foot = back ? x0 + 1.1 : x0 + .6
    geo.set(FABRIC, [1.05, 1, .92], CLEAN)
    pillow(geo, dice, x0 + .3, .49, .6, Math.PI / 2 + dice.between(-.15, .15), .64, .4, .15)
    // the patches, sewn on
    const folds = blanket(geo, dice, top, foot, x1 - .03, z0 + .02, z1 + .005, { drop: .24, heap: back ? .7 : 0,
      colour: quad[1] })
    const count = Math.round((x1 - foot) / .2)
    const rows = 6
    for (let i = 0; i < count; i++) {
      for (let j = 0; j < rows; j++) {
        if ((i + j) % 2 === 0) {
          geo.set(FABRIC, quad[(i * 2 + j) % 3 === 0 ? 2 : 0], CLEAN)
          const margin = .02
          const u0 = (i + margin) / count
          const v0 = (j + margin) / rows
          const innerAcross = 1 - 2 * margin
          geo.sheet(5, 9, (u, v) => {
            const along = u0 + u * innerAcross / count
            const across = v0 + v * innerAcross / rows
            const point = folds(along, across)
            return [point[0], point[1] + .004, point[2] + .004]
          })
        }
      }
    }
    geo.solid = true
    geo.set(TIMBER, wood, WORN).slab(1, .02, .06, 1.38, .5, .44, .01)
    geo.hit(1.19, .26, .25, .38, .52, .38)
    geo.solid = false
    for (const [y, height] of [[.06, .19], [.27, .19]]) pull(site, 1.19, y, .442, .34, height, .28, wood)
    geo.set(STEEL, BRASS, CLEAN).cyl([1.1, .5, .2], [1.1, .512, .2], .06, .055, 14).cyl([1.1, .512, .2], [1.1, .7, .2],
      .007, .007, 6)
    geo.set(LAMP, variant ? [.42, .25, .11] : [.2, .17, .13], { variant }).lathe(1.1, .68, .2, [[.1, 0], [.065, .13], [
      .063,
      .13
    ], [.098, 0]], 18)
    if (variant) site.lamp([1.1, .95, .5], [.6, .36, .18], variant, 5.5)
    geo.push().move(1.27, .502, .3).rotY(dice.between(-.4, .4))
    geo.set(FABRIC, dice.pick(quad), CLEAN).slab(-.055, 0, -.08, .055, .028, .08, .003)
    geo.pop()
    geo.solid = true
    if (dice.random() < .5) site.surf([1.27, .535, .3])
    site.front?.(1.19, .44, .5, .6)
    frame(geo, -.35, 1.55, .34, .26, wood)
    geo.set(PAPER, [.95, .85, .68], { ...CLEAN, variant: 99 }).slab(-.52, 1.42, .004, -.18, 1.68, .008, 0)
    site.use('bed', [-.2, .6, .8])
  },
  wardrobe(site) { // one door that never stayed shut
    const { geo, dice } = site
    const wood = WOODS[site.who[1] % 4]
    geo.set(TIMBER, wood.map(v => v * .7), WORN).slab(-.62, .08, .03, .62, 2, .06, .004)
    geo.set(TIMBER, wood, WORN).slab(-.65, 0, .03, -.62, 2.02, .6, .005).slab(.62, 0, .03, .65, 2.02, .6, .005).slab(
      -.65,
      .06,
      .03,
      .65,
      .1,
      .6,
      .005
    ).slab(-.69, 2.02, .01, .69, 2.07, .65, .012)
    geo.hit(0, 1, .32, 1.3, 2.06, .6)
    geo.solid = false
    for (const side of [-1, 1]) {
      const opened = side < 0 ? dice.between(.25, 1.5) : dice.random() < .3 ? .15 : 0
      const id = site.part([side * .63, .1, .6], 'door', () => {
        geo.push().move(side * .63, 0, .6).rotY(side * opened)
        geo.set(TIMBER, wood, WORN).slab(side < 0 ? 0 : -.62, .1, 0, side < 0 ? .62 : 0, 2, .025, .006).slab(
          side < 0 ? .08 : -.54,
          .3,
          .022,
          side < 0 ? .54 : -.08,
          1.85,
          .034,
          .006
        )
        geo.set(STEEL, BRASS, CLEAN).blob(side * -.57, 1.05, .045, .016, .016, .016, 8, 0)
        geo.pop()
      }, { to: opened ? -side * opened : side * 1.75, open: opened > 0, at: [side * .32, 1.05, .63], name: 'wardrobe' })
      if (!opened) site.stash([.3, .11, .42], id)
    }
    geo.set(STEEL, [1.5, 1.5, 1.5], CLEAN).cyl([-.62, 1.82, .32], [.62, 1.82, .32], .012, .012, 7)
    for (let i = 0; i < 7; i++) {
      const x = -.52 + i * .13
      const len = dice.between(.6, 1.15)
      const tint = dice.pick([[.5, .3, .2], [.3, .4, .5], [.7, .6, .4], [.85, .82, .74], [.25, .28, .24], [.55, .2,
        .2]])
      if (dice.random() < .25) continue
      garment(geo, dice, x, 1.82, .32, tint, len)
    }
    {
      const tint = dice.pick([[.16, .09, .05], [.05, .05, .05], [.3, .2, .12]])
      shoe(geo, -.43, .1, .36, tint, dice.between(-.1, .2))
      shoe(geo, -.31, .1, .35, tint, dice.between(-.2, .1))
    }
    geo.solid = true
    site.surf([-.1, .11, .4])
    site.use('search', [-.3, 1.4, .4], { what: 'coat' })
    if (dice.random() < .4) {
      geo.solid = false
      geo.set(FABRIC, [.45, .33, .22], WORN).slab(-.4, 2.07, .1, .25, 2.27, .55, .03)
      geo.set(STEEL, BRASS, CLEAN).slab(-.1, 2.15, .55, -.04, 2.2, .56, .002)
      geo.solid = true
    }
  },
  dresser(site) { // drawers, a round glass, and what was in the pockets
    const { geo, dice } = site
    const wood = WOODS[site.who[1] % 4]
    geo.set(TIMBER, wood, WORN).slab(-.62, .1, .04, .62, .84, .5, .01).slab(-.65, .84, .02, .65, .87, .53, .008)
    for (const x of [-.56, .56]) {
      for (const z of [.09, .45]) geo.cyl([x, 0, z], [x, .1, z], .014, .022, 7)
    }
    geo.hit(0, .43, .27, 1.26, .87, .5)
    geo.solid = false
    for (let i = 0; i < 3; i++) {
      for (const side of [-1, 1]) {
        const depth = dice.random() < .15 ? dice.between(.06, .16) : 0
        const x = side * .305
        const y = .13 + i * .235
        const id = site.part([x, y + .1, .5], 'slide', () => {
          geo.set(FABRIC, [[.8, .76, .66], [.4, .46, .55], [.62, .3, .24]][i], CLEAN).slab(x - .26, y + .2, .32 + depth,
            x + .26, y + .2155, .5 + depth, .006)
          geo.set(TIMBER, wood.map(v => v * .88), WORN).slab(x - .29, y, .3 + depth, x + .29, y + .215, .515 + depth,
            .006)
          geo.set(STEEL, BRASS, CLEAN).tube([[x - .05, y + .12, .515 + depth], [x - .045, y + .105, .535 + depth], [
            x + .045,
            y + .105,
            .535 + depth
          ], [x + .05, y + .12, .515 + depth]], .004, 5)
        }, { slide: [0, 0, depth ? -depth : .19], open: depth > 0, at: [x, y + .11, .53 + depth], name: 'drawer' })
        if (!depth) site.stash([x + .1, y + .217, .59], id)
      }
    }
    geo.set(TIMBER, wood, CLEAN).tube(
      Array.from({ length: 33 }, (_, i) => [Math.cos(i * .19635) * .3, 1.35 + Math.sin(i * .19635) * .36, .07]),
      .02,
      6
    )
    site.use('look', [0, 1.4, .08], { what: 'mirror', label: 'The mirror', facing: [0, 0, 1], halfWidth: .29 })
    geo.set(CERAMIC, [.42, .46, .45], { rust: 0, grow: 0, variant: 6 })
    geo.push().move(0, 1.35, .062)
    for (let i = 0; i < 24; i++) {
      const angle = i * .2618
      const next = angle + .2618
      geo.quad([0, 0, 0], [Math.cos(angle) * .29, Math.sin(angle) * .35, 0], [Math.cos(next) * .29,
        Math.sin(next) * .35, 0], [0, 0, 0], [0, 0, 1], [.5, .5, .5 + Math.cos(angle) * .5, .5 + Math.sin(angle) * .5,
        .5 + Math.cos(next) * .5, .5 + Math.sin(next) * .5, .5, .5])
    }
    geo.set(PAPER, [1, .9, .74], { ...CLEAN, variant: 99 }).slab(.15, -.27, .003, .25, -.14, .005, 0)
    geo.pop()
    geo.set(FABRIC, [1, .98, .9], CLEAN).slab(-.3, .87, .12, .3, .873, .44, .001)
    geo.set(CERAMIC, dice.pick([[.35, .5, .6], [.85, .5, .4], [.9, .88, .8]]), CLEAN).lathe(-.42, .87, .25, [[0, 0], [
      .04,
      0
    ], [
      .065,
      .06
    ], [.035, .15], [.045, .19], [.035, .185], [.028, .15], [0, .02]], 16)
    for (let i = 0; i < 3; i++) {
      geo.set(LEAF, [.6, .5, .3], CLEAN).leaf([-.42, 1.04, .25], [dice.between(-.5, .5), 1.6, dice.between(-.3, .5)],
        dice.between(.18, .3), .05, .8, 4, .6)
    }
    clutter(site, .1, .875, .3, .7, .2, 4)
    geo.solid = true
    site.surf([.4, .875, .35])
  },
  writing(site) { // a small desk, a lamp, and the people who were somewhere else
    const { geo, dice } = site
    const wood = WOODS[site.who[1] % 4]
    const variant = site.lampState(.65)
    geo.set(TIMBER, wood, WORN).slab(-.7, .72, .04, .7, .755, .62, .008).slab(-.68, .58, .06, .68, .72, .58, .004).slab(
      -.7,
      .755,
      .04,
      .7,
      .98,
      .2,
      .006
    )
    for (const x of [-.65, .65]) {
      for (const z of [.09, .57]) geo.cyl([x, 0, z], [x, .6, z], .014, .024, 8)
    }
    geo.hit(0, .38, .33, 1.4, .76, .58)
    geo.solid = false
    for (const side of [-1, 1]) pull(site, side * .34, .588, .582, .6, .124, .4, wood)
    geo.set(RUBBER, [.12, .1, .08], CLEAN)
    for (let i = 0; i < 4; i++) {
      const x = -.51 + i * .34
      geo.slab(x - .14, .79, .195, x + .14, .95, .203, 0)
    }
    geo.set(PAPER, [1, .93, .78], { ...CLEAN, variant: 1 })
    for (let i = 0; i < 7; i++) {
      const x = -.6 + dice.whole(0, 3) * .34 + dice.between(0, .16)
      geo.slab(x, .79, .16, x + .012, .79 + dice.between(.08, .14), .215, 0)
    }
    geo.push().move(-.08, .757, .42).rotY(dice.between(-.2, .2))
    geo.slab(-.11, 0, -.15, .11, .003, .15, 0)
    geo.set(STEEL, BRASS, CLEAN).cyl([.02, .008, -.03], [.13, .012, .06], .004, .003, 6)
    geo.pop()
    geo.set(STEEL, [.3, .5, .4], WORN).cyl([.5, .755, .36], [.5, .775, .36], .075, .07, 18).cyl([.5, .775, .36], [.45,
      1.12, .3], .008, .008, 7).cyl([.45, 1.12, .3], [.28, 1.2, .4], .007, .007, 7)
    geo.lathe(.28, 1.1, .4, [[.1, 0], [.05, .1], [.02, .13], [0, .13]], 18)
    geo.set(LAMP, variant ? [1, .8, .5] : [.12, .11, .1], { variant }).blob(.28, 1.13, .4, .03, .03, .03, 9, 0)
    if (variant) site.lamp([.28, 1.05, .42], [1.3, .95, .58], variant, 4.5)
    for (let i = 0; i < 5; i++) {
      const x = -.6 + i * .29 + dice.between(-.03, .03)
      const y = 1.55 + (i % 2) * .22 + dice.between(-.04, .04)
      const width = dice.between(.13, .22)
      const height = dice.between(.14, .2)
      frame(geo, x, y, width, height, dice.pick(WOODS), .006)
      geo.set(PAPER, dice.pick([[.95, .85, .68], [.8, .8, .78], [1, .88, .7]]), { ...CLEAN, variant: 99 }).slab(
        x - width / 2,
        y - height / 2,
        .003,
        x + width / 2,
        y + height / 2,
        .006,
        0
      )
      geo.set(CERAMIC, [.22, .18, .15], { ...CLEAN, variant: 2 })
      const across = dice.whole(1, 3)
      for (let j = 0; j < 3; j++) {
        const u = x + (j - (across - 1) / 2) * .045
        if (j < across) {
          geo.blob(u, y + .015, .007, .012, .015, .002, 8, 0).blob(u, y - height * .32, .007, .02, height * .2, .002, 8,
            0)
        }
      }
    }
    geo.solid = true
    PROPS.chair(site, -.05, 1)
    site.surf([-.45, .76, .45])
    site.use('look', [0, 1.55, .05], { what: 'pictures', label: 'Small pictures', facing: [0, 0, -1] })
  },
  hobby(site) {
    const which = site.who[0] % HOBBY.length
    const hobby = HOBBY[which](site)
    site.use('look', hobby, { what: HOBBY[which].name, label: LABEL[which], facing: [0, 0, -1] })
  }
})

const LABEL = ['A painting, half done', 'Moths, pinned', 'A guitar', 'Small boats', 'A home-made radio',
  'A very long scarf', 'A cot', 'Somebody’s plants', 'A painted sky']

// What stands along the walls of cabin `seed`, first to last, or null for a bunk room
// comfort: a crew cabin is oftener bunks and lockers, a family has a bunk for the children too
export const cabinOf = (seed, dice, comfort) =>
  comfort === 2
    ? ['single', 'bunk', 'hobby', ...dice.shuffle(['wardrobe', 'dresser', 'writing'])]
    : numberOf('beds', seed) % 5 < (comfort === 1 ? 3 : 2)
    ? null
    : ['single', 'hobby', ...dice.shuffle(['wardrobe', 'dresser', 'writing'])]
