// The water on the lowest deck. In a century it has run down and gathered in the bow end, behind the last bulkheads,
// which shut by themselves when it came.
// So the compartment is made tight: no way leads out of it on its own deck except through those bulkheads, he comes
// down into it by a ladder, and the bilge pump stands dry on the deck above.
import { ROOMS } from './aboard.js'

// what must not lie under water; nor may anything that feeds the ship
const KEEP = new Set(['suspension', 'switchgear', 'station', 'bridge'])
// metres. The deepest is over his head and nearly up to the tops of the doors
const DEPTHS = [.55, .95, .95, 2.3, 2.3]

// does this room of the plan lie under water
export const drowned = (plan, room) => !!plan.basin && room.deck === plan.basin.deck && room.x >= plan.basin.x

// Changes the doors, and gives { x, deck, level, pump: the room of the pump }, or nothing where the ship has no fitting
// place. walk(shut): the rooms one can reach, with some doors shut
export function basinOf({ rooms, doors, linked, key, near, join, get, walk, relinked, dice }) {
  const bulk = doors.filter(door => door.deck === 0 && door.kind === 'bulkhead' && !door.axis)
  if (!bulk.length) return null
  const x = Math.max(...bulk.map(item => item.x)) + 1
  const wet = room => room.deck === 0 && room.x >= x
  const inside = rooms.filter(wet)
  if (inside.length < 6 || inside.some(room => KEEP.has(room.type) || ROOMS[room.type].feeds)) {
    return null
  }
  const top = inside.filter(room => room.type === 'ladder')
  const over = rooms.filter(room =>
    room.deck === 1 && room.x >= x - 6 && room.tall === 1 && Math.min(room.width, room.height) > 1 &&
    ROOMS[room.type].fill &&
    !ROOMS[room.type].beds && !ROOMS[room.type].inside && room.parent === undefined && room.shaft === undefined &&
    [...near[room.id].keys()].some(cell => rooms[cell].type === 'corridor')
  )
  if (!top.length || !over.length) return null
  const was = [doors.slice(), [...linked]]
  const tight = (one, other) => one.deck === 0 && other.deck === 0 && wet(one) !== wet(other)
  for (let i = doors.length - 1; i >= 0; i--) {
    const door = doors[i]
    if (door.deck || door.kind === 'bulkhead') continue
    const roomA = rooms[get(door.x, door.z, 0)]
    const roomB = rooms[door.axis ? get(door.x, door.z + 1, 0) : get(door.x + 1, door.z, 0)]
    if (roomA && roomB && tight(roomA, roomB)) {
      doors.splice(i, 1)
      linked.delete(key(roomA.id, roomB.id))
    }
  }
  for (let index = 0; index < 12; index++) { // who lost the only door gets one on the own side
    const seen = walk(tight)
    if (seen.size === rooms.length) {
      const far = room =>
        Math.min(...top.map(item => Math.hypot(item.x - room.x - room.width / 2, item.z - room.z - room.height / 2)))
      const pump = over.sort((a, b) => far(a) - far(b))[0]
      pump.type = 'bilge'
      delete pump.kind
      return { x, deck: 0, level: DEPTHS[Math.floor(dice() * DEPTHS.length)], pump: pump.id }
    }
    let done = false
    for (const room of rooms) {
      if (!seen.has(room.id)) {
        const can = [...near[room.id]].filter(([roomId]) =>
          seen.has(roomId) && !tight(room, rooms[roomId]) &&
          !['stairs', 'ladder', 'tram', 'station', 'airlock', 'pods', 'duct', 'airwell'].includes(rooms[roomId].type)
        ).sort(([a], [b]) => (rooms[b].type === 'corridor') - (rooms[a].type === 'corridor'))[0]
        if (can) {
          join(room.id, can[0], room.deck, can[1][Math.floor(can[1].length / 2)], 'door')
          seen.add(room.id)
          done = true
        }
      }
    }
    if (!done) break
  }
  doors.splice(0, doors.length, ...was[0])
  linked.clear()
  for (const [pair, door] of was[1]) linked.set(pair, door)
  relinked()
  return null
}
