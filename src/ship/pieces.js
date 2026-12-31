// Furniture that belongs to one kind of room and is written in its file (`pieces`, src/rooms). Whoever writes one only
// draws it. The rest is seen to here: dice of its own, so that nothing else in the room
// moves; that he bumps into it; that it stands with its back to the wall, or free in the middle; what he reads when he
// looks at it. What it needs (water, power) the planner reads by itself.
//   pieces: { kiln: { size: [wide, high, deep], needs: ['power'], once: 1, look: ['Kiln', 'What he thinks', 'and the
//     second time'], draw({ geo, dice, MATERIAL }) { ... } } }
import { MATERIAL } from './geo.js'
import { PROPS } from './props.js'
import { KINDS } from '../rooms/index.js'
import { diceFor } from '../lib/chance.js'

export const PIECES = Object.assign({}, ...Object.values(KINDS).map(kind => kind.pieces || {}))

for (const [name, piece] of Object.entries(PIECES)) {
  if (PROPS[name]) throw Error(`There is a piece called ${name} already`)
  const [width, height, depth] = piece.size
  PROPS[name] = site => {
    const { geo } = site
    const deep = geo.stack.length
    const dice = geo.own(diceFor(name, site.seed, ...geo.spot()), site)
    piece.draw({ ...site, geo, dice, MATERIAL, on: site.lampState(.7) > 0 })
    while (geo.stack.length > deep) geo.pop()
    geo.back()
    geo.hit(0, height / 2, depth / 2, width, height, depth)
    if (piece.look) {
      site.use('look', [0, Math.min(1.3, height * .7), depth], { what: name, label: piece.look[0] })
    }
  }
}
