// What the years have done: damp, rot, rust, growth, and the lights that went out.
// Steps of planShip() in planner.js, in the order they are called. `ship` is what the earlier ones have worked out
// (grid.js begins it); each takes what it needs and gives back what it adds.
import { ROOMS } from './aboard.js'
import { drowned } from './basin.js'
import { OUT, VOID } from './cells.js'

const ramp = (low, high, value) => {
  value = Math.min(1, Math.max(0, (value - low) / (high - low)))
  return value * value * (3 - 2 * value)
}

// Damp: from wet rooms and burst pipes. It passes doors easily, walls badly, and seeps down through the decks
export function dampOf(ship) {
  const { cellCount, lines, cellsLong, cellsWide, lacks, pick, dice, cellAt, rooms, basin, doors, own, cell,
    deckCount } = ship
  const damp = new Float32Array(cellCount)
  const leaks = []
  const level = lines.water.filter(up => Math.abs(up.cell - up.parent) < cellsLong * cellsWide)
  for (let index = lacks.has('leaks') ? 0 : Math.round(cellCount / 450); index > 0 && level.length; index--) {
    const cell = pick(level).cell
    const wet = .8 + .25 * dice()
    leaks.push(cell)
    damp[cell] = Math.max(damp[cell], wet)
  }
  const cellsOf = (room, visit) => {
    for (let z = room.z; z < room.z + room.depth; z++) {
      for (let x = room.x; x < room.x + room.width; x++) visit(cellAt(x, z, room.deck))
    }
  }
  for (const room of rooms) {
    if (ROOMS[room.type].damp) {
      const wet = ROOMS[room.type].damp * (.55 + .7 * dice())
      cellsOf(room, cellId => {
        damp[cellId] = Math.max(damp[cellId], wet)
      })
    }
  }
  for (const room of rooms) {
    if (drowned({ basin }, room))
      cellsOf(room, cellId => {
        damp[cellId] = 1
      })
  }
  const between = new Map(doors.map(door => [cellAt(door.x, door.z, door.deck) * 2 + door.axis, door.kind]))
  const pass = (from, to, axis) =>
    own(from) === own(to)
      ? .965
      : { arch: .86, door: .65, gallery: .8, bulkhead: .45, hatch: .4 }[between.get(Math.min(from, to) * 2 + axis)] ||
        .28
  for (let turn = 0, moved = true; moved && turn < 80; turn++) {
    moved = false
    for (let cur = 0; cur < cellCount; cur++) {
      const v = damp[cur]
      if (v < .05 || cell[cur] === OUT) continue
      const x = cur % cellsLong
      const z = Math.floor(cur / cellsLong) % cellsWide
      const deck = Math.floor(cur / cellsLong / cellsWide)
      const give = (cellId, share) => {
        if (cell[cellId] !== OUT && v * share > damp[cellId] + .002) {
          damp[cellId] = v * share
          moved = true
        }
      }
      if (x + 1 < cellsLong) give(cur + 1, pass(cur, cur + 1, 0))
      if (x) give(cur - 1, pass(cur, cur - 1, 0))
      if (z + 1 < cellsWide) give(cur + cellsLong, pass(cur, cur + cellsLong, 1))
      if (z) give(cur - cellsLong, pass(cur, cur - cellsLong, 1))
      if (deck) give(cur - cellsLong * cellsWide, cell[cur] === VOID ? .9 : .6)
      if (deck + 1 < deckCount) give(cur + cellsLong * cellsWide, .15)
    }
  }
  return { damp, leaks, cellsOf }
}

// Condition: follows from damp, daylight, how much it was used and what the room is made of
export function conditionOf(ship) {
  const { rooms, options, pick, cellsOf, damp, outer, districts, doors, own, cellAt } = ship
  const ways = new Map() // how many doors lead into each room
  for (const door of doors) {
    for (const on of [0, 1]) {
      const id = own(cellAt(door.x + (door.axis ? 0 : on), door.z + (door.axis ? on : 0), door.deck))
      ways.set(id, (ways.get(id) || 0) + 1)
    }
  }
  const burnt = new Set()
  const hot = rooms.filter(room => ROOMS[room.type].fire)
  if (options.extra.includes('fires')) {
    for (let index = Math.max(1, Math.round(hot.length * .22)); index > 0; index--) {
      burnt.add(pick(hot).id)
    }
  }
  for (const room of rooms) {
    const kind = ROOMS[room.type]
    let sum = 0
    cellsOf(room, cellId => {
      sum += damp[cellId]
    })
    const wet = room.damp = sum / (room.width * room.depth)
    room.windows = room.shaft === undefined ? outer(room) : 0
    room.light = Math.max(kind.light || 0, room.windows ? .75 : .12)
    room.growth = ramp(.3, .75, wet) * room.light
    room.mould = ramp(.35, .8, wet) * (1 - room.light)
    room.rust = ramp(.15, .6, wet)
    // hands and feet: what goes on in it, and whoever only passes through
    room.used = Math.min(1, kind.busy * .9 + .06 * Math.min(3, (ways.get(room.id) || 1) - 1))
    room.rot = kind.wood ? ramp(.12, .55, wet) : 0
    room.state = burnt.has(room.id) && wet < .75
      ? 'burnt'
      : wet > .78
      ? 'flooded'
      : room.growth > .35
      ? 'overgrown'
      : room.rot > .4
      ? 'rotten'
      : room.mould > .4
      ? 'mouldy'
      : wet > .3
      ? 'rusted'
      : wet > .12
      ? 'worn'
      : 'dusty'
    // whose colours it wears
    room.section = room.zone !== 'transit'
      ? room.zone
      : districts.find(district => district.deck === room.deck && room.x >= district.x0 && room.x <= district.x1)
        ?.zone || 'transit'
  }
}
