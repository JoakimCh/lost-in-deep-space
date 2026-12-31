// The replicator: the ship's own machine that makes things, layer by layer, on a plate behind an open front. What it
// makes stands in src/game/replicator.js, which also moves the head and lets the thing grow.
// Stands free in the middle of its room (centre in src/plan/manifest.js), so it has a back as well: that is where the
// water and the coolant go in.
import { M } from './geo.js'
import { PROPS } from './props.js'
import { alone } from './modern.js'
import { text } from './signs.js'

const { STEEL, RUBBER, LAMP, CERAMIC, SCREEN } = M
const SHELL = [.93, .93, .9]
const S2 = { rust: .4, grow: .22, ex: 4 }
const O = { rust: .4, grow: .2 }
const DARK = [.28, .29, .31]
// the middle of the plate, and the height the head hangs at
export const PLATE = [0, .9, .1]
export const HEAD = 1.62

Object.assign(PROPS, alone({
  replicator(c) {
    const { g } = c
    const on = c.lampState(1) > 0
    g.solid = false
    g.set(CERAMIC, SHELL, S2)
    g.slab(-.86, .06, -.46, .86, .84, .46, .07).slab(-.86, 1.74, -.46, .86, 2.12, .46, .09).slab(-.86, .8, -.46, -.56,
      1.78, .46, .05).slab(.56, .8, -.46, .86, 1.78, .46, .05).slab(-.6, .8, -.46, .6, 1.78, -.3, .02)
    g.set(RUBBER, [.2, .2, .22], O).slab(-.8, 0, -.4, .8, .07, .4, .01)
    // the plate
    g.set(CERAMIC, on ? [.96, .96, .94] : [.55, .55, .55], S2).slab(-.565, .84, -.305, .565, 1.75, -.285, 0)
    g.set(STEEL, [1.1, 1.1, 1.15], O).cyl([0, .84, .1], [0, .878, .1], .3, .3, 36).cyl([0, .878, .1], [0, PLATE[1], .1],
      .33, .33, 40)
    // the rails the head runs on
    g.set(STEEL, [1.5, 1.5, 1.5], O)
    for (const z of [-.06, .26]) {
      g.cyl([-.57, HEAD + .08, z], [.57, HEAD + .08, z], .011, .011, 8, false)
    }
    g.set(on ? LAMP : RUBBER, on ? [.75, .92, 1] : DARK, { rust: 0, grow: 0, ex: on ? 1 : 0 }).slab(-.5, 1.728, .33, .5,
      1.742, .37, 0).slab(-.5, 1.728, -.24, .5, 1.742, -.2, 0)
    g.set(CERAMIC, [.95, .5, .06], S2).slab(-.862, .68, -.462, .862, .694, .462, 0)
    text(g, 'REPLICATOR', -.76, .5, .4615, .085, SHELL, { ink: 1, pad: 0 })
    g.set(RUBBER, [.18, .18, .2], O).slab(.5, .3, .455, .78, .6, .468, .006)
    for (let i = 0; i < 5; i++) {
      g.slab(-.76 + i * .09, .16, .455, -.71 + i * .09, .36, .466, .004)
    }
    g.set(RUBBER, [.16, .16, .18], O).slab(.6, 1.18, .455, .82, 1.62, .47, .008)
    g.set(SCREEN, [1, 1, 1], { ex: on ? 20 : 0, grow: .02 })
    {
      const b = g.n
      ;[[.62, 1.36], [.8, 1.36], [.8, 1.6], [.62, 1.6]].forEach(([x, y], i) =>
        g.v([x, y, .4715], [0, 0, 1], i === 1 || i === 2 ? 1 : 0, i < 2 ? 1 : 0)
      )
      g.tri(b, b + 1, b + 2)
      g.tri(b, b + 2, b + 3)
      g.pane(1)
    }
    for (let i = 0; i < 3; i++) {
      g.set(CERAMIC, [[.35, .7, .4], [.9, .6, .15], [.8, .25, .15]][i], S2).cyl([.65 + i * .06, 1.26, .468], [
        .65 + i * .06,
        1.26,
        .484
      ], .02, .018, 14)
    }
    g.set(STEEL, [.8, .8, .82], O)
    for (const [x, col] of [[-.4, [.12, .5, .95]], [-.2, [1.1, .25, .6]]]) {
      g.set(STEEL, [.8, .8, .82], O).cyl([x, .3, -.46], [x, .3, -.54], .05, .05, 16).cyl([x, .3, -.54], [x, 0, -.54],
        .03, .03, 12)
      g.set(CERAMIC, col, S2).cyl([x, .14, -.54], [x, .2, -.54], .032, .032, 12, false)
    }
    g.set(RUBBER, [.15, .15, .16], O)
    for (let i = 0; i < 7; i++) g.slab(.1, .9 + i * .1, -.47, .7, .94 + i * .1, -.455, .003)
    g.solid = true
    g.hit(0, 1.06, 0, 1.74, 2.12, .94)
    if (on) c.lamp([0, 1.5, .55], [.62, .72, .78], 1, 5)
    c.use('replicator', PLATE, { f: [PLATE[0], PLATE[1], PLATE[2] - 1] })
  }
}))

export const headPiece = g => {
  g.set(CERAMIC, SHELL, S2).slab(-.07, .02, -.19, .07, .13, .19, .02)
  g.set(STEEL, [1.4, 1.4, 1.4], O).cyl([0, .02, 0], [0, -.05, 0], .03, .008, 14)
  g.set(LAMP, [.5, .85, 1], { rust: 0, grow: 0, ex: 1 }).cyl([0, .012, 0], [0, .02, 0], .042, .042, 16)
}
