// Crawlways: the robots' own way through the ship, in one thick wall of each corridor, low enough that only they and a crouched person fit.
// Only the main corridors have them; in a side corridor (`lane`) robots drive on the floor. A corridor is one cell, 4 m, wide. A crawlway on both sides would leave 1.5 m to walk in, so it is on one side, the one with the fewest rooms
// behind it. Where a doorway or a crossing is in the way, a robot comes out, crosses the open floor and goes in again on the other side.
import { sideOf } from './planner.js'
import { drowned } from './basin.js'
const WORK = new Set(['life', 'garden', 'mess', 'kitchen', 'galley', 'laundry', 'station', 'atrium', 'lounge', 'library', 'ward', 'medbay']), PRIVATE = new Set(['suspension', 'wc', 'washroom', 'bath', 'shower', 'closet', 'cold', 'freezer', 'server', 'armory', 'brig', 'hearth']) // where they have something to do, and where they do not go

// Metres from the edge of the cell. The wall of the corridor stands DEEP into it, the crawlway is the space from LANE[0] to LANE[1]
export const DEEP = 1.25, LANE = [.25, 1], THIN = .25, SLIM = .6 // SLIM: both walls of a side corridor
export const NEXT = [[-1, 0], [1, 0], [0, -1], [0, 1]]

// For every corridor cell the wall with the crawlway behind it (see sideOf), -1 elsewhere. One straight corridor keeps the same side all along.
export function serviceWalls({ rooms, get, at, N }) {
  const side = new Int8Array(N).fill(-1), way = (x, z, deck) => { const r = rooms[get(x, z, deck)]; return r?.type === 'corridor' && !r.lane }, runs = []
  for (const r of rooms) if (r.type === 'corridor' && !r.lane) for (const [u, v] of [[1, 0], [0, 1]]) {
    if (way(r.x - u, r.z - v, r.deck)) continue // not where it begins
    let n = 1; while (way(r.x + u * n, r.z + v * n, r.deck)) n++; runs.push({ x: r.x, z: r.z, deck: r.deck, u, v, n })
  }
  for (const q of runs.sort((a, b) => b.n - a.n)) { // the longest first: a crossing belongs to the longer of the two
    const cost = [0, 0]
    for (const e of [0, 1]) {
      const met = new Set(), o = e ? 1 : -1
      for (let k = 0; k < q.n; k++) { const c = get(q.x + q.u * k + q.v * o, q.z + q.v * k + q.u * o, q.deck), type = rooms[c]?.type; if (c >= 0 && !met.has(c)) { met.add(c); cost[e] += type === 'bots' ? -8 : type === 'corridor' ? 1.5 : 1 } } // a robot bay wants to be on it
    }
    const e = cost[1] < cost[0] ? 1 : 0, k = q.u ? 2 + e : e
    for (let n = 0; n < q.n; n++) { const a = at(q.x + q.u * n, q.z + q.v * n, q.deck); if (side[a] < 0) side[a] = k }
  }
  return side
}

// Which stretches are used, and the hatches. Every stretch belongs to a way from a hatch to a robot bay on the same deck; between decks they take the lift.
export function crawlways(P, dice) {
  const { L, W, D, rooms, service, get, at, districts } = P, pick = a => a[Math.floor(dice() * a.length)]
  const openings = new Set(P.doors.map(q => at(q.x, q.z, q.deck) * 2 + q.axis)), open = (x, z, deck, k) => openings.has(at(x - (k === 0), z - (k === 2), deck) * 2 + (k >> 1))
  const laddered = new Set(P.ladders.flatMap(l => { const [u, v] = NEXT[l.wall]; return [l.deck, l.deck + 1].map(deck => at(l.x + u, l.z + v, deck) * 4 + (l.wall ^ 1)) }))
  // Robots do not go where the water stands, so nothing is planned there
  // A hatch leads out into the corridor (`out`), or through the back of the wall into the room behind it. One hatch to a cell
  const hatches = [], taken = new Set(), NOT = ['tram', 'lift', 'stairs', 'ladder', 'pods', 'airlock', 'reactor', 'fuel', 'atrium', 'station', 'duct', 'airwell', 'fanroom'], CREW = ['corridor', 'engine', 'closet', 'parts', 'stores', 'workshop', 'janitor', 'plant']
  const spots = r => {
    if (drowned(P, r)) return []; const out = [], ok = (x, z) => { const a = at(x, z, r.deck), k = service[a]; return k >= 0 && !taken.has(a) && !open(x, z, r.deck, k) && !laddered.has(a * 4 + k) && rooms[get(x + NEXT[k][0], z + NEXT[k][1], r.deck)]?.type !== 'corridor' }
    if (r.type === 'corridor') { if (ok(r.x, r.z)) out.push([r.x, r.z, true]); return out }
    for (let x = r.x; x < r.x + r.w; x++) for (let z = r.z; z < r.z + r.h; z++) NEXT.forEach(([u, v], k) => { const a = x + u, b = z + v; if (a >= 0 && b >= 0 && a < L && b < W && ok(a, b) && service[at(a, b, r.deck)] === (k ^ 1)) out.push([a, b, false]) })
    return out
  }
  const hatch = (r, kind) => { const can = spots(r); if (!can.length) return null; const [x, z, out] = pick(can), a = at(x, z, r.deck), h = { x, z, deck: r.deck, cell: a, side: service[a], out, room: r.id, kind }; taken.add(a); hatches.push(h); return h }
  const homes = []; for (const r of rooms) if (r.type === 'bots') { // a bay on the far side of its corridor has a hatch just across from it
    let h = hatch(r, 'bay'); if (!h) for (let x = r.x; x < r.x + r.w && !h; x++) for (let z = r.z; z < r.z + r.h && !h; z++) for (const [u, v] of NEXT) { const q = rooms[get(x + u, z + v, r.deck)]; if (!h && q?.type === 'corridor') h = hatch(q, 'bay') }
    if (h) { h.bay = r.id; homes.push(h) }
  }
  for (const q of districts) {
    const pool = rooms.filter(r => r.deck === q.deck && r.x >= q.x0 && r.x <= q.x1 && !NOT.includes(r.type) && r.type !== 'bots'), crew = pool.filter(r => CREW.includes(r.type)), busy = pool.filter(r => (r.type === 'corridor' || r.w * r.h > 1) && !PRIVATE.has(r.type)).flatMap(r => Array(WORK.has(r.zone || r.section) || WORK.has(r.type) ? 4 : 1).fill(r)) // nobody drives a scrubber into a broom cupboard
    for (const [list, kind, n] of [[crew, 'crew', Math.max(1, Math.round(q.cells / 110))], [busy, 'robot', Math.max(2, Math.round(q.cells / 27))]]) for (let k = 0, m = 0; m < n && k < n * 8 && list.length; k++) if (hatch(pick(list), kind)) m++
  }
  for (const h of hatches) if (!homes.some(q => q.deck === h.deck)) homes.push(h) // a deck without a bay: all ways lead to one of its hatches

  // Shortest ways from the bays, from corridor cell to corridor cell. Crossing the open floor costs more, so they stay in the wall where they can
  const dist = new Map(), back = new Map(), Q = [[]]; for (const h of homes) { dist.set(h.cell, 0); Q[0].push(h.cell) }
  const over = a => { const x = a % L, z = Math.floor(a / L) % W, deck = Math.floor(a / L / W), k = service[a]; return open(x, z, deck, k) }
  for (let c = 0; c < Q.length; c++) for (const a of Q[c] || []) {
    if (dist.get(a) !== c) continue; const x = a % L, z = Math.floor(a / L) % W, deck = Math.floor(a / L / W)
    for (const [u, v] of NEXT) { const n = get(x + u, z + v, deck); if (n < 0 || drowned(P, rooms[n]) || rooms[n].type !== 'corridor' || rooms[n].lane) continue; const b = at(x + u, z + v, deck), w = service[a] !== service[b] || service[b] >> 1 === (u ? 0 : 1) ? 5 : over(b) ? 3 : 1; if (c + w < (dist.get(b) ?? 1e9)) { dist.set(b, c + w); back.set(b, a); (Q[c + w] ||= []).push(b) } }
  }
  const load = new Map(), kept = hatches.filter(h => { if (!dist.has(h.cell)) return false; for (let a = h.cell; back.has(a); a = back.get(a)) load.set(a, (load.get(a) || 0) + 1); return true })
  const used = new Uint8Array(L * W * D); for (const h of kept) used[h.cell] = 1; for (const [a] of load) used[a] = used[back.get(a)] = 1
  // across: on to a wall on another side, over the floor
  const runs = [...load].map(([a, n]) => { const b = back.get(a), along = Math.abs(a - b) === 1 ? 1 : 0; return { a, b, n, across: service[a] !== service[b] || service[a] >> 1 !== along } })
  const no = { robot: 0, crew: 0, bay: 0 }; for (const h of kept) { const r = rooms[h.room], t = dice(); h.name = { robot: 'R', crew: 'C', bay: 'B' }[h.kind] + ++no[h.kind]; h.state = h.kind === 'bay' ? 'shut' : r.damp > .6 || t < .08 ? 'jammed' : t < .22 ? 'open' : 'shut' }
  return { runs, hatches: kept, used, over: a => over(a) } // over(cell): its crawlway is cut by a doorway or a crossing
}
