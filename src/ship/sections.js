// Cuts the plan of the ship (src/plan) into what the game builds and walks through: rooms, doors and sections.
// A section is half a district: from one crossing to the next, port (sz 0) or starboard (sz 1) of the middle, on one
// deck. Names, lamps, nests and
// water go by section. Everything is made once, when the ship is planned; layout.js and plan.js only look things up
// here.
import { linesOf } from '../plan/manifest.js'
import { ROOMS } from '../plan/aboard.js'
import { VOID } from '../plan/planner.js'
import { settle } from '../plan/power.js'
import { setShip } from './core.js'
import { VARIANTS, those } from '../rooms/index.js'
import { later } from './later.js'
import { numberOf } from '../lib/chance.js'

export let PLAN = null // the plan. Null until there is one
let home
let parts
let starts
let stops // home: the game's room for each cell. parts: 'sx,sy,sz' -> section
// which of DISTRICTS (plan.js) a zone looks like
const LOOK = { living: 'habitat', medical: 'medical', life: 'farm', engineering: 'engineering', cargo: 'cargo',
  command: 'command' }
// what the planner says of a room, as one of COND (plan.js)
const STATE = { dusty: 'kept', worn: 'worn', rusted: 'worn', mouldy: 'foul', overgrown: 'green', rotten: 'foul',
  flooded: 'green', burnt: 'foul' }
const LONG = 10 // no piece of a corridor is longer than this many cells

// what can be sent to a worker
export const plain = plan => {
  const grid = {}
  for (const key in plan) {
    if (typeof plan[key] !== 'function') grid[key] = plan[key]
  }
  const { runs, hatches, used } = plan.crawl
  grid.crawl = { runs, hatches, used }
  return grid
}

export function revive(plan) {
  const { cellsLong, cellsWide, deckCount, cell, above, rooms } = plan
  plan.at = (x, z, y) => x + cellsLong * (z + cellsWide * y)
  plan.get = (x, z, y) =>
    x < 0 || z < 0 || y < 0 || x >= cellsLong || z >= cellsWide || y >= deckCount ? -1 : cell[plan.at(x, z, y)]
  plan.own = (x, z, y) => {
    const cell = plan.get(x, z, y)
    return cell === VOID ? above[plan.at(x, z, y)] : cell
  }
  const dark = new Set(plan.doors.map(door => plan.at(door.x, door.z, door.deck) * 2 + door.axis))
  plan.crawl.over = cur => {
    const service = plan.service[cur]
    const x = cur % cellsLong
    const z = Math.floor(cur / cellsLong) % cellsWide
    const y = Math.floor(cur / cellsLong / cellsWide)
    return dark.has(plan.at(x - (service === 0), z - (service === 2), y) * 2 + (service >> 1))
  }
  return plan
}

export const sectionAt = (sx, sy, sz) => parts.get(sx + ',' + sy + ',' + sz)
export const roomIn = (cx, cy, cz) =>
  cx < 0 || cz < 0 || cy < 0 || cx >= PLAN.cellsLong || cz >= PLAN.cellsWide || cy >= PLAN.deckCount
    ? null
    : home[cx + PLAN.cellsLong * (cz + PLAN.cellsWide * cy)] || null
export const bays = () => starts
export const line = () => stops // { station, car } from the stern forward
// What runs through a cell under the ceiling: { air: { side: [rooms served towards low x, high x, low z, high z], up,
// down }, water, coolant, power }
let lines = new Map()
export const linesAt = (cx, cz, cy) => PLAN && lines.get(cx + PLAN.cellsLong * (cz + PLAN.cellsWide * cy))

function sortLines() {
  const { cellsLong, cellsWide } = PLAN
  const sideOf = step =>
    step === -1 ? 0 : step === 1 ? 1 : step === -cellsLong ? 2 : step === cellsLong ? 3 : step < 0 ? 5 : 4
  lines = new Map()
  const put = (cell, step, sys, count) => {
    const line = lines.get(cell) || lines.set(cell, {}).get(cell)
    const pipe = line[sys] ||= { side: [0, 0, 0, 0], up: 0, down: 0 }
    const side = sideOf(step)
    if (side < 4) {
      pipe.side[side] = Math.max(pipe.side[side], count)
    } else {
      pipe[side === 4 ? 'up' : 'down'] = count
    }
  }
  for (const sys in PLAN.lines) {
    for (const line of PLAN.lines[sys]) {
      put(line.cell, line.parent - line.cell, sys, line.count)
      put(line.parent, line.cell - line.parent, sys, line.count)
    }
  }
}

export function usePlan(plan) {
  PLAN = plan
  sortLines()
  const { cellsLong, cellsWide, deckCount, cell, above, rooms } = PLAN
  const cellAt = (x, z, y) => x + cellsLong * (z + cellsWide * y)
  const middle = (cellsWide - 1) / 2
  const cuts = PLAN.cross
  const secX = x => {
    let index = 0
    while (index < cuts.length && x > cuts[index]) index++
    return index
  }
  const secZ = z => z < middle ? 0 : 1
  const startOf = index => index ? cuts[index - 1] + 1 : 0
  basinX = PLAN.basin ? secX(PLAN.basin.x) : Infinity
  setShip({ secX, secZ, decks: deckCount, long: cuts.length, wide: cellsWide })
  parts = new Map()
  home = new Array(cellsLong * cellsWide * deckCount).fill(null)
  starts = []
  const section = (sx, deck, sz) => {
    const key = sx + ',' + deck + ',' + sz
    let part = parts.get(key)
    if (!part) {
      parts.set(key, part = { sx, sy: deck, sz, rooms: [], doors: [], panes: [], district: 'habitat', cond: 'worn' })
    }
    return part
  }
  for (const district of PLAN.districts) {
    for (const end of [0, 1]) section(district.part, district.deck, end).district = LOOK[district.zone]
  }
  const make = (type, planned, x, z, width, depth, more) => {
    const thisSection = section(secX(x), planned.deck, secZ(z))
    const roomCount = thisSection.rooms.length
    const room = { id: `${thisSection.sx},${thisSection.sy},${thisSection.sz},${roomCount}`, index: roomCount, type,
      width, depth, height: planned.tall || 1, cx: x, cz: z, cy: planned.deck, lx: x - startOf(thisSection.sx),
      lz: z - (thisSection.sz ? middle : 0), seed: numberOf('room', x, planned.deck, z), doors: [], _doors: [],
      plan: planned.id, cond: STATE[planned.state], district: LOOK[planned.section] || thisSection.district, ...more }
    thisSection.rooms.push(room)
    for (let cellX = x; cellX < x + width; cellX++) {
      for (let atZ = z; atZ < z + depth; atZ++) {
        for (let height = 0; height < room.height; height++) home[cellAt(cellX, atZ, planned.deck + height)] = room
      }
    }
    return room
  }
  // Corridors are planned a cell at a time: here they become straight pieces, cut at the bulkheads and between sections
  const way = (x, z, y) => {
    const room = rooms[PLAN.get(x, z, y)]
    return room?.type === 'corridor' ? room : null
  }
  const bulk = new Set(
    PLAN.doors.filter(door => door.kind === 'bulkhead').map(door => cellAt(door.x, door.z, door.deck) * 2 + door.axis)
  )
  for (let y = 0; y < deckCount; y++) {
    for (const main of [true, false]) {
      for (let z = 0; z < cellsWide; z++) {
        for (let x = 0; x < cellsLong; x++) {
          const room = way(x, z, y)
          if (!room || home[cellAt(x, z, y)] || !room.lane !== main) continue
          const run = (u, v) => {
            let steps = 1
            for (; steps < LONG; steps++) {
              const nextX = x + u * steps
              const nextZ = z + v * steps
              const there = way(nextX, nextZ, y)
              if (!there || home[cellAt(nextX, nextZ, y)] || !there.lane !== main || secX(nextX) !== secX(x) ||
                secZ(nextZ) !== secZ(z) ||
                bulk.has(cellAt(nextX - u, nextZ - v, y) * 2 + v))
              {
                break
              }
            }
            return steps
          }
          let width = run(1, 0)
          let depth = run(0, 1)
          const street = !room.lane && (way(x + 1, z, y) || way(x - 1, z, y)) && !PLAN.cross.includes(x)
          if (width >= depth || street && width > 1) {
            depth = 1
          } else {
            width = 1
          }
          make('corridor', room, x, z, width, depth, { street: room.street,
            along: width > depth ? 'x' : depth > width ? 'z' : way(x, z - 1, y) || way(x, z + 1, y) ? 'z' : 'x',
            main: main && Math.max(width, depth) > 2 })
        }
      }
    }
  }
  for (const room of rooms) {
    if (!['corridor', 'tram'].includes(room.type)) {
      const kind = ROOMS[room.type]
      const sort = room.kind || room.type
      const type = VARIANTS[sort]?.as || kind.as
      const more = { sort, name: (room.kind || kind.name).toUpperCase() }
      if (room.type === 'ladder' || room.type === 'airwell') {
        const shaft = room.type === 'ladder' ? PLAN.shafts[room.shaft] : null
        const wells = shaft ? null : PLAN.trunks.flatMap(trunk => trunk.wells)
        more.up = +(shaft
          ? room.deck < shaft.to
          : wells.some(item => item.x === room.x && item.z === room.z && item.deck === room.deck))
        more.down = +(shaft
          ? room.deck > shaft.from
          : wells.some(item => item.x === room.x && item.z === room.z && item.deck === room.deck - 1))
        if (!shaft) more.air = more.big = 1
      }
      if (type === 'stairs') {
        const shaft = PLAN.shafts[room.shaft]
        more.up = +(room.deck < shaft.to && !shaft.blocked.includes(room.deck))
        more.down = +(room.deck > shaft.from)
        more.buried = +(room.deck < shaft.to && !more.up)
      }
      if (type === 'duct') {
        more.along = 'x'
        more.big = 1
      }
      if (type === 'lift') more.seed = numberOf('lift', room.x, room.z)
      const built = make(type, room, room.x, room.z, room.width, room.height, more)
      const lower = PLAN.get(room.x, room.z - 1, room.deck) === -1
      const upper = PLAN.get(room.x, room.z + room.height, room.deck) === -1
      const side = lower ? 'z0' : upper ? 'z1' : null
      if (room.type === 'suspension') {
        built.start = built.kept = 1
        starts.push([...built.id.split(',').slice(0, 3).map(Number)])
        built.cond = 'kept'
      }
      if (room.type === 'airlock' && side) built.lock = side
      if (side && type === 'observation') {
        built.open = side
        built.space = true
      }
    }
  }
  // What the room asked for and got (src/plan/manifest.js), what hangs in the corridors against fire, and the windows
  // between rooms and corridors
  for (const part of parts.values()) {
    for (const room of part.rooms) {
      if (room.type !== 'corridor' && room.type !== 'tram') {
        const planned = rooms[room.plan]
        if (PLAN.basin?.pump === planned.id) room.pump = 1
        room.has = [...linesOf(planned)]
        room.sprinkler = planned.asks.sprinkler
        room.comfort = planned.asks.comfort
        room.beside = planned.beside
        if (planned.type === 'atrium') room.kiosks = PLAN.kiosks.filter(kiosk => kiosk.room === planned.id)
        room.must = planned.asks.must
        room.told = { damp: planned.damp, rust: planned.rust, growth: Math.max(planned.growth, planned.mould) }
      }
    }
  }
  // where each line comes in, in metres from the room's corner
  for (const end of PLAN.ends) {
    const cellsLong = PLAN.cellsLong
    const room = home[end.cell]
    if (!room || room.type === 'corridor' || end.from < 0) continue
    const x = end.cell % cellsLong
    const z = Math.floor(end.cell / cellsLong) % cellsWide
    const door = end.from - end.cell
    ;(room.inputs ||= []).push([end.line, (x - room.cx + .5) * 4 + (door === 1 ? 2 : door === -1 ? -2 : 0),
      (z - room.cz + .5) * 4 + (door === cellsLong ? 2 : door === -cellsLong ? -2 : 0)])
  }
  for (const sign of [...PLAN.trails.boards, ...PLAN.safety]) (home[sign.cell].mounts ||= []).push(sign)
  for (const [cell, bits] of PLAN.trails.cells) {
    ;(home[cell].trails ||= []).push([cell % cellsLong, Math.floor(cell / cellsLong) % cellsWide, bits])
  }
  for (const pane of PLAN.panes) {
    const here = [pane.x, pane.deck, pane.z]
    const there = pane.axis ? [pane.x, pane.deck, pane.z + 1] : [pane.x + 1, pane.deck, pane.z]
    const door = { from: here, to: there, kind: 'pane', key: `${here.join()},${pane.axis ? 'z' : 'x'}` }
    const two = [home[cellAt(pane.x, pane.z, pane.deck)], home[cellAt(there[0], there[2], pane.deck)]]
    for (const thisSection of new Set(two.map(item => section(...item.id.split(',').slice(0, 3).map(Number))))) {
      thisSection.panes.push(door)
    }
  }
  // Windows in the hull, where the blueprint has them. out: which way one looks, for the sky that is painted behind
  // (game.js): z0, z1, or all for bow, stern and rooms with windows on two sides
  for (const window of PLAN.windows) {
    const room = home[cellAt(window.x, window.z, window.deck)]
    const side = ['x0', 'x1', 'z0', 'z1'][window.side]
    ;(room.ports ||= []).push([side, window.x, window.z, window.style, window.cells, window.across])
    room.port = 1
    room.out = room.out && room.out !== side || side[0] === 'x' ? 'all' : side
  }
  // The tram: a car stands at every stop, a room of its own in the tunnel beside the platform. What lies between is
  // drawn by game/tram.js during a ride
  stops = []
  if (PLAN.tram) {
    for (const stop of PLAN.tram.stops) {
      const room = rooms.find(room => room.type === 'tram')
      const station = home[cellAt(stop.x, PLAN.tram.z + 1, PLAN.tram.deck)]
      if (station?.type === 'station') {
        const car = make('tram', room, stop.x - 2, PLAN.tram.z, 5, 1, { seed: 777, open: 'z0' })
        stops.push({ station, car })
      }
    }
  }
  // Doors. The planner has five kinds more or less open; here a door may also have got stuck half way
  const KIND = { bulkhead: 'gate', hatch: 'vent', vent: 'vent', fan: 'fan', duct: 'duct', door: 'door' }
  const isWay = room => room.type === 'corridor' || room.type === 'station'
  const link = (cellA, cellB, axis, kind) => { // from cell a to the next one
    const source = home[cellAt(...cellA)]
    const there = home[cellAt(...cellB)]
    if (!source || !there || source === there) return
    const tram = source.type === 'tram' || there.type === 'tram'
    if (tram) {
      if (source.type !== 'station' && there.type !== 'station') return
      kind = 'gate'
    }
    const from = [cellA[0], cellA[2], cellA[1]]
    const to = [cellB[0], cellB[2], cellB[1]]
    const number = numberOf('door', cellA[0], cellA[2], cellA[1], axis)
    // watertight
    const door = { from, to: to, kind: kind || (isWay(source) && isWay(there) ? 'open' : 'open1'),
      key: `${from.join()},${axis ? 'z' : 'x'}` }
    if (door.kind === 'door' && number % 100 < 7 && !source.start && !there.start) door.kind = 'stuck'
    if (kind === 'fan') {
      door.big = 1
      door.dead = number % 10 < 3 ? 1 : 0
    }
    if (kind === 'duct') door.big = 1
    if (tram) door.tram = 1
    if (door.kind === 'gate' && !tram && PLAN.basin &&
      basinAt(secX(cellA[0]), cellA[2]) !== basinAt(secX(cellB[0]), cellB[2]))
    {
      door.lock = 1
    }
    if (source._doors.some(other => other.key === door.key)) return
    source._doors.push(door)
    there._doors.push(door)
    for (const thisSection of new Set(
      [source, there].map(item => section(...item.id.split(',').slice(0, 3).map(Number)))
    )) {
      thisSection.doors.push(door)
    }
  }
  for (const door of PLAN.doors) {
    link([door.x, door.z, door.deck], door.axis ? [door.x, door.z + 1, door.deck] : [door.x + 1, door.z, door.deck],
      door.axis, KIND[door.kind] || (door.kind === 'gallery' ? 'open1' : undefined))
  }
  // Near every bay he can wake up in: a crowbar in the closest closet or store, and a tracker in the closest armoury
  for (const [x, y, z] of starts) {
    const startRoom = section(x, y, z).rooms.find(room => room.start)
    const queue = [startRoom]
    const seen = new Set(queue)
    const want = [['closet', 'storage', 'utility'], ['armory']]
    for (const room of queue) {
      for (const [index, choices] of want.entries()) {
        if (choices && room !== startRoom && choices.includes(room.type)) {
          room.first = 1
          want[index] = null
        }
      }
      if (!want[0] && !want[1]) break
      for (const door of room._doors) {
        for (const cell of [door.from, door.to]) {
          const key = home[cellAt(cell[0], cell[2], cell[1])]
          if (key && !seen.has(key)) {
            seen.add(key)
            queue.push(key)
          }
        }
      }
      if (room.type === 'stairs' || room.type === 'ladder') {
        for (const height of [room.up && 1, room.down && -1]) {
          if (height) {
            const key = home[cellAt(room.cx, room.cz, room.cy + height)]
            if (key && !seen.has(key)) {
              seen.add(key)
              queue.push(key)
            }
          }
        }
      }
    }
  }
  for (const part of parts.values()) { // what a section is like: like most of its floor
    const counts = {}
    for (const room of part.rooms) counts[room.cond] = (counts[room.cond] || 0) + room.width * room.depth
    part.cond = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0] || 'worn'
  }
  later(PLAN, parts.values(), starts, roomIn, link)
  wireUp()
  for (const node of PLAN.power.nodes) node.was = node.live
}

// Where the lift of this room stops on this deck, if it does. One that got stuck stops nowhere
export const liftOn = (room, deck) => {
  const shaft = PLAN.shafts[PLAN.rooms[room.plan].shaft]
  return shaft.stuck || deck < shaft.from || deck > shaft.to ? null : roomIn(room.cx, deck, room.cz)
}

// What one meets walking on along a corridor from cell (x, z), a cell at a time in direction (u, v): [room, metres,
// turn]. turn: 0 straight ahead, 1 towards larger x or z, -1 smaller.
// Only what is worth a sign: halls, lifts, stairs, and what everybody needs now and then
const WORTH = those('worth')

export function landmarks(x, y, z, dirX, dirZ) {
  const out = []
  const seen = new Set()
  for (let index = 0; index < 45; index++) {
    const cellX = x + dirX * index
    const cellZ = z + dirZ * index
    const room = roomIn(cellX, y, cellZ)
    if (!room) break
    if (room.type !== 'corridor') {
      if (room.height > 1 || WORTH.has(room.type)) {
        if (!seen.has(room)) out.push([room, index * 4, 0])
      }
      break
    }
    for (const door of room._doors) {
      for (const [cell, section] of [[door.from, door.to], [door.to, door.from]]) {
        if (cell[0] === cellX && cell[1] === y && cell[2] === cellZ && door.kind !== 'vent') {
          const key = roomIn(section[0], y, section[2])
          const along = dirX ? section[2] - cellZ : section[0] - cellX
          if (key && key !== room && along && !seen.has(key) && key.type !== 'corridor' &&
            (key.height > 1 || WORTH.has(key.type)))
          {
            seen.add(key)
            out.push([key, index * 4, along])
          }
        }
      }
    }
    if (index && dirX + dirZ && !roomIn(cellX + dirX, y, cellZ + dirZ)) break
  }
  return out
}

// ---- power. What the grid (src/plan/power.js) says of each room: on, emergency or off. A piece of a corridor hangs on
// several fuses: most of them decide.
const cellsOf = room => {
  const marks = []
  for (let x = room.cx; x < room.cx + room.width; x++) {
    for (let z = room.cz; z < room.cz + room.depth; z++) marks.push(x + PLAN.cellsLong * (z + PLAN.cellsWide * room.cy))
  }
  return marks
}

function powerOf(room) {
  if (room.start || room.type === 'reactor') return 'on'
  if (room.type !== 'corridor') return PLAN.rooms[room.plan].lamps
  const counts = { on: 0, emergency: 0, off: 0 }
  for (const cell of cellsOf(room)) counts[PLAN.rooms[PLAN.cell[cell]].lamps]++
  return counts.on >= counts.emergency + counts.off ? 'on' : counts.emergency >= counts.off ? 'emergency' : 'off'
}

function wireUp() { // once, when the ship is planned
  for (const room of allRooms()) room.power = room.power0 = powerOf(room)
  for (const node of PLAN.power.nodes) {
    if (node.kind === 'box' || node.kind === 'board') {
      const room = home[node.cell]
      if (room?.type === 'corridor') (room.parts ||= []).push(node.id)
    }
  }
  for (const leak of PLAN.leaks) {
    if (home[leak]) home[leak].leak = 1
  }
}

// The compartment that stands under water (src/plan/basin.js). It is one body of water, however many sections it has
let basinX = 0
export const basinAt = (sx, sy) => !!PLAN?.basin && sy === PLAN.basin.deck && sx >= basinX
export const basinLevel = () => PLAN.basin.level

export const basinParts = () =>
  [...parts.keys()].filter(key => {
    const [x, y] = key.split(',').map(Number)
    return basinAt(x, y)
  })

export const node = id => PLAN.power.nodes[id]
export const fuseOf = room => node(PLAN.rooms[room.type === 'corridor' ? PLAN.cell[cellsOf(room)[0]] : room.plan].fuse)
export const under = id => PLAN.power.nodes.filter(node => node.parent === id) // what hangs directly on it

export const partAt = part => {
  const circuit = node(part)
  const x = circuit.cell % PLAN.cellsLong
  return { id: part, kind: circuit.kind, name: circuit.name, fault: circuit.fault, live: circuit.live,
    blown: under(part).filter(room => room.kind === 'fuse' && room.fault).length, cx: x,
    cz: Math.floor(circuit.cell / PLAN.cellsLong) % PLAN.cellsWide,
    cy: Math.floor(circuit.cell / PLAN.cellsLong / PLAN.cellsWide) }
}

// dark until he mended something
export const relit = room => room.power === 'on' && room.power0 !== undefined && room.power0 !== 'on'

// the page and every worker do the same. Returns the rooms that look different now
export function mend(ids) {
  if (!PLAN || !ids.length) return []
  const out = new Set()
  for (const id of ids) {
    const thisNode = node(id)
    if (!thisNode) continue
    thisNode.fault = null
    for (const circuit of [thisNode, node(thisNode.parent)]) {
      if (circuit && home[circuit.cell]) out.add(home[circuit.cell].id)
    }
  }
  settle(PLAN)
  for (const room of allRooms()) {
    const now = powerOf(room)
    if (now !== room.power) {
      room.power = now
      out.add(room.id)
    }
  }
  for (const node of PLAN.power.nodes) {
    if (node.kind !== 'fuse' && home[node.cell]?.parts && node.live !== node.was) {
      if (node.was !== undefined) out.add(home[node.cell].id)
      node.was = node.live
    }
  }
  return [...out]
}

export const allRooms = () => [...(parts?.values() || [])].flatMap(section => section.rooms)
