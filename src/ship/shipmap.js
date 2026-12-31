// The two maps on the corridor walls of the planned ship. Both are drawn from the plan itself, so neither can show
// anything but what is there.
// nearby: the rooms of this section, numbered, turned so that what is to his right hangs to the right. PROPS.directory
// draws it.
// shipMap: an enamel plate with the whole deck, and the ship seen from the side under it with this deck marked. The
// idea of the deck plan comes from the voxel engine (js/poster.js).
import { CELL, secX, secZ } from './core.js'
import { MATERIAL } from './geo.js'
import { PLAN, allRooms } from './sections.js'
import { roomColour } from '../plan/draw.js'
import { ZONES } from '../plan/aboard.js'
import { nameOf, catOf } from './plan.js'
import { text } from './signs.js'

const { CERAMIC, STEEL } = MATERIAL
const css = (colour, amount = 1) => [1, 3, 5].map(i => (parseInt(colour.slice(i, i + 2), 16) / 255) ** 2.2 * amount)
const GREY = '#5b6f69'
const colourOf = room => room.type === 'corridor' || room.plan === undefined ? GREY : roomColour(PLAN.rooms[room.plan])
// a hall shows on every deck it reaches
const onDeck = y => allRooms().filter(room => room.cy <= y && room.cy + (room.height || 1) > y)

export function nearby(geo, room) { // geo stands in the wall, facing the corridor
  // right and down on the board
  const origin = geo.point([0, 0, 0])
  const otherX0 = geo.point([1, 0, 0])
  const otherY0 = geo.point([0, 0, -1])
  const rightDir = [Math.round(otherX0[0] - origin[0]), Math.round(otherX0[2] - origin[2])]
  const downDir = [Math.round(otherY0[0] - origin[0]), Math.round(otherY0[2] - origin[2])]
  const turn = (x, z) => [x * rightDir[0] + z * rightDir[1], -(x * downDir[0] + z * downDir[1])]
  const sx = secX(room.cx)
  const sz = secZ(room.cz)
  const rooms = onDeck(room.cy).filter(room => secX(room.cx) === sx && secZ(room.cz) === sz)
  const names = [...new Map(rooms.filter(nameOf).map(room => [nameOf(room), catOf(room.type)[1]]))].sort((one, other) =>
    one[0] < other[0] ? -1 : 1
  )
  const has = new Set(rooms)
  const shapes = rooms.map(room => {
    const points = turn(room.cx, room.cz)
    const x1 = turn(room.cx + room.width, room.cz + room.depth)
    return [Math.min(points[0], x1[0]), Math.min(points[1], x1[1]), Math.abs(points[0] - x1[0]),
      Math.abs(points[1] - x1[1])]
  })
  const x0 = Math.min(...shapes.map(shape => shape[0]))
  const y0 = Math.min(...shapes.map(shape => shape[1]))
  const x1 = Math.max(...shapes.map(shape => shape[0] + shape[2]))
  const y1 = Math.max(...shapes.map(shape => shape[1] + shape[3]))
  const cellSize = Math.min(1.05 / (x1 - x0), 1.04 / (y1 - y0), .087)
  const me = turn(room.cx + origin[0] / CELL, room.cz + origin[2] / CELL)
  const gates = nearRoom =>
    nearRoom._doors.filter(_Door => _Door.kind !== 'vent' && _Door.from[1] === room.cy && inside(nearRoom, _Door.from))
      .map(_Door => {
        const points = turn((_Door.from[0] + _Door.to[0] + 1) / 2, (_Door.from[2] + _Door.to[2] + 1) / 2)
        return [points[0] - x0, points[1] - y0]
      })
  return { cellSize, names, me: [me[0] - x0, me[1] - y0],
    rooms: rooms.map((room,
      i) => [shapes[i][0] - x0, shapes[i][1] - y0, shapes[i][2], shapes[i][3], catOf(room.type)[1],
      names.findIndex(name => name[0] === nameOf(room)), gates(room)]
    ) }
}

const inside = (room, from) =>
  from[0] >= room.cx && from[0] < room.cx + room.width && from[2] >= room.cz && from[2] < room.cz + room.depth

// 2.4 m wide, centred, its back at z = 0. Always the bow to the right
export function shipMap(site, room) {
  const { geo } = site
  const y = room.cy
  const width = 2.24
  const scale = width / PLAN.cellsLong
  const x = x0 => (x0 - PLAN.cellsLong / 2) * scale
  const top = 1.98
  const down = y0 => top - y0 * scale * 1.15
  const smooth = { rust: 0, grow: .15, variant: 2 }
  const PAPER = [.86, .84, .76]
  const DARK = [.07, .09, .09]
  const RED = [.8, .05, .03]
  const origin = geo.point([0, 0, 0])
  const mine = room.cx + origin[0] / CELL
  const flat = (x0, x1, y0, y1, z, col) => {
    geo.set(CERAMIC, col, smooth)
    geo.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1], [x0, y0, x1, y0, x1, y1, x0, y1])
  }
  const bed = .034
  const was = geo.solid
  geo.set(STEEL, [.5, .5, .5], { rust: .4 }).slab(-1.2, .94, 0, 1.2, 2.3, .028, .01)
  geo.solid = false
  geo.set(CERAMIC, PAPER, smooth).slab(-1.18, .96, .02, 1.18, 2.28, bed, .012)
  for (const x of [-1.14, 1.14]) {
    for (const index of [1, 2.24]) {
      geo.set(STEEL, [1.2, 1.2, 1.1], { rust: .3 }).cyl([x, index, bed], [x, index, bed + .005], .011, .009, 8)
    }
  }
  text(geo, `DECK ${y}`, -.92, 2.14, bed + .003, .13, DARK, { grow: .1 })
  text(geo, 'YOU ARE HERE', .86, 2.14, bed + .003, .062, RED, { grow: .1 })
  text(geo, '← STERN', -1, down(PLAN.cellsWide) - .05, bed + .003, .055, PAPER, { ink: 1, pad: 0, grow: .1 })
  text(geo, 'BOW →', 1.03, down(PLAN.cellsWide) - .05, bed + .003, .055, PAPER, { ink: 1, pad: 0, grow: .1 })
  // this deck: a dark outline first, then every room on it with a hair of the dark showing round it
  const rooms = onDeck(y)
  const gap = Math.min(.0012, scale * .08)
  for (const room of rooms) {
    flat(x(room.cx) - .004, x(room.cx + room.width) + .004, down(room.cz + room.depth) - .004, down(room.cz) + .004,
      bed + .002, DARK)
  }
  for (const room of rooms) {
    const way = room.type === 'corridor'
    flat(x(room.cx) + (way ? 0 : gap), x(room.cx + room.width) - (way ? 0 : gap),
      down(room.cz + room.depth) + (way ? 0 : gap), down(room.cz) - (way ? 0 : gap), bed + .0035,
      way ? [.72, .72, .66] : ['lift', 'stairs'].includes(room.type) ? [.03, .22, .5] : css(colourOf(room), .85))
  }
  const dot = (x, y, size) => {
    for (const [amount, z, col] of [[1.7, .005, PAPER], [1, .0065, RED]]) {
      geo.set(CERAMIC, col, smooth).cyl([x, y, bed + z - .001], [x, y, bed + z], size * amount, size * amount, 14)
    }
  }
  dot(x(mine), down(room.cz + origin[2] / CELL), .011)
  // from the side: one bar for each deck, coloured by what that part of it is for. Halls stand up through the decks,
  // lifts are the thin blue lines
  const height = Math.min(.055, .34 / PLAN.deckCount)
  const y0 = 1.03
  const at = amount => y0 + amount * height
  for (const district of PLAN.districts) {
    const on = district.deck === y
    flat(x(district.x0) + .001, x(district.x1 + 1) - .001, at(district.deck) + .002, at(district.deck + 1) - .002,
      bed + .002, css(ZONES[district.zone].colour, on ? .95 : .3))
  }
  for (const shaft of PLAN.shafts) {
    if (shaft.type === 'lift') {
      flat(x(shaft.x + .1), x(shaft.x + .9), at(shaft.from) + .008, at(shaft.to + 1) - .008, bed + .0035, [.03, .22,
        .5])
    }
  }
  for (const [hereY0, y0] of [[at(y) - .003, at(y) + .001], [at(y + 1) - .001, at(y + 1) + .003]]) {
    flat(x(0) - .03, x(PLAN.cellsLong) + .03, hereY0, y0, bed + .0035, RED)
  }
  dot(x(mine), at(y + .5), Math.min(.011, height * .3))
  for (let index = 0; index < PLAN.deckCount; index++) {
    text(geo, String(index), -1.145, at(index + .5), bed + .003, height * .8, index === y ? RED : PAPER, {
      ink: index === y ? 0 : 1,
      pad: .1,
      grow: .1
    })
  }
  geo.solid = was
  geo.hit(0, 1.62, .02, 2.4, 1.36, .05)
}
