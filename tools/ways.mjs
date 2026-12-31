// Is the ship the one on the blueprint? Every planned door is built where it is drawn and no other, every room has its
// planned size, every door leads somewhere
// and every room can be reached. Only the hideouts and odd rooms of src/ship/later.js may differ: they are on no plan,
// and that is the point. Walks through whole ships as the game builds them, after everything that changes the plan
// (src/ship/later.js).
//   node tools/ways.mjs [how many ships]     must list nothing
import { planShip } from '../src/plan/planner.js'
import { usePlan, allRooms, roomIn, PLAN as P } from '../src/ship/sections.js'

let bad = 0
let doors = 0
let rooms = 0
const say = t => {
  if (bad++ < 20) console.log(t)
}

for (let n = 0; n < (+process.argv[2] || 4); n++) {
  usePlan(planShip(n ? { seed: n + 1 } : undefined))
  const all = allRooms()
  const D = new Set(all.flatMap(r => r._doors))
  doors += D.size
  rooms += all.length
  for (const d of D) {
    const a = roomIn(...d.from)
    const b = roomIn(...d.to)
    if (!a || !b || a === b || !a._doors.includes(d) || !b._doors.includes(d)) {
      say(`ship ${n}: door ${d.key} (${d.kind}) leads nowhere`)
    }
  }
  const strange = q => q && (q.odd || q.den)
  const built = new Map([...D].map(d => [d.key, d]))
  const drawn = new Set()
  for (const q of P.doors) {
    const k = `${q.x},${q.deck},${q.z},${q.axis ? 'z' : 'x'}`
    const a = roomIn(q.x, q.deck, q.z)
    const b = roomIn(q.x + !q.axis, q.deck, q.z + q.axis)
    drawn.add(k)
    if (a !== b && !built.has(k) && !strange(a) && !strange(b)) {
      say(`ship ${n}: ${q.kind} at ${k} is on the blueprint but not in the ship (${a?.type}, ${b?.type})`)
    }
  }
  for (const d of D) {
    const a = roomIn(...d.from)
    const b = roomIn(...d.to)
    if (!drawn.has(d.key) && d.kind !== 'open' && !(strange(a) && strange(b))) {
      say(`ship ${n}: ${d.kind} at ${d.key} is in the ship but not on the blueprint (${a?.type}, ${b?.type})`)
    }
  }
  for (const r of all) {
    if (r.type !== 'corridor' && r.type !== 'tram') {
      const q = P.rooms[r.plan]
      if (q.x !== r.cx || q.z !== r.cz || q.width !== r.width || q.height !== r.depth || q.deck !== r.cy ||
        (q.tall || 1) !== r.height)
      {
        say(`ship ${n}: ${r.id} (${r.type}) is not the size it has on the blueprint`)
      }
    }
  }
  if (new Set(all.map(r => r.plan)).size < P.rooms.filter(r => r.type !== 'corridor').length) {
    say(`ship ${n}: rooms missing`)
  }
  const panes = new Set(all.flatMap(r => (r.ports || []).map(([s, x, z, ...rest]) => [s, x, r.cy, z, ...rest].join())))
  for (const w of P.windows) {
    const q = roomIn(w.x, w.deck, w.z)
    const k = [['x0', 'x1', 'z0', 'z1'][w.side], w.x, w.deck, w.z, w.style, w.cells, w.across].join()
    if (!panes.delete(k) && !strange(q)) say(`ship ${n}: no window at ${k}`)
  }
  for (const k of panes) say(`ship ${n}: window at ${k} is not on the blueprint`)
  const Q = [all.find(r => r.start)]
  const seen = new Set(Q)
  for (const q of Q) {
    for (const o of [...q._doors.flatMap(d => [roomIn(...d.from), roomIn(...d.to)]),
      q.up && roomIn(q.cx, q.cy + 1, q.cz), q.down && roomIn(q.cx, q.cy - 1, q.cz)])
    {
      if (o && !seen.has(o)) {
        seen.add(o)
        Q.push(o)
      }
    }
  }
  for (const r of all) {
    if (!seen.has(r)) say(`ship ${n}: no way into ${r.id} (${r.type}) without a lift`)
  }
}

console.log(`${rooms} rooms, ${doors} doors, ${bad} wrong`)
process.exit(bad ? 1 : 0)
