// What a big kitchen cooks with: the range with its burners and grates, pans on their rail, the tilting kettle, the
// fronts of the ovens, and steel sinks with a bottom to them.
import { made } from './made.js'
import { MATERIAL, curve } from './geo.js'
import { diceFor } from '../lib/chance.js'
import { TAU } from '../lib/numbers.js'

const { STEEL, CERAMIC, LAMP, PAPER, RUBBER } = MATERIAL
const RUSTY = { rust: .4, grow: .1 }
const WORN = { rust: .2, grow: .08 }
const BRIGHT = [1.35, 1.35, 1.32]
const IRON = [.2, .2, .2]
const COPPER = [1.9, 1, .55]
const BLACK = [.05, .05, .05]
const CLEAN = { rust: 0, grow: .05 }

function knob(geo, x, y, z, angle, radius0 = .026) {
  geo.set(STEEL, BRIGHT, WORN).cyl([x, y, z], [x, y, z + .006], radius0 * 1.35, radius0 * 1.35, 12)
  geo.set(CERAMIC, BLACK, CLEAN).cyl([x, y, z + .006], [x, y, z + .034], radius0, radius0 * .82, 9)
  geo.push().move(x, y, z + .034).rotZ(angle)
  geo.set(CERAMIC, [.85, .83, .76], CLEAN).slab(-.0025, .004, 0, .0025, radius0 * .8, .002, 0)
  geo.pop()
}

export function burners(...args) {
  return made('iron', drawBurners, args)
}

// one plate of the range, 1.2 wide, two fires on this side: its front at z .62, its top at .9
function drawBurners(site, u) {
  site.geo.loose(diceFor('hob', site.seed, ...site.geo.spot([u, .9, .3])), (geo, dice) => {
    geo.set(CERAMIC, [.045, .045, .05], { rust: .2, grow: .06, variant: 4 }).slab(u - .54, .9, .06, u + .54, .906, .55,
      0)
    geo.set(STEEL, BRIGHT, RUSTY)
    for (const [x0, z0, x1, z1] of [[-.56, .045, .56, .06], [-.56, .55, .56, .565], [-.56, .06, -.54, .55], [
      .54,
      .06,
      .56,
      .55
    ]]) {
      geo.slab(u + x0, .898, z0, u + x1, .914, z1, 0)
    }
    for (const place of [-.27, .27]) {
      const x = u + place
      const z = .305
      geo.set(STEEL, [.5, .5, .48], RUSTY).cyl([x, .905, z], [x, .918, z], .075, .07, 12)
      geo.set(STEEL, IRON, { rust: .7, grow: .04 }).cyl([x, .918, z], [x, .93, z], .052, .046, 12)
      const height = .952
      const width = .226
      for (const side of [-1, 1]) {
        geo.slab(x - width, height - .016, z + side * width - .007, x + width, height, z + side * width + .007, 0).slab(
          x + side * width - .007,
          height - .016,
          z - width,
          x + side * width + .007,
          height,
          z + width,
          0
        )
      }
      for (const side of [-1, 1]) {
        for (const depth of [-.075, .075]) {
          geo.slab(x + (side < 0 ? -width : .05), height - .014, z + depth - .005, x + (side < 0 ? -.05 : width),
            height, z + depth + .005, 0).slab(
              x + depth - .005,
              height - .014,
              z + (side < 0 ? -width : .05),
              x + depth + .005,
              height,
              z + (side < 0 ? -.05 : width),
              0
            )
        }
      }
      for (const leftRight of [-1, 1]) {
        for (const side of [-1, 1]) {
          geo.slab(x + leftRight * width - .01, .905, z + side * width - .01, x + leftRight * width + .01, height,
            z + side * width + .01, 0)
        }
      }
    }
    // the front: a sloping row of knobs, the oven door with its window, the slots under it
    geo.set(STEEL, BRIGHT, RUSTY).slab(u - .59, .75, .62, u + .59, .868, .634, 0)
    for (let j = 0; j < 4; j++) {
      knob(geo, u - .36 + j * .24, .812, .634, dice.chance(.25) ? dice.between(-2, 2) : 0)
    }
    geo.set(STEEL, [.95, .95, .92], RUSTY).slab(u - .5, .2, .62, u + .5, .725, .65, .008)
    geo.set(STEEL, BRIGHT, RUSTY).slab(u - .36, .29, .65, u + .36, .57, .656, 0)
    geo.set(CERAMIC, [.03, .03, .035], CLEAN).slab(u - .33, .315, .656, u + .33, .545, .659, 0)
    geo.set(STEEL, BRIGHT, WORN).cyl([u - .43, .665, .705], [u + .43, .665, .705], .013, .013, 10)
    for (const place of [-.38, .38]) {
      geo.cyl([u + place, .665, .65], [u + place, .665, .705], .009, .009, 8)
    }
    geo.set(STEEL, [.3, .3, .3], RUSTY)
    for (let j = 0; j < 4; j++) {
      geo.slab(u - .44, .118 + j * .018, .618, u + .44, .126 + j * .018, .624, 0)
    }
  })
}

export function flue(...args) {
  return made('iron', drawFlue, args)
}

// the slots down the middle, where the ovens breathe out
function drawFlue(site, from, to) {
  site.geo.loose(diceFor('sink', site.seed, ...site.geo.spot([0, .9, 0])), geo => {
    geo.set(STEEL, BRIGHT, RUSTY).slab(from + .02, .9, -.04, to - .02, .985, .04, .006)
    geo.set(STEEL, [.1, .1, .1], RUSTY)
    for (let x = from + .1; x < to - .12; x += .075) {
      geo.slab(x, .984, -.022, x + .05, .987, .022, 0)
    }
  })
}

// one thing on the rail: a pan by its handle, a pot, a ladle or a sieve
export function hang(site, x, y, z) {
  site.geo.loose(diceFor('pan', site.seed, ...site.geo.spot([x, y, z])), (geo, dice) => {
    const key = dice.weighted({ pan: 5, pot: 2, ladle: 3, sieve: 1 })
    const tint = dice.chance(.35) ? COPPER : dice.chance(.5) ? [.16, .16, .16] : BRIGHT
    const worn = { rust: tint[0] < .3 ? .5 : .15, grow: .06 }
    geo.push().move(x, y, z).rotY(dice.between(-.35, .35) + (dice.chance(.5) ? Math.PI : 0))
    geo.set(STEEL, BRIGHT, WORN).tube([[0, .016, -.004], [0, .018, .012], [0, -.004, .018], [0, -.04, .003], [0, -.052,
      -.006], [0, -.044, -.016]], .0028, 5)
    if (key === 'ladle' || key === 'sieve') {
      const list = dice.between(.26, .36)
      const height = key === 'ladle' ? .045 : .075
      geo.set(STEEL, BRIGHT, WORN).slab(-.009, -list, -.002, .009, -.04, .001, 0)
      geo.push().move(0, -list - height * .75, .012).rotX(Math.PI / 2 - .5)
      geo.lathe(0, -height * .5, 0, [[0, 0], [height * .6, height * .1], [height * .92, height * .45], [height,
        height * .8], [height * .95, height * .8], [height * .86, height * .46], [height * .55, height * .16], [0,
        height * .08]], 18)
      geo.pop()
    } else {
      const height = key === 'pan' ? dice.between(.1, .155) : dice.between(.075, .1)
      const distance = key === 'pan' ? .038 : height * 1.15
      const list = dice.between(.15, .19)
      const width = key === 'pan' ? .8 : .97
      geo.set(STEEL, tint === COPPER ? [.7, .55, .35] : [.5, .5, .5], worn).tube([[0, -.042, 0], [0, -.05 - list * .5,
        .004], [0, -.045 - list, distance * .5 - .012]], .0065, 7)
      geo.push().move(0, -.04 - list - height, 0).rotX(Math.PI / 2)
      const farY = -distance / 2
      geo.set(STEEL, tint, worn).lathe(0, farY, 0, [[0, 0], [height * width, 0], [height * (width + .06), .006], [
        height,
        distance
      ], [height * 1.03, distance + .002]], 18)
      geo.set(STEEL, tint === COPPER ? [1.1, 1.1, 1.05] : tint, worn).lathe(0, farY, 0, [[height * 1.03,
        distance + .002], [height * .985, distance - .001], [
        height * (width + .03),
        .008
      ], [height * width * .95, .004], [0, .004]], 18)
      geo.pop()
    }
    geo.pop()
  })
}

export function kettle(...args) {
  return made('iron', drawKettle, args)
}

function drawKettle(site, x, z) { // the size of a man, hung between two posts, tipped with the wheel
  site.geo.loose(diceFor('oven', site.seed, ...site.geo.spot([x, .5, z])), (geo, dice) => {
    const on = site.lampState(.3)
    const lid = dice.chance(.45) ? 0 : dice.between(1.1, 1.5)
    const depth = .37
    for (const side of [-1, 1]) {
      geo.set(STEEL, [1.15, 1.15, 1.12], RUSTY).slab(x + side * .47 - .07, .04, z - .2, x + side * .47 + .07, .86,
        z + .2, .014)
        .slab(x + side * .47 - .09, 0, z - .24, x + side * .47 + .09, .04, z + .24, .006)
      geo.set(STEEL, IRON, RUSTY).cyl([x + side * .37, .66, z], [x + side * .41, .66, z], .055, .055, 16)
    }
    // what was left has dried on
    geo.set(STEEL, BRIGHT, { rust: .25, grow: .06 }).lathe(x, 0, z, [[0, .24], [.13, .255], [.26, .32], [.345, .44], [
      .36,
      .56
    ], [.36, .77], [.375, .775], [.375, .8], [.36, .81], [.36, .86], [depth + .012, .864], [depth + .012, .878], [.35,
      .878]], 32)
    geo.set(STEEL, [.75, .75, .72], { rust: .35, grow: .05 }).lathe(x, 0, z, [[.35, .878], [.342, .8], [.335, .56], [
      .31,
      .44
    ], [.22, .345], [0, .31]], 28)
    geo.set(CERAMIC, [.11, .075, .04], { rust: 0, grow: .3, variant: 4 }).lathe(x, 0, z, [[.327, .43], [.2, .425], [0,
      .424]], 24)
    geo.push().move(x, .884, z - depth - .004).rotX(-lid)
    geo.set(STEEL, BRIGHT, RUSTY).lathe(0, 0, depth + .004,
      [[0, .014], [.15, .017], [.3, .012], [depth + .01, .004], [depth + .01, -.004]].reverse(), 30)
    geo.lathe(0, 0, depth + .004, [[depth + .01, -.004], [.3, .001], [.15, .006], [0, .004]].reverse(), 24)
    geo.tube(
      curve([[-.1, .012, depth * 1.72], [-.1, .06, depth * 1.75], [.1, .06, depth * 1.75], [.1, .012, depth * 1.72]],
        9),
      .009,
      7
    )
    geo.pop()
    geo.set(STEEL, IRON, RUSTY).cyl([x - .09, .884, z - depth - .004], [x + .09, .884, z - depth - .004], .014, .014, 9)
    geo.set(STEEL, BRIGHT, WORN).cyl([x, .4, z + .3], [x, .36, z + .43], .032, .03, 14).cyl([x, .38, z + .42], [x, .29,
      z + .435], .028, .028, 14).cyl([x, .4, z + .41], [x, .46, z + .425], .008, .008, 7)
    geo.set(RUBBER, [.3, .3, .3], CLEAN).cyl([x - .05, .465, z + .426], [x + .05, .465, z + .426], .011, .011, 8)
    const farX = x + .47
    const farZ = z + .2
    geo.set(STEEL, IRON, RUSTY).cyl([farX, .66, farZ], [farX, .66, farZ + .06], .013, .013, 8)
    const points = Array.from({ length: 25 },
      (_, i) => [farX + Math.cos(i * TAU / 24) * .105, .66 + Math.sin(i * TAU / 24) * .105, farZ + .055])
    geo.tube(points, .009, 7)
    for (let i = 0; i < 3; i++) {
      geo.cyl([farX, .66, farZ + .055], [farX + Math.cos(i * TAU / 3 + .4) * .1, .66 + Math.sin(i * TAU / 3 + .4) * .1,
        farZ + .055], .006, .006, 6)
    }
    geo.set(RUBBER, [.3, .3, .3], CLEAN).cyl([farX + .09, .7, farZ + .055], [farX + .09, .7, farZ + .12], .013, .015, 9)
    knob(geo, x - .47, .7, farZ, dice.between(-1, 1))
    geo.set(LAMP, on ? [.9, .25, .08] : [.12, .03, .02], { rust: 0, grow: 0, variant: on ? 1 : 0 }).cyl([x - .47, .79,
      farZ], [
      x - .47,
      .79,
      farZ + .012
    ], .012, .01, 10)
    geo.set(PAPER, [1, .97, .88], { rust: 0, variant: 3 }).slab(x - .51, .5, farZ, x - .43, .61, farZ + .002, 0)
  })
}

export function controls(site, x, y0, y1, z) {
  site.geo.loose(diceFor('hood', site.seed, ...site.geo.spot([x, y0, z])), (geo, dice) => {
    for (const y of [y0, y1]) {
      const on = site.lampState(.3)
      geo.set(CERAMIC, [.1, .1, .11], { rust: .1, grow: .06, variant: 4 }).slab(x - .095, y, z, x + .095, y + .62,
        z + .006, .002)
      knob(geo, x, y + .13, z + .006, dice.between(-2, 2), .032)
      knob(geo, x, y + .29, z + .006, dice.between(-2, 2), .032)
      geo.set(STEEL, BRIGHT, WORN).cyl([x, y + .46, z + .006], [x, y + .46, z + .018], .05, .05, 18)
      geo.set(PAPER, [1, 1, .94], { rust: 0, variant: 3 }).cyl([x, y + .46, z + .018], [x, y + .46, z + .02], .043,
        .043, 18)
      geo.set(LAMP, on ? [.9, .3, .08] : [.12, .04, .02], { rust: 0, grow: 0, variant: on ? 1 : 0 }).cyl([x, y + .565,
        z + .006], [x, y + .565, z + .016], .011, .009, 10)
    }
  })
}

export function trough(...args) {
  return made('iron', drawTrough, args)
}

function drawTrough(site) { // two bowls and a drainer in one steel top, 2.6 wide
  const { geo } = site
  const height = .9
  const deep = .13
  const depth = .6
  const bowls = [[-1.02, -.3], [-.18, .54]]
  site.geo.loose(diceFor('crumbs', site.seed, ...site.geo.spot([0, .9, .3])), (geo, dice) => {
    geo.set(STEEL, BRIGHT, RUSTY)
    let x = -1.3
    for (const [width, index] of [...bowls, [1.3, 1.3]]) {
      geo.slab(x, .86, deep, width, height, depth, 0)
      x = index
    }
    geo.slab(-1.3, .86, .02, 1.3, height, deep, 0).slab(-1.3, .86, depth, 1.3, height, .7, 0).slab(-1.31, .84, .7, 1.31,
      .908, .712, .004).slab(-1.3, height, .02, 1.3, 1.3, .035, .004).slab(-1.3, 1.3, .02, 1.3, 1.312, .06, .003)
    for (const side of [-1, 1]) {
      geo.slab(side * 1.306 - .006, .84, .02, side * 1.306 + .006, .908, .712, .002)
    }
    for (let j = 0; j < 9; j++) {
      geo.slab(.66 + j * .066, height, .17, .674 + j * .066, .907, .58, .003)
    }
    bowls.forEach(([wide, width], i) => {
      const distance = height - .3
      const thick = .03
      const face = (pos, middle) => geo.quad(...pos, middle)
      geo.set(STEEL, [.95, .95, .92], { rust: .45, grow: .1 })
      const halfWide = [wide, height, deep]
      const end = [width, height, deep]
      const center = [width, height, depth]
      const dir = [wide, height, depth]
      const edge = [wide + thick, distance, deep + thick]
      const forward = [width - thick, distance, deep + thick]
      const heading = [width - thick, distance, depth - thick]
      const corner = [wide + thick, distance, depth - thick]
      face([corner, heading, forward, edge], null)
      face([edge, forward, end, halfWide], null)
      face([heading, corner, dir, center], null)
      face([corner, edge, halfWide, dir], null)
      face([forward, heading, center, end], null)
      geo.set(STEEL, [1, 1, 1], RUSTY)
      geo.slab(wide, distance - .02, deep, width, distance - .012, depth, 0).slab(wide - .006, distance, deep - .006,
        wide, .86, depth, 0).slab(width, distance, deep - .006, width + .006, .86, depth, 0).slab(wide, distance, depth,
          width, .86, depth + .006, 0)
      const middle = (wide + width) / 2
      const z = .37
      geo.set(STEEL, [.5, .5, .5], RUSTY).cyl([middle, distance, z], [middle, distance + .004, z], .045, .042, 16)
      geo.set(CERAMIC, BLACK, CLEAN).cyl([middle, distance + .004, z], [middle, distance + .005, z], .028, .028, 12)
      geo.set(STEEL, BRIGHT, RUSTY).tube([[middle, distance - .01, z], [middle, distance - .14, z], [middle, .3, z], [
        middle,
        .3,
        .02
      ]], .028, 10)
      geo.set(STEEL, BRIGHT, WORN).cyl([middle, height, .085], [middle, height + .03, .085], .026, .02, 14).tube(
        curve([[middle, height, .085], [middle, 1.16, .085], [middle, 1.25, .16], [middle, 1.2, .27], [middle, 1.12,
          .29]], 12),
        .013,
        9
      )
      for (const offset of [-.11, .11]) {
        geo.set(STEEL, BRIGHT, WORN).cyl([middle + offset, height, .085], [middle + offset, height + .06, .085], .018,
          .013, 12)
        for (const place of [0, 1.57]) {
          const v = place + dice.between(0, 1)
          geo.cyl([middle + offset - Math.cos(v) * .032, height + .064, .085 - Math.sin(v) * .032], [
            middle + offset + Math.cos(v) * .032,
            height + .064,
            .085 + Math.sin(v) * .032
          ], .006, .006, 6)
        }
        geo.set(CERAMIC, offset < 0 ? [.6, .08, .05] : [.08, .2, .5], CLEAN).cyl([middle + offset, height + .07, .085],
          [middle + offset, height + .074, .085], .01, .009, 9)
      }
    })
    geo.set(STEEL, [1, 1, 1], RUSTY)
    for (const width of [-1.22, 1.22]) {
      for (const z of [.1, .63]) {
        geo.slab(width - .02, .03, z - .02, width + .02, .86, z + .02, .003)
        geo.cyl([width, 0, z], [width, .03, z], .022, .016, 10)
      }
    }
    geo.slab(-1.22, .2, .6, 1.22, .23, .62, .002).slab(-1.22, .2, .1, 1.22, .215, .62, .002)
  })
  for (const [first, amount] of bowls) site.part([(first + amount) / 2, 1.12, .29], 'tap')
}
