// Can he walk to everything? Fills each room with steps from its doors, between the colliders, and lists what can be used but not reached, and doors that are cut off from each other.
//   node tools/reach.mjs [0 to 8] [low]     every ninth room, beginning at that one. low: as a phone builds them. Must print no list at all
import { doorsOf } from '../src/ship/layout.js'
import { buildRoom } from '../src/ship/rooms.js'
import { CELL } from '../src/ship/core.js'
import { usePlan, allRooms } from '../src/ship/sections.js'
import { planShip } from '../src/plan/planner.js'
usePlan(planShip())
const args = process.argv.slice(2), low = args.includes('low'), SKIP = new Set(['ladder', 'lift', 'duct', 'bridge', 'drift', 'tram', 'arbor', 'overlook', 'station']), S = .1, RAD = .27, ARM = 1.7
const out = {}, add = (k, v) => (out[k] = out[k] || []).push(v); let n = 0, uses = 0, turn = +args.find(a => a >= 0) || 0
for (const r of allRooms()) {
  if (SKIP.has(r.type) || turn++ % 9) continue; n++; const d = buildRoom(r, low ? .4 : 1), C = d.colliders, [W, , D] = d.size, nx = Math.round(W / S), nz = Math.round(D / S), no = new Uint8Array(nx * nz), seen = new Uint8Array(nx * nz)
  for (let i = 0; i < C.length; i += 6) { if (C[i + 4] < .42 || C[i + 1] > 1.2) continue; for (let z = Math.max(0, Math.floor((C[i + 2] - RAD) / S)); z < Math.min(nz, (C[i + 5] + RAD) / S); z++) for (let x = Math.max(0, Math.floor((C[i] - RAD) / S)); x < Math.min(nx, (C[i + 3] + RAD) / S); x++) { const px = (x + .5) * S, pz = (z + .5) * S, dx = Math.max(C[i] - px, 0, px - C[i + 3]), dz = Math.max(C[i + 2] - pz, 0, pz - C[i + 5]); if (dx * dx + dz * dz < RAD * RAD) no[z * nx + x] = 1 } }
  const at = doorsOf(r).map(q => { const ina = q.a[0] >= r.cx && q.a[0] < r.cx + r.w && q.a[2] >= r.cz && q.a[2] < r.cz + r.d, me = ina ? q.a : q.b, ot = ina ? q.b : q.a; const ux = Math.sign(ot[0] - me[0]), uz = Math.sign(ot[2] - me[2]); if (ot[1] !== me[1] || me[1] !== r.cy) return null; return [(me[0] - r.cx + .5) * CELL + ux * (CELL / 2 - .75), (me[2] - r.cz + .5) * CELL + uz * (CELL / 2 - .75), q.kind] }).filter(Boolean)
  const fill = (x0, z0) => { const Q = []; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const x = Math.floor(x0 / S) + a, z = Math.floor(z0 / S) + b; if (x >= 0 && z >= 0 && x < nx && z < nz && !no[z * nx + x] && !seen[z * nx + x]) { seen[z * nx + x] = 1; Q.push(z * nx + x) } } while (Q.length) { const i = Q.pop(), x = i % nx; for (const j of [x && i - 1, x < nx - 1 && i + 1, i - nx, i + nx]) if (j > 0 && j < no.length && !no[j] && !seen[j]) { seen[j] = 1; Q.push(j) } } }
  if (!at.length) continue; fill(at[0][0], at[0][1]); if (r.type === 'pool') fill(W / 2, D / 2) // steps lead over the edge and down into the empty basin
  for (const q of at.slice(1)) { let ok = false; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) ok ||= seen[(Math.floor(q[1] / S) + b) * nx + Math.floor(q[0] / S) + a]; if (!ok) { add('door ' + r.type, `${r.id} ${q[2]} ${q[0].toFixed(1)},${q[1].toFixed(1)}`); fill(q[0], q[1]) } }
  for (const u of [...d.uses, ...(d.items || []).map(i => ({ what: 'item', p: i.p }))]) { if (!u.p || u.p[1] > 2.4 || ['domeseat', 'cineseat'].includes(u.what)) continue; /* the middle of a full row: he sits down further along */ uses++; let ok = false; for (let z = Math.max(0, Math.floor((u.p[2] - ARM) / S)); z < Math.min(nz, (u.p[2] + ARM) / S) && !ok; z++) for (let x = Math.max(0, Math.floor((u.p[0] - ARM) / S)); x < Math.min(nx, (u.p[0] + ARM) / S) && !ok; x++) ok = seen[z * nx + x] && Math.hypot((x + .5) * S - u.p[0], (z + .5) * S - u.p[2]) < ARM; if (!ok) add('use ' + (u.what || u.t) + ' in ' + r.type, `${r.id} ${[...u.p].map(v => v.toFixed(1))}`) }
}
console.log(`${n} rooms, ${uses} uses`); for (const [k, v] of Object.entries(out).sort((a, b) => b[1].length - a[1].length)) console.log(v.length, k, '|', v.slice(0, 3).join('  ')); process.exitCode = Object.keys(out).length ? 1 : 0
