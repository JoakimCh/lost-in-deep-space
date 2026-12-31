// Asking about the ship: which room lies here, what doors and windows it has. The ship itself is planned in src/plan/
// and cut into sections by sections.js. No geometry here.
import { secX, secZ } from './core.js'
import { starts } from './plan.js'
import { sectionAt, roomIn } from './sections.js'

const NONE = { rooms: [], doors: [], panes: [] }
export const layout = (sx, sy, sz) => sectionAt(sx, sy, sz) || NONE
export const roomAt = (cx, cy, cz) => roomIn(cx, cy, cz)

export function roomById(id) {
  const [a, b, c, i] = id.split(',').map(Number)
  return layout(a, b, c).rooms[i]
}

export const panesOf = q =>
  q._panes ||= (layout(secX(q.cx), q.cy, secZ(q.cz)).panes || []).filter(d =>
    [d.a, d.b].some(c => c[0] >= q.cx && c[0] < q.cx + q.w && c[2] >= q.cz && c[2] < q.cz + q.d)
  )

// All doors touching a room (including ones listed by neighbouring sections), deduplicated by key.
export function doorsOf(room) {
  if (room._doors) return room._doors
  const out = new Map()
  const sx = secX(room.cx)
  const sz = secZ(room.cz)
  const inside = c =>
    c[0] >= room.cx && c[0] < room.cx + room.w && c[2] >= room.cz && c[2] < room.cz + room.d && c[1] === room.cy
  for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
    for (const d of layout(sx + dx, room.cy, sz + dz).doors) {
      if (inside(d.a) || inside(d.b)) {
        if (!out.has(d.key)) out.set(d.key, d)
      }
    }
  }
  return room._doors = [...out.values()]
}

// the suspension bay of this life
export const startRoom = (n = 0) => layout(...starts()[n] || starts()[0]).rooms.find(r => r.start)
