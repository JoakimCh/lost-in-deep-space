// The fire extinguisher on its bracket in the corridors. Shot, struck or used it blows itself empty (`foam` in game/react.js).
import { M } from './geo.js'
const { STEEL, CERAMIC, RUBBER } = M, NO = { rust: 0, grow: 0 }
export function extinguisher(c, g, r) { // red, on a bracket at the height of a hand
  const x = r.r(-.2, .2), z = .13, y = .62, was = g.tough; g.tough = 1 /* or the label counts as china and stops the bullet */; g.set(CERAMIC, [.84, .83, .77], { rust: .1, grow: .05, ex: 4 }).slab(x - .13, y - .08, .021, x + .13, y + .74, .03, .004); g.set(STEEL, [1, 1, 1], { rust: .3 }).slab(x - .1, y + .38, .03, x + .1, y + .41, .06, .003).slab(x - .08, y - .012, .03, x + .08, y, .2, .003)
  g.set(CERAMIC, [.62, .035, .03], { rust: .12, grow: .04, ex: 4 }).lathe(x, y, z, [[0, 0], [.068, 0], [.077, .012], [.077, .4], [.068, .445], [.035, .475], [.024, .49], [0, .49]], g.low ? 14 : 22); g.set(CERAMIC, [.88, .85, .74], { ...NO, ex: 2 }).cyl([x, y + .17, z], [x, y + .31, z], .0778, .0778, g.low ? 14 : 22, false)
  g.set(STEEL, [1.2, 1.2, 1.2], NO).cyl([x, y + .48, z], [x, y + .53, z], .02, .018, 10).cyl([x, y + .505, z + .015], [x, y + .505, z + .04], .016, .016, 10); g.set(RUBBER, [.12, .12, .13], NO).slab(x - .012, y + .53, z - .035, x + .012, y + .542, z + .1, .004).slab(x - .01, y + .56, z - .035, x + .01, y + .57, z + .085, .004)
  g.tube(Array.from({ length: 13 }, (_, i) => { const t = i / 12, a = t * 3.1; return [x + .02 + Math.sin(a) * .1, y + .505 - t * .36, z + .02 + Math.sin(a) * .03] }), .009, 7).cyl([x + .03, y + .15, z + .02], [x + .026, y + .03, z + .025], .011, .02, 10)
  g.tough = was; c.hold?.('foam', x, y + .25, z, .18, .56, .2); g.hit(x, y + .3, .11, .28, .85, .2); c.use('look', [x, y + .35, .25], { what: 'extinguisher', label: 'A fire extinguisher' })
}
