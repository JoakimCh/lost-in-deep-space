// Paints one deck of the plan. The map page uses it, and the map and minimap in the game will too, so that no map can
// show another ship than the one he
// walks through. Units are metres: the caller scales and turns the canvas. Nothing here knows about screens or fingers.
import { TRAILS, sidesOf } from './trails.js'
import { ROOMS, ZONES } from './aboard.js'
import { CELL as C, OUT, VOID } from './planner.js'
import { DEEP, SLIM, LANE, NEXT } from './crawl.js'

export const INK = {
  way: '#5b6f69',
  wall: '#17120e',
  window: '#8fd3ea',
  pane: '#b9d8c4',
  fire: '#e2382a',
  sprinkler: '#a9c4d6',
  door: '#f3ede2',
  bulkhead: '#f08347',
  hatch: '#e86aa6',
  gallery: '#7fe0f5',
  climb: '#f3ede2',
  broken: '#ff5a3c',
  crawl: '#e0803f',
  across: 'rgba(224,128,63,.55)',
  robot: '#4fb3e0',
  crew: '#ffffff',
  bay: '#8ff0a4',
  kiosk: '#f2c53d',
  air: '#cfe3dc',
  loft: 'rgba(207,227,220,.8)',
  fan: '#f2c53d',
  vent: '#e86aa6',
  duct: '#cfe3dc'
}

const WAYS = new Set(['corridor', 'atrium', 'station', 'tram'])
const AIR = new Set(['duct', 'airwell'])
export const roomColour = r => WAYS.has(r.type) ? INK.way : AIR.has(r.type) ? INK.air : ZONES[r.zone].colour
const tables = new WeakMap()

const doorsOf = P => {
  let t = tables.get(P)
  if (!t) {
    tables.set(P, t = new Map(
      [...P.panes.map(q => [q, 'pane']), ...P.doors.map(q => [q, q.kind])].map((
        [q, kind]
      ) => [P.at(q.x, q.z, q.deck) * 2 + q.axis, kind])
    ) /* doors, and the windows between a room and a corridor */)
  }
  return t
}

// the windows in the hull (windows.js)
const glass = new WeakMap()

const panesOf = P => {
  let t = glass.get(P)
  if (!t) {
    glass.set(P, t = new Map(P.windows.flatMap(w =>
      Array.from({ length: w.cells }, (_, i) => {
        const e = (w.cells * C - w.across) / 2
        return [P.at(w.x + (w.side > 1 ? i : 0), w.z + (w.side > 1 ? 0 : i), w.deck) * 4 + w.side, [
          Math.max(0, e - i * C),
          Math.min(C, e + w.across - i * C)
        ]]
      })
    )))
  }
  return t
}

// area: [x0, z0, x1, z1] in cells. fill(room, cell): its colour. know(room): 0 he knows nothing of it, 1 its outline
// only, 2 all of it
export function paintDeck(g, P, deck, { area = [0, 0, P.L, P.W], fill = roomColour, know = () => 2 } = {}) {
  const doors = doorsOf(P)
  const panes = panesOf(P)
  const box = (x, z, w, h, c) => {
    g.fillStyle = c
    g.fillRect(x, z, w, h)
  }
  const [x0, z0, x1, z1] = [Math.max(0, area[0]), Math.max(0, area[1]), Math.min(P.L, area[2]), Math.min(P.W, area[3])]
  const each = f => {
    for (let z = z0; z < z1; z++) {
      for (let x = x0; x < x1; x++) {
        const c = P.own(x, z, deck)
        if (c >= 0 && know(P.rooms[c])) f(x, z, P.rooms[c], P.at(x, z, deck))
      }
    }
  }
  each((x, z, r, a) => {
    box(x * C, z * C, C + .15, C + .15, know(r) > 1 ? fill(r, a) : '#24312f')
    // open down to the deck below
    if (P.cell[a] === VOID) box(x * C, z * C, C, C, 'rgba(12,16,15,.55)')
  })
  // the thick wall of a corridor, open where a door or another corridor is
  const thick = (x, z, k, deep) => {
    const u = NEXT[k][0]
    const t = doors.get(P.at(x - (k === 0), z - (k === 2), deck) * 2 + (k >> 1))
    const half = t === 'arch' ? (C - DEEP) / 2 : t && t !== 'pane' ? .75 : 0
    const X = x * C
    const Z = z * C
    const o = k & 1 ? C - deep : 0
    for (const [p, q] of half ? [[0, C / 2 - half], [C / 2 + half, C]] : [[0, C]]) {
      u ? box(X + o, Z + p, deep, q - p, INK.wall) : box(X + p, Z + o, q - p, deep, INK.wall)
    }
  }
  each((x, z, r, a) => {
    if (P.service[a] >= 0) {
      thick(x, z, P.service[a], DEEP)
    } else if (r.lane) {
      NEXT.forEach(([u, v], k) => {
        if (P.rooms[P.own(x + u, z + v, deck)]?.type !== 'corridor') thick(x, z, k, SLIM)
      })
    }
  })
  each((x, z, r, a) =>
    NEXT.forEach(([u, v], k) => {
      // a wall between two known rooms is drawn once
      const c = P.own(x + u, z + v, deck)
      if (c === r.id || c >= 0 && k & 1 && know(P.rooms[c])) return
      const X = x * C + (k === 1 ? C : 0)
      const Z = z * C + (k === 3 ? C : 0)
      const line = (p, q, w, c) => u ? box(X - w / 2, Z + p, w, q - p, c) : box(X + p, Z - w / 2, q - p, w, c)
      const t = c >= 0 ? doors.get(P.at(x - (k === 0), z - (k === 2), deck) * 2 + (k >> 1)) : null
      // a corridor that goes on
      if (t === 'arch' && WAYS.has(r.type) && WAYS.has(P.rooms[c].type)) return
      line(-.2, C + .2, .4, INK.wall)
      if (c === OUT && panes.has(P.at(x, z, deck) * 4 + k)) {
        line(...panes.get(P.at(x, z, deck) * 4 + k), .55, INK.window)
      }
      if (!t) return
      if (t === 'arch' || t === 'gallery') {
        line(.6, C - .6, .5, t === 'gallery' ? INK.gallery : INK.way)
      } else if (t === 'pane') {
        line(C / 2 - 1.25, C / 2 + 1.25, .45, INK.pane)
      } else {
        line(C / 2 - .7, C / 2 + .7, .75, INK[t])
      }
    })
  )
  each((x, z, r) => { // lifts, stairs and ladders
    const s = r.shaft === undefined ? null : P.shafts[r.shaft]
    if (!s || know(r) < 2 || x !== r.x || z !== r.z) return
    const X = (r.x + r.w / 2) * C
    const Z = (r.z + r.h / 2) * C
    g.fillStyle = INK.climb
    if (s.type === 'lift') {
      box(X - 1.6, Z - 1.6, 3.2, 3.2, INK.wall)
      if (Math.abs(s.car - deck) < .5) {
        box(X - 1.2, Z - 1.2, 2.4, 2.4, s.stuck ? INK.broken : INK.climb)
      }
    } else {
      for (let e = 0, long = s.type === 'stairs' ? 5 : 1.6; e <= 5; e++) {
        box(X - .6, Z - long / 2 + long * e / 5 - .12, 1.2, .24, INK.climb)
      }
    }
    if (s.stuck || s.blocked.includes(deck) || s.blocked.includes(deck - 1)) {
      g.strokeStyle = INK.broken
      g.lineWidth = .6
      g.beginPath()
      g.moveTo(X - 1.5, Z - 1.5)
      g.lineTo(X + 1.5, Z + 1.5)
      g.moveTo(X + 1.5, Z - 1.5)
      g.lineTo(X - 1.5, Z + 1.5)
      g.stroke()
    }
  })
  each((x, z, r) => {
    if (r.type === 'airwell') {
      for (let e = -2; e <= 2; e++) {
        box((x + .5) * C - .6, (z + .5) * C + e * .5 - .1, 1.2, .2, INK.wall)
      }
    }
  })
  for (const l of P.ladders) {
    if ((l.deck === deck || l.deck === deck - 1) && know(P.rooms[l.room]) > 1) {
      const [u, v] = NEXT[l.wall]
      const X = (l.x + .5 + u * .36) * C
      const Z = (l.z + .5 + v * .36) * C
      for (let e = -2; e <= 2; e++) {
        u ? box(X - .4, Z + e * .35 - .08, .8, .16, INK.climb) : box(X + e * .35 - .08, Z - .4, .16, .8, INK.climb)
      }
    }
  }
}

// What is behind the walls: where the robots go, and their hatches
const lane = (P, a) => {
  const k = P.service[a]
  const m = (LANE[0] + LANE[1]) / 2
  const [u, v] = NEXT[k]
  const x = a % P.L * C
  const z = Math.floor(a / P.L) % P.W * C
  return [u ? x + (k & 1 ? C - m : m) : x + C / 2, v ? z + (k & 1 ? C - m : m) : z + C / 2]
}

export function paintCrawl(g, P, deck) {
  const LW = P.L * P.W
  const on = a => Math.floor(a / LW) === deck
  g.lineCap = 'butt'
  g.lineWidth = LANE[1] - LANE[0]
  for (const { a, b, across } of P.crawl.runs) {
    if (on(a)) {
      const p = lane(P, a)
      const q = lane(P, b)
      g.strokeStyle = across ? INK.across : INK.crawl
      g.beginPath()
      g.moveTo(...p)
      if (across) {
        const turn = P.service[a] >> 1 ? [q[0], p[1]] : [p[0], q[1]]
        g.lineTo(...turn)
      }
      g.lineTo(...q)
      g.stroke()
    }
  }
  for (let a = deck * LW; a < (deck + 1) * LW; a++) {
    if (P.crawl.used[a] && P.crawl.over(a)) {
      const [x, z] = lane(P, a)
      const k = P.service[a]
      g.fillStyle = INK.way
      g.fillRect(x - (k < 2 ? .4 : .75), z - (k < 2 ? .75 : .4), k < 2 ? .8 : 1.5, k < 2 ? 1.5 : .8)
      g.fillStyle = INK.across
      g.fillRect(x - (k < 2 ? .4 : .75), z - (k < 2 ? .75 : .4), k < 2 ? .8 : 1.5, k < 2 ? 1.5 : .8)
    }
  }
  for (const h of P.crawl.hatches) {
    if (h.deck === deck) {
      const [u, v] = NEXT[h.side]
      const o = h.out ? C / 2 - DEEP : C / 2
      const X = (h.x + .5) * C + u * o
      const Z = (h.z + .5) * C + v * o
      const s = h.kind === 'robot' ? .5 : .75
      g.fillStyle = INK.wall
      g.fillRect(X - s - .2, Z - s - .2, 2 * s + .4, 2 * s + .4)
      g.fillStyle = h.state === 'jammed' ? INK.broken : INK[h.kind]
      g.fillRect(X - s, Z - s, 2 * s, 2 * s)
    }
  }
}

// The small air tunnels above the ceiling of this deck, their fans, and the grilles one can drop out of
export function paintLofts(g, P, deck) {
  const LW = P.L * P.W
  const { used, fans, grilles } = P.air
  const mark = (x, z, s, c) => {
    g.fillStyle = INK.wall
    g.fillRect(x - s - .2, z - s - .2, 2 * s + .4, 2 * s + .4)
    g.fillStyle = c
    g.fillRect(x - s, z - s, 2 * s, 2 * s)
  }
  g.lineCap = 'round'
  g.lineWidth = 1.2
  g.strokeStyle = INK.loft
  g.beginPath()
  for (let a = deck * LW; a < (deck + 1) * LW; a++) {
    if (used[a]) {
      const X = (a % P.L + .5) * C
      const Z = (Math.floor(a / P.L) % P.W + .5) * C
      NEXT.forEach(([u, v], k) => {
        if (used[a] >> k & 1) {
          g.moveTo(X, Z)
          g.lineTo(X + u * C / 2, Z + v * C / 2)
        }
      })
    }
  }
  g.stroke()
  for (const f of fans) {
    if (f.deck === deck) {
      const [u, v] = NEXT[f.side]
      const X = (f.x + .5) * C
      const Z = (f.z + .5) * C
      g.beginPath()
      g.moveTo(X, Z)
      g.lineTo(X + u * C, Z + v * C)
      g.stroke()
      mark(X + u * C / 2, Z + v * C / 2, .75, f.dead ? INK.broken : INK.fan)
    }
  }
  for (const q of grilles) {
    if (q.deck === deck) {
      mark((q.x + .5) * C, (q.z + .5) * C, .6, q.state === 'screwed' ? INK.broken : INK.vent)
    }
  }
}

export const nameOf = r => r.kind || ROOMS[r.type].name

// What hangs in the corridors against fire: a square for a hose, a triangle for an extinguisher. A drop in the corner
// of every room that has sprinklers: where they hang is the room's own affair
// the coloured lines on the floor of the medical decks, drawn wider than they are, and a dot for each board
export function paintTrails(g, P, deck) {
  for (const [a, bits] of P.trails.cells) {
    if (Math.floor(a / P.L / P.W) !== deck) continue
    const X = a % P.L * C
    const Z = Math.floor(a / P.L) % P.W * C
    const w = .32
    TRAILS.forEach(({ ink }, k) => {
      const s = sidesOf(bits, k)
      const c = 2 + (k - (TRAILS.length - 1) / 2) * .42
      g.fillStyle = ink
      if (s & 1) g.fillRect(X, Z + c - w / 2, c, w)
      if (s & 2) g.fillRect(X + c, Z + c - w / 2, C - c, w)
      if (s & 4) g.fillRect(X + c - w / 2, Z, w, c)
      if (s & 8) g.fillRect(X + c - w / 2, Z + c, w, C - c)
    })
  }
  for (const b of P.trails.boards) {
    if (b.deck === deck) {
      g.fillStyle = '#fff'
      g.fillRect(b.x * C + [.1, C - .7, C / 2 - .7, C / 2 - .7][b.side],
        b.z * C + [C / 2 - .7, C / 2 - .7, .1, C - .7][b.side], b.side < 2 ? .6 : 1.4, b.side < 2 ? 1.4 : .6)
    }
  }
}

export function paintSafety(g, P, deck) {
  g.fillStyle = INK.fire
  g.strokeStyle = INK.sprinkler
  g.lineWidth = .16
  for (const s of P.safety) {
    if (s.deck === deck) {
      const [u, v] = NEXT[s.side]
      const X = (s.x + .5 + u * .36) * C
      const Z = (s.z + .5 + v * .36) * C
      if (s.kind === 'hose') {
        g.fillRect(X - .6, Z - .6, 1.2, 1.2)
      } else {
        g.beginPath()
        g.moveTo(X, Z - .75)
        g.lineTo(X + .65, Z + .5)
        g.lineTo(X - .65, Z + .5)
        g.fill()
      }
    }
  }
  for (const r of P.rooms) {
    if (r.deck === deck && r.asks.sprinkler) {
      const X = (r.x + r.w) * C - .95
      const Z = r.z * C + .95
      g.beginPath()
      g.moveTo(X, Z - .5)
      g.quadraticCurveTo(X + .7, Z + .5, X, Z + .5)
      g.quadraticCurveTo(X - .7, Z + .5, X, Z - .5)
      g.stroke()
    }
  }
}
