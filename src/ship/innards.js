// What a missing wall panel shows, and the little plate beside a door that knows whether it will open (its light:
// game/doorlights.js).
import { made } from './made.js'
import { MATERIAL, curve } from './geo.js'
import { chanceOf } from '../lib/chance.js'
import { each } from '../rooms/index.js'
import { TAU } from '../lib/numbers.js'

const { PANEL, STEEL, RUBBER, LAMP, GLOW, CERAMIC, CARPET } = MATERIAL
const LIT = variant => ({ rust: 0, grow: 0, variant })

// What is in there suits the room: electronics only where something is run from. Chances for [modules, wiring, coolant,
// water, wool, bare]
// `behind` in src/rooms
const TECH = [.5, .3, .2, 0, 0, 0]
const PLANT = [0, .35, .3, .05, 0, .3]
const WET = [0, .05, .1, .7, .15, 0]
const HOME = [0, .08, 0, .14, .68, .1]
const STORE = [0, .15, .08, .07, .1, .6]
const NAMED = { tech: TECH, plant: PLANT, wet: WET, store: STORE }
const diceOf = each('behind')

const kindFor = (type, roll) => {
  const row = NAMED[diceOf[type]] || diceOf[type] || HOME
  let i = 0
  for (; i < 5; i++) {
    if ((roll -= row[i]) < 0) break
  }
  return i
}

// Wool between the studs, and the wire to the lamp. The place where people lived
function wool(geo, dice, x0, x1, y0, y1, depth, cond) {
  const wide = x1 - x0
  const high = y1 - y0
  const count = wide > .8 ? 2 : 1
  const at = i => x0 + .03 + (wide - .06) * i / count
  const tint = dice.pick([[2.3, 1.7, .62], [2.2, 1.5, 1.05], [1.6, 1.52, 1.3]])
  const dirt = { kept: 1, worn: .8, green: .55, foul: .45 }[cond]
  geo.set(PANEL, [.3, .3, .3], { rust: .5, grow: .2 }).slab(x0 + .005, y0, depth - .127, x1 - .005, y1, depth - .122, 0)
  // some of it has sunk down behind itself
  for (let i = 0; i < count; i++) {
    const left = at(i) + .02
    const right = at(i + 1) - .02
    const top = dice.chance(cond === 'kept' ? .2 : .5) ? dice.between(.06, .4) * high : 0
    const seed = dice.between(0, 9)
    const roll = dice.between(.88, 1.1) * dirt
    geo.set(CARPET, tint.map(v => v * roll), { rust: 0, grow: .12 })
    const from = geo.pos.length / 3
    geo.sheet(9, 14, (u, v) => {
      const bulge = 4 * u * (1 - u)
      const sag = top * (1 + .1 * Math.sin(u * 5 + seed) + .05 * Math.sin(u * 17 + seed))
      return [left + (right - left) * u, y0 + (high - sag) * v, depth - .118 +
        .062 * Math.sqrt(Math.max(0, bulge)) *
          (1 + .2 * Math.sin(v * 13 + seed) + .16 * Math.sin(u * 11 + v * 19 + seed)) *
          (top ? 1 - .55 * v ** 6 : 1)]
    })
    geo.weave?.(from, 2.4 * (right - left), 2.4 * high)
  }
  geo.set(STEEL, [1.5, 1.52, 1.55], { rust: .35, grow: .15 })
  for (let i = 0; i <= count; i++) {
    const x = at(i)
    geo.slab(x - .022, y0, depth - .12, x - .018, y1, depth - .02, 0).slab(x + .018, y0, depth - .12, x + .022, y1,
      depth - .02, 0).slab(
        x - .022,
        y0,
        depth - .024,
        x + .022,
        y1,
        depth - .02,
        0
      )
  }
  if (high < .9) return
  // a box, and the wire up to the lamp
  const x = at(count > 1 ? 1 : dice.whole(0, 1)) + (count > 1 ? .07 : 0)
  const width = Math.min(x1 - .1, Math.max(x0 + .1, x))
  const y = y0 + high * dice.between(.4, .6)
  geo.set(CERAMIC, [.62, .6, .55], { rust: .2, grow: .2, variant: 4 }).slab(width - .045, y - .045, depth - .05,
    width + .045, y + .045, depth - .012, .005)
  geo.set(RUBBER, [2.6, 2.5, 2.2], { rust: .1, grow: .2 }).tube(
    curve([[width, y + .04, depth - .03], [width + .01, y + (y1 - y) * .5, depth - .036], [width - .01, y1,
      depth - .04]], 6),
    .006,
    6
  ).tube(
    curve([[width + .04, y, depth - .03], [width + (x1 - width) * .6, y - .05, depth - .03], [x1, y - .03,
      depth - .035]], 6),
    .006,
    6
  )
}

// Hot, cold and what runs away again
function water(geo, dice, x0, x1, y0, y1, depth) {
  const wide = x1 - x0
  const high = y1 - y0
  const COPPER = [.62, .3, .15]
  const middle = y0 + high * dice.between(.35, .65)
  const side = dice.chance(.5) ? 1 : -1
  const cx = (x0 + x1) / 2
  const big = cx - side * wide * .27
  const from = cx + side * wide * .08
  const to = cx + side * wide * .27
  const z = depth - .06
  const pipe = (big, radius0, copper, finish) =>
    geo.set(CERAMIC, copper, finish).cyl([big, y0, z], [big, y1, z], radius0, radius0, 14, false)
  geo.set(PANEL, [.15, .16, .17], { rust: .6, grow: .4 }).slab(x0 + .005, y0, depth - .127, x1 - .005, y1, depth - .122,
    0)
  pipe(big, .048, [.6, .59, .54], { rust: .25, grow: .35, variant: 4 })
  for (const y of [y0 + high * .22, y1 - high * .2]) {
    geo.cyl([big, y - .035, z], [big, y + .035, z], .057, .057, 14)
  }
  // the tap that shuts the room off
  for (const [x, wheel] of [[from, [.75, .1, .07]], [to, [.1, .25, .6]]]) {
    pipe(x, .014, COPPER, { rust: .12, grow: .3, variant: 4 })
    const y = middle + (x === from ? .09 : -.09)
    geo.set(CERAMIC, [.66, .44, .16], { rust: .15, variant: 4 }).cyl([x, y - .035, z], [x, y + .035, z], .022, .022, 8)
      .cyl([x, y, z], [x, y, z + .035], .009, .009, 8)
    geo.set(CERAMIC, wheel, { rust: .4, variant: 4 }).cyl([x, y, z + .035], [x, y, z + .045], .03, .03, 10)
    geo.set(STEEL, [1.4, 1.4, 1.4], { rust: .5 })
    for (const y of [y0 + high * .12, y1 - high * .1]) {
      geo.slab(x - .03, y - .01, depth - .12, x + .03, y + .01, z + .017, .002)
    }
  }
  const endX = side > 0 ? x1 : x0
  const y = middle - .2
  geo.set(CERAMIC, COPPER, { rust: .12, grow: .3, variant: 4 }).cyl([to, y, z], [endX, y, z], .012, .012, 10, false)
    .cyl([to, y - .022, z], [to, y + .022, z], .02, .02, 8)
}

// Nothing but the ship: ribs with holes cut in them to save weight, and a brace
function ribs(...args) {
  return made('iron', ribs_, args)
}

function ribs_(geo, dice, x0, x1, y0, y1, depth) {
  const wide = x1 - x0
  const high = y1 - y0
  const count = Math.max(1, Math.round(wide / .6))
  const iron = [.3, .31, .32]
  const painted = { rust: .75, grow: .25, variant: 4 }
  geo.set(PANEL, [.2, .21, .22], { rust: .8, grow: .3 }).slab(x0 + .005, y0, depth - .127, x1 - .005, y1, depth - .122,
    0)
  geo.set(CERAMIC, iron, painted)
  for (const y of [y0 + high * .3, y0 + high * .74]) {
    geo.slab(x0, y - .035, depth - .12, x1, y + .035, depth - .085, .003)
  }
  for (let i = 0; i < count; i++) {
    const x = x0 + wide * (i + .5) / count
    geo.set(CERAMIC, iron.map(v => v * 1.25), painted).slab(x - .07, y0, depth - .085, x + .07, y1, depth - .06, .003)
      .slab(x - .07, y0, depth - .062, x - .058, y1, depth - .03, 0).slab(x + .058, y0, depth - .062, x + .07, y1,
        depth - .03, 0)
    geo.set(RUBBER, [.12, .12, .12], { rust: 0, grow: 0 })
    for (let y = y0 + .12; y < y1 - .08; y += .24) {
      geo.cyl([x, y, depth - .061], [x, y, depth - .058], .034, .034, 14)
    }
  }
  if (high > .9) {
    const slack = dice.chance(.5) ? 1 : -1
    const middleX = (x0 + x1) / 2
    geo.set(CERAMIC, iron, painted).cyl([middleX - slack * wide * .46, y0 + .05, depth - .04], [
      middleX + slack * wide * .46,
      y1 - .05,
      depth - .04
    ], .016, .016, 8, false)
  }
}

// Own dice. Everything lies between the back of the wall (thick - .13) and its face
export function innards(site, dice, x0, x1, y0, y1, thick, live, cond, free, top = y1, low = y0) {
  const { geo } = site
  geo.own(dice, site)
  const own = dice.random()
  const kind = kindFor(site.type, dice.chance(.72) ? chanceOf('innards kind', site.seed) : own)
  const power = dice.random()
  const works = live || power < { kept: .85, worn: .5, green: .4, foul: .25 }[cond]
  const broad = x1 - x0
  const high = y1 - y0
  if (kind > 2) {
    ;(kind === 3 ? water : kind === 4 ? wool : ribs)(geo, dice, x0, x1, low, top, thick, cond)
  } else if (kind === 0) { // blocks that slide into a rack, most of them still thinking
    const columns = Math.max(2, Math.round(broad / .17))
    const rows = Math.max(2, Math.round(high / .22))
    const wide = broad / columns
    const tall = high / rows
    geo.set(PANEL, [.16, .24, .2], { rust: .2, grow: .4 }).slab(x0 + .01, y0 + .01, thick - .125, x1 - .01, y1 - .01,
      thick - .115, 0)
    for (let i = 0; i < columns; i++) {
      for (let j = 0; j < rows; j++) {
        const roll = dice.random()
        const tiltRoll = dice.random()
        const depth = dice.between(.05, .062)
        const rhythm = dice.whole(2, 250)
        const wearRoll = dice.random()
        const width = x0 + (i + .5) * wide
        const height = y0 + (j + .5) * tall
        if (roll < .16) {
          geo.set(STEEL, [1.4, 1.1, .6], LIT(0)).slab(width - wide * .3, height - .03, thick - .115, width + wide * .3,
            height + .03, thick - .108, 0)
          continue
        }
        geo.set(CERAMIC, tiltRoll < .62 ? [.8, .81, .79] : tiltRoll < .85 ? [.13, .14, .15] : [.85, .42, .1], {
          rust: .3,
          grow: .4,
          variant: 4
        }).slab(width - wide * .44, height - tall * .43, thick - .115, width + wide * .44, height + tall * .43,
          thick - .115 + depth, .006)
        geo.set(RUBBER, [.12, .12, .12], LIT(0)).slab(width - wide * .3, height - tall * .3, thick - .115 + depth,
          width + wide * .3, height - tall * .22, thick - .112 + depth, 0)
        const lit = works && wearRoll < .8
        geo.set(lit ? LAMP : RUBBER, lit
          ? [[.4, 1, .55], [1, .62, .2], [.9, .95, 1]][rhythm % 3].map(v => v * .7)
          : [.15, .15, .15], LIT(lit ? rhythm : 0)).slab(width - wide * .3, height + tall * .26, thick - .115 + depth,
            width - wide * .3 + (rhythm & 1 ? .016 : .05), height + tall * .26 + .011, thick - .112 + depth, 0)
      }
    }
  } else if (kind === 1) { // wiring: a loom of coloured wires, strapped down, with a terminal strip across it. Some have come loose
    const COLORS = [[4.6, .5, .4], [4.4, 3.5, .5], [.6, 1.5, 4.6], [.7, 3, .9], [4.4, 4.3, 4], [.55, .55, .55], [4.6,
      1.9, .4], [2.2, 1.3, .8]]
    const paint = color => geo.set(RUBBER, color, { rust: .1, grow: .25 })
    const height = y0 + high * dice.between(.32, .68)
    const boxY = y0 + high * dice.between(.3, .7)
    const count = 15
    const width = x0 + broad * dice.between(.42, .58)
    const at = i => (i / (count - 1) - .5)
    for (let i = 0; i < count; i++) {
      const u = at(i)
      const radius = dice.between(.0045, .0085)
      const z = thick - dice.between(.055, .1)
      const slack = dice.between(.01, .06)
      const innerPts = [[x0 + .01, height + u * high * .5, z], [x0 + (width - x0) * .5, height + u * .15 - slack,
        z + .012], [width - .05, height + u * .3, thick - .085]]
      const pts = [[width + .05, height + u * .3, thick - .085], [width + (x1 - width) * .5, boxY + u * .15 - slack,
        z + .012], [x1 - .01, boxY + u * high * .55, z]]
      paint(COLORS[(i * 5 + dice.whole(0, 1)) % 8]).tube(curve(innerPts, 8), radius, 6)
      if (i % 6 !== 4) geo.tube(curve(pts, 8), radius, 6)
    }
    geo.set(CERAMIC, [.78, .77, .7], { rust: .3, grow: .3, variant: 4 }).slab(width - .055, height - .19, thick - .115,
      width + .055, height + .19, thick - .062, .005)
    for (let i = 0; i < count; i++) {
      for (const side of [-1, 1]) {
        geo.set(STEEL, [1.7, 1.45, .8], LIT(0)).cyl([width + side * .03, height + at(i) * .3, thick - .064], [
          width + side * .03,
          height + at(i) * .3,
          thick - .058
        ], .006, .006, 7)
      }
    }
    for (const [x, y] of [[x0 + (width - x0) * .5, height], [width + (x1 - width) * .5, boxY]]) {
      geo.set(STEEL, [1.2, 1.2, 1.2], { rust: .4 }).slab(x - .012, y - .125, thick - .05, x + .012, y + .06,
        thick - .043, .002)
    }
    free([x0 + .05, y0 + .1, thick, x1 - .05, y1, thick + .2], dice => {
      for (let i = 0; i < 5; i++) {
        const x = width + .06 + dice.between(0, .3) * (x1 - width)
        const y = height + dice.between(-.12, .12)
        const long = dice.between(.2, .5) * Math.min(1.3, high)
        const start = [x + dice.between(-.14, .14), Math.max(.06, y - long), thick + dice.between(.05, .16)]
        const forward = [start[0] + dice.between(-.015, .015), start[1] - .02, start[2] + dice.between(0, .015)]
        const radius = dice.between(.005, .008)
        paint(COLORS[dice.whole(0, 7)]).tube(
          curve([[x, y, thick - .07], [x + .02, y + .03, thick + .01], [(x + start[0]) / 2, (y + start[1]) / 2,
            thick + .07], start], 8),
          radius,
          6
        )
        geo.set(STEEL, [2.6, 1.3, .6], LIT(0))
        for (let index = 0; index < 3; index++) {
          geo.cyl(start, [forward[0] + (index - 1) * .004, forward[1], forward[2]], .0016, .001, 4, false)
        }
      }
    })
  } else { // the cold side of something
    const count = broad > .9 ? 3 : 2
    for (let i = 0; i < count; i++) {
      const x = x0 + broad * (i + .5) / count
      const radius0 = .046
      const z = thick - .068
      const middle = y0 + high * dice.between(.35, .65)
      const roll = dice.random()
      geo.set(CERAMIC, [.86, .88, .88], { rust: .35, grow: .4, variant: 4 }).cyl([x, y0, z], [x, middle - .13, z],
        radius0, radius0, 16, false)
        .cyl([x, middle + .13, z], [x, y1, z], radius0, radius0, 16, false)
      geo.set(works ? GLOW : RUBBER, works ? [.2, .52, .5] : [.05, .07, .07], LIT(works ? 1 : 0)).cyl([x, middle - .13,
        z], [x, middle + .13, z], radius0 * .8, radius0 * .8, 16, false)
      geo.set(STEEL, [1.3, 1.32, 1.35], { rust: .3, grow: .3 })
      for (const y of [middle - .14, middle + .14, y0 + high * .12, y1 - high * .12]) {
        geo.cyl([x, y - .016, z], [x, y + .016, z], radius0 * 1.28, radius0 * 1.28, 16)
      }
      for (let j = 0; j < 3; j++) {
        geo.cyl([x + Math.cos(j * TAU / 3 + .5) * radius0, middle - .13, z + Math.sin(j * TAU / 3 + .5) * radius0], [
          x + Math.cos(j * TAU / 3 + .5) * radius0,
          middle + .13,
          z + Math.sin(j * TAU / 3 + .5) * radius0
        ], .004, .004, 5, false)
      }
      geo.set(CERAMIC, roll < .5 ? [.9, .45, .08] : [.15, .4, .5], LIT(2)).cyl([x, y0 + high * .2, z], [x,
        y0 + high * .2 + .05, z], radius0 * 1.03, radius0 * 1.03, 16, false)
    }
  }
  geo.back()
}

// On the frame of a door, z towards whoever is about to press it. Returns where its light belongs
export function doorPlate(geo, x, z, key) {
  const was = geo.solid
  geo.solid = false
  geo.tough = true
  geo.set(CERAMIC, [.9, .9, .87], { rust: .4, grow: .4, variant: 4 }).slab(x - .062, 1.1, z, x + .062, 1.36, z + .022,
    .008)
  geo.set(CERAMIC, [.03, .032, .036], LIT(2)).slab(x - .048, 1.125, z + .02, x + .048, 1.335, z + .025, .003)
  geo.solid = was
  geo.tough = false
  const pos = geo.point([x, 1.23, z + .027])
  const front = geo.point([x, 1.23, z + 1.027])
  return { pos, normal: [front[0] - pos[0], front[2] - pos[2]], key }
}

// Beside the door, on the side the handle is. A rocker he can press (game/parts.js, kind 'switch')
export function lightSwitch(site, x, z) {
  const { geo } = site
  const was = geo.solid
  geo.solid = false
  geo.tough = true
  geo.set(CERAMIC, [.92, .91, .86], { rust: .3, grow: .4, variant: 4 }).slab(x - .038, 1.17, z, x + .038, 1.29,
    z + .012, .004)
  geo.set(CERAMIC, [.98, .97, .92], LIT(2)).push().move(x, 1.23, z + .012).rotX(.12).slab(-.017, -.034, -.004, .017,
    .034, .009, .003).pop()
  geo.set(LAMP, [.3, .5, .36], LIT(1)).slab(x - .004, 1.276, z + .011, x + .004, 1.28, z + .0135, 0)
  geo.solid = was
  geo.tough = false
  site.part([x, 1.23, z + .02], 'switch')
}
