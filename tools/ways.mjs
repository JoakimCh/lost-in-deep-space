// Does every door lead somewhere, and can every room be reached? Walks through whole ships as the game builds them, after everything that changes the plan (src/ship/later.js).
//   node tools/ways.mjs [how many ships]     must list nothing
import { planShip } from '../src/plan/planner.js'
import { usePlan, allRooms, roomIn } from '../src/ship/sections.js'
let bad = 0, doors = 0, rooms = 0; const say = t => { if (bad++ < 20) console.log(t) }
for (let n = 0; n < (+process.argv[2] || 4); n++) {
  usePlan(planShip(n ? { seed: n + 1 } : undefined)); const all = allRooms(), D = new Set(all.flatMap(r => r._doors)); doors += D.size; rooms += all.length
  for (const d of D) { const a = roomIn(...d.a), b = roomIn(...d.b); if (!a || !b || a === b || !a._doors.includes(d) || !b._doors.includes(d)) say(`ship ${n}: door ${d.key} (${d.kind}) leads nowhere`) }
  const Q = [all.find(r => r.start)], seen = new Set(Q); for (const q of Q) for (const o of [...q._doors.flatMap(d => [roomIn(...d.a), roomIn(...d.b)]), q.up && roomIn(q.cx, q.cy + 1, q.cz), q.down && roomIn(q.cx, q.cy - 1, q.cz)]) if (o && !seen.has(o)) { seen.add(o); Q.push(o) }
  for (const r of all) if (!seen.has(r)) say(`ship ${n}: no way into ${r.id} (${r.type}) without a lift`)
}
console.log(`${rooms} rooms, ${doors} doors, ${bad} wrong`); process.exit(bad ? 1 : 0)
