// Furniture that belongs to one kind of room and is written in its file (`pieces`, src/rooms). Whoever writes one only
// draws it. The rest is seen to here: dice of its own, so that nothing else in the room
// moves; that he bumps into it; that it stands with its back to the wall, or free in the middle; what he reads when he
// looks at it. What it needs (water, power) the planner reads by itself.
//   pieces: { kiln: { size: [wide, high, deep], needs: ['power'], once: 1, look: ['Kiln', 'What he thinks', 'and the
//     second time'], draw({ g, r, M }) { ... } } }
import { M } from './geo.js'
import { PROPS } from './props.js'
import { KINDS } from '../rooms/index.js'
import { diceFor } from '../lib/chance.js'

export const PIECES = Object.assign({}, ...Object.values(KINDS).map(k => k.pieces || {}))

for (const [name, piece] of Object.entries(PIECES)) {
  if (PROPS[name]) throw Error(`There is a piece called ${name} already`)
  const [w, h, d] = piece.size
  PROPS[name] = c => {
    const { g } = c
    const deep = g.stack.length
    const r = g.own(diceFor(name, c.seed, ...g.spot()), c)
    piece.draw({ ...c, g, r, M, on: c.lampState(.7) > 0 })
    while (g.stack.length > deep) g.pop()
    g.back()
    g.hit(0, h / 2, d / 2, w, h, d)
    if (piece.look) {
      c.use('look', [0, Math.min(1.3, h * .7), d], { what: name, label: piece.look[0] })
    }
  }
}
