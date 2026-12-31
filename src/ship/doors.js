// Door leaves. Built in the background like rooms; what is asked for is plain data: kind, lock, seed, width, height,
// from, to (the cells on either side), sig (which side is flooded).
import { Geo, MATERIAL, plank } from './geo.js'
import { LAST } from './names.js'
import { text } from './signs.js'
import { gate } from './tram.js'

const DOOR = each('door')
const kindOf = type => DOOR[type] || 'metal'

// Doors slide into the wall towards +x, so nothing sticks out: a hollow for the fingers, in the edge that is the last
// to go in. A frame round a dark floor, from depth `lower` to `upper`, x0 to x1 from that edge
function grip(geo, wide, side, lower, upper, tint,
  { x0 = 0, x1 = .1, y = 1.07, height = .15, o: material = { rust: .25, grow: .05 } } = {})
{
  const inner = -wide / 2 + x0
  const width = -wide / 2 + x1
  const u = (width - inner) * .24
  const v = .022
  const board = (x0, y0, x1, y1, deep, depth, bevel) =>
    geo.slab(x0, y0, side > 0 ? deep : -depth, x1, y1, side > 0 ? depth : -deep, bevel)
  const length = lower - .004
  geo.set(MATERIAL.STEEL, tint.map(v => v * .3), { ...material, rust: .1 })
  board(inner + u - .003, y - height / 2 - .003, width - u + .003, y + height / 2 + .003, length, lower + .002, 0)
  geo.set(MATERIAL.STEEL, tint, material)
  board(inner, y - height / 2 - v, width, y - height / 2, length, upper, .003)
  board(inner, y + height / 2, width, y + height / 2 + v, length, upper, .003)
  board(inner, y - height / 2, inner + u, y + height / 2, length, upper, .003)
  board(width - u, y - height / 2, width, y + height / 2, length, upper, .003)
}

const LOW = 1.07 - .097
const HIGH = 1.07 + .097 // where the stile makes room for it

// stiles, rails and panels; an office has a pane in it, a cabin a name
function wooden(geo, dice, key, type) {
  const { width: wide, height } = key
  const wood = dice.pick([[1.35, 1.2, 1], [.85, .62, .48], [1.1, .72, .5], [1.2, 2.1, 2.5], [1.9, 2.5, 3]])
  const worn = { rust: .1, grow: .3 }
  const pane = 'office library school observation'.includes(type)
  const half = wide / 2
  const width = .12
  const bars = dice.pick([[.2, .86, 1.0, height - .13], [.2, .7, .82, 1.4, 1.52, height - .13]])
  if (pane) bars.splice(0, 9, .2, .92, 1.06, height - .13)
  geo.set(MATERIAL.TIMBER, wood, worn).slab(-half, 0, -.03, half, height, .03, .004)
  for (const side of [-1, 1]) {
    const board = (x0, y0, x1, y1, distance = .05, bevel = .008) =>
      geo.slab(x0, y0, side > 0 ? .01 : -distance, x1, y1, side > 0 ? distance : -.01, bevel)
    geo.set(MATERIAL.TIMBER, wood.map(v => v * .94), worn)
    board(-half, 0, -half + width, LOW)
    board(-half, HIGH, -half + width, height)
    board(half - width, 0, half, height)
    board(-half + width, 0, half - width, bars[0])
    board(-half + width, bars.at(-1), half - width, height)
    for (let i = 1; i < bars.length - 1; i += 2) board(-half + width, bars[i], half - width, bars[i + 1])
    for (let i = 0; i < bars.length; i += 2) {
      if (pane && i) {
        geo.set(MATERIAL.CERAMIC, [.2, .27, .25], { rust: 0, grow: .2, variant: 2 })
        board(-half + width, bars[i], half - width, bars[i + 1], .034, .001)
        geo.set(MATERIAL.TIMBER, wood, worn)
        board(-.012, bars[i], .012, bars[i + 1], .045, .003)
      } else {
        geo.set(MATERIAL.TIMBER, plank(dice, wood, .95, 1.08), worn)
        board(-half + width + .05, bars[i] + .05, half - width - .05, bars[i + 1] - .05, .042, .012)
      }
    }
    grip(geo, wide, side, .03, .053, [1.7, 1.25, .6], { x1: width })
    if (type === 'quarters') {
      geo.push()
      if (side < 0) geo.rotY(Math.PI)
      geo.set(MATERIAL.STEEL, [1.7, 1.25, .6], { rust: .1, grow: 0 }).slab(-.17, 1.555, .048, .17, 1.645, .054, .003)
      text(geo, dice.pick(LAST).toUpperCase().slice(0, 10), 0, 1.6, .0555, .055, [.9, .68, .34], { ink: 1, width: .3 })
      geo.pop()
    }
  }
}

function shell(geo, dice, key, type) { // smooth and wiped down, with a porthole to look before entering
  const { width: wide, height } = key
  const width = wide / 2
  const tint = dice.pick([[.98, .97, .92], [.55, .74, .7], [.92, .84, .6], [.8, .42, .3]])
  const smooth = { rust: 0, grow: .3, variant: 2 }
  const porthole = dice.pick([.17, .2])
  const two = 'kitchen mess galley diner'.includes(type)
  geo.set(MATERIAL.CERAMIC, tint, smooth).slab(-width, 0, -.05, width, height, .05, .02)
  for (const side of [-1, 1]) {
    for (const x of two ? [-.2, .2] : [0]) {
      const radius0 = two ? .13 : porthole
      geo.set(MATERIAL.STEEL, [1.3, 1.3, 1.3], { rust: .2, grow: .1 }).cyl([x, 1.62, side * .045], [x, 1.62,
        side * .064], radius0 + .035, radius0 + .03, 26)
      geo.set(MATERIAL.CERAMIC, [.05, .075, .075], { rust: 0, grow: 0, variant: 2 }).cyl([x, 1.62, side * .06], [x,
        1.62, side * .067], radius0, radius0, 26)
    }
    geo.set(MATERIAL.STEEL, [1.2, 1.2, 1.2], { rust: .3, grow: .2 }).slab(-width + .03, .04, side * .052 - .004,
      width - .03, .26, side * .052 + .004, .003)
    grip(geo, wide, side, .05, .064, [1.5, 1.5, 1.5], { x0: .03, x1: .125 })
  }
}

function plate(geo, dice, key, tint) { // the yard's own: pressed ribs, or a painted lower half
  const { width: wide, height } = key
  const width = wide / 2
  geo.set(MATERIAL.PANEL, tint, { rust: .85, grow: .2 }).slab(-width, 0, -.045, width, height, .045, .012)
  const rib = dice.chance(.5)
  for (const side of [-1, 1]) {
    if (rib) {
      for (let i = 0; i < 6; i++) {
        const x = -width + .14 + i * (wide - .28) / 5
        geo.slab(x - .035, .2, side * .05 - .012, x + .035, height - .2, side * .05 + .012, .01)
      }
    } else {
      geo.set(MATERIAL.PANEL, [1.2, .8, .2], { rust: .8 })
      for (let i = 0; i < 5; i++) {
        const x = -width + .08 + i * (wide - .16) / 5
        geo.quad(
          ...(side > 0
            ? [[x, .12, .047], [x + .1, .12, .047], [x + .22, .5, .047], [x + .12, .5, .047]]
            : [[x + .12, .5, -.047], [x + .22, .5, -.047], [x + .1, .12, -.047], [x, .12, -.047]])
        )
      }
      geo.set(MATERIAL.STEEL, [.8, .8, .8], { rust: .7 }).slab(-width + .1, 1.35, side * .05 - .006, width - .1, 1.5,
        side * .05 + .006, .006)
    }
    geo.set(MATERIAL.STEEL, [.8, .8, .8], { rust: .8 }).slab(-width, 0, side * .055 - .008, -width + .08, LOW,
      side * .055 + .008, .006).slab(
        -width,
        HIGH,
        side * .055 - .008,
        -width + .08,
        height,
        side * .055 + .008,
        .006
      ).slab(width - .08, 0, side * .055 - .008, width, height, side * .055 + .008, .006)
    grip(geo, wide, side, .045, .065, [1, 1, 1])
  }
}

import { roomAt } from './layout.js'
import { blades } from './tunnels.js'
import { lookOf, COND, conditionOf } from './plan.js'
import { Dice } from '../lib/chance.js'
import { each } from '../rooms/index.js'

// A narrow window at eye height: a screwed frame and wired glass, too scratched and dark to see through
function lookThrough(geo, dice, wide, height, side) {
  dice.random()
  const was = geo.dice
  const half = Math.min(wide * .3, .34)
  const y0 = height * .66
  const y1 = height * .78
  const width = .045
  const box = (x0, u, x1, v, deep, depth, bevel = 0) =>
    geo.slab(x0, u, side > 0 ? deep : -depth, x1, v, side > 0 ? depth : -deep, bevel)
  geo.dice = new Dice(5)
  const worn = { rust: .35, grow: .1 }
  geo.set(MATERIAL.STEEL, [1.15, 1.15, 1.12], worn)
  box(-half, y1, half, y1 + width, .046, .064, .004)
  box(-half, y0 - width, half, y0, .046, .064, .004)
  box(-half - width, y0 - width, -half, y1 + width, .046, .064, .004)
  box(half, y0 - width, half + width, y1 + width, .046, .064, .004)
  geo.set(MATERIAL.CERAMIC, [.04, .058, .058], { rust: 0, grow: 0, variant: 2 })
  box(-half, y0, half, y1, .046, .053)
  if (!geo.low) {
    geo.set(MATERIAL.CERAMIC, [.15, .18, .175], { rust: 0, grow: 0, variant: 2 })
    for (let x = -half + .05; x < half - .02; x += .05) {
      box(x - .001, y0, x + .001, y1, .053, .0534)
    }
    for (let y = y0 + .05; y < y1 - .01; y += .05) {
      box(-half, y - .001, half, y + .001, .053, .0534)
    }
    geo.set(MATERIAL.STEEL, [.7, .7, .68], worn)
    for (const x of [-half - width / 2, 0, half + width / 2]) {
      for (const y of [y0 - width / 2, y1 + width / 2]) {
        geo.cyl([x, y, side * .064], [x, y, side * .068], .008, .007, 6)
      }
    }
  }
  geo.dice = was
}

// The heavy leaf between two stretches of corridor, and of some rooms: one solid plate, stiffened in one of three ways.
// It slides, so nothing on it is thicker than its edges
function leaf(geo, dice, key, tint, col) {
  const { width: wide, height: tall } = key
  const width = wide / 2
  const depth = .036
  const kind = dice.pick(['fields', 'braced', 'smooth'])
  const PALE = [.8, .8, .8]
  const rise = [.02, .024, .034][geo.low || 0]
  const paint = part => geo.set(MATERIAL.PANEL, tint, { rust: .85, grow: .2, ...part })
  geo.slab(-width, 0, -depth, width, tall, depth, .012)
  for (const side of [-1, 1]) {
    geo.push()
    if (side < 0) geo.rotY(Math.PI)
    const x0 = -width + .16
    const x1 = width - .16
    const field = (y0, y1, u = x0, v = x1) =>
      geo.press(u, y0, v, y1, depth + .011, rise, depth - .001, { cut: .07, steep: .45 })
    // two pressed fields, the upper one round the window
    if (kind === 'fields') {
      paint()
      field(.36, .9)
      field(1.42, tall - .14)
    } // crossed stiffeners below
    else if (kind === 'braced') {
      paint()
      field(1.42, tall - .14)
      const farX = x1 - x0
      const height = .86
      const distance = Math.hypot(farX, height)
      for (const side of [1, -1]) {
        geo.push().move(0, .36 + height / 2, side > 0 ? 0 : .0015).rotZ(side * Math.atan2(height, farX))
        geo.press(-distance / 2, -.045, distance / 2, .045, depth + .011, .018, depth - .001, { steep: .45 })
        geo.pop()
      }
    } // plain, with the stripe of the corridor running on across it
    else {geo.set(MATERIAL.PANEL, col, { rust: .7, grow: .2 }).press(-width + .1, 1.24, width - .1, 1.36, depth + .004,
        .008, depth - .001, {
        steep: .8
      })}
    geo.set(MATERIAL.STEEL, PALE, { rust: .5, grow: .2 }).slab(x0 - .04, .05, depth - .004, x1 + .04, .28, depth + .005,
      .003).set(MATERIAL.STEEL, PALE, { rust: .8 }).slab(-width, 0, depth - .002, -width + .1, LOW, .064, .006).slab(
        -width,
        HIGH,
        depth - .002,
        -width + .1,
        tall,
        .064,
        .006
      )
      .slab(width - .1, 0, depth - .002, width, tall, .064, .006)
    geo.set(MATERIAL.PAPER, [1, .9, .7], { variant: 4 + dice.whole(0, 3), rust: .4 }).slab(-.17, .98, depth - .002, .17,
      1.3, depth + (kind === 'smooth' ? .007 : kind === 'braced' ? .014 : .003), .001)
    geo.pop()
    lookThrough(geo, dice, wide, tall, side)
    grip(geo, wide, side, depth, .065, [1, 1, 1])
  }
}

export function doorGeo(key, low) {
  if (key.lock) return lockGeo(key, low)
  if (key.tram) {
    const geo = new Geo(new Dice(7))
    geo.low = low
    gate(geo, key)
    return geo.finish()
  }
  const { width: wide, height: tall } = key
  const dice = new Dice(key.seed)
  const geo = new Geo(dice)
  const roomA = roomAt(...key.from)
  const roomB = roomAt(...key.to)
  const room = roomB?.type === 'corridor' || !roomB ? roomA : roomB
  const look = lookOf(room)
  const tint = dice.pick([look.walls[0], look.walls[1], look.color.map(v => .15 + v * 2)])
  geo.low = low
  geo.place(
    [roomA, roomB].filter(Boolean).map(room => COND[conditionOf(room)]).sort((a, b) => a.grime - b.grime)[0]
  )
  geo.set(MATERIAL.PANEL, tint, { rust: .85, grow: .2 })
  if (key.kind === 'fan') {
    blades(geo, dice, key.width > 2)
    return geo.finish()
  }
  if (key.kind === 'door') {
    const type = room.type
    const kind = kindOf(type)
    if (kind === 'wood') {
      wooden(geo, dice, key, type)
      return geo.finish()
    }
    if (kind === 'shell') {
      shell(geo, dice, key, type)
      return geo.finish()
    }
    if (dice.chance(.6)) {
      plate(geo, dice, key, tint)
      return geo.finish()
    }
  }
  if (key.kind === 'vent') { // louvred cover on a rail
    for (const [x0, y0, x1, y1] of [[-wide / 2, 0, wide / 2, .09], [-wide / 2, tall - .09, wide / 2, tall], [-wide / 2,
      .09, -wide / 2 + .09, tall - .09], [wide / 2 - .09, .09, wide / 2, tall - .09]])
    {
      geo.slab(x0, y0, -.035, x1, y1, .035, .01)
    }
    geo.set(MATERIAL.STEEL, [.7, .7, .7], { rust: .8 })
    for (let y = .13; y < tall - .1; y += .085) {
      geo.push().move(0, y, 0).rotX(.6)
      geo.box(0, 0, 0, wide - .18, .012, .085, .003)
      geo.pop()
    }
    for (const side of [-1, 1]) {
      grip(geo, wide, side, .035, .05, [1, 1, 1], { x0: .004, x1: .086, y: tall / 2, height: .13 })
    }
  } else {
    leaf(geo, dice, key, tint, look.color.map(v => .12 + v * 1.7))
  }
  return geo.finish()
}

// watertight door: a ribbed slab, a hand wheel, and a lamp that tells what stands behind it
function lockGeo(door, low) {
  const { width, height } = door
  const dice = new Dice(door.seed)
  const geo = new Geo(dice)
  geo.low = low
  const steel = MATERIAL.STEEL
  const panel = MATERIAL.PANEL
  geo.place(COND.worn)
  geo.set(panel, [.62, .66, .62], { rust: .9 }).slab(-width / 2, 0, -.075, width / 2, height, .075, .03)
  geo.solid = false
  for (const side of [-1, 1]) {
    const board = (x0, y0, x1, y1, thick) =>
      geo.slab(x0, y0, side > 0 ? .06 : -.075 - thick, x1, y1, side > 0 ? .075 + thick : -.06, .008)
    geo.set(steel, [.85, .85, .82], { rust: .8 })
    for (const y of [.35, .95, 1.75, 2.15]) {
      board(-width / 2 + .06, y - .04, width / 2 - .06, y + .04, .04)
    }
    for (const x of [-width / 2 + .09, width / 2 - .09]) board(x - .05, .05, x + .05, height - .05, .045)
    geo.set(panel, [1.35, .85, .15], { rust: .6 })
    const radius = .24
    const y = 1.34
    const farZ = side * .17
    const ring = []
    for (let i = 0; i <= 24; i++) {
      ring.push([Math.cos(i * .2618) * radius, y + Math.sin(i * .2618) * radius, farZ])
    }
    geo.tube(ring, .02, 8)
    geo.set(steel, [1, 1, 1], { rust: .6 }).cyl([0, y, side * .07], [0, y, farZ], .035, .035, 12)
    for (let i = 0; i < 3; i++) {
      const angle = i * 1.047
      geo.cyl([Math.cos(angle) * radius, y + Math.sin(angle) * radius, farZ], [-Math.cos(angle) * radius,
        y - Math.sin(angle) * radius, farZ], .012, .012, 7)
    }
    const wet = door.signature[side > 0 ? 0 : 1] === '1'
    geo.set(steel, [.4, .4, .4]).cyl([0, 1.95, side * .07], [0, 1.95, side * .13], .085, .085, 18)
    geo.set(MATERIAL.GLOW, wet ? [1, .16, .03] : [.1, .9, .3], { variant: 1, rust: 0, grow: 0 }).blob(0, 1.95,
      side * .13, .062, .062, .04, 14, 0)
  }
  return geo.finish()
}
