// Cuts the plan of the ship (src/plan) into what the game builds and walks through: rooms, doors and sections.
// A section is half a district: from one crossing to the next, port (sz 0) or starboard (sz 1) of the middle, on one
// deck. Names, lamps, nests and
// water go by section. Everything is made once, when the ship is planned; layout.js and plan.js only look things up
// here.
import { linesOf } from '../plan/manifest.js'
import { ROOMS } from '../plan/aboard.js'
import { VOID } from '../plan/planner.js'
import { settle } from '../plan/power.js'
import { setShip } from './core.js'
import { VARIANTS, those } from '../rooms/index.js'
import { later } from './later.js'
import { numberOf } from '../lib/chance.js'

export let P = null // the plan. Null until there is one
let home
let parts
let starts
let stops // home: the game's room for each cell. parts: 'sx,sy,sz' -> section
// which of DISTRICTS (plan.js) a zone looks like
const LOOK = { living: 'habitat', medical: 'medical', life: 'farm', engineering: 'engineering', cargo: 'cargo',
  command: 'command' }
// what the planner says of a room, as one of COND (plan.js)
const STATE = { dusty: 'kept', worn: 'worn', rusted: 'worn', mouldy: 'foul', overgrown: 'green', rotten: 'foul',
  flooded: 'green', burnt: 'foul' }
const LONG = 10 // no piece of a corridor is longer than this many cells

// what can be sent to a worker
export const plain = plan => {
  const o = {}
  for (const k in plan) {
    if (typeof plan[k] !== 'function') o[k] = plan[k]
  }
  const { runs, hatches, used } = plan.crawl
  o.crawl = { runs, hatches, used }
  return o
}

export function revive(o) {
  const { L, W, D, cell, above, rooms } = o
  o.at = (x, z, y) => x + L * (z + W * y)
  o.get = (x, z, y) => x < 0 || z < 0 || y < 0 || x >= L || z >= W || y >= D ? -1 : cell[o.at(x, z, y)]
  o.own = (x, z, y) => {
    const c = o.get(x, z, y)
    return c === VOID ? above[o.at(x, z, y)] : c
  }
  const dark = new Set(o.doors.map(q => o.at(q.x, q.z, q.deck) * 2 + q.axis))
  o.crawl.over = a => {
    const k = o.service[a]
    const x = a % L
    const z = Math.floor(a / L) % W
    const y = Math.floor(a / L / W)
    return dark.has(o.at(x - (k === 0), z - (k === 2), y) * 2 + (k >> 1))
  }
  return o
}

export const sectionAt = (sx, sy, sz) => parts.get(sx + ',' + sy + ',' + sz)
export const roomIn = (cx, cy, cz) =>
  cx < 0 || cz < 0 || cy < 0 || cx >= P.L || cz >= P.W || cy >= P.D ? null : home[cx + P.L * (cz + P.W * cy)] || null
export const bays = () => starts
export const line = () => stops // { station, car } from the stern forward
// What runs through a cell under the ceiling: { air: { side: [rooms served towards low x, high x, low z, high z], up,
// down }, water, coolant, power }
let lines = new Map()
export const linesAt = (cx, cz, cy) => P && lines.get(cx + P.L * (cz + P.W * cy))

function sortLines() {
  const { L, W } = P
  const sideOf = d => d === -1 ? 0 : d === 1 ? 1 : d === -L ? 2 : d === L ? 3 : d < 0 ? 5 : 4
  lines = new Map()
  const put = (a, d, sys, n) => {
    const q = lines.get(a) || lines.set(a, {}).get(a)
    const s = q[sys] ||= { side: [0, 0, 0, 0], up: 0, down: 0 }
    const k = sideOf(d)
    if (k < 4) {
      s.side[k] = Math.max(s.side[k], n)
    } else {
      s[k === 4 ? 'up' : 'down'] = n
    }
  }
  for (const sys in P.lines) {
    for (const e of P.lines[sys]) {
      put(e.a, e.b - e.a, sys, e.n)
      put(e.b, e.a - e.b, sys, e.n)
    }
  }
}

export function usePlan(plan) {
  P = plan
  sortLines()
  const { L, W, D, cell, above, rooms } = P
  const at = (x, z, y) => x + L * (z + W * y)
  const middle = (W - 1) / 2
  const cuts = P.cross
  const secX = x => {
    let k = 0
    while (k < cuts.length && x > cuts[k]) k++
    return k
  }
  const secZ = z => z < middle ? 0 : 1
  const x0 = k => k ? cuts[k - 1] + 1 : 0
  basinX = P.basin ? secX(P.basin.x) : Infinity
  setShip({ secX, secZ, decks: D, long: cuts.length, wide: W })
  parts = new Map()
  home = new Array(L * W * D).fill(null)
  starts = []
  const section = (sx, sy, sz) => {
    const k = sx + ',' + sy + ',' + sz
    let S = parts.get(k)
    if (!S) {
      parts.set(k, S = { sx, sy, sz, rooms: [], doors: [], panes: [], district: 'habitat', cond: 'worn' })
    }
    return S
  }
  for (const q of P.districts) {
    for (const sz of [0, 1]) section(q.part, q.deck, sz).district = LOOK[q.zone]
  }
  const make = (type, r, x, z, w, d, more) => {
    const S = section(secX(x), r.deck, secZ(z))
    const i = S.rooms.length
    const q = { id: `${S.sx},${S.sy},${S.sz},${i}`, i, type, w, d, h: r.tall || 1, cx: x, cz: z, cy: r.deck,
      lx: x - x0(S.sx), lz: z - (S.sz ? middle : 0), seed: numberOf('room', x, r.deck, z), doors: [], _doors: [],
      plan: r.id, cond: STATE[r.state], district: LOOK[r.section] || S.district, ...more }
    S.rooms.push(q)
    for (let a = x; a < x + w; a++) {
      for (let b = z; b < z + d; b++) {
        for (let e = 0; e < q.h; e++) home[at(a, b, r.deck + e)] = q
      }
    }
    return q
  }
  // Corridors are planned a cell at a time: here they become straight pieces, cut at the bulkheads and between sections
  const way = (x, z, y) => {
    const r = rooms[P.get(x, z, y)]
    return r?.type === 'corridor' ? r : null
  }
  const bulk = new Set(P.doors.filter(q => q.kind === 'bulkhead').map(q => at(q.x, q.z, q.deck) * 2 + q.axis))
  for (let y = 0; y < D; y++) {
    for (const main of [true, false]) {
      for (let z = 0; z < W; z++) {
        for (let x = 0; x < L; x++) {
          const r = way(x, z, y)
          if (!r || home[at(x, z, y)] || !r.lane !== main) continue
          const run = (u, v) => {
            let n = 1
            for (; n < LONG; n++) {
              const a = x + u * n
              const b = z + v * n
              const q = way(a, b, y)
              if (!q || home[at(a, b, y)] || !q.lane !== main || secX(a) !== secX(x) || secZ(b) !== secZ(z) ||
                bulk.has(at(a - u, b - v, y) * 2 + v))
              {
                break
              }
            }
            return n
          }
          let w = run(1, 0)
          let d = run(0, 1)
          const street = !r.lane && (way(x + 1, z, y) || way(x - 1, z, y)) && !P.cross.includes(x)
          if (w >= d || street && w > 1) {
            d = 1
          } else {
            w = 1
          }
          make('corridor', r, x, z, w, d, { street: r.street,
            along: w > d ? 'x' : d > w ? 'z' : way(x, z - 1, y) || way(x, z + 1, y) ? 'z' : 'x',
            main: main && Math.max(w, d) > 2 })
        }
      }
    }
  }
  for (const r of rooms) {
    if (!['corridor', 'tram'].includes(r.type)) {
      const t = ROOMS[r.type]
      const sort = r.kind || r.type
      const type = VARIANTS[sort]?.as || t.as
      const more = { sort, name: (r.kind || t.name).toUpperCase() }
      if (r.type === 'ladder' || r.type === 'airwell') {
        const s = r.type === 'ladder' ? P.shafts[r.shaft] : null
        const W = s ? null : P.trunks.flatMap(t => t.wells)
        more.up = +(s ? r.deck < s.to : W.some(w => w.x === r.x && w.z === r.z && w.deck === r.deck))
        more.down = +(s ? r.deck > s.from : W.some(w => w.x === r.x && w.z === r.z && w.deck === r.deck - 1))
        if (!s) more.air = more.big = 1
      }
      if (type === 'stairs') {
        const s = P.shafts[r.shaft]
        more.up = +(r.deck < s.to && !s.blocked.includes(r.deck))
        more.down = +(r.deck > s.from)
        more.buried = +(r.deck < s.to && !more.up)
      }
      if (type === 'duct') {
        more.along = 'x'
        more.big = 1
      }
      if (type === 'lift') more.seed = numberOf('lift', r.x, r.z)
      const q = make(type, r, r.x, r.z, r.w, r.h, more)
      const lo = P.get(r.x, r.z - 1, r.deck) === -1
      const hi = P.get(r.x, r.z + r.h, r.deck) === -1
      const side = lo ? 'z0' : hi ? 'z1' : null
      if (r.type === 'suspension') {
        q.start = q.kept = 1
        starts.push([...q.id.split(',').slice(0, 3).map(Number)])
        q.cond = 'kept'
      }
      if (r.type === 'airlock' && side) q.lock = side
      if (side && type === 'observation') {
        q.open = side
        q.space = true
      }
    }
  }
  // What the room asked for and got (src/plan/manifest.js), what hangs in the corridors against fire, and the windows
  // between rooms and corridors
  for (const S of parts.values()) {
    for (const q of S.rooms) {
      if (q.type !== 'corridor' && q.type !== 'tram') {
        const r = rooms[q.plan]
        if (P.basin?.pump === r.id) q.pump = 1
        q.has = [...linesOf(r)]
        q.sprinkler = r.asks.sprinkler
        q.comfort = r.asks.comfort
        q.beside = r.beside
        if (r.type === 'atrium') q.kiosks = P.kiosks.filter(k => k.room === r.id)
        q.must = r.asks.must
        q.told = { damp: r.damp, rust: r.rust, growth: Math.max(r.growth, r.mould) }
      }
    }
  }
  // where each line comes in, in metres from the room's corner
  for (const e of P.ends) {
    const L = P.L
    const q = home[e.cell]
    if (!q || q.type === 'corridor' || e.from < 0) continue
    const x = e.cell % L
    const z = Math.floor(e.cell / L) % W
    const d = e.from - e.cell
    ;(q.inputs ||= []).push([e.line, (x - q.cx + .5) * 4 + (d === 1 ? 2 : d === -1 ? -2 : 0),
      (z - q.cz + .5) * 4 + (d === L ? 2 : d === -L ? -2 : 0)])
  }
  for (const s of [...P.trails.boards, ...P.safety]) (home[s.cell].mounts ||= []).push(s)
  for (const [a, bits] of P.trails.cells) {
    ;(home[a].trails ||= []).push([a % L, Math.floor(a / L) % W, bits])
  }
  for (const w of P.panes) {
    const a = [w.x, w.deck, w.z]
    const b = w.axis ? [w.x, w.deck, w.z + 1] : [w.x + 1, w.deck, w.z]
    const d = { a, b, kind: 'pane', key: `${a.join()},${w.axis ? 'z' : 'x'}` }
    const two = [home[at(w.x, w.z, w.deck)], home[at(b[0], b[2], w.deck)]]
    for (const S of new Set(two.map(r => section(...r.id.split(',').slice(0, 3).map(Number))))) {
      S.panes.push(d)
    }
  }
  // Windows in the hull, where the blueprint has them. out: which way one looks, for the sky that is painted behind
  // (game.js): z0, z1, or all for bow, stern and rooms with windows on two sides
  for (const w of P.windows) {
    const q = home[at(w.x, w.z, w.deck)]
    const s = ['x0', 'x1', 'z0', 'z1'][w.side]
    ;(q.ports ||= []).push([s, w.x, w.z, w.style, w.cells, w.across])
    q.port = 1
    q.out = q.out && q.out !== s || s[0] === 'x' ? 'all' : s
  }
  // The tram: a car stands at every stop, a room of its own in the tunnel beside the platform. What lies between is
  // drawn by game/tram.js during a ride
  stops = []
  if (P.tram) {
    for (const s of P.tram.stops) {
      const r = rooms.find(r => r.type === 'tram')
      const st = home[at(s.x, P.tram.z + 1, P.tram.deck)]
      if (st?.type === 'station') {
        const car = make('tram', r, s.x - 2, P.tram.z, 5, 1, { seed: 777, open: 'z0' })
        stops.push({ station: st, car })
      }
    }
  }
  // Doors. The planner has five kinds more or less open; here a door may also have got stuck half way
  const KIND = { bulkhead: 'gate', hatch: 'vent', vent: 'vent', fan: 'fan', duct: 'duct', door: 'door' }
  const isWay = q => q.type === 'corridor' || q.type === 'station'
  const link = (a, b, axis, kind) => { // from cell a to the next one
    const p = home[at(...a)]
    const q = home[at(...b)]
    if (!p || !q || p === q) return
    const tram = p.type === 'tram' || q.type === 'tram'
    if (tram) {
      if (p.type !== 'station' && q.type !== 'station') return
      kind = 'gate'
    }
    const A = [a[0], a[2], a[1]]
    const B = [b[0], b[2], b[1]]
    const h = numberOf('door', a[0], a[2], a[1], axis)
    // watertight
    const d = { a: A, b: B, kind: kind || (isWay(p) && isWay(q) ? 'open' : 'open1'),
      key: `${A.join()},${axis ? 'z' : 'x'}` }
    if (d.kind === 'door' && h % 100 < 7 && !p.start && !q.start) d.kind = 'stuck'
    if (kind === 'fan') {
      d.big = 1
      d.dead = h % 10 < 3 ? 1 : 0
    }
    if (kind === 'duct') d.big = 1
    if (tram) d.tram = 1
    if (d.kind === 'gate' && !tram && P.basin && basinAt(secX(a[0]), a[2]) !== basinAt(secX(b[0]), b[2])) {
      d.lock = 1
    }
    if (p._doors.some(o => o.key === d.key)) return
    p._doors.push(d)
    q._doors.push(d)
    for (const S of new Set([p, q].map(r => section(...r.id.split(',').slice(0, 3).map(Number))))) {
      S.doors.push(d)
    }
  }
  for (const q of P.doors) {
    link([q.x, q.z, q.deck], q.axis ? [q.x, q.z + 1, q.deck] : [q.x + 1, q.z, q.deck], q.axis,
      KIND[q.kind] || (q.kind === 'gallery' ? 'open1' : undefined))
  }
  // Near every bay he can wake up in: a crowbar in the closest closet or store, and a tracker in the closest armoury
  for (const [x, y, z] of starts) {
    const s = section(x, y, z).rooms.find(q => q.start)
    const Q = [s]
    const seen = new Set(Q)
    const want = [['closet', 'storage', 'utility'], ['armory']]
    for (const q of Q) {
      for (const [i, L] of want.entries()) {
        if (L && q !== s && L.includes(q.type)) {
          q.first = 1
          want[i] = null
        }
      }
      if (!want[0] && !want[1]) break
      for (const d of q._doors) {
        for (const c of [d.a, d.b]) {
          const n = home[at(c[0], c[2], c[1])]
          if (n && !seen.has(n)) {
            seen.add(n)
            Q.push(n)
          }
        }
      }
      if (q.type === 'stairs' || q.type === 'ladder') {
        for (const e of [q.up && 1, q.down && -1]) {
          if (e) {
            const n = home[at(q.cx, q.cz, q.cy + e)]
            if (n && !seen.has(n)) {
              seen.add(n)
              Q.push(n)
            }
          }
        }
      }
    }
  }
  for (const S of parts.values()) { // what a section is like: like most of its floor
    const n = {}
    for (const q of S.rooms) n[q.cond] = (n[q.cond] || 0) + q.w * q.d
    S.cond = Object.keys(n).sort((a, b) => n[b] - n[a])[0] || 'worn'
  }
  later(P, parts.values(), starts, roomIn, link)
  wireUp()
  for (const n of P.power.nodes) n.was = n.live
}

// Where the lift of room r stops on deck k, if it does. One that got stuck stops nowhere
export const liftOn = (r, k) => {
  const s = P.shafts[P.rooms[r.plan].shaft]
  return s.stuck || k < s.from || k > s.to ? null : roomIn(r.cx, k, r.cz)
}

// What one meets walking on along a corridor from cell (x, z), a cell at a time in direction (u, v): [room, metres,
// turn]. turn: 0 straight ahead, 1 towards larger x or z, -1 smaller.
// Only what is worth a sign: halls, lifts, stairs, and what everybody needs now and then
const WORTH = those('worth')

export function landmarks(x, y, z, u, v) {
  const out = []
  const seen = new Set()
  for (let n = 0; n < 45; n++) {
    const a = x + u * n
    const b = z + v * n
    const q = roomIn(a, y, b)
    if (!q) break
    if (q.type !== 'corridor') {
      if (q.h > 1 || WORTH.has(q.type)) {
        if (!seen.has(q)) out.push([q, n * 4, 0])
      }
      break
    }
    for (const d of q._doors) {
      for (const [c, o] of [[d.a, d.b], [d.b, d.a]]) {
        if (c[0] === a && c[1] === y && c[2] === b && d.kind !== 'vent') {
          const t = roomIn(o[0], y, o[2])
          const s = u ? o[2] - b : o[0] - a
          if (t && t !== q && s && !seen.has(t) && t.type !== 'corridor' && (t.h > 1 || WORTH.has(t.type))) {
            seen.add(t)
            out.push([t, n * 4, s])
          }
        }
      }
    }
    if (n && u + v && !roomIn(a + u, y, b + v)) break
  }
  return out
}

// ---- power. What the grid (src/plan/power.js) says of each room: on, emergency or off. A piece of a corridor hangs on
// several fuses: most of them decide.
const cellsOf = r => {
  const L = []
  for (let x = r.cx; x < r.cx + r.w; x++) {
    for (let z = r.cz; z < r.cz + r.d; z++) L.push(x + P.L * (z + P.W * r.cy))
  }
  return L
}

function powerOf(r) {
  if (r.start || r.type === 'reactor') return 'on'
  if (r.type !== 'corridor') return P.rooms[r.plan].lamps
  const n = { on: 0, emergency: 0, off: 0 }
  for (const a of cellsOf(r)) n[P.rooms[P.cell[a]].lamps]++
  return n.on >= n.emergency + n.off ? 'on' : n.emergency >= n.off ? 'emergency' : 'off'
}

function wireUp() { // once, when the ship is planned
  for (const r of allRooms()) r.power = r.power0 = powerOf(r)
  for (const n of P.power.nodes) {
    if (n.kind === 'box' || n.kind === 'board') {
      const r = home[n.cell]
      if (r?.type === 'corridor') (r.parts ||= []).push(n.id)
    }
  }
  for (const a of P.leaks) {
    if (home[a]) home[a].leak = 1
  }
}

// The compartment that stands under water (src/plan/basin.js). It is one body of water, however many sections it has
let basinX = 0
export const basinAt = (sx, sy) => !!P?.basin && sy === P.basin.deck && sx >= basinX
export const basinLevel = () => P.basin.level

export const basinParts = () =>
  [...parts.keys()].filter(k => {
    const [x, y] = k.split(',').map(Number)
    return basinAt(x, y)
  })

export const node = id => P.power.nodes[id]
export const fuseOf = r => node(P.rooms[r.type === 'corridor' ? P.cell[cellsOf(r)[0]] : r.plan].fuse)
export const under = id => P.power.nodes.filter(n => n.parent === id) // what hangs directly on it

export const partAt = id => {
  const n = node(id)
  const x = n.cell % P.L
  return { id, kind: n.kind, name: n.name, fault: n.fault, live: n.live,
    blown: under(id).filter(q => q.kind === 'fuse' && q.fault).length, cx: x, cz: Math.floor(n.cell / P.L) % P.W,
    cy: Math.floor(n.cell / P.L / P.W) }
}

// dark until he mended something
export const relit = r => r.power === 'on' && r.power0 !== undefined && r.power0 !== 'on'

// the page and every worker do the same. Returns the rooms that look different now
export function mend(ids) {
  if (!P || !ids.length) return []
  const out = new Set()
  for (const id of ids) {
    const n = node(id)
    if (!n) continue
    n.fault = null
    for (const q of [n, node(n.parent)]) {
      if (q && home[q.cell]) out.add(home[q.cell].id)
    }
  }
  settle(P)
  for (const r of allRooms()) {
    const now = powerOf(r)
    if (now !== r.power) {
      r.power = now
      out.add(r.id)
    }
  }
  for (const n of P.power.nodes) {
    if (n.kind !== 'fuse' && home[n.cell]?.parts && n.live !== n.was) {
      if (n.was !== undefined) out.add(home[n.cell].id)
      n.was = n.live
    }
  }
  return [...out]
}

export const allRooms = () => [...(parts?.values() || [])].flatMap(S => S.rooms)
