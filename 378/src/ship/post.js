// A station of the pneumatic post: a white housing with an address screen and keys, a round port to send from, a tray
// where things arrive, two pipes up through the deck.
// The machine is the ship's own. The list taped to it and the pencil on a string came later. 1.24 wide, 34 cm deep.
// Origin at the foot of the wall.
import { MATERIAL, curve } from './geo.js'
import { text } from './signs.js'

const { STEEL, FABRIC, CERAMIC, TIMBER, PAPER, RUBBER, LAMP } = MATERIAL
const BRASS = [2, 1.42, .66]
const WORN = { rust: .12, grow: .12 }
const SHELL = [.93, .93, .9]
const PAINTED = { rust: .35, grow: .16, variant: 4 }
const DARK = [.16, .17, .19]

export function capsule(geo, x, y, z, segments = 14) {
  geo.set(CERAMIC, [.62, .6, .5], { rust: 0, grow: 0, variant: 2 }).cyl([x, y - .062, z], [x, y + .062, z], .031, .031,
    segments)
  geo.set(FABRIC, [.5, .16, .1], { rust: 0, grow: 0 })
  for (const side of [-1, 1]) geo.cyl([x, y + side * .062, z], [x, y + side * .082, z], .038, .038, segments)
  geo.set(STEEL, BRASS, { rust: 0, grow: 0 })
  for (const side of [-1, 1]) geo.cyl([x, y + side * .082, z], [x, y + side * .092, z], .024, .02, segments)
}

export function post(site, geo, dice) {
  // it runs on air and very little else, also where the lights are out
  const segments = geo.low ? 14 : 24
  const depth = .15
  const address = site.addr || ''
  const on = true
  geo.tough = true
  // the seam between the pipe side and the address side
  geo.set(CERAMIC, SHELL, PAINTED).slab(-.6, .76, 0, .6, 1.98, depth, .04)
  geo.set(RUBBER, DARK, WORN).slab(-.045, .82, depth - .01, -.037, 1.92, depth + .002, 0)
  // into the wall below the pipes that run along it
  for (const x of [-.42, -.16]) {
    geo.set(CERAMIC, SHELL, PAINTED).tube(
      curve([[x, 1.97, .085], [x, 2.09, .085], [x, 2.17, .07], [x, 2.21, .02], [x, 2.215, -.03]], geo.low ? 7 : 12),
      .048,
      segments
    )
    geo.set(RUBBER, DARK, WORN).cyl([x, 1.975, .085], [x, 2.01, .085], .06, .06, segments).cyl([x, 2.214, 0], [x, 2.214,
      .032], .068, .062, segments)
  }
  // the port, and the hood that things drop out of
  geo.set(STEEL, [1.5, 1.5, 1.5], WORN).push().move(-.29, 1.5, depth).rotX(Math.PI / 2).lathe(0, 0, 0, [[.062, .012], [
    .07,
    .034
  ], [.098, .034], [.11, .02], [.112, 0]], segments).pop()
  geo.set(RUBBER, [.05, .05, .055], { rust: 0, grow: 0 }).cyl([-.29, 1.5, depth], [-.29, 1.5, depth + .004], .064, .064,
    segments)
  geo.set(LAMP, on ? [.25, .9, .45] : [.1, .1, .1], { rust: 0, grow: 0, variant: on ? 1 : 0 }).slab(-.33, 1.655, depth,
    -.25, 1.665, depth + .004, .001)
  text(geo, 'SEND', -.29, 1.71, depth + .003, .042, SHELL, { ink: 1, pad: .1 })
  geo.set(CERAMIC, SHELL, PAINTED).slab(-.42, 1.1, depth - .02, -.16, 1.23, .31, .03)
  geo.set(RUBBER, [.05, .05, .055], { rust: 0, grow: 0 }).slab(-.385, 1.095, depth + .01, -.195, 1.101, .285, 0)
  text(geo, 'ARRIVALS', -.29, 1.17, .313, .034, SHELL, { ink: 1, pad: .1 })
  geo.set(CERAMIC, SHELL, PAINTED).slab(-.52, .8, depth - .02, -.06, .835, .34, .012).slab(-.52, .83, .325, -.06, .885,
    .34, .006)
    .slab(-.52, .83, depth - .01, -.505, .885, .33, .005).slab(-.075, .83, depth - .01, -.06, .885, .33, .005)
  geo.set(FABRIC, [.22, .3, .26], WORN).slab(-.503, .833, depth, -.077, .839, .324, .001)
  // the address: a screen, and keys under it
  geo.set(RUBBER, DARK, WORN).slab(.02, 1.5, depth - .01, .54, 1.86, depth + .012, .012)
  if (on) {
    const BACK = [.004, .02, .01]
    const z = depth + .014
    for (const [str, y, index] of [['THIS STATION', 1.812, .034], [address, 1.752, .062], ['SEND TO', 1.672, .034], [
      '--:---',
      1.612,
      .062
    ], ['READY', 1.545, .034]]) {
      text(geo, str, .28, y, z, index, BACK, { lamp: 1, ink: 2, width: .48, pad: .15 })
    }
  }
  for (let i = 0; i < 15; i++) {
    const x = .068 + i % 5 * .106
    const y = 1.42 - (i / 5 | 0) * .078
    const go = i === 14
    geo.set(CERAMIC, go ? [.2, .62, .36] : i === 10 ? [.75, .3, .16] : [.84, .84, .8], { rust: 0, grow: .05,
      variant: 2 })
      .slab(x - .042, y - .029, depth - .004, x + .042, y + .029, depth + .013, .006)
    text(geo, i < 10 ? String((i + 1) % 10) : ['C', 'A', '-', 'Z', 'OK'][i - 10], x, y, depth + .0145, .034,
      go ? [.2, .62, .36] : i === 10 ? [.75, .3, .16] : [.84, .84, .8], { ink: go || i === 10 ? 0 : 1, pad: 0 })
  }
  geo.set(RUBBER, [.07, .07, .08], { rust: 0, grow: .05 }).slab(.04, .86, depth - .005, .52, 1.12, depth + .003, .002)
  geo.set(CERAMIC, SHELL, PAINTED).slab(.03, .845, depth - .01, .53, .868, .235, .006).slab(.03, .925, .222, .53, .94,
    .232, .004)
  for (const x of [.03, .52]) geo.slab(x, .86, depth - .01, x + .01, .94, .232, .002)
  for (let i = 0; i < 5; i++) {
    if (!dice.chance(.3)) capsule(geo, .09 + i * .095, .962, .192, segments)
  }
  // what people added
  geo.set(PAPER, [1.05, 1, .85], { rust: .2, variant: 1, grow: .05 }).push().move(-.51, 1.36, depth + .002).rotZ(
    dice.between(-.05, .05)
  )
    .slab(-.06, -.11, 0, .06, .11, .002, 0)
  geo.set(PAPER, [1.3, 1.15, .7], { rust: 0, grow: 0 }).slab(-.03, .095, .002, .03, .125, .003, 0).pop()
  geo.set(TIMBER, [2, 1.3, .3], { rust: 0, grow: 0 }).cyl([.575, 1.17, depth + .012], [.578, 1.03, depth + .014], .004,
    .004, 6)
  geo.set(FABRIC, [.8, .75, .6], { rust: 0, grow: 0 }).tube(
    curve([[.575, 1.17, depth + .012], [.59, 1.3, depth + .01], [.572, 1.47, depth + .004]], 8),
    .0015,
    4
  )
  geo.tough = false
  geo.hit(0, 1.36, .1, 1.22, 1.24, .22)
  site.use('post', [-.29, 1.35, .22], { facing: [0, 0, -1] })
}
