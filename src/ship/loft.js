// The small air ducts above the ceiling of the corridors, high enough to crawl in. The plan (lofts in src/plan/air.js)
// says through which cells they run and
// where a grating lies in the floor. Light falls up through the gratings. He gets in and out there: a ladder is folded
// up underneath (game/loft.js).
import { MATERIAL } from './geo.js'
import { CELL } from './core.js'
import { loftLair } from './lair.js'
import { PLAN } from './sections.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, DIRT } = MATERIAL
const NEXT = [[-1, 0], [1, 0], [0, -1], [0, 1]]
// half its width; above the deck its floor, its roof and the middle between them; half of what it is high; half a grating
export const LOFT = { wide: .4, floor: 3.4, roof: 4.46, middle: 3.93, high: .53, hole: .34 }
const cell = (room, i, j) => room.cx + i + PLAN.cellsLong * (room.cz + j + PLAN.cellsWide * room.cy)

// The gratings over this piece of corridor: [{ x, z, name, dir }], dir: along the duct, away from the middle of the
// cell. Between two beams, clear of lamps and signs
export function gratings(room, width, depth) {
  if (!PLAN?.air || room.type !== 'corridor') return []
  const alongX = room.along === 'x'
  const long = alongX ? width : depth
  const layers = long >= 20 ? 2 : long >= 10 ? 1 : 0
  const busy = []
  for (let index = Math.min(long / 2, 2.5); index < long; index += 5) busy.push(index)
  for (let index = 0; index < layers; index++) busy.push(long * (layers === 1 ? .5 : index ? .74 : .26))
  const out = []
  for (const grille of PLAN.air.grilles) {
    if (grille.deck !== room.cy || grille.x < room.cx || grille.x >= room.cx + room.width || grille.z < room.cz ||
      grille.z >= room.cz + room.depth)
    {
      continue
    }
    const used = PLAN.air.used[grille.cell]
    const hand = ((alongX ? grille.x - room.cx : grille.z - room.cz) + .5) * CELL
    const away = ((alongX ? grille.z - room.cz : grille.x - room.cx) + .5) * CELL
    for (const index of alongX ? [1, 0] : [3, 2]) {
      const side = index & 1 ? 1 : -1
      const end = hand + side
      if (!(used >> index & 1) || busy.some(spot => Math.abs(spot - end) < .62)) continue
      out.push({ x: alongX ? end : away, z: alongX ? away : end, name: grille.name,
        dir: [NEXT[index][0], NEXT[index][1]] })
      break
    }
  }
  return out
}

export function loft({ geo, room, cond, height: roomHeight, site }, holes) {
  if (!PLAN?.air || room.type !== 'corridor') return
  const { wide: half, floor, roof, hole: halfHole } = LOFT
  const dice = diceFor('loft', room.seed)
  const was = [geo.dice, geo.solid]
  const rust = { kept: .05, worn: .3, green: .35, foul: .7 }[cond]
  const ZINC = [1.02, 1.05, 1.07]
  const finish = { rust, grow: rust * .3 }
  geo.dice = dice
  for (let i = 0; i < room.width; i++) {
    for (let j = 0; j < room.depth; j++) {
      const bits = PLAN.air.used[cell(room, i, j)]
      if (!bits) continue
      const x = (i + .5) * CELL
      const z = (j + .5) * CELL
      // a length of duct along x (axis 0) or z, from from to to seen from the middle. side: which of its walls stand
      const box = (axis, from, to, side) => {
        const board = (u0, y, v0, u1, top, v1, bevel = .004) =>
          axis
            ? geo.slab(x + v0, y, z + u0, x + v1, top, z + u1, bevel)
            : geo.slab(x + u0, y, z + v0, x + u1, top, z + v1, bevel)
        const hit = (u0, y, v0, u1, top, v1) =>
          axis
            ? geo.hit(x + (v0 + v1) / 2, (y + top) / 2, z + (u0 + u1) / 2, v1 - v0, top - y, u1 - u0)
            : geo.hit(x + (u0 + u1) / 2, (y + top) / 2, z + (v0 + v1) / 2, u1 - u0, top - y, v1 - v0)
        const hole = holes.find(hole =>
          axis
            ? Math.abs(hole.x - x) < .1 && hole.z - z > from && hole.z - z < to
            : Math.abs(hole.z - z) < .1 && hole.x - x > from && hole.x - x < to
        )
        const place = hole && (axis ? hole.z - z : hole.x - x)
        geo.solid = false
        const tint = ZINC.map(v => v * dice.between(.9, 1.04))
        geo.set(STEEL, tint, finish)
        if (hole) {
          board(from, floor - .03, -half, place - halfHole, floor, half)
          board(place + halfHole, floor - .03, -half, to, floor, half)
          for (const side of [-1, 1]) {
            board(place - halfHole, floor - .03, Math.min(side * halfHole, side * half), place + halfHole, floor,
              Math.max(side * halfHole, side * half))
          }
        } else {
          board(from, floor - .03, -half, to, floor, half)
        }
        board(from - .02, roof, -half - .03, to + .02, roof + .02, half + .03)
        for (const index of [0, 1]) {
          if (side[index])
            board(from, floor - .03, index ? half : -half - .02, to, roof + .015, index ? half + .02 : -half)
        }
        hit(from, floor - .04, -half, to, floor, half)
        hit(from, roof, -half, to, roof + .2, half)
        for (const index of [0, 1]) {
          if (side[index])
            hit(from, floor, index ? half : -half - .06, to, roof, index ? half + .06 : -half)
        }
        // the flanges between its lengths
        if (to - from > .9) {
          geo.set(STEEL, ZINC.map(v => v * .7), { rust: Math.min(1, rust * 1.5), grow: 0 })
          for (let u = from + .5; u < to; u += 1) {
            if (hole && Math.abs(u - place) < halfHole + .06) continue
            board(u - .02, floor, -half, u + .02, floor + .012, half, .003)
            board(u - .02, roof - .012, -half, u + .02, roof, half, .003)
            for (const side of [-1, 1]) {
              board(u - .02, floor, Math.min(side * half, side * (half - .012)), u + .02, roof,
                Math.max(side * half, side * (half - .012)), .003)
            }
          }
        }
        // dust that has rolled itself up
        if (to - from > .9) {
          for (let index = dice.whole(0, 3); index--;) {
            const u = dice.between(from, to)
            const v = dice.between(-half + .06, half - .06)
            const radiusX = dice.between(.05, .16)
            if (hole && Math.abs(u - place) < halfHole + .2) continue
            geo.set(DIRT, [.7, .68, .64], { grow: 0, rust: 0 }).blob(axis ? x + v : x + u, floor, axis ? z + u : z + v,
              radiusX, .012, radiusX * .7, 8, .3)
          }
        }
      }
      const isOpen = way => bits >> way & 1
      box(0, -half, half, [0, 0])
      for (let way = 0; way < 4; way++) {
        const axis = way >> 1
        const deep = way & 1 ? 1 : -1
        if (isOpen(way)) {
          box(axis, deep > 0 ? half : -CELL / 2, deep > 0 ? CELL / 2 : -half, [1, 1])
        } else {
          geo.solid = false
          geo.set(STEEL, ZINC, finish)
          const inner = Math.min(deep * half, deep * (half + .02))
          const depth = Math.max(deep * half, deep * (half + .02))
          axis
            ? geo.slab(x - half - .02, floor - .03, z + inner, x + half + .02, roof + .015, z + depth, .004)
            : geo.slab(x + inner, floor - .03, z - half - .02, x + depth, roof + .015, z + half + .02, .004)
          axis
            ? geo.hit(x, (floor + roof) / 2, z + deep * (half + .03), 2 * half, roof - floor, .06)
            : geo.hit(x + deep * (half + .03), (floor + roof) / 2, z, .06, roof - floor, 2 * half)
        }
      }
    }
  }
  for (const hole of holes) { // the frame, up through the ceiling
    geo.solid = false
    geo.set(CERAMIC, [.88, .88, .85], { rust: rust * .4, grow: rust * .3, variant: 2 })
    for (const side of [-1, 1]) {
      const inner = Math.min(side * halfHole, side * (halfHole + .05))
      const width = Math.max(side * halfHole, side * (halfHole + .05))
      geo.slab(hole.x + inner, roomHeight - .03, hole.z - halfHole - .05, hole.x + width, floor,
        hole.z + halfHole + .05, .008).slab(hole.x - halfHole, roomHeight - .03, hole.z + inner, hole.x + halfHole,
          floor, hole.z + width, .008)
    }
  }
  if (room.loftLair) loftLair(geo, diceFor('loft lair', room.seed), room, holes)
  ;[geo.dice, geo.solid] = was
}
