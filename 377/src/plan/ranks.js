// Who lives where, and what sort of store, laboratory or shop a room becomes.
// Steps of planShip() in planner.js, in the order they are called. `ship` is what the earlier ones have worked out
// (grid.js begins it); each takes what it needs and gives back what it adds.
import { OUT, CELL } from './cells.js'
import { ROOMS } from './aboard.js'
import { kiosksOf } from './kiosks.js'

// Ranks: officers live near the bridge, with a view if there is one. Bunkrooms lie far from it, without a view
export function ranksOf(ship) {
  const { around, get, rooms } = ship
  const outer = room => {
    let count = 0
    for (let index = 0; index < room.tall; index++) {
      around(room.x, room.z, room.width, room.depth, (nextX, nextZ) => {
        if (get(nextX, nextZ, room.deck + index) === OUT) count++
      })
    }
    return count
  }
  const bridge = rooms.find(room => room.type === 'bridge') || rooms[0]
  const byBridge = type => {
    const far = room => Math.abs(bridge.x - room.x) + Math.abs(bridge.deck - room.deck) * 9
    return rooms.filter(room => room.type === type && !room.kind).sort((a, b) => far(a) - far(b))
  }
  const viewFirst = list => [...list.filter(outer), ...list.filter(room => !outer(room))]
  const single = byBridge('cabin')
  const family = byBridge('cabins')
  const part = (list, share) => list.slice(0, Math.ceil(list.length * share))
  for (const room of viewFirst(part(single, .3)).slice(0, Math.ceil(single.length * .15))) {
    room.type = 'officer'
  }
  for (const room of viewFirst(part(family, .12)).slice(0, Math.ceil(family.length * .05))) {
    room.type = 'senior'
  }
  for (const room of [...family].reverse().filter(room => room.type === 'cabins' && !outer(room)).slice(0,
    Math.floor(family.length * .15)))
  {
    room.type = 'bunks'
  }
  return { outer }
}

// What sort of store, laboratory or grow bay: the one whose like is farthest away, a deck counted as three cells, so
// that no two neighbours are the same
export function sortsOf(ship) {
  const { rooms, dice, lacks, people, luck } = ship
  const sorts = new Map()
  for (const room of rooms) {
    const kinds = ROOMS[room.type].kinds
    if (!kinds) continue
    let best = -1
    for (const kind of kinds) {
      let far = 60
      for (const sort of sorts.get(kind) || []) {
        far = Math.min(far, Math.abs(sort.x - room.x) + Math.abs(sort.z - room.z) + Math.abs(sort.deck - room.deck) * 3)
      }
      far += dice() * 6
      if (far > best) {
        best = far
        room.kind = kind
      }
    }
    sorts.has(room.kind) ? sorts.get(room.kind).push(room) : sorts.set(room.kind, [room])
  }
  const kiosks = lacks.has('shops') ? [] : kiosksOf(rooms, people, CELL, luck('kiosks'))
  return { kiosks }
}
