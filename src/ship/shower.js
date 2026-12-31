// Shower cubicles, and the corner in a galley where two could sit down with what they had cooked.
import { MATERIAL, curve, plank } from './geo.js'
import { cushion } from './cushion.js'
import { PROPS, alone } from './props.js'
import { drape, towel as hung } from './cloth.js'
import { MIDDLE } from './middle.js'
import { towel } from './lock.js'
import { shoe } from './home.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'
import { TAU } from '../lib/numbers.js'

const { STEEL, CERAMIC, TILE, RUBBER, TIMBER, LAMP, GLOW, FABRIC } = MATERIAL
const PAINTED = { rust: .3, grow: .2, variant: 4 }
const SMOOTH = { rust: 0, grow: .03, variant: 2 }
const WORN = { rust: .25, grow: .05 }
const CHROME = [1.45, 1.45, 1.42]

Object.assign(PROPS, alone({
  // two cubicles side by side: a tray to stand in, a rose overhead, one on a hose, and a curtain
  stall(site) {
    const { geo, dice } = site
    const tint = dice.pick([[.8, .86, .84], [.62, .76, .72], [.86, .8, .66], [.66, .74, .82]])
    const cloth = dice.pick([[.8, .82, .74], [.85, .72, .5], [.42, .6, .62], [.8, .5, .42]])
    geo.solid = false
    for (const x of [-.64, .64]) {
      const width = .59
      geo.set(TILE, [.95, .97, .95], { rust: 0, grow: .2 }).quad([x - width, .12, .021], [x + width, .12, .021], [
        x + width,
        2.1,
        .021
      ], [x - width, 2.1, .021], [0, 0, 1], [0, 0, width * 2, 0, width * 2, 2, 0, 2])
      geo.set(CERAMIC, [.9, .91, .87], PAINTED).slab(x - width, 0, .02, x + width, .045, 1, .012).slab(x - width, .04,
        .94, x + width, .13, 1.01, .025).slab(x - width, .04, .02, x - width + .05, .13, .96, .015).slab(
          x + width - .05,
          .04,
          .02,
          x + width,
          .13,
          .96,
          .015
        ).slab(x - width, .04, .02, x + width, .13, .07, .015)
      geo.set(STEEL, [1.1, 1.1, 1.08], { rust: .5, grow: 0 }).cyl([x, .045, .5], [x, .05, .5], .06, .06, 18)
      geo.set(CERAMIC, [.03, .03, .03], SMOOTH)
      for (let i = 0; i < 6; i++) {
        geo.cyl([x + Math.cos(i * TAU / 6) * .034, .05, .5 + Math.sin(i * TAU / 6) * .034], [
          x + Math.cos(i * TAU / 6) * .034,
          .0508,
          .5 + Math.sin(i * TAU / 6) * .034
        ], .009, .009, 7)
      }
      // where it dripped for years
      geo.set(CERAMIC, [.35, .24, .12], { rust: 0, grow: .1, variant: 2 }).slab(x - .012, .75, .0212, x + .02, .95,
        .0216, 0)
      geo.set(STEEL, CHROME, WORN).slab(x - .15, .97, .03, x + .15, 1.02, .085, .02)
      for (const side of [-1, 1]) {
        geo.cyl([x + side * .15, .995, .058], [x + side * .2, .995, .058], .026, .024, 14)
        for (let i = 0; i < 3; i++) {
          const angle = i * TAU / 3 + side
          geo.cyl([x + side * .18, .995, .058], [x + side * .18, .995 + Math.cos(angle) * .042,
            .058 + Math.sin(angle) * .042], .007, .009, 6)
        }
        geo.set(CERAMIC, side < 0 ? [.75, .1, .06] : [.1, .25, .7], SMOOTH).cyl([x + side * .2, .995, .058], [
          x + side * .202,
          .995,
          .058
        ], .012, .012, 10).set(STEEL, CHROME, WORN)
      }
      geo.tube([[x, 1.02, .058], [x, 1.7, .058], [x, 2.06, .058], [x, 2.11, .085], [x, 2.13, .14], [x, 2.13, .4], [x,
        2.1, .43]], .011, 8)
      for (const y of [1.3, 1.95]) geo.slab(x - .02, y, .02, x + .02, y + .025, .07, .005)
      geo.lathe(x, 2.03, .43, [[0, 0], [.095, 0], [.1, .008], [.09, .018], [.03, .035], [.018, .08], [0, .08]], 22)
      geo.set(CERAMIC, [.12, .12, .12], SMOOTH).cyl([x, 2.029, .43], [x, 2.031, .43], .084, .084, 20)
      {
        const side = dice.chance(.5) ? 1 : -1
        const hoseHung = dice.chance(.75)
        const hoseX = x + side * .025
        const y = hoseHung ? 1.52 : .42
        const z = hoseHung ? .16 : .13
        const points = [[x, .97, .06]]
        for (let i = 1; i <= 9; i++) {
          const share = i / 9
          points.push([x + side * (Math.sin(share * 3.1) * .17 + share * .03),
            .97 + (y - .97) * share - Math.sin(share * 3.1) * (hoseHung ? .42 : .12), .07 + (z - .07) * share])
        }
        geo.set(STEEL, [1, 1, .98], WORN).tube(points, .0065, 6)
        geo.push().move(points[9][0], points[9][1], points[9][2]).rotX(hoseHung ? .5 : 2.7)
        geo.set(CERAMIC, [.85, .86, .84], PAINTED).cyl([0, 0, 0], [0, .16, 0], .011, .014, 9).lathe(0, .16, 0, [[.014,
          0], [.02, .02], [.042, .035], [.042, .048], [0, .05]], 14)
        geo.pop()
        if (hoseHung) geo.set(STEEL, CHROME, WORN).slab(hoseX - .02, 1.5, .05, hoseX + .02, 1.54, .15, .008)
      }
      {
        const u = x + (dice.chance(.5) ? 1 : -1) * .36
        const y = 1.24
        geo.set(STEEL, CHROME, WORN)
        for (const z of [.03, .13]) geo.cyl([u - .12, y, z], [u + .12, y, z], .004, .004, 6)
        for (let i = 0; i < 7; i++) {
          geo.cyl([u - .12 + i * .04, y, .03], [u - .12 + i * .04, y, .13], .003, .003, 5)
        }
        geo.cyl([u - .12, y + .05, .13], [u + .12, y + .05, .13], .004, .004, 6)
        for (const end of [u - .12, u + .12]) geo.cyl([end, y, .13], [end, y + .05, .13], .004, .004, 6)
        for (let i = 0; i < 3; i++) {
          if (dice.chance(.65)) {
            const v = u - .07 + i * .07
            const height = dice.between(.1, .17)
            geo.set(CERAMIC,
              dice.pick([[.8, .72, .3], [.35, .55, .5], [.85, .84, .78], [.6, .25, .2], [.25, .35, .55]]), SMOOTH)
              .lathe(v, y + .004, .08, [[0, 0], [.024, 0], [.026, .01], [.026, height * .7], [.012, height * .84], [
                .013,
                height
              ], [0, height]], 12)
          }
        }
        if (dice.chance(.5)) {
          geo.set(CERAMIC, [.85, .78, .6], SMOOTH).slab(u - .035, .131, .955, u + .035, .15, 1, .009)
        }
      }
      const roll = dice.random()
      const x0 = x - width + .02
      const long = width * 2 - .04
      const drawn = roll < .12 ? 0 : roll < .4 ? .3 : roll < .7 ? .62 : .97
      const right = dice.chance(.4)
      if (drawn) {
        drape(geo, right ? x0 + long * (1 - drawn) : x0, right ? x0 + long : x0 + long * drawn, 1.99, .09, 1.02, dice,
          cloth, dice.chance(.2))
      }
    }
    for (const x of [-1.26, 0, 1.26]) {
      geo.set(CERAMIC, tint, PAINTED).slab(x - .015, .16, .02, x + .015, 2.02, 1.02, .006)
      geo.set(STEEL, CHROME, WORN).slab(x - .021, .13, 1.012, x + .021, 2.04, 1.036, .006).slab(x - .021, 2.02, .02,
        x + .021, 2.045, 1.03, .004).cyl([x, 0, 1.02], [x, .13, 1.02], .013, .016, 9).slab(x - .02, .13, .02, x + .02,
          .16, 1.03, .003)
    }
    geo.set(STEEL, CHROME, WORN).cyl([-1.26, 2.03, 1.024], [1.26, 2.03, 1.024], .0125, .0125, 10)
    geo.solid = true
    for (const x of [-1.26, 0, 1.26]) geo.hit(x, 1, .53, .06, 2, 1.03)
    for (const x of [-.64, .64]) {
      site.use('shower', [x, 1.05, .14], { rose: geo.point([x, 2.02, .43]) })
    }
  },
  nook(site) { // a table for two let into the wall, benches with lids, a lamp
    const { geo, dice } = site
    const on = site.lampState(.75)
    const wood = dice.pick([[.95, .6, .34], [.75, .42, .22], [1.05, .78, .5]])
    const cloth = dice.pick([[.55, .16, .1], [.16, .34, .32], [.62, .44, .16], [.24, .3, .42]])
    const clean = { rust: 0, grow: .05 }
    geo.solid = false
    geo.set(TIMBER, wood, clean).slab(-.33, .715, .02, .33, .75, .98, .012)
    geo.set(STEEL, CHROME, WORN).slab(-.335, .718, .978, .335, .747, .986, .003).cyl([0, .03, .8], [0, .715, .8], .028,
      .028, 14).lathe(0, 0, .8, [[.17, 0], [.17, .008], [.04, .03], [0, .03]], 22).slab(-.3, .69, .02, .3, .715, .06,
        .003)
    for (const side of [-1, 1]) {
      geo.push().move(side * .72, 0, .5)
      geo.set(TIMBER, wood.map(v => v * .8), clean).slab(-.215, .07, -.47, .215, .4, .46, .008).slab(side * .225 - .016,
        .02, -.47, side * .225 + .016, 1.04, .47, .01)
      geo.set(CERAMIC, [.06, .06, .06], SMOOTH).slab(-.19, 0, -.45, .19, .07, .42, 0)
      geo.set(STEEL, CHROME, WORN).slab(-.05, .3, .46, .05, .315, .475, .004)
      geo.push().move(0, .4, 0)
      geo.set(MATERIAL.FABRIC, cloth, { rust: 0, grow: .05 })
      cushion(geo, dice, .43, .1, .92, { crown: .02, sag: .025, stepsU: 10, stepsV: 14, split: .12,
        piping: cloth.map(v => v * .5) })
      geo.pop()
      geo.push().move(side * .205, .77, 0).rotZ(side * 1.5708)
      geo.set(MATERIAL.FABRIC, cloth, { rust: 0, grow: .05 })
      cushion(geo, dice, .46, .075, .9, { crown: .015, sag: .012, stepsU: 10, stepsV: 14, split: .06,
        piping: cloth.map(v => v * .5) })
      geo.pop()
      geo.pop()
      geo.hit(side * .72, .25, .5, .46, .5, .94)
      geo.hit(side * .945, .52, .5, .035, 1.04, .94)
    }
    geo.hit(0, .73, .5, .66, .05, .96)
    geo.hit(0, .36, .8, .1, .72, .1)
    geo.set(STEEL, [.5, .42, .28], { rust: .2, grow: 0 }).cyl([0, 1.5, .02], [0, 1.5, .035], .045, .045, 16).tube([[0,
      1.5, .035], [0, 1.52, .12], [0, 1.6, .2], [0, 1.6, .29], [0, 1.55, .33]], .008, 7)
    geo.set(CERAMIC, dice.pick([[.75, .7, .55], [.2, .34, .28], [.6, .2, .12]]), PAINTED).lathe(0, 1.4, .33, [[.13, 0],
      [.125, .012], [.06, .11], [.03, .15], [0, .155]], 22)
    geo.set(CERAMIC, [.9, .88, .8], PAINTED).lathe(0, 1.4, .33, [[0, .13], [.05, .105], [.12, .008], [.128, .001]], 20)
    geo.set(on ? LAMP : CERAMIC, on ? [1, .7, .4] : [.4, .38, .33], { rust: 0, grow: 0, variant: on ? 1 : 2 }).blob(0,
      1.445, .33, .028, .034, .028, 12, 0)
    if (on) site.lamp([0, 1.3, .5], [.95, .6, .3], on, 5)
    const cup = (x, z, tint) => {
      const turn = dice.between(0, 6)
      geo.set(CERAMIC, tint, SMOOTH).lathe(x, .75, z, [[0, 0], [.028, 0], [.037, .02], [.04, .08], [.036, .08], [.033,
        .025], [0, .02]], 16).tube(Array.from({ length: 6 }, (_, i) => {
          const angle = i / 5 * 3.1416
          return [x + Math.cos(turn) * (.037 + Math.sin(angle) * .026), .765 + i * .01,
            z + Math.sin(turn) * (.037 + Math.sin(angle) * .026)]
        }), .0045, 6)
      geo.set(GLOW, [.03, .015, .006], SMOOTH).cyl([x, .77, z], [x, .777, z], .034, .035, 14)
    }
    const tint = dice.pick([[.85, .82, .72], [.3, .45, .5], [.72, .42, .2]])
    cup(-.2, .5, tint)
    if (dice.chance(.7)) cup(.19, .66, tint)
    for (const x of [-.035, .035]) {
      geo.set(CERAMIC, [.88, .86, .78], SMOOTH).lathe(x, .75, .14, [[0, 0], [.02, 0], [.021, .04], [.013, .055], [0,
        .06]], 12)
    }
    geo.set(CERAMIC, [.86, .85, .8], SMOOTH).lathe(.17, .75, .4, [[0, 0], [.055, 0], [.1, .016], [.098, .019], [.055,
      .005], [
      0,
      .005
    ]], 24)
    geo.set(STEEL, CHROME, WORN).slab(.12, .764, .33, .135, .7665, .52, .001)
    geo.solid = true
    const side = dice.chance(.5) ? 1 : -1
    site.surf([-.1, .755, .75])
    site.use('seat', [side * .68, .62, .55], { what: 'nook', facing: [-side, 0, 0] })
  }
}))

// where one changes: a double bench round a row of numbered pegs, shoes below, dry things on the shelf on top
MIDDLE.shower = (kit, halfWide) => {
  const { site, geo } = kit
  const width = Math.min(halfWide, 2.4)
  const dice = diceFor('shower', site.seed)
  geo.own(dice)
  const parts = [1.5, 1.14, .76]
  const worn = { rust: .1, grow: .12 }
  const clean = { rust: 0, grow: .06 }
  const count = width > 1.7 ? 3 : 2
  const DRY = [[1.5, 1.46, 1.34], [.62, .85, .92], [1.1, .62, .48], [.72, .9, .72], [1.2, .95, .5]]
  const paint = dice.pick([[.34, .46, .48], [.72, .7, .62], [.5, .32, .26]])
  for (let i = 0; i < count; i++) {
    const x = -width + .18 + i * (width * 2 - .36) / (count - 1)
    geo.set(CERAMIC, paint, { ...PAINTED, rust: .5, grow: .12 }).tube(
      curve([[x, .01, -.33], [x, .3, -.315], [x, .395, -.29], [x, .418, -.22], [x, .42, 0], [x, .418, .22], [x, .395,
        .29], [x, .3, .315], [x, .01, .33]], 20),
      .016,
      8
    ).cyl([x, .42, 0], [x, 1.79, 0], .016, .016, 10).cyl([x, .15, -.32], [x, .15, .32], .009, .009, 7).cyl([x, 1.78,
      -.17], [x, 1.78, .17], .011, .011, 7)
    geo.set(RUBBER, [.22, .22, .22], clean)
    for (const z of [-.33, .33]) geo.cyl([x, 0, z], [x, .03, z], .023, .021, 10)
  }
  // the seat
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      geo.set(TIMBER, plank(dice, parts, .82, 1.1), worn).slab(-width, .434, side * (.1 + i * .092) - .042, width, .458,
        side * (.1 + i * .092) + .042, .006)
    }
  }
  geo.set(STEEL, CHROME, WORN)
  for (const z of [-.29, -.19, -.09, .09, .19, .29]) {
    geo.cyl([-width + .1, .165, z], [width - .1, .165, z], .006, .006, 6)
  }
  for (const z of [-.14, -.05, .05, .14]) {
    geo.set(TIMBER, plank(dice, parts, .82, 1.1), worn).slab(-width, 1.79, z - .034, width, 1.808, z + .034, .004)
  }
  geo.set(TIMBER, plank(dice, parts, .8, .95), worn).slab(-width, 1.5, -.013, width, 1.62, .013, .005)
  const pegs = Math.floor((width * 2 - .3) / .42)
  const at = i => (i - (pegs - 1) / 2) * .42
  for (const side of [-1, 1]) {
    for (let i = 0; i < pegs; i++) {
      const x = at(i) * side
      geo.push().rotY(side > 0 ? 0 : Math.PI)
      geo.set(STEEL, CHROME, WORN).slab(x - .012, 1.515, .013, x + .012, 1.575, .018, .002).tube(
        curve([[x, 1.555, .015], [x, 1.55, .06], [x, 1.58, .085], [x, 1.6, .088]], 8),
        .0055,
        6
      ).tube(curve([[x, 1.53, .015], [x, 1.505, .035], [x, 1.51, .055], [x, 1.53, .058]], 7), .005, 6).blob(x, 1.603,
        .088, .009, .009, .009, 8, 0)
      text(geo, String(i + 1 + (side > 0 ? 0 : pegs)), x + .055, 1.56, .0142, .045, [.88, .86, .78], { ink: 1,
        pad: .012 })
      geo.pop()
      if (dice.chance(.32)) {
        hung(geo, x * side, 1.55, side * .035, side, diceFor('towel', site.seed, i * 2 + (side > 0 ? 1 : 0)),
          dice.pick([[.85, .8, .68], [.4, .5, .55], [.7, .35, .25]]))
      }
    }
  }
  // rolled, one end to each side
  for (let i = dice.whole(2, 4), x = -width + dice.between(.25, .6); i-- && x < width - .3;
    x += dice.between(.35, .95))
  {
    const height = dice.between(.05, .062)
    const color = dice.pick(DRY)
    const depth = dice.between(-.1, .1)
    geo.push().move(x, 1.808 + height, depth * .3).rotY(Math.PI / 2 + depth * 2)
    const vertexCount = geo.vertexCount
    geo.set(FABRIC, color, clean).sheet(18, 3, (u, v) => {
      const angle = u * TAU
      return [-.17 + v * .34, Math.sin(angle) * height * (1 + .03 * Math.sin(angle * 3)), Math.cos(angle) * height]
    })
    geo.weave(vertexCount, .35 * 3, 1)
    for (const side of [-1, 1]) {
      const vertexCount = geo.vertexCount
      geo.sheet(18, 5, (u, v) => {
        const angle = -side * u * TAU
        const radius = height * (1 - v)
        return [side * (.17 - .012 * (Math.sin(v * 15.7 + angle * .5) * .5 + .5) * (v < .98 ? 1 : 0)),
          Math.sin(angle) * radius, Math.cos(angle) * radius]
      })
      geo.weave(vertexCount, .8, .3)
    }
    geo.pop()
  }
  // folded, with the shoes under it
  const pile = (x, hand) => {
    const count = dice.whole(2, 4)
    geo.push().move(x, .458, hand * .19).rotY((hand > 0 ? 0 : Math.PI) + dice.between(-.15, .15))
    for (let i = 0; i < count; i++) {
      towel(geo, dice, 0, i * .06, 0, .27 - i * .012, .22,
        dice.pick([[.42, .5, .68], [.9, .85, .7], [.5, .38, .3], [.6, .3, .26], [.4, .48, .36]]))
    }
    geo.pop()
    const tint = dice.pick([[.24, .2, .17], [.62, .56, .46], [.3, .36, .42]])
    for (const side of [-1, 1]) {
      shoe(geo, x + side * .065, .172, hand * .2, tint, (hand > 0 ? 0 : Math.PI) + side * dice.between(-.05, .12))
    }
  }
  const x = dice.between(-width + .5, -.3)
  const side = dice.chance(.5) ? 1 : -1
  pile(x, side)
  if (dice.chance(.6)) pile(dice.between(.3, width - .5), -side)
  // shampoo, and soap in its dish
  {
    const x = dice.between(.1, width - .3)
    const z = side * .17
    geo.set(CERAMIC, dice.pick([[.85, .5, .3], [.4, .62, .6], [.9, .82, .5]]), SMOOTH).lathe(x, .458, z, [[0, 0], [.028,
      0], [
      .031,
      .006
    ], [.031, .12], [.024, .138], [.012, .143], [.012, .15]], 16)
    geo.set(CERAMIC, [.92, .92, .88], SMOOTH).lathe(x, .606, z, [[0, 0], [.015, 0], [.015, .022], [0, .024]], 12).slab(
      x + .06,
      .458,
      z - .035,
      x + .16,
      .47,
      z + .035,
      .005
    )
    geo.set(CERAMIC, [1.05, .9, .72], SMOOTH).blob(x + .11, .478, z, .036, .012, .023, 12, .04)
  }
  geo.back()
  geo.hit(0, .235, 0, width * 2, .47, .68)
  geo.hit(0, 1.65, 0, width * 2, .34, .36)
  site.surf([width * .5, .46, -side * .2])
  site.use('look', [x, .55, side * .3], { what: 'changing', label: "Somebody's clothes" })
  site.use('towel', [0, 1.84, 0])
}
