// Wayfinding. Every sign is computed from the real doors, so an arrow always tells the truth.
import { CELL, secX, secZ } from './core.js'
import { landmarks } from './sections.js'
import { M } from './geo.js'
import { layout, roomAt } from './layout.js'
import { nameOf, lookOf, sectionName, districtOf, DISTRICTS } from './plan.js'

// 16 per row in the atlas
export const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-./:'?!+ ←→↑↓"
const AT_W = 1024
const AT_H = 2560
const GW = 64
const GH = 128
const GY = 2048

const cell = ch => {
  let i = GLYPHS.indexOf(ch)
  if (i < 0) i = GLYPHS.indexOf(' ')
  return [(i % 16) * GW, GY + (i >> 4) * GH]
}

// Text on a coloured plate, centred on (x, y), facing +z. ink: 0 light, 1 dark, 2 lit from inside.
// lamp: a sign lit from inside, which can be shot out
export function text(g, str, x, y, z, h, bg, { ink = 0, pad = .3, width = 0, grow = .35, lamp = 0 } = {}) {
  const i9 = g.ni
  const n9 = g.n
  const was = g.solid
  g.solid = false
  g.set(M.SIGN, bg, { ex: ink, rust: 0, grow })
  const w = h * .52
  const W = Math.max(width, str.length * w + h * pad * 2)
  const x0 = x - str.length * w / 2
  const y0 = y - h / 2
  const y1 = y + h / 2
  const quad = (a, b, c, d, ch) => {
    const [u, v] = cell(ch)
    g.quad([a, b, z], [c, b, z], [c, d, z], [a, d, z], [0, 0, 1], [(u + 3) / AT_W, (v + GH - 3) / AT_H,
      (u + GW - 3) / AT_W, (v + GH - 3) / AT_H, (u + GW - 3) / AT_W, (v + 3) / AT_H, (u + 3) / AT_W, (v + 3) / AT_H])
  }
  quad(x - W / 2, y0, x0, y1, ' ')
  quad(x0 + str.length * w, y0, x + W / 2, y1, ' ')
  for (let i = 0; i < str.length; i++) quad(x0 + i * w, y0, x0 + (i + 1) * w, y1, str[i])
  g.solid = was
  if (lamp && ink === 2) g.lit(M.SIGN, i9, n9)
  return W
}

const RANK = ['station', 'lift', 'arbor', 'drift', 'dock', 'cargobay', 'works', 'cinema', 'planetarium', 'mall',
  'diner', 'ladder', 'medbay', 'kitchen', 'galley', 'garden', 'reactor', 'machinehall', 'hold', 'mess', 'library',
  'observation', 'cryo', 'chapel', 'utility', 'engine', 'hydro', 'washroom', 'quarters', 'control', 'lab', 'workshop',
  'server', 'storage', 'lounge', 'office']

// For one corridor: what can be reached through each of its doors, nearest first.
function routes(room, doors) {
  const sx = secX(room.cx)
  const sz = secZ(room.cz)
  const L = layout(sx, room.cy, sz)
  const adj = new Map()
  const here = districtOf(sx, room.cy, sz)
  const idx = c => {
    const q = roomAt(...c)
    const i = q ? L.rooms.indexOf(q) : -1
    return i
  }
  const link = (a, b) => {
    if (!adj.has(a)) adj.set(a, [])
    adj.get(a).push(b)
  }
  for (const d of L.doors) {
    if (d.kind === 'vent') continue
    const a = idx(d.a)
    const b = idx(d.b)
    if (a >= 0 && b >= 0) {
      link(a, b)
      link(b, a)
    } else {
      const i = a >= 0 ? a : b
      const o = a >= 0 ? d.b : d.a
      const n = roomAt(...o)
      if (n && i >= 0) {
        const ox = secX(o[0])
        const oz = secZ(o[2])
        link(i, n.type === 'tram'
          ? ''
          : districtOf(ox, room.cy, oz) !== here || ox >> 1 !== sx >> 1 || oz !== sz
          ? sectionName(ox, room.cy, oz)
          : '')
      }
    }
  }
  // breadth first from every door at once keeps "nearest door" right
  const best = new Map()
  const dist = new Map([[room.i, 0]])
  const q = []
  for (const d of doors) {
    if (d.kind === 'vent') continue
    const a = idx(d.a)
    const b = idx(d.b)
    const n = a === room.i ? b : a
    const o = a === room.i ? d.b : d.a
    if (n >= 0) {
      q.push([n, d, 1])
    } else {
      for (const s of adj.get(room.i) || []) {
        if (typeof s === 'string' && s) {
          const ox = secX(o[0])
          const oz = secZ(o[2])
          if (s === sectionName(ox, room.cy, oz)) {
            if (!best.has(s)) best.set(s, { d, n: 1, far: 1 })
          }
        }
      }
    }
  }
  while (q.length) {
    const [i, d, n] = q.shift()
    if (dist.has(i)) continue
    dist.set(i, n)
    const t = L.rooms[i].pump ? 'ladder' : L.rooms[i].type
    const nm = nameOf(L.rooms[i])
    if (nm && !best.has(nm)) best.set(nm, { d, n, t })
    for (const k of adj.get(i) || []) {
      if (typeof k === 'string') { if (k && !best.has(k)) best.set(k, { d, n: n + 1, far: 1 }) }
      else if (!dist.has(k)) q.push([k, d, n + 1])
    }
  }
  return [...best].map(([name, v]) => ({ name, ...v,
    rank: v.far ? 3.5 : RANK.indexOf(v.t) < 0 ? 40 : RANK.indexOf(v.t) + v.n * .8 })
  ).sort((a, b) => a.rank - b.rank)
}

// Hanging boards along a corridor, a different list on each face.
export function hangSigns(g, room, doors, W, D, H, cond, lit, r, runs = []) {
  const X = room.along === 'x'
  const L = X ? W : D
  const n = L >= 20 ? 2 : L >= 10 ? 1 : 0
  if (!n) return
  const R = routes(room, doors)
  const sx = secX(room.cx)
  const sz = secZ(room.cz)
  const col = DISTRICTS[districtOf(sx, room.cy, sz)].col
  const off = X ? room.cx * CELL : room.cz * CELL
  const side = X ? 2 : 0
  const mid = (X ? room.cz : room.cx) + .5
  for (let k = 0; k < n; k++) {
    const s = L * (n === 1 ? .5 : k ? .74 : .26)
    const gone = r.chance({ kept: 0, worn: .06, green: .15, foul: .22 }[cond])
    const tilt = r.chance({ kept: 0, worn: .1, green: .3, foul: .4 }[cond]) ? r.r(-.16, .16) : 0
    if (gone) continue
    for (const face of [1, -1]) { // face: the viewer walks towards +s (1) or -s (-1)
      // what lies ahead along the whole corridor, with the distance: a hall is worth a sign long before one sees its
      // door
      const rows = []
      if (room.main) {
        const at = Math.floor(s / CELL)
        const names = new Set()
        const right = (X ? 1 : -1) * face
        for (const [q, m, t] of landmarks(room.cx + (X ? at : 0), room.cy, room.cz + (X ? 0 : at), X ? face : 0,
          X ? 0 : face))
        {
          const name = nameOf(q)
          if (!name || m < 4 || names.has(name) || rows.length > 2) continue
          names.add(name)
          rows.push([t && m < 9 ? t * right > 0 ? '→' : '←' : '↑', `${name} ${m} M`, lookOf(q).col])
        }
      }
      if (rows.length < 2) {
        for (const t of R) {
          const d = t.d
          const ax = d.a[0] !== d.b[0] ? 0 : 2
          const end = ax === (X ? 0 : 2)
          const c = X ? 0 : 2
          const p = (end ? Math.max(d.a[c], d.b[c]) : d.a[c] + .5) * CELL - off
          const ahead = (p - s) * face
          if (ahead < .8 || rows.length >= 3) continue
          let a = '↑'
          if (!end && ahead < 9) {
            const o = Math.floor(d.a[side]) === Math.floor(mid) ? d.b : d.a
            const right = (X ? 1 : -1) * face
            a = (o[side] + .5 - mid) * right > 0 ? '→' : '←'
          }
          rows.push([a, t.name])
        }
      }
      if (!rows.length) continue
      // below the pipes it would otherwise be cut by, but never where one walks into it
      g.push()
      X ? g.move(s, 0, D / 2).rotY(-face * Math.PI / 2) : g.move(W / 2, 0, s).rotY(face > 0 ? Math.PI : 0)
      g.rotZ(tilt)
      const h = .2
      const w = Math.max(...rows.map(q => q[1].length + 2)) * h * .52 + .16
      const under = runs.reduce(
        (y, [t, R]) => Math.abs(t - (X ? D : W) / 2) < w / 2 + R + .03 ? Math.min(y, H - .2 - R * 2.3) : y,
        H
      )
      const top = Math.min(H - .15, 2.82, Math.max(under, 2 + rows.length * h))
      const was = g.solid
      g.solid = false
      g.set(M.STEEL, [.9, .9, .9], { rust: .6 }).slab(-w / 2 - .02, top - rows.length * h - .03, 0, w / 2 + .02,
        top + .03, .025, .006)
      for (const q of [-w * .36, w * .36]) {
        g.cyl([q, top, .01], [q, H + .02, .01], .008, .008, 5, false)
      }
      g.solid = was
      rows.forEach((q, i) => {
        const y = top - h * (i + .5)
        text(g, q[0] + ' ' + q[1].padEnd(Math.round((w - .16) / h / .52) - 2), 0, y, .028, h,
          q[2] || (i === 0 ? col : col.map(v => v * .75)), { ink: lit ? 2 : 0, width: w, lamp: 1 })
      })
      g.pop()
    }
  }
}
