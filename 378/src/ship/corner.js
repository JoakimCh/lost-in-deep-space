// What stands in the corners of a small room whose walls are all doors: no wall there is long enough for ordinary
// furniture, and a washroom still needs its toilet.
import { MATERIAL, curve, BLANK } from './geo.js'
import { lavatory } from './lavatory.js'
import { pipe, rose } from './fittings.js'
import { basin } from './home.js'
import { carton } from './carton.js'

const { STEEL, CERAMIC, PAPER, TIMBER, RUBBER } = MATERIAL
const WORN = { rust: .25, grow: .05 }
const PAINTED = { rust: .2, grow: .15, variant: 4 }
const CHROME = [1.45, 1.45, 1.42]

const toilet = site => {
  const { geo, dice } = site
  lavatory(site, 0, dice.chance(.5))
  const was = geo.solid
  geo.solid = false
  for (let i = dice.whole(0, 2); i--;) {
    const x = -.1 + i * .13
    geo.set(PAPER, [1, .98, .92], { rust: 0, grow: .08, variant: BLANK }).cyl([x, .806, .125], [x, .903, .125], .05,
      .05, 18)
  }
  geo.solid = was
}

const washstand = site => {
  const { geo, dice } = site
  const was = geo.solid
  geo.solid = false
  basin(geo, 0, .86, [.92, .91, .86])
  geo.set(STEEL, CHROME, WORN).tube(curve([[0, .86, .08], [0, 1.02, .1], [0, 1.04, .2], [0, .98, .23]], 8), .013, 8)
  pipe(site, [[0, .72, .27], [0, .5, .27], [0, .5, -.04]], .022)
  rose(geo, 0, .5, .005, .05)
  site.part([0, .98, .23], 'tap')
  geo.set(CERAMIC, [.5, .5, .5], { rust: 0, grow: 0, variant: 6 }).slab(-.24, 1.2, .02, .24, 1.85, .035, .004)
  geo.set(STEEL, CHROME, WORN)
  for (const y of [1.19, 1.85]) geo.slab(-.255, y - .01, .015, .255, y + .01, .045, .004)
  for (const x of [-.25, .25]) geo.slab(x - .01, 1.19, .015, x + .01, 1.85, .045, .004)
  geo.set(CERAMIC, dice.pick([[.85, .75, .5], [.5, .7, .62], [.9, .88, .82]]), { rust: 0, grow: .05, variant: 2 }).slab(
    .27,
    .868,
    .1,
    .35,
    .89,
    .15,
    .008
  )
  geo.solid = was
  geo.hit(0, .5, .26, .9, .8, .5)
  site.use('look', [0, 1.55, .05], { what: 'mirror', label: 'The mirror', facing: [0, 0, 1], halfWidth: .24 })
}

const boxes = site => {
  const { geo, dice } = site
  const was = geo.solid
  geo.solid = false
  let y = 0
  for (let i = 0, count = dice.whole(2, 4); i < count; i++) {
    const width = dice.between(.42, .56) - i * .03
    const height = dice.between(.24, .36)
    const deep = dice.between(.36, .44) - i * .02
    geo.push().move(dice.between(-.03, .03), y, .27).rotY(dice.between(-.08, .08))
    carton(geo, dice, width, height, deep, i === 1 ? 'SPARES' : '')
    geo.pop()
    y += height
  }
  geo.solid = was
  geo.hit(0, y / 2, .27, .58, y, .46)
  if (y < 1.2) site.surf([0, y + .01, .27])
}

const mop = site => {
  const { geo, dice } = site
  const was = geo.solid
  const tint = dice.pick([[.3, .42, .5], [.62, .3, .16], [.5, .5, .46]])
  const tilt = dice.between(-.1, .1)
  geo.solid = false
  geo.set(CERAMIC, tint, PAINTED).lathe(0, 0, .28, [[0, .006], [.12, .006], [.13, .02], [.155, .27], [.165, .28], [.158,
    .285], [
    .148,
    .27
  ], [.124, .03], [0, .026]], 24)
  geo.set(STEEL, CHROME, WORN).tube(Array.from({ length: 9 }, (_, i) => {
    const angle = i / 8 * Math.PI
    return [Math.cos(angle) * .16, .27 - Math.sin(angle) * .1, .28 + Math.sin(angle) * .155]
  }), .004, 6)
  geo.set(TIMBER, [1, .72, .42], { rust: 0, grow: .05 }).cyl([tilt * .3, .1, .3], [tilt, 1.36, .025], .012, .012, 10)
  geo.set(RUBBER, [.5, .48, .42], { rust: 0, grow: .1 })
  for (let i = 0; i < 9; i++) {
    const angle = i / 9 * 6.283
    geo.tube([[tilt * .3, .17, .295], [tilt * .3 + Math.cos(angle) * .05, .1, .28 + Math.sin(angle) * .05], [
      tilt * .3 + Math.cos(angle) * .075,
      .035,
      .28 + Math.sin(angle) * .075
    ]], .012, 5)
  }
  geo.solid = was
  geo.hit(0, .15, .28, .33, .3, .33)
}

export const corners = type => type === 'washroom' ? [toilet, washstand, mop] : [boxes, mop, boxes]
