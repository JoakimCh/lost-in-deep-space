// The guard's side of the brig: the board of keys, the book everybody was written into, and the shelf with what they
// had in their pockets.
import { MATERIAL, BLANK, curve } from './geo.js'
import { PROPS } from './props.js'
import { alone } from './modern.js'
import { text } from './signs.js'
import { folded } from './bedding.js'
import { shoe } from './home.js'
import { body } from './shops.js'
import { TAU } from '../lib/numbers.js'

const { STEEL, CERAMIC, TIMBER, PAPER, FABRIC } = MATERIAL
const PAINTED = { rust: .28, grow: .1, variant: 4 }
const SMOOTH = { rust: 0, grow: .03, variant: 2 }
const WORN = { rust: .3, grow: .03 }
const CLEAN = { rust: 0, grow: .04 }
const SHEET = { rust: 0, grow: .03, variant: BLANK }
const CHROME = [1.45, 1.45, 1.42]
const BRASS = [1.4, 1.05, .5]

function key(geo, dice, x, y, z) { // on a ring with a brass disc: hangs from (x, y)
  geo.push().move(x, y, z).rotZ(dice.between(-.09, .09))
  geo.set(STEEL, CHROME, WORN).tube(
    Array.from({ length: 11 }, (_, i) => [Math.sin(i * TAU / 10) * .014, -.012 + Math.cos(i * TAU / 10) * .014, 0]),
    .0014,
    4
  )
  geo.push().move(.003, -.026, .002).rotZ(dice.between(-.12, .16))
  geo.tube(Array.from({ length: 9 }, (_, i) => [Math.sin(i * TAU / 8) * .011, -.01 + Math.cos(i * TAU / 8) * .011, 0]),
    .0025, 5).cyl([0, -.02, 0], [0, -.074, 0], .0032, .0032, 7).slab(.001, -.073, -.0016, .016, -.066, .0016, 0).slab(
      .001,
      -.062,
      -.0016,
      .012,
      -.055,
      .0016,
      0
    )
  geo.pop()
  geo.push().move(-.005, -.026, .006).rotZ(dice.between(-.3, 0))
  geo.set(STEEL, BRASS, WORN).cyl([0, -.016, 0], [0, -.016, .0018], .016, .016, 14)
  geo.pop()
  geo.pop()
}

Object.assign(PROPS, alone({
  warden(site) {
    const { geo, dice } = site
    const tint = dice.pick([[.42, .47, .42], [.5, .48, .4], [.38, .43, .48]])
    const wood = [.95, .72, .5]
    const clean = { rust: 0, grow: .06 }
    geo.solid = false
    { // the board: a shallow steel box, its door standing open
      const middleX = -.62
      const width = .36
      const BOTTOM = 1.28
      const height = 1.98
      geo.set(CERAMIC, tint.map(v => v * .7), PAINTED).slab(middleX - width, BOTTOM, .012, middleX + width, height,
        .026, 0)
      geo.set(CERAMIC, tint, PAINTED).slab(middleX - width, BOTTOM, .012, middleX + width, BOTTOM + .012, .1, .003)
        .slab(
          middleX - width,
          height - .012,
          .012,
          middleX + width,
          height,
          .1,
          .003
        ).slab(middleX - width, BOTTOM, .012, middleX - width + .012, height, .1, .003).slab(middleX + width - .012,
          BOTTOM, .012, middleX + width, height, .1, .003)
      for (let i = 0; i < 24; i++) {
        const x = middleX - .275 + (i % 6) * .11
        const y = height - .075 - Math.floor(i / 6) * .158
        text(geo, String(i + 1), x, y + .034, .0268, .024, [.8, .77, .66], { ink: 1, pad: .25 })
        geo.set(STEEL, CHROME, WORN).tube([[x, y, .026], [x, y - .003, .046], [x, y + .008, .05]], .0022, 5)
        if (dice.chance(.62)) key(geo, dice, x, y - .002, .044)
      }
      geo.push().move(middleX - width, 0, .1).rotY(-dice.between(1.75, 2.3))
      geo.set(CERAMIC, tint, PAINTED).slab(0, BOTTOM, 0, width * 2, height, .014, .004)
      geo.set(CERAMIC, tint.map(v => v * .8), PAINTED).slab(.05, BOTTOM + .05, -.002, width * 2 - .05, height - .05, 0,
        0)
      geo.set(STEEL, BRASS, WORN).cyl([width * 2 - .05, 1.63, .014], [width * 2 - .05, 1.63, .02], .014, .013, 12)
      geo.pop()
    }
    { // a desk to stand at, with a sloping lid and the book
      const middleX = -.62
      const width = .4
      geo.set(TIMBER, wood, clean)
      for (const side of [-1, 1]) {
        for (const z of [.06, .44]) {
          geo.slab(middleX + side * (width - .03) - .025, 0, z - .025, middleX + side * (width - .03) + .025, .95,
            z + .025, .004)
        }
      }
      geo.slab(middleX - width + .03, .22, .05, middleX + width - .03, .245, .45, .003).slab(middleX - width, .92, .02,
        middleX + width, 1.0, .05, .004)
      geo.quad([middleX - width, .93, .5], [middleX + width, .93, .5], [middleX + width, 1.06, .02], [middleX - width,
        1.06, .02], null, [0, 0, 0, .8, .5, .8, .5, 0])
      geo.quad([middleX - width, .8, .5], [middleX + width, .8, .5], [middleX + width, .93, .5], [middleX - width, .93,
        .5], [0, 0, 1], [0, 0, 0, .8, .13, .8, .13, 0])
      for (const side of [-1, 1]) {
        const x = middleX + side * width
        const cornerA = [x, .8, .5]
        const cornerB = [x, .8, .02]
        const cornerC = [x, 1.06, .02]
        const cornerD = [x, .93, .5]
        geo.quad(...(side > 0 ? [cornerA, cornerB, cornerC, cornerD] : [cornerB, cornerA, cornerD, cornerC]), [side, 0,
          0])
      }
      geo.slab(middleX - width, .925, .495, middleX + width, .955, .515, .003)
      const slope = Math.atan2(.13, .48)
      geo.push().move(middleX, .997, .262).rotX(slope)
      geo.set(CERAMIC, [.16, .08, .06], PAINTED).slab(-.24, 0, -.17, .24, .006, .17, .002)
      const vertexCount = geo.vertexCount
      geo.set(PAPER, [1, .95, .82], SHEET).sheet(18, 2, (u, v) => {
        const x = (u - .5) * .46
        const out = Math.abs(x) / .23
        return [x, .008 + .024 * Math.sqrt(Math.max(0, Math.min(1, out * 5))) * (1 - out * .45), .16 - v * .32]
      })
      // number, name, how long
      geo.set(CERAMIC, [.1, .11, .2], SMOOTH)
      for (const side of [-1, 1]) {
        for (let i = 0; i < (side < 0 ? 15 : 9); i++) {
          for (const [y, amount] of [[.035, dice.between(.03, .05)], [.095, dice.between(.05, .085)], [.19, .02]]) {
            const x0 = side < 0 ? -.225 + y : y - .005
            const z = -.13 + i * .0185
            const yAt = x => {
              const out = Math.abs(x) / .23
              return .0095 + .024 * Math.sqrt(Math.min(1, out * 5)) * (1 - out * .45)
            }
            geo.quad([x0, yAt(x0), z + .0012], [x0 + amount, yAt(x0 + amount), z + .0012], [x0 + amount,
              yAt(x0 + amount), z - .0012], [x0, yAt(x0), z - .0012], [0, 1, 0])
          }
        }
      }
      geo.set(CERAMIC, [.08, .08, .1], SMOOTH).cyl([.07, .034, .02], [.17, .032, -.07], .0045, .004, 8)
      geo.set(FABRIC, [.7, .66, .55], CLEAN).tube(
        curve([[.17, .032, -.07], [.27, .012, -.05], [.33, .006, -.14], [.36, .006, -.22]], 10),
        .0016,
        4
      )
      geo.pop()
    }
    { // pigeonholes: one to a cell
      const middleX = .55
      const halfWidth = .6
      const rise = .12
      const tall = 1.92
      const depth = .36
      const cols = 3
      const rows = 5
      const width = halfWidth * 2 / cols
      const height = (tall - rise) / rows
      geo.set(CERAMIC, tint.map(v => v * .6), PAINTED).slab(middleX - halfWidth, rise, .012, middleX + halfWidth, tall,
        .024, 0)
      geo.set(CERAMIC, tint, PAINTED)
      for (let i = 0; i <= cols; i++) {
        geo.slab(middleX - halfWidth + i * width - .009, 0, .012, middleX - halfWidth + i * width + .009, tall + .009,
          depth, .003)
      }
      for (let j = 0; j <= rows; j++) {
        geo.slab(middleX - halfWidth, rise + j * height - .009, .012, middleX + halfWidth, rise + j * height + .009,
          depth - .002, .003)
      }
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const x = middleX - halfWidth + (i + .5) * width
          const y = rise + j * height + .009
          const roll = dice.random()
          text(geo, String((rows - 1 - j) * cols + i + 1), x - width / 2 + .055, rise + (j + 1) * height, depth - .0012,
            .016, [.8, .77, .66], { ink: 1, pad: .3 })
          if (roll < .3) continue
          const tint = dice.pick([[.35, .3, .26], [.3, .36, .4], [.46, .4, .3], [.5, .25, .18]])
          const cloth = roll > .8 || roll < .55 && dice.chance(.7)
          if (cloth) folded(geo, dice, x - .03, y, .17, .27, .24, tint)
          if (roll > .55) {
            const tint = dice.pick([[.2, .15, .1], [.12, .12, .13], [.34, .22, .13]])
            for (const width of [-.05, .05]) {
              shoe(geo, x + (roll > .8 ? -.03 : .08) + width, y + (roll > .8 ? .105 : 0), .18, tint,
                dice.between(-.08, .08))
            }
          }
          // a paper bag with a label
          if (roll > .4 && roll < .55) {
            geo.push().move(x + .1, y, .28).rotY(dice.between(-.3, .3))
            geo.set(PAPER, [.86, .7, .48], SHEET)
            body(geo, 0, 0, 0, [[0, .05, .03, 0], [.05, .055, .034, 0], [.11, .05, .018, 0], [.13, .052, .003, 0], [
              .131,
              0,
              0,
              0
            ]], 14)
            geo.set(PAPER, [1, .96, .86], SHEET).slab(-.02, .035, .034, .02, .06, .0365, 0)
            geo.pop()
          }
        }
      }
    }
    site.front?.(.1, .56, 2, .75)
    geo.solid = true
    geo.hit(-.62, .5, .26, .8, 1.02, .5)
    geo.hit(-.62, 1.63, .06, .74, .72, .11)
    geo.hit(.55, .96, .18, 1.22, 1.93, .36)
    site.surf([.55, .14, .24])
    site.surf([-.62, .26, .25])
    site.use('look', [-.62, 1.1, .4], { what: 'warden', label: 'The book' })
    site.use('look', [.55, 1.2, .36], { what: 'pockets', label: 'Pigeonholes' })
  }
}))
