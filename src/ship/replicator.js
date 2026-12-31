// The replicator: the ship's own machine that makes things, layer by layer, on a plate behind an open front. What it
// makes stands in src/game/replicator.js, which also moves the head and lets the thing grow.
// Stands free in the middle of its room (centre in src/plan/manifest.js), so it has a back as well: that is where the
// water and the coolant go in.
import { MATERIAL } from './geo.js'
import { PROPS } from './props.js'
import { alone } from './modern.js'
import { text } from './signs.js'

const { STEEL, RUBBER, LAMP, CERAMIC, SCREEN } = MATERIAL
const SHELL = [.93, .93, .9]
const PAINTED = { rust: .4, grow: .22, variant: 4 }
const WORN = { rust: .4, grow: .2 }
const DARK = [.28, .29, .31]
// the middle of the plate, and the height the head hangs at
export const PLATE = [0, .9, .1]
export const HEAD = 1.62

Object.assign(PROPS, alone({
  replicator(site) {
    const { geo } = site
    const on = site.lampState(1) > 0
    geo.solid = false
    geo.set(CERAMIC, SHELL, PAINTED)
    geo.slab(-.86, .06, -.46, .86, .84, .46, .07).slab(-.86, 1.74, -.46, .86, 2.12, .46, .09).slab(-.86, .8, -.46, -.56,
      1.78, .46, .05).slab(.56, .8, -.46, .86, 1.78, .46, .05).slab(-.6, .8, -.46, .6, 1.78, -.3, .02)
    geo.set(RUBBER, [.2, .2, .22], WORN).slab(-.8, 0, -.4, .8, .07, .4, .01)
    // the plate
    geo.set(CERAMIC, on ? [.96, .96, .94] : [.55, .55, .55], PAINTED).slab(-.565, .84, -.305, .565, 1.75, -.285, 0)
    geo.set(STEEL, [1.1, 1.1, 1.15], WORN).cyl([0, .84, .1], [0, .878, .1], .3, .3, 36).cyl([0, .878, .1], [0, PLATE[1],
      .1], .33, .33, 40)
    // the rails the head runs on
    geo.set(STEEL, [1.5, 1.5, 1.5], WORN)
    for (const z of [-.06, .26]) {
      geo.cyl([-.57, HEAD + .08, z], [.57, HEAD + .08, z], .011, .011, 8, false)
    }
    geo.set(on ? LAMP : RUBBER, on ? [.75, .92, 1] : DARK, { rust: 0, grow: 0, variant: on ? 1 : 0 }).slab(-.5, 1.728,
      .33, .5, 1.742, .37, 0).slab(-.5, 1.728, -.24, .5, 1.742, -.2, 0)
    geo.set(CERAMIC, [.95, .5, .06], PAINTED).slab(-.862, .68, -.462, .862, .694, .462, 0)
    text(geo, 'REPLICATOR', -.76, .5, .4615, .085, SHELL, { ink: 1, pad: 0 })
    geo.set(RUBBER, [.18, .18, .2], WORN).slab(.5, .3, .455, .78, .6, .468, .006)
    for (let i = 0; i < 5; i++) {
      geo.slab(-.76 + i * .09, .16, .455, -.71 + i * .09, .36, .466, .004)
    }
    geo.set(RUBBER, [.16, .16, .18], WORN).slab(.6, 1.18, .455, .82, 1.62, .47, .008)
    geo.set(SCREEN, [1, 1, 1], { variant: on ? 20 : 0, grow: .02 })
    {
      const vertexCount = geo.vertexCount
      ;[[.62, 1.36], [.8, 1.36], [.8, 1.6], [.62, 1.6]].forEach(([x, y], i) =>
        geo.vertex([x, y, .4715], [0, 0, 1], i === 1 || i === 2 ? 1 : 0, i < 2 ? 1 : 0)
      )
      geo.tri(vertexCount, vertexCount + 1, vertexCount + 2)
      geo.tri(vertexCount, vertexCount + 2, vertexCount + 3)
      geo.pane(1)
    }
    for (let i = 0; i < 3; i++) {
      geo.set(CERAMIC, [[.35, .7, .4], [.9, .6, .15], [.8, .25, .15]][i], PAINTED).cyl([.65 + i * .06, 1.26, .468], [
        .65 + i * .06,
        1.26,
        .484
      ], .02, .018, 14)
    }
    geo.set(STEEL, [.8, .8, .82], WORN)
    for (const [x, col] of [[-.4, [.12, .5, .95]], [-.2, [1.1, .25, .6]]]) {
      geo.set(STEEL, [.8, .8, .82], WORN).cyl([x, .3, -.46], [x, .3, -.54], .05, .05, 16).cyl([x, .3, -.54], [x, 0,
        -.54], .03, .03, 12)
      geo.set(CERAMIC, col, PAINTED).cyl([x, .14, -.54], [x, .2, -.54], .032, .032, 12, false)
    }
    geo.set(RUBBER, [.15, .15, .16], WORN)
    for (let i = 0; i < 7; i++) geo.slab(.1, .9 + i * .1, -.47, .7, .94 + i * .1, -.455, .003)
    geo.solid = true
    geo.hit(0, 1.06, 0, 1.74, 2.12, .94)
    if (on) site.lamp([0, 1.5, .55], [.62, .72, .78], 1, 5)
    site.use('replicator', PLATE, { facing: [PLATE[0], PLATE[1], PLATE[2] - 1] })
  }
}))

export const headPiece = geo => {
  geo.set(CERAMIC, SHELL, PAINTED).slab(-.07, .02, -.19, .07, .13, .19, .02)
  geo.set(STEEL, [1.4, 1.4, 1.4], WORN).cyl([0, .02, 0], [0, -.05, 0], .03, .008, 14)
  geo.set(LAMP, [.5, .85, 1], { rust: 0, grow: 0, variant: 1 }).cyl([0, .012, 0], [0, .02, 0], .042, .042, 16)
}
