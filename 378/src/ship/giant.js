// Halls four decks high against the hull, with a window onto space. Same kit as odd.js. In here z = 0 is the inner wall
// and z = depth the hull,
// whichever side of the ship it is.
import { made } from './made.js'
import { MATERIAL } from './geo.js'
import { boat } from './boat.js'
import { beams, castings, container, folds, STACKED } from './box.js'
import { PROPS } from './props.js'
import { pipe, cable } from './fittings.js'
import { borer, gears, press } from './forge.js'
import { LEFT } from './street.js'
import { Dice, diceFor, numberOf } from '../lib/chance.js'
import * as V from '../lib/vectors.js'

const { DIRT, BARK, MOSS, WATER, LEAF, PANEL, STEEL, RUBBER, GRATE, CERAMIC, LAMP } = MATERIAL
const YEL = [1.25, .85, .2]
const DARK = [.3, .3, .3]
const WORN = { rust: .5, grow: .3 }
const SHINE = { rust: .08, grow: .05 }
const NAMES = ['PETREL', 'LANTERN', 'MARTLET', 'OSPREY', 'SANDPIPER', 'LITTLE AUK', 'WAGTAIL', 'STORMCOCK', 'FIELDFARE',
  'NIGHTJAR']
const PAINT = [[1.05, 1, .88], [.9, .42, .14], [.42, .58, .66], [.95, .78, .25], [.55, .6, .42], [.7, .2, .14]]

// a work light on a mast: at this height the ceiling is no use to anybody
function flood(kit, x, z, yaw, sure) {
  const { site, geo, dice } = kit
  const variant = site.lampState(sure ? .95 : .6) || (sure ? 1 : 0)
  const col = dice.pick([[1, .86, .62], [.8, .92, 1], [1, .72, .4]])
  geo.push().move(x, 0, z).rotY(yaw)
  geo.set(STEEL, DARK, WORN).cyl([0, 0, 0], [0, 5, 0], .05, .035, 10)
  for (let i = 0; i < 3; i++) {
    geo.cyl([0, .7, 0], [Math.cos(i * 2.094) * .7, .02, Math.sin(i * 2.094) * .7], .025, .025, 7)
  }
  geo.solid = false
  for (const index of [-.36, .36]) {
    geo.push().move(index, 5, .1).rotX(.5)
    geo.set(PANEL, YEL, WORN).slab(-.3, -.2, -.12, .3, .2, .08, .03)
    geo.set(LAMP, variant ? col : [.09, .09, .09], { variant }).slab(-.25, -.15, .08, .25, .15, .1, .01)
    geo.pop()
  }
  geo.solid = true
  geo.hit(0, 1, 0, .3, 2, .3)
  if (variant) site.lamp([0, 4.7, .5], col.map(v => v * 17), variant, 30)
  geo.pop()
}

function catwalk(kit) { // stairs up the inner wall to a walkway with a control desk at the end
  const { site, geo, dice, width: roomWidth, inner } = kit
  const count = 24
  const run = .32
  const long = count * run
  const y = count * .18
  let dir = 0
  for (const index of dice.shuffle([1, -1])) {
    if (!dir && inner(index > 0 ? 1 + long / 2 : roomWidth - 1 - long / 2, long / 2 + .4, 1)) dir = index
  }
  if (!dir) return null
  // (kept unmirrored: mirrored matrices would turn faces inside out)
  geo.push()
  if (dir < 0) geo.move(roomWidth, 0, 0).basis([-1, 0, 0], [0, 1, 0], [0, 0, 1])
  geo.pop()
  const mirrored = u => dir > 0 ? u : roomWidth - u
  const box = (x0, x1, y0, y1, z0, z1, layer, tint, wear) =>
    geo.set(layer, tint, wear).slab(Math.min(mirrored(x0), mirrored(x1)), y0, z0, Math.max(mirrored(x0), mirrored(x1)),
      y1, z1, .01)
  const z0 = .25
  const z1 = 1.85
  for (let i = 0; i < count; i++) {
    const top = 1 + i * run
    const height = (i + 1) * .18
    box(top, top + run + .03, height - .04, height, z0, z1, GRATE, [1, 1, 1], WORN)
    geo.hit(mirrored(top + run / 2), height / 2, (z0 + z1) / 2, run, height, z1 - z0)
  }
  const top = 1 + long
  const end = roomWidth - 1
  for (const z of [z0, z1]) {
    geo.set(PANEL, YEL, WORN).tube([[mirrored(1), .02, z], [mirrored(top), y - .1, z]], .07, 6)
    geo.tube([[mirrored(1), 1.1, z], [mirrored(top), y + 1.05, z]], .026, 8)
  }
  for (let i = 0; i <= 6; i++) {
    geo.cyl([mirrored(1 + long * i / 6), y * i / 6, z1], [mirrored(1 + long * i / 6), y * i / 6 + 1.08, z1], .02, .02,
      7)
  }
  box(top, end, y - .12, y, z0, z1, GRATE, [1, 1, 1], WORN)
  geo.hit(mirrored((top + end) / 2), y - .06, (z0 + z1) / 2, end - top, .12, z1 - z0)
  geo.hit(mirrored((top + end) / 2), y + .6, z1, end - top, 1.2, .08)
  geo.hit(mirrored(end), y + .6, (z0 + z1) / 2, .08, 1.2, z1 - z0)
  geo.set(PANEL, YEL, WORN)
  for (const place of [.55, 1.05]) {
    geo.cyl([mirrored(top), y + place, z1], [mirrored(end), y + place, z1], .024, .024, 8).cyl([mirrored(end),
      y + place, z0], [mirrored(end), y + place, z1], .024, .024, 8)
  }
  for (let x = top; x < end + .1; x += (end - top) / Math.round((end - top) / 1.6)) {
    geo.cyl([mirrored(x), y, z1], [mirrored(x), y + 1.05, z1], .02, .02, 7)
    geo.set(STEEL, DARK, WORN).tube([[mirrored(x), y - .1, z1], [mirrored(x), y - .9, z0 - .04]], .03, 6)
    geo.set(PANEL, YEL, WORN)
  }
  geo.push().move(mirrored(end - .95), y, .2)
  PROPS.terminal(site)
  geo.pop()
  site.surf([mirrored(end - 3), y + .02, .7])
  site.surf([mirrored(end - 6), y + .02, .6])
  const variant = site.lampState(.8)
  geo.solid = false
  geo.set(LAMP, variant ? [1, .8, .5] : [.09, .09, .09], { variant }).slab(mirrored(end - .95) - .5, y + 2.5, .24,
    mirrored(end - .95) + .5, y + 2.6, .36, .02)
  geo.solid = true
  if (variant) site.lamp([mirrored(end - .95), y + 2.3, .8], [1, .8, .5], variant, 9)
  // is this stretch of wall clear of the stairs
  return (u, half = 1.4) => dir > 0 ? u - half > 1 + long : u + half < roomWidth - 1 - long
}

// travelling crane under the roof, its hook at height y1
function crane(key, x, z, y1, load, rails) {
  const { geo, width: roomWidth, depth: roomDepth, height: roomHeight } = key
  const y = roomHeight - 3.2
  geo.set(PANEL, YEL, WORN)
  for (const depth of [2.6, roomDepth - 1.6]) {
    geo.slab(.3, y - .3, depth - .2, roomWidth - .3, y + .3, depth + .2, .03)
    geo.set(STEEL, [.75, .73, .7], WORN)
    for (let width = 4; width < roomWidth; width += 8)
      geo.slab(width - .12, y + .3, depth - .12, width + .12, roomHeight, depth + .12, .02)
    geo.set(PANEL, YEL, WORN)
  }
  if (rails) return y
  for (const width of [-.8, .8]) {
    geo.slab(x + width - .18, y + .3, 2.2, x + width + .18, y + 1.1, roomDepth - 1.2, .03)
  }
  geo.set(PANEL, [.4, .42, .4], WORN).slab(x - 1.1, y + .9, z - .7, x + 1.1, y + 1.7, z + .7, .05)
  geo.set(STEEL, DARK, WORN).cyl([x - .7, y + .8, z], [x + .7, y + .8, z], .34, .34, 18)
  geo.set(STEEL, [.4, .4, .4], SHINE)
  for (const place of [-.16, .16]) {
    geo.cyl([x + place, y + .8, z], [x + place, y1 + .9, z], .018, .018, 6, false)
  }
  geo.set(PANEL, YEL, WORN).slab(x - .3, y1 + .45, z - .18, x + .3, y1 + 1, z + .18, .05)
  geo.set(STEEL, DARK, SHINE).tube([[x, y1 + .5, z], [x, y1 + .2, z], [x + .16, y1 + .02, z], [x, y1 - .1, z], [x - .16,
    y1 + .06, z]], .05, 9)
  if (load) {
    geo.push().move(x, y1 - .1, z)
    load()
    geo.pop()
  }
}

function engine(geo, tint) { // about two metres of rocket engine, hanging nose up
  geo.set(STEEL, tint, WORN).lathe(0, -2.9, 0, [[.95, 0], [.9, .1], [.62, .8], [.34, 1.35], [.3, 1.55], [.5, 1.75], [
    .52,
    2.3
  ], [.3, 2.5], [0, 2.6]], 30)
  geo.set(STEEL, [1.7, .9, .5], SHINE)
  for (let i = 0; i < 7; i++) {
    const angle = i * .9
    geo.tube([[Math.cos(angle) * .5, -.6, Math.sin(angle) * .5], [Math.cos(angle) * .68, -1.1, Math.sin(angle) * .68], [
      Math.cos(angle + .4) * .36,
      -1.6,
      Math.sin(angle + .4) * .36
    ]], .035, 7)
  }
  geo.set(STEEL, DARK).cyl([0, -.4, 0], [0, 0, 0], .05, .05, 8)
  for (const side of [-1, 1]) {
    geo.set(PANEL, [.8, .3, .12], WORN).blob(side * .55, -.75, .1, .2, .28, .2, 14, 0)
  }
}

// what a small ship is held by: a pedestal bolted to the deck, a ram, and a padded cradle, let go
function stand(geo, x, side) {
  geo.push().move(x, 0, side * 2.2)
  if (side < 0) geo.rotY(Math.PI)
  geo.solid = false
  geo.set(STEEL, [.62, .6, .56], WORN).slab(-.55, 0, -.55, .55, .035, .55, .008)
  for (const x of [-.46, .46]) {
    for (const index of [-.46, .46]) geo.cyl([x, .035, index], [x, .075, index], .035, .035, 6)
  }
  geo.set(PANEL, YEL, WORN).slab(-.36, .035, -.32, .36, 1.05, .32, .03).slab(-.4, 1.0, -.36, .4, 1.1, .36, .02)
  for (const side of [-1, 1]) {
    geo.slab(side * .36 - (side < 0 ? .05 : 0), .035, -.4, side * .36 + (side > 0 ? .05 : 0), .42, .4, .012)
  }
  for (let i = 0; i < 5; i++) {
    geo.push().move(-.28 + i * .14, .2, .326).rotZ(-.6)
    geo.set(MATERIAL.CERAMIC, [.05, .05, .05], WORN).slab(-.025, -.12, 0, .025, .12, .004, 0)
    geo.pop()
  }
  geo.set(STEEL, DARK, WORN).slab(-.24, .5, .32, .24, .86, .335, .006)
  geo.set(MATERIAL.CERAMIC, [.85, .84, .8], WORN).cyl([.1, .7, .33], [.1, .7, .36], .07, .07, 18)
  geo.set(RUBBER, [.2, .2, .2], WORN).tube([[-.14, .62, .33], [-.2, .5, .5], [-.3, .9, .46], [-.16, 1.35, .2]], .022, 7)
  geo.set(PANEL, [.4, .42, .4], WORN).cyl([0, 1.08, 0], [0, 1.85, .48], .15, .14, 18).cyl([0, 1.82, .46], [0, 1.9, .51],
    .17, .17, 18)
  geo.set(STEEL, [1.25, 1.25, 1.25], SHINE).cyl([0, 1.85, .48], [0, 2.5, .89], .085, .085, 16)
  geo.push().move(0, 2.55, .92).rotX(.5)
  geo.set(STEEL, DARK, WORN).slab(-.62, -.05, -.3, .62, .02, .3, .015).cyl([-.2, -.1, 0], [.2, -.1, 0], .09, .09, 14)
  geo.set(RUBBER, [.16, .16, .16], WORN)
  for (let i = 0; i < 4; i++) {
    geo.slab(-.6 + i * .305, .02, -.28, -.32 + i * .305, .09, .28, .02)
  }
  geo.pop()
  geo.solid = true
  geo.pop()
}

// what all of them share: the window light, masts, markings, things along the walls
function common(kit, mid) {
  const { site, geo, dice, width: roomWidth, depth: roomDepth } = kit
  const clear = catwalk(kit)
  for (const place of [.27, .73]) site.lamp([roomWidth * place, 8, roomDepth - 2.4], [2.2, 3, 4.4], 1, 28)
  flood(kit, roomWidth - 3.2, roomDepth * .45, -Math.PI / 2, 1)
  flood(kit, 3.2, roomDepth * .5, Math.PI / 2, 1)
  kit.room.type === 'dock'
    ? flood(kit, roomWidth * dice.pick([.4, .6]), roomDepth - 1.5, Math.PI)
    : flood(kit, kit.mast ?? roomWidth * dice.pick([.42, .6]), 2.9, 0, 1)
  geo.solid = false
  geo.set(PANEL, YEL, { rust: .6, grow: .12 })
  const [x0, x1, z0, z1] = mid
  for (const z of [z0, z1]) geo.slab(x0, 0, z - .06, x1, .008, z + .06, .002)
  for (const x of [x0, x1]) geo.slab(x - .06, 0, z0, x + .06, .008, z1, .002)
  geo.solid = true
  let i = 0
  kit.each((u, j, side) => {
    const wide = side === kit.innerSide
    if (side === kit.hull ||
      !wide && kit.room.type === 'works' /* the wall of gears stands there, also where no hull is behind it */ &&
        side[0] === kit.innerSide[0] ||
      wide && clear && !clear(u))
    {
      return
    }
    const which =
      [PROPS.lockers, PROPS.workbench, PROPS.shelf, PROPS.breaker, PROPS.crates, PROPS.toolchest, PROPS.pipes,
        PROPS.workbench][i++ % 8]
    if (dice.chance(.72)) which(site)
  })
}

const bend = (place, steps) => { // smooth line through three or four points
  const at = u => {
    let points = place.map(pos => [...pos])
    while (points.length > 1) {
      points = points.slice(1).map((b, i) => b.map((v, index) => points[i][index] + (v - points[i][index]) * u))
    }
    return points[0]
  }
  return Array.from({ length: steps }, (_, i) => at(i / (steps - 1)))
}

// Foliage draws from its own random stream, so a phone can have less of it without moving a tree.
const own = key => key.fol ||= diceFor('leaves', key.room.seed)

const leafy = (key, spread) => {
  const was = key.geo.dice
  key.geo.dice = own(key)
  spread(key.geo, own(key))
  key.geo.dice = was
}

// read from below as a crown
const tuft = (key, pos, count, scale, tint, up = .5) =>
  leafy(key, (geo, dice) => {
    if (geo.low) {
      count = Math.ceil(count * .6)
      scale *= 1.2
    }
    for (let i = 0; i < count; i++) {
      const angle = i * 2.4 + dice.between(-.4, .4)
      const long = scale * dice.between(.7, 1.25)
      geo.set(LEAF, tint.map(v => v * dice.between(.8, 1.9)), { rust: dice.random() * .8 })
      twig(geo, dice, [pos[0] + dice.between(-.3, .3) * scale, pos[1] + dice.between(-.2, .25) * scale,
        pos[2] + dice.between(-.3, .3) * scale], [Math.cos(angle), dice.between(-.3, 1) * up * 2, Math.sin(angle)],
        long)
    }
  })

// leaves in turn left and right of a line nobody can see, one at the end: as cheap as a single large leaf
function twig(geo, dice, pos, dir, long) {
  dir = V.unit(dir)
  const side = V.unit(V.cross(dir, [0, 1, .01]))
  const count = geo.low ? 4 : 6
  geo.flat = true
  for (let i = 0; i < count; i++) {
    const share = i / (count - 1)
    const z = i === count - 1 ? 0 : i & 1 ? 1 : -1
    const length = long * dice.between(.42, .6)
    geo.leaf(V.add(pos, V.add(V.mul(dir, long * (.1 + share * .6)), [0, -.22 * long * share * share, 0])),
      V.add(V.mul(side, z * .95), V.add(V.mul(dir, .75), [0, dice.between(-.35, .15), 0])), length,
      length * dice.between(.48, .62), 1, 2, .5 + share * .4)
  }
  geo.flat = false
}

const rosette = (key, x, z, scale, tint) =>
  leafy(key, (geo, dice) => {
    const count = geo.low ? 6 : 9
    for (let i = 0; i < count; i++) {
      const angle = i * 2.4 + dice.between(-.3, .3)
      const long = scale * dice.between(.6, 1.1)
      geo.set(LEAF, tint.map(v => v * dice.between(.7, 1.25)), { rust: dice.random() * .7 }).leaf([x, .03, z], [
        Math.cos(angle),
        dice.between(.7, 2),
        Math.sin(angle)
      ], long, long * .36, 1.9, 4, 1)
    }
  })

export const grass = (key, x, y, z, blades, scale) =>
  leafy(key, (geo, dice) => {
    if (geo.low) blades = Math.ceil(blades * .6)
    const tint = dice.pick([[.42, .7, .25], [.55, .7, .22], [.35, .6, .3], [.7, .65, .3]])
    for (let i = 0; i < blades; i++) {
      const angle = dice.between(0, 6.283)
      const radius = dice.random() * scale * .35
      const long = scale * dice.between(.6, 1.2)
      geo.set(LEAF, tint.map(v => v * dice.between(.7, 1.25)), { rust: dice.random() }).leaf([
        x + Math.cos(angle) * radius,
        y - .02,
        z + Math.sin(angle) * radius
      ], [Math.cos(angle), dice.between(1.6, 3.4), Math.sin(angle)], long, long * .06 + (geo.low ? .02 : .012), 1, 2, 1)
    }
  })

// a tree that has had a century and four decks of headroom
export function elder(kit, x, z, height, old) {
  const { site, geo, dice, width: roomWidth, depth: roomDepth } = kit
  const width = old ? .85 : .5
  const lean = [dice.between(-1.4, 1.4), dice.between(-1, 1)]
  const tint = dice.pick([[1, 1, .9], [1.25, 1.1, .9], [.8, .85, .75]])
  const within = (v, roomWidth) => Math.max(1, Math.min(roomWidth - 1, v))
  const leaf = dice.pick([[.4, .72, .25], [.5, .7, .2], [.3, .62, .28], [.75, .5, .18]])
  const trunk = bend([[x, 0, z], [x + lean[0] * .2, height * .35, z - lean[1] * .4], [x + lean[0], height * .72,
    z + lean[1]]], 14)
  const top = trunk[13]
  // moss climbs from the damp foot, higher on one side, and leaves bark bare above
  const vertexStart = geo.vertexCount
  const side = own(kit).between(0, 6.283)
  geo.set(BARK, tint, { grow: .5 }).stem(trunk, share => width * (1 - .55 * share) + width * .8 * Math.exp(-share * 11),
    {
      seg: 44,
      n: old ? 7 : 5
    })
  for (let firstVertex = vertexStart; firstVertex < geo.vertexCount; firstVertex++) {
    const y = geo.pos[firstVertex * 3 + 1]
    const share = Math.min(1, y / (height * .5))
    const cosine = Math.cos(Math.atan2(geo.nor[firstVertex * 4 + 2], geo.nor[firstVertex * 4]) - side)
    geo.mat[firstVertex * 4 + 2] = 255 * Math.max(.1, .62 - share * .5 + cosine * .14)
  }
  geo.hit(x, 1.5, z, width * 2.1, 3, width * 2.1)
  const total = old ? 9 : 6
  for (let i = 0; i < total; i++) {
    const angle = i / total * 6.283 + dice.between(-.25, .25)
    const long = dice.between(1.8, old ? 4.6 : 3)
    geo.set(BARK, tint, { grow: .9 }).tube(
      bend([[x + Math.cos(angle) * width * .4, 1, z + Math.sin(angle) * width * .4], [x + Math.cos(angle) * long * .45,
        .35, z + Math.sin(angle) * long * .45], [x + Math.cos(angle + .3) * long, -.08,
        z + Math.sin(angle + .3) * long]], 9),
      share => width * .33 * (1.12 - share),
      9
    )
  }
  const count = old ? 17 : 11
  geo.solid = false
  for (let i = 0; i < count; i++) {
    const angle = i * 2.4 + dice.between(-.3, .3)
    const start = trunk[7 + i % 7]
    const long = dice.between(2.6, old ? 7.5 : 5)
    const tip = [within(start[0] + Math.cos(angle) * long, roomWidth),
      Math.min(kit.height - 1.6, start[1] + dice.between(1.4, 5)), within(start[2] + Math.sin(angle) * long, roomDepth)]
    const points = bend([start, [(start[0] + tip[0]) / 2, start[1] + dice.between(.2, 1), (start[2] + tip[2]) / 2],
      tip], 9)
    geo.set(BARK, tint, { grow: .3 }).tube(points, share => width * .3 * (1.1 - share), 8)
    // where a bird can sit
    for (const j of [2, 4, 6]) {
      ;(site.perch ||= []).push(
        geo.point([points[j][0], points[j][1] + width * .3 * (1.1 - j / 8) - .004, points[j][2]])
      )
    }
    for (let j = 3; j < 9; j++) {
      const pos = points[j]
      tuft(kit, [pos[0], pos[1] + .15, pos[2]], j > 5 ? 14 : 8, (j > 5 ? 1.25 : 1) * dice.between(.8, 1.2), leaf)
      if (dice.chance(old ? .16 : .1)) site.vine(pos, dice.between(1, 4))
    }
  }
  for (let j = 10; j < 14; j++) tuft(kit, trunk[j], 10, 1.2, leaf)
  geo.solid = true
  return top
}

export const GIANT = {
  arbor(kit) { // a forest, planted for people who would never see one
    const { site, geo, dice: ownDice, width: roomWidth, depth: roomDepth, height: roomHeight } = kit
    kit.turn(() => {
      catwalk(kit)
      const pointY = [ownDice.between(5, 7), ownDice.between(6.5, 8.5), ownDice.between(5, 7)]
      const path = x => {
        const cur = x / roomWidth * 2
        const i = Math.min(1, Math.floor(cur))
        const share = cur - i
        return pointY[i] + (pointY[i + 1] - pointY[i]) * share * share * (3 - 2 * share)
      }
      // one step of the boardwalk: three weathered planks on two beams, with gaps between them. Little moss, or it
      // cannot be told from the ground. Square edges: nobody sees 6 mm from up there, and it is a quarter of the
      // triangles
      const dice = diceFor('boardwalk', kit.room.seed)
      const boards = (wide, length, turn, old, pale) => {
        ownDice.random()
        const was = geo.dice
        geo.dice = dice
        if (turn) geo.push().rotY(Math.PI / 2)
        const count = 3
        const width = wide / count
        geo.set(MATERIAL.TIMBER, [.5, .42, .34], { rust: 0, grow: .3 })
        for (const z of [-length * .34, length * .34]) {
          geo.slab(-wide / 2 - .05, 0, z - .045, wide / 2 + .05, .035, z + .045, 0)
        }
        for (let i = 0; i < count; i++) {
          const x = -wide / 2 + width * i
          const scale = pale * dice.between(.82, 1.12)
          const depth = dice.between(-.05, .03)
          const grey = dice.between(0, 1)
          if (old && i === 1 && dice.chance(.6)) continue
          geo.set(MATERIAL.TIMBER, [1.12 - grey * .3, .88 - grey * .1, .64 + grey * .08].map(v => v * scale), { rust: 0,
            grow: old ? .42 : .2 }).slab(x + .012, .035, -length / 2 + depth, x + width - .012,
              .068 + dice.between(-.004, .006), length / 2 + depth, 0)
        }
        if (turn) geo.pop()
        geo.dice = was
      }
      for (let x = 1.6; x < roomWidth - 1.2; x += .82) {
        const z = path(x)
        geo.push().move(x, 0, z).rotY(ownDice.between(-.12, .12))
        const old = ownDice.chance(.12)
        const pale = [0, 0, 0].map(() => ownDice.between(.75, 1.1))
        boards(.68, 1.9, false, old, pale[0])
        geo.pop()
      }
      const boxX = roomWidth * ownDice.between(.42, .58)
      for (let z = path(boxX) + 1.3; z < roomDepth - 2.4; z += .78) {
        geo.push().move(boxX, 0, z).rotY(ownDice.between(-.1, .1))
        boards(.6, 1.4, true, false, 1)
        geo.pop()
      }
      const side = ownDice.chance(.5) ? 1 : -1
      const wide = boxX + side * roomWidth * .23
      const depth = roomDepth - 5
      const free = (x, z, margin) =>
        Math.abs(z - path(x)) > 1.3 + margin && Math.abs(x - boxX) > 1 + margin &&
        Math.hypot((x - wide) / 1.35, z - depth) > 3 + margin &&
        z > 3.2 && x > 1.4 && x < roomWidth - 1.4 && z < roomDepth - 1.2
      {
        geo.solid = false
        const count = 26
        const place = []
        for (let i = 0; i < count; i++) {
          const angle = i / count * 6.283
          const radius = 2.7 + .35 * Math.sin(angle * 3 + 1)
          place.push([wide + Math.cos(angle) * radius * 1.35, .1, depth + Math.sin(angle) * radius])
        }
        geo.set(WATER, [1, 1, 1], { rust: 0, grow: 0 })
        for (let i = 0; i < count; i += 1) {
          const corner2 = place[i]
          const corner1 = place[(i + 1) % count]
          const corner3 = [wide, .1, depth]
          geo.quad(corner1, corner2, corner3, corner3, [0, 1, 0], [corner1[0], corner1[2], corner2[0], corner2[2], wide,
            depth, wide, depth])
        }
        for (let i = 0; i < 44; i++) {
          const angle = i / 44 * 6.283 + ownDice.between(-.05, .05)
          const width = 2.78 + .35 * Math.sin(angle * 3 + 1)
          const radiusX = ownDice.between(.14, .34)
          geo.set(ownDice.chance(.4) ? MOSS : DIRT, [1, 1, .95].map(v => v * ownDice.between(1, 1.7)), { rust: 0,
            grow: .8 }).blob(
              wide + Math.cos(angle) * width * 1.35,
              .04,
              depth + Math.sin(angle) * width,
              radiusX,
              radiusX * .6,
              radiusX * ownDice.between(.7, 1),
              9,
              .2
            )
          if (i % 3 === 0) {
            grass(kit, wide + Math.cos(angle) * (width + .3) * 1.35, 0, depth + Math.sin(angle) * (width + .3), 14,
              ownDice.between(.6, 1.2))
          }
        }
        for (let i = 0; i < 12; i++) {
          const angle = ownDice.between(0, 6.283)
          const radius = ownDice.between(.6, 2.2)
          geo.set(LEAF, [.4, .75, .3], { rust: ownDice.random() * .5 }).cyl([wide + Math.cos(angle) * radius * 1.3, .1,
            depth + Math.sin(angle) * radius], [
            wide + Math.cos(angle) * radius * 1.3,
            .112,
            depth + Math.sin(angle) * radius
          ], ownDice.between(.1, .24), ownDice.between(.1, .24), 12)
        }
        geo.solid = true
      }
      for (let i = 0; i < 9; i++) {
        const x = roomWidth * (i + .5) / 9
        ;(site.perch ||= []).push([...geo.point([x, .05, path(x)]), 1])
      }
      for (const z of [.4, .7]) {
        site.perch.push([...geo.point([boxX, .05, path(boxX) + (roomDepth - 3 - path(boxX)) * z]), 1])
      }
      site.perch.push([...geo.point([boxX + .7, .95, roomDepth - 2.47]), 2])
      // to pick beside the path
      {
        let planks = 0
        for (let i = 0; i < 9 && planks < 4; i++) {
          const number = numberOf('stepping stone', kit.room.seed, i)
          const x = roomWidth * (i + .2) / 9
          const side = number & 1 ? 1 : -1
          const z = path(x) + side * 1.45
          if ((number >> 3) % 5 < 4 && x > 1.2 && free(x, z, 0)) {
            planks++
            site.use('plot', [x, .02, z], { wild: (number >> 6) % 3 ? 'strawberry' : 'tomato' })
          }
        }
      }
      site.use('pond', [wide, .1, depth])
      geo.push().move(boxX - side * 1.75, 0, roomDepth - 2.25)
      {
        const was = geo.dice
        const dice = site.dice
        geo.dice = site.dice = diceFor('rods in the garden', kit.room.seed)
        LEFT.rods(site, geo, site.dice)
        geo.dice = was
        site.dice = dice
      }
      geo.pop()
      const TRAIL = [[wide - side * 1.2, 4.2, 0], [boxX - side * roomWidth * ownDice.between(.2, .27),
        roomDepth - ownDice.between(5, 6.5), 1], [boxX + side * roomWidth * .4, roomDepth - ownDice.between(4, 6), 0], [
        boxX - side * roomWidth * .42,
        roomDepth - 4,
        0
      ]]
      for (const [x, z, old] of TRAIL) {
        let farX = Math.max(2.6, Math.min(roomWidth - 2.6, x))
        let farZ = z
        for (let index = 0; index < 14 && !free(farX, farZ, old ? .9 : .5); index++)
          farZ += farZ < path(farX)
            ? -.3
            : .3
        if (!free(farX, farZ, .3)) continue
        geo.solid = false
        geo.set(DIRT, [1, 1, 1], { grow: 1 }).blob(farX, 0, farZ, old ? 3 : 2, .3, old ? 2.6 : 1.8, 18, .12, true)
        geo.solid = true
        elder(kit, farX, farZ, old ? ownDice.between(14, 16) : ownDice.between(9, 13), old)
        if (old) site.use('look', [farX, 1.4, farZ - 1.1], { what: 'elder', label: 'The oldest tree' })
      }
      geo.solid = false
      for (let i = Math.round(roomWidth * roomDepth * .75); i--;) {
        const x = ownDice.between(1, roomWidth - 1)
        const z = ownDice.between(3, roomDepth - 1)
        const size = ownDice.between(.3, .85)
        const kind = ownDice.random()
        const count = ownDice.whole(9, 16)
        const ok = free(x, z, 0)
        if (!ok) continue
        if (kind < .8) {
          grass(kit, x, 0, z, count, size)
        } else if (kind < .975) {
          rosette(kit, x, z, size * .75, [.4, .7, .28])
        } else {
          site.plant([x, 0, z], size, ownDice.pick(['fern', 'bulb', 'shroom']))
        }
      }
      geo.solid = true
      // facing the window
      {
        const z = roomDepth - 2.1
        geo.push().move(boxX, 0, z)
        geo.set(MATERIAL.TIMBER, [1.5, 1.2, .9], { rust: 0, grow: .3 })
        for (let i = 0; i < 4; i++) {
          geo.slab(-.95, .44, -.3 + i * .15, .95, .48, -.17 + i * .15, .012)
        }
        geo.push().move(0, .5, -.36).rotX(-.2)
        for (let i = 0; i < 3; i++) {
          geo.slab(-.95, .08 + i * .15, -.03, .95, .2 + i * .15, .01, .012)
        }
        geo.pop()
        geo.set(STEEL, DARK, WORN)
        for (const x of [-.75, .75]) {
          geo.slab(x - .03, 0, -.28, x + .03, .44, .28, .01)
          geo.slab(x - .03, .4, -.4, x + .03, .95, -.34, .01)
        }
        geo.hit(0, .24, 0, 1.9, .48, .66)
        geo.pop()
        site.surf([boxX + .6, .49, z])
        site.surf([boxX - .6, .49, z])
        site.use('seat', [boxX, .6, z], { what: 'gardenseat', facing: [0, 0, 1] })
      }
      geo.solid = false
      for (const z of [roomDepth * .3, roomDepth * .7]) {
        pipe(site, [[.4, roomHeight - 1.3, z], [roomWidth - .4, roomHeight - 1.3, z]], .07, [.55, .75, .7])
        for (let x = 2; x < roomWidth - 1; x += 2.6) {
          geo.set(STEEL, [1.5, 1.1, .6], WORN).cyl([x, roomHeight - 1.36, z], [x, roomHeight - 1.55, z], .025, .06, 8)
        }
      }
      geo.solid = true
      const count = 3
      for (let i = 0; i < count; i++) {
        const x = roomWidth * (i + .5) / count
        const z = roomDepth * .5
        const variant = i === 1 ? 1 : site.lampState(.7)
        const y = 10.8
        geo.solid = false
        geo.set(STEEL, DARK, WORN)
        for (const side of [-1, 1]) {
          geo.cyl([x + side * 1.3, y + .1, z], [x + side * 1.3, roomHeight, z], .02, .02, 6)
        }
        const ring = Array.from({ length: 25 },
          (_, i) => [x + Math.cos(i / 12 * Math.PI) * 1.5, y, z + Math.sin(i / 12 * Math.PI) * 1.5])
        geo.tube(ring.map(pos => [pos[0], pos[1] + .13, pos[2]]), .13, 8)
        geo.set(LAMP, variant ? [1, .88, .62] : [.09, .09, .09], { variant }).tube(ring, .09, 8)
        geo.solid = true
        if (variant) site.lamp([x, y - .5, z], [66, 56, 37], variant, 34)
      }
      for (const [x, z] of [[roomWidth * .16, path(roomWidth * .16) - 1.4], [boxX - 1.5, path(boxX) + 2.2], [
        roomWidth * .84,
        path(roomWidth * .84) - 1.4
      ], [boxX + 2.6, roomDepth - 1.9]]) {
        const variant = site.lampState(.85)
        geo.set(STEEL, DARK, WORN).cyl([x, 0, z], [x, 2.9, z], .05, .035, 10)
        geo.hit(x, 1, z, .16, 2, .16)
        geo.solid = false
        geo.lathe(x, 3.32, z, [[.03, .16], [.26, 0], [.27, .02], [.03, .2]], 16)
        geo.set(LAMP, variant ? [1, .8, .5] : [.09, .09, .09], { variant }).blob(x, 3.12, z, .15, .19, .15, 14, 0)
        geo.solid = true
        if (variant) site.lamp([x, 3, z], [5.2, 4, 2.3], variant, 16)
      }
      for (const place of [.27, .73]) site.lamp([roomWidth * place, 7, roomDepth - 2.4], [2.2, 3, 4.4], 1, 28)
    })
  },
  dock(kit) {
    const { site, geo, dice, width: roomWidth, depth: roomDepth } = kit
    const name = dice.pick(NAMES)
    const col = dice.pick(PAINT)
    const state = dice.weighted({ whole: 5, stripped: 3, gone: 2 })
    const cz = roomDepth / 2 + 1.2
    const cx = roomWidth / 2
    kit.turn(() => {
      common(kit, [cx - 9.5, cx + 9.5, cz - 5, cz + 5])
      geo.push().move(cx, 0, cz)
      if (dice.chance(.5)) geo.rotY(Math.PI)
      // it left. When, nobody wrote down
      if (state !== 'gone') {
        boat(kit, col, name, state, dice.pick(PAINT.filter(pos => pos !== col)))
        site.use('look', [1.4, 1.5, -3.4], { what: state === 'whole' ? 'ship' : 'wreck',
          label: `The ${name[0] + name.slice(1).toLowerCase()}`, name })
      } else {
        for (const x of [-4, 3.8]) {
          for (const side of [-1, 1]) {
            stand(geo, x, side)
            geo.hit(x, 1, side * 2.2, .8, 2, .8)
          }
        }
        geo.set(CERAMIC, [.03, .03, .03], { rust: 0, grow: .2 })
        geo.solid = false
        for (let i = 0; i < 9; i++) {
          geo.blob(-7 + dice.between(-1.4, 1.4), 0, dice.between(-1, 1), dice.between(.5, 1.6), .008,
            dice.between(.4, 1.1), 14, .2, true)
        }
        geo.solid = true
        for (let i = 0; i < 4; i++) {
          cable(site, [dice.between(-3, 3), .03, dice.between(-2, 2)], [dice.between(-3, 3), .03, dice.between(-2, 2)],
            .02, .035)
        }
        site.use('look', [0, .8, 0], { what: 'berth', label: 'An empty berth' })
      }
      geo.pop()
      const x = state === 'stripped' ? cx + (dice.chance(.5) ? -1 : 1) * 5.8 : dice.between(6, roomWidth - 6)
      const z = state === 'stripped' ? cz : dice.between(5, roomDepth - 4)
      crane(kit, x, z, state === 'stripped' ? 9.4 : dice.between(9, 10.5),
        state === 'stripped' ? () => engine(geo, [.8, .78, .74]) : null)
      for (let i = dice.whole(2, 4); i--;) {
        const bedX = dice.pick([dice.between(3, cx - 10), dice.between(cx + 10, roomWidth - 3)])
        geo.push().move(bedX, 0, dice.between(4.5, roomDepth - 3)).rotY(dice.between(0, 6))
        PROPS.crates(site)
        geo.pop()
      }
    })
  },
  cargobay(kit) { // containers in rows, stacked as high as the crane could reach
    const { site, geo, dice, width: roomWidth, depth: roomDepth } = kit
    const long = 6.1
    kit.turn(() => {
      // land: kept clear for the crane. lift: a stack with one more on top, which src/game/crane.js can bring down
      const rows = Math.floor((roomDepth - 5.2) / 4)
      const total = Math.floor((roomWidth - 7) / (long + .9))
      const home = dice.whole(0, rows * total - 1)
      const x0 = (roomWidth - total * (long + .9)) / 2 + .45
      const mid = (total - 1) / 2
      const land =
        [...Array(total).keys()].filter(i => i !== home).sort((one, other) =>
          Math.abs(one - mid) - Math.abs(other - mid)
        )[0] ?? -1
      const last = [...Array(rows * total).keys()].filter(radius => radius >= total && radius !== home)
      const lift = land >= 0 && last.length ? dice.pick(last) : -1
      const high = dice.whole(1, 3)
      if (lift >= 0) {
        const pathX = x0 + land * (long + .9) + long / 2
        kit.mast = pathX > roomWidth / 2 ? pathX + 3.7 : pathX - 3.7
      }
      common(kit, [2.4, roomWidth - 2.4, 3.2, roomDepth - 1.4])
      const box = (y, tint, code) => {
        geo.push()
        if (dice.chance(.5)) geo.move(long, 0, 2.5).rotY(Math.PI)
        container(geo, dice, y, tint, code)
        geo.pop()
      }
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < total; i++) {
          const at = j * total + i
          const count = at === home || at === land && lift >= 0
            ? 0
            : at === lift
            ? high
            : dice.weighted({ 0: 1.4, 1: 2, 2: 2.6, 3: 1.6, 4: .7 })
          const x = x0 + i * (long + .9)
          const z = 3.7 + j * 4
          geo.push().move(x + dice.between(-.12, .12), 0, z)
          if (j * total + i === home) { // one stands open, and somebody has been living in it
            const pale = [.35, .5, .42]
            geo.set(PANEL, pale, WORN).slab(0, 0, 2.42, long, 2.6, 2.5, .02).slab(0, 0, 0, .08, 2.6, 2.5, .02).slab(
              long - .08,
              0,
              0,
              long,
              2.6,
              2.5,
              .02
            ).slab(0, 2.52, 0, long, 2.6, 2.5, .02).slab(0, 0, 0, 1.6, 2.6, .08, .02).slab(long - 1.6, 0, 0, long, 2.6,
              .08, .02)
            {
              const was = [geo.dice, geo.solid]
              const depth = .04
              geo.dice = new Dice(dice.whole(0, 1e9))
              geo.solid = false
              geo.set(PANEL, pale.map(v => v * .82), WORN)
              for (const x of [-depth, long + depth - .13]) {
                for (const z of [-depth, 2.5 + depth - .13]) geo.slab(x, 0, z, x + .13, 2.61, z + .13, .01)
              }
              for (const [u, v] of [[0, .13], [2.5, 2.605]]) {
                geo.slab(0, u, 2.5, long, v, 2.5 + depth, .004).slab(-depth, u, 0, 0, v, 2.5, .004).slab(long, u, 0,
                  long + depth, v, 2.5, .004).slab(0, u, -depth, u ? long : 1.6, v, 0, .004)
                if (!u) geo.slab(long - 1.6, u, -depth, long, v, 0, .004)
              }
              geo.set(PANEL, pale, WORN)
              for (const wall of [[.09, -depth, 1.6, -depth], [long - 1.6, -depth, long - .09, -depth], [long - .09,
                2.5 + depth, .09, 2.5 + depth], [-depth, 2.41, -depth, .09], [long + depth, .09, long + depth, 2.41]])
              {
                folds(geo, ...wall, .13, 2.5)
              }
              castings(geo, -depth, -depth, long + depth, 2.5 + depth, 0, 2.61)
              ;[geo.dice, geo.solid] = was
            }
            geo.set(BARKED, [1.2, .9, .6], WORN).slab(.08, 0, .08, long - .08, .04, 2.42, .01)
            for (const [x, y, width, depth] of [[long / 2, 2.46, long, .1], [.04, 1.25, .1, 2.5], [long - .04, 1.25, .1,
              2.5], [.8, .04, 1.6, .1], [long - .8, .04, 1.6, .1]])
            {
              geo.hit(x, 1.3, y, width, 2.6, depth)
            }
            geo.push().move(1.72, .04, 2.35).rotY(Math.PI)
            PROPS.bedroll(site)
            geo.pop()
            geo.push().move(long - 1.42, .04, 2.36).rotY(Math.PI)
            made('wood', PROPS.cabinet, [site])
            geo.pop()
            geo.set(LAMP, [1, .62, .3], { variant: 1 }).blob(long / 2, 2.2, 1.6, .09, .12, .09, 12, 0)
            site.lamp([long / 2, 2.05, 1.5], [1.2, .75, .36], 1, 9)
            site.surf([long / 2, .06, 2])
            site.surf([long / 2 + .7, .06, 1.8])
            site.use('look', [long / 2, 1.2, 2.3], { what: 'container', label: 'Marks on the wall' })
          } else {
            for (let height = 0; height < count; height++) {
              geo.push().move(height ? dice.between(-.1, .1) : 0, 0, height ? dice.between(-.08, .08) : 0)
              if (!height) beams(geo, long)
              box(height * STACKED, dice.pick(PAINT),
                `${dice.pick(['EREB', 'HAUL', 'FARM', 'COLD', 'SEED'])} ${dice.whole(1000, 9999)}`)
              geo.pop()
            }
          }
          if (count) geo.hit(long / 2, count * STACKED / 2 + .025, 1.25, long, count * STACKED + .05, 2.5)
          geo.pop()
        }
      }
      const x = dice.between(7, roomWidth - 7)
      const z = dice.between(5.5, roomDepth - 4)
      if (lift < 0) {
        crane(kit, x, z, 11.2)
      } else {
        const y = crane(kit, x, z, 11.2, null, true)
        const cell = land => [x0 + (land % total) * (long + .9) + long / 2, 3.7 + (land / total | 0) * 4 + 1.25]
        const [middleX, middleZ] = cell(land)
        const [awayX, awayZ] = cell(lift)
        geo.solid = false
        geo.set(PANEL, YEL, { rust: .5, grow: .3 })
        for (const side of [-1, 1]) {
          geo.slab(middleX - 3.35, 0, middleZ + side * 1.55 - .06, middleX + 3.35, .008, middleZ + side * 1.55 + .06,
            .002).slab(
              middleX + side * 3.35 - .06,
              0,
              middleZ - 1.55,
              middleX + side * 3.35 + .06,
              .008,
              middleZ + 1.55,
              .002
            )
        }
        for (let width = -3; width < 3; width++) {
          geo.push().move(middleX + width + .5, 0, middleZ).rotY(.7)
          geo.slab(-.9, 0, -.05, .9, .007, .05, .001)
          geo.pop()
        }
        const u = middleX + (middleX > roomWidth / 2 ? -3.7 : 3.7)
        const v = 2.75
        geo.set(RUBBER, [.6, .6, .6], WORN).cyl([u, 1.42, v], [u, y, v], .014, .014, 6, false)
        geo.push().move(u, 1.22, v).rotY(Math.PI + dice.between(-.3, .3))
        geo.set(PANEL, YEL, { rust: .4, grow: .1 }).slab(-.07, -.2, -.05, .07, .2, .05, .02)
        for (let index = 0; index < 4; index++) {
          geo.set(PANEL, [[.1, .5, .2], [.1, .1, .1], [.1, .1, .1], [.8, .1, .06]][index], SHINE).cyl([0,
            .13 - index * .085, .05], [0, .13 - index * .085, .068], .024, .022, 12)
        }
        geo.set(STEEL, DARK, WORN).tube([[-.05, .2, 0], [0, .28, 0], [.05, .2, 0]], .008, 6)
        geo.pop()
        geo.solid = true
        site.use('crane', [u, 1.22, v], {
          rig: { y: geo.point([0, y, 0])[1], at: geo.point([awayX, high * STACKED + .05, awayZ]),
            pad: geo.point([middleX, 0, middleZ]), park: geo.point([x, 11.4, z]),
            z: [geo.point([0, 0, 2.2])[2], geo.point([0, 0, roomDepth - 1.2])[2]],
            flip: kit.room.open === 'z0' ? 1 : 0 }
        })
      }
    })
  },
  // the biggest machines on the ship: a press, a wall of gears, and something that used to eat asteroids
  works(kit) {
    const { site, geo, dice, width: roomWidth, depth: roomDepth } = kit
    kit.turn(() => {
      common(kit, [3, roomWidth - 3, 3.4, roomDepth - 1.6])
      const z = roomDepth / 2 + 1
      {
        const x = roomWidth * .24
        const y = dice.between(3.2, 5.4)
        const tint = dice.pick([[.42, .56, .46], [.46, .54, .6], [.72, .5, .2]])
        press(site, x, z, y, tint)
        site.use('look', [x, 1.4, z - 2.5], { what: 'press', label: 'The press' })
      }
      gears(site, roomWidth * .53, roomDepth - 2.6)
      {
        const x = roomWidth * .78
        const borerZ = Math.min(roomDepth - 7.4, roomDepth / 2 - 1.2) + .6
        borer(site, x, borerZ)
        site.use('look', [x + 1, 1.5, borerZ - 2.4], { what: 'borer', label: 'Teeth' })
      }
      const x = dice.between(roomWidth * .4, roomWidth * .6)
      crane(kit, x, roomDepth * .4, dice.between(8.5, 10), () => {
        geo.set(STEEL, [.9, .88, .84], WORN).cyl([0, -.35, -1.3], [0, -.35, 1.3], .3, .3, 20)
        geo.set(RUBBER, [1, 1, 1]).tube([[0, 0, 0], [0, -.1, -.8], [.32, -.35, -.8], [0, -.68, -.8], [-.32, -.35, -.8],
          [
            0,
            -.1,
            -.8
          ]], .025, 6)
      })
      for (let i = 0; i < 3; i++) {
        geo.push().move(dice.between(4, roomWidth - 4), 0, dice.between(3.6, 4.6)).rotY(dice.between(0, 6))
        PROPS.crates(site)
        geo.pop()
      }
    })
  }
}

const BARKED = MATERIAL.TIMBER
