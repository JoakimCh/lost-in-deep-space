// A cell in the brig: plate walls in frames, bars with a sliding door in a track, a lock that is either home or not, a
// bunk on brackets.
import { M } from './geo.js'
import { text } from './signs.js'
import { folded, mattress, pillow } from './bedding.js'
import { lavatory } from './pile.js'
import { diceFor, numberOf } from '../lib/chance.js'

// F: how far out the front stands, L to R: the doorway
const { STEEL, PANEL, FABRIC, CERAMIC, GLOW } = M
const BAR = [1.25, 1.27, 1.25]
const EDGE = [.62, .66, .66]
const S = { rust: .4, grow: .08 }
const NO = { rust: .05, grow: 0 }
const F = 1.75
const L = .3
const R = 1.12
const TOP = 2.12

export function cell(c) {
  const { g, r } = c
  const open = r.chance(.6)
  const q = diceFor('cell', c.seed, ...g.spot())
  const H = c.H - .06
  const paint = [[.5, .55, .5], [.52, .52, .47], [.42, .48, .52]][c.seed % 3]
  g.own(q)
  for (const s of [-1, 1]) {
    const x = s * 1.43
    g.set(PANEL, paint, { rust: .3, grow: .1 }).slab(x - .008, .05, .04, x + .008, H, F - .02, 0)
    g.set(STEEL, EDGE, S).slab(x - .03, 0, F - .035, x + .03, H, F + .035, .006)
    for (const y of [0, 1.18, H - .06]) {
      g.slab(x - .022, y, .04, x + .022, y + .06, F - .03, .004)
    }
    g.slab(x - .022, .06, .86, x + .022, H - .06, .92, .004)
  }
  // the front: bars let into a sill and a head, and the box the door hangs from
  g.set(STEEL, EDGE, S).slab(-1.4, 0, F - .035, L, .05, F + .035, .005).slab(R, 0, F - .035, 1.4, .05, F + .035, .005)
    .slab(L, 0, F - .03, R, .012, F + .03, .003).slab(-1.4, H - .06, F - .035, 1.4, H, F + .035, .005).slab(-1.4, TOP,
      F - .03, 1.4, TOP + .07, F + .03, .005)
  for (const x of [L, R]) g.slab(x - .02, 0, F - .025, x + .02, TOP, F + .025, .004)
  for (const [a, b] of [[-1.4, L - .02], [R + .02, 1.4]]) {
    g.slab(a, 1.12, F - .008, b, 1.17, F + .008, .002)
  }
  g.set(STEEL, BAR, S)
  const bar = (x, a, b, z) => g.cyl([x, a, z], [x, b, z], .013, .013, 6, false)
  for (let x = -1.3; x < 1.35; x += .14) {
    if (x < L - .04 || x > R + .04) bar(x, .05, TOP, F)
    bar(x, TOP + .07, H - .06, F)
  }
  // the track, in its housing
  g.set(PANEL, paint.map(v => v * .8), { rust: .3, grow: .08 }).slab(-.72, TOP - .035, F + .035, R + .1, TOP + .125,
    F + .105, .008)
  const dx = open ? -(R - L) + q.r(0, .1) : 0
  const z = F + .062
  const a = L + dx + .005
  const b = R + dx - .005
  g.set(STEEL, EDGE, S).slab(a, .03, z - .016, a + .045, TOP - .02, z + .016, .004).slab(b - .045, .03, z - .016, b,
    TOP - .02, z + .016, .004)
  for (const y of [.03, 1.02, 1.3, TOP - .07]) {
    g.slab(a + .045, y, z - .012, b - .045, y + .045, z + .012, .003)
  }
  // where the tray goes through, with its shelf
  g.set(STEEL, BAR, S)
  for (let i = 1; i < 6; i++) {
    const x = a + .045 + i * (b - a - .09) / 6
    bar(x, .075, 1.02, z)
    if (i < 2 || i > 4) bar(x, 1.065, 1.3, z)
    bar(x, 1.345, TOP - .07, z)
  }
  g.set(STEEL, EDGE, S).slab(a + .17, 1.06, z - .01, a + .18, 1.3, z + .01, 0).slab(b - .18, 1.06, z - .01, b - .17,
    1.3, z + .01, 0).slab(a + .18, 1.045, z - .05, b - .18, 1.06, z + .11, .003)
  g.set(PANEL, paint.map(v => v * .7), { rust: .25, grow: .05 }).slab(b - .16, .82, z - .03, b - .005, 1.0, z + .045,
    .008)
  g.set(STEEL, [1.6, 1.25, .7], NO).cyl([b - .08, .92, z + .045], [b - .08, .92, z + .05], .022, .021, 14)
  g.set(CERAMIC, [.01, .01, .01], NO).slab(b - .083, .905, z + .05, b - .077, .928, z + .0506, 0)
  g.set(STEEL, BAR, S).tube([[a + .09, .8, z + .012], [a + .09, .8, z + .05], [a + .09, 1.0, z + .05], [a + .09, 1.0,
    z + .012]], .008, 7)
  if (c.live) {
    g.set(GLOW, open ? [.05, .55, .14] : [.75, .07, .03], NO).cyl([R + .06, TOP + .045, F + .105], [R + .06, TOP + .045,
      F + .113], .011, .009, 10)
  }
  text(g, String(
    1 + (numberOf('cell number', c.seed, Math.round(g.pt([0, 0, 0])[0] * 2), Math.round(g.pt([0, 0, 0])[2] * 2)) % 24)
  ), (L + R) / 2, TOP + .045, F + .107, .085, [.05, .06, .06], { lamp: 1, ink: 2, pad: .3 })
  // the bunk: a pressed tray on two brackets, chained to the wall at its outer corners
  g.set(PANEL, paint.map(v => v * .75), { rust: .35, grow: .1 }).slab(-1.36, .4, .05, .12, .425, .76, .004).slab(-1.36,
    .37, .745, .12, .465, .76, .004).slab(.105, .37, .05, .12, .465, .745, .004)
  g.set(STEEL, EDGE, S)
  for (const x of [-1.15, -.1]) {
    g.slab(x - .02, .1, .04, x + .02, .4, .06, .003)
    g.tube([[x, .12, .06], [x, .385, .62]], .013, 7)
  }
  g.set(STEEL, BAR, S).tube([[.09, .46, .72], [.09, 1.25, .05]], .006, 6).tube([[-1.33, .46, .72], [-1.33, 1.25, .05]],
    .006, 6)
  g.back()
  mattress(g, r, -1.33, .08, .425, .1, .08, .72, .95)
  g.set(FABRIC, [.62, .58, .5], { rust: 0, grow: .3 })
  pillow(g, r, -1.08, .51, .4, 1.5708 + r.r(-.3, .3), .5, .34, .09)
  if (r.chance(.6)) folded(g, r, -.18, .52, .4, .36, .44)
  // nobody builds a cell whose door opens onto the next one's wall
  c.front?.((L + R) / 2, F + .1, .8, .7)
  // nothing to be had behind a locked door
  g.hit(-.62, .25, .4, 1.48, .5, .72)
  if (open) {
    g.hit(-.55, 1.1, F + .02, 1.7, 2.2, .13)
    g.hit(1.27, 1.1, F, .3, 2.2, .08)
  } else {
    g.hit(0, 1.1, F + .02, 2.86, 2.2, .13)
  }
  for (const s of [-1.43, 1.43]) g.hit(s, 1.1, .9, .06, 2.2, 1.7)
  lavatory(c, .72, open)
  if (r.chance(.5) && open) c.use('tally', [.6, 1.4, .1])
  if (r.chance(.4) && open) c.surf([-.6, .55, .4])
}
