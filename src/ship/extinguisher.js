// What hangs in the corridors against fire, where the plan has it (src/plan/safety.js): the hose in its cabinet, and
// the extinguisher on its bracket. Shot, struck or used it blows itself empty (`foam` in game/react.js).
import { MATERIAL } from './geo.js'

const { STEEL, CERAMIC, RUBBER, PANEL, FABRIC } = MATERIAL
const CLEAN = { rust: 0, grow: 0 }

export function extinguisher(site, geo, dice) { // red, on a bracket at the height of a hand
  const x = dice.between(-.2, .2)
  const z = .13
  const y = .62
  const was = geo.tough
  geo.tough = 1 /* or the label counts as china and stops the bullet */
  geo.set(CERAMIC, [.84, .83, .77], { rust: .1, grow: .05, variant: 4 }).slab(x - .13, y - .08, .021, x + .13, y + .74,
    .03, .004)
  geo.set(STEEL, [1, 1, 1], { rust: .3 }).slab(x - .1, y + .38, .03, x + .1, y + .41, .06, .003).slab(x - .08, y - .012,
    .03, x + .08, y, .2, .003)
  geo.set(CERAMIC, [.62, .035, .03], { rust: .12, grow: .04, variant: 4 }).lathe(x, y, z, [[0, 0], [.068, 0], [.077,
    .012], [
    .077,
    .4
  ], [.068, .445], [.035, .475], [.024, .49], [0, .49]], geo.low ? 14 : 22)
  geo.set(CERAMIC, [.88, .85, .74], { ...CLEAN, variant: 2 }).cyl([x, y + .17, z], [x, y + .31, z], .0778, .0778,
    geo.low ? 14 : 22, false)
  geo.set(STEEL, [1.2, 1.2, 1.2], CLEAN).cyl([x, y + .48, z], [x, y + .53, z], .02, .018, 10).cyl([x, y + .505,
    z + .015], [
    x,
    y + .505,
    z + .04
  ], .016, .016, 10)
  geo.set(RUBBER, [.12, .12, .13], CLEAN).slab(x - .012, y + .53, z - .035, x + .012, y + .542, z + .1, .004).slab(
    x - .01,
    y + .56,
    z - .035,
    x + .01,
    y + .57,
    z + .085,
    .004
  )
  geo.tube(Array.from({ length: 13 }, (_, i) => {
    const share = i / 12
    const angle = share * 3.1
    return [x + .02 + Math.sin(angle) * .1, y + .505 - share * .36, z + .02 + Math.sin(angle) * .03]
  }), .009, 7).cyl([x + .03, y + .15, z + .02], [x + .026, y + .03, z + .025], .011, .02, 10)
  geo.tough = was
  site.hold?.('foam', x, y + .25, z, .18, .56, .2)
  geo.hit(x, y + .3, .11, .28, .85, .2)
  site.use('look', [x, y + .35, .25], { what: 'extinguisher', label: 'A fire extinguisher' })
}

export const HOSE = 1.86 // the top of its cabinet

// a shallow steel cabinet, its door hanging open or shut, the reel inside and the brass nozzle
export function hose(site, geo, dice) {
  const worn = { rust: .35, grow: .12 }
  const RED = [.66, .05, .04]
  const y0 = 1.02
  const top = HOSE
  const width = .39
  const open = dice.between(0, 1) < .3 ? dice.between(1.2, 2.2) : 0
  const tube = Array.from({ length: geo.low ? 40 : 90 }, (_, i, all) => {
    const share = i / (geo.low ? 39 : 89)
    const angle = share * 25
    const coil = .13 + share * .15
    return [Math.cos(angle) * coil, 1.45 + Math.sin(angle) * coil, .13]
  })
  geo.set(PANEL, RED, worn).slab(-width, y0, .005, width, top, .02, .003).slab(-width, y0, .02, -width + .015, top, .2,
    .003).slab(width - .015, y0, .02, width, top, .2, .003).slab(-width, y0, .02, width, y0 + .015, .2, .003).slab(
      -width,
      top - .015,
      .02,
      width,
      top,
      .2,
      .003
    )
  geo.set(FABRIC, [.8, .74, .6], { rust: 0, grow: .1 }).tube(tube, .02, 6)
  geo.set(STEEL, [1.6, 1.2, .55], { rust: .2, grow: .05 }).cyl([0, 1.45, .06], [0, 1.45, .17], .05, .05, 14).cyl([.2,
    1.12, .15], [-.02, 1.1, .16], .013, .022, 10)
  geo.set(PANEL, RED, worn).cyl([0, 1.45, .03], [0, 1.45, .045], .31, .31, 28)
  geo.push().move(-width, 0, .205).rotY(-open)
  geo.set(PANEL, RED, worn).slab(0, y0, 0, width * 2, y0 + .1, .014, .003).slab(0, top - .1, 0, width * 2, top, .014,
    .003).slab(0, y0, 0, .09, top, .014, .003).slab(width * 2 - .09, y0, 0, width * 2, top, .014, .003)
  geo.set(STEEL, [1.4, 1.4, 1.4], worn).cyl([width * 2 - .045, 1.4, .02], [width * 2 - .045, 1.5, .02], .008, .008, 8)
  geo.pop()
  geo.hit(0, (y0 + top) / 2, .11, width * 2, top - y0, .22)
  site.use('look', [0, 1.45, .25], { what: 'firehose', label: 'A fire hose' })
}
