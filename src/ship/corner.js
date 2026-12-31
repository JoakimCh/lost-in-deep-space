// What stands in the corners of a small room whose walls are all doors: no wall there is long enough for ordinary
// furniture, and a washroom still needs its toilet.
import { M, curve, BLANK } from './geo.js'
import { wc, pipe, rose } from './props.js'
import { basin } from './home.js'
import { carton } from './carton.js'

const { STEEL, CERAMIC, PAPER, TIMBER, RUBBER } = M
const N = { rust: .25, grow: .05 }
const E4 = { rust: .2, grow: .15, ex: 4 }
const CHROME = [1.45, 1.45, 1.42]

const toilet = c => {
  const { g, r } = c
  wc(c, 0, r.chance(.5))
  const was = g.solid
  g.solid = false
  for (let i = r.i(0, 2); i--;) {
    const x = -.1 + i * .13
    g.set(PAPER, [1, .98, .92], { rust: 0, grow: .08, ex: BLANK }).cyl([x, .806, .125], [x, .903, .125], .05, .05, 18)
  }
  g.solid = was
}

const washstand = c => {
  const { g, r } = c
  const was = g.solid
  g.solid = false
  basin(g, 0, .86, [.92, .91, .86])
  g.set(STEEL, CHROME, N).tube(curve([[0, .86, .08], [0, 1.02, .1], [0, 1.04, .2], [0, .98, .23]], 8), .013, 8)
  pipe(c, [[0, .72, .27], [0, .5, .27], [0, .5, -.04]], .022)
  rose(g, 0, .5, .005, .05)
  c.part([0, .98, .23], 'tap')
  g.set(CERAMIC, [.5, .5, .5], { rust: 0, grow: 0, ex: 6 }).slab(-.24, 1.2, .02, .24, 1.85, .035, .004)
  g.set(STEEL, CHROME, N)
  for (const y of [1.19, 1.85]) g.slab(-.255, y - .01, .015, .255, y + .01, .045, .004)
  for (const x of [-.25, .25]) g.slab(x - .01, 1.19, .015, x + .01, 1.85, .045, .004)
  g.set(CERAMIC, r.pick([[.85, .75, .5], [.5, .7, .62], [.9, .88, .82]]), { rust: 0, grow: .05, ex: 2 }).slab(.27, .868,
    .1, .35, .89, .15, .008)
  g.solid = was
  g.hit(0, .5, .26, .9, .8, .5)
  c.use('look', [0, 1.55, .05], { what: 'mirror', label: 'The mirror', f: [0, 0, 1], hw: .24 })
}

const boxes = c => {
  const { g, r } = c
  const was = g.solid
  g.solid = false
  let y = 0
  for (let i = 0, n = r.i(2, 4); i < n; i++) {
    const w = r.r(.42, .56) - i * .03
    const h = r.r(.24, .36)
    const d = r.r(.36, .44) - i * .02
    g.push().move(r.r(-.03, .03), y, .27).rotY(r.r(-.08, .08))
    carton(g, r, w, h, d, i === 1 ? 'SPARES' : '')
    g.pop()
    y += h
  }
  g.solid = was
  g.hit(0, y / 2, .27, .58, y, .46)
  if (y < 1.2) c.surf([0, y + .01, .27])
}

const mop = c => {
  const { g, r } = c
  const was = g.solid
  const t = r.pick([[.3, .42, .5], [.62, .3, .16], [.5, .5, .46]])
  const a = r.r(-.1, .1)
  g.solid = false
  g.set(CERAMIC, t, E4).lathe(0, 0, .28, [[0, .006], [.12, .006], [.13, .02], [.155, .27], [.165, .28], [.158, .285], [
    .148,
    .27
  ], [.124, .03], [0, .026]], 24)
  g.set(STEEL, CHROME, N).tube(Array.from({ length: 9 }, (_, i) => {
    const q = i / 8 * Math.PI
    return [Math.cos(q) * .16, .27 - Math.sin(q) * .1, .28 + Math.sin(q) * .155]
  }), .004, 6)
  g.set(TIMBER, [1, .72, .42], { rust: 0, grow: .05 }).cyl([a * .3, .1, .3], [a, 1.36, .025], .012, .012, 10)
  g.set(RUBBER, [.5, .48, .42], { rust: 0, grow: .1 })
  for (let i = 0; i < 9; i++) {
    const q = i / 9 * 6.283
    g.tube([[a * .3, .17, .295], [a * .3 + Math.cos(q) * .05, .1, .28 + Math.sin(q) * .05], [
      a * .3 + Math.cos(q) * .075,
      .035,
      .28 + Math.sin(q) * .075
    ]], .012, 5)
  }
  g.solid = was
  g.hit(0, .15, .28, .33, .3, .33)
}

export const corners = type => type === 'washroom' ? [toilet, washstand, mop] : [boxes, mop, boxes]
