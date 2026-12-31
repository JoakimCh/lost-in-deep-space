// What comes last: cobwebs, screens, ribs, rails, robot hatches, puddles, lost toys.
// One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.
import { diceFor } from '../../lib/chance.js'
import { KINDS } from '../../rooms/index.js'
import { homes } from '../bots.js'
import { pipe } from '../fittings.js'
import { MATERIAL } from '../geo.js'
import { leaks } from '../leak.js'
import { guides } from '../modern.js'
import { cobwebs, nest } from '../nest.js'
import { rail } from '../rail.js'
import { wallscreens } from '../screens.js'
import { airways } from '../vents.js'

const { STEEL } = MATERIAL

export function extras(build) {
  const { room, live, isTram, geo, fullWidth, fullDepth, corr, condName, runs, duct, thick, fullHeight, wet, uses,
    surfs, tears, hung, mapsAt, site, plant, meets, sides, crossing, service, ways, back, inWall, ribs, signs, pipes,
    nearFrame, plates, slots, patchy, uvo, floors } = build
  if (room.height === 1 && room.type !== 'ladder' && !duct && !isTram) {
    cobwebs({ geo, room, width: fullWidth, depth: fullDepth, height: fullHeight, thick, condName })
  }

  // before anything is hung on the walls
  const { eggs, spots, brood } = nest({ geo, room, width: fullWidth, depth: fullDepth, thick, crossing, sides, inWall,
    plant, surfs, none: room.type === 'ladder' || duct || isTram })

  // a welder does not climb about on the signs
  const gone = tears.slice()
  {
    const whole = tears.filter(tear =>
      !plates.some(([other, length]) => Math.hypot(other[0] - tear.pos[0], other[2] - tear.pos[2]) < length + .1) &&
      !uses.some(use => Math.hypot(use.pos[0] - tear.pos[0], use.pos[2] - tear.pos[2]) < 1.3)
    )
    tears.length = 0
    tears.push(...whole)
  }
  if (!isTram) guides({ site, geo, room, thick, sides, inWall, wet, cond: condName, live })
  if (!duct && !isTram) {
    airways({ site, geo, room, width: fullWidth, depth: fullDepth, height: fullHeight, thick, sides, wet })
  }
  if (!duct && !isTram && room.type !== 'quiet') {
    wallscreens({ nearFrame, site, geo, room, width: fullWidth, depth: fullDepth, thick, inWall, wet, sides,
      cond: condName, tears: gone, uses, hung, maps: mapsAt, plates, slots })
  }
  // now the ribs, but never through a sign, a board, a shelf or anything else that came to hang or stand there
  {
    const kept = []
    const skip = new Set([MATERIAL.LEAF, MATERIAL.FUR, MATERIAL.WATER, MATERIAL.BARK])
    const pos = geo.pos
    const idx = geo.idx
    geo.dice = diceFor('ribs', room.seed)
    geo.solid = true
    const boxes = ribs.map(([matrix, x]) => {
      geo.push()
      geo.matrix = matrix
      const box = geo.aabb(x, 1.3, thick + .035, .1, 2.1, .07)
      geo.pop()
      return box
    })
    if (boxes.length) {
      for (let corner = build.shell; corner < geo.indexCount; corner += 3) {
        const pipe = pipes.find(pipe => corner >= pipe[0] && corner < pipe[1])
        if (pipe) {
          corner = pipe[1] - 3
          continue
        }
        const cornerA = idx[corner] * 3
        const cornerB = idx[corner + 1] * 3
        const cornerC = idx[corner + 2] * 3
        if (skip.has(geo.mat[idx[corner] * 4])) continue
        for (let index = 0; index < boxes.length; index++) {
          const box = boxes[index]
          if (kept[index]) continue
          let hit = 1
          for (let j = 0; j < 3 && hit; j++) {
            if (Math.max(pos[cornerA + j], pos[cornerB + j], pos[cornerC + j]) < box[j] ||
              Math.min(pos[cornerA + j], pos[cornerB + j], pos[cornerC + j]) > box[j + 3])
            {
              hit = 0
            }
          }
          if (hit) kept[index] = 1
        }
      }
    }
    ribs.forEach(([matrix, x], index) => {
      const box = boxes[index]
      if (kept[index] || signs.some(sign => [0, 1, 2].every(j => sign[j] < box[j + 3] && sign[j + 3] > box[j]))) {
        return
      }
      if (site.keep) {
        geo.push()
        geo.matrix = matrix
        const draw = geo.aabb(x, fullHeight / 2, thick, .1, fullHeight, .3)
        geo.pop()
        if (site.keep.some(to => [0, 1, 2].every(j => to[j] < draw[j + 3] && to[j + 3] > draw[j]))) return
      }
      geo.push()
      geo.matrix = matrix
      geo.set(STEEL, [.75, .73, .7], { rust: .85, grow: .5 }).slab(x - .05, 0, thick - .05, x + .05, fullHeight,
        thick + .09, .018)
      geo.pop()
    })
    geo.ribs = [ribs.length, kept.filter(Boolean).length]
  }
  if (KINDS[room.type].rail && room.height === 1 && Math.max(fullWidth, fullDepth) >= 8 &&
    Math.min(fullWidth, fullDepth) >= 4 && !wet && !room.nest &&
    !room.pump && (condName !== 'foul' || site.mend))
  {
    const dice = diceFor('ceiling rail', room.seed)
    if (site.mend || dice.chance(condName === 'kept' ? .5 : .28)) {
      build.track = rail({ over: site.mend, job: site.job, tray: site.tray, geo, height: fullHeight, thick,
        width: fullWidth, depth: fullDepth, dice, runs,
        alongX: room.along ? room.along === 'x' : fullWidth >= fullDepth })
    }
  }
  // a wind-up toy left on the floor
  {
    const toy = KINDS[room.type].toy
    const dice = diceFor('lost toy', room.seed)
    if (toy && !wet && !room.nest && dice.chance(toy)) {
      const kind = dice.chance(.55) ? 'tin' : 'duck'
      site.balls.push({ kind,
        spots: Array.from({ length: 14 },
          () => [thick + .4 + dice.random() * (fullWidth - 2 * thick - .8),
            thick + .4 + dice.random() * (fullDepth - 2 * thick - .8)]), size: dice.random() * 30 })
    }
  }
  if (corr && !duct && Math.max(fullWidth, fullDepth) >= 16 && !wet && !room.nest) {
    const dice = diceFor('red ball', room.seed)
    if (dice.chance(.16)) {
      site.balls.push({ kind: 'red',
        pos: [thick + .5 + dice.random() * (fullWidth - 2 * thick - 1), 0,
          thick + .5 + dice.random() * (fullDepth - 2 * thick - 1)], seed: dice.random() * 30 })
    }
  }
  const hatches = duct || isTram || room.type === 'quiet'
    ? []
    : homes({ nearFrame, service: service ? [service, ways[0]] : back || ['z0', []], site, geo, room, width: fullWidth,
      depth: fullDepth, thick, sides, crossing, inWall, wet, cond: condName, live, tears: gone, uses, floors, uvo,
      grow: patchy && (() => 1) })
  if (!duct && !isTram) {
    leaks({ site, geo, room, width: fullWidth, depth: fullDepth, height: fullHeight, thick, corr, wet, cond: condName,
      meets, crossing, floors, uvo, grow: patchy && (() => 1) })
  }
  return { eggs, spots, brood, hatches }
}
