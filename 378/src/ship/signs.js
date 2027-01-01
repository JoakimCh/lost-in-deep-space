// Wayfinding. Every sign is computed from the real doors, so an arrow always tells the truth.
import { CELL, secX, secZ } from './core.js'
import { landmarks } from './sections.js'
import { MATERIAL } from './geo.js'
import { layout, roomAt } from './layout.js'
import { nameOf, lookOf, sectionName, districtOf, DISTRICTS } from './plan.js'
import { each } from '../rooms/index.js'

// 16 per row in the atlas
export const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-./:'?!+ ←→↑↓"
const AT_W = 1024
const AT_H = 2560
const GLYPH_WIDE = 64
const GLYPH_HIGH = 128
const GLYPH_ROW = 2048

const cell = letter => {
  let i = GLYPHS.indexOf(letter)
  if (i < 0) i = GLYPHS.indexOf(' ')
  return [(i % 16) * GLYPH_WIDE, GLYPH_ROW + (i >> 4) * GLYPH_HIGH]
}

// Text on a coloured plate, centred on (x, y), facing +z. ink: 0 light, 1 dark, 2 lit from inside.
// lamp: a sign lit from inside, which can be shot out
// ink: 0 pale, 1 black, 2 lit from inside. Left out, it is the one that can be read on this plate
export function text(geo, str, x, y, z, height, back, { ink, pad = .3, width = 0, grow = .35, lamp = 0 } = {}) {
  ink ??= !lamp && back[0] * .21 + back[1] * .72 + back[2] * .07 > .36 ? 1 : 0
  const indexCount = geo.indexCount
  const firstVertex = geo.vertexCount
  const was = geo.solid
  geo.solid = false
  geo.set(MATERIAL.SIGN, back, { variant: ink, rust: 0, grow })
  const letterWide = height * .52
  const fullWidth = Math.max(width, str.length * letterWide + height * pad * 2)
  const x0 = x - str.length * letterWide / 2
  const y0 = y - height / 2
  const y1 = y + height / 2
  const quad = (left, bottom, right, top, letter) => {
    const [u, v] = cell(letter)
    geo.quad([left, bottom, z], [right, bottom, z], [right, top, z], [left, top, z], [0, 0, 1], [
      (u + 3) / AT_W,
      (v + GLYPH_HIGH - 3) / AT_H,
      (u + GLYPH_WIDE - 3) / AT_W,
      (v + GLYPH_HIGH - 3) / AT_H,
      (u + GLYPH_WIDE - 3) / AT_W,
      (v + 3) / AT_H,
      (u + 3) / AT_W,
      (v + 3) / AT_H
    ])
  }
  quad(x - fullWidth / 2, y0, x0, y1, ' ')
  quad(x0 + str.length * letterWide, y0, x + fullWidth / 2, y1, ' ')
  for (let i = 0; i < str.length; i++) quad(x0 + i * letterWide, y0, x0 + (i + 1) * letterWide, y1, str[i])
  geo.solid = was
  if (lamp && ink === 2) geo.lit(MATERIAL.SIGN, indexCount, firstVertex)
  return fullWidth
}

// the worthiest first; 40 for what no file puts in order
const RANK = each('rank')

// For one corridor: what can be reached through each of its doors, nearest first.
function routes(room, doors) {
  const sx = secX(room.cx)
  const sz = secZ(room.cz)
  const section = layout(sx, room.cy, sz)
  const adj = new Map()
  const here = districtOf(sx, room.cy, sz)
  const roomNumber = from => {
    const room = roomAt(...from)
    const i = room ? section.rooms.indexOf(room) : -1
    return i
  }
  const link = (from, to) => {
    if (!adj.has(from)) adj.set(from, [])
    adj.get(from).push(to)
  }
  for (const door of section.doors) {
    if (door.kind === 'vent') continue
    const key = roomNumber(door.from)
    const innerNext = roomNumber(door.to)
    if (key >= 0 && innerNext >= 0) {
      link(key, innerNext)
      link(innerNext, key)
    } else {
      const i = key >= 0 ? key : innerNext
      const next = key >= 0 ? door.to : door.from
      const nearRoom = roomAt(...next)
      if (nearRoom && i >= 0) {
        const width = secX(next[0])
        const depth = secZ(next[2])
        link(i, nearRoom.type === 'tram'
          ? ''
          : districtOf(width, room.cy, depth) !== here || width >> 1 !== sx >> 1 || depth !== sz
          ? sectionName(width, room.cy, depth)
          : '')
      }
    }
  }
  // breadth first from every door at once keeps "nearest door" right
  const best = new Map()
  const dist = new Map([[room.index, 0]])
  const queue = []
  for (const door of doors) {
    if (door.kind === 'vent') continue
    const from = roomNumber(door.from)
    const to = roomNumber(door.to)
    const there = from === room.index ? to : from
    const next = from === room.index ? door.to : door.from
    if (there >= 0) {
      queue.push([there, door, 1])
    } else {
      for (const key of adj.get(room.index) || []) {
        if (typeof key === 'string' && key) {
          const sx = secX(next[0])
          const sz = secZ(next[2])
          if (key === sectionName(sx, room.cy, sz)) {
            if (!best.has(key)) best.set(key, { door, n: 1, far: 1 })
          }
        }
      }
    }
  }
  while (queue.length) {
    const [i, door, there] = queue.shift()
    if (dist.has(i)) continue
    dist.set(i, there)
    const type = section.rooms[i].pump ? 'ladder' : section.rooms[i].type
    const name = nameOf(section.rooms[i])
    if (name && !best.has(name)) best.set(name, { door, there, type })
    for (const key of adj.get(i) || []) {
      if (typeof key === 'string') { if (key && !best.has(key)) best.set(key, { door, n: there + 1, far: 1 }) }
      else if (!dist.has(key)) queue.push([key, door, there + 1])
    }
  }
  return [...best].map(([name, v]) => ({ name, ...v,
    rank: v.far ? 3.5 : v.type in RANK ? RANK[v.type] + v.there * .8 : 40 })
  ).sort((a, b) => a.rank - b.rank)
}

const HEADROOM = 2.2 // metres under a hanging board: nobody walks into it

// Hanging boards along a corridor: one board, with a different list on each face.
export function hangSigns(geo, room, doors, wide, depth, high, cond, lit, dice, runs = []) {
  const alongX = room.along === 'x'
  const long = alongX ? wide : depth
  const boards = long >= 20 ? 2 : long >= 10 ? 1 : 0
  if (!boards) return
  const otherRoutes = routes(room, doors)
  const sx = secX(room.cx)
  const sz = secZ(room.cz)
  const col = DISTRICTS[districtOf(sx, room.cy, sz)].color
  const off = alongX ? room.cx * CELL : room.cz * CELL
  const side = alongX ? 2 : 0
  const mid = (alongX ? room.cz : room.cx) + .5
  for (let index = 0; index < boards; index++) {
    const along = long * (boards === 1 ? .5 : index ? .74 : .26)
    const gone = dice.chance({ kept: 0, worn: .06, green: .15, foul: .22 }[cond])
    const tilt = dice.chance({ kept: 0, worn: .1, green: .3, foul: .4 }[cond]) ? dice.between(-.16, .16) : 0
    if (gone) continue
    const lists = [1, -1].map(face => { // face: the viewer walks towards +s (1) or -s (-1)
      // what lies ahead along the whole corridor, with the distance: a hall is worth a sign long before one sees its
      // door
      const rows = []
      if (room.main) {
        const at = Math.floor(along / CELL)
        const names = new Set()
        const right = (alongX ? 1 : -1) * face
        for (const [nearRoom, away, amount] of landmarks(room.cx + (alongX ? at : 0), room.cy,
          room.cz + (alongX ? 0 : at), alongX ? face : 0, alongX ? 0 : face))
        {
          const name = nameOf(nearRoom)
          if (!name || away < 4 || names.has(name) || rows.length > 2) continue
          names.add(name)
          rows.push([amount && away < 9 ? amount * right > 0 ? '→' : '←' : '↑', `${name} ${away} M`,
            lookOf(nearRoom).color])
        }
      }
      if (rows.length < 2) {
        for (const route of otherRoutes) {
          const door = route.door
          const innerAxis = door.from[0] !== door.to[0] ? 0 : 2
          const end = innerAxis === (alongX ? 0 : 2)
          const axis = alongX ? 0 : 2
          const at = (end ? Math.max(door.from[axis], door.to[axis]) : door.from[axis] + .5) * CELL - off
          const ahead = (at - along) * face
          if (ahead < .8 || rows.length >= 3) continue
          let arrow = '↑'
          if (!end && ahead < 9) {
            const next = Math.floor(door.from[side]) === Math.floor(mid) ? door.to : door.from
            const right = (alongX ? 1 : -1) * face
            arrow = (next[side] + .5 - mid) * right > 0 ? '→' : '←'
          }
          rows.push([arrow, route.name])
        }
      }
      return rows
    })
    const count = Math.max(...lists.map(rows => rows.length))
    if (!count) continue
    const height = .16
    const width = Math.max(...lists.flat().map(row => row[1].length + 2)) * height * .52 + .16
    // below the pipes it would otherwise be cut by, but never where one walks into it
    const under = runs.reduce(
      (sum, [place, radius]) =>
        Math.abs(place - (alongX ? depth : wide) / 2) < width / 2 + radius + .03
          ? Math.min(sum, high - .2 - radius * 2.3)
          : sum,
      high
    )
    const top = Math.min(high - .15, 2.82, Math.max(under, HEADROOM + .03 + count * height))
    geo.push()
    alongX
      ? geo.move(along, 0, depth / 2).rotY(-Math.PI / 2)
      : geo.move(wide / 2, 0, along).rotY(Math.PI)
    geo.rotZ(tilt)
    const was = geo.solid
    geo.solid = false
    geo.set(MATERIAL.STEEL, [.9, .9, .9], { rust: .6 }).slab(-width / 2 - .02, top - count * height - .03, -.025,
      width / 2 + .02, top + .03, .025, .006)
    for (const place of [-width * .36, width * .36]) {
      geo.cyl([place, top, 0], [place, high + .02, 0], .008, .008, 5, false)
    }
    geo.solid = was
    for (const rows of lists) {
      // the shorter list leaves the rest of its face blank
      for (let i = 0; i < count; i++) {
        const [arrow, name, own] = rows[i] || ['', '']
        text(geo, (arrow + ' ' + name).padEnd(Math.round((width - .16) / height / .52)), 0, top - height * (i + .5),
          .028, height, own || (i === 0 ? col : col.map(v => v * .75)), { ink: lit ? 2 : 0, width, lamp: 1 })
      }
      geo.rotY(Math.PI)
    }
    geo.pop()
  }
}
