// The junction boxes and district boards on the corridor walls. Each is a real part of the ship's grid
// (src/plan/power.js): what is broken there darkens what hangs below it,
// and he can mend it (src/game/grid.js). A whole one is shut, with a small lamp; a dead one hangs open.
import { M } from './geo.js'
import { PROPS, pipe, dangling } from './props.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, RUBBER, GLOW, PANEL } = M
const K = { rust: 0, grow: .06, ex: 2 }
const BRASS = [1.5, 1.1, .5]
export const wide = part => part.kind === 'board' ? 1.3 : .56

// part: { id, kind, name, fault, live, blown (fuses gone below it) }. Stands at the wall, looking along +z
export function junction(c, part) {
  const { g } = c
  const was = [c.r, g.rng]
  const r = c.r = g.rng = diceFor('junction', part.id)
  if (part.kind === 'board') {
    PROPS.breaker({ ...c, live: part.live, use: (t, p) => t === 'relay' && c.use('grid', p, { part: part.id }) })
    text(g, part.name, 0, 2.06, .165, .09, [.82, .74, .5], { ink: 1, pad: .3 })
  } else {
    box(c, r, part)
  }
  ;[c.r, g.rng] = was
}

function box(c, r, { id, name, fault, live, blown }) {
  const { g, H } = c
  const wet = fault === 'flooded'
  const t = r.pick([[.62, .64, .6], [.5, .56, .52], [.72, .69, .58]])
  const O = { rust: wet ? .9 : .4, grow: .2, ex: 4 }
  const w = .2
  const y0 = 1.18
  const y1 = 1.68
  const d = .15
  const solid = g.solid
  g.solid = false
  pipe(c, [[.09, y1, .07], [.09, H, .07]], .022, [.8, .8, .8])
  pipe(c, [[-.09, y1, .07], [-.09, H, .07]], .016, [.7, .7, .72])
  g.set(CERAMIC, t, O).slab(-w, y0, .01, w, y1, .025, 0).slab(-w, y0, .02, -w + .012, y1, d, .003).slab(w - .012, y0,
    .02, w, y1, d, .003).slab(-w, y1 - .012, .02, w, y1, d, .003).slab(-w, y0, .02, w, y0 + .012, d, .003)
  // inside: a rail of six porcelain fuses, the bar they sit on, and the wires down to them
  g.set(STEEL, BRASS, { rust: .3 }).slab(-.15, y0 + .33, .025, .15, y0 + .345, .035, 0)
  for (let i = 0; i < 6; i++) {
    const x = -.14 + i * .056
    const bad = fault || i < blown
    g.set(CERAMIC, bad ? [.16, .13, .1] : [.88, .86, .78], K).slab(x - .02, y0 + .17, .025, x + .02, y0 + .31, .06,
      .004)
    g.set(CERAMIC, bad ? [.05, .04, .03] : [.8, .74, .5], K).cyl([x, y0 + .19, .066], [x, y0 + .29, .066], .011, .011,
      8)
    g.set(RUBBER, [[.9, .25, .2], [.3, .35, .4], [1.4, 1.2, .3]][i % 3], { rust: 0 }).cyl([x, y0 + .345, .04], [x * .7,
      y1 - .02, .05], .004, .004, 5).cyl([x, y0 + .17, .04], [x * .8, y0 + .02, .05], .004, .004, 5)
  }
  // the door, ajar where nobody came back to shut it
  const a = fault ? r.r(1.7, 2.3) : 0
  c.part([-w, (y0 + y1) / 2, d], 'door', () => {
    g.push().move(-w, 0, d).rotY(-a)
    g.set(CERAMIC, t, O).slab(0, y0, 0, w * 2, y1, .014, .004)
    g.set(STEEL, [1.3, 1.3, 1.3], { rust: .3 })
    for (const y of [y0 + .08, y1 - .08]) {
      g.cyl([0, y - .025, .004], [0, y + .025, .004], .008, .008, 8)
    }
    g.slab(w * 2 - .045, y0 + .22, .014, w * 2 - .025, y0 + .29, .028, .003)
    const on = live && !fault
    g.set(STEEL, [1.2, 1.2, 1.2], { rust: .2 }).cyl([w, y1 - .1, .012], [w, y1 - .1, .02], .016, .016, 12)
    g.set(on ? GLOW : CERAMIC, on ? blown ? [.7, .4, .06] : [.1, .55, .2] : [.06, .08, .06], on ? { ex: 1 } : K).blob(w,
      y1 - .1, .02, .011, .011, .008, 9, 0)
    text(g, name, w, y0 + .1, .0155, .05, [.82, .74, .5], { ink: 1, pad: .3 })
    g.pop()
  }, { to: -1.9, open: fault ? 1 : 0, at: [-w - .1, (y0 + y1) / 2, d + .1], name: 'leaf' })
  if (fault) {
    g.set(PANEL, [.05, .045, .04], { rust: 0, grow: 0, ex: 3 }).sheet(10, 5, (u, v) => {
      const q = u * 6.2832
      return [Math.cos(q) * v * (.13 + .03 * Math.sin(q * 3)), y1 + .1 + Math.sin(q) * v * .17, .004]
    })
    if (!wet) dangling(c, [.05, y0 + .02, .09], .35, 2)
  }
  g.solid = solid
  g.hit(0, (y0 + y1) / 2, .09, w * 2, y1 - y0, .18)
  c.use('grid', [0, 1.43, .22], { part: id })
}
