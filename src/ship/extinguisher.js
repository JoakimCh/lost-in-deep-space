// What hangs in the corridors against fire, where the plan has it (src/plan/safety.js): the hose in its cabinet, and
// the extinguisher on its bracket. Shot, struck or used it blows itself empty (`foam` in game/react.js).
import { M } from './geo.js'

const { STEEL, CERAMIC, RUBBER, PANEL, FABRIC } = M
const NO = { rust: 0, grow: 0 }

export function extinguisher(c, g, r) { // red, on a bracket at the height of a hand
  const x = r.r(-.2, .2)
  const z = .13
  const y = .62
  const was = g.tough
  g.tough = 1 /* or the label counts as china and stops the bullet */
  g.set(CERAMIC, [.84, .83, .77], { rust: .1, grow: .05, ex: 4 }).slab(x - .13, y - .08, .021, x + .13, y + .74, .03,
    .004)
  g.set(STEEL, [1, 1, 1], { rust: .3 }).slab(x - .1, y + .38, .03, x + .1, y + .41, .06, .003).slab(x - .08, y - .012,
    .03, x + .08, y, .2, .003)
  g.set(CERAMIC, [.62, .035, .03], { rust: .12, grow: .04, ex: 4 }).lathe(x, y, z, [[0, 0], [.068, 0], [.077, .012], [
    .077,
    .4
  ], [.068, .445], [.035, .475], [.024, .49], [0, .49]], g.low ? 14 : 22)
  g.set(CERAMIC, [.88, .85, .74], { ...NO, ex: 2 }).cyl([x, y + .17, z], [x, y + .31, z], .0778, .0778, g.low ? 14 : 22,
    false)
  g.set(STEEL, [1.2, 1.2, 1.2], NO).cyl([x, y + .48, z], [x, y + .53, z], .02, .018, 10).cyl([x, y + .505, z + .015], [
    x,
    y + .505,
    z + .04
  ], .016, .016, 10)
  g.set(RUBBER, [.12, .12, .13], NO).slab(x - .012, y + .53, z - .035, x + .012, y + .542, z + .1, .004).slab(x - .01,
    y + .56, z - .035, x + .01, y + .57, z + .085, .004)
  g.tube(Array.from({ length: 13 }, (_, i) => {
    const t = i / 12
    const a = t * 3.1
    return [x + .02 + Math.sin(a) * .1, y + .505 - t * .36, z + .02 + Math.sin(a) * .03]
  }), .009, 7).cyl([x + .03, y + .15, z + .02], [x + .026, y + .03, z + .025], .011, .02, 10)
  g.tough = was
  c.hold?.('foam', x, y + .25, z, .18, .56, .2)
  g.hit(x, y + .3, .11, .28, .85, .2)
  c.use('look', [x, y + .35, .25], { what: 'extinguisher', label: 'A fire extinguisher' })
}

export const HOSE = 1.86 // the top of its cabinet

// a shallow steel cabinet, its door hanging open or shut, the reel inside and the brass nozzle
export function hose(c, g, r) {
  const O = { rust: .35, grow: .12 }
  const RED = [.66, .05, .04]
  const y0 = 1.02
  const y1 = HOSE
  const w = .39
  const open = r.r(0, 1) < .3 ? r.r(1.2, 2.2) : 0
  const tube = Array.from({ length: g.low ? 40 : 90 }, (_, i, A) => {
    const t = i / (g.low ? 39 : 89)
    const a = t * 25
    const q = .13 + t * .15
    return [Math.cos(a) * q, 1.45 + Math.sin(a) * q, .13]
  })
  g.set(PANEL, RED, O).slab(-w, y0, .005, w, y1, .02, .003).slab(-w, y0, .02, -w + .015, y1, .2, .003).slab(w - .015,
    y0, .02, w, y1, .2, .003).slab(-w, y0, .02, w, y0 + .015, .2, .003).slab(-w, y1 - .015, .02, w, y1, .2, .003)
  g.set(FABRIC, [.8, .74, .6], { rust: 0, grow: .1 }).tube(tube, .02, 6)
  g.set(STEEL, [1.6, 1.2, .55], { rust: .2, grow: .05 }).cyl([0, 1.45, .06], [0, 1.45, .17], .05, .05, 14).cyl([.2,
    1.12, .15], [-.02, 1.1, .16], .013, .022, 10)
  g.set(PANEL, RED, O).cyl([0, 1.45, .03], [0, 1.45, .045], .31, .31, 28)
  g.push().move(-w, 0, .205).rotY(-open)
  g.set(PANEL, RED, O).slab(0, y0, 0, w * 2, y0 + .1, .014, .003).slab(0, y1 - .1, 0, w * 2, y1, .014, .003).slab(0, y0,
    0, .09, y1, .014, .003).slab(w * 2 - .09, y0, 0, w * 2, y1, .014, .003)
  g.set(STEEL, [1.4, 1.4, 1.4], O).cyl([w * 2 - .045, 1.4, .02], [w * 2 - .045, 1.5, .02], .008, .008, 8)
  g.pop()
  g.hit(0, (y0 + y1) / 2, .11, w * 2, y1 - y0, .22)
  c.use('look', [0, 1.45, .25], { what: 'firehose', label: 'A fire hose' })
}
