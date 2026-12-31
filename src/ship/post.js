// A station of the pneumatic post: a white housing with an address screen and keys, a round port to send from, a tray
// where things arrive, two pipes up through the deck.
// The machine is the ship's own. The list taped to it and the pencil on a string came later. 1.24 wide, 34 cm deep.
// Origin at the foot of the wall.
import { M, curve } from './geo.js'
import { text } from './signs.js'

const { STEEL, FABRIC, CERAMIC, TIMBER, PAPER, RUBBER, LAMP } = M
const BRASS = [2, 1.42, .66]
const OK = { rust: .12, grow: .12 }
const SHELL = [.93, .93, .9]
const S2 = { rust: .35, grow: .16, ex: 4 }
const DARK = [.16, .17, .19]

export function capsule(g, x, y, z, n = 14) {
  g.set(CERAMIC, [.62, .6, .5], { rust: 0, grow: 0, ex: 2 }).cyl([x, y - .062, z], [x, y + .062, z], .031, .031, n)
  g.set(FABRIC, [.5, .16, .1], { rust: 0, grow: 0 })
  for (const s of [-1, 1]) g.cyl([x, y + s * .062, z], [x, y + s * .082, z], .038, .038, n)
  g.set(STEEL, BRASS, { rust: 0, grow: 0 })
  for (const s of [-1, 1]) g.cyl([x, y + s * .082, z], [x, y + s * .092, z], .024, .02, n)
}

export function post(c, g, r) {
  // it runs on air and very little else, also where the lights are out
  const n = g.low ? 14 : 24
  const F = .15
  const addr = c.addr || ''
  const on = true
  g.tough = true
  // the seam between the pipe side and the address side
  g.set(CERAMIC, SHELL, S2).slab(-.6, .76, 0, .6, 1.98, F, .04)
  g.set(RUBBER, DARK, OK).slab(-.045, .82, F - .01, -.037, 1.92, F + .002, 0)
  // into the wall below the pipes that run along it
  for (const x of [-.42, -.16]) {
    g.set(CERAMIC, SHELL, S2).tube(
      curve([[x, 1.97, .085], [x, 2.09, .085], [x, 2.17, .07], [x, 2.21, .02], [x, 2.215, -.03]], g.low ? 7 : 12),
      .048,
      n
    )
    g.set(RUBBER, DARK, OK).cyl([x, 1.975, .085], [x, 2.01, .085], .06, .06, n).cyl([x, 2.214, 0], [x, 2.214, .032],
      .068, .062, n)
  }
  // the port, and the hood that things drop out of
  g.set(STEEL, [1.5, 1.5, 1.5], OK).push().move(-.29, 1.5, F).rotX(Math.PI / 2).lathe(0, 0, 0, [[.062, .012], [.07,
    .034], [.098, .034], [.11, .02], [.112, 0]], n).pop()
  g.set(RUBBER, [.05, .05, .055], { rust: 0, grow: 0 }).cyl([-.29, 1.5, F], [-.29, 1.5, F + .004], .064, .064, n)
  g.set(LAMP, on ? [.25, .9, .45] : [.1, .1, .1], { rust: 0, grow: 0, ex: on ? 1 : 0 }).slab(-.33, 1.655, F, -.25,
    1.665, F + .004, .001)
  text(g, 'SEND', -.29, 1.71, F + .003, .042, SHELL, { ink: 1, pad: .1 })
  g.set(CERAMIC, SHELL, S2).slab(-.42, 1.1, F - .02, -.16, 1.23, .31, .03)
  g.set(RUBBER, [.05, .05, .055], { rust: 0, grow: 0 }).slab(-.385, 1.095, F + .01, -.195, 1.101, .285, 0)
  text(g, 'ARRIVALS', -.29, 1.17, .313, .034, SHELL, { ink: 1, pad: .1 })
  g.set(CERAMIC, SHELL, S2).slab(-.52, .8, F - .02, -.06, .835, .34, .012).slab(-.52, .83, .325, -.06, .885, .34, .006)
    .slab(-.52, .83, F - .01, -.505, .885, .33, .005).slab(-.075, .83, F - .01, -.06, .885, .33, .005)
  g.set(FABRIC, [.22, .3, .26], OK).slab(-.503, .833, F, -.077, .839, .324, .001)
  // the address: a screen, and keys under it
  g.set(RUBBER, DARK, OK).slab(.02, 1.5, F - .01, .54, 1.86, F + .012, .012)
  if (on) {
    const BG = [.004, .02, .01]
    const z = F + .014
    for (const [s, y, h] of [['THIS STATION', 1.812, .034], [addr, 1.752, .062], ['SEND TO', 1.672, .034], ['--:---',
      1.612, .062], ['READY', 1.545, .034]])
    {
      text(g, s, .28, y, z, h, BG, { lamp: 1, ink: 2, width: .48, pad: .15 })
    }
  }
  for (let i = 0; i < 15; i++) {
    const x = .068 + i % 5 * .106
    const y = 1.42 - (i / 5 | 0) * .078
    const go = i === 14
    g.set(CERAMIC, go ? [.2, .62, .36] : i === 10 ? [.75, .3, .16] : [.84, .84, .8], { rust: 0, grow: .05, ex: 2 })
      .slab(x - .042, y - .029, F - .004, x + .042, y + .029, F + .013, .006)
    text(g, i < 10 ? String((i + 1) % 10) : ['C', 'A', '-', 'Z', 'OK'][i - 10], x, y, F + .0145, .034,
      go ? [.2, .62, .36] : i === 10 ? [.75, .3, .16] : [.84, .84, .8], { ink: go || i === 10 ? 0 : 1, pad: 0 })
  }
  g.set(RUBBER, [.07, .07, .08], { rust: 0, grow: .05 }).slab(.04, .86, F - .005, .52, 1.12, F + .003, .002)
  g.set(CERAMIC, SHELL, S2).slab(.03, .845, F - .01, .53, .868, .235, .006).slab(.03, .925, .222, .53, .94, .232, .004)
  for (const x of [.03, .52]) g.slab(x, .86, F - .01, x + .01, .94, .232, .002)
  for (let i = 0; i < 5; i++) {
    if (!r.chance(.3)) capsule(g, .09 + i * .095, .962, .192, n)
  }
  // what people added
  g.set(PAPER, [1.05, 1, .85], { rust: .2, ex: 1, grow: .05 }).push().move(-.51, 1.36, F + .002).rotZ(r.r(-.05, .05))
    .slab(-.06, -.11, 0, .06, .11, .002, 0)
  g.set(PAPER, [1.3, 1.15, .7], { rust: 0, grow: 0 }).slab(-.03, .095, .002, .03, .125, .003, 0).pop()
  g.set(TIMBER, [2, 1.3, .3], { rust: 0, grow: 0 }).cyl([.575, 1.17, F + .012], [.578, 1.03, F + .014], .004, .004, 6)
  g.set(FABRIC, [.8, .75, .6], { rust: 0, grow: 0 }).tube(
    curve([[.575, 1.17, F + .012], [.59, 1.3, F + .01], [.572, 1.47, F + .004]], 8),
    .0015,
    4
  )
  g.tough = false
  g.hit(0, 1.36, .1, 1.22, 1.24, .22)
  c.use('post', [-.29, 1.35, .22], { f: [0, 0, -1] })
}
