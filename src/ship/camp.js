// What somebody without a cabin leaves behind: a bed on the floor, supper for one, drawings, candles.
// Each is built in a frame of its own: x along the wall, y up, z into the room, the origin on the floor at the wall.
import { pillow, blanket, mattress } from './bedding.js'
import { MATERIAL } from './geo.js'
import { crate } from './loose.js'
import { PROPS } from './props.js'

const { STEEL, FABRIC, LAMP, CERAMIC, PAPER } = MATERIAL

Object.assign(PROPS, {
  bedroll(site) { // someone sleeps here
    const { geo, dice } = site
    {
      const top = mattress(geo, dice, -1, .95, 0, .09, .12, .85, .9)
      blanket(geo, dice, top, -.42, .97, .13, .85, { drop: .085, heap: dice.between(.5, 1) })
      geo.set(FABRIC, [.8, .76, .66], { rust: 0 })
      pillow(geo, dice, -.74, .08, .48, 1.5708 + dice.between(-.3, .3), .54, .36, .12)
    }
    geo.set(FABRIC, [.2, .26, .3], { rust: 0 }).blob(1.25, .12, .4, .2, .2, .2, 12, .25, true)
    geo.hit(0, .06, .48, 1.95, .12, .74)
    for (let variant = 0; variant < 3; variant++) {
      geo.set(PAPER, [.9, .85, .7], { variant }).push().move(-.6 + variant * .24, .1 + variant * .003,
        .95 + variant * .03).rotY(dice.between(-.6, .6))
      geo.box(0, 0, 0, .15, .012, .21, .002)
      geo.pop()
    }
    site.use('bed', [0, .4, .5])
  },
  camp(site) { // a crate, a candle, supper for one
    const { geo, dice } = site
    crate(site, 0, 0, .42, .9, .42, .6, 'wood')
    geo.hit(0, .21, .42, .9, .42, .6)
    geo.set(CERAMIC, [1.1, 1, .75], { rust: 0 }).cyl([.22, .42, .35], [.22, .53, .35], .03, .027, 10).cyl([.33, .42,
      .3], [.33, .47, .3], .025, .022, 10)
    geo.set(LAMP, [1, .55, .2], { variant: 1 }).blob(.22, .56, .35, .008, .022, .008, 7, 0).blob(.33, .5, .3, .007,
      .018, .007, 7, 0)
    site.lamp([.24, .72, .5], [.8, .4, .14], 60, 5)
    geo.set(STEEL, [1.3, 1.2, 1], { rust: .3 })
    for (let i = 0; i < 9; i++) {
      const x = -.95 + (i % 3) * .12 - (i > 5 ? .02 : 0)
      const y = Math.floor(i / 3) * .11
      geo.cyl([x, y, .25 + (i % 2) * .02], [x, y + .105, .25 + (i % 2) * .02], .046, .046, 12)
    }
    geo.set(CERAMIC, [.85, .9, .95], { rust: 0 }).cyl([-.12, .42, .42], [-.12, .5, .42], .036, .04, 14)
    site.use('den', [.05, .5, .55])
    site.surf([-.28, .43, .5])
    site.surf([.8, .01, .5])
    site.surf([-.7, .01, .75])
  },
  drawings(site) { // pinned up with tape
    const { geo, dice } = site
    geo.solid = false
    for (let i = 0; i < 11; i++) {
      const x = -1.05 + (i % 4) * .62 + dice.between(-.1, .1)
      const y = 1.05 + Math.floor(i / 4) * .42 + dice.between(-.06, .06)
      const width = dice.between(.2, .3)
      const height = dice.between(.2, .3)
      geo.push().move(x, y, .04).rotZ(dice.between(-.16, .16))
      geo.set(CERAMIC, [1.15, 1.08, .9], { rust: 0, grow: 0 }).slab(-width / 2, -height / 2, 0, width / 2, height / 2,
        .003, .0008)
      geo.set(STEEL, dice.pick([[.12, .12, .13], [.12, .12, .13], [.5, .1, .07], [.1, .2, .4]]), { rust: 0, grow: 0 })
      const wire = points =>
        geo.tube(points.map(([y0, back]) => [y0 * width * .42, back * height * .42, .005]), .0032, 3)
      const column = i % 5
      if (column === 0) {
        wire([[-.9, .1], [.5, .3], [.95, 0], [.4, -.25], [-.9, -.15], [-.9, .1]])
        for (let index = 0; index < 5; index++) wire([[-.6 + index * .22, 0], [-.52 + index * .22, .02]])
      } else if (column === 1) {
        wire([[-.3, .8], [0, .95], [.3, .8], [.3, .45], [0, .3], [-.3, .45], [-.3, .8]])
        wire([[0, .3], [0, -.4], [-.3, -.95]])
        wire([[0, -.4], [.3, -.95]])
        wire([[-.45, 0], [0, .15], [.45, 0]])
      } else if (column === 2) {
        wire([[-.9, -.8], [-.9, .8], [.9, .8], [.9, -.8], [-.9, -.8]])
        wire([[-.9, 0], [.2, 0], [.2, .8]])
        wire([[.4, -.5], [.7, -.2]])
        wire([[.7, -.5], [.4, -.2]])
      } else if (column === 3) {
        wire([[-.7, -.3], [-.3, .3], [.3, .3], [.7, -.3], [-.7, -.3]])
        wire([[-.3, .3], [-.25, .65], [-.1, .35]])
        wire([[.3, .3], [.25, .65], [.1, .35]])
        wire([[.7, -.3], [.95, .3]])
      } else {
        for (let index = 0; index < 6; index++) {
          wire([[-.8, .8 - index * .3], [dice.between(.3, .9), .8 - index * .3 + dice.between(-.05, .05)]])
        }
      }
      geo.pop()
    }
    geo.solid = true
    site.use('drawing', [0, 1.45, .1])
  }
})
