// How a room plans itself. When the ship is planned every room makes a light sketch: which lines it needs, and where it
// wants windows, out into space and into the corridor.
// It reports only that. What else it wants is its own affair, and is worked out when it is built (src/ship/rooms.js),
// round what it was given here.
// The planner tells it first what lies behind each piece of its walls, and says yes or no to every wish afterwards:
// only the planner knows what is on the other side.
//   windows: { room, side, x, z, deck, style, cells, across }   panes: { room, x, z, deck, axis }, as with doors: 0
//     towards high x, 1 towards high z
// side: 0 low x (stern), 1 high x (bow), 2 low z, 3 high z, as everywhere in the plan. x, z: its first cell, and a
// window runs on over `cells` of them. across: how wide it is, in metres
// style: which builder in src/ship/viewports.js
import { ROOMS } from './aboard.js'
import { manifest } from './manifest.js'
import { those } from '../rooms/index.js'

const NEXT = [[-1, 0], [1, 0], [0, -1], [0, 1]]
// shafts, tunnels, locks, and where people slept in the cold
const BLIND = new Set(['lift', 'stairs', 'ladder', 'duct', 'airwell', 'tram', 'station', 'airlock', 'reactor',
  'service', 'suspension'])
const SHUT = those('windows', 'none')
const SOME = those('windows', 'few')
const HIGH = those('highWindows')
const COMFORT = those('bays')
const WORK = new Set(['engineering', 'cargo', 'life'])
// stretches of corridor where people pass their time
const LIVED = new Set(['homes', 'social', 'command', 'care'])

const styleOf = (room, type) =>
  type === 'control'
    ? 'deck'
    : COMFORT.has(type) || room.type === 'captain' || room.type === 'senior'
    ? 'bay'
    : type === 'quarters'
    ? 'round'
    : type === 'storage'
    ? 'slit'
    : WORK.has(room.zone)
    ? 'port'
    : 'smooth'

// one broad window over cells beside each other
const run = (walls, most, along) => {
  for (const first of walls) {
    if (!first.cells) continue
    const [u, v] = along(first)
    for (let index = 1; index < most; index++) {
      const next = walls.find(wall =>
        wall.cells === 1 && wall.side === first.side && wall.x === first.x + u * index &&
        wall.z === first.z + v * index
      )
      if (!next) break
      first.cells++
      next.cells = 0
    }
  }
  return walls.filter(wall => wall.cells)
}

const beside = wall => wall.side < 2 ? [0, 1] : [1, 0]

// What the planner tells a room about its walls. A piece of wall is one cell of one side: to is `space` (nothing of the
// ship in front of it), `way` (a corridor, and the wall between is free) or `shut` (anything else)
export function wallsOf(early, room, OUT) {
  const { get, at, rooms } = early
  const door = early.doorAt ||= new Set(early.doors.map(door => at(door.x, door.z, door.deck) * 2 + door.axis))
  const hung = early.hungAt ||= new Set(early.safety.map(item => item.cell * 4 + item.side))
  const out = []
  for (let z = room.z; z < room.z + room.height; z++) {
    for (let x = room.x; x < room.x + room.width; x++) {
      if (get(x, z, room.deck) !== room.id) continue
      for (let side = 0; side < 4; side++) {
        const [u, v] = NEXT[side]
        const beyond = get(x + u, z + v, room.deck)
        if (beyond === room.id) continue
        let to = 'shut'
        if (beyond === OUT) {
          let clear = true
          for (let outX = x + u, outZ = z + v;
            clear && outX >= 0 && outZ >= 0 && outX < early.cellsLong && outZ < early.cellsWide; outX += u, outZ += v)
          {
            clear = get(outX, outZ, room.deck) === OUT
          }
          if (clear) to = 'space'
        } else if (rooms[beyond]?.type === 'corridor') {
          const cell = at(x + u, z + v, room.deck)
          const back = side ^ 1
          if (early.service[cell] !== back && !hung.has(cell * 4 + back) &&
            !door.has(at(x - (side === 0), z - (side === 2), room.deck) * 2 + (side >> 1)))
          {
            to = 'way'
          }
        }
        out.push({ side, x, z, to })
      }
    }
  }
  return out
}

// The room's own sketch, from what it is, how large it is, and dice of its own: what changes in one room changes
// nothing in the next
export function sketch(room, walls, dice, must) {
  const kind = ROOMS[room.type]
  const type = kind.as || room.type
  const asks = manifest(room, dice, must)
  const windows = []
  const panes = []
  const sky = BLIND.has(room.type) || room.shaft !== undefined || SHUT.has(type) || type === 'observation' ||
      (room.tall || 1) > 1 && !HIGH.has(type)
    ? []
    : walls.filter(wall => wall.to === 'space')
  if (sky.length) {
    const style = styleOf(room, type)
    const big = style === 'bay' || style === 'deck'
    const wide = dice() < .3
    const few = SOME.has(type) ? .45 : .9
    const innerWindows = sky.map(wall => ({ room: room.id, side: wall.side, x: wall.x, z: wall.z, deck: room.deck,
      style, cells: 1, across: 0 })
    )
    const rolls = innerWindows.map(() => dice())
    let mine = big ? innerWindows : innerWindows.filter((wall, i) => rolls[i] < few)
    if (!mine.length) mine = [innerWindows[Math.floor(rolls[0] * innerWindows.length)]]
    // a large room may take one broad window or several smaller ones
    const pair = !big && (style === 'smooth' || style === 'port') && dice() < .6
    const most = big ? [1, 2, 2, 3, 3, 3][Math.floor(dice() * 6)] : pair ? 2 : 1
    for (const window of run(mine, most, beside)) {
      window.across = pair && window.cells > 1
        ? 5
        : big
        ? window.cells * 4 - 1.2
        : style === 'round'
        ? 1.2
        : style === 'slit'
        ? 2.6
        : wide
        ? 2.7
        : 1.5
      windows.push(window)
    }
  }
  // into the corridor: up to three in a row, on the side where most of the wall is free
  if (asks.glass) {
    const by = [[], [], [], []]
    for (const wall of walls) {
      if (wall.to === 'way') by[wall.side].push(wall)
    }
    const longest = by.sort((a, b) => b.length - a.length)[0]
    const row = []
    for (const wall of longest) {
      const last = row.at(-1)
      if (row.length < 3 && (!last || Math.abs(last.x - wall.x) + Math.abs(last.z - wall.z) === 1)) row.push(wall)
    }
    for (const wall of row.slice(0, 1 + Math.floor(dice() * 3))) {
      panes.push({ x: wall.x - (wall.side === 0), z: wall.z - (wall.side === 2), deck: room.deck, axis: wall.side >> 1,
        room: room.id, side: wall.side })
    }
  }
  return { ...asks, windows, panes }
}

// The planner's yes or no. Nobody may look from a public room straight at the door of somebody's cabin, and two rooms
// do not stare at each other across a corridor
export function allow(plan, wishes) {
  const { get, rooms, at } = plan
  const out = []
  const cells = new Map()
  for (const wish of wishes) {
    const [u, v] = NEXT[wish.side]
    const x = wish.x + (wish.side === 0)
    const z = wish.z + (wish.side === 2)
    const way = at(x + u, z + v, wish.deck)
    const over = rooms[get(x + u * 2, z + v * 2, wish.deck)]
    if (over && ROOMS[over.type]?.beds &&
      plan.doorAt.has(at(x + u - (wish.side === 0), z + v - (wish.side === 2), wish.deck) * 2 + wish.axis))
    {
      continue
    }
    if (cells.has(way) && cells.get(way) !== wish.room) continue
    cells.set(way, wish.room)
    const { side, ...pane } = wish
    out.push(pane)
  }
  return out
}

// The corridors are the planner's own: a window where one ends at the hull, straight ahead. Wide where people live, a
// plain port where they work
export function wayWindows(early, OUT) {
  const { rooms, get } = early
  const out = []
  for (const room of rooms) {
    if (room.type === 'corridor') {
      for (const wall of wallsOf(early, room, OUT)) {
        if (wall.to === 'space') {
          const [u, v] = NEXT[wall.side]
          if (rooms[get(wall.x - u, wall.z - v, room.deck)]?.type !== 'corridor' ||
            [[v, u], [-v, -u]].some(([alongX, alongZ]) =>
              rooms[get(wall.x + alongX, wall.z + alongZ, room.deck)]?.type === 'corridor'
            ))
          {
            continue
          }
          // the robots' passage takes a metre of the end wall
          const lived = LIVED.has(room.street?.group)
          out.push({ room: room.id, side: wall.side, x: wall.x, z: wall.z, deck: room.deck,
            style: lived ? 'smooth' : 'port', cells: 1,
            across: lived && !(early.service[early.at(wall.x, wall.z, room.deck)] >= 0) ? 2.7 : 1.5 })
        }
      }
    }
  }
  return out
}
