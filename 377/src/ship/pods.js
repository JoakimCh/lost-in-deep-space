// The suspension pods: a rounded shell on a plinth, a padded hollow, a lid on one hinge. Origin at the wall, z out into
// the room.
import { MATERIAL, HOOP, curve } from './geo.js'
import { PROPS } from './props.js'
import { pipe } from './fittings.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'
import * as V from '../lib/vectors.js'

const { STEEL, RUBBER, FABRIC, LAMP, CERAMIC, GLOW } = MATERIAL
const CLEAN = { rust: 0, grow: 0 }
const WHITE = [.98, .99, .95]
const MIDDLE_Y = 1.33
const COPPER = [1.9, .95, .5]

// A smooth surface: shape(i, j) gives points for i of `count` steps round and j of `rows` steps along. Rows from the
// wall outwards face out, the other way in
function sheet(geo, steps, rows, shape) {
  const base = geo.vertexCount
  const place = (i, j) => shape(i, j)
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= steps; i++) {
      const pos = place(i, j)
      const alongU = V.sub(place(i + 1, j), place(i - 1, j))
      const alongV = V.sub(place(i, Math.min(rows, j + 1)), place(i, Math.max(0, j - 1)))
      const normal = V.unit(V.cross(alongU, alongV))
      geo.vertex(pos, normal, i / steps * 3, j / rows)
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < steps; i++) {
      const cornerA = base + j * (steps + 1) + i
      const cornerB = cornerA + 1
      const cornerC = cornerA + steps + 1
      const cornerD = cornerC + 1
      geo.tri(cornerA, cornerB, cornerD)
      geo.tri(cornerA, cornerD, cornerC)
    }
  }
}

const squarer = (cosine, inset) => Math.sign(cosine) * Math.abs(cosine) ** inset

// inset: how far in from the rim
const ring = (i, steps, inset, z) => {
  const angle = i / steps * 6.28319
  return [squarer(Math.cos(angle), .72) * .52 * inset,
    MIDDLE_Y + squarer(Math.sin(angle), .72) * (1.04 - .52 * (1 - inset)), z]
}

const loop = (geo, steps, scale, z, rad, size = 6) =>
  geo.tube(Array.from({ length: steps + 1 }, (_, i) => ring(i, steps, scale, z)), rad, size)
const run = (geo, steps, dome) => sheet(geo, steps, dome.length - 1, (i, j) => ring(i, steps, ...dome[j]))

const DOME = [[.95, .67], [.86, .74], [.66, .8], [.36, .83], [.003, .84]]

const deep = scale => {
  for (let i = 1; i < DOME.length; i++) {
    const [radius, z] = DOME[i - 1]
    const [radius2, y] = DOME[i]
    if (scale >= radius2) return z + (y - z) * Math.min(1, Math.max(0, (radius - scale) / (radius - radius2)))
  }
  return .84
}

// Old frost and lime on the glass of a lid, from the rim inwards. The glass itself is seen through: src/render/glass.js
function pane(geo, total, no, mine) {
  const dice = diceFor('pod', no)
  const count = total * 2
  const phase = [dice.between(0, 6), dice.between(0, 6), dice.between(0, 6)]
  const on = (angle, scale, distance) => {
    const z = deep(scale) + distance
    return [squarer(Math.cos(angle), .72) * .52 * scale,
      MIDDLE_Y + squarer(Math.sin(angle), .72) * (1.04 - .52 * (1 - scale)), z]
  }
  // most of it at the foot
  const edge = angle =>
    .922 -
    (mine ? .004 : .012) *
      (1 + .6 * Math.sin(angle * 2 + phase[0]) + .3 * Math.sin(angle * 5 + phase[1]) +
        .12 * Math.sin(angle * 13 + phase[2])) -
    (mine ? .01 : .05) * Math.max(0, -Math.sin(angle)) ** 3
  for (const side of [1, -1]) {
    geo.set(CERAMIC, [.4, .46, .47], { rust: 0, grow: mine ? 0 : .1, variant: 4 })
    sheet(geo, count, 2, (i, j) => {
      const angle = i / count * 6.28319
      const inset = edge(angle)
      return on(angle, side > 0 ? .95 + (inset - .95) * j / 2 : inset + (.95 - inset) * j / 2, side * .003)
    })
  }
}

// mine: his own, the only one with its light on
function capsule(site, { mine, no, edge }) {
  const { geo, dice } = site
  const count = geo.low ? 28 : 44
  const smooth = { rust: mine ? .08 : .3, grow: .15, variant: 2 }
  const face = { ...CLEAN, variant: 2 }
  geo.set(CERAMIC, [.5, .54, .54], smooth).slab(-.5, 0, .03, .5, .34, .74, .05)
  geo.set(STEEL, [.5, .52, .52], { rust: .4 }).slab(-.42, 0, .74, .42, .13, 1.02, .015).slab(-.3, 2.3, .03, .3, 2.5,
    .34, .03)
  geo.solid = false
  geo.set(CERAMIC, WHITE, smooth)
  run(geo, count, [[.86, .02], [1, .2], [1.06, .42], [1.05, .58], [1, .63], [.93, .64]])
  geo.set(CERAMIC, [.62, .68, .7], smooth)
  run(geo, count, [[.93, .64], [.89, .6], [.86, .44], [.78, .3], [.6, .25]])
  geo.set(FABRIC, mine ? [.72, .75, .73] : [.42, .47, .48], CLEAN)
  const seg = 9
  for (let i = 0; i < seg; i++) {
    const y = .47 + i * .195
    const width = .3 * Math.min(1, .72 + Math.sin((i + .6) / seg * Math.PI) * .42)
    geo.slab(-width, y, .2, -.012, y + .18, .325, .035).slab(.012, y, .2, width, y + .18, .325, .035)
  }
  geo.set(FABRIC, mine ? [.85, .87, .84] : [.5, .54, .54], CLEAN).blob(0, 2.02, .33, .17, .11, .05, 14, .03)
  geo.set(mine ? LAMP : CERAMIC, mine ? [.5, .92, 1] : [.09, .11, .12], { ...CLEAN, variant: mine ? 1 : 0 })
  const firstIndex = geo.indexCount
  const firstVertex = geo.vertexCount
  loop(geo, count, .9, .622, geo.low > 1 ? .017 : .009, 5)
  if (mine) geo.lit(HOOP, firstIndex, firstVertex)
  geo.set(STEEL, [.9, .9, .88], { rust: .3 })
  for (const y of [.75, 1.95]) {
    geo.cyl([-.57, y - .07, .56], [-.57, y + .07, .56], .025, .025, 10)
  }
  geo.set(CERAMIC, WHITE, smooth)
  // the lid, wide open
  const lidOpen = mine ? 2.6 : edge ? 1.36 + dice.random() * .34 : 1.5 + dice.random() * .8
  geo.push().move(-.57, 0, .6).rotY(-lidOpen).move(.57, 0, -.6)
  loop(geo, count, .97, .66, .032, 7)
  pane(geo, count, no, mine)
  geo.set(GLOW, [1, 1, 1], CLEAN)
  site.turning([0, MIDDLE_Y, .8], () => run(geo, count, DOME), 'y', 'glass')
  geo.set(CERAMIC, WHITE, smooth)
  for (const y of [-.42, .42]) {
    geo.tube(Array.from({ length: 13 }, (_, i) => {
      const angle = i / 12 * Math.PI
      return [-Math.cos(angle) * .5, MIDDLE_Y + y, .66 + Math.sin(angle) * .215]
    }), .016, 6)
  }
  geo.set(STEEL, [1.2, 1.2, 1.2], { rust: .3 }).slab(.45, MIDDLE_Y - .13, .68, .52, MIDDLE_Y + .13, .74, .015)
  geo.pop()
  geo.set(RUBBER, [.7, .72, .72], CLEAN)
  for (const side of [-1, 1]) {
    geo.tube(
      curve([[side * .3, 1.75, .3], [side * .24, 1.45, .4], [side * (.2 + dice.random() * .12), 1.1, .42], [side * .3,
        .8, .36]], 10),
      .013,
      5
    )
  }
  geo.set(CERAMIC, [.12, .14, .15], face).slab(-.24, .1, .74, .24, .27, .752, .004)
  text(geo, 'S ' + String(no).padStart(3, '0'), -.09, .185, .7535, .085, [.12, .14, .15], { lamp: 1, ink: mine ? 2 : 0,
    pad: 0 })
  geo.set(mine ? LAMP : CERAMIC, mine ? [.35, 1, .6] : [.5, .1, .07], { ...CLEAN, variant: mine ? 1 : 0 }).cyl([.17,
    .185, .75], [.17, .185, .758], .018, .018, 12)
  geo.solid = true
  for (const x of [-.18, .18]) pipe(site, [[x, 2.48, .2], [x, site.height, .2]], .045, COPPER)
  geo.hit(0, 1.2, .4, 1.14, 2.4, .72)
  const turn = mine ? 2.6 : 1.9
  geo.hit(-.57 + Math.cos(turn) * .5, 1.3, .6 + Math.sin(turn) * .5, .3, 2, .8)
}

Object.assign(PROPS, {
  // Two side by side, dark and wide open: everybody else was let out long ago
  pod(site) {
    const { geo, dice } = site
    const no = dice.whole(3, 880)
    for (const [i, x] of [-.72, .72].entries()) {
      geo.push().move(x, 0, 0)
      capsule(site, { no: no + i, edge: !i })
      geo.pop()
    }
    if (dice.chance(.4)) site.use('pod', [0, 1.4, .8])
    // the left lid stands straight out, and nothing gets in its way
    site.front(-1.3, 1.2, .3, 1)
  },
  mypod(site) { // yours: the only one with its lights on
    // somebody else's bay, or his own in another life
    const { geo, dice } = site
    if (site.start !== 2) {
      capsule(site, { no: 214 })
      return site.use('pod', [0, 1.4, .8])
    }
    capsule(site, { mine: true, no: 214 })
    site.lamp([0, 1.9, 1.05], [.2, .46, .56], 1, 6.5)
    geo.solid = false
    for (let i = 0; i < 4; i++) {
      const x = dice.between(-.3, .3)
      geo.set(RUBBER, [2, 2, 2], CLEAN).tube(
        curve([[x, 1.5 + dice.between(-.3, .3), .32], [x + dice.between(-.1, .1), .75, .6], [x + dice.between(-.2, .2),
          .16, .95], [
          x + dice.between(-.3, .3),
          .02,
          1.2 + dice.between(0, .3)
        ]], 14),
        .009,
        6
      )
    }
    geo.set(FABRIC, [.75, .77, .75], CLEAN).blob(.55, .02, 1.25, .34, .07, .22, 14, .35, true)
    geo.solid = true
    site.use('mypod', [0, 1.5, .85], { out: geo.point([0, .01, 1.75]), way: geo.point([0, .01, 3]) })
  }
})
