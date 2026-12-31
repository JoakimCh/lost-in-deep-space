// What stands where, so that nothing stands in something else: asking for space, and what waits until it is known what is
// left.
// One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.
import { diceFor } from '../../lib/chance.js'
import { ownDice } from './common.js'

export function spaceOf(build) {
  const { room, geo, site, fullWidth, fullDepth, corr } = build
  // built: colliders before the first piece of furniture. late: loose bits of the walls, drawn where nothing came to
  // stand in front of them
  build.built = 0
  const late = []
  build.torns = 0
  build.ratholes = 0
  // how far one is inside the other, seen against the thinner of the two: a cell's wall is only 6 cm
  const meets = (box, margin = .06, from = build.built, to = geo.colliders.length) => {
    const colliders = geo.colliders
    const deep = (from, axis) => {
      const other = Math.min(colliders[from + axis + 3], box[axis + 3]) - Math.max(colliders[from + axis], box[axis])
      return other > margin ||
        other > .02 &&
          other > .45 * Math.min(colliders[from + axis + 3] - colliders[from + axis], box[axis + 3] - box[axis])
    }
    for (let source = from; source < to; source += 6) {
      if (deep(source, 0) && deep(source, 1) && deep(source, 2)) return true
    }
    return false
  }
  const cross = (from, front) =>
    [0, 1, 2].every(value => Math.min(from[value + 3], front[value + 3]) - Math.max(from[value], front[value]) > .05)
  const taken = pos => {
    const colliders = geo.colliders
    for (let before = build.built; before < colliders.length; before += 6) {
      if (pos[0] > colliders[before] - .04 && pos[0] < colliders[before + 3] + .04 &&
        pos[2] > colliders[before + 2] - .04 && pos[2] < colliders[before + 5] + .04 &&
        pos[1] > colliders[before + 1] - .3 && pos[1] < colliders[before + 4] - .06)
      {
        return true
      }
    }
    return false
  }
  // Does anything thin hang in this box? Small pictures and the like are not solid
  const hangsIn = box => {
    const bounds = geo.bounds || []
    for (let i = 0; i < bounds.length; i += 6) {
      if (Math.min(...[0, 1, 2].map(axis => bounds[i + axis + 3] - bounds[i + axis])) > .05) continue
      if ([0, 1, 2].every(axis => bounds[i + axis] < box[axis + 3] && bounds[i + axis + 3] > box[axis])) return true
    }
    return false
  }
  const prints = []
  const posters = []
  const free = (box, draw, list = late) => {
    const matrix = geo.matrix.slice()
    const [x0, y0, z0, x1, y1, z1] = box
    list.push(() => {
      geo.push()
      geo.matrix = matrix
      if (!meets(geo.aabb((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0), .02)) {
        draw(site.dice)
      }
      geo.pop()
    })
  }
  const runLate = () => {
    late.forEach((later, i) => ownDice(build, diceFor('put in last', room.seed, i), later))
    if (!corr) pinUp()
  }
  // along: what stands against a corridor's walls. Posters come after it, and never behind it
  const pinUp = () => ownDice(build, diceFor('posters', room.seed), () => posters.forEach(poster => poster()))
  const along = []
  // Draws something against a wall. If it ends up in something else it is moved along the wall until it is clear, and
  // taken away again if there is no room for it
  const stood = []
  const thrown = [] // drawn and taken away again, for tools/waste.mjs: [its name, corners]
  const move3 = (pos, x, z) => {
    pos[0] += x
    pos[2] += z
  }
  // fronts: floor that has to stay free, because somebody must be able to stand there (site.front)
  const fronts = []
  build.front = null
  // the row of beds in the middle: couches along the walls must leave a way past its ends
  if (room.type === 'medbay' && Math.min(fullWidth, fullDepth) >= 8 && !room.den && !room.nest && !room.sealed) {
    const alongX = fullWidth >= fullDepth
    const half = (alongX ? fullWidth : fullDepth) / 2 - 2.3
    const reach = (half > 2.5 ? Math.min(half - .75, 3.6) : half - .1) + .66
    const halfX = alongX ? reach : 1.85
    const halfZ = alongX ? 1.85 : reach
    fronts.push([fullWidth / 2 - halfX, .1, fullDepth / 2 - halfZ, fullWidth / 2 + halfX, 2, fullDepth / 2 + halfZ])
  }
  return { late, meets, cross, taken, hangsIn, prints, posters, free, runLate, pinUp, along, stood, thrown, move3,
    fronts }
}
