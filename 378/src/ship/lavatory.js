// The toilet, on the wall or free, and its cistern.
import { pipe, rose } from './fittings.js'
import { MATERIAL } from './geo.js'
import { made } from './made.js'
import { BONE } from './palette.js'

const { STEEL, CERAMIC } = MATERIAL

// The bowl and its cistern, against the wall at x; up: the lid stands open
export function lavatory(...args) {
  return made('china', drawLavatory, args)
}

function drawLavatory(site, x, up) {
  // the cistern
  const { geo } = site
  const coated = { rust: .2, grow: .2, variant: 4 }
  site.hold?.('water', x, .59, .125, .4, .38, .17, { full: 1 })
  geo.set(CERAMIC, BONE, coated).lathe(x, 0, .42, [[.14, 0], [.13, .03], [.11, .12], [.125, .24], [.18, .34], [.2,
    .385], [.2, .4], [.155, .4], [.13, .33], [.06, .24], [0, .23]], 24).slab(x - .11, .02, .1, x + .11, .36, .36, .03)
    .slab(x - .2, .4, .04, x + .2, .78, .21, .035).slab(x - .21, .775, .03, x + .21, .805, .22, .01)
  geo.set(STEEL, [1.5, 1.5, 1.5], { rust: .2 }).cyl([x, .805, .13], [x, .815, .13], .022, .022, 14)
  site.part([x, .6, .3], 'flush', null, { slide: [0, 0, .13] })
  geo.hit(x, .3, .35, .42, .6, .6)
  const painted = { rust: 0, grow: .1, variant: 4 }
  const was = geo.solid
  geo.solid = false
  geo.set(CERAMIC, [.9, .88, .8], painted)
  geo.tube(Array.from({ length: 27 }, (_, i) => {
    const y0 = -1.95 + i * .15
    return [x + Math.sin(y0 + 3.1416 + 1.57 * 0) * .165, .412, .43 - Math.cos(y0 + 3.1416) * -.185]
  }), .021, 8, true)
  geo.set(CERAMIC, [.12, .16, .15], { ...painted, variant: 2 }).cyl([x, .27, .42], [x, .272, .42], .09, .09, 18)
  site.part([x, .425, .235], 'door', () => {
    geo.push().move(x, .425, .235).rotX(up ? -1.67 : -.0)
    geo.set(CERAMIC, [.93, .91, .84], painted)
    geo.sheet(18, 5, (u, v) => {
      const y0 = u * 6.28319
      const share = v
      return [Math.sin(y0) * .185 * share, .012 + .012 * (1 - share * share), .195 + Math.cos(y0) * .205 * share]
    })
    geo.sheet(18, 5, (u, v) => {
      const y0 = -u * 6.28319
      return [Math.sin(y0) * .185 * v, .004, .195 + Math.cos(y0) * .205 * v]
    })
    geo.pop()
  }, { axis: [1, 0, 0], to: up ? 1.67 : -1.67, open: up ? 1 : 0, name: 'lid', quiet: 1 })
  geo.set(STEEL, [1.4, 1.4, 1.4], { rust: .3 })
  for (const place of [-.07, .07]) {
    geo.cyl([x + place - .018, .425, .23], [x + place + .018, .425, .23], .011, .011, 8)
  }
  pipe(site, [[x + .25, .2, .06], [x + .25, .52, .06], [x + .17, .52, .06]], .011, [1.5, 1.5, 1.5])
  rose(geo, x + .25, .2, .05, .03)
  geo.solid = was
}
