// Ship topology: sector -> rooms, corridors, ladders, doors. No geometry here.
import { hash, hashf, Rng, SECT, DECKS, SX, VOID_Z, HULL_Z } from './core.js'

export const inVoid = sz => sz >= -VOID_Z && sz < VOID_Z
export const sectorExists = (sx, sy, sz) =>
  sy >= 0 && sy < DECKS && Math.abs(sx) <= SX && sz >= -HULL_Z - 1 && sz <= HULL_Z
export const isBridge = (sx, sy) => ((sx % 8) + 8) % 8 === 0 && sy % 10 === 5
export const BRIDGE_CX = 5

const DISTRICTS = {
  habitat: { quarters: 6, washroom: 2, galley: 2, lounge: 2, closet: 2, storage: 1, utility: 1 },
  medical: { medbay: 5, lab: 3, washroom: 1, office: 2, storage: 2, utility: 1 },
  engineering: { engine: 4, utility: 4, workshop: 3, control: 2, storage: 2, server: 1 },
  science: { lab: 4, server: 3, office: 2, control: 2, hydro: 2, storage: 1 },
  farm: { hydro: 7, storage: 2, utility: 2, galley: 1, lab: 1 },
  cargo: { storage: 6, workshop: 2, utility: 2, office: 1, engine: 1 },
  command: { control: 4, office: 3, server: 3, quarters: 2, lounge: 1 }
}
export const districtOf = (sx, sy, sz) => (sx >> 1) === 0 && (sy >> 2) === 6 && sz === VOID_Z ? 'habitat' :
  Object.keys(DISTRICTS)[hash(sx >> 1, sy >> 2, sz, 77) % 7]

// Ladder between deck sy and sy+1 in this sector (or null). Some run through 8 decks as one deep shaft.
function ladder(sx, sy, sz) {
  if (inVoid(sz) || !sectorExists(sx, sy, sz) || !sectorExists(sx, sy + 1, sz)) return null
  if (hashf(sx, sy >> 3, sz, 21) < .4 && (sy & 7) !== 7) {
    const h = hash(sx, sy >> 3, sz, 22)
    return { x: 5 + (h & 1), z: 3 + ((h >> 3) % 6) }
  }
  if (hashf(sx, sy, sz, 23) > .62) return null
  const h = hash(sx, sy, sz, 24)
  return { x: ((sy & 1) ? 8 : 2) + (h & 1), z: 3 + ((h >> 3) % 6) }
}
// Two-deck hall whose lower deck is even.
function hall(sx, sy, sz) {
  if (sy & 1 || inVoid(sz) || !sectorExists(sx, sy + 1, sz) || hashf(sx, sy, sz, 31) > .42) return null
  const r = new Rng(hash(sx, sy, sz, 32)), w = r.i(3, 6), d = r.i(3, 5)
  const x = r.i(1, 11 - w), z = r.i(3, 9 - d)
  for (let k = -1; k <= 2; k++) {
    const l = ladder(sx, sy + k, sz)
    if (l && l.x >= x && l.x < x + w && l.z >= z && l.z < z + d) return null
  }
  return { x, z, w, d, seed: hash(sx, sy, sz, 33) }
}
// Which cell along a shared sector edge has the corridor crossing (or -1). axis 0: +x edge, 1: +z edge.
function edge(sx, sy, sz, axis) {
  const nx = sx + (axis === 0), nz = sz + (axis === 1)
  if (!sectorExists(sx, sy, sz) || !sectorExists(nx, sy, nz) || inVoid(sz) || inVoid(nz)) return -1
  if (hashf(sx, sy, sz, 41 + axis) > .88) return -1
  return 2 + hash(sx, sy, sz, 43 + axis) % 8
}

const cache = new Map()
export function layout(sx, sy, sz) {
  const key = sx + ',' + sy + ',' + sz
  let L = cache.get(key)
  if (L) { cache.delete(key); cache.set(key, L); return L }
  if (cache.size > 400) cache.delete(cache.keys().next().value)
  cache.set(key, L = makeLayout(sx, sy, sz))
  return L
}

function makeLayout(sx, sy, sz) {
  const N = SECT, L = { sx, sy, sz, rooms: [], doors: [], grid: new Int16Array(N * N).fill(-1) }
  if (!sectorExists(sx, sy, sz)) return L
  const rng = new Rng(hash(sx, sy, sz, 1)), at = (x, z) => z * N + x
  const add = (type, x, z, w, d, extra) => {
    const i = L.rooms.length
    const room = {
      id: `${sx},${sy},${sz},${i}`, i, type, w, d, h: 1, cx: sx * N + x, cz: sz * N + z, cy: sy,
      lx: x, lz: z, seed: hash(sx, sy, sz, i, 5), doors: [], ...extra
    }
    L.rooms.push(room)
    for (let b = 0; b < d; b++) for (let a = 0; a < w; a++) L.grid[at(x + a, z + b)] = i
    return room
  }
  const door = (ax, az, bx, bz, kind) => { // sector-local cells a,b (b may be outside the sector)
    const d = {
      a: [sx * N + ax, sy, sz * N + az], b: [sx * N + bx, sy, sz * N + bz], kind,
      key: `${sx * N + Math.min(ax, bx)},${sy},${sz * N + Math.min(az, bz)},${ax !== bx ? 'x' : 'z'}`
    }
    L.doors.push(d); return d
  }
  if (inVoid(sz)) {
    if (isBridge(sx, sy)) {
      add('bridge', BRIDGE_CX, 0, 1, N)
      door(BRIDGE_CX, N - 1, BRIDGE_CX, N, sz === VOID_Z - 1 ? 'door' : 'open')
      door(BRIDGE_CX, 0, BRIDGE_CX, -1, sz === -VOID_Z ? 'door' : 'open')
    }
    return L
  }
  L.district = districtOf(sx, sy, sz)

  // 1. reserved: ladders, halls, overlooks
  const up = ladder(sx, sy, sz), dn = ladder(sx, sy - 1, sz)
  if (up && dn && up.x === dn.x && up.z === dn.z) add('ladder', up.x, up.z, 1, 1, { up: 1, down: 1 })
  else { if (up) add('ladder', up.x, up.z, 1, 1, { up: 1, down: 0 }); if (dn) add('ladder', dn.x, dn.z, 1, 1, { up: 0, down: 1 }) }
  const H = hall(sx, sy & ~1, sz)
  if (H) {
    if (sy & 1) { // upper half belongs to the hall below
      for (let b = 0; b < H.d; b++) for (let a = 0; a < H.w; a++) L.grid[at(H.x + a, H.z + b)] = -2
    } else add(new Rng(H.seed).pick(['reactor', 'garden', 'machinehall', 'garden']), H.x, H.z, H.w, H.d, { h: 2 })
  }
  const bridge = isBridge(sx, sy)
  const voidSide = sz === VOID_Z ? 0 : sz === -VOID_Z - 1 ? 1 : -1
  if (voidSide >= 0 && (bridge || rng.chance(.7))) {
    const x = bridge ? 4 : rng.i(3, 5), z = voidSide ? N - 2 : 0
    const r = add('overlook', x, z, 4, 2, { open: voidSide ? 'z1' : 'z0', bridge })
    if (bridge) r.doors.push(door(BRIDGE_CX, voidSide ? N - 1 : 0, BRIDGE_CX, voidSide ? N : -1, 'door'))
  }
  const hullSide = sz === HULL_Z ? 1 : sz === -HULL_Z - 1 ? 0 : -1
  if (hullSide >= 0 && rng.chance(.55))
    add('observation', rng.i(2, 6), hullSide ? N - 2 : 0, 3, 2, { open: hullSide ? 'z1' : 'z0', space: true })

  // 2. corridors: random-cost shortest paths from every sector edge to a hub
  const cost = new Float32Array(N * N); for (let i = 0; i < cost.length; i++) cost[i] = 1 + rng.f() * 2.2
  const ends = []
  const eW = edge(sx - 1, sy, sz, 0), eE = edge(sx, sy, sz, 0), eN = edge(sx, sy, sz - 1, 1), eS = edge(sx, sy, sz, 1)
  if (eW >= 0) ends.push([0, eW, -1, eW]); if (eE >= 0) ends.push([N - 1, eE, N, eE])
  if (eN >= 0) ends.push([eN, 0, eN, -1]); if (eS >= 0) ends.push([eS, N - 1, eS, N])
  const corr = new Uint8Array(N * N), free = (x, z) => x >= 0 && z >= 0 && x < N && z < N && L.grid[at(x, z)] === -1
  let hub = null
  for (let t = 0; t < 60 && !hub; t++) { const x = rng.i(3, 8), z = rng.i(3, 8); if (free(x, z)) hub = [x, z] }
  if (!hub) for (let i = 0; i < N * N && !hub; i++) if (L.grid[i] === -1) hub = [i % N, i / N | 0]
  corr[at(...hub)] = 1
  if (!ends.length) ends.push([hub[0], free(hub[0], hub[1] + 1) ? hub[1] + 1 : hub[1], null])
  for (const e of ends) {
    const dist = new Float32Array(N * N).fill(1e9), prev = new Int16Array(N * N).fill(-1), done = new Uint8Array(N * N)
    if (!free(e[0], e[1])) { e[2] = null; continue }
    dist[at(e[0], e[1])] = 0
    for (;;) {
      let b = -1; for (let i = 0; i < N * N; i++) if (!done[i] && dist[i] < 1e8 && (b < 0 || dist[i] < dist[b])) b = i
      if (b < 0) break
      done[b] = 1
      if (corr[b]) { for (let c = b; c >= 0; c = prev[c]) corr[c] = 1; break }
      const x = b % N, z = b / N | 0
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (free(x + dx, z + dz)) {
        const n = at(x + dx, z + dz), nd = dist[b] + (corr[n] ? .2 : cost[n])
        if (nd < dist[n]) { dist[n] = nd; prev[n] = b }
      }
    }
  }
  // corridor cells -> maximal straight runs
  const taken = new Uint8Array(N * N)
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) if (corr[at(x, z)] && !taken[at(x, z)]) {
    let w = 1, d = 1
    while (x + w < N && corr[at(x + w, z)] && !taken[at(x + w, z)]) w++
    while (z + d < N && corr[at(x, z + d)] && !taken[at(x, z + d)]) d++
    if (w >= d) d = 1; else w = 1
    for (let b = 0; b < d; b++) for (let a = 0; a < w; a++) taken[at(x + a, z + b)] = 1
    add('corridor', x, z, w, d, { along: w >= d ? 'x' : 'z' })
  }
  const nCorr = L.rooms.length

  // 3. fill the rest with rooms
  const table = DISTRICTS[L.district]
  for (const i of rng.shuffle([...Array(N * N).keys()])) if (L.grid[i] === -1) {
    let x0 = i % N, z0 = i / N | 0, x1 = x0, z1 = z0
    const tw = rng.i(1, 4), td = rng.i(1, 4)
    for (let go = true; go;) {
      go = false
      for (const s of rng.shuffle([0, 1, 2, 3])) {
        const ok = (a0, b0, a1, b1) => { for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) if (!free(a, b)) return false; return true }
        if (s === 0 && x1 - x0 + 1 < tw && ok(x1 + 1, z0, x1 + 1, z1)) { x1++; go = true }
        if (s === 1 && x1 - x0 + 1 < tw && ok(x0 - 1, z0, x0 - 1, z1)) { x0--; go = true }
        if (s === 2 && z1 - z0 + 1 < td && ok(x0, z1 + 1, x1, z1 + 1)) { z1++; go = true }
        if (s === 3 && z1 - z0 + 1 < td && ok(x0, z0 - 1, x1, z0 - 1)) { z0--; go = true }
      }
    }
    const w = x1 - x0 + 1, d = z1 - z0 + 1
    add(w * d === 1 ? rng.pick(['closet', 'shaftroom', 'washroom']) : rng.weighted(table), x0, z0, w, d)
  }

  // 4. doors: spanning tree over adjacency, plus a few loops
  const par = L.rooms.map((_, i) => i), find = i => par[i] === i ? i : (par[i] = find(par[i]))
  const cand = []
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const a = L.grid[at(x, z)]; if (a < 0) continue
    for (const [dx, dz] of [[1, 0], [0, 1]]) {
      if (x + dx >= N || z + dz >= N) continue
      const b = L.grid[at(x + dx, z + dz)]; if (b < 0 || a === b) continue
      const ca = L.rooms[a].type === 'corridor', cb = L.rooms[b].type === 'corridor'
      cand.push([a, b, x, z, x + dx, z + dz, ca && cb, rng.f() + (ca || cb ? 0 : 1)])
    }
  }
  cand.sort((p, q) => (q[6] - p[6]) || p[7] - q[7])
  for (const [a, b, ax, az, bx, bz, both] of cand) {
    const fa = find(a), fb = find(b)
    if (fa === fb && !both && !rng.chance(.05)) continue
    par[fa] = fb
    const lad = L.rooms[a].type === 'ladder' || L.rooms[b].type === 'ladder'
    door(ax, az, bx, bz, both ? 'open' : lad ? 'open1' : rng.weighted({ door: 7, open1: 2, stuck: 1.6 }))
  }
  for (const e of ends) if (e[2] !== null) door(e[0], e[1], e[2], e[3], 'gate')
  return L
}

const fd = Math.floor
export function roomAt(cx, cy, cz) {
  const L = layout(fd(cx / SECT), cy, fd(cz / SECT))
  if (!L.rooms.length) return null
  const i = L.grid[(cz - L.sz * SECT) * SECT + (cx - L.sx * SECT)]
  if (i >= 0) return L.rooms[i]
  if (i === -2) return roomAt(cx, cy - 1, cz)
  return null
}
export function roomById(id) { const [a, b, c, i] = id.split(',').map(Number); return layout(a, b, c).rooms[i] }
// All doors touching a room (including ones listed by neighbouring sectors), deduplicated by key.
export function doorsOf(room) {
  if (room._doors) return room._doors
  const out = new Map(), sx = fd(room.cx / SECT), sz = fd(room.cz / SECT)
  const inside = c => c[0] >= room.cx && c[0] < room.cx + room.w && c[2] >= room.cz && c[2] < room.cz + room.d && c[1] === room.cy
  for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]])
    for (const d of layout(sx + dx, room.cy, sz + dz).doors) if (inside(d.a) || inside(d.b)) if (!out.has(d.key)) out.set(d.key, d)
  return room._doors = [...out.values()]
}
export function startRoom() { // begin in quarters on a bridge deck, close to the Hollow
  const L = layout(0, 25, VOID_Z)
  return L.rooms.find(r => r.type === 'quarters' && r.w * r.d >= 2) || L.rooms.find(r => r.w * r.d >= 4 && r.h === 1 && r.type !== 'corridor')
}
