// How much of the robots' passages in the walls a crouched person can get through: node tools/crawl.mjs [0-4: which
// fifth of the corridors] [low]
// Tries a person of 27 cm radius, 1.03 m high, every 5 cm. What is shut should only be end walls and pressure doors;
// the list says which boxes are in the way.
import { planShip } from '../src/plan/planner.js'
import { usePlan, allRooms } from '../src/ship/sections.js'
import { buildRoom } from '../src/ship/rooms.js'
import { serviceSide, hatchesOf } from '../src/ship/crawlway.js'

usePlan(planShip())
let n = 0
let open = 0
let shutOff = 0
let hs = 0
let want = 0
const why = []
const low = process.argv[3] === 'low'

for (const r of allRooms()) {
  const side = serviceSide(r)
  if (!side || n++ % 5 !== +(process.argv[2] || 0)) continue
  const d = buildRoom(r, low ? .5 : 1, true, low)
  const C = d.colliders
  const [W, , D] = d.size
  const S = .05
  const X = side[0] === 'z'
  const len = X ? W : D
  const m = Math.round(len / S)
  const k = 21
  hs += d.hatches.filter(h => h.deep > .4).length
  want += hatchesOf(r, side, W, D).length
  const no = new Uint8Array(m * k)
  const by = new Map()
  for (let i = 0; i < C.length; i += 6) {
    if (C[i + 4] < .42 || C[i + 1] > 1.03) continue
    for (let a = 0; a < m; a++) {
      for (let b = 0; b < k; b++) {
        const u = (a + .5) * S
        const v = side[1] === '0' ? b * S : (X ? D : W) - b * S
        const x = X ? u : v
        const z = X ? v : u
        const dx = Math.max(C[i] - x, 0, x - C[i + 3])
        const dz = Math.max(C[i + 2] - z, 0, z - C[i + 5])
        if (dx * dx + dz * dz < .0675) {
          no[b * m + a] = 1
          if (b === 8) (by.get(a) || by.set(a, []).get(a)).push(i)
        }
      }
    }
  }
  for (let a = 0; a < m; a++) {
    let ok = false
    for (let b = 6; b <= 10; b++) {
      if (!no[b * m + a]) ok = true
    }
    if (ok) {
      open++
    } else {
      shutOff++
      for (const i of by.get(a) || []) {
        const w = [C[i + 3] - C[i], C[i + 4] - C[i + 1], C[i + 5] - C[i + 2], C[i + 1]].map(v => v.toFixed(2)).join('x')
        why[w] = (why[w] || 0) + 1
      }
    }
  }
}

console.log({ n, openMetres: open * .05 | 0, shutMetres: shutOff * .05 | 0, hatches: hs, planned: want })
console.log(Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 14))
