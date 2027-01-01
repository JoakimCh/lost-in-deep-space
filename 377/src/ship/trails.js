// The coloured lines through the medical decks, painted by the yard and walked on for three hundred years, and the
// boards that say which leads where. The planner lays them (src/plan/trails.js).
import { MATERIAL } from './geo.js'
import { CELL } from './core.js'
import { text } from './signs.js'
import { TRAILS, LANE, laneAt, sidesOf } from '../plan/trails.js'

const { PANEL, STEEL } = MATERIAL

// gone: how much of the paint is worn off, 0 to 1
export function floorLines({ geo, dice, room, put, gone }) {
  const HALF_LINE = LANE / 2
  for (const [x, z, bits] of room.trails) {
    TRAILS.forEach(({ paint }, index) => {
      const sides = sidesOf(bits, index)
      const lane = laneAt(index)
      const farX = (x - room.cx) * CELL
      const farZ = (z - room.cz) * CELL
      const y = .012 + index * .001
      if (!sides) return
      const piece = (from, to, along) => {
        const shade = dice.between(.75, 1.1)
        const off = dice.random() < gone * (Math.abs((from + to) / 2 - 2) < 1 ? 1.3 : .7)
        if (off) return
        geo.set(PANEL, paint.map(v => v * shade), { rust: .75, grow: .5 })
        const [x0, z0, x1, z1] = along
          ? [farX + from, farZ + lane - HALF_LINE, farX + to, farZ + lane + HALF_LINE]
          : [farX + lane - HALF_LINE, farZ + from, farX + lane + HALF_LINE, farZ + to]
        put([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], [x0, z1, x1, z1, x1, z0, x0, z0])
      }
      for (let side = 0; side < 4; side++) {
        if (sides >> side & 1) {
          const [from, to] = side & 1 ? [lane + HALF_LINE, CELL] : [0, lane - HALF_LINE]
          const count = 4
          for (let i = 0; i < count; i++)
            piece(from + (to - from) * i / count, from + (to - from) * (i + 1) / count, side < 2)
        }
      }
      piece(lane - HALF_LINE, lane + HALF_LINE, true)
    })
  }
}

export function lineBoard(site, geo, room, part) { // enamel on steel, at the height of the eyes
  const tall = .115
  const rowCount = part.rows.length
  const width = 1.42
  const top = 1.98
  const row = .17
  const height = row * (rowCount + 1)
  const solid = geo.solid
  const plate = [.03, .05, .06]
  const chars = Math.floor((width - .34) / tall / .52)
  geo.solid = false
  geo.set(STEEL, [.7, .7, .7], { rust: .6 }).slab(-width / 2 - .02, top - height - .02, 0, width / 2 + .02, top + .02,
    .016, .004)
  geo.set(PANEL, plate, { rust: .2, grow: .2 }).slab(-width / 2, top - height, .01, width / 2, top, .018, .002)
  text(geo, 'FOLLOW THE LINE', 0, top - row / 2, .0195, tall, plate, { pad: 0, width: width - .02 })
  part.rows.forEach(({ key, metres }, i) => {
    const y = top - row * (i + 1.5)
    const trail = TRAILS[key]
    const far = metres + ' M'
    geo.set(PANEL, trail.paint, { rust: .4, grow: .2 }).slab(-width / 2 + .05, y - .05, .017, -width / 2 + .24, y + .05,
      .023, .002)
    text(geo, trail.name.padEnd(chars - far.length) + far, .13, y, .0195, tall, plate, { pad: 0 })
  })
  geo.solid = solid
  site.use('look', [0, top - height / 2, .1], { what: 'lines', label: 'The board' })
}
