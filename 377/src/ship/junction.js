// The junction boxes and district boards on the corridor walls. Each is a real part of the ship's grid
// (src/plan/power.js): what is broken there darkens what hangs below it,
// and he can mend it (src/game/grid.js). A whole one is shut, with a small lamp; a dead one hangs open.
import { MATERIAL } from './geo.js'
import { PROPS } from './props.js'
import { pipe, dangling } from './fittings.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, RUBBER, GLOW, PANEL } = MATERIAL
const SMOOTH = { rust: 0, grow: .06, variant: 2 }
const BRASS = [1.5, 1.1, .5]
export const wide = part => part.kind === 'board' ? 1.3 : .56

// part: { id, kind, name, fault, live, blown (fuses gone below it) }. Stands at the wall, looking along +z
export function junction(site, part) {
  const { geo } = site
  const was = [site.dice, geo.dice]
  const dice = site.dice = geo.dice = diceFor('junction', part.id)
  if (part.kind === 'board') {
    PROPS.breaker({ ...site, live: part.live, use: (kind, pos) =>
      kind === 'relay' && site.use('grid', pos, { part: part.id }) })
    text(geo, part.name, 0, 2.06, .165, .09, [.82, .74, .5], { ink: 1, pad: .3 })
  } else {
    box(site, dice, part)
  }
  ;[site.dice, geo.dice] = was
}

function box(site, dice, { id: id, name, fault, live, blown }) {
  const { geo, height: roomHeight } = site
  const wet = fault === 'flooded'
  const tint = dice.pick([[.62, .64, .6], [.5, .56, .52], [.72, .69, .58]])
  const painted = { rust: wet ? .9 : .4, grow: .2, variant: 4 }
  const width = .2
  const y0 = 1.18
  const y1 = 1.68
  const depth = .15
  const solid = geo.solid
  geo.solid = false
  pipe(site, [[.09, y1, .07], [.09, roomHeight, .07]], .022, [.8, .8, .8])
  pipe(site, [[-.09, y1, .07], [-.09, roomHeight, .07]], .016, [.7, .7, .72])
  geo.set(CERAMIC, tint, painted).slab(-width, y0, .01, width, y1, .025, 0).slab(-width, y0, .02, -width + .012, y1,
    depth, .003).slab(width - .012, y0, .02, width, y1, depth, .003).slab(-width, y1 - .012, .02, width, y1, depth,
      .003).slab(-width, y0, .02, width, y0 + .012, depth, .003)
  // inside: a rail of six porcelain fuses, the bar they sit on, and the wires down to them
  geo.set(STEEL, BRASS, { rust: .3 }).slab(-.15, y0 + .33, .025, .15, y0 + .345, .035, 0)
  for (let i = 0; i < 6; i++) {
    const x = -.14 + i * .056
    const bad = fault || i < blown
    geo.set(CERAMIC, bad ? [.16, .13, .1] : [.88, .86, .78], SMOOTH).slab(x - .02, y0 + .17, .025, x + .02, y0 + .31,
      .06, .004)
    geo.set(CERAMIC, bad ? [.05, .04, .03] : [.8, .74, .5], SMOOTH).cyl([x, y0 + .19, .066], [x, y0 + .29, .066], .011,
      .011, 8)
    geo.set(RUBBER, [[.9, .25, .2], [.3, .35, .4], [1.4, 1.2, .3]][i % 3], { rust: 0 }).cyl([x, y0 + .345, .04], [
      x * .7,
      y1 - .02,
      .05
    ], .004, .004, 5).cyl([x, y0 + .17, .04], [x * .8, y0 + .02, .05], .004, .004, 5)
  }
  // the door, ajar where nobody came back to shut it
  const opened = fault ? dice.between(1.7, 2.3) : 0
  site.part([-width, (y0 + y1) / 2, depth], 'door', () => {
    geo.push().move(-width, 0, depth).rotY(-opened)
    geo.set(CERAMIC, tint, painted).slab(0, y0, 0, width * 2, y1, .014, .004)
    geo.set(STEEL, [1.3, 1.3, 1.3], { rust: .3 })
    for (const y of [y0 + .08, y1 - .08]) {
      geo.cyl([0, y - .025, .004], [0, y + .025, .004], .008, .008, 8)
    }
    geo.slab(width * 2 - .045, y0 + .22, .014, width * 2 - .025, y0 + .29, .028, .003)
    const on = live && !fault
    geo.set(STEEL, [1.2, 1.2, 1.2], { rust: .2 }).cyl([width, y1 - .1, .012], [width, y1 - .1, .02], .016, .016, 12)
    geo.set(on ? GLOW : CERAMIC, on ? blown ? [.7, .4, .06] : [.1, .55, .2] : [.06, .08, .06],
      on ? { variant: 1 } : SMOOTH).blob(width, y1 - .1, .02, .011, .011, .008, 9, 0)
    text(geo, name, width, y0 + .1, .0155, .05, [.82, .74, .5], { ink: 1, pad: .3 })
    geo.pop()
  }, { to: -1.9, open: fault ? 1 : 0, at: [-width - .1, (y0 + y1) / 2, depth + .1], name: 'leaf' })
  if (fault) {
    geo.set(PANEL, [.05, .045, .04], { rust: 0, grow: 0, variant: 3 }).sheet(10, 5, (u, v) => {
      const angle = u * 6.2832
      return [Math.cos(angle) * v * (.13 + .03 * Math.sin(angle * 3)), y1 + .1 + Math.sin(angle) * v * .17, .004]
    })
    if (!wet) dangling(site, [.05, y0 + .02, .09], .35, 2)
  }
  geo.solid = solid
  geo.hit(0, (y0 + y1) / 2, .09, width * 2, y1 - y0, .18)
  site.use('grid', [0, 1.43, .22], { part: id })
}
