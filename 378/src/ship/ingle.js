// The living room nobody listed: an electric fire behind a proper mantelpiece, the chairs drawn up to it, and a radio
// on the chest of drawers.
import { MATERIAL, curve, plank } from './geo.js'
import { cushion } from './cushion.js'
import { CLOCKS } from './clocks.js'
import { openbook } from './reading.js'
import { diceFor } from '../lib/chance.js'
import { TAU } from '../lib/numbers.js'

const { STEEL, TIMBER, CERAMIC, FABRIC, GLOW, LAMP } = MATERIAL
const SPOTLESS = { rust: 0, grow: .05 }
const SMOOTH = { rust: 0, grow: .06, variant: 2 }
const PAINTED = { rust: .1, grow: .12, variant: 4 }
const WORN = { rust: .15, grow: .03 }
const LIT = { rust: 0, grow: 0, variant: 1 }
const BRASS = [1.4, 1.0, .5]
const IRON = [.14, .14, .15]
const CLEAN = { rust: 0, grow: .08 }

export function fireplace(site) {
  site.geo.loose(diceFor('fireplace', site.seed), (geo, dice) => { // back at z = 0
    const wood = dice.pick([[1.15, .72, .42], [.75, .44, .27], [1.3, .95, .62]])
    const glaze = dice.pick([[.12, .34, .26], [.42, .12, .08], [.14, .26, .42]])
    const on = site.lampState(.92) ? 1 : 0
    const depth = .34
    const wide = .37
    const farY = .64
    // the wooden front: two posts, a frieze, the shelf
    geo.set(TIMBER, wood, SPOTLESS)
    for (const side of [-1, 1]) {
      geo.slab(side * .69 - .12, 0, 0, side * .69 + .12, 1.02, depth, .006).slab(side * .69 - .135, 0, 0,
        side * .69 + .135, .14, depth + .02, .008).slab(side * .69 - .075, .22, depth - .01, side * .69 + .075, .8,
          depth + .012, .008).slab(side * .69 - .135, .84, 0, side * .69 + .135, .87, depth + .025, .008)
    }
    geo.slab(-.58, .84, 0, .58, 1.02, depth - .02, .003).slab(-.42, .885, depth - .03, .42, .98, depth - .006, .008)
      .slab(-.86, 1.02, 0, .86, 1.05, depth + .05, .01).slab(-.93, 1.05, 0, .93, 1.09, depth + .1, .012)
    // glazed tiles round the opening, on dark mortar
    const THICK = .096
    const z = depth - .055
    geo.set(CERAMIC, [.1, .09, .08], PAINTED).slab(-.58, 0, .02, -wide, .845, z, 0).slab(wide, 0, .02, .58, .845, z, 0)
      .slab(-wide, farY, .02, wide, .845, z, 0)
    for (let j = 0; j < 9; j++) {
      for (let i = 0; i < 12; i++) {
        const x = -.576 + i * THICK
        const y = .002 + j * .0935
        if (x + THICK > -wide + .001 && x < wide - .001 && y + .02 < farY) continue
        geo.set(CERAMIC, glaze.map(v => v * dice.between(.75, 1.25)), SMOOTH).quad([x + .003, y + .003, z + .002], [
          x + THICK - .003,
          y + .003,
          z + .002
        ], [x + THICK - .003, y + .0905, z + .002], [x + .003, y + .0905, z + .002], [0, 0, 1])
      }
    }
    // inside: brick, sooted by a painter
    const side = (corner1, corner2, corner3, corner4, normal) => {
      const vertexCount = geo.vertexCount
      geo.set(CERAMIC, [1, 1, 1], PAINTED).quad(corner1, corner2, corner3, corner4, normal, [0, 0, 1, 0, 1, 1, 0, 1])
      geo.paint(vertexCount, (u, v) => [.2, .08, .05].map(angle => angle * (1 - v * .8)))
    }
    const BEVEL = .03
    for (let j = 0; j < 9; j++) {
      for (let i = -1; i < 4; i++) {
        const width = .2
        const x0 = Math.max(-wide, -wide + (i + (j & 1) * .5) * width + .004)
        const x1 = Math.min(wide, -wide + (i + 1 + (j & 1) * .5) * width - .004)
        const y0 = j * .072 + .003
        const y1 = Math.min(farY, y0 + .064)
        if (x1 - x0 < .02) continue
        const shade = dice.between(.7, 1.2) * (1 - j * .09)
        geo.set(CERAMIC, [.24 * shade, .1 * shade, .06 * shade], PAINTED).quad([x0, y0, BEVEL + .002], [x1, y0,
          BEVEL + .002], [x1, y1, BEVEL + .002], [x0, y1, BEVEL + .002], [0, 0, 1])
      }
    }
    geo.set(CERAMIC, [.05, .045, .04], PAINTED).quad([-wide, 0, BEVEL], [wide, 0, BEVEL], [wide, farY, BEVEL], [-wide,
      farY, BEVEL], [0, 0, 1])
    side([-wide, 0, z], [-wide, 0, BEVEL], [-wide, farY, BEVEL], [-wide, farY, z], [1, 0, 0])
    side([wide, 0, BEVEL], [wide, 0, z], [wide, farY, z], [wide, farY, BEVEL], [-1, 0, 0])
    geo.set(CERAMIC, [.03, .03, .03], PAINTED).quad([-wide, farY, BEVEL], [wide, farY, BEVEL], [wide, farY, z], [-wide,
      farY, z], [0, -1, 0])
    geo.set(CERAMIC, [.23, .24, .25], PAINTED).slab(-.86, 0, .02, .86, .035, .8, .008) // the hearthstone
    // the fire: a glowing bed under logs that were cast, not grown
    geo.set(STEEL, IRON, WORN)
    for (let i = 0; i < 9; i++) {
      const x = -.28 + i * .07
      geo.tube(curve([[x, .12, .07], [x, .11, .2], [x, .13, .27], [x, .22, .285]], 7), .006, 6)
    }
    geo.cyl([-.3, .15, .28], [.3, .15, .28], .007, .007, 7).cyl([-.3, .21, .286], [.3, .21, .286], .008, .008, 7)
    for (const side of [-1, 1]) {
      geo.cyl([side * .3, .035, .27], [side * .3, .3, .285], .011, .008, 9).blob(side * .3, .315, .285, .017, .02, .017,
        10, 0)
        .cyl([side * .3, .035, .08], [side * .3, .13, .08], .009, .009, 7)
    }
    {
      const firstVertex = geo.vertexCount
      geo.set(on ? GLOW : CERAMIC, [1, 1, 1], on ? LIT : PAINTED).sheet(26, 10,
        (u,
          v) => [-.3 + u * .6, .13 + .035 * Math.sin(u * 3.14) + .012 * Math.sin(u * 41) * Math.sin(v * 23),
          .26 - v * .2])
      geo.paint(firstVertex, (u, v) => {
        const glow = .5 + .5 * Math.sin(u * 37 + 2) * Math.sin(v * 19 + 1)
        return on ? [.16 + .5 * glow * glow, .025 + .15 * glow * glow * glow, .008] : [.1 + .05 * glow, .08, .07]
      })
    }
    const log = (from, end, angle) => {
      const dir = [end[0] - from[0], end[1] - from[1], end[2] - from[2]]
      const distance = Math.hypot(...dir)
      const yaw = Math.atan2(-dir[2], dir[0])
      const tilt = Math.asin(dir[1] / distance)
      const phase = dice.between(0, 6)
      geo.push().move(...from).rotY(yaw).rotZ(tilt)
      const firstVertex = geo.vertexCount
      geo.set(CERAMIC, [1, 1, 1], PAINTED).sheet(18, 10, (u, v) => {
        const width = -u * TAU
        const radius = angle * (1 + .07 * Math.sin(width * 3 + phase) + .05 * Math.sin(width * 5 + v * 6 + phase))
        return [v * distance, Math.sin(width) * radius, Math.cos(width) * radius]
      })
      geo.paint(firstVertex, (u, v) => {
        const under = Math.max(0, -Math.sin(-u * TAU))
        const glow = .7 + .3 * Math.sin(u * 60) * Math.sin(v * 9 + phase)
        return on
          ? [.075 * glow + .22 * under, .042 * glow + .03 * under, .026 * glow]
          : [.09 * glow, .055 * glow, .035 * glow]
      })
      for (const end of [0, 1]) {
        geo.set(CERAMIC, [.24, .15, .08], PAINTED).cyl([end * distance + (end ? 0 : -.001), 0, 0], [
          end * distance + (end ? .001 : 0),
          0,
          0
        ], angle * .97, angle * .97, 16)
      }
      geo.pop()
    }
    log([-.27, .2, .15], [.24, .2, .2], .045)
    log([-.2, .21, .23], [.27, .215, .11], .038)
    log([-.1, .285, .12], [.17, .29, .23], .042)
    if (on) site.lamp([0, .34, .5], [.95, .33, .09], 60, 6)
    // brass rail round the stone, irons for a fire that needs none, and the flex that gives it away
    geo.set(STEEL, BRASS, WORN).tube(
      curve([[-.8, .16, .3], [-.8, .16, .7], [-.74, .16, .76], [.74, .16, .76], [.8, .16, .7], [.8, .16, .3]], 25),
      .011,
      8
    )
    for (const [x, index] of [[-.8, .34], [.8, .34], [-.77, .73], [.77, .73], [0, .76]]) {
      geo.lathe(x, .035, index, [[.022, 0], [.012, .015], [.008, .06], [.012, .1], [.008, .125]], 12)
    }
    {
      const x = dice.chance(.5) ? 1.06 : -1.06
      geo.lathe(x, 0, .2, [[0, 0], [.09, 0], [.085, .015], [.02, .03], [.01, .05], [.01, .6], [.02, .62], [0, .65]], 18)
        .cyl([x - .07, .55, .2], [x + .07, .55, .2], .006, .006, 7)
      geo.set(STEEL, IRON, WORN)
      geo.cyl([x - .065, .1, .21], [x - .065, .57, .21], .006, .006, 7).cyl([x + .065, .16, .21], [x + .065, .57, .21],
        .006, .006, 7).slab(x + .03, .06, .205, x + .1, .17, .215, .004)
      geo.set(STEEL, BRASS, WORN)
      for (const side of [-1, 1]) geo.blob(x + side * .065, .59, .21, .012, .026, .012, 10, 0)
      geo.hit(x, .32, .2, .2, .64, .18)
      const width = -Math.sign(x)
      geo.set(CERAMIC, [.12, .09, .07], SMOOTH).tube(
        curve([[width * .36, .045, .1], [width * .6, .042, .82], [width * .95, .008, .5], [width * 1.02, .006, .12], [
          width * 1.05,
          .1,
          .035
        ], [width * 1.05, .24, .03]], 21),
        .0045,
        6
      )
      geo.set(CERAMIC, [.85, .82, .72], SMOOTH).slab(width * 1.05 - .045, .22, 0, width * 1.05 + .045, .31, .012, .004)
        .slab(
          width * 1.05 - .02,
          .235,
          .012,
          width * 1.05 + .02,
          .28,
          .04,
          .006
        )
    }
    // on the shelf: a clock, two candlesticks, somebody in a frame. Over it a painting (a mirror here cost a
    // millisecond and showed next to nothing)
    {
      const height = dice.whole(1, 12)
      const minute = dice.whole(0, 59)
      geo.set(TIMBER, wood.map(v => v * .7), SPOTLESS).slab(-.17, 1.09, .13, .17, 1.12, .27, .006).slab(-.125, 1.12,
        .15, .125, 1.24, .25, .01).cyl([0, 1.235, .15], [0, 1.235, .25], .125, .125, 30)
      geo.push().move(0, 0, .249)
      CLOCKS.small[4]({ ...site, geo }, dice, 0, 1.23, height, minute)
      geo.pop()
    }
    for (const side of [-1, 1]) {
      geo.set(STEEL, BRASS, WORN).lathe(side * .4, 1.09, .2, [[0, 0], [.05, 0], [.048, .01], [.014, .025], [.009, .06],
        [.016, .08], [.009, .1], [.009, .15], [.022, .165], [.022, .172], [0, .172]], 18)
      geo.set(CERAMIC, [1.05, .98, .78], SMOOTH).cyl([side * .4, 1.25, .2], [side * .4, 1.25 + dice.between(.05, .16),
        .2], .011, .0105, 12)
    }
    {
      const x = dice.chance(.5) ? .66 : -.66
      geo.push().move(x, 1.09, .2).rotY(-x * .4).rotX(-.17)
      geo.set(STEEL, BRASS, WORN).slab(-.075, 0, -.006, .075, .2, .006, .003)
      geo.set(CERAMIC, [.72, .66, .54], SMOOTH).slab(-.062, .013, .006, .062, .187, .008, 0)
      geo.set(CERAMIC, [.2, .16, .13], SMOOTH)
      for (const [x, width, height] of [[-.022, .02, .1], [.02, .022, .115], [.002, .013, .06]]) {
        geo.slab(x - width, .02, .0082, x + width, .02 + height * .72, .009, 0).cyl([x, .02 + height * .86, .0082], [x,
          .02 + height * .86, .0092], width * .62, width * .62, 14)
      }
      geo.pop()
      geo.set(CERAMIC, glaze.map(v => v * 1.7), SMOOTH).lathe(-x, 1.09, .19, [[0, 0], [.03, 0], [.05, .05], [.045, .1],
        [.018, .15], [.024, .17], [.02, .17], [0, .02]], 20)
    }
    if (site.height > 2.7) {
      const y0 = 1.42
      const y1 = 2.12
      const width = .62
      geo.set(TIMBER, wood.map(v => v * .8), SPOTLESS).slab(-width - .06, y0 - .06, 0, width + .06, y0, .04, .01).slab(
        -width - .06,
        y1,
        0,
        width + .06,
        y1 + .06,
        .04,
        .01
      ).slab(-width - .06, y0, 0, -width, y1, .04, .01).slab(width, y0, 0, width + .06, y1, .04, .01)
      {
        const firstVertex = geo.vertexCount
        const phase = dice.between(0, 6)
        const sun = dice.between(-.6, .6)
        const horizon = .46
        geo.set(CERAMIC, [1, 1, 1], { rust: 0, grow: .04, variant: 4 }).sheet(44, 30,
          (u, v) => [-width + u * width * 2, y0 + v * (y1 - y0), .02])
        geo.paint(firstVertex, (u, v) => {
          const x = u * 2 - 1
          const distance = Math.hypot((x - sun) * 1.6, (v - .66) * 1.3)
          const dab = .06 * Math.sin(u * 61 + v * 23 + phase) * Math.sin(v * 71 - u * 17)
          const glow = Math.exp(-distance * distance * 9)
          if (v > horizon) {
            const height = (v - horizon) / (1 - horizon)
            const clouds = Math.max(0, Math.sin(v * 26 + Math.sin(u * 5 + phase) * 1.6)) * .16
            return [.5 - .28 * height + .4 * glow + clouds + dab, .42 - .14 * height + .24 * glow + clouds * .9 + dab,
              .36 + .04 * height + .06 * glow + clouds * .8 + dab]
          }
          const depth = v / horizon
          const wave = .5 + .5 * Math.sin(v * 95 / (.5 + depth) + Math.sin(u * 9 + phase) * 2.2)
          const way = Math.exp(-(((x - sun) / (.12 + .3 * (1 - depth))) ** 2))
          return [.05 + .08 * depth + .1 * wave * (1 - depth) + .42 * way * wave,
            .13 + .09 * depth + .12 * wave * (1 - depth) + .26 * way * wave,
            .17 + .09 * depth + .1 * wave * (1 - depth) + .08 * way * wave]
        })
        // the sea, by somebody who had only heard about it
        const beamX = -sun * .55 * width
        const by = y0 + (y1 - y0) * .4
        const tri = (...corners) => geo.quad(corners[0], corners[1], corners[2], corners[2], [0, 0, 1])
        geo.set(CERAMIC, [.09, .06, .05], SMOOTH).quad([beamX - .06, by, .022], [beamX + .055, by, .022], [beamX + .075,
          by + .022, .022], [beamX - .075, by + .02, .022], [0, 0, 1])
        geo.set(CERAMIC, [.72, .56, .4], SMOOTH)
        tri([beamX + .004, by + .03, .022], [beamX + .062, by + .032, .022], [beamX + .004, by + .16, .022])
        geo.set(CERAMIC, [.6, .46, .34], SMOOTH)
        tri([beamX - .05, by + .03, .022], [beamX - .004, by + .03, .022], [beamX - .004, by + .135, .022])
      }
      geo.hit(0, (y0 + y1) / 2, .02, width * 2 + .12, y1 - y0 + .12, .04)
    }
    geo.hit(0, .55, .2, 1.8, 1.09, .4)
    site.surf([.27, 1.095, .3])
    if (site.height > 2.7) site.use('look', [0, 1.77, .06], { what: 'seapiece', label: 'A painting' })
    site.use('look', [0, .5, .35], { what: on ? 'fire' : 'fireout', label: 'The fire' })
  }, site)
}

// four drawers that open, and the radio
export function dresser(site) {
  site.geo.loose(diceFor('fireplace drawers', site.seed), (geo, dice) => {
    const shade = dice.pick([[1.2, .76, .48], [.8, .48, .3], [1.35, 1, .66]])
    const width = .5
    const depth = .46
    const height = .84
    geo.set(TIMBER, shade, SPOTLESS).slab(-width, .12, .015, -width + .025, height, depth, .003).slab(width - .025, .12,
      .015, width, height, depth, .003).slab(-width, .12, .015, width, .145, depth, .003).slab(-width, .12, .015, width,
        height, .03, 0).slab(-width - .025, height, .01, width + .025, height + .025, depth + .035, .008)
    for (const side of [-1, 1]) {
      for (const z of [.06, depth - .05]) {
        geo.lathe(side * (width - .06), 0, z, [[.014, 0], [.026, .03], [.018, .06], [.03, .1], [.03, .12]], 12)
      }
    }
    const row = (x0, x1, y0, y1) => {
      const x = (x0 + x1) / 2
      const width = (x1 - x0) / 2 - .003
      const lay = dice.chance(.14) ? dice.between(.05, .16) : 0
      const z = depth + lay
      const tint = plank(dice, shade, .88, 1.08)
      const id = site.part([x, (y0 + y1) / 2, z], 'slide', () => {
        geo.push().move(x, y0, z)
        geo.set(TIMBER, tint, SPOTLESS).slab(-width, .003, -.004, width, y1 - y0 - .003, .016, .004).slab(-width + .01,
          .012, -.4, width - .01, .02, 0, 0).slab(-width + .01, .012, -.4, -width + .02, y1 - y0 - .03, 0, 0).slab(
            width - .02,
            .012,
            -.4,
            width - .01,
            y1 - y0 - .03,
            0,
            0
          ).slab(-width + .01, .012, -.4, width - .01, y1 - y0 - .03, -.392, 0)
        geo.set(STEEL, BRASS, WORN)
        for (const knobX of width > .3 ? [-.24, .24] : [0]) {
          geo.push().move(knobX, (y1 - y0) / 2, .016).rotX(Math.PI / 2).lathe(0, 0, 0, [[.008, 0], [.008, .012], [.019,
            .02], [.016, .031], [0, .033]], 14).pop()
        }
        geo.pop()
      }, { slide: [0, 0, .27], name: 'drawer' })
      site.stash([x, y0 + .04, z - .12], id)
    }
    row(-width + .025, 0, .66, height)
    row(0, width - .025, .66, height)
    row(-width + .025, width - .025, .41, .66)
    row(-width + .025, width - .025, .145, .41)
    const y = height + .025
    geo.set(TIMBER, shade.map(v => v * .75), SPOTLESS).slab(-.36, y + .012, .1, .2, y + .33, .34, .04)
    geo.set(CERAMIC, [.07, .06, .05], SMOOTH)
    for (const x of [-.3, .14]) geo.cyl([x, y, .22], [x, y + .013, .22], .02, .02, 10)
    geo.set(FABRIC, [.8, .68, .46], SPOTLESS).slab(-.325, y + .05, .338, -.07, y + .295, .344, .004)
    geo.set(TIMBER, shade.map(v => v * .75), SPOTLESS)
    for (let i = 1; i < 5; i++) {
      geo.slab(-.325 + i * .051 - .004, y + .05, .342, -.325 + i * .051 + .004, y + .295, .35, .002)
    }
    geo.set(GLOW, [.8, .46, .14], LIT).slab(-.045, y + .2, .338, .17, y + .285, .343, 0)
    geo.set(CERAMIC, [.12, .07, .04], SMOOTH)
    for (let i = 0; i < 9; i++) {
      geo.slab(-.03 + i * .022, y + .225, .3432, -.0285 + i * .022, y + (i % 3 ? .245 : .26), .3436, 0)
    }
    geo.set(CERAMIC, [.7, .08, .04], SMOOTH).slab(.085, y + .203, .3434, .088, y + .282, .3442, 0)
    for (const x of [0, .125]) {
      geo.set(CERAMIC, [.85, .78, .6], SMOOTH).push().move(x, y + .11, .34).rotX(Math.PI / 2).lathe(0, 0, 0, [[.036, 0],
        [
          .034,
          .02
        ], [.028, .026], [0, .026]], 20).pop()
    }
    {
      const tint = dice.pick([[.75, .3, .2], [.3, .5, .55], [.88, .82, .68]])
      geo.set(CERAMIC, tint, SMOOTH).lathe(.36, y, .2, [[0, 0], [.035, 0], [.055, .06], [.04, .13], [.022, .17], [.03,
        .2], [
        .026,
        .2
      ], [.018, .17], [0, .03]], 20)
      geo.set(TIMBER, [.4, .28, .16], SPOTLESS)
      for (let i = 0; i < 5; i++) {
        const halfWide = dice.between(0, 6)
        const width = dice.between(.05, .12)
        const length = dice.between(.18, .32)
        geo.tube(
          curve([[.36, y + .1, .2], [.36 + Math.cos(halfWide) * width * .4, y + .2 + length * .5,
            .2 + Math.sin(halfWide) * width * .3], [
            .36 + Math.cos(halfWide) * width,
            y + .2 + length,
            .2 + Math.sin(halfWide) * width * .5
          ]], 6),
          .0022,
          5
        )
        geo.set(FABRIC, [.75, .62, .4], SPOTLESS).blob(.36 + Math.cos(halfWide) * width, y + .205 + length,
          .2 + Math.sin(halfWide) * width * .5, .01, .026, .01, 8, 0)
        geo.set(TIMBER, [.4, .28, .16], SPOTLESS)
      }
    }
    geo.hit(0, .44, depth / 2, 1.05, .88, depth + .03)
    geo.hit(-.08, 1.03, .22, .58, .34, .26)
    site.use('radio', [-.08, 1.05, .36])
    site.surf([.42, y + .003, .38])
  }, site)
}

// Drawn in the frame of the fireside: its middle at the origin, the fire towards +z. sofa and book lamp come from
// outside
export function fireside(site, sofa) {
  site.geo.loose(diceFor('fireplace things', site.seed), (geo, dice) => {
    // a fringe
    const wood = dice.pick([[1.2, .8, .5], [.8, .5, .32]])
    const warm = [1, .66, .34]
    geo.set(FABRIC, [.5, .12, .08], SPOTLESS).slab(-1.5, 0, -1.1, 1.5, .014, 1.1, .004)
    geo.set(FABRIC, [.75, .5, .2], SPOTLESS).slab(-1.32, .012, -.92, 1.32, .017, .92, .002)
    geo.set(FABRIC, [.45, .1, .08], SPOTLESS).slab(-1.18, .015, -.78, 1.18, .02, .78, .002)
    geo.set(FABRIC, [.8, .68, .45], SPOTLESS)
    for (const side of [-1, 1]) {
      for (let i = 0; i < 40; i++) {
        const z = -1.08 + i * .0554
        geo.quad([side * 1.5, .008, z], [side * 1.5, .008, z + .018], [side * (1.56 + .012 * Math.sin(i * 2.3)), .004,
          z + .016], [
          side * (1.56 + .012 * Math.sin(i * 2.3)),
          .004,
          z + .002
        ], [0, 1, 0])
      }
    }
    geo.push().move(-.35, 0, -1.8)
    geo.solid = true
    sofa()
    geo.solid = false
    geo.pop()
    // the low table: rounded ends, a shelf for magazines
    {
      const x = -.35
      const z = -.1
      const top = (y0, y1, halfWide, halfDeep, wood) => {
        geo.set(TIMBER, wood, SPOTLESS)
        const placeAt = u => {
          const angle = u * TAU
          const squareness = 4
          const scale = (Math.abs(Math.cos(angle)) ** squareness + Math.abs(Math.sin(angle)) ** squareness) **
            (-1 / squareness)
          return [Math.cos(angle) * scale, Math.sin(angle) * scale]
        }
        geo.sheet(48, 3, (u, v) => {
          const [hereX, hereZ] = placeAt(u)
          return [x + hereX * halfWide * v, y1, z + hereZ * halfDeep * v]
        }).sheet(48, 2, (u, v) => {
          const [hereX, hereZ] = placeAt(u)
          return [x + hereX * halfWide * (1 - v * .02), y0 + (y1 - y0) * (1 - v), z + hereZ * halfDeep * (1 - v * .02)]
        })
      }
      top(.395, .425, .6, .33, wood)
      top(.17, .185, .5, .24, wood.map(v => v * .85))
      geo.set(TIMBER, wood.map(v => v * .9), SPOTLESS)
      for (const leftRight of [-1, 1]) {
        for (const side of [-1, 1]) {
          geo.cyl([x + leftRight * .5, 0, z + side * .25], [x + leftRight * .45, .4, z + side * .2], .014, .022, 12)
        }
      }
      for (let i = 0; i < 3; i++) {
        geo.push().move(x + .18 + i * .012, .186 + i * .008, z).rotY(dice.between(-.25, .25))
        geo.set(CERAMIC, dice.pick([[.7, .2, .14], [.2, .4, .5], [.85, .7, .35], [.8, .78, .7]]), SMOOTH).slab(-.1, 0,
          -.14, .1, .007, .14, .001)
        geo.pop()
      }
      geo.set(CERAMIC, [.85, .35, .2], SMOOTH).lathe(x - .33, .425, z + .06, [[0, .004], [.034, .003], [.04, .09], [
        .037,
        .092
      ], [.034, .014], [0, .012]], 18)
      geo.push().move(x + .08, .426, z + .02).rotY(Math.PI + dice.between(-.3, .3))
      openbook(geo, dice)
      geo.pop()
      geo.hit(x, .21, z, 1.16, .43, .62)
      site.surf([x + .42, .43, z - .1])
    }
    // standing lamp
    {
      const x = 1.18
      const z = -1.15
      geo.set(STEEL, BRASS, WORN).lathe(x, 0, z, [[0, 0], [.15, 0], [.15, .012], [.05, .03], [.014, .05], [.012, 1.46],
        [0, 1.46]], 24)
      geo.set(LAMP, [1, .72, .4], { variant: 1 }).lathe(x, 1.42, z, [[.23, 0], [.15, .28]], 28)
      site.lamp([x, 1.45, z], warm, 1, 8)
      geo.hit(x, .85, z, .16, 1.7, .16)
    }
    // a chair of one's own, turned half to the fire
    const cloth = dice.pick([[.26, .36, .27], [.5, .2, .14], [.3, .32, .44], [.62, .46, .24]])
    const dark = cloth.map(v => v * .55)
    const at = (x, y, z, draw) => {
      geo.push().move(x, y, z)
      draw()
      geo.pop()
    }
    geo.push().move(1.28, 0, -.2).rotY(-.62)
    geo.set(TIMBER, wood.map(v => v * .7), SPOTLESS)
    for (const x of [-.27, .27]) {
      for (const z of [-.24, .27]) geo.cyl([x * 1.04, 0, z * 1.05], [x, .16, z], .014, .024, 12)
    }
    geo.set(FABRIC, cloth.map(v => v * .85), CLEAN).slab(-.35, .15, -.31, .35, .32, .32, .03)
    geo.set(FABRIC, cloth, CLEAN)
    at(0, .31, .03, () => cushion(geo, dice, .52, .16, .58, { sag: .05, crown: .03, piping: dark }))
    geo.set(FABRIC, cloth, CLEAN)
    for (const side of [-1, 1]) {
      at(side * .335, .15, .02, () =>
        cushion(geo, dice, .15, .43, .66, { round: .065, sag: .01, crown: 0, stepsU: 10, stepsV: 14 }))
      at(side * .35, .5, -.17, () => {
        geo.rotZ(side * .05).rotY(-side * .2)
        cushion(geo, dice, .1, .56, .27, { round: .045, sag: 0, crown: 0, stepsU: 10, stepsV: 12 })
      })
    }
    // and its back
    at(0, .72, -.33, () => {
      geo.rotX(Math.PI / 2 - .17)
      cushion(geo, dice, .62, .17, .82, { sag: .025, crown: .045, piping: dark, stepsV: 16 })
    })
    geo.set(FABRIC, cloth.map(v => v * .8), CLEAN)
    at(0, .72, -.24, () => {
      geo.rotX(-Math.PI / 2 - .17)
      cushion(geo, dice, .6, .13, .8, { round: .03, sag: 0, crown: 0 })
    })
    geo.hit(0, .3, 0, .78, .6, .68)
    geo.hit(0, .75, -.3, .7, .9, .16)
    site.use('seat', [0, .5, .05], { what: 'fireside',
      facing: geo.point([0, 0, 1]).map((v, i) => v - geo.point([0, 0, 0])[i]) })
    geo.pop()
    // the basket beside it, and what was to become a scarf
    geo.push().move(1.62, 0, .42)
    geo.set(TIMBER, [1.15, .82, .46], SPOTLESS)
    for (let i = 0; i < 6; i++) {
      const y = .012 + i * .026
      const radius = .125 + i * .007
      geo.tube(
        Array.from({ length: 25 },
          (_,
            innerI) => [Math.cos(innerI * TAU / 24) * radius, y + .004 * Math.sin(innerI * Math.PI + i * 3),
            Math.sin(innerI * TAU / 24) * radius]),
        .013,
        6
      )
    }
    geo.cyl([0, 0, 0], [0, .012, 0], .125, .125, 20)
    const wool = [dice.pick([[.7, .16, .1], [.2, .38, .55]]), dice.pick([[.9, .78, .5], [.35, .5, .3]]), [.85, .82,
      .74]]
    ;[[-.05, .1, .03], [.055, .1, .045], [.01, .115, -.06]].forEach((phase, i) => {
      geo.set(FABRIC, wool[i], CLEAN).blob(...phase, .058, .055, .058, 16, .02)
      geo.set(FABRIC, wool[i].map(v => v * .7), CLEAN)
      for (let index = 0; index < 4; index++) {
        const halfWide = dice.between(0, 3)
        const lean = dice.between(-.6, .6)
        geo.tube(Array.from({ length: 13 }, (_, i) => {
          const angle = i * TAU / 12
          const u = [Math.cos(angle), Math.sin(angle) * Math.cos(lean), Math.sin(angle) * Math.sin(lean)]
          return [phase[0] + (u[0] * Math.cos(halfWide) - u[2] * Math.sin(halfWide)) * .0585, phase[1] + u[1] * .0555,
            phase[2] + (u[0] * Math.sin(halfWide) + u[2] * Math.cos(halfWide)) * .0585]
        }), .0018, 4)
      }
    })
    geo.set(CERAMIC, [.85, .8, .68], SMOOTH)
    for (const side of [-1, 1]) {
      geo.cyl([side * .03, .1, 0], [side * .12, .33, -.05], .0028, .0028, 6).blob(side * .12, .335, -.05, .007, .007,
        .007, 8, 0)
    }
    {
      const firstVertex = geo.vertexCount
      geo.set(FABRIC, wool[0], CLEAN).sheet(8, 16, (u, v) => {
        const angle = v * 1.5
        return [.06 + angle * .12 + .01 * Math.sin(v * 9),
          angle < .55 ? .15 + .05 * Math.sin(angle / .55 * Math.PI) : Math.max(.006, .15 - (angle - .55) * .34),
          .06 - u * .13 + .006 * Math.sin(v * 14)]
      })
      geo.weave(firstVertex, .8, 1.6)
    }
    geo.pop()
    geo.hit(1.62, .1, .42, .32, .2, .32)
    site.use('look', [1.62, .25, .42], { what: 'knitting', label: 'Knitting' })
  }, site)
}
