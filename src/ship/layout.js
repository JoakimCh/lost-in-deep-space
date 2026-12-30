// Ship topology: sector -> rooms, corridors, ladders, doors. No geometry here.
import { OPT, hash, hashf, Rng, SECT, DECKS, SX, VOID_Z, HULL_Z, secX, secZ } from './core.js'
import { starts, startAt, districtOf, isStation, nestAt, floodAt, liftAt, padAt, programsFor, SIZE, isTown, giantAt, ductAt, airDrop, airBig, weaverAt } from './plan.js'
import { DEPTH, ROOMY } from './odd.js'
import { P as SHIP, sectionAt, roomIn } from './sections.js'

export const inVoid = sz => !SHIP && sz >= -VOID_Z && sz < VOID_Z
export const sectorExists = (sx, sy, sz) => SHIP ? !!sectionAt(sx, sy, sz) :
  sy >= 0 && sy < DECKS && Math.abs(sx) <= SX && sz >= -HULL_Z - 1 && sz <= HULL_Z
export const isBridge = (sx, sy) => !SHIP && ((sx % 8) + 8) % 8 === 0 && sy % 10 === 5
export const BRIDGE_CX = 5

export const MAIN = 5 // every deck has a main street along the ship at z cell 5, crossed by streets at x cell 5

// Ladder between deck sy and sy+1 (or null). Always at the crossroads, so there is one place to look.
// Some run through 8 decks as one deep shaft.
function ladder(sx, sy, sz) {
  if (inVoid(sz) || !sectorExists(sx, sy, sz) || !sectorExists(sx, sy + 1, sz)) return null
  if (hashf(sx, sy >> 3, sz, 21) < .4 && (sy & 7) !== 7) return { x: 4, z: 4 }
  if (hashf(sx, sy, sz, 23) > .7 && !(sx === 0 && sz === VOID_Z) && !startAt(sx, sy, sz)) return null
  return sy & 1 ? { x: 4, z: 6 } : { x: 6, z: 4 }
}
// What each part of the ship was proud enough of to give two decks.
const HALLS = { habitat: ['mess', 'mess', 'library', 'garden', 'drift', 'pool', 'planetarium'], farm: ['garden', 'garden', 'mess'], medical: ['garden', 'pool'], science: ['datahall', 'datahall', 'library', 'reactor', 'garden', 'drift', 'planetarium'], command: ['datahall', 'library', 'mess'], engineering: ['reactor', 'machinehall', 'machinehall'], cargo: ['hold', 'hold', 'machinehall'] }
// Two-deck hall whose lower deck is even, in one of the four blocks between the streets.
function hall(sx, sy, sz) {
  if (sy & 1 || inVoid(sz) || !sectorExists(sx, sy + 1, sz) || hashf(sx, sy, sz, 31) > (isTown(sx, sy, sz) ? .92 : .42)) return null
  const r = new Rng(hash(sx, sy, sz, 32)), east = r.chance(.6), south = r.chance(.6)
  if (east && south && liftAt(sx, sz)) return null
  const w = east ? r.i(3, 5) : r.i(3, 4), d = south ? r.i(3, 4) : 3
  return { x: east ? 7 : 4 - w, z: south ? 6 : 2, w, d, seed: hash(sx, sy, sz, 33) }
}
// Which cell along a shared sector edge has the corridor crossing (or -1). axis 0: +x edge, 1: +z edge.
function edge(sx, sy, sz, axis) {
  const nx = sx + (axis === 0), nz = sz + (axis === 1)
  if (!sectorExists(sx, sy, sz) || !sectorExists(nx, sy, nz) || inVoid(sz) || inVoid(nz)) return -1
  if (axis && ductAt(sx, sy, sz)) return -1 // an air tunnel runs there
  if (hashf(sx, sy, sz, 41 + axis) > (axis ? .88 : .95)) return -1
  return axis === 0 || hashf(sx, sy, sz, 45) < .55 ? MAIN : 2 + hash(sx, sy, sz, 43 + axis) % 8
}

const cache = new Map()
let last = null // the same section is asked for again and again: no need to spell out its name each time
const NONE = { rooms: [], doors: [], panes: [] }
export function layout(sx, sy, sz) {
  if (SHIP) return sectionAt(sx, sy, sz) || NONE
  if (last && last.sx === sx && last.sy === sy && last.sz === sz) return last
  const key = sx + ',' + sy + ',' + sz
  let L = cache.get(key)
  if (L) { cache.delete(key); cache.set(key, L); return last = L }
  if (cache.size > 400) cache.delete(cache.keys().next().value)
  cache.set(key, L = makeLayout(sx, sy, sz))
  return last = L
}

// Sections planned ahead in a worker are handed over here, so walking up to one costs nothing.
export const planned = key => !!SHIP || cache.has(key)
export function adopt(L) { const key = L.sx + ',' + L.sy + ',' + L.sz; if (!cache.has(key)) cache.set(key, L) }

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
  const tramDoor = (list, x, a, b) => { const d = door(x, a, x, b, 'gate'); d.tram = 1; list.push(d) }
  if (inVoid(sz)) {
    const S = sz === VOID_Z - 1 ? 1 : sz === -VOID_Z ? -1 : 0; if (S && isStation(sx, sy, sz + S)) { const q = add('tram', 4, S > 0 ? N - 1 : 0, 5, 1, { seed: 777, open: S > 0 ? 'z0' : 'z1' }); tramDoor(q.doors, 6, S > 0 ? N - 1 : 0, S > 0 ? N : -1) }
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
  const G = giantAt(sx, sy, sz), H = G ? null : hall(sx, sy & ~1, sz)
  if (G) { // a hall four decks high: the upper ones only leave the space
    if (G.at) { for (let b = 0; b < G.d; b++) for (let a = 0; a < G.w; a++) L.grid[at(G.x + a, G.z + b)] = -2 } else L.giant = add(G.type, G.x, G.z, G.w, G.d, { h: 4, seed: G.seed, giant: 1, open: sz > 0 ? 'z1' : 'z0', space: true })
  }
  if (H) {
    if (sy & 1) { // upper half belongs to the hall below
      for (let b = 0; b < H.d; b++) for (let a = 0; a < H.w; a++) L.grid[at(H.x + a, H.z + b)] = -2
    } else { let t = new Rng(H.seed).pick(isTown(sx, sy, sz) ? ['cinema', 'mall', 'mall', 'pool', 'planetarium'] : HALLS[districtOf(sx, sy, sz)] || ['garden']); if ((t === 'drift' || t === 'pool' || t === 'planetarium') && (floodAt(sx, sy, sz) || nestAt(sx, sy, sz))) t = 'mess'; add(t, H.x, H.z, H.w, H.d, { h: 2 }) }
  }
  const lift = liftAt(sx, sz) ? add('lift', 6, 6, 2, 2, { seed: hash(sx, sz, 777) }) : null
  const bridge = isBridge(sx, sy)
  const voidSide = sz === VOID_Z ? 0 : sz === -VOID_Z - 1 ? 1 : -1
  if (isStation(sx, sy, sz)) { const q = add('station', 4, voidSide ? N - 2 : 0, 5, 2); tramDoor(q.doors, 6, voidSide ? N - 1 : 0, voidSide ? N : -1) } // the platform lies against the Hollow, the car hangs outside in its tube
  else if (voidSide >= 0 && (bridge || rng.chance(.7))) {
    const x = 4, z = voidSide ? N - 2 : 0
    const r = add('overlook', x, z, 4, 2, { open: voidSide ? 'z1' : 'z0', bridge })
    if (bridge) r.doors.push(door(BRIDGE_CX, voidSide ? N - 1 : 0, BRIDGE_CX, voidSide ? N : -1, 'door'))
  }
  const hullSide = sz === HULL_Z ? 1 : sz === -HULL_Z - 1 ? 0 : -1
  if (hullSide >= 0 && !G && rng.chance(.7)) { const long = rng.chance(.35) // a viewport, or a promenade along the hull
    add('observation', long ? 2 : 4, hullSide ? N - 2 : 0, long ? 8 : 3, 2, { open: hullSide ? 'z1' : 'z0', space: true }) }

  const air = ductAt(sx, sy, sz); if (air) { // the last row belongs to the air
    const R = N - 1, big = airBig(air, sy, sz) ? 1 : 0, wv = weaverAt(air, sy, sz), web = wv === null ? 0 : Math.max(0, 1 - .4 * Math.abs(sx - wv)); L.air = []; const rise = airDrop(air, sy) === sx, fall = airDrop(air, sy - 1) === sx; if (rise || fall) { L.air.push(add('duct', 0, R, 4, 1, { along: 'x', big, web, lair: web === 1 }), add('ladder', 4, R, 1, 1, { up: +rise, down: +fall, air: 1, big }), add('duct', 5, R, 3, 1, { along: 'x', big, web })) } else L.air.push(add('duct', 0, R, 4, 1, { along: 'x', big, web, lair: web === 1 }), add('duct', 4, R, 4, 1, { along: 'x', big, web })); L.air.push(add('duct', 8, R, 4, 1, { along: 'x', big, web }))
    if ((sx - air.lo + (sy & 1)) % 2 === 0) { const ar = new Rng(hash(sx, sy, sz, 193)), S = [0, 1, 2, 6, 7, 8, 9].filter(x => [0, 1, 2].every(a => [9, 10].every(z => L.grid[at(x + a, z)] === -1))); if (S.length) L.fan = add('fanroom', ar.pick(S), 9, 3, 2, { web }) }
  }

  // 2. corridors: random-cost shortest paths from every sector edge to a hub
  const cost = new Float32Array(N * N); for (let i = 0; i < cost.length; i++) cost[i] = 1 + rng.f() * 2.2
  for (let i = 0; i < N; i++) { cost[MAIN * N + i] = .15; cost[i * N + MAIN] = .3 } // streets are the easy way through; everything else wanders
  const ends = []
  const eW = edge(sx - 1, sy, sz, 0), eE = edge(sx, sy, sz, 0), eN = edge(sx, sy, sz - 1, 1), eS = edge(sx, sy, sz, 1)
  if (eW >= 0) ends.push([0, eW, -1, eW]); if (eE >= 0) ends.push([N - 1, eE, N, eE])
  if (eN >= 0) ends.push([eN, 0, eN, -1]); if (eS >= 0) ends.push([eS, N - 1, eS, N])
  const corr = new Uint8Array(N * N), free = (x, z) => x >= 0 && z >= 0 && x < N && z < N && L.grid[at(x, z)] === -1
  let hub = free(MAIN, MAIN) ? [MAIN, MAIN] : null
  for (let t = 0; t < 60 && !hub; t++) { const x = rng.i(3, 8), z = rng.i(3, 8); if (free(x, z)) hub = [x, z] }
  if (!hub) for (let i = 0; i < N * N && !hub; i++) if (L.grid[i] === -1) hub = [i % N, i / N | 0]
  corr[at(...hub)] = 1
  if (!ends.length) ends.push([hub[0], free(hub[0], hub[1] + 1) ? hub[1] + 1 : hub[1], null])
  if (voidSide >= 0 && L.rooms.some(r => r.type === 'overlook' || r.type === 'station')) ends.push([MAIN, voidSide ? N - 3 : 2, null]) // always a street to the view
  if (hullSide >= 0 && L.rooms.some(r => r.type === 'observation')) ends.push([MAIN, hullSide ? N - 3 : 2, null])
  if (lift) ends.push([6, MAIN, null]); if (L.giant) ends.push([MAIN, sz > 0 ? 6 : 4, null])
  for (let i = rng.i(1, 3); i--;) { // back alleys
    const x = rng.i(0, 11), z = rng.i(0, 11); if (free(x, z)) ends.push([x, z, null])
  }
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
    add('corridor', x, z, w, d, { along: w >= d ? 'x' : 'z', main: (d === 1 && w > 2 && z === MAIN) || (w === 1 && d > 2 && x === MAIN) })
  }

  // 3. four blocks between the streets, each with a program of rooms that belong together
  const near = (x, z) => corr[at(x, z)] === 1, prog = programsFor(sx, sy, sz, rng)
  prog.forEach((pg, b) => {
    const X0 = b & 1 ? MAIN + 1 : 0, X1 = b & 1 ? N : MAIN, Z0 = b & 2 ? MAIN + 1 : 0, Z1 = b & 2 ? N : MAIN
    const fits = (x, z, w, d) => { if (x < X0 || z < Z0 || x + w > X1 || z + d > Z1) return false; for (let q = z; q < z + d; q++) for (let p = x; p < x + w; p++) if (!free(p, q)) return false; return true }
    const street = (x, z, w, d) => { let n = 0; for (let p = x; p < x + w; p++) { if (z > 0 && near(p, z - 1)) n++; if (z + d < N && near(p, z + d)) n++ } for (let q = z; q < z + d; q++) { if (x > 0 && near(x - 1, q)) n++; if (x + w < N && near(x + w, q)) n++ } return n }
    const beside = (x, z, w, d, t) => { const is = (p, q) => p >= 0 && q >= 0 && p < N && q < N && L.rooms[L.grid[at(p, q)]]?.type === t; for (let p = x; p < x + w; p++) if (is(p, z - 1) || is(p, z + d)) return 1; for (let q = z; q < z + d; q++) if (is(x - 1, q) || is(x + w, q)) return 1; return 0 }
    for (const [type, w0, d0] of pg.need) { const kin = type === 'freezer' && L.rooms.some(q => q.type === 'kitchen') // biggest first, on a street if there is room, tucked into a corner
      let best = null, bs = -1; for (const [w, d] of [[w0, d0], [d0, w0], [w0, d0 - 1], [d0 - 1, w0], [w0 - 1, d0], [d0, w0 - 1]]) { if (w < 1 || d < 1) continue; for (let z = Z0; z < Z1; z++) for (let x = X0; x < X1; x++) if (fits(x, z, w, d) && (!kin || beside(x, z, w, d, 'kitchen'))) { const s = w * d * 2 + (street(x, z, w, d) ? type === 'freezer' ? 0 : 3 : 0) + (type === 'freezer' || type === 'kitchen' ? beside(x, z, w, d, type === 'freezer' ? 'kitchen' : 'mess') * 4 : 0) + (fits(x - 1, z, 1, d) ? 0 : 1) + (fits(x, z - 1, w, 1) ? 0 : 1) + rng.f(); if (s > bs) { bs = s; best = [x, z, w, d] } } }
      if (best) add(type, ...best)
    }
    for (let z = Z0; z < Z1; z++) for (let x = X0; x < X1; x++) if (free(x, z)) {
      const type = rng.weighted(pg.fill), S = SIZE[type] || [2, 3, 1, 2]; let w = rng.i(S[0], S[1]), d = rng.i(S[2], S[3]); if (rng.chance(.5)) [w, d] = [d, w]
      let a = 1, c = 1; while (a < w && fits(x, z, a + 1, 1)) a++; while (c < d && fits(x, z, a, c + 1)) c++
      add(a * c === 1 ? rng.pick(['closet', 'shaftroom', 'washroom', 'closet']) : type, x, z, a, c)
    }
  })
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) if (free(x, z)) { let w = 1; while (w < 3 && free(x + w, z)) w++; add(w > 1 ? 'storage' : 'closet', x, z, w, 1) } // what is left along unbuilt streets
  if (nestAt(sx, sy, sz)) { const q = L.rooms.filter(r => !['corridor', 'ladder', 'station', 'overlook', 'observation', 'lift', 'duct', 'fanroom'].includes(r.type) && !r.giant).sort((a, b) => b.w * b.d - a.w * a.d)[0]; if (q) { q.nest = 1; L.nest = q.i } }

  if (hullSide >= 0) { // a lock to the outside: any airlock that lies against the hull, and now and then another small room there turns out to be one
    const E = L.rooms.filter(q => q.h === 1 && !q.open && !q.nest && (hullSide ? q.lz + q.d === N : q.lz === 0)), S = E.filter(q => q.type === 'suitroom'); let q = S[0]
    if (!q && !floodAt(sx, sy, sz) && hashf(sx, sy, sz, 346) < .3) { q = E.filter(q => ['storage', 'workshop', 'utility', 'office', 'lab', 'laundry'].includes(q.type) && q.w * q.d >= 4 && q.w * q.d <= 9 && Math.min(q.w, q.d) > 1).sort((a, b) => a.w * a.d - b.w * b.d)[0]; if (q) q.type = 'suitroom' }
    if (q) q.lock = hullSide ? 'z1' : 'z0'
  }
  if (hullSide >= 0) for (const q of L.rooms) if (q.h === 1 && !q.open && !q.lock && !NOPORT.includes(q.type) && (hullSide ? q.lz + q.d === N : q.lz === 0) && hashf(q.seed, 150) < .6) { q.open = hullSide ? 'z1' : 'z0'; q.space = true; q.port = hashf(q.seed, 152) < .3 ? 2 : 1 }
  if (padAt(sx, sy, sz)) { // whatever room was here, they gave it up for this
    const c = L.rooms.filter(r => r.h === 1 && r.w > 1 && r.d > 1 && !['corridor', 'ladder', 'station', 'overlook', 'observation', 'suitroom', 'cryo', 'lift', 'duct', 'fanroom'].includes(r.type)).sort((a, b) => Math.abs(a.w * a.d - 6) - Math.abs(b.w * b.d - 6))[0]; if (c) { c.type = 'pad'; L.pad = c.i }
  }
  if (floodAt(sx, sy, sz)) { // something has to be able to get the water out again
    const rank = ['utility', 'workshop', 'engine', 'storage', 'server', 'hydro', 'laundry', 'washroom', 'office', 'quarters', 'closet'], q = L.rooms.filter(r => r.h === 1 && rank.includes(r.type)).sort((a, b) => rank.indexOf(a.type) - rank.indexOf(b.type) || b.w * b.d - a.w * a.d)[0]; if (q) q.pump = 1; L.flood = 1
  }
  if (startAt(sx, sy, sz)) { const q = L.rooms.find(r => r.type === 'cryo'); if (q) q.kept = q.start = 1 }

  // 4. doors: spanning tree over adjacency, plus a few loops
  const par = L.rooms.map((_, i) => i), find = i => par[i] === i ? i : (par[i] = find(par[i]))
  const cand = [], edges = [], pair = (p, q) => p === 'kitchen' && (q === 'freezer' || q === 'mess') || q === 'kitchen' && (p === 'freezer' || p === 'mess') // what is carried between them goes straight through
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const a = L.grid[at(x, z)]; if (a < 0) continue
    for (const [dx, dz] of [[1, 0], [0, 1]]) {
      if (x + dx >= N || z + dz >= N) continue
      const b = L.grid[at(x + dx, z + dz)]; if (b < 0 || a === b || air && z + dz === N - 1) continue
      edges.push([a, b, x, z, x + dx, z + dz])
    }
  }
  const may = ([a, b, ax, az, bx, bz]) => { const p = L.rooms[a], q = L.rooms[b]; return !((p.type === 'station' || q.type === 'station') && p.type !== 'corridor' && q.type !== 'corridor') && !((p === lift || q === lift) && !(ax === 6 && az === MAIN && bz === MAIN + 1)) }
  // Rooms walled in behind a closet or a shaft: that becomes a short passage, so nobody lives behind the brooms
  for (let k = 0; k < 9; k++) {
    const by = L.rooms.map(() => []), S = new Set(L.rooms.filter(q => q.type === 'corridor').map(q => q.i)), Q = [...S]; for (const e of edges) if (may(e)) { by[e[0]].push(e[1]); by[e[1]].push(e[0]) }
    while (Q.length) for (const o of by[Q.pop()]) if (!S.has(o)) { S.add(o); if (!ENDS.includes(L.rooms[o].type)) Q.push(o) }
    let best = null, n = 0; for (const p of L.rooms) if ((p.type === 'closet' || p.type === 'shaftroom') && p.h === 1 && !p.nest && !p.pump && !p.open && !p.lock && by[p.i].some(o => L.rooms[o].type === 'corridor')) { const m = new Set(by[p.i].filter(o => !S.has(o))).size; if (m > n) { n = m; best = p } }
    if (!best) break; best.type = 'corridor'; best.along = best.w >= best.d ? 'x' : 'z'; best.main = false
  }
  // A freezer has one door, to its kitchen. Where there is none beside it, or somebody could only get home through the cold, it is a store room instead
  for (const f of L.rooms) if (f.type === 'freezer') {
    const from = i => { const S = new Set([i]), Q = [i]; while (Q.length) { const c = Q.pop(); for (const e of edges) if (e[0] !== f.i && e[1] !== f.i && (e[0] === c || e[1] === c) && may(e)) { const o = e[0] === c ? e[1] : e[0]; if (!S.has(o)) { S.add(o); Q.push(o) } } } return S }
    const E = edges.filter(e => (e[0] === f.i || e[1] === f.i) && may(e)).map(e => e[0] === f.i ? e[1] : e[0]), k = E.find(o => L.rooms[o].type === 'kitchen'), S = k !== undefined && from(k); if (!S || E.some(o => !S.has(o))) f.type = 'storage'
  }
  for (const e of edges) { const p = L.rooms[e[0]].type, q = L.rooms[e[1]].type, ca = p === 'corridor', cb = q === 'corridor'
    cand.push([...e, ca && cb, rng.f() + (ca || cb ? 0 : ENDS.includes(p) || ENDS.includes(q) ? 2 : 1) - (pair(p, q) ? 3 : 0)]) }
  cand.sort((p, q) => (q[6] - p[6]) || p[7] - q[7])
  for (const [a, b, ax, az, bx, bz, both] of cand) {
    const fa = find(a), fb = find(b)
    const p = L.rooms[a].type, q = L.rooms[b].type, cold = p === 'freezer' || q === 'freezer', end = !both && p !== 'corridor' && q !== 'corridor' && (ENDS.includes(p) || ENDS.includes(q))
    if (!may([a, b, ax, az, bx, bz]) || cold && (p !== 'kitchen' && q !== 'kitchen' || fa === fb)) continue
    if (fa === fb && !both && (!rng.chance(.05) || end)) continue
    par[fa] = fb
    const lad = L.rooms[a].type === 'ladder' || L.rooms[b].type === 'ladder'
    door(ax, az, bx, bz, both || L.rooms[a].type === 'station' || L.rooms[b].type === 'station' || L.rooms[a].giant && L.rooms[b].type === 'corridor' || L.rooms[b].giant && L.rooms[a].type === 'corridor' ? 'open' : lift && (L.rooms[b] === lift) || cold ? 'door' : lad ? 'open1' : rng.weighted({ door: 7, open1: 2, stuck: 1.6 }))
  }
  if (!L.flood && OPT.odd) oddities(L, new Rng(hash(sx, sy, sz, 83)), door)
  secrets(L, new Rng(hash(sx, sy, sz, 81)), door) // own stream: adding these must not move any walls
  pages(L, new Rng(hash(sx, sy, sz, 85)))
  if (air) airDoors(L, air, new Rng(hash(sx, sy, sz, 194)), door)
  for (const e of ends) if (e[2] !== null) door(e[0], e[1], e[2], e[3], 'gate').lock = floodAt(sx, sy, sz) || floodAt(sx + (e[2] >= N) - (e[2] < 0), sy, sz + (e[3] >= N) - (e[3] < 0)) // watertight below
  if (!L.flood) windows(L, new Rng(hash(sx, sy, sz, 224)))
  return L
}

// Ways along, into and out of the tunnel: fans across it, the big one in the fan room, and crawl hatches from one to three ordinary rooms.
function airDoors(L, air, r, door) {
  const N = SECT, R = N - 1, big = L.air[0].big, g = (x, z) => L.rooms[L.grid[z * N + x]], fan = (...a) => { const d = door(...a, 'fan'); d.dead = r.chance(.3) ? 1 : 0; d.big = big }
  for (let x = 0; x < N - 1; x++) if (g(x, R) !== g(x + 1, R)) x === 7 && (L.sx - air.lo + L.sy) % 2 ? fan(x, R, x + 1, R) : door(x, R, x + 1, R, 'duct').big = big
  if (L.sx < air.hi) door(R, R, N, R, 'duct').big = big; const used = new Set(['ladder'])
  if (L.fan) { const x = L.fan.lx + 1; if (g(x, R).type === 'duct') { fan(x, R - 1, x, R); used.add(x - 1); used.add(x); used.add(x + 1) } else { const q = [x - 1, x + 1].find(q => g(q, R).type === 'duct'); door(q, R - 1, q, R, 'vent'); used.add(q) } }
  // Now and then a room that has no other way in: it gives up its door. The white room (core() in odd.js)
  if (hashf(L.sx, L.sy, L.sz, 205) < .34) for (let x = 0; x < N; x++) { const q = g(x, R - 1); if (used.has(x) || g(x, R).type !== 'duct' || !q || q === L.fan || q.h > 1 || q.w * q.d < 2 || q.w * q.d > 9 || q.odd || q.den || q.nest || q.sealed || q.pump || q.kept || q.page >= 0 || q.port || q.open || ['pad', 'cryo', 'armory', 'kitchen', 'freezer', 'mess'].includes(q.type) || NOHATCH.includes(q.type)) continue
    const D = L.doors.filter(d => [d.a, d.b].some(c => g(c[0] - L.sx * N, c[2] - L.sz * N) === q)); if (D.length !== 1 || D[0].kind === 'dead') continue; L.doors.splice(L.doors.indexOf(D[0]), 1); q.type = 'core'; q.odd = 3; L.core = q.i; door(x, R - 1, x, R, 'vent'); for (let i = q.lx; i < q.lx + q.w; i++) used.add(i); break }
  const S = r.shuffle(Array.from({ length: N }, (_, x) => x).filter(x => { const q = g(x, R - 1); return !used.has(x) && g(x, R).type === 'duct' && q && q !== L.fan && q.h === 1 && !q.odd && !q.den && !q.nest && !NOHATCH.includes(q.type) })).sort((a, b) => (g(b, R - 1).sealed || 0) - (g(a, R - 1).sealed || 0)), seen = new Set()
  for (const x of S) { const q = g(x, R - 1); if (seen.size >= (L.fan ? 2 : 3) || seen.has(q)) continue; seen.add(q); door(x, R - 1, x, R, 'vent') }
}

// A room or two that nobody planned. Dead ends are taken over: one is a plant room with a hatch behind the pipes, and each hatch leads on to
// something stranger. Now and then an odd room simply sits behind an ordinary door.
function oddities(L, r, door) {
  const N = SECT, g = (x, z) => x < 0 || z < 0 || x >= N || z >= N ? undefined : L.rooms[L.grid[z * N + x]], at = c => g(c[0] - L.sx * N, c[2] - L.sz * N), of = q => L.doors.filter(d => at(d.a) === q || at(d.b) === q)
  const fine = q => q && q.h === 1 && q.w * q.d > 1 && !q.odd && !q.nest && !q.pump && !q.kept && !['pad', 'cryo', 'armory', 'kitchen', 'freezer', 'mess'].includes(q.type) && !NOHATCH.includes(q.type), leaf = r.shuffle(L.rooms.filter(q => fine(q) && of(q).length === 1)), used = new Set()
  const become = (q, n) => { const T = DEPTH[n].filter(t => !used.has(t) && (!ROOMY.includes(t) || q.w > 1 && q.d > 1)); q.type = r.pick(T.length ? T : ['quiet']); used.add(q.type); q.odd = n + 1 }
  const beside = q => { const out = []; for (let z = q.lz; z < q.lz + q.d; z++) for (let x = q.lx; x < q.lx + q.w; x++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = g(x + a, z + b); if (p !== q && leaf.includes(p) && fine(p)) out.push([x, z, x + a, z + b, p]) } return out }
  if (r.chance(Math.min(1, .6 * OPT.odd))) for (const q of leaf) {
    const S = beside(q); if (!S.length) continue; let n = 1, p = q; q.type = 'valves'; q.odd = 1
    for (let S2 = S; S2.length && n < 3; S2 = beside(p)) { const [x, z, a, b, m] = r.pick(S2); if (n > 1 && r.chance(.35)) break; L.doors.splice(L.doors.indexOf(of(m)[0]), 1); door(x, z, a, b, 'vent'); become(m, n++); p = m } break
  }
  if (r.chance(Math.min(1, .35 * OPT.odd))) { const q = leaf.find(fine); if (q) become(q, 0) }
}
// One person's five pages: cabin, work, meals, company, and a corner to be alone in. See game/lives.js.
const PAGES = [['quarters'], ['workshop', 'office', 'lab', 'utility', 'control', 'medbay', 'hydro', 'server', 'laundry', 'storage'], ['galley', 'mess', 'kitchen', 'diner', 'washroom'], ['lounge', 'library', 'school', 'gym', 'chapel', 'garden', 'mall', 'cinema', 'station', 'pool', 'aquarium', 'planetarium'], ['closet', 'shaftroom', 'overlook', 'observation', 'storage', 'office']]
function pages(L, r) {
  if (L.flood || L.nest !== undefined || !startAt(L.sx, L.sy, L.sz) && !r.chance(.3)) return
  const left = L.rooms.filter(q => !q.odd && !q.den && !q.sealed && !q.pump && !q.start && !['corridor', 'ladder', 'lift', 'pad', 'bridge', 'tram', 'freezer', 'duct', 'fanroom'].includes(q.type)); if (left.length < 9) return; r.shuffle(left)
  PAGES.forEach((T, i) => { const q = left.find(q => T.includes(q.type)) || left[0]; q.page = i; left.splice(left.indexOf(q), 1) })
}
// Doors that lost power with something still behind them, crawl hatches between rooms, and now and then a hideout.
const NOPORT = ['ladder', 'station', 'tram', 'lift', 'armory', 'brig', 'freezer', 'closet', 'shaftroom', 'cryo']
const SEALED = ['storage', 'office', 'lab', 'medbay', 'workshop', 'control', 'server', 'library', 'galley', 'utility'], NOHATCH = ['freezer', 'duct', 'fanroom', 'corridor', 'ladder', 'station', 'overlook', 'observation', 'suitroom', 'bridge', 'lift', 'tram']
// Windows between a corridor and a room beside it. Kept apart from the doors, because nothing can walk through one
const GLAZED = { lab: .6, medbay: .55, server: .6, workshop: .5, control: .55, office: .35, school: .5, library: .35, gym: .4, laundry: .35, hydro: .55, aquarium: .8, kitchen: .4, galley: .25, lounge: .25, mess: .5, diner: .7, engine: .5, storage: .15, utility: .2, reactor: .7, pool: .6, datahall: .6, machinehall: .5 }
function windows(L, r) {
  const N = SECT, g = (x, z) => x < 0 || z < 0 || x >= N || z >= N ? undefined : L.rooms[L.grid[z * N + x]], shut = new Set(L.doors.map(d => d.key)), by = new Map(); L.panes = []
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) for (const [a, b] of [[1, 0], [0, 1]]) { const p = g(x, z), q = g(x + a, z + b); if (!p || !q || p === q) continue; const c = p.type === 'corridor' ? p : q.type === 'corridor' ? q : null, m = c === p ? q : p, k = `${L.sx * N + x},${L.sy},${L.sz * N + z},${a ? 'x' : 'z'}`; if (!c || c.h > 1 || !GLAZED[m.type] || m.odd || m.den || m.nest || m.pump || m.kept || m.start || shut.has(k)) continue; by.set(m, [...(by.get(m) || []), { a: [L.sx * N + x, L.sy, L.sz * N + z], b: [L.sx * N + x + a, L.sy, L.sz * N + z + b], kind: 'pane', key: k + 'w' }]) }
  for (const [m, C] of by) { if (!r.chance(m.sealed ? .8 : GLAZED[m.type]) || L.panes.length > 9) continue; const n = Math.min(C.length, r.i(1, m.w * m.d > 5 ? 3 : 2)), s = r.i(0, C.length - n); L.panes.push(...C.slice(s, s + n)) }
}
export const panesOf = q => q._panes ||= (layout(secX(q.cx), q.cy, secZ(q.cz)).panes || []).filter(d => [d.a, d.b].some(c => c[0] >= q.cx && c[0] < q.cx + q.w && c[2] >= q.cz && c[2] < q.cz + q.d))
function secrets(L, r, door) {
  const N = SECT, g = (x, z) => x < 0 || z < 0 || x >= N || z >= N ? undefined : L.rooms[L.grid[z * N + x]], ends = d => [g(d.a[0] - L.sx * N, d.a[2] - L.sz * N), g(d.b[0] - L.sx * N, d.b[2] - L.sz * N)].filter(Boolean), by = new Map(); for (const d of L.doors) for (const q of ends(d)) by.set(q, [...(by.get(q) || []), d])
  const leaf = L.rooms.filter(q => by.get(q)?.length === 1 && !q.odd && !q.nest && !q.pump && q.h === 1); let n = 0
  for (const q of leaf) { const d = by.get(q)[0]; if (n < 2 && !L.flood && SEALED.includes(q.type) && ends(d).some(o => o.type === 'corridor') && r.chance(.22)) { d.kind = 'dead'; q.sealed = 1; n++ } }
  const small = leaf.filter(q => (q.type === 'closet' || q.type === 'shaftroom') && q.w * q.d === 1); if (small.length && L.nest === undefined && !L.flood && r.chance(.28 * OPT.dens)) { const q = r.pick(small); by.get(q)[0].kind = 'vent'; q.den = 1 }
  if (L.flood) return
  const pairs = new Map(), joined = new Set(L.doors.map(d => ends(d).map(q => q.i).sort((a, b) => a - b).join()))
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) for (const [a, b] of [[1, 0], [0, 1]]) { if (x + a >= N || z + b >= N) continue; const p = g(x, z), q = g(x + a, z + b); if (!p || !q || p === q || p.den || q.den || p.odd || q.odd || L.flood && (p.sealed || q.sealed) || p.h > 1 || q.h > 1 || NOHATCH.includes(p.type) || NOHATCH.includes(q.type)) continue; const k = [p.i, q.i].sort((a, b) => a - b).join(); if (!joined.has(k)) pairs.set(k, [...(pairs.get(k) || []), [x, z, x + a, z + b]]) }
  n = 0; for (const c of pairs.values()) if (n < 6 && r.chance(.17)) { door(...r.pick(c), 'vent'); n++ }
}
const ENDS = ['freezer', 'washroom', 'shower', 'closet', 'shaftroom', 'armory', 'brig', 'morgue'] // nobody walks through these to get somewhere else, if there is any other way
const fd = Math.floor
export function roomAt(cx, cy, cz) {
  if (SHIP) return roomIn(cx, cy, cz)
  const L = layout(secX(cx), cy, secZ(cz))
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
  const out = new Map(), sx = secX(room.cx), sz = secZ(room.cz)
  const inside = c => c[0] >= room.cx && c[0] < room.cx + room.w && c[2] >= room.cz && c[2] < room.cz + room.d && c[1] === room.cy
  for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]])
    for (const d of layout(sx + dx, room.cy, sz + dz).doors) if (inside(d.a) || inside(d.b)) if (!out.has(d.key)) out.set(d.key, d)
  return room._doors = [...out.values()]
}
export const startRoom = (n = 0) => layout(...starts()[n] || starts()[0]).rooms.find(r => r.start) // the suspension bay of this life
