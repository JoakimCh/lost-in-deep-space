// The new ship's pipes, cable trays and air ducts: drawn from the plan and from nothing else, so one can follow a pipe
// to the plant it comes from.
// Every system has its own lane and height, the same on every deck, so lines cross without touching and meet from room
// to room. Thickness follows how many
// rooms hang on it. The idea and the lanes are from the voxel engine (js/lines.js); the sheet metal, the rust and the
// marking bands are ours.
import { M } from './geo.js'
import { CELL } from './core.js'
import { pipe, valve, cable } from './props.js'
import { linesAt, roomIn } from './sections.js'
import { diceFor } from '../lib/chance.js'

const { PANEL, STEEL, RUBBER, CERAMIC } = M
const ZINC = [1.35, 1.38, 1.4]
const SHELL = [.93, .93, .9]
const O = { rust: .5, grow: .36 }
// lane: metres from the edge of the cell. y: the middle of the pipe under a ceiling of LOW metres with beams 14 cm
// deep; under a higher one everything hangs that much higher (heightIn)
const LOW = 2.95
const LANE = { water: .96, drain: 1.1, coolant: 1.26, fire: 1.38, power: 1.52, network: 1.665 }
const Y0 = { water: 2.75, drain: 2.75, fire: 2.7, coolant: 2.655, power: 2.585, network: 2.585 }
const AIR0 = { edge: 2.96, top: 2.565, h: .15 }
// the coloured ring that says what is in it, and the pipe itself
const BAND = { water: [.12, .5, .95], drain: [.25, .75, .45], coolant: [1.1, .25, .6], fire: [1, .98, .9],
  power: [1.3, .85, .1], network: [.75, .5, 1.6] }
const COAT = { water: [.72, .74, .76], drain: [.66, .68, .66], coolant: [.95, .93, .86], fire: [.72, .07, .05] }
const NONE = new Set(['ladder', 'lift', 'stairs', 'duct', 'tram', 'drift', 'quiet', 'upside', 'planetarium', 'pool',
  'station'])
const radius = (n, sys) => sys === 'fire' ? n >= 40 ? .024 : .018 : n >= 40 ? .05 : n >= 14 ? .04 : n >= 4 ? .03 : .022
const width = n => n >= 40 ? .46 : n >= 14 ? .38 : n >= 4 ? .3 : .22

export const planned = room => !NONE.has(room.type) && room.h === 1

// In which lanes something runs along the corridor: [[metres across, half its width]], for the signs that hang there
export function lanes(room) {
  const out = []
  if (!planned(room)) return out
  const X = room.along !== 'z'
  const seen = {}
  for (let i = 0; i < (X ? room.w : room.d); i++) {
    const L = linesAt(room.cx + (X ? i : 0), room.cz + (X ? 0 : i), room.cy)
    for (const k in L) {
      if (L[k].side[X ? 0 : 2] || L[k].side[X ? 1 : 3]) {
        seen[k] = Math.max(seen[k] || 0, ...L[k].side)
      }
    }
  }
  for (const k in seen) {
    k === 'air'
      ? out.push([AIR0.edge - width(seen[k]) / 2, width(seen[k]) / 2])
      : out.push([LANE[k], k === 'power' ? .1 : k === 'network' ? .04 : radius(seen[k], k)])
  }
  return out
}

// Where the plan brings air into a room: [[wall (0 to 3: x0, x1, z0, z1), metres along it]]. No planned duct, no
// outlet: there are no others on the ship
export function airInto(room) {
  const out = []
  for (let i = 0; i < room.w; i++) {
    for (let j = 0; j < room.d; j++) {
      const q = linesAt(room.cx + i, room.cz + j, room.cy)?.air
      if (q) {
        ;[!i, i === room.w - 1, !j, j === room.d - 1].forEach((e, k) => {
          if (e && q.side[k]) {
            out.push([k, (k > 1 ? i : j) * CELL + AIR0.edge - width(Math.max(...q.side)) / 2])
          }
        })
      }
    }
  }
  return out
}

// A white grille high on wall k, v metres along it, with a ribbon tied to it more often than not
export function outlet({ c, g, T, size, sides, r }, k, v, y) {
  // beside a door and its sign, not on them
  const wall = ['x0', 'x1', 'z0', 'z1'][k]
  const long = size[1 - (k >> 1)]
  const flip = !(wall === 'z0' || wall === 'x1')
  for (const h of sides[wall]) {
    const u = flip ? long - h.u : h.u
    const far = h.w / 2 + .75
    if (Math.abs(v - u) < far) {
      const L = [u + far, u - far].filter(q => q > .6 && q < long - .6).sort((a, b) =>
        Math.abs(a - v) - Math.abs(b - v)
      )
      if (L.length) v = L[0]
    }
  }
  const s = k & 1 ? -1 : 1
  const w = s > 0 ? T : size[k >> 1] - T
  const at = (o, y, e) => k > 1 ? [v + e, y, w + s * o] : [w + s * o, y, v + e]
  const box = (o0, y0, e0, o1, y1, e1, b) => {
    const p = at(o0, y0, e0)
    const q = at(o1, y1, e1)
    g.slab(Math.min(p[0], q[0]), y0, Math.min(p[2], q[2]), Math.max(p[0], q[0]), y1, Math.max(p[2], q[2]), b)
  }
  g.set(CERAMIC, SHELL, { ...O, ex: 4 })
  box(-.02, y - .12, -.3, .05, y + .12, .3, .015)
  g.set(RUBBER, [.15, .15, .16], O)
  for (let e = 0; e < 4; e++) {
    box(.048, y - .085 + e * .046, -.25, .0515, y - .062 + e * .046, .25, 0)
  }
  if (r.f() < .75) {
    const a = g.pt(at(.06, y - .1, 0))
    const b = g.pt(at(1.06, y - .1, 0))
    c.airs.push({ t: 'ribbon', p: a, n: b.map((q, i) => q - a[i]), c: r.i(0, 3), on: 1 })
  }
}

// foot: metres from the edge of the cell to a pipe that goes down at the wall
export function plumb({ c, g, room, W, D, H, T, corr, cond, sides, foot }) {
  if (!planned(room)) return
  const lift = H - LOW
  const Y = Object.fromEntries(Object.entries(Y0).map(([k, y]) => [k, y + lift]))
  const AIR = { ...AIR0, top: AIR0.top + lift }
  const r = diceFor('duct', room.seed)
  g.own(r, c)
  const rusty = { kept: 0, worn: .5, green: .5, foul: .95 }[cond] ?? .5
  const old = { green: [1.04, 1.07, 1.09], foul: [.93, .95, .97] }[cond] || ZINC
  const size = [W, D]
  // is there a passage and no wall here
  const open = (k, u) => {
    const s = ['x0', 'x1', 'z0', 'z1'][k]
    const v = s === 'z0' || s === 'x1' ? u : (k < 2 ? D : W) - u
    return sides[s].some(h => h.kind === 'open' && Math.abs(h.u - v) < h.w / 2)
  }
  // a side corridor has a lower ceiling: what goes in there steps down first
  const lower = k => (u => {
    const [dx, dz] = [[-1, 0], [1, 0], [0, -1], [0, 1]][k]
    const q = roomIn(room.cx + (k === 1 ? room.w : k ? u : 0) + (k ? 0 : dx), room.cy,
      room.cz + (k === 3 ? room.d : k === 2 ? 0 : u) + (k === 2 ? dz : 0))
    return room.main && q?.type === 'corridor' && !q.main ? H - 3.15 : 0
  })
  const grille = (k, v) => outlet({ c, g, T, size, sides, r }, k, v, AIR.top - AIR.h / 2)
  for (const sys of ['air', 'water', 'drain', 'coolant', 'fire', 'power', 'network']) {
    // every stretch in this room: from node to node, or from a node out through the wall
    const cells = []
    const runs = [new Map(), new Map()]
    const air = sys === 'air'
    const lane = LANE[sys]
    for (let j = 0; j < room.d; j++) {
      for (let i = 0; i < room.w; i++) {
        const q = linesAt(room.cx + i, room.cz + j, room.cy)?.[sys]
        if (q) cells.push({ q, i, j, most: Math.max(...q.side) })
      }
    }
    if (!cells.length) continue
    // Air that serves this room alone ends in a grille where it comes through the wall. A duct crosses a room only on
    // its way to others, or to reach the middle of a big one
    const edge = [({ i }) => !i, ({ i }) => i === room.w - 1, ({ j }) => !j, ({ j }) => j === room.d - 1]
    const ins = air && !corr
      ? cells.flatMap(o => [0, 1, 2, 3].filter(k => o.q.side[k] && edge[k](o)).map(k => [o, k]))
      : []
    const alone = ins.length === 1 && room.w * room.d < 12 && !cells.some(({ q }) => q.up || q.down)
    if (ins.length) {
      const ends = ins.filter(([{ q }]) => alone || q.side.filter(Boolean).length === 1 && !q.up && !q.down)
      for (const [{ q, i, j, most }, k] of ends) {
        if (!open(k, (k > 1 ? i : j) * CELL + AIR.edge - width(most) / 2)) {
          grille(k, (k > 1 ? i : j) * CELL + AIR.edge - width(most) / 2)
        }
      }
      if (alone) continue
      for (const [o] of ends) cells.splice(cells.indexOf(o), 1)
      if (!cells.length) continue
    }
    const add = (ax, across, from, to, n) => {
      const k = across.toFixed(2)
      const L = runs[ax].get(k) || runs[ax].set(k, []).get(k)
      L.push([from, to, n])
    }
    for (const { q, i, j, most } of cells) {
      for (let k = 0; k < 4; k++) {
        const n = q.side[k]
        if (!n) continue
        const ax = k >> 1
        const a = air ? AIR.edge - width(most) / 2 : lane
        const u = (ax ? j : i) * CELL + a
        const v = (ax ? i : j) * CELL + a
        const end = (ax ? j : i) * CELL + (k & 1 ? CELL : 0)
        add(ax, air ? (ax ? i : j) * CELL : v, Math.min(u, end), Math.max(u, end), n)
      }
    }
    // stretches that meet and are equally thick become one
    for (const ax of [0, 1]) {
      for (const [key, L] of runs[ax]) {
        L.sort((a, b) => a[0] - b[0])
        const J = []
        for (const s of L) {
          const p = J.at(-1)
          if (p && s[0] - p[1] < .02 && (air ? width(p[2]) === width(s[2]) : radius(p[2], sys) === radius(s[2], sys))) {
            p[1] = Math.max(p[1], s[1])
          } else {
            J.push([...s])
          }
        }
        for (const [lo, hi, n] of J) {
          const F = (u, y, v) => ax ? [v, y, u] : [u, y, v]
          const box = (u0, y0, v0, u1, y1, v1, b = .004) => {
            const p = F(u0, y0, v0)
            const q = F(u1, y1, v1)
            g.slab(...p, ...q, b)
          }
          const ends = [[lo, ax * 2], [hi, ax * 2 + 1]].filter(([u]) => u < .01 || u > size[ax] - .01)
          const walls = v => ends.filter(([, k]) => !open(k, v))
          const steps = v =>
            ends.filter(([, k]) => open(k, v)).map((
              [u, k]
            ) => [u, k & 1 ? u - T - .12 : u + T + .12, lower(k)(Math.floor(v / CELL))]).filter(q => q[2] > .01)
          if (air) {
            const w = width(n)
            const v1 = +key + AIR.edge
            const v0 = v1 - w
            const y1 = AIR.top
            const y0 = y1 - AIR.h
            const m = Math.max(1, Math.round((hi - lo) / 2))
            const l = (hi - lo) / m
            const gone = m > 2 && (cond === 'foul' || cond === 'worn') && r.chance(.35) ? r.i(1, m - 2) : -1
            for (let i = 0; i < m; i++) {
              const x = lo + i * l
              if (i !== gone) {
                ;(cond === 'kept' || cond === 'worn'
                  ? g.set(CERAMIC, [.78, .81, .82], { rust: rusty, grow: rusty * .6, ex: 4 })
                  : g.set(STEEL, old, { rust: rusty, grow: rusty })), box(x + .004, y0, v0, x + l - .004, y1, v1, .006)
              } else {
                g.set(RUBBER, [.12, .12, .12], O)
                box(x - .004, y0 + .012, v0 + .012, x + .004, y1 - .012, v1 - .012, 0)
                box(x + l - .004, y0 + .012, v0 + .012, x + l + .004, y1 - .012, v1 - .012, 0)
              }
              if (i || lo > .01) {
                g.set(STEEL, old.map(v => v * .82), { rust: Math.min(1, rusty * 1.4), grow: rusty })
                box(x - .016, y0 - .016, v0 - .016, x + .016, y1 + .016, v1 + .016, .003)
                g.set(STEEL, [.6, .6, .6], { rust: .7, grow: .1 })
                for (const v of [v0 + .02, v1 - .02]) {
                  g.cyl(F(x, y1 + .01, v), F(x, H, v), .005, .005, 5, false)
                }
              }
              if ((corr ? i % 3 === 1 : i === m >> 1) && i !== gone && l > 1.2) {
                const u = x + l / 2
                const z = v0
                g.set(CERAMIC, SHELL, { ...O, ex: 4 })
                box(u - .22, y0 + .02, z - .02, u + .22, y1 - .02, z + .002)
                g.set(RUBBER, [.15, .15, .16], O)
                for (let q = 0; q < 3; q++) {
                  box(u - .19, y0 + .035 + q * .034, z - .0225, u + .19, y0 + .055 + q * .034, z - .019, 0)
                }
                if (r.f() < .5) {
                  const a = F(u, y0 + .03, z - .03)
                  const b = F(u, y0 + .03, z - 1.03)
                  c.airs.push({ t: 'ribbon', p: g.pt(a), n: g.pt(b).map((v, i) => v - g.pt(a)[i]), c: r.i(0, 3),
                    on: 1 })
                }
              }
            }
            for (const [u, s, d] of steps((v0 + v1) / 2)) {
              g.set(STEEL, old, { rust: rusty, grow: rusty })
              box(s - .12, y0 - d - .006, v0 - .006, s + .12, y1 + .006, v1 + .006)
              box(Math.min(u, s), y0 - d, v0, Math.max(u, s), y1 - d, v1)
            }
            for (const [u, k] of walls((v0 + v1) / 2)) {
              const s = k & 1 ? u - T : u + T
              const d = k & 1 ? -.03 : .03
              g.set(STEEL, [.6, .62, .62], O)
              box(Math.min(s, s + d), y0 - .05, v0 - .05, Math.max(s, s + d), y1 + .05, v1 + .05)
            }
          } else if (sys === 'power') {
            const v = +key
            const y = Y.power
            const h = .1
            g.set(STEEL, [.75, .74, .7], { rust: rusty * .8, grow: .1 })
            box(lo, y, v - h, hi, y + .03, v - h + .012, 0)
            box(lo, y, v + h - .012, hi, y + .03, v + h, 0)
            for (let u = lo + .2; u < hi; u += .4) {
              box(u - .012, y, v - h, u + .012, y + .006, v + h, 0)
            }
            g.set(STEEL, [.6, .6, .6], { rust: .7, grow: .1 })
            for (let u = lo + .5; u < hi; u += 2) {
              for (const q of [v - h, v + h]) g.cyl(F(u, y + .02, q), F(u, H, q), .005, .005, 5, false)
            }
            const many = Math.min(5, 2 + Math.floor(Math.log2(n) / 1.5))
            for (let e = 0; e < many; e++) {
              const a = v - h + .035 + e * .032
              cable(c, F(lo, y + .018, a), F(hi, y + .018, a), r.r(-.004, .004), .009,
                [[1, 1, 1], [5, 1, .7], [1, 2, 4], [1, 1, 1], [4, 3.2, .7]][e], g.low ? 3 : 5)
            }
            for (const [u, s, d] of steps(v)) {
              g.set(STEEL, [.75, .74, .7], { rust: rusty * .8, grow: .1 })
              box(s - .012, y - d, v - h, s + .012, y + .03, v + h)
              box(Math.min(u, s), y - d, v - h, Math.max(u, s), y - d + .03, v + h)
            }
            for (const [u, k] of walls(v)) {
              const s = k & 1 ? u - T : u + T
              const d = k & 1 ? -.025 : .025
              g.set(STEEL, [.5, .5, .5], O)
              box(Math.min(s, s + d), y - .03, v - h - .03, Math.max(s, s + d), y + .08, v + h + .03)
            }
          } else if (sys === 'network') { // a narrow basket beside the power tray, with violet cables in it
            const v = +key
            const y = Y.network
            const h = .035
            g.set(STEEL, [.95, .95, .95], { rust: rusty * .8, grow: .1 })
            for (const q of [-h, h - .004]) box(lo, y, v + q, hi, y + .022, v + q + .004, 0)
            for (let u = lo + .3; u < hi; u += .6) {
              box(u - .004, y - .002, v - h, u + .004, y + .003, v + h, 0)
            }
            g.set(STEEL, [.6, .6, .6], { rust: .7, grow: .1 })
            for (let u = lo + .9; u < hi; u += 2) {
              g.cyl(F(u, y + .02, v + h), F(u, H, v + h), .004, .004, 5, false)
            }
            const many = Math.min(3, 1 + Math.floor(Math.log2(n) / 2))
            for (let e = 0; e < many; e++) {
              const a = v - .018 + e * .018
              cable(c, F(lo, y + .012, a), F(hi, y + .012, a), r.r(-.003, .003), .0065,
                [[1.7, 1.2, 4.2], [1.2, 1.2, 1.3], [1.7, 1.2, 4.2]][e], 3)
            }
            for (const [u, s, d] of steps(v)) {
              g.set(STEEL, [.95, .95, .95], { rust: rusty * .8, grow: .1 })
              box(s - .006, y - d, v - h, s + .006, y + .02, v + h)
              box(Math.min(u, s), y - d, v - h, Math.max(u, s), y - d + .02, v + h)
            }
            for (const [u, k] of walls(v)) {
              const s = k & 1 ? u - T : u + T
              const d = k & 1 ? -.02 : .02
              g.set(STEEL, [.5, .5, .5], O)
              box(Math.min(s, s + d), y - .02, v - h - .02, Math.max(s, s + d), y + .045, v + h + .02)
            }
          } else {
            const v = +key
            const y = Y[sys]
            const R = radius(n, sys)
            pipe(c, [F(lo, y, v), F(hi, y, v)], R, COAT[sys], PANEL)
            g.set(PANEL, BAND[sys], { rust: .3, grow: .1 })
            const m = Math.max(1, Math.round((hi - lo) / 5))
            for (let i = 0; i < m; i++) {
              const u = lo + (hi - lo) * (i + .5) / m
              g.cyl(F(u - .06, y, v), F(u + .06, y, v), R + .002, R + .002, 12, false)
            }
            g.set(STEEL, [.6, .6, .6], { rust: .7, grow: .1 })
            for (let u = lo + .7; u < hi - .2; u += 2.4) {
              g.cyl(F(u, y + R, v), F(u, H, v), .006, .006, 5, false)
            }
            // sprinklers on the pipe itself
            if (corr && sys === 'fire') {
              for (let u = Math.ceil((lo + .4) / 4) * 4; u < hi - .4; u += 4) head(g, ...F(u, y - R, v))
            }
            for (const [u, s, d] of steps(v)) {
              pipe(c, [F(s, y, v), F(s, y - d, v), F(u, y - d, v)], R, COAT[sys], PANEL)
            }
            for (const [u, k] of walls(v)) {
              const s = k & 1 ? u - T : u + T
              const d = k & 1 ? -.03 : .03
              g.set(STEEL, [.55, .55, .55], O).cyl(F(s, y, v), F(s + d, y, v), R + .035, R + .03, 14)
            }
          }
        }
      }
    }
    // where it turns, branches, ends or goes to another deck
    for (const { q, i, j, most } of cells) {
      const ways = q.side.filter(Boolean).length
      const straight = ways === 2 && (q.side[0] && q.side[1] || q.side[2] && q.side[3])
      const a = air ? AIR.edge - width(most) / 2 : lane
      const x = i * CELL + a
      const z = j * CELL + a
      if (air) {
        if (straight && !q.up && !q.down) continue
        const h = width(most) / 2 + .008
        if (cond === 'kept' || cond === 'worn') {
          g.set(CERAMIC, [.72, .75, .76], { rust: rusty, grow: rusty * .6, ex: 4 })
        } else {
          g.set(STEEL, old, { rust: rusty, grow: rusty })
        }
        g.slab(x - h, AIR.top - AIR.h - .008, z - h, x + h, AIR.top + .006, z + h, .008)
        if (q.up) {
          g.set(STEEL, old, { rust: rusty, grow: rusty }).slab(x - .13, AIR.top, z - .13, x + .13, H + .02, z + .13,
            .006)
        }
        continue
      }
      const y = Y[sys]
      const R = sys === 'power' ? .1 : radius(most, sys)
      if (sys === 'network') {
        if (straight && !q.up && !q.down) continue
        g.set(PANEL, [.82, .8, .92], { rust: rusty * .5, grow: .1 }).slab(x - .05, y - .008, z - .05, x + .05, y + .045,
          z + .05, .006)
        if (q.up) {
          g.set(STEEL, [.7, .7, .7], O).cyl([x, y + .04, z], [x, H + .02, z], .014, .014, 8, false)
        }
        continue
      }
      if (sys === 'power') {
        if (straight && !q.up && !q.down) continue
        g.set(PANEL, [.8, .8, .76], { rust: rusty * .6, grow: .1 }).slab(x - .13, y - .012, z - .13, x + .13, y + .075,
          z + .13, .01)
        if (ways === 1 || q.up) {
          g.set(STEEL, [.7, .7, .7], O).cyl([x, y + .07, z], [x, H + .02, z], .022, .022, 10, false)
        }
      } else {
        if (!straight) {
          g.set(STEEL, [.62, .62, .62], { rust: .75, grow: .1 }).blob(x, y, z, R * 1.5, R * 1.5, R * 1.5, 12, 0)
        }
        if (q.up || ways === 1 && corr && sys !== 'fire') {
          pipe(c, [[x, y, z], [x, H + .02, z]], R * .9, COAT[sys], PANEL)
          if (sys !== 'drain' && sys !== 'fire') {
            g.push().move(x, y - R - .015, z).rotX(Math.PI / 2)
            valve(c, 0, 0, .1, .07)
            g.pop()
          }
        }
      }
      // straight down through the floor, at the wall, where a deck has no shaft
      if (q.down && corr) {
        const X = room.along !== 'z'
        const p = y => X ? [x, y, foot] : [foot, y, z]
        if (sys !== 'power') {
          pipe(c, [[x, y, z], p(y), p(0)], R, COAT[sys], PANEL)
          g.solid = true
          g.hit(...p(1.2), .1, 2.4, .1)
          g.solid = false
        }
      }
    }
  }
  g.back()
}

// What runs up and down a shaft: [[colour, radius]]
export function risers(room) {
  const L = linesAt(room.cx, room.cz, room.cy)
  const out = []
  for (const k of ['water', 'drain', 'coolant', 'fire', 'power', 'network']) {
    if (L?.[k] && (L[k].up || L[k].down)) {
      out.push([COAT[k] || [.8, .78, .7],
        k === 'power' ? .035 : k === 'network' ? .018 : radius(Math.max(L[k].up, L[k].down), k), BAND[k]])
    }
  }
  return out
}

// Which systems pass through the cells of a room
export function carries(room) {
  const out = new Set()
  for (let i = 0; i < room.w; i++) {
    for (let j = 0; j < room.d; j++) {
      for (const k in linesAt(room.cx + i, room.cz + j, room.cy) || {}) out.add(k)
    }
  }
  return out
}

// A sprinkler: a rose on the ceiling or a stub on the pipe, the glass bulb that bursts when it gets hot, and the plate
// that spreads the water. y: where it hangs from
function head(g, x, y, z, rose = false) {
  if (rose) {
    g.set(CERAMIC, SHELL, { ...O, ex: 4 }).cyl([x, y - .012, z], [x, y, z], .042, .05, 14)
  }
  g.set(STEEL, [1.6, 1.25, .6], { rust: .25, grow: .05 }).cyl([x, y - .045, z], [x, y, z], .013, .015, 8, false).cyl([x,
    y - .088, z], [x, y - .084, z], .026, .026, 12)
  g.set(CERAMIC, [.85, .06, .04], { rust: 0, grow: 0, ex: 2 }).cyl([x, y - .084, z], [x, y - .045, z], .005, .005, 6,
    false)
}

// The way from where a line enters the room to everything in it that asked for one: along the ceiling to that wall,
// along the wall, and down beside the thing.
// taps: { need, wall (0 to 3), at: metres along the wall, lo, hi: how far the thing reaches, deep: false if it only
// wants to be met at the ceiling }. Runs after the room is furnished
// kept: pieces of wall that must stay clear: { wall, lo, hi }
export function branches({ c, g, room, W, D, H, T, sides, lamps, fitted, kept = [] }, taps) {
  if (!planned(room)) return
  const r = diceFor('pipes', room.seed)
  const lift = H - LOW
  g.own(r, c)
  const ends = sys => {
    const out = []
    for (let i = 0; i < room.w; i++) {
      for (let j = 0; j < room.d; j++) {
        const q = linesAt(room.cx + i, room.cz + j, room.cy)?.[sys]
        if (q) {
          out.push([i * CELL + LANE[sys], j * CELL + LANE[sys], q.side.filter(Boolean).length, Math.max(...q.side)])
        }
      }
    }
    return out.sort((a, b) => a[2] - b[2])[0]
  }
  const lit = (x, z) => lamps.some(l => l[1] > H - .8 && Math.abs(l[0] - x) < .75 && Math.abs(l[2] - z) < .75)
  const size = [W, D]
  const clear = (wall, v) => {
    const s = ['x0', 'x1', 'z0', 'z1'][wall]
    const len = wall < 2 ? D : W
    return v > T + .04 && v < len - T - .04 &&
      !sides[s].some(h => Math.abs((s === 'z0' || s === 'x1' ? h.u : len - h.u) - v) < h.w / 2 + .12) &&
      !taps.some(t => t.wall === wall && v > t.lo - .03 && v < t.hi + .03) &&
      !kept.some(t => t.wall === wall && v > t.lo - .06 && v < t.hi + .06)
  }
  for (const sys of ['water', 'drain', 'coolant']) {
    const from = ends(sys)
    if (!from) continue
    const y = Y0[sys] + lift - (sys === 'drain' ? .1 : 0)
    const R = sys === 'drain' ? .034 : .02
    const far = sys === 'drain' ? .17 : .075
    const [x0, z0] = from
    const mine = taps.filter(t =>
      t.need.includes(sys) ||
      t.need.includes('any') && (sys === 'coolant' || !room.has.includes('coolant')) && sys !== 'drain'
    )
    const P = (...p) => pipe(c, p, R, COAT[sys], PANEL)
    const joint = (x, y, z) =>
      g.set(STEEL, [.62, .62, .62], { rust: .6, grow: .1 }).blob(x, y, z, R * 1.5, R * 1.5, R * 1.5, 10, 0)
    if (sys === 'drain') P([x0, Y0.drain + lift, z0], [x0, y, z0])
    if (!mine.length) {
      P([x0, y, z0], [x0, H + .02, z0])
      if (sys !== 'drain') {
        g.push().move(x0, y - R - .015, z0).rotX(Math.PI / 2)
        valve(c, 0, 0, .09, .06)
        g.pop()
      }
      continue
    }
    for (let wall = 0; wall < 4; wall++) {
      const L = mine.filter(t => t.wall === wall)
      if (!L.length) continue
      const ax = wall >> 1
      const deep = wall & 1 ? size[ax] - T - far : T + far
      const F = (v, h) => ax ? [v, h, deep] : [deep, h, v]
      const n0 = ax ? z0 : x0
      const v0 = ax ? x0 : z0
      const sgn = Math.sign(deep - n0) || 1
      // round the lamps
      let v1 = v0
      for (let k = 0; k < 24; k++) {
        const v = v0 + (k >> 1) * .15 * (k & 1 ? 1 : -1)
        let hit = v < T + .2 || v > size[1 - ax] - T - .2
        for (let q = Math.min(n0, deep); !hit && q < Math.max(n0, deep); q += .3) {
          hit = lit(...ax ? [v, q] : [q, v])
        }
        if (!hit) {
          v1 = v
          break
        }
      }
      const G = (v, q) => ax ? [v, y, q] : [q, y, v]
      if (Math.abs(v1 - v0) > .01) {
        P(G(v0, n0), G(v1, n0))
        joint(...G(v1, n0))
      }
      P(G(v1, n0), G(v1, deep))
      joint(...F(v1, y))
      const stops = L.map(t => {
        if (!t.deep) return [t.at, y, t]
        const e = sys === 'drain' ? .15 : .06
        const S = [t.hi + e, t.lo - e].filter(v => clear(wall, v))
        return S.length
          ? [S.find((v, i) => clear(wall, v + (sys === 'drain' ? 0 : .1) * (v > t.at ? 1 : -1))) ?? S[0], .42, t]
          : [t.at, y, t]
      })
      const a = Math.min(v1, ...stops.map(s => s[0]))
      const b = Math.max(v1, ...stops.map(s => s[0]))
      if (b - a > .02) P(F(a, y), F(b, y))
      g.set(PANEL, BAND[sys], { rust: .3, grow: .1 })
      g.cyl(F((a + b) / 2 - .05, y), F((a + b) / 2 + .05, y), R + .002, R + .002, 12, false)
      for (const [v, low, t] of stops) {
        joint(...F(v, y))
        if (low === y) {
          P(F(v, y), F(v, H))
          continue
        }
        const into = v > t.at ? t.hi - .1 : t.lo + .1
        const d = T + .03
        const B = ax ? [into, low, wall & 1 ? D - d : d] : [wall & 1 ? W - d : d, low, into]
        P(F(v, y), F(v, low), ax ? [into, low, deep] : [deep, low, into])
        P(ax ? [into, low, deep] : [deep, low, into], B)
        g.set(PANEL, BAND[sys], { rust: .3, grow: .1 }).cyl(F(v, 1.5), F(v, 1.6), R + .002, R + .002, 12, false)
        g.set(STEEL, [.6, .6, .6], { rust: .7, grow: .1 })
        for (const h of [.9, 2.05]) {
          const w = wall & 1 ? size[ax] - T : T
          g.cyl(F(v, h), ax ? [v, h, w] : [w, h, v], .008, .008, 5, false)
        }
        if (sys === 'water') {
          g.push().move(...F(v, .75))
          g.rotY([Math.PI / 2, -Math.PI / 2, 0, Math.PI][wall])
          valve(c, 0, 0, .05, .045)
          g.pop()
        }
      }
    }
  }
  // Power and network share a conduit: from the tray up to the ceiling, along the wall, and down to every thing with a
  // cable of its own. A room without one still has its outlet
  const feed = ends('power')
  const net = ends('network')
  const start = feed || net
  if (start) {
    const y = H - .07
    const R = .011
    const [x0, z0] = start
    const mine = taps.filter(t => t.need.includes('power'))
    const clip = [.62, .62, .6]
    const tube = (...p) => pipe(c, p, R, [.86, .86, .83], PANEL)
    const box = (p, s) =>
      g.set(PANEL, [.86, .86, .83], { rust: .3, grow: .1 }).slab(p[0] - s, p[1] - s, p[2] - s, p[0] + s, p[1] + s,
        p[2] + s, .005)
    if (feed && net) {
      tube([net[0], Y0.network + lift + .03, net[1]], [net[0], y, net[1]], [x0, y, z0])
    }
    tube([x0, Y0.power + lift + .05, z0], [x0, y, z0])
    box([x0, y, z0], .035)
    const stops = mine.map(t => {
      const v = [t.hi + .24, t.lo - .24, t.hi + .1, t.lo - .1].find(v => clear(t.wall, v))
      return v === undefined ? null : [t.wall, v, .32, t]
    }).filter(Boolean)
    if (!stops.length) {
      const at = [0, 1, 2, 3].flatMap(wall => {
        const ax = wall >> 1
        const out = []
        for (let v = T + .3; v < size[1 - ax] - T - .3; v += .2) {
          if (clear(wall, v) && clear(wall, v - .1) && clear(wall, v + .1)) {
            out.push([Math.hypot(...ax ? [v - x0, (wall & 1 ? D : 0) - z0] : [(wall & 1 ? W : 0) - x0, v - z0]), wall,
              v])
          }
        }
        return out
      }).sort((a, b) => a[0] - b[0])[0]
      if (at) stops.push([at[1], at[2], 1.12, null])
    }
    for (let wall = 0; wall < 4; wall++) {
      const L = stops.filter(s => s[0] === wall)
      if (!L.length) continue
      const ax = wall >> 1
      const inner = wall & 1 ? size[ax] - T : T
      const s = wall & 1 ? -1 : 1
      const deep = inner + s * .022
      const F = (v, h, d = deep) => ax ? [v, h, d] : [d, h, v]
      const n0 = ax ? z0 : x0
      const v0 = ax ? x0 : z0
      let v1 = v0
      for (let k = 0; k < 24; k++) {
        const v = v0 + (k >> 1) * .15 * (k & 1 ? 1 : -1)
        let hit = v < T + .1 || v > size[1 - ax] - T - .1
        for (let q = Math.min(n0, deep); !hit && q < Math.max(n0, deep); q += .3) {
          hit = lit(...ax ? [v, q] : [q, v])
        }
        if (!hit) {
          v1 = v
          break
        }
      }
      if (Math.abs(v1 - v0) > .01) tube(F(v0, y, n0), F(v1, y, n0))
      tube(F(v1, y, n0), F(v1, y))
      box(F(v1, y), .026)
      const a = Math.min(v1, ...L.map(q => q[1]))
      const b = Math.max(v1, ...L.map(q => q[1]))
      if (b - a > .02) tube(F(a, y), F(b, y))
      for (const [, v, low, t] of L) {
        tube(F(v, y), F(v, low))
        g.set(STEEL, clip, { rust: .6, grow: .1 })
        for (const h of [.8, 1.6, 2.3]) {
          if (h > low + .1 && h < y - .1) {
            const p = F(v - .02, h - .008, inner)
            const q = F(v + .02, h + .008, inner + s * .036)
            g.slab(Math.min(p[0], q[0]), p[1], Math.min(p[2], q[2]), Math.max(p[0], q[0]), q[1], Math.max(p[2], q[2]),
              .002)
          }
        }
        const w = .075
        const face = (u0, h0, u1, h1, d0, d1, e = .001) => {
          const p = F(u0, h0, inner + s * d0)
          const q = F(u1, h1, inner + s * d1)
          g.slab(Math.min(p[0], q[0]), h0, Math.min(p[2], q[2]), Math.max(p[0], q[0]), h1, Math.max(p[2], q[2]), e)
        }
        // power to the left, network to the right
        g.set(CERAMIC, SHELL, { ...O, ex: 4 })
        face(v - w, low - .045, v + w, low + .045, 0, .032, .005)
        g.set(RUBBER, [.12, .12, .13], O)
        face(v - .058, low - .024, v - .01, low + .024, .0315, .0335)
        if (net) {
          g.set(RUBBER, [1.3, .9, 3], O)
          face(v + .02, low - .014, v + .05, low + .014, .0315, .0335)
        }
        if (t) {
          const into = v > t.at ? t.hi - .08 : t.lo + .08
          cable(c, F(v - .034, low, inner + s * .036), F(into, .12, inner + s * .05), .03, .006, [1, 1, 1], 5)
          if (t.need.includes('network') && net) {
            cable(c, F(v + .035, low, inner + s * .036), F(into, .16, inner + s * .06), .05, .0045, [1.7, 1.2, 4.2], 5)
          }
        }
      }
    }
  }
  // the room decides how: over every four metres of floor, staggered in two rows, or one row down the middle of a
  // narrow one. Under a ceiling that somebody lined the pipe is hidden above it
  if (room.sprinkler) {
    const from = ends('fire')
    const y = H - .055
    const long = W >= D
    const L = long ? W : D
    const B = long ? D : W
    const q = diceFor('sprinklers', room.seed)
    const rows = B < 5 || B < 9 && q.chance(.55)
      ? [B / 2]
      : Array(Math.round(B / 4)).fill(B / Math.round(B / 4)).map((d, i) => (i + .5) * d)
    const step = rows.length > 1 ? 4 : q.pick([3, 3.6, 4])
    const shift = rows.length > 1 && q.chance(.4)
    const at = []
    rows.forEach((v, k) => {
      const n = Math.max(1, Math.round((L - (shift && k & 1 ? step : 0)) / step))
      for (let i = 0; i < n; i++) {
        let u = (i + .5) * L / n
        let w = v
        for (const [a, b] of [[0, 0], [.9, 0], [-.9, 0], [0, .9], [0, -.9]]) {
          if (!(long ? lit(u + a, w + b) : lit(w + b, u + a))) {
            u += a
            w += b
            break
          }
        }
        at.push([u, w])
      }
    })
    if (from) {
      const [x0, z0] = from
      const P = (...p) => pipe(c, p, .016, COAT.fire, PANEL)
      const Q = (u, v) => long ? [u, y, v] : [v, y, u]
      const u0 = long ? x0 : z0
      const v0 = long ? z0 : x0
      P([x0, Y0.fire + lift, z0], [x0, fitted ? H + .02 : y, z0])
      if (!fitted) {
        const a = Math.min(u0, ...at.map(p => p[0]))
        const b = Math.max(u0, ...at.map(p => p[0]))
        if (b - a > .05) P(Q(a, v0), Q(b, v0))
        for (const [u, v] of at) {
          if (Math.abs(v - v0) > .02) P(Q(u, v0), Q(u, v))
        }
      }
      for (const [u, v] of at) {
        const p = Q(u, v)
        head(g, p[0], fitted ? H : y - .012, p[2], fitted)
      }
    }
  }
  g.back()
}

// From the main in the corridor to the hose cabinet at p, whose wall looks along n
export function hosePipe({ c, g, room, H }, spot, p, n, top) {
  const L = linesAt(spot.x, spot.z, room.cy)?.fire
  if (!L) return
  const y = Y0.fire + H - LOW
  const ox = (spot.x - room.cx) * CELL
  const oz = (spot.z - room.cz) * CELL
  const X = Math.abs(n[2]) > .5
  const e = LANE.fire
  const a = X ? ox + e : oz + e
  const v = X ? oz + e : ox + e
  const t = X ? p[0] : p[2]
  const on = t > a ? L.side[X ? 1 : 3] : L.side[X ? 0 : 2]
  const F = (s, w, h = y) => X ? [s, h, w] : [w, h, s]
  const w = X ? p[2] + n[2] * .06 : p[0] + n[0] * .06
  const was = [g.rng, g.solid, c.r]
  g.rng = c.r = diceFor('pipe drop', room.seed, spot.cell)
  g.solid = false
  pipe(c, [...on || Math.abs(t - a) < .05 ? [] : [F(a, v)], F(t, v), F(t, w), F(t, w, top)], .018, COAT.fire, PANEL)
  ;[g.rng, g.solid, c.r] = was
}
