// The coloured lines through the medical decks, painted by the yard and walked on for three hundred years, and the
// boards that say which leads where. The planner lays them (src/plan/trails.js).
import { M } from './geo.js'
import { CELL } from './core.js'
import { text } from './signs.js'
import { TRAILS, LANE, laneAt, sidesOf } from '../plan/trails.js'

const { PANEL, STEEL } = M

// gone: how much of the paint is worn off, 0 to 1
export function floorLines({ g, r, room, put, gone }) {
  const h = LANE / 2
  for (const [x, z, bits] of room.trails) {
    TRAILS.forEach(({ paint }, k) => {
      const s = sidesOf(bits, k)
      const c = laneAt(k)
      const X = (x - room.cx) * CELL
      const Z = (z - room.cz) * CELL
      const y = .012 + k * .001
      if (!s) return
      const piece = (a, b, along) => {
        const t = r.r(.75, 1.1)
        const off = r.f() < gone * (Math.abs((a + b) / 2 - 2) < 1 ? 1.3 : .7)
        if (off) return
        g.set(PANEL, paint.map(v => v * t), { rust: .75, grow: .5 })
        const [x0, z0, x1, z1] = along ? [X + a, Z + c - h, X + b, Z + c + h] : [X + c - h, Z + a, X + c + h, Z + b]
        put([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], [x0, z1, x1, z1, x1, z0, x0, z0])
      }
      for (let q = 0; q < 4; q++) {
        if (s >> q & 1) {
          const [a, b] = q & 1 ? [c + h, CELL] : [0, c - h]
          const n = 4
          for (let i = 0; i < n; i++) piece(a + (b - a) * i / n, a + (b - a) * (i + 1) / n, q < 2)
        }
      }
      piece(c - h, c + h, true)
    })
  }
}

export function lineBoard(c, g, r, part) { // enamel on steel, at the height of the eyes
  const h = .115
  const n = part.rows.length
  const w = 1.42
  const top = 1.98
  const row = .17
  const H = row * (n + 1)
  const s = g.solid
  const plate = [.03, .05, .06]
  const chars = Math.floor((w - .34) / h / .52)
  g.solid = false
  g.set(STEEL, [.7, .7, .7], { rust: .6 }).slab(-w / 2 - .02, top - H - .02, 0, w / 2 + .02, top + .02, .016, .004)
  g.set(PANEL, plate, { rust: .2, grow: .2 }).slab(-w / 2, top - H, .01, w / 2, top, .018, .002)
  text(g, 'FOLLOW THE LINE', 0, top - row / 2, .0195, h, plate, { pad: 0, width: w - .02 })
  part.rows.forEach(({ k, metres }, i) => {
    const y = top - row * (i + 1.5)
    const t = TRAILS[k]
    const far = metres + ' M'
    g.set(PANEL, t.paint, { rust: .4, grow: .2 }).slab(-w / 2 + .05, y - .05, .017, -w / 2 + .24, y + .05, .023, .002)
    text(g, t.name.padEnd(chars - far.length) + far, .13, y, .0195, h, plate, { pad: 0 })
  })
  g.solid = s
  c.use('look', [0, top - H / 2, .1], { what: 'lines', label: 'The board' })
}
