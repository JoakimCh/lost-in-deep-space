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
export const drowned = (P, r) => !!P.basin && r.deck === P.basin.deck && r.x >= P.basin.x

// Changes the doors, and gives { x, deck, level, pump: the room of the pump }, or nothing where the ship has no fitting
// place. walk(shut): the rooms one can reach, with some doors shut
export function basinOf({ rooms, doors, linked, key, near, join, get, walk, relinked, dice }) {
  const bulk = doors.filter(q => q.deck === 0 && q.kind === 'bulkhead' && !q.axis)
  if (!bulk.length) return null
  const x = Math.max(...bulk.map(q => q.x)) + 1
  const wet = r => r.deck === 0 && r.x >= x
  const inside = rooms.filter(wet)
  if (inside.length < 6 || inside.some(r => KEEP.has(r.type) || ROOMS[r.type].feeds)) {
    return null
  }
  const top = inside.filter(r => r.type === 'ladder')
  const over = rooms.filter(r =>
    r.deck === 1 && r.x >= x - 6 && r.tall === 1 && Math.min(r.w, r.h) > 1 && ROOMS[r.type].fill &&
    !ROOMS[r.type].beds && !ROOMS[r.type].inside && r.parent === undefined && r.shaft === undefined &&
    [...near[r.id].keys()].some(c => rooms[c].type === 'corridor')
  )
  if (!top.length || !over.length) return null
  const was = [doors.slice(), [...linked]]
  const tight = (a, b) => a.deck === 0 && b.deck === 0 && wet(a) !== wet(b)
  for (let i = doors.length - 1; i >= 0; i--) {
    const q = doors[i]
    if (q.deck || q.kind === 'bulkhead') continue
    const a = rooms[get(q.x, q.z, 0)]
    const b = rooms[q.axis ? get(q.x, q.z + 1, 0) : get(q.x + 1, q.z, 0)]
    if (a && b && tight(a, b)) {
      doors.splice(i, 1)
      linked.delete(key(a.id, b.id))
    }
  }
  for (let k = 0; k < 12; k++) { // who lost the only door gets one on the own side
    const seen = walk(tight)
    if (seen.size === rooms.length) {
      const far = r => Math.min(...top.map(l => Math.hypot(l.x - r.x - r.w / 2, l.z - r.z - r.h / 2)))
      const pump = over.sort((a, b) => far(a) - far(b))[0]
      pump.type = 'bilge'
      delete pump.kind
      return { x, deck: 0, level: DEPTHS[Math.floor(dice() * DEPTHS.length)], pump: pump.id }
    }
    let done = false
    for (const r of rooms) {
      if (!seen.has(r.id)) {
        const can = [...near[r.id]].filter(([c]) =>
          seen.has(c) && !tight(r, rooms[c]) &&
          !['stairs', 'ladder', 'tram', 'station', 'airlock', 'pods', 'duct', 'airwell'].includes(rooms[c].type)
        ).sort(([a], [b]) => (rooms[b].type === 'corridor') - (rooms[a].type === 'corridor'))[0]
        if (can) {
          join(r.id, can[0], r.deck, can[1][Math.floor(can[1].length / 2)], 'door')
          seen.add(r.id)
          done = true
        }
      }
    }
    if (!done) break
  }
  doors.splice(0, doors.length, ...was[0])
  linked.clear()
  for (const [k, v] of was[1]) linked.set(k, v)
  relinked()
  return null
}
