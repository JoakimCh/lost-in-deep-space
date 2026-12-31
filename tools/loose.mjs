// Does everything he can pick up lie on something? What hangs in the air is listed, with where it is.
//   node tools/loose.mjs [0 to 8]     every ninth room, beginning at that one. all: every room, five minutes
//     --seed 3   another ship
// A find in a drawer is left out: it lies there only once the drawer is pulled out. Must end with 0 wrong
import { buildRoom } from '../src/ship/rooms.js'
import { usePlan, allRooms } from '../src/ship/sections.js'
import { planShip } from '../src/plan/planner.js'

// How far down the nearest surface is from a point, asked with look(x, y, z). Only triangles within
// `radius` of [x, z] are looked at. What is up to `slack` over the point still counts as under it
function lookDown(corners, index, count, [x, z], radius, slack = .03) {
  const near = []
  for (let i = 0; i < count; i += 3) {
    const a = index[i] * 3
    const b = index[i + 1] * 3
    const c = index[i + 2] * 3
    const ax = corners[a] - x
    const bx = corners[b] - x
    const cx = corners[c] - x
    if (ax > radius && bx > radius && cx > radius || ax < -radius && bx < -radius && cx < -radius) continue
    const az = corners[a + 2] - z
    const bz = corners[b + 2] - z
    const cz = corners[c + 2] - z
    if (az > radius && bz > radius && cz > radius || az < -radius && bz < -radius && cz < -radius) continue
    near.push(a, b, c)
  }
  return (x, y, z) => {
    let under = Infinity
    for (let i = 0; i < near.length; i += 3) {
      const [a, b, c] = [near[i], near[i + 1], near[i + 2]]
      const [ax, az, bx, bz, cx, cz] = [corners[a] - x, corners[a + 2] - z, corners[b] - x, corners[b + 2] - z,
        corners[c] - x, corners[c + 2] - z]
      // how much each corner counts where the plumb line goes through
      const forA = bx * cz - bz * cx
      const forB = cx * az - cz * ax
      const forC = ax * bz - az * bx
      const all = forA + forB + forC
      const outside = Math.min(forA, forB, forC) < 0 && Math.max(forA, forB, forC) > 0
      if (outside || Math.abs(all) < 1e-7) continue
      const up = (forA * corners[a + 1] + forB * corners[b + 1] + forC * corners[c + 1]) / all - y
      if (up <= slack) under = Math.min(under, Math.max(0, -up))
    }
    return under
  }
}

const args = process.argv.slice(2)
const seed = args.includes('--seed') ? args[args.indexOf('--seed') + 1] : undefined
const share = args[0] === 'all' ? null : +args[0] || 0
usePlan(planShip(seed && { seed }))
const rooms = allRooms().filter((room, i) => share === null || i % 9 === share)
const WIDE = .055 // about as wide as a thing is: it may lie on two wires of a rack
let things = 0
let wrong = 0

for (const room of rooms) {
  const { items, parts, geo } = buildRoom(room)
  for (const { kind, pos: [x, y, z], shut } of items) {
    if (shut >= 0 && parts[shut]?.slide) continue
    things++
    const look = lookDown(geo.pos, geo.idx, geo.idx.length, [x, z], WIDE)
    let under = Infinity
    for (let off = -WIDE; off <= WIDE; off += WIDE / 8)
      under = Math.min(under, look(x + off, y, z), look(x, y, z + off))
    if (under < .06) continue
    wrong++
    const place = [x, y, z].map(v => v.toFixed(2)).join()
    console.log(
      `WRONG ${kind} in ${room.type} ${room.id} at ${place}: ${(under * 100).toFixed(0)} cm of nothing under it`
    )
  }
}
console.log(`${rooms.length} rooms, ${things} things, ${wrong} wrong`)
process.exitCode = wrong ? 1 : 0
