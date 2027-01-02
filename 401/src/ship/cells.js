// A cell in the brig: plate walls in frames, bars with a sliding door in a track, a lock that is either home or not, a
// bunk on brackets.
import { MATERIAL } from './geo.js'
import { text } from './signs.js'
import { folded, mattress, pillow } from './bedding.js'
import { lavatory } from './pile.js'
import { diceFor, numberOf } from '../lib/chance.js'

// F: how far out the front stands, L to R: the doorway
const { STEEL, PANEL, FABRIC, CERAMIC, GLOW } = MATERIAL
const BAR = [1.25, 1.27, 1.25]
const EDGE = [.62, .66, .66]
const RUSTY = { rust: .4, grow: .08 }
const WORN = { rust: .05, grow: 0 }
const FRONT = 1.75
const DOOR_LEFT = .3
const DOOR_RIGHT = 1.12
const TOP = 2.12

export function cell(site) {
  const { geo, dice: ownDice } = site
  const open = ownDice.chance(.6)
  const dice = diceFor('cell', site.seed, ...geo.spot())
  const height = site.height - .06
  const paint = [[.5, .55, .5], [.52, .52, .47], [.42, .48, .52]][site.seed % 3]
  geo.own(dice)
  for (const side of [-1, 1]) {
    const x = side * 1.43
    geo.set(PANEL, paint, { rust: .3, grow: .1 }).slab(x - .008, .05, .04, x + .008, height, FRONT - .02, 0)
    geo.set(STEEL, EDGE, RUSTY).slab(x - .03, 0, FRONT - .035, x + .03, height, FRONT + .035, .006)
    for (const y of [0, 1.18, height - .06]) {
      geo.slab(x - .022, y, .04, x + .022, y + .06, FRONT - .03, .004)
    }
    geo.slab(x - .022, .06, .86, x + .022, height - .06, .92, .004)
  }
  // the front: bars let into a sill and a head, and the box the door hangs from
  geo.set(STEEL, EDGE, RUSTY).slab(-1.4, 0, FRONT - .035, DOOR_LEFT, .05, FRONT + .035, .005).slab(DOOR_RIGHT, 0,
    FRONT - .035, 1.4, .05, FRONT + .035, .005)
    .slab(DOOR_LEFT, 0, FRONT - .03, DOOR_RIGHT, .012, FRONT + .03, .003).slab(-1.4, height - .06, FRONT - .035, 1.4,
      height, FRONT + .035, .005).slab(-1.4, TOP, FRONT - .03, 1.4, TOP + .07, FRONT + .03, .005)
  for (const x of [DOOR_LEFT, DOOR_RIGHT]) geo.slab(x - .02, 0, FRONT - .025, x + .02, TOP, FRONT + .025, .004)
  for (const [index, width] of [[-1.4, DOOR_LEFT - .02], [DOOR_RIGHT + .02, 1.4]]) {
    geo.slab(index, 1.12, FRONT - .008, width, 1.17, FRONT + .008, .002)
  }
  geo.set(STEEL, BAR, RUSTY)
  const bar = (x, bottom, top, z) => geo.cyl([x, bottom, z], [x, top, z], .013, .013, 6, false)
  for (let x = -1.3; x < 1.35; x += .14) {
    if (x < DOOR_LEFT - .04 || x > DOOR_RIGHT + .04) bar(x, .05, TOP, FRONT)
    bar(x, TOP + .07, height - .06, FRONT)
  }
  // the track, in its housing
  geo.set(PANEL, paint.map(v => v * .8), { rust: .3, grow: .08 }).slab(-.72, TOP - .035, FRONT + .035, DOOR_RIGHT + .1,
    TOP + .125, FRONT + .105, .008)
  const dx = open ? -(DOOR_RIGHT - DOOR_LEFT) + dice.between(0, .1) : 0
  const z = FRONT + .062
  const left = DOOR_LEFT + dx + .005
  const right = DOOR_RIGHT + dx - .005
  geo.set(STEEL, EDGE, RUSTY).slab(left, .03, z - .016, left + .045, TOP - .02, z + .016, .004).slab(right - .045, .03,
    z - .016, right, TOP - .02, z + .016, .004)
  for (const y of [.03, 1.02, 1.3, TOP - .07]) {
    geo.slab(left + .045, y, z - .012, right - .045, y + .045, z + .012, .003)
  }
  // where the tray goes through, with its shelf
  geo.set(STEEL, BAR, RUSTY)
  for (let i = 1; i < 6; i++) {
    const x = left + .045 + i * (right - left - .09) / 6
    bar(x, .075, 1.02, z)
    if (i < 2 || i > 4) bar(x, 1.065, 1.3, z)
    bar(x, 1.345, TOP - .07, z)
  }
  geo.set(STEEL, EDGE, RUSTY).slab(left + .17, 1.06, z - .01, left + .18, 1.3, z + .01, 0).slab(right - .18, 1.06,
    z - .01, right - .17, 1.3, z + .01, 0).slab(left + .18, 1.045, z - .05, right - .18, 1.06, z + .11, .003)
  geo.set(PANEL, paint.map(v => v * .7), { rust: .25, grow: .05 }).slab(right - .16, .82, z - .03, right - .005, 1.0,
    z + .045, .008)
  geo.set(STEEL, [1.6, 1.25, .7], WORN).cyl([right - .08, .92, z + .045], [right - .08, .92, z + .05], .022, .021, 14)
  geo.set(CERAMIC, [.01, .01, .01], WORN).slab(right - .083, .905, z + .05, right - .077, .928, z + .0506, 0)
  geo.set(STEEL, BAR, RUSTY).tube([[left + .09, .8, z + .012], [left + .09, .8, z + .05], [left + .09, 1.0, z + .05], [
    left + .09,
    1.0,
    z + .012
  ]], .008, 7)
  if (site.live) {
    geo.set(GLOW, open ? [.05, .55, .14] : [.75, .07, .03], WORN).cyl([DOOR_RIGHT + .06, TOP + .045, FRONT + .105], [
      DOOR_RIGHT + .06,
      TOP + .045,
      FRONT + .113
    ], .011, .009, 10)
  }
  text(geo, String(
    1 +
      (numberOf('cell number', site.seed, Math.round(geo.point([0, 0, 0])[0] * 2),
        Math.round(geo.point([0, 0, 0])[2] * 2)) % 24)
  ), (DOOR_LEFT + DOOR_RIGHT) / 2, TOP + .045, FRONT + .107, .085, [.05, .06, .06], { lamp: 1, ink: 2, pad: .3 })
  // the bunk: a pressed tray on two brackets, chained to the wall at its outer corners
  geo.set(PANEL, paint.map(v => v * .75), { rust: .35, grow: .1 }).slab(-1.36, .4, .05, .12, .425, .76, .004).slab(
    -1.36,
    .37,
    .745,
    .12,
    .465,
    .76,
    .004
  ).slab(.105, .37, .05, .12, .465, .745, .004)
  geo.set(STEEL, EDGE, RUSTY)
  for (const x of [-1.15, -.1]) {
    geo.slab(x - .02, .1, .04, x + .02, .4, .06, .003)
    geo.tube([[x, .12, .06], [x, .385, .62]], .013, 7)
  }
  geo.set(STEEL, BAR, RUSTY).tube([[.09, .46, .72], [.09, 1.25, .05]], .006, 6).tube([[-1.33, .46, .72], [-1.33, 1.25,
    .05]], .006, 6)
  geo.back()
  mattress(geo, ownDice, -1.33, .08, .425, .1, .08, .72, .95)
  geo.set(FABRIC, [.62, .58, .5], { rust: 0, grow: .3 })
  pillow(geo, ownDice, -1.08, .51, .4, 1.5708 + ownDice.between(-.3, .3), .5, .34, .09)
  if (ownDice.chance(.6)) folded(geo, ownDice, -.18, .52, .4, .36, .44)
  // nobody builds a cell whose door opens onto the next one's wall
  site.front?.((DOOR_LEFT + DOOR_RIGHT) / 2, FRONT + .1, .8, .7)
  // nothing to be had behind a locked door
  geo.hit(-.62, .25, .4, 1.48, .5, .72)
  if (open) {
    geo.hit(-.55, 1.1, FRONT + .02, 1.7, 2.2, .13)
    geo.hit(1.27, 1.1, FRONT, .3, 2.2, .08)
  } else {
    geo.hit(0, 1.1, FRONT + .02, 2.86, 2.2, .13)
  }
  for (const index of [-1.43, 1.43]) geo.hit(index, 1.1, .9, .06, 2.2, 1.7)
  lavatory(site, .72, open)
  if (ownDice.chance(.5) && open) site.use('tally', [.6, 1.4, .1])
  if (ownDice.chance(.4) && open) site.surf([-.6, .52, .4])
}
