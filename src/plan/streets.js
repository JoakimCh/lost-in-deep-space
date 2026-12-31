// The look of the corridors. The planner cuts them into stretches, between the great crossings and the bulkheads, and
// each stretch takes after the rooms along it:
// wallpaper and shoes outside the cabins, tiles outside the sickbay, bolted plates by the engines. room.street: { id,
// group, lining }, the same for every cell of a stretch.
import { ROOMS } from './aboard.js'

const NEXT = [[-1, 0], [1, 0], [0, -1], [0, 1]]
const SUITS = { storage: 'store', shop: 'social', lab: 'science', hydro: 'grow' }
const ZONE = { command: 'command', living: 'social', medical: 'care', life: 'grow', engineering: 'plant',
  cargo: 'store' }

const LINING = {
  homes: { papered: 3, boards: 2 },
  bunks: { boards: 3, moulded: 2 },
  officers: { panelled: 3, papered: 1 },
  social: { slats: 2, tiled: 1.5, papered: 1.5, boards: 1 },
  care: { tiled: 4, moulded: 1 },
  science: { moulded: 1 },
  grow: { boards: 3, moulded: 1 },
  plant: { plated: 1 },
  store: { poured: 1 },
  command: { moulded: 3, slats: 2 }
}

export const groupOf = room => {
  const kind = ROOMS[room?.type]
  if (!kind || !ZONE[room.zone] || room.shaft !== undefined) return null
  return kind.beds
    ? 'homes'
    : room.zone === 'medical' && room.type === 'lab' || room.type === 'study'
    ? 'science'
    : room.zone === 'living'
    ? SUITS[room.type] || 'social'
    : ZONE[room.zone]
}

const weigh = (list, roll) => {
  let v = roll * Object.values(list).reduce((sum, b) => sum + b, 0)
  for (const key in list) {
    if ((v -= list[key]) <= 0) return key
  }
  return Object.keys(list)[0]
}

export function streetsOf(plan, dice) {
  const { rooms, get, at } = plan
  const bulk = new Set(
    plan.doors.filter(door => door.kind === 'bulkhead').map(door => at(door.x, door.z, door.deck) * 2 + door.axis)
  )
  const way = (x, z, deck) => {
    const room = rooms[get(x, z, deck)]
    return room?.type === 'corridor' ? room : null
  }
  const sort = room => plan.cross.includes(room.x) ? 'cross' : room.lane ? 'lane' : 'main'
  const out = []
  for (const first of rooms) {
    if (first.type === 'corridor' && !first.street) {
      const street = { id: out.length, group: null, lining: null }
      const votes = {}
      const mine = sort(first)
      const queue = [first]
      let rank = 0
      let homes = 0
      first.street = street
      for (const room of queue) {
        for (let index = 0; index < 4; index++) {
          const [u, v] = NEXT[index]
          const x = room.x + u
          const z = room.z + v
          const next = way(x, z, room.deck)
          const wall = at(room.x - (index === 0), room.z - (index === 2), room.deck) * 2 + (index >> 1)
          if (next) {
            if (!next.street && sort(next) === mine && !bulk.has(wall)) {
              next.street = street
              queue.push(next)
            }
            continue
          }
          const other = rooms[get(x, z, room.deck)]
          const group = groupOf(other)
          if (!group) continue
          votes[group] = (votes[group] || 0) + (plan.doorAt?.has(wall) ? 3 : 1)
          if (group === 'homes') {
            homes++
            rank += ROOMS[other.type].comfort || 0
          }
        }
      }
      street.group = Object.keys(votes).sort((a, b) => votes[b] - votes[a])[0] || ZONE[first.section] || 'store'
      const comfort = homes ? rank / homes : 2
      street.lining = weigh(
        LINING[street.group === 'homes' ? comfort > 2.4 ? 'officers' : comfort < .9 ? 'bunks' : 'homes' : street.group],
        dice()
      )
      out.push(street)
    }
  }
  return out
}

// Rooms take after one another too: room.beside is the group of the rooms on the other side of its walls, where they
// are of another kind than itself and make up a good part of them.
export function besides(plan) {
  for (const room of plan.rooms) {
    const own = groupOf(room)
    if (!own || room.type === 'corridor') continue
    const votes = {}
    let all = 0
    for (let x = room.x - 1; x <= room.x + room.width; x++) {
      for (let z = room.z - 1; z <= room.z + room.height; z++) {
        if ((x < room.x || x >= room.x + room.width) ===
          (z < room.z || z >= room.z + room.height)) continue
        all++
        const other = plan.rooms[plan.get(x, z, room.deck)]
        const group = other && other.type !== 'corridor' ? groupOf(other) : null
        if (group && group !== own) votes[group] = (votes[group] || 0) + 1
      }
    }
    const best = Object.keys(votes).sort((a, b) => votes[b] - votes[a])[0]
    if (best && votes[best] / all >= .25) room.beside = best
  }
}
