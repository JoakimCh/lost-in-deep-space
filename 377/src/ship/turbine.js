// The big machine in the engine rooms and machine halls: a turbine along x. Air in at one end, burner cans in the
// middle, exhaust up through the ceiling at the other.
import { made } from './made.js'
import { MATERIAL } from './geo.js'
import { Dice } from '../lib/chance.js'

const { PANEL, STEEL, FABRIC } = MATERIAL
const PAINT = [[.62, .72, .6], [.55, .66, .72], [.95, .78, .36], [.8, .78, .7]]
const BARE = [1, .98, .92]
const DARK = [.5, .5, .52]
const HEAT = [1.15, .82, .6]
export function turbine(...args) {
  return made('iron', turbine_, args)
}

function turbine_(site, list, halfWide, { pipe, valve, gauge, lights, dangling }) {
  const { geo, dice: ownDice } = site
  const y = halfWide + .5
  const stepsU = geo.low ? 26 : 44
  const fullHeight = site.height
  const col = ownDice.pick(PAINT)
  const skin = { rust: .3, grow: .12 }
  const bare = { rust: .22, grow: .08 }
  const xAt = share => -list / 2 + share * list
  // [radius, along x]
  const round = (x, prof) => {
    geo.push().move(x, y, 0).rotZ(-Math.PI / 2).lathe(0, 0, 0, prof, stepsU)
    geo.pop()
  }
  const bolts = (x, radius, normal, radius0 = .026) => {
    const count = geo.low ? normal >> 1 : normal
    for (let i = 0; i < count; i++) {
      const along = (i + .5) / count * 6.283
      geo.cyl([x, y + Math.sin(along) * radius, Math.cos(along) * radius], [x + .035, y + Math.sin(along) * radius,
        Math.cos(along) * radius], radius0, radius0, 6)
    }
  }
  const flange = (x, radius) => {
    geo.set(STEEL, BARE, bare)
    round(x - .045, [[radius - .05, 0], [radius + .085, 0], [radius + .095, .012], [radius + .095, .078], [
      radius + .085,
      .09
    ], [radius - .05, .09]])
    bolts(x + .043, radius + .045, 24)
  }
  const x1 = xAt(.1)
  const x2 = xAt(.42)
  const x3 = xAt(.58)
  const x4 = xAt(.86)
  const height = halfWide * .96
  const radius2 = halfWide * .74
  const radius3 = halfWide * .84
  const reach = halfWide * .98
  // every shape throws the dice, and a phone draws fewer bolts
  const dice = geo.dice
  geo.dice = new Dice(ownDice.whole(0, 1e9))
  geo.solid = true
  // the bed: two long beams, cross pieces, and a foot under every flange
  geo.set(STEEL, DARK, { rust: .45, grow: .12 })
  for (const side of [-1, 1]) {
    geo.slab(xAt(.02), .02, side * halfWide * .62 - .09, xAt(.98), .06, side * halfWide * .62 + .09, .006)
    geo.slab(xAt(.02), .06, side * halfWide * .62 - .02, xAt(.98), .26, side * halfWide * .62 + .02, .004)
    geo.slab(xAt(.02), .26, side * halfWide * .62 - .09, xAt(.98), .3, side * halfWide * .62 + .09, .006)
  }
  for (const [x, radius] of [[x1, height], [x2, radius2], [x3, radius3], [x4, reach]]) {
    const top = y - Math.sqrt(Math.max(.01, radius * radius - (halfWide * .5) ** 2))
    geo.slab(x - .14, .3, -halfWide * .74, x + .14, .34, halfWide * .74, .006)
    for (const side of [-1, 1]) {
      geo.slab(x - .025, .34, side * halfWide * .5 - .2, x + .025, top + .06, side * halfWide * .5 + .2, .006)
      geo.slab(x - .12, .34, side * halfWide * .5 - .02, x + .12, top + .02, side * halfWide * .5 + .02, .006)
    }
  }
  // the mouth, with a ring of still blades and a nose behind a coarse net
  geo.set(PANEL, col, skin)
  round(xAt(0), [[height * .9, .5], [height * .93, .12], [height * 1.0, .03], [height * 1.07, 0], [height * 1.12, .03],
    [height * 1.1, .1], [
    height * 1.0,
    .3
  ], [height, x1 - xAt(0)]])
  geo.set(STEEL, [.09, .09, .1], bare)
  round(xAt(0) + .5, [[0, 0], [height * .92, 0]])
  geo.set(STEEL, BARE, bare)
  round(xAt(0) + .08, [[0, 0], [.07, .015], [.15, .09], [.2, .2], [.22, .42]])
  const total = geo.low ? 16 : 28
  for (let i = 0; i < total; i++) {
    geo.push().move(xAt(0) + .3, y, 0).rotX(i / total * 6.283).rotY(.7)
    geo.slab(-.005, .18, -.05, .005, height * .91, .05, .003)
    geo.pop()
  }
  // compressor: stiffening ribs, and it narrows as the air is packed together
  const count = Math.max(5, Math.round((x2 - x1) / .3))
  const place = []
  for (let i = 0; i < count; i++) {
    const share = i / count
    const radius = height + (radius2 - height) * share
    const along = share * (x2 - x1)
    const width = (x2 - x1) / count
    place.push([radius, along + width * .28], [radius + .05, along + width * .34], [radius + .05, along + width * .62],
      [radius - (height - radius2) / count * .6, along + width * .68])
  }
  geo.set(PANEL, col, skin)
  round(x1, [[height, 0], ...place, [radius2, x2 - x1]])
  // the seam along both sides where the upper half lifts off
  geo.set(STEEL, BARE, bare)
  for (const side of [-1, 1]) {
    const count = 9
    for (let i = 0; i < count; i++) {
      const x = x1 + .06 + (x2 - x1 - .12) * i / count
      const nextX = x1 + .06 + (x2 - x1 - .12) * (i + 1) / count
      const radius = height + (radius2 - height) * ((i + .5) / count)
      geo.slab(x, y - .035, side > 0 ? radius - .04 : -radius - .12, nextX - .004, y + .035,
        side > 0 ? radius + .12 : -radius + .04, .005)
      geo.cyl([(x + nextX) / 2, y - .06, side * (radius + .08)], [(x + nextX) / 2, y + .06, side * (radius + .08)], .02,
        .02, 6)
    }
  }
  // burners: cans round the waist, each with its own fuel line from the ring pipe
  geo.set(PANEL, col.map(v => v * .8), skin)
  round(x2, [[radius2, 0], [radius3, .16], [radius3, x3 - x2]])
  const cans = geo.low ? 8 : 10
  const long = x3 - x2 - .2
  for (let i = 0; i < cans; i++) {
    const along = (i + .5) / cans * 6.283
    const radius = radius3 + .07
    const farY = y + Math.sin(along) * radius
    const farZ = Math.cos(along) * radius
    const out = [Math.sin(along), Math.cos(along)]
    geo.set(PANEL, HEAT, { rust: .15, grow: .05 }).cyl([x2 + .12, farY, farZ], [x2 + .12 + long, farY, farZ], .15, .17,
      18)
    geo.set(STEEL, BARE, bare).cyl([x2 + .09, farY, farZ], [x2 + .125, farY, farZ], .185, .185, 18)
    geo.set(STEEL, [1.5, .85, .5], bare).tube([[x2 + .09, farY, farZ], [x2 - .05, farY, farZ], [x2 - .12,
      farY + out[0] * .1, farZ + out[1] * .1], [x2 - .12, farY + out[0] * .2, farZ + out[1] * .2]], .018, 7)
  }
  geo.set(STEEL, [1.5, .85, .5], bare)
  {
    const radius = radius3 + .27
    geo.tube(
      Array.from({ length: stepsU + 1 },
        (_, i) => [x2 - .12, y + Math.sin(i / stepsU * 6.283) * radius, Math.cos(i / stepsU * 6.283) * radius]),
      .026,
      7
    )
  }
  // the hot end, wrapped in blankets held by steel straps
  const phase = ownDice.between(0, 6)
  const hot = x4 - x3
  const vertexStart = geo.vertexCount
  geo.set(FABRIC, [.95, .9, .78], { rust: 0, grow: .08 }).sheet(stepsU, 26, (u, v) => {
    const along = -u * 6.283
    const radius = radius3 + .02 + (reach - radius3) * v + .05 * Math.abs(Math.sin(v * Math.PI * 5)) ** .5 +
      .012 * Math.sin(along * 5 + phase + v * 9) + .008 * Math.sin(along * 13 + v * 21)
    return [x3 + hot * v, y + Math.sin(along) * radius, Math.cos(along) * radius]
  })
  for (let firstVertex = vertexStart; firstVertex < geo.vertexCount; firstVertex++) {
    geo.uv[firstVertex * 2] *= halfWide * 6.283 / .8
    geo.uv[firstVertex * 2 + 1] *= hot / .8
  }
  geo.set(STEEL, BARE, bare)
  for (let i = 0; i <= 5; i++) {
    const height = radius3 + (reach - radius3) * i / 5 + .035
    round(x3 + hot * i / 5 - .025, [[height - .03, 0], [height, 0], [height, .05], [height - .03, .05]])
    if (i && i < 5) {
      for (const side of [-1, 1]) {
        geo.slab(x3 + hot * i / 5 - .035, y + height * .5, side * height * .88 - .035, x3 + hot * i / 5 + .035,
          y + height * .5 + .06, side * height * .88 + .035, .006)
      }
    }
  }
  // exhaust: a box that turns the gas upwards, and a duct through the ceiling
  const width = xAt(1)
  const depth = halfWide * .72
  geo.set(PANEL, HEAT.map(v => v * .7), { rust: .5, grow: .08 })
  round(x4, [[reach, 0], [reach, .12], [halfWide * .8, .2]])
  geo.slab(x4 + .14, .34, -halfWide * .86, width, y + halfWide, halfWide * .86, .05)
  geo.slab(x4 + .22, y + halfWide - .02, -depth, width - .08, fullHeight, depth, .02)
  geo.set(STEEL, BARE, bare)
  for (const height of [y + halfWide + .03, y + halfWide + (fullHeight - y - halfWide) * .55, fullHeight - .09]) {
    geo.slab(x4 + .15, height, -depth - .07, width - .01, height + .07, depth + .07, .008)
  }
  for (const side of [-1, 1]) {
    geo.set(PANEL, HEAT.map(v => v * .8), { rust: .4, grow: .08 }).slab(x4 + .28, y - .3, side * halfWide * .86 - .015,
      width - .14, y + .3, side * halfWide * .86 + .015, .008)
    geo.set(STEEL, BARE, bare)
    for (const x of [x4 + .33, width - .19]) {
      for (const place of [-.25, .25]) {
        geo.cyl([x, y + place, side * halfWide * .86], [x, y + place, side * (halfWide * .86 + .03)], .016, .016, 6)
      }
    }
  }
  for (const [x, radius] of [[x1, height], [x2, radius2], [x3, radius3], [x4, reach]]) flange(x, radius)
  // small pipes: oil out of the bearings to a tank under it, air bled off up to the ceiling
  for (const [share, amount] of [[.18, height * .93], [.36, radius2 * 1.05], [.72, reach]]) {
    const x = xAt(share)
    const side = ownDice.chance(.5) ? 1 : -1
    const lay = side * (halfWide + .3)
    const radius = ownDice.between(.045, .08)
    pipe(site, [[x, y + amount * .5, side * amount * .8], [x, y + amount * .5, lay], [x, fullHeight, lay]], radius,
      ownDice.pick([DARK, [1.1, .7, .45], [.5, .7, .66]]))
    geo.set(STEEL, BARE, bare).cyl([x, fullHeight - .03, lay], [x, fullHeight, lay], radius * 2.1, radius * 2.2, 16)
  }
  geo.set(STEEL, [1.4, .85, .5], bare)
  for (const side of [-1, 1]) {
    geo.tube([[x1 + .3, y - height * .9, side * .2], [x1 + .3, .5, side * .2], [x2, .44, side * .2], [x3 + .4, .44,
      side * .2], [x3 + .4, y - radius3 * .95, side * .2]], .028, 8)
  }
  geo.set(PANEL, col.map(v => v * .7), skin).slab(x2 - .4, .08, -.42, x2 + .5, .4, .42, .03)
  dangling(site, [xAt(.5), y + halfWide * .3, halfWide * 1.05], .8, 3)
  valve(site, xAt(.47), y - .1, halfWide + .3, .18)
  geo.set(STEEL, BARE, bare).cyl([xAt(.47), y - .1, radius3], [xAt(.47), y - .1, halfWide + .21], .045, .045, 12)
  geo.set(PANEL, col, skin).slab(xAt(.3) - .32, y - .22, height * .8, xAt(.3) + .32, y + .3, halfWide + .07, .02)
  for (let i = -1; i <= 1; i++) gauge(site, xAt(.3) + i * .19, y + .14, halfWide + .11)
  lights(site, xAt(.3) - .16, y - .06, halfWide + .075, 6, 1, .06, .06)
  geo.dice = dice
  geo.hit(0, y, 0, list, y * 2, halfWide * 2)
  site.use('machine', [xAt(.3), 1.2, halfWide + .3], { kind: ownDice.pick(['power', 'heat']) })
}
