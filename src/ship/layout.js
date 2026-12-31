// Asking about the ship: which room lies here, what doors and windows it has. The ship itself is planned in src/plan/
// and cut into sections by sections.js. No geometry here.
import { secX, secZ } from './core.js'
import { starts } from './plan.js'
import { sectionAt, roomIn } from './sections.js'

const NONE = { rooms: [], doors: [], panes: [] }
export const layout = (sx, sy, sz) => sectionAt(sx, sy, sz) || NONE
export const roomAt = (cx, cy, cz) => roomIn(cx, cy, cz)

export function roomById(id) {
  const [sx, sy, sz, i] = id.split(',').map(Number)
  return layout(sx, sy, sz).rooms[i]
}

export const panesOf = room =>
  room._panes ||= (layout(secX(room.cx), room.cy, secZ(room.cz)).panes || []).filter(pane =>
    [pane.from, pane.to].some(end =>
      end[0] >= room.cx && end[0] < room.cx + room.width && end[2] >= room.cz && end[2] < room.cz + room.depth
    )
  )

// All doors touching a room (including ones listed by neighbouring sections), deduplicated by key.
export function doorsOf(room) {
  if (room._doors) return room._doors
  const out = new Map()
  const sx = secX(room.cx)
  const sz = secZ(room.cz)
  const inside = from =>
    from[0] >= room.cx && from[0] < room.cx + room.width && from[2] >= room.cz && from[2] < room.cz + room.depth &&
    from[1] === room.cy
  for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
    for (const door of layout(sx + dx, room.cy, sz + dz).doors) {
      if (inside(door.from) || inside(door.to)) {
        if (!out.has(door.key)) out.set(door.key, door)
      }
    }
  }
  return room._doors = [...out.values()]
}

// the suspension bay of this life
export const startRoom = (number = 0) => layout(...starts()[number] || starts()[0]).rooms.find(room => room.start)
