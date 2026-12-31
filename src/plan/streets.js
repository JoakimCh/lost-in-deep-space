// The look of the corridors. The planner cuts them into stretches, between the great crossings and the bulkheads, and
// each stretch takes after the rooms along it:
// wallpaper and shoes outside the cabins, tiles outside the sickbay, bolted plates by the engines. r.street: { id,
// group, lining }, the same for every cell of a stretch.
import { ROOMS } from './aboard.js'

const NEXT = [[-1, 0], [1, 0], [0, -1], [0, 1]]
const AS = { storage: 'store', shop: 'social', lab: 'science', hydro: 'grow' }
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

export const groupOf = r => {
  const t = ROOMS[r?.type]
  if (!t || !ZONE[r.zone] || r.shaft !== undefined) return null
  return t.beds
    ? 'homes'
    : r.zone === 'medical' && r.type === 'lab' || r.type === 'study'
    ? 'science'
    : r.zone === 'living'
    ? AS[r.type] || 'social'
    : ZONE[r.zone]
}

const weigh = (list, f) => {
  let v = f * Object.values(list).reduce((a, b) => a + b, 0)
  for (const k in list) {
    if ((v -= list[k]) <= 0) return k
  }
  return Object.keys(list)[0]
}

export function streetsOf(P, dice) {
  const { rooms, get, at } = P
  const bulk = new Set(P.doors.filter(q => q.kind === 'bulkhead').map(q => at(q.x, q.z, q.deck) * 2 + q.axis))
  const way = (x, z, y) => {
    const r = rooms[get(x, z, y)]
    return r?.type === 'corridor' ? r : null
  }
  const sort = r => P.cross.includes(r.x) ? 'cross' : r.lane ? 'lane' : 'main'
  const out = []
  for (const first of rooms) {
    if (first.type === 'corridor' && !first.street) {
      const s = { id: out.length, group: null, lining: null }
      const votes = {}
      const mine = sort(first)
      const Q = [first]
      let rank = 0
      let homes = 0
      first.street = s
      for (const r of Q) {
        for (let k = 0; k < 4; k++) {
          const [u, v] = NEXT[k]
          const x = r.x + u
          const z = r.z + v
          const n = way(x, z, r.deck)
          const wall = at(r.x - (k === 0), r.z - (k === 2), r.deck) * 2 + (k >> 1)
          if (n) {
            if (!n.street && sort(n) === mine && !bulk.has(wall)) {
              n.street = s
              Q.push(n)
            }
            continue
          }
          const q = rooms[get(x, z, r.deck)]
          const g = groupOf(q)
          if (!g) continue
          votes[g] = (votes[g] || 0) + (P.doorAt?.has(wall) ? 3 : 1)
          if (g === 'homes') {
            homes++
            rank += ROOMS[q.type].comfort || 0
          }
        }
      }
      s.group = Object.keys(votes).sort((a, b) => votes[b] - votes[a])[0] || ZONE[first.section] || 'store'
      const c = homes ? rank / homes : 2
      s.lining = weigh(LINING[s.group === 'homes' ? c > 2.4 ? 'officers' : c < .9 ? 'bunks' : 'homes' : s.group],
        dice())
      out.push(s)
    }
  }
  return out
}

// Rooms take after one another too: r.beside is the group of the rooms on the other side of its walls, where they are
// of another kind than itself and make up a good part of them.
export function besides(P) {
  for (const r of P.rooms) {
    const own = groupOf(r)
    if (!own || r.type === 'corridor') continue
    const votes = {}
    let all = 0
    for (let x = r.x - 1; x <= r.x + r.w; x++) {
      for (let z = r.z - 1; z <= r.z + r.h; z++) {
        if ((x < r.x || x >= r.x + r.w) === (z < r.z || z >= r.z + r.h)) continue
        all++
        const q = P.rooms[P.get(x, z, r.deck)]
        const g = q && q.type !== 'corridor' ? groupOf(q) : null
        if (g && g !== own) votes[g] = (votes[g] || 0) + 1
      }
    }
    const best = Object.keys(votes).sort((a, b) => votes[b] - votes[a])[0]
    if (best && votes[best] / all >= .25) r.beside = best
  }
}
