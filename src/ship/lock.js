// Rooms where things are put on and taken off. The airlock: suits clamped to the wall by their packs, air in bottles, a
// bench to sit down on.
// The laundry: the ironing board, and a case of clean linen nobody came for.
import { MATERIAL, curve } from './geo.js'
import { PROPS } from './props.js'
import { gauge } from './fittings.js'
import { MIDDLE } from './middle.js'
import { alone } from './modern.js'
import { cushion } from './cushion.js'
import { suit, helmet, body } from './shops.js'
import { shoe, garment } from './home.js'
import { text } from './signs.js'
import { towel } from './bedding.js'
import { diceFor } from '../lib/chance.js'
import { TAU } from '../lib/numbers.js'

export { towel }
const { STEEL, CERAMIC, RUBBER, FABRIC, LAMP, GRATE, PAPER, TIMBER } = MATERIAL
const PAINTED = { rust: .35, grow: .16, variant: 4 }
const SMOOTH = { rust: 0, grow: .03, variant: 2 }
const WORN = { rust: .3, grow: .05 }
const CLEAN = { rust: 0, grow: .06 }
const CHROME = [1.35, 1.35, 1.32]
const DARK = [.3, .31, .33]
const LINEN = [[1.5, 1.46, 1.34], [1.5, 1.46, 1.34], [.8, 1, 1.12], [1.15, .72, .58], [.78, .98, .78]]

Object.assign(PROPS, alone({
  suits(site) { // three places. The suit hangs by its pack, breathing air from the wall
    const { geo, dice } = site
    const on = site.lampState(.7)
    const first = dice.whole(0, 6) * 3 + 1
    geo.solid = false
    geo.set(STEEL, DARK, { rust: .55, grow: .1 })
    for (const x of [-1.39, -.46, .46, 1.39]) {
      geo.slab(x - .025, 0, .02, x + .025, 2.3, .1, .005)
    }
    geo.set(CERAMIC, site.tint2, PAINTED).slab(-1.42, 2.14, .02, 1.42, 2.3, .46, .03)
    geo.set(RUBBER, [.6, .6, .6], WORN).slab(-1.42, 0, .02, 1.42, .05, .98, .012)
    geo.set(GRATE, [.9, .9, .9], { rust: .6, grow: .1 }).slab(-1.38, .05, .1, 1.38, .066, .94, .002)
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * .925
      const here = dice.chance(.75)
      const tint = dice.pick([[1.25, .5, .12], [1.15, 1.1, .97], [1.15, 1.1, .97]])
      geo.set(CERAMIC, [.74, .77, .76], PAINTED).slab(x - .41, .3, .03, x + .41, 2.12, .065, .012)
      geo.set(STEEL, CHROME, WORN)
      for (const y of [1.13, 1.44]) {
        geo.slab(x - .15, y, .06, x + .15, y + .035, here ? .185 : .24, .006)
      }
      geo.set(RUBBER, [.5, .5, .5], WORN)
      for (const side of [-1, 1]) {
        geo.slab(x + side * .13 - .025, 1.08, .06, x + side * .13 + .025, 1.53, here ? .172 : .175, .01)
      }
      geo.set(CERAMIC, [.9, .65, .12], SMOOTH).slab(x + .15, 1.44, .1, x + .24, 1.468, .16, .006)
      text(geo, String(first + i), x, 2.22, .462, .11, site.tint2, { ink: site.tint2[0] + site.tint2[1] > 1 ? 0 : 1,
        pad: 0 })
      geo.set(on ? LAMP : CERAMIC, on ? [.85, .93, 1] : [.4, .4, .38], { ...SMOOTH, variant: on ? 1 : 2 }).slab(x - .3,
        2.128, .3, x + .3, 2.142, .36, .003)
      const x1 = x + .345
      const col = dice.pick([[.16, .32, .55], [.7, .3, .08]])
      geo.set(STEEL, CHROME, WORN).cyl([x1, 1.56, .065], [x1, 1.56, .1], .032, .03, 14)
      gauge(site, x1, 1.74, .066)
      geo.set(RUBBER, col.map(v => v * 1.6), CLEAN)
      if (here) {
        geo.push().move(x, .07, .46).rotY(dice.between(-.05, .05))
        suit(geo, dice, tint)
        geo.pop()
        geo.set(RUBBER, col.map(v => v * 1.6), CLEAN).tube(
          curve([[x1, 1.56, .1], [x1 + .01, 1.5, .24], [x1 + .045, 1.2, .5], [x + .2, 1.06, .72], [x + .09, 1.2, .675]],
            22),
          .014,
          8
        )
      } else {
        const points = [[x1, 1.56, .1]]
        for (let index = 0; index <= 30; index++) {
          points.push([x1 + Math.cos(index * 1.2) * .045 - .01, 1.5 - index * .021, .13 + Math.sin(index * 1.2) * .045])
        }
        geo.tube(points, .011, 6)
        if (dice.chance(.6)) {
          for (const side of [-1, 1]) {
            shoe(geo, x + side * .1, .067, .42, [.8, .78, .72], side * -.1 + dice.between(-.1, .1))
          }
        }
      }
    }
    if (on) site.lamp([0, 1.9, .75], [.5, .56, .62], on, 4)
    geo.solid = true
    geo.hit(0, 1, .36, 2.82, 2, .68)
    site.surf([1.25, .07, .85])
    site.use('search', [0, 1.15, .7], { what: 'suit' })
  },
  bottles(site) { // air, in a rack, behind a chain
    const { geo, dice } = site
    const tint = dice.pick([[.78, .8, .78], [.2, .42, .5], [.85, .62, .14]])
    geo.solid = false
    geo.set(STEEL, DARK, { rust: .55, grow: .1 }).slab(-.88, 0, .02, .88, .06, .4, .006)
    for (const x of [-.86, .86]) geo.slab(x - .02, .06, .02, x + .02, 1.25, .07, .004)
    for (const y of [.42, 1.02]) geo.slab(-.88, y, .02, .88, y + .05, .06, .004)
    let count = 0
    for (let i = 0; i < 6; i++) {
      const x = -.71 + i * .284
      if (dice.chance(.17)) continue
      const z = .205 + dice.between(-.008, .008)
      const angle = dice.between(0, 6)
      const empty = dice.chance(.4)
      site.hold?.('gas', x, .74, z, .23, 1.34, .23)
      geo.set(CERAMIC, tint.map(v => v * dice.between(.88, 1.05)), { ...PAINTED, rust: .55 }).lathe(x, .06, z, [[0, 0],
        [.1, 0], [.115, .02], [.115, 1.04], [.106, 1.11], [.075, 1.18], [.042, 1.215], [.038, 1.25]], 20)
      geo.set(CERAMIC, [.88, .87, .8], PAINTED).lathe(x, .06, z, [[.1155, .9], [.1158, .905], [.1158, .985], [.1155,
        .99]], 20)
      geo.set(STEEL, [1.5, 1.1, .55], WORN).cyl([x, 1.31, z], [x, 1.4, z], .022, .019, 10).cyl([x, 1.36, z], [
        x + Math.sin(angle) * .055,
        1.36,
        z + Math.cos(angle) * .055
      ], .013, .013, 8)
      geo.set(CERAMIC, [.1, .1, .1], SMOOTH).lathe(x, 1.4, z, [[0, 0], [.042, 0], [.048, .008], [.042, .018], [0,
        .018]], 12)
      geo.set(PAPER, empty ? [.95, .6, .5] : [.75, .95, .75], { rust: 0, grow: 0, variant: 99 }).sheet(2, 1,
        (u, v) => [x - .025 + u * .05, 1.12 + v * .09, z + .1165 + .02 * v * (1 - v)])
      geo.set(STEEL, CHROME, WORN).tube([[x, 1.21, z + .118], [x + .01, 1.27, z + .06], [x, 1.33, z + .02]], .0015, 3)
      count++
    }
    geo.set(STEEL, [1, 1, .98], WORN)
    const pointAt =
      u => [-.86 + 1.72 * u, .92 - .1 * (1 - (2 * u - 1) ** 2), .07 + .29 * Math.min(1, Math.min(u, 1 - u) * 14)]
    for (let i = 0; i < 46; i++) {
      const start = pointAt(i / 46)
      const end = pointAt((i + 1.25) / 46)
      const dir = i & 1 ? [0, .009, 0] : [0, 0, .009]
      geo.tube([start.map((v, index) => v + dir[index]), end.map((v, index) => v + dir[index]), end.map((v, index) =>
        v - dir[index]
      ), start.map((v, index) => v - dir[index]), start.map((v, index) => v + dir[index])], .0028, 3)
    }
    geo.solid = true
    geo.hit(0, .68, .2, 1.76, 1.36, .38)
    site.use('look', [0, 1.1, .45], { what: 'bottles', label: 'Air' })
  },
  ironing(site) { // still set up
    const { geo, dice } = site
    const cloth = dice.pick([[.55, .62, .66], [.72, .6, .42], [.6, .36, .3]])
    const wide = x =>
      .17 *
      (x > .2
        ? Math.sqrt(Math.max(0, 1 - ((x - .2) / .46) ** 2.6))
        : x < -.54
        ? Math.sqrt(Math.max(0, 1 - ((-.54 - x) / .08) ** 2)) * .4 + .6
        : 1)
    const height = .9
    const depth = .52
    geo.solid = false
    const firstVertex = geo.vertexCount
    geo.set(FABRIC, cloth, { rust: .3, grow: .06 }).sheet(12, 18, (u, v) => {
      const angle = u * TAU
      const x = -.618 + 1.274 * (.5 - .5 * Math.cos(v * Math.PI))
      const width = wide(x)
      return [x, height + Math.sin(angle) * .017,
        depth + Math.sign(Math.cos(angle)) * Math.abs(Math.cos(angle)) ** .5 * width]
    })
    geo.laid(firstVertex, 3)
    geo.set(STEEL, CHROME, WORN)
    for (const leftRight of [-1, 1]) {
      geo.tube([[leftRight * .42, .02, depth - .15], [leftRight * -.34, height - .02, depth - .05]], .011, 7).tube([[
        leftRight * .42,
        .02,
        depth + .15
      ], [leftRight * -.34, height - .02, depth + .05]], .011, 7).cyl([leftRight * .42, .02, depth - .2], [
        leftRight * .42,
        .02,
        depth + .2
      ], .012, .012, 8)
      geo.set(RUBBER, [.2, .2, .2], CLEAN)
      for (const side of [-1, 1]) {
        geo.cyl([leftRight * .42, .02, depth + side * .19], [leftRight * .42, .02, depth + side * .225], .018, .018, 9)
      }
      geo.set(STEEL, CHROME, WORN)
    }
    const upright = dice.chance(.6)
    const tint = dice.pick([[.2, .42, .5], [.75, .2, .12], [.85, .8, .68]])
    geo.push().move(-.4, height + .018, depth + .01).rotY(dice.between(-.4, .4))
    if (upright) {
      geo.move(0, .112, 0).rotX(-1.45)
    } else {
      geo.rotY(1.4)
    }
    geo.set(STEEL, [1.6, 1.6, 1.58], { rust: .15, grow: 0 })
    body(geo, 0, 0, 0, [[0, 0, 0], [0, .056, .11], [.001, .058, .112], [.012, .058, .112], [.013, .04, .09]], 22)
    geo.set(CERAMIC, tint, SMOOTH)
    body(geo, 0, .012, 0, [[0, .053, .104], [.02, .05, .1], [.045, .034, .08, -.01], [.055, .02, .06, -.015], [.056, 0,
      0, -.015]], 20)
    geo.set(CERAMIC, [.07, .07, .07], SMOOTH).tube(
      curve([[0, .055, .04], [0, .1, .045], [0, .115, 0], [0, .11, -.06], [0, .05, -.075]], 12),
      .013,
      9
    )
    geo.pop()
    geo.set(RUBBER, [.8, .78, .7], CLEAN).tube(
      curve([[-.4, height + .05, depth - .08], [-.5, height + .1, .28], [-.72, .8, .14], [-.8, .5, .07], [-.8, .42,
        .03]], 18),
      .0045,
      5
    )
    geo.set(CERAMIC, [.85, .85, .8], SMOOTH).slab(-.85, .37, .02, -.75, .47, .035, .005)
    // what he was in the middle of
    {
      const col = dice.pick(LINEN)
      const firstVertex = geo.vertexCount
      const phase = dice.between(0, 6)
      geo.set(FABRIC, col, CLEAN).sheet(16, 18, (u, v) => {
        const x = -.12 + u * .5 + .02 * Math.sin(v * 5 + phase)
        const place = (v - .5) * .86
        const over = Math.max(0, Math.abs(place) - .165)
        const z = depth - Math.sign(place) * Math.min(Math.abs(place), .165 + .02 * (1 - Math.exp(-over * 20)))
        const y = height + .022 - over * 1.02
        return [x, y + (over ? 0 : .004 * Math.sin(x * 40 + phase) * Math.sin(place * 30)),
          z - Math.sign(place) * over * .06 * (1 + Math.sin(x * 26 + phase))]
      })
      geo.weave(firstVertex, 1.6, 3)
      geo.set(FABRIC, col.map(v => v * .9), CLEAN).sheet(16, 18, (u, v) => {
        const width = 1 - u
        const x = -.12 + width * .5 + .02 * Math.sin(v * 5 + phase)
        const place = (v - .5) * .86
        const over = Math.max(0, Math.abs(place) - .165)
        return [x, height + .0195 - over * 1.02,
          depth - Math.sign(place) * Math.min(Math.abs(place), .163 + .02 * (1 - Math.exp(-over * 20))) -
          Math.sign(place) * over * .06 * (1 + Math.sin(x * 26 + phase))]
      })
    }
    // broad side out, so they dry flat
    geo.set(STEEL, CHROME, WORN).cyl([-.95, 1.92, .32], [.95, 1.92, .32], .0125, .0125, 9)
    for (const x of [-.9, .9]) geo.slab(x - .012, 1.9, .02, x + .012, 1.945, .33, .004)
    for (const x of [-.62, -.06, .52]) {
      if (dice.chance(.85)) {
        geo.push().move(x + dice.between(-.06, .06), 0, .32).rotY(Math.PI / 2 + dice.between(-.3, .3))
        garment(geo, dice, 0, 1.92, 0, dice.pick([...LINEN, [.25, .32, .45], [.5, .3, .2]]), dice.between(.55, .72))
        geo.pop()
      }
    }
    geo.push().move(.74, 0, .42)
    geo.set(CERAMIC, dice.pick([[.8, .78, .7], [.4, .58, .62], [.78, .45, .3]]), PAINTED).lathe(0, 0, 0, [[0, 0], [.17,
      0], [.18, .012], [.215, .3], [.23, .305], [.23, .318], [.208, .318], [.172, .02], [0, .018]], 24)
    for (let i = 0; i < 4; i++) {
      const angle = dice.between(0, 6)
      const firstVertex = geo.vertexCount
      geo.set(FABRIC, dice.pick(LINEN), CLEAN).blob(Math.cos(angle) * .07, .25 + i * .03, Math.sin(angle) * .07, .115,
        .05, .1, 14, .28)
      geo.weave(firstVertex, 1.5)
    }
    geo.pop()
    geo.solid = true
    geo.hit(0, .47, depth, 1.26, .94, .36)
    geo.hit(.74, .16, .42, .44, .32, .44)
    geo.hit(0, 1.6, .32, 1.7, .6, .4)
    site.surf([.45, .925, .55])
    site.use('look', [0, 1.05, .7], { what: 'ironing', label: 'The ironing' })
  },
  linen(site) { // clean, folded, in stacks
    const { geo, dice } = site
    const tint2 = site.tint2
    geo.solid = false
    geo.set(CERAMIC, tint2, PAINTED)
    for (const x of [-.9, -.01, .88]) geo.slab(x, 0, .02, x + .02, 1.98, .46, .003)
    geo.slab(-.9, 1.96, .02, .9, 2, .48, .006).slab(-.9, 0, .06, .9, .08, .44, .003).slab(-.9, .08, .02, .9, 1.96, .035,
      .002)
    const rows = [.1, .52, .9, 1.28, 1.62]
    for (const row of rows) geo.slab(-.89, row, .03, .89, row + .02, .455, .003)
    for (const row of rows) {
      for (const side of [-1, 1]) {
        geo.set(PAPER, [1, .96, .84], { rust: 0, grow: .04, variant: 99 }).slab(side * .44 - .05, row - .002, .4555,
          side * .44 + .05, row + .022, .457, 0)
        for (const x of [-.21, .21]) {
          if (dice.chance(.22)) continue
          const col = dice.pick(LINEN)
          const count = dice.whole(1, row > 1.5 ? 3 : 4)
          for (let i = 0; i < count; i++) {
            towel(geo, dice, side * .44 + x, row + .02 + i * .062, .25, .37, .33,
              dice.chance(.8) ? col : dice.pick(LINEN))
          }
        }
      }
    }
    geo.solid = true
    geo.hit(0, 1, .24, 1.8, 2, .46)
    site.use('look', [0, 1.2, .5], { what: 'towels', label: 'Clean linen' })
  }
}))

MIDDLE.suitroom = (kit, halfWide) => { // a bench to pull boots on from, and helmets on their rings
  const { site, geo } = kit
  const width = Math.min(halfWide, 2.2)
  const dice = diceFor('airlock', site.seed)
  geo.own(dice)
  const tint = dice.pick([[.16, .18, .2], [.5, .2, .1], [.2, .32, .34]])
  const count = 3
  for (let i = 0; i < count; i++) {
    geo.push().move(-width + (i + .5) * width * 2 / count, .4, 0)
    geo.set(CERAMIC, tint, PAINTED)
    cushion(geo, dice, width * 2 / count - .03, .08, .46, { crown: .015, sag: .014, stepsU: 14, stepsV: 10, split: .12,
      piping: tint.map(v => v * .5) })
    geo.pop()
  }
  geo.set(STEEL, DARK, { rust: .4, grow: .08 }).slab(-width, .36, -.2, width, .4, .2, .006)
  for (const x of [-width + .2, 0, width - .2]) {
    geo.slab(x - .03, .03, -.03, x + .03, .36, .03, .004).slab(x - .035, 0, -.24, x + .035, .03, .24, .006)
    for (const z of [-.19, .19]) {
      geo.set(STEEL, CHROME, WORN).cyl([x, .03, z], [x, .04, z], .012, .012, 6).set(STEEL, DARK, { rust: .4,
        grow: .08 })
    }
  }
  geo.set(STEEL, CHROME, WORN)
  for (const z of [-.1, 0, .1]) geo.cyl([-width + .2, .16, z], [width - .2, .16, z], .008, .008, 7)
  for (let i = 0; i < 4; i++) {
    if (dice.chance(.7)) {
      const x = -width + .45 + i * (width * 2 - .9) / 3
      if (Math.abs(x) < .16) continue
      for (const side of [-1, 1]) {
        shoe(geo, x + side * .07, .168, dice.between(-.02, .02), dice.pick([[.22, .2, .18], [.8, .78, .72]]),
          dice.between(-.12, .12))
      }
    }
  }
  for (let i = 0; i < 2; i++) {
    const x = (i ? 1 : -1) * dice.between(.5, width - .4)
    const z = dice.between(-.05, .05)
    geo.set(STEEL, CHROME, WORN).lathe(x, .485, z, [[.15, 0], [.155, .01], [.145, .025], [.12, .025], [.12, 0]], 24)
    geo.push().move(x, .505 - 1.5, z).rotY(dice.between(-.7, .7) + (i ? 0 : Math.PI))
    helmet(geo)
    geo.pop()
  }
  {
    const x = dice.between(-.25, .25)
    geo.push().move(x, .49, 0).rotY(dice.between(-.5, .5))
    geo.set(TIMBER, [.75, .5, .3], CLEAN).slab(-.11, 0, -.15, .11, .006, .15, .002)
    geo.set(PAPER, [1, .97, .88], { rust: 0, grow: 0, variant: dice.whole(0, 7) % 3 }).slab(-.095, .006, -.125, .095,
      .0072, .13, 0)
    geo.set(STEEL, CHROME, WORN).slab(-.04, .006, -.147, .04, .014, -.12, .002)
    geo.pop()
  }
  geo.back()
  geo.hit(0, .25, 0, width * 2, .5, .46)
  site.surf([width * .2, .5, .05])
}
