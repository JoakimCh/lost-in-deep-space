// Rooms that do not belong: found by crawling on through hatches, or behind an ordinary door with nothing on it.
// Each builder gets the kit of buildRoom: { site, geo, dice, width, depth, height, thick, room, each, use, spot }.
// each(fn) runs once per free stretch of wall.
import { phone } from './phone.js'
import { MATERIAL, curve } from './geo.js'
import { manifold, vessel, column } from './manifold.js'
import { PROPS } from './props.js'
import { pipe, valve, gauge, cable } from './fittings.js'
import { switchboard } from './wait.js'
import { front } from './mainframe.js'
import { wallOf, tall } from './clocks.js'
import { clocktable } from './clockmaker.js'
import { upside } from './over.js'
import { maker, slab as examine } from './maker.js'
import { text } from './signs.js'
import { fireplace, dresser, fireside } from './ingle.js'
import { DECKS, CELL } from './core.js'
import { PLAN } from './sections.js'
import { chanceOf } from '../lib/chance.js'

const { PANEL, STEEL, RUBBER, FLESH, TIMBER, FABRIC, CERAMIC, LAMP, GLOW } = MATERIAL
const NEAT = { rust: .1, grow: .05 }
const LIT = { rust: 0, grow: 0, variant: 1 }

const spotlight = ({ site, geo }, x, y, z, col, range = 8) => {
  geo.solid = false
  geo.set(STEEL, [.3, .3, .3], NEAT).lathe(x, y, z, [[.16, 0], [.15, .1], [.05, .16], [.02, .3], [0, .3]], 18)
  geo.set(LAMP, col, { variant: 1 }).cyl([x, y + .02, z], [x, y + .012, z], .13, .13, 18)
  site.lamp([x, y - .1, z], col, 1, range)
  geo.solid = true
}

const clock = (geo, x, y, radius0, high, minute, rim) => {
  geo.set(STEEL, rim, NEAT).cyl([x, y, 0], [x, y, .05], radius0, radius0 * .97, 24)
  geo.set(CERAMIC, [1.55, 1.5, 1.35], { rust: 0, grow: 0 }).cyl([x, y, .05], [x, y, .053], radius0 * .88, radius0 * .88,
    24)
  geo.set(RUBBER, [.4, .4, .4], { rust: 0, grow: 0 })
  for (let i = 0; i < 12; i++) {
    const angle = i * .5236
    geo.cyl([x + Math.sin(angle) * radius0 * .72, y + Math.cos(angle) * radius0 * .72, .0545], [
      x + Math.sin(angle) * radius0 * .82,
      y + Math.cos(angle) * radius0 * .82,
      .0545
    ], radius0 * .02, radius0 * .02, 4, false)
  }
  for (const [turn, first, amount] of [[(high + minute / 60) * .5236, .45, .035], [minute * .10472, .7, .022]]) {
    geo.cyl([x, y, .057], [x + Math.sin(turn) * radius0 * first, y + Math.cos(turn) * radius0 * first, .057],
      radius0 * amount, radius0 * amount * .6, 5)
  }
}

// The view in the hearth: painted on glass in thin layers with a lamp behind, by somebody who had only read about it.
// Far things pale and blue, near ones dark and warm.
function meadow(geo, dice, breadth, y0, y1) {
  const height = y1 - y0
  const sx = .42
  const sy = .6
  const mixc = (from, lean, scale) => from.map((v, i) => v + (lean[i] - v) * scale)
  const smooth = (from, lean, v) => {
    const share = Math.max(0, Math.min(1, (v - from) / (lean - from)))
    return share * share * (3 - 2 * share)
  }
  const SKY = [[.6, .33, .16], [.47, .36, .25], [.31, .37, .4], [.15, .27, .4]]
  const phase = Array.from({ length: 8 }, () => dice.between(0, 6.283))
  const sky = (x, v) => {
    const share = Math.max(0, Math.min(2.999, (v - .3) / .7 * 3))
    const i = share | 0
    const distance = Math.hypot((x - sx) * breadth * 1.0, (v - sy) * height)
    const color = mixc(SKY[i], SKY[i + 1], share - i)
    const band =
      smooth(.1, .9,
        Math.sin(v * 21 + Math.sin(x * 2.1 + phase[0]) * 1.3 + x * .8) * Math.sin(x * 1.7 + v * 6 + phase[1])) *
      smooth(.45, .7, v)
    return mixc(mixc(color, [.56, .39, .29], band * .5), [1.15, .85, .45],
      Math.min(1, .3 * Math.exp(-distance * distance * 30) + 1 - smooth(.07, .1, distance)))
  }
  let firstVertex = geo.vertexCount
  geo.set(GLOW, [1, 1, 1], LIT).sheet(56, 44, (u, v) => [-breadth + 2 * breadth * u, y0 + height * v, .012]).paint(
    firstVertex,
    (u, v) => sky(u * 2 - 1, v)
  )
  const hill = (z, base, amp, fullness, phase, top, foot) => {
    const ridge = x =>
      base +
      amp *
        (Math.sin(x * fullness + phase) * .6 + Math.sin(x * fullness * 2.3 + phase * 2) * .28 +
          Math.sin(x * fullness * 6.1 + phase * 3) * .08)
    firstVertex = geo.vertexCount
    geo.set(GLOW, top, LIT).sheet(44, 7, (u, v) => {
      const x = u * 2 - 1
      return [x * breadth, y0 + height * ridge(x) * v, z]
    }).paint(firstVertex,
      (u, v) => mixc(foot, mixc(top, [.8, .58, .3], .3 * Math.exp(-((u * 2 - 1 - sx) ** 2) * 6)), v ** 3))
    return ridge
  }
  hill(.016, .47, .07, 2.3, phase[2], [.36, .38, .4], [.44, .42, .37])
  hill(.021, .4, .06, 2.9, phase[3], [.23, .31, .27], [.33, .37, .27])
  const mid = hill(.027, .31, .05, 2.1, phase[4], [.16, .26, .12], [.25, .33, .13])
  // a stream that finds its way down to the front, with the sky in it
  firstVertex = geo.vertexCount
  geo.set(GLOW, [1, 1, 1], LIT).sheet(4, 22, (u, v) => {
    const share = v
    const cx = .3 + .22 * Math.sin(share * 5 + phase[5]) * (1 - share * .7)
    const half = .006 + .1 * (1 - share) ** 2
    return [(cx + (u - .5) * 2 * half) * breadth, y0 + height * mid(cx) * share * .94, .0285]
  }).paint(firstVertex, (u, v) => mixc([.42, .46, .44], [.8, .6, .34], v))
  const blot = (x, y, z, round, stepsU, wide = 0) =>
    geo.sheet(stepsU, 1, (u, v) => {
      const angle = -u * 6.283
      const radius = round * v * (1 + wide * Math.sin(angle * 7 + x * 40) + wide * .7 * Math.sin(angle * 11 + y * 50))
      return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, z]
    })
  const tree = (x, y, wide, z, dark) => {
    const lit = Math.sign(sx - x)
    const leaf = [.1, .17, .07].map(v => v * dark)
    geo.set(GLOW, [.09, .06, .035], LIT).slab(x * breadth - wide * .035, y, z - .001, x * breadth + wide * .035,
      y + wide * .5, z, 0)
    const count = wide > .3 ? 22 : 8
    for (let i = 0; i < count; i++) {
      const angle = i * 2.4
      const width = Math.sqrt(i / count) * .33
      const long = i / count * (wide > .3 ? 2 : 1)
      geo.set(GLOW, mixc(leaf, [.45, .34, .1], .2 * dark * Math.max(0, Math.cos(angle) * lit + Math.sin(angle) * .6)),
        LIT)
      blot(x * breadth + Math.cos(angle) * width * wide, y + wide * (.68 + Math.sin(angle) * width * .85),
        z + .0002 * i, wide * (.2 - long * .05), wide > .3 ? 40 : 14, .07)
    }
  }
  for (let i = 0; i < 7; i++) {
    const x = -.95 + i * .3 + dice.between(-.1, .1)
    if (Math.abs(x - .3) < .16) continue
    tree(x, y0 + height * mid(x) * .9, dice.between(.07, .12), .03, 1.9)
  }
  tree(-.6 + dice.between(-.1, .1), y0 + height * .12, dice.between(.5, .62), .034, .9)
  hill(.04, .13, .02, 3.3, phase[6], [.17, .24, .06], [.08, .12, .035])
  geo.set(GLOW, [.12, .19, .05], LIT)
  for (let i = 0; i < 110; i++) {
    const x = dice.between(-1, 1) * breadth
    const high = dice.between(.04, .11)
    const lean = dice.between(-.02, .02)
    const y = y0 + dice.between(0, .1)
    if (!geo.low || i % 3 === 0) {
      geo.quad([x - .003, y, .043], [x + .003, y, .043], [x + lean + .001, y + high, .043], [x + lean, y + high, .043],
        [0, 0, 1], [0, 0, 1, 0, 1, 1, 0, 1])
    }
  }
  for (let i = 0; i < 26; i++) {
    geo.set(GLOW, dice.pick([[1.3, .35, .2], [1.4, 1.1, .35], [1.2, 1.2, 1.1]]), LIT),
      blot(dice.between(-.93, .93), y0 + dice.between(.05, .17), .045, .007, 6)
  }
}

export const ODD = {
  hearth(kit) { // somebody's idea of a living room, with a window onto a place none of them had seen
    const { site, geo, dice, width: roomWidth, depth: roomDepth, thick: wallThick, each } = kit
    let fire = null
    each((u, i, side) => {
      if (i === 0) { // the window
        geo.solid = false
        const wide = .95
        const y0 = 1
        const y1 = 2.2
        meadow(geo, dice, wide, y0, y1)
        geo.set(TIMBER, [1.7, 1.2, .8], NEAT)
        for (const [x0, index, width, height] of [[-wide - .07, y0 - .07, wide + .07, y0], [-wide - .07, y1, wide + .07,
          y1 + .07], [-wide - .07, y0, -wide, y1], [wide, y0, wide + .07, y1], [-.02, y0, .02, y1], [-wide, 1.58, wide,
          1.62]])
        {
          geo.slab(x0, index, 0, width, height, .08, .008)
        }
        geo.slab(-wide - .14, y0 - .11, 0, wide + .14, y0 - .06, .2, .01)
        geo.set(FABRIC, [.55, .4, .25], NEAT)
        for (const side of [-1, 1]) {
          for (let index = 0; index < 6; index++) {
            geo.cyl([side * (wide + .02 + index * .06), .75, .12 + (index & 1) * .03], [
              side * (wide + .02 + index * .06),
              y1 + .16,
              .1
            ], .045, .035, 8)
          }
        }
        geo.set(STEEL, [.9, .7, .4], NEAT).cyl([-wide - .45, y1 + .17, .1], [wide + .45, y1 + .17, .1], .014, .014, 8)
        geo.solid = true
        site.lamp([0, 1.6, .4], [1, .6, .3], 1, 6)
        site.use('look', [0, 1.6, .2], { what: 'meadow', label: 'Look out' })
        site.surf([.6, .95, .12])
      } else if (i === 1) {
        fire = [side, u]
        fireplace(site)
      } else if (i === 2) {
        dresser(site)
      } else if (i < 6) PROPS.bookshelf(site)
    })
    // the seats are drawn up to the fire, wherever that came to stand
    const [side, u] = fire || ['z1', roomWidth / 2]
    const alongX = side[0] === 'x'
    const center = Math.max(2.3,
      Math.min((alongX ? roomDepth : roomWidth) - 2.3,
        alongX ? side[1] === '0' ? roomDepth - u : u : side[1] === '0' ? u : roomWidth - u))
    const half = Math.min(2.85, (alongX ? roomWidth : roomDepth) / 2)
    geo.push().move(alongX ? side[1] === '0' ? half : roomWidth - half : center, 0,
      alongX ? center : side[1] === '0' ? half : roomDepth - half).rotY(
        { x0: -1, x1: 1, z0: 2, z1: 0 }[side] * Math.PI / 2
      )
    fireside(site, () => PROPS.sofa(site))
    geo.pop()
  },
  // the ship on a table, true to scale and lying the way the ship lies, with a red light where it stands
  modelroom(kit) {
    const { site, geo, dice, width: roomWidth, depth: roomDepth, height: roomHeight, room } = kit
    const SCALE = 3.3 / 8000
    const x = roomWidth / 2
    const z = roomDepth / 2
    const tall = 1.06
    const halfDeep = 336 * SCALE * 1.5
    const dy = 1.7
    geo.push().move(x, 0, z)
    geo.set(TIMBER, [1.2, .85, .6], NEAT).slab(-1.95, .82, -.72, 1.95, .9, .72, .02)
    geo.set(FABRIC, [.05, .12, .1], NEAT).slab(-1.88, .895, -.65, 1.88, .905, .65, .004)
    geo.set(STEEL, [.4, .4, .4], NEAT)
    for (const width of [-1.6, 1.6]) geo.slab(width - .1, 0, -.45, width + .1, .82, .45, .02)
    geo.hit(0, .45, 0, 3.9, .9, 1.44)
    geo.solid = false
    // blunt aft, drawn out to a narrow bow
    const high = 270 * SCALE * dy
    const height = high / 2
    const STERN = -1.6
    const length = 1.7
    const fullnessAt = share => Math.min(1, .6 + share * 9) * (share < .62 ? 1 : 1 - .82 * ((share - .62) / .38) ** 1.7)
    const painted = { rust: .02, grow: 0, variant: 4 }
    const curveAt = share => STERN + (length - STERN) * share
    const cut = (u, scale) => {
      const angle = u * 6.28319
      const cosine = Math.cos(angle)
      const sine = Math.sin(angle)
      const squareness = 5
      const distance = (Math.abs(cosine) ** squareness + Math.abs(sine) ** squareness) ** (-1 / squareness)
      return [Math.max(-.93, Math.min(.93, cosine * distance)) * scale,
        Math.max(-.86, Math.min(.86, sine * distance)) / .86 * scale]
    }
    const skin = (share, u, scale = 1) => {
      const fullness = fullnessAt(share) * scale
      const [y, z] = cut(u, 1)
      return [curveAt(share), tall + z * height * (.35 + .65 * fullness), y * halfDeep * fullness]
    }
    geo.set(CERAMIC, [.27, .28, .28], painted).sheet(56, 48, (u, v) => skin(v, -u))
    for (const [share, amount] of [[0, 1], [1, -1]]) {
      geo.sheet(28, 2, (u, v) => skin(share, -amount * u, Math.max(.001, v)))
    }
    geo.set(CERAMIC, [.09, .1, .105], { ...painted, variant: 2 })
    for (let i = 1; i < 26; i++) {
      const share = i / 26
      geo.tube(Array.from({ length: 33 }, (_, i) => skin(share, i / 32, 1.0015)), i % 5 ? .0011 : .0032, 4)
    }
    for (const u of [.02, .045, .455, .48, .52, .545, .955, .98]) {
      geo.tube(Array.from({ length: 30 }, (_, i) => skin(.03 + i / 31, u, 1.0015)), .0009, 4)
    }
    // the long back with its housings
    geo.set(CERAMIC, [.19, .2, .205], painted)
    for (let i = 0; i < 9; i++) {
      const share = .1 + i * .075
      const depth = .05 + (i % 3) * .018
      const y = tall + height * (.35 + .65 * fullnessAt(share))
      geo.slab(curveAt(share) - .09, y - .004, -halfDeep * depth * 2.2, curveAt(share) + .09,
        y + .012 + (i % 4 === 1 ? .016 : 0), halfDeep * depth * 2.2, .004)
        .slab(curveAt(share) - .07, tall - height * (.35 + .65 * fullnessAt(share)) - .012, -halfDeep * depth * 2,
          curveAt(share) + .07, tall - height * (.35 + .65 * fullnessAt(share)) + .004, halfDeep * depth * 2, .004)
    }
    // the docks
    for (const side of [-1, 1]) {
      for (const [share, width] of [[.16, .09], [.3, .055], [.42, .09]]) {
        const z = side * halfDeep * fullnessAt(share)
        geo.set(CERAMIC, [.04, .045, .05], { ...NEAT, variant: 2 }).slab(curveAt(share) - width, tall - height * .62,
          z - .002, curveAt(share) + width, tall - height * .1, z + .002, .001)
        geo.set(CERAMIC, [.78, .5, .14], { ...NEAT, variant: 2 })
        for (const y of [tall - height * .64, tall - height * .08]) {
          geo.slab(curveAt(share) - width - .004, y - .002, z - .003, curveAt(share) + width + .004, y + .002, z + .003,
            .0005)
        }
        geo.set(GLOW, [.9, .72, .42], LIT).slab(curveAt(share) - width * .8, tall - height * .16, z - .0028,
          curveAt(share) + width * .8, tall - height * .145, z + .0028, 0)
      }
    }
    // engine bells
    geo.set(STEEL, [.55, .56, .58], NEAT)
    for (const x of [-.6, 0, .6]) {
      for (const place of [-.42, .42]) {
        const y = tall + place * high * .82
        const z = x * halfDeep
        geo.cyl([STERN - .06, y, z], [STERN + .04, y, z], .026, .03, 20)
        geo.push().move(STERN - .05, y, z).rotZ(Math.PI / 2)
        geo.set(STEEL, [.4, .38, .36], NEAT).lathe(0, 0, 0, [[.018, 0], [.024, .03], [.036, .075], [.043, .12], [.04,
          .12], [.032, .07], [.012, .02], [0, .02]], 24)
        geo.pop()
        geo.set(STEEL, [.55, .56, .58], NEAT)
      }
    }
    // radiators, masts
    geo.set(CERAMIC, [.075, .08, .09], { ...NEAT, variant: 2 })
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        geo.push().move(STERN + .16 + i * .13, tall + height * .5, side * halfDeep * .98).rotX(side * .5).slab(-.05,
          -.001, side > 0 ? 0 : -.09, .05, .001, side > 0 ? .09 : 0, .0004).pop()
      }
    }
    geo.set(STEEL, [1.2, 1.2, 1.2], NEAT)
    for (const [share, amount] of [[.72, .09], [.78, .06], [.9, .05]]) {
      const y = tall + height * (.35 + .65 * fullnessAt(share))
      geo.cyl([curveAt(share), y, 0], [curveAt(share), y + amount, 0], .0016, .0008, 5)
    }
    // decks of windows
    for (const side of [-1, 1]) {
      for (let index = 0; index < 9; index++) {
        for (let i = 0; i < 74; i++) {
          if (dice.chance(.62)) continue
          const share = .06 + i * .0112
          const y = tall + (index / 8 - .5) * high * .62 * (.35 + .65 * fullnessAt(share))
          if (y < tall - height * .06 && (share < .22 || share > .25 && share < .36 || share > .37 && share < .48))
            continue
          geo.set(GLOW, dice.chance(.85) ? [.85, .64, .34] : [.3, .55, .65], LIT).box(curveAt(share), y,
            side * (halfDeep * fullnessAt(share) + .0012), .0042, .0022, .0016, 0)
        }
      }
    }
    geo.set(STEEL, [1.9, 1.45, .7], NEAT)
    for (const share of [.24, .72]) {
      const x = curveAt(share)
      const y = tall - height * (.35 + .65 * fullnessAt(share))
      geo.cyl([x, .905, 0], [x, .915, 0], .07, .065, 24).cyl([x, .91, 0], [x, y - .02, 0], .012, .012, 12).tube(
        curve([[x, y + .03, -halfDeep * .55], [x, y - .012, -halfDeep * .3], [x, y - .02, 0], [x, y - .012,
          halfDeep * .3], [x, y + .03, halfDeep * .55]], 14),
        .008,
        8
      )
    }
    geo.set(STEEL, [1.9, 1.45, .7], NEAT).slab(-.3, .906, .5, .3, .955, .515, .003)
    text(geo, 'SCALE 1:' + Math.round(PLAN.cellsLong * CELL / (length - STERN)), 0, .93, .517, .032, [1.6, 1.2, .6], {
      ink: 1,
      pad: 0
    })
    const farX = curveAt((room.cx + room.width / 2) / PLAN.cellsLong)
    const lampY = tall + ((room.cy + .5) / DECKS - .5) * high
    const lampZ = (2 * (room.cz + room.depth / 2) / PLAN.cellsWide - 1) * halfDeep * .9
    const out = lampZ < 0 ? -halfDeep - .03 : halfDeep + .03
    geo.set(GLOW, [1.4, .06, .03], LIT).blob(farX, lampY, out, .014, .014, .014, 10, 0).cyl([farX, lampY, out], [farX,
      tall + high / 2 + .14, out], .0016, .0016, 5).cyl([farX, tall + high / 2 + .14, lampZ], [farX,
        tall + high / 2 + .14, out], .0016, .0016, 5).cyl([farX, tall + high / 2 + .01, lampZ], [farX,
        tall + high / 2 + .14, lampZ], .0016, .0016, 5)
    geo.solid = true
    for (const [word, x, z, angle] of [['BOW', 1.96, 0, 1.5708], ['STERN', -1.96, 0, -1.5708], ['STARBOARD', 0, .73, 0],
      [
        'PORT',
        0,
        -.73,
        Math.PI
      ]])
    {
      geo.push().move(x, .86, z).rotY(angle)
      text(geo, word, 0, 0, .004, .065, [.12, .09, .05])
      geo.pop()
    }
    site.use('look', [0, tall, .4], { what: 'model', label: 'The ship, to scale' })
    site.use('look', [0, tall, -.4], { what: 'model', label: 'The ship, to scale' })
    geo.pop()
    for (const width of [-1.1, 1.1]) spotlight(kit, x + width, roomHeight - .7, z, [.62, .51, .37], 7)
    let number = 0
    kit.each(() => {
      number++ < 4 && [maker, PROPS.terminal, PROPS.bookshelf, PROPS.shelf][number - 1](site)
    })
  },
  clockroom(kit) { // every clock that was ever taken off a wall; all but one agree
    const { site, geo, dice, width: roomWidth, depth: roomDepth, height: roomHeight, room } = kit
    const height = dice.whole(0, 11)
    const measure = dice.whole(0, 59)
    let first = 1
    let number = 0
    kit.each(() => {
      if (number === 1) {
        geo.push().move(0, 0, .02)
        tall(site, height, measure)
        geo.pop()
      }
      const odd = number === 1 ? null : wallOf(site, 1.4, roomHeight, height, measure, first, number)
      number++
      if (odd) {
        first = 0
        site.use('look', [odd[0], odd[1], .15], { what: 'clock', label: 'The clock that is wrong' })
      }
      site.use('look', [dice.between(-.5, .5), 1.4, .15], { what: 'clocks', label: 'Clocks' })
    })
    clocktable(site, roomWidth / 2, roomDepth / 2, roomDepth > roomWidth ? Math.PI / 2 : 0, height, measure)
    spotlight(kit, roomWidth / 2, roomHeight - .4, roomDepth / 2, [1, .78, .5], 10)
  },
  quiet(kit) { // a chamber that swallows sound; the ship stops when the hatch closes
    const { site, geo, dice, width: roomWidth, depth: roomDepth, height: roomHeight, thick: wallThick } = kit
    const radius = .44
    const deep = .3
    geo.solid = false
    const tone = i =>
      geo.set(FABRIC, [.2, .195, .23].map(v => v * (.85 + .3 * chanceOf('curtain', kit.room.seed, i))), { rust: 0,
        grow: .05 })
    let index = 0
    // a block of foam, two ridges along `along`. along, across and normal are right-handed, half: half its width
    const wedges = (middle, along, across, normal, half) => {
      tone(index++)
      const center = (x, y, z) => middle.map((v, i) => v + along[i] * x + across[i] * y + normal[i] * z)
      const tri = (normal, ...points) => {
        const i = points.map((v, index) => geo.vertex(v, normal, index === 1 ? half : 0, index === 2 ? half : 0))
        geo.tri(...i)
      }
      // the slab it is cut from closes the seams
      for (const y of [-half, 0]) {
        geo.quad(center(-half, y, 0), center(half, y, 0), center(half, y + half / 2, deep),
          center(-half, y + half / 2, deep)).quad(center(half, y + half, 0), center(-half, y + half, 0),
            center(-half, y + half / 2, deep), center(half, y + half / 2, deep))
        tri(along.map(v => -v), center(-half, y, 0), center(-half, y + half / 2, deep), center(-half, y + half, 0))
        tri(along, center(half, y, 0), center(half, y + half, 0), center(half, y + half / 2, deep))
      }
      const width = half + .03
      geo.quad(center(-width, -width, .012), center(width, -width, .012), center(width, width, .012),
        center(-width, width, .012))
    }
    kit.walls((len, free) => {
      const columns = Math.round((len - wallThick * 2) / radius)
      const rows = Math.floor((roomHeight - .06) / radius)
      const pitch = (len - wallThick * 2) / columns
      const height = Math.min(pitch, (roomHeight - .04) / rows) / 2
      const rise = (roomHeight - .02) / rows
      const put = (u, y, height, share) =>
        wedges([u, y, wallThick + .035], share ? [1, 0, 0] : [0, 1, 0], share ? [0, 1, 0] : [-1, 0, 0], [0, 0, 1],
          height)
      const fits = (u, y, high) => free(u, high + .14, y - high + .1)
      for (let i = 0; i < columns; i++) {
        for (let j = 0; j < rows; j++) {
          const u = wallThick + (i + .5) * pitch
          const y = (j + .5) * rise
          if (fits(u, y, height)) {
            put(u, y, height, (i + j) & 1)
          } else {
            for (const leftRight of [-1, 1]) {
              for (const side of [-1, 1]) {
                if (fits(u + leftRight * height / 2, y + side * height / 2, height / 2)) {
                  put(u + leftRight * height / 2, y + side * height / 2, height / 2, (i + j) & 1)
                }
              }
            }
          }
        }
      }
    })
    {
      const columns = Math.round((roomWidth - wallThick * 2) / radius)
      const rows = Math.round((roomDepth - wallThick * 2) / radius)
      const pitchX = (roomWidth - wallThick * 2) / columns
      const pitchZ = (roomDepth - wallThick * 2) / rows
      const height = Math.min(pitchX, pitchZ) / 2
      for (let i = 0; i < columns; i++) {
        for (let j = 0; j < rows; j++) {
          const x = wallThick + (i + .5) * pitchX
          const z = wallThick + (j + .5) * pitchZ
          if (Math.hypot(x - roomWidth / 2, z - roomDepth / 2) > .4) {
            wedges([x, roomHeight - .004, z], (i + j) & 1 ? [1, 0, 0] : [0, 0, 1], (i + j) & 1 ? [0, 0, 1] : [-1, 0, 0],
              [0, -1, 0], height)
          }
        }
      }
    }
    geo.solid = true
    geo.push().move(roomWidth / 2, 0, roomDepth / 2)
    PROPS.chair(site, 0, 0)
    geo.set(STEEL, [.4, .4, .4], NEAT).cyl([.7, 0, .1], [.7, 1.25, .1], .012, .012, 8).cyl([.7, 0, .1], [.7, .02, .1],
      .13, .13, 18)
    geo.set(STEEL, [.7, .7, .7], NEAT).cyl([.7, 1.25, .1], [.55, 1.33, .05], .025, .03, 12)
    site.use('look', [.6, 1.3, .1], { what: 'mic', label: 'Microphone' })
    geo.pop()
    spotlight(kit, roomWidth / 2, roomHeight - .75, roomDepth / 2, [.85, .9, 1], 7)
  },
  specimens(kit) { // tall jars, still lit
    const { site, geo, dice, height: roomHeight } = kit
    let number = 0
    kit.each(() => {
      const col = dice.pick([[.2, .75, .4], [.25, .7, .65], [.7, .6, .2]])
      geo.set(STEEL, [.35, .37, .36], { rust: .3, grow: .2 }).slab(-1.35, 0, .02, 1.35, .5, .62, .02).slab(-1.35, 2,
        .02, 1.35, 2.14, .62, .02)
      geo.hit(0, 1.05, .32, 2.7, 2.1, .6)
      // the light sits in the foot of the jar; higher up the water has gone thick, and it does not reach the lid any
      // more
      for (let i = -1; i <= 1; i++) {
        const x = i * .88
        const dark = dice.chance(.2)
        const shade = dark ? [.03, .04, .035] : col
        geo.set(STEEL, [.8, .8, .75], NEAT).cyl([x, .5, .32], [x, .58, .32], .3, .29, 24).cyl([x, 1.92, .32], [x, 2,
          .32], .29, .3, 24)
        geo.solid = false
        const full = dice.between(.86, .97)
        {
          const firstVertex = geo.vertexCount
          const sway = dice.between(0, 6)
          geo.set(GLOW, shade, LIT).sheet(geo.low ? 9 : 14, geo.low ? 9 : 14, (u, v) => {
            const angle = Math.PI * (.9 + u * 1.2)
            return [x + Math.cos(angle) * .27, .58 + v * 1.34, .32 + Math.sin(angle) * .27]
          }).paint(firstVertex, (u, v) => {
            const side = Math.abs(u - .5) * 2
            const mud = .5 + .5 * Math.sin(u * 7 + sway + Math.sin(v * 5 + sway) * 1.6)
            const long = v > full
              ? .05
              : (.2 + 1.15 * Math.exp(-v * 3.1) + .1 * Math.exp(-(((v - full) / .02) ** 2))) * (1 - .55 * side * side) *
                (1 - .3 * mud * v)
            const lift = v > full ? 0 : v * .35
            return [shade[0] * long * (.75 + lift), shade[1] * long, shade[2] * long * (1 - lift * .6)]
          })
        }
        // what shows that there is glass
        geo.set(GLOW, dark ? [.03, .035, .03] : col.map(v => .06 + v * .14), LIT)
        for (const [y, thick] of [[-.92, .011], [-.8, .004], [.98, .006]]) {
          geo.quad([x + Math.sin(y) * .288, .6, .32 + Math.cos(y) * .288], [x + Math.sin(y + thick * 4) * .288, .6,
            .32 + Math.cos(y + thick * 4) * .288], [x + Math.sin(y + thick * 4) * .288, 1.9,
            .32 + Math.cos(y + thick * 4) * .288], [x + Math.sin(y) * .288, 1.9, .32 + Math.cos(y) * .288], [
            Math.sin(y),
            0,
            Math.cos(y)
          ], [0, 0, 1, 0, 1, 1, 0, 1])
        }
        if (!dark) {
          for (let j = 0; j < 6; j++) {
            const angle = dice.between(-1.2, 1.2)
            const width = dice.between(.12, .24)
            geo.set(GLOW, col.map(v => .12 + v * .55), LIT).blob(x + Math.sin(angle) * width,
              dice.between(.64, .58 + 1.34 * full), .32 + Math.cos(angle) * width, dice.between(.003, .008),
              dice.between(.003, .008), .005, 6, 0)
          }
        }
        const creature = dice.whole(0, 3)
        const tint = dice.pick([[1.3, .9, .75], [.8, .85, .7], [1.1, .6, .6]])
        geo.set(FLESH, tint, { rust: 0, grow: 0 })
        if (creature === 0) {
          geo.blob(x, 1.3, .32, .13, .19, .12, 14, .18)
          for (let j = 0; j < 6; j++) {
            const angle = j * 1.05
            geo.tube([[x, 1.2, .32], [x + Math.cos(angle) * .1, 1.02, .32 + Math.sin(angle) * .1], [
              x + Math.cos(angle) * .15,
              .8,
              .32 + Math.sin(angle) * .13
            ], [x + Math.cos(angle) * .07, .66, .32 + Math.sin(angle) * .08]], share => .022 * (1.15 - share), 6)
          }
        } else if (creature === 1) {
          const points = []
          for (let j = 0; j < 40; j++) {
            points.push([x + Math.cos(j * .42) * .14, .7 + j * .026, .32 + Math.sin(j * .42) * .13])
          }
          geo.tube(points, share => .032 * Math.sin(.15 + share * 2.8) + .006, 8)
        } else if (creature === 2) {
          for (let j = 0; j < 9; j++) {
            geo.blob(x + dice.between(-.14, .14), .7 + j * .12, .32 + dice.between(-.1, .1), .06, .075, .06, 9, .08)
          }
        } else {
          geo.set(MATERIAL.LEAF, [.7, .9, .6], { rust: .3 })
          for (let j = 0; j < 16; j++) {
            const angle = j * 2.4
            geo.leaf([x, .62 + j * .07, .32], [Math.cos(angle), .9, Math.sin(angle)], .2, .05, 1, 3, .5)
          }
        }
        if (!dark && i === 0) site.lamp([x, 1.4, .75], col.map(v => v * .7), 1, 5)
        geo.solid = true
        text(geo, 'S ' + dice.whole(100, 999), x, .3, .624, .08, [.06, .07, .06])
      }
      if (number++ < 4) site.use('look', [0, 1.3, .7], { what: 'jar', number, label: 'Specimens' })
      site.surf([-.44, .52, .55])
    })
    examine(kit, spotlight)
    if (!number) spotlight(kit, kit.width / 2, roomHeight - .4, kit.depth / 2, [.5, .9, .7])
  },
  upside: kit => upside(kit, PROPS), // furnished with great care, on the ceiling
  phones(kit) { // an exchange with nobody at it
    const { site, geo, dice, width: roomWidth, depth: roomDepth, height: roomHeight, thick: wallThick } = kit
    let number = 0
    const mine = dice.whole(0, 5)
    kit.each(() => {
      geo.set(TIMBER, [1.3, .85, .6], { rust: .1, grow: .1 }).slab(-1.3, .85, 0, 1.3, 2.05, .06, .012)
      geo.solid = false
      for (let j = 0; j < 2; j++) {
        for (let i = 0; i < 4; i++) {
          const x = -.96 + i * .64
          const y = 1.68 - j * .56
          const off = dice.chance(.24) && j > 0
          const hot = !off && number === 0 && i === 1 && j === 0
          phone(site, x, y, .06, { hot, off })
          if (hot) site.use('phone', [x, y, .2])
        }
      }
      geo.solid = true
      if (number++ % 2 === 0) site.lamp([0, 2.35, .7], [1, .8, .5], 1, 6)
      text(geo, 'EXCHANGE ' + dice.whole(2, 9), 0, 2.2, .02, .13, [.05, .06, .05], { lamp: 1, ink: 2 })
      site.surf([.9, .02, .5])
    })
    spotlight(kit, roomWidth / 2, roomHeight - .4, roomDepth / 2, [1, .75, .45], 9)
    if (roomWidth >= 7 && roomDepth >= 7) switchboard({ site, geo, dice }, roomWidth, roomDepth)
  },
  tank(kit) { // a column of lit water, and what has grown round it
    const { site, height: roomHeight } = kit
    column(kit)
    let number = 0
    kit.each(() => {
      number++ < 2 ? PROPS.console(site) : pipe(site, [[0, 0, .15], [0, roomHeight, .15]], .09)
    })
  },
  valves(kit) { // plant room: where the pipes of a section meet, and a hatch behind them
    const { site, geo, dice, width: roomWidth, depth: roomDepth, height: roomHeight } = kit
    const draw = { pipe, valve, gauge }
    let number = 0
    kit.each(() => {
      manifold(site, roomHeight, number, draw)
      if (number++ < 3) site.use('look', [0, 1.3, .5], { what: 'valve', number, label: 'Turn a valve' })
    })
    if (roomWidth >= 8 && roomDepth >= 8) {
      geo.push().move(roomWidth / 2, 0, roomDepth / 2)
      vessel(site, roomHeight, draw)
      geo.pop()
    }
    spotlight(kit, Math.min(roomWidth / 2 + 1.2, roomWidth - .8), roomHeight - .4, roomDepth / 2,
      dice.pick([[1, .5, .2], [1, .75, .4], [.6, 1, .7]]), 9)
  },
  // two decks of memory: aisles of cabinets, reels that stopped in the middle of something
  datahall(kit) {
    // every hall is laid out and painted its own way
    const { site, geo, dice, width: roomWidth, depth: roomDepth, height: roomHeight } = kit
    const alongX = Math.abs(roomWidth - roomDepth) < 5 ? dice.chance(.5) : roomWidth >= roomDepth
    const long = alongX ? roomWidth : roomDepth
    const across = alongX ? roomDepth : roomWidth
    const rows = Math.max(1, Math.floor((across - 4.4) / 3))
    const columns = Math.floor((long - 5) / 1.25)
    const height = dice.pick([3.1, 3.1, 2.35, 2.7])
    const tapes = dice.pick([.12, .45, .45, .85])
    const missing = dice.pick([.04, .08, .25])
    const island = columns > 4 && dice.chance(.45)
    const [paint, odd] = dice.pick([[[.72, .7, .6], [.55, .24, .12]], [[.5, .62, .66], [.8, .78, .7]], [[.34, .36, .38],
      [
        .7,
        .3,
        .1
      ]], [[.62, .68, .5], [.3, .34, .3]]])
    let turned = 0
    geo.push()
    if (!alongX) geo.move(roomWidth, 0, 0).rotY(-Math.PI / 2)
    for (let j = 0; j < rows; j++) {
      const z = across / 2 + (j - (rows - 1) / 2) * 3
      if (island && j === rows >> 1) {
        geo.push().move(long / 2, 0, z)
        PROPS.table(site)
        geo.pop()
      }
      for (let i = 0; i < columns; i++) {
        const x = long / 2 + (i - (columns - 1) / 2) * 1.25
        const gone = dice.chance(missing)
        if (gone || island && j === rows >> 1 && Math.abs(i - (columns - 1) / 2) < 1.6) continue
        geo.hit(x, height / 2, z, 1.25, height, 1.04)
        const body = i % 4 === 3 ? odd : paint
        geo.set(PANEL, [.16, .16, .17], NEAT).slab(x - .56, 0, z - .46, x + .56, .1, z + .46, .01)
        geo.set(PANEL, body, { rust: .35, grow: .5 }).slab(x - .6, .1, z - .5, x + .6, height, z + .5, .03)
        geo.solid = false
        geo.set(PANEL, i % 4 === 3 ? paint : odd, { rust: .3, grow: .3 }).slab(x - .605, height - .34, z - .505,
          x + .605, height - .1, z + .505, .008)
        geo.set(STEEL, [.5, .5, .5], NEAT)
        for (const width of [-.3, 0, .3]) {
          geo.slab(x + width - .11, height, z - .3, x + width + .11, height + .035, z + .3, .008)
        }
        for (const side of [-1, 1]) {
          geo.push().move(x, 0, z).rotY(side < 0 ? Math.PI : 0).move(0, 0, .5)
          const kind = dice.random()
          const live = site.lampState(.75)
          text(geo, 'ABCDEFGH'[(j * 2 + (side < 0 ? 1 : 0)) % 8] + String(i + 1).padStart(2, '0'), -.42, height - .22,
            .007, .13, (i % 4 === 3 ? paint : odd).map(v => v * .55), { ink: 0, pad: .1 })
          geo.set(LAMP, live ? [.45, .85, 1] : [.05, .07, .08], { variant: live, grow: 0 }).slab(.02, height - .235,
            .006, .52, height - .205, .012, .002)
          front(site, i, j, side, { live, tape: kind < tapes, body,
            spin: kind < tapes && live && turned < 2 && (turned += 1) })
          geo.set(PANEL, body.map(v => v * .8), { rust: .4 }).slab(-.5, .22, 0, .5, .98, .015, .004)
          geo.set(PANEL, [.07, .07, .075], NEAT)
          for (let y = 0; y < 7; y++) {
            geo.slab(-.4, .32 + y * .066, .0145, .4, .32 + y * .066 + .03, .017, 0)
          }
          geo.set(STEEL, [1.4, 1.4, 1.35], NEAT).slab(.4, .8, .015, .43, .93, .04, .005)
          geo.pop()
        }
        geo.solid = true
      }
      for (let index = 0; index < 3; index++) {
        cable(site, [long / 2 - columns * .6, height, z + dice.between(-.3, .3)], [long / 2 + columns * .6, height,
          z + dice.between(-.3, .3)], -dice.between(.1, .4), .04)
      }
      geo.set(STEEL, [.6, .6, .6], { rust: .6 }).slab(long / 2 - columns * .62, height + .8, z - .35,
        long / 2 + columns * .62, height + .85, z + .35, .01)
    }
    for (let i = 0; i < Math.ceil(long / 5); i++) {
      for (let j = 0; j <= rows; j++) {
        const x = (i + .5) * long / Math.ceil(long / 5)
        const z = across / 2 + (j - rows / 2) * 3
        const variant = site.lampState(.8)
        const tint = dice.pick([[.55, .85, 1], [.55, .85, 1], [.4, 1, .6]])
        geo.solid = false
        geo.set(STEEL, [.5, .5, .5]).cyl([x, 4.3, z], [x, roomHeight, z], .01, .01, 5, false)
        geo.set(LAMP, variant ? tint : [.09, .09, .09], { variant }).slab(x - .6, 4.24, z - .06, x + .6, 4.3, z + .06,
          .01)
        geo.solid = true
        if (variant) site.lamp([x, 4.1, z], tint, variant, 11)
      }
    }
    geo.pop()
    let placed = 0
    kit.each(() => {
      const draw = [PROPS.console, PROPS.terminal, PROPS.rack, PROPS.breaker, PROPS.rack][placed++ % 5]
      if (dice.chance(.75) || placed < 3) draw(site)
    })
  }
}

// How strange a room may be at each step further in, and which need an open floor.
export const DEPTH = [['hearth', 'modelroom', 'clockroom'], ['specimens', 'phones', 'quiet', 'tank', 'clockroom'], [
  'upside',
  'quiet',
  'hearth',
  'tank',
  'upside'
]]

export const ROOMY = ['modelroom', 'tank', 'hearth']
