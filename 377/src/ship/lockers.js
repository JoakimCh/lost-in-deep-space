// Lockers: thin steel doors with louvres and a number, and behind them what somebody hung up at the end of a watch.
import { MATERIAL, BLANK, curve } from './geo.js'
import { PROPS, alone } from './props.js'
import { bones } from './lair.js'
import { garment, shoe } from './home.js'
import { boot } from './left.js'
import { spin } from './shared.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, PAPER, FABRIC } = MATERIAL
const { sin, cos, min, max, PI } = Math
const PAINTED = { rust: .34, grow: .13, variant: 4 }
const SMOOTH = { rust: 0, grow: .04, variant: 2 }
const WORN = { rust: .4, grow: .04 }
const CHROME = [1.35, 1.35, 1.32]
const CLOTH = [[.62, .36, .24], [.36, .48, .56], [.6, .52, .3], [.3, .36, .32], [.7, .66, .56], [.42, .2, .18]]

Object.assign(PROPS, alone({
  lockers(site) { // six in a row
    const { geo, dice: ownDice } = site
    const paint = site.tint2.map(v => v * .8)
    const inside = paint.map(v => v * .42)
    const number = ownDice.whole(1, 90)
    const startX = -1.35
    const fullWidth = .45
    let rat = 0
    geo.solid = false
    // a sloping top, so nobody leaves things there
    geo.set(CERAMIC, [.06, .06, .06], SMOOTH).slab(startX + .02, 0, .06, -startX - .02, .08, .47, 0)
    geo.set(CERAMIC, paint, PAINTED).slab(startX, .07, .04, -startX, .085, .5, .002).slab(startX, .085, .03, -startX, 2,
      .044, 0)
    {
      const z = [.03, .505]
      const y = [2.16, 2.0]
      geo.quad([startX, y[1], z[1]], [-startX, y[1], z[1]], [-startX, y[0], z[0]], [startX, y[0], z[0]], null)
      geo.both(side => {
        const angle = [side * -startX, y[1], z[1]]
        const halfDeep = [side * -startX, y[0], z[0]]
        const center = [side * -startX, y[1], z[0]]
        geo.quad(...(side > 0 ? [angle, center, halfDeep, halfDeep] : [center, angle, halfDeep, halfDeep]), [side, 0,
          0])
      })
    }
    geo.slab(startX, 1.985, .04, -startX, 2, .5, 0)
    geo.times(7,
      i =>
        geo.slab(startX + i * fullWidth - (i ? .008 : 0), .085, .04, startX + i * fullWidth + (i < 6 ? .008 : 0), 1.985,
          .5, .002))
    geo.times(6, i => {
      const x = startX + i * fullWidth + .02
      const breadth = .41
      const open = ownDice.chance(.3)
      const lean = ownDice.between(.5, 2)
      const take = ownDice.chance(.6)
      const dice = diceFor('locker', site.seed, ...geo.spot([x, 0, 0]))
      const jam = !open && dice.chance(.12)
      const was = geo.dice
      const picture = dice.random()
      const variant = dice.whole(8, 15)
      geo.dice = dice
      const id = site.part([x, .085, .5], 'door', () => {
        geo.push().move(x, .09, .5)
        if (open) geo.rotY(-lean)
        const fullHeight = 1.89
        // one sheet, its edges folded back
        geo.set(CERAMIC, paint, PAINTED).slab(0, 0, .004, breadth, fullHeight, .012, .002)
        for (const [x0, y0, x1, y1] of [[0, 0, breadth, .012], [0, fullHeight - .012, breadth, fullHeight], [0, 0, .012,
          fullHeight], [breadth - .012, 0, breadth, fullHeight]])
        {
          geo.slab(x0, y0, -.014, x1, y1, .005, 0)
        }
        // pressed louvres
        for (const y0 of [.16, 1.5]) {
          geo.times(5, index => {
            const y = y0 + index * .042
            geo.set(CERAMIC, [.02, .02, .02], SMOOTH).quad([.1, y, .0125], [.31, y, .0125], [.31, y + .014, .0125], [.1,
              y + .014, .0125], [0, 0, 1])
            geo.set(CERAMIC, paint, PAINTED).quad([.095, y + .004, .024], [.315, y + .004, .024], [.31, y + .026, .012],
              [.1, y + .026, .012], null).quad([.1, y + .02, .0122], [.31, y + .02, .0122], [.315, y + .004, .0238], [
                .095,
                y + .004,
                .0238
              ], null)
          })
        }
        geo.set(STEEL, CHROME, WORN).slab(.335, .92, .012, .385, 1.06, .016, .002).slab(.35, .945, .016, .37, 1.0, .036,
          .004)
        for (const y of [.2, .95, 1.7]) {
          geo.cyl([.002, y - .03, .012], [.002, y + .03, .012], .006, .006, 7)
        }
        geo.at(.2, 1.78, .0125, () => {
          geo.set(CERAMIC, [.85, .83, .74], SMOOTH).slab(-.036, -.022, 0, .036, .022, .002, 0)
          text(geo, String(number + i), 0, 0, .0026, .03, [.85, .83, .74], { ink: 1, pad: 0, grow: .05 })
        })
        if (jam) {
          geo.set(STEEL, [.75, .55, .38], { rust: 1 }).slab(.342, 1.045, .02, .378, 1.08, .036, .004).tube(
            curve([[.349, 1.078, .028], [.349, 1.11, .028], [.371, 1.11, .028], [.371, 1.078, .028]], 8),
            .0035,
            5
          )
        }
        if (picture < .45) {
          geo.set(PAPER, [1, .92, .78], { rust: 0, grow: .03, variant })
          geo.at(breadth / 2, 1.27, .0035, PI, () =>
            geo.rotZ((picture - .22) * .3).slab(-.085, -.12, 0, .085, .12, .0008, 0))
        } else if (picture < .7) {
          geo.set(PAPER, [1, .95, .8], { rust: 0, grow: .03, variant: BLANK }).slab(.1, 1.2, .0025, .24, 1.38, .0036, 0)
          geo.set(CERAMIC, [.1, .1, .16], SMOOTH)
          geo.times(7, index =>
            geo.slab(.115, 1.355 - index * .021, .002, .15 + ((index * 37) % 8) * .01, 1.358 - index * .021, .0025, 0))
        }
        geo.pop()
      }, { to: open ? lean : -1.75, open, jam, at: [x + .22, 1.05, .52], name: 'locker' })
      // inside: a shelf, a rail, and whatever was there when the door was last shut
      geo.set(CERAMIC, inside, PAINTED).slab(x - .01, 1.63, .05, x + breadth, 1.638, .47, 0)
      geo.set(STEEL, CHROME, WORN).cyl([x - .01, 1.585, .28], [x + breadth, 1.585, .28], .006, .006, 6)
      const count = dice.weighted({ 0: 2, 1: 4, 2: 3 })
      const wide = dice.between(0, .1)
      geo.times(count, index =>
        geo.at(x + .13 + wide + index * .11, 1.585, .28, () => {
          geo.basis([.95, 0, 0], [0, .92, 0], [0, 0, .74])
          garment(geo, dice, 0, 0, 0, dice.pick(CLOTH).map(v => v * dice.between(.9, 1.15)), dice.between(.72, .95))
        }))
      // a kit bag, laced up
      const roll = dice.random()
      const y = .087
      if (roll < .42) {
        const tint = dice.pick(CLOTH)
        geo.both(side =>
          shoe(geo, x + .2 + side * .065, y, .3 + dice.between(-.02, .02), tint, dice.between(-.12, .12))
        )
      } else if (roll < .62) {
        geo.at(0, y, 0, () => geo.both(side => boot(geo, x + .2 + side * .075, .25, .34, [.5, .52, .3], .95)))
      } else if (roll < .78) {
        geo.at(x + .2, y, .27, () => {
          geo.set(FABRIC, dice.pick(CLOTH), SMOOTH)
          geo.sheet(26, 12, (u, v) => {
            const angle = u * 6.2832
            const radius = sin(min(1, v * 1.12) * PI * .5 + .02) * (1 - max(0, v - .62) * 2.3)
            return [sin(angle) * .15 * (.75 + radius * .25 - v * .55 * v), v * .36 + .008 * sin(angle * 7) * v,
              cos(angle) * .13 * (.75 + radius * .25 - v * .55 * v)]
          })
          geo.tube(curve([[-.05, .33, .02], [-.09, .24, .12], [.03, .1, .15], [.06, .02, .13]], 10), .006, 5)
        })
      }
      // on the shelf: a cap, bottles, or bones. Behind a shut door it is left free, for a find
      const height = dice.random()
      if (!open) {
        site.stash([x + .2, 1.645, .3], id, jam)
      } else if (height < .3) {
        geo.at(x + .2, 1.638, .27, () => {
          geo.set(FABRIC, dice.pick(CLOTH), SMOOTH)
          spin(geo, 22, [[.098, 0], [.1, .05]])
          spin(geo, 22, [[.1, .05], [.06, .085]])
          spin(geo, 22, [[.06, .085], [.001, .09]])
          geo.sheet(14, 3, (u, v) => {
            const angle = (u - .5) * 2.1
            const radius = .096 + v * .055
            return [sin(angle) * radius, .008 - v * .014 * cos(angle), cos(angle) * radius]
          }).sheet(14, 3, (u, v) => {
            const angle = (.5 - u) * 2.1
            const radius = .096 + v * .055
            return [sin(angle) * radius, .006 - v * .014 * cos(angle), cos(angle) * radius]
          })
        })
      } else if (height < .62) {
        geo.times(3, index => {
          const radius = dice.between(.026, .042)
          const high = dice.between(.08, .2)
          geo.at(x + .08 + index * .12, 1.638, .3 + dice.between(-.06, .06), () => {
            geo.set(CERAMIC, dice.pick([[.7, .2, .14], [.25, .4, .45], [.82, .76, .6], [.3, .34, .22]]), SMOOTH)
            spin(geo, 16, [[radius, 0], [radius, high]])
            geo.set(CERAMIC, [.12, .12, .12], SMOOTH)
            spin(geo, 14, [[radius, high], [radius * .8, high + .012]])
            spin(geo, 14, [[radius * .8, high + .012], [.001, high + .012]])
          })
        })
      } else if (height > .93 && !rat) {
        rat = 1
        bones(geo.push().move(x + .2, 1.64, .28), dice, false)
        geo.pop()
      }
      geo.dice = was
      if (open && take) site.surf([x + .2, .12, .3])
    })
    geo.solid = true
    geo.hit(0, 1, .25, 2.7, 2, .5)
  }
}))
