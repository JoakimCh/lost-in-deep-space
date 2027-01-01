// What is over his head: the ceiling, beams, pipes, and what has come loose.
// One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.
import { diceFor } from '../../lib/chance.js'
import { HALF_WIDE } from '../crawlway.js'
import { pipe, dangling, cable } from '../fittings.js'
import { MATERIAL } from '../geo.js'
import { LOFT } from '../core.js'
import { planned, plumb, lanes } from '../pipes.js'
import { ceiling } from '../walls.js'
import { lampGrid, lampShare } from './common.js'

const { PANEL, STEEL } = MATERIAL

// the ceiling with its holes, and the beams under it
export function overhead(build) {
  const { room, isLift, geo, fullWidth, fullDepth, corr, big, thick, fullHeight, lining, grates, flat, isLadder,
    hole } = build
  const channel = isLadder && room.up
    ? [[0, 0, fullWidth, hole[1]], [0, hole[3], fullWidth, fullDepth], [0, hole[1], hole[0], hole[3]], [hole[2],
      hole[1], fullWidth, hole[3]]]
    : grates.reduce((sum, grate) => {
      const halfHole = LOFT.hole
      const [x0, z0, x1, z1] = [grate.x - halfHole, grate.z - halfHole, grate.x + halfHole, grate.z + halfHole]
      return sum.flatMap(item =>
        x0 >= item[2] || x1 <= item[0] || z0 >= item[3] || z1 <= item[1]
          ? [item]
          : [[item[0], item[1], item[2], z0], [item[0], z1, item[2], item[3]], [item[0], z0, x0, z1], [x1, z0, item[2],
            z1]].filter(item => item[2] - item[0] > .01 && item[3] - item[1] > .01)
      )
    }, [[0, 0, fullWidth, fullDepth]])
  for (const item of channel) {
    flat(fullHeight - (isLadder && room.up ? .25 : 0), 0, ...item, corr || big ? STEEL : PANEL,
      corr || big ? [.8, .8, .8] : [.55, .55, .52], { occlusion: .85, rust: .75 })
  }
  const fitted = lining && !corr && !big && !isLadder && !isLift
  if (fitted) ceiling(geo, diceFor('ceiling', room.seed), lining, fullWidth, fullDepth, fullHeight, thick)
  if (isLadder) return
  if (!fitted) {
    for (let x = 2; x < fullWidth; x += big ? 2 : 2) {
      if (room.along !== 'z') {
        geo.set(STEEL, [.8, .78, .75], { rust: .85 }).slab(x - .06, fullHeight - (big ? .35 : .14), thick, x + .06,
          fullHeight, fullDepth - thick, .015)
      }
    }
  }
  if (!fitted && room.along === 'z') {
    for (let z = 2; z < fullDepth; z += 2) {
      geo.set(STEEL, [.8, .78, .75], { rust: .85 }).slab(thick, fullHeight - .14, z - .06, fullWidth - thick,
        fullHeight, z + .06, .015)
    }
  }
  overheadPipes(build, fitted)
  if (room.type !== 'planetarium') hanging(build)
}

// pipes along the room: those of the plan, or some of the dice's own where there is no plan
function overheadPipes(build, fitted) {
  const { room, roomDice, geo, fullWidth, fullDepth, corr, big, condName, runs, thick, fullHeight, flow, lining, site,
    sides, service } = build
  const alongX = room.along ? room.along === 'x' : fullWidth >= fullDepth
  const long = alongX ? fullWidth : fullDepth
  const count = alongX ? fullDepth : fullWidth
  const innerPlace = (side, y, tint) => alongX ? [side, y, tint] : [tint, y, side]
  // the rows the lamps will hang in (furnish): no pipe runs through them
  const lit = []
  const wide = lining && !corr && !big ? .34 : .18
  if (big || corr) {
    const pieces = big ? 6 : 5
    for (let index = Math.min(count / 2, pieces / 2); index < count; index += pieces)
      lit.push(Math.min(index, count - 1))
  } else {
    const rows = lampGrid(long, count, fullHeight, lampShare(room))[1]
    for (let j = 0; j < rows; j++) lit.push(count * (j + .5) / rows)
  }
  if (planned(room)) {
    plumb({ site, geo, room, width: fullWidth, depth: fullDepth, height: fullHeight, thick, corr, cond: condName, sides,
      foot: thick + .1 + (service?.[1] === '0' ? HALF_WIDE : 0) })
    if (corr) runs.push(...lanes(room))
  } else {
    for (let i = (item => !flow.has('water') && !flow.has('coolant') ? 0 : item)(
      fitted ? roomDice.whole(0, 1) : roomDice.whole(corr ? 3 : 1, corr ? 6 : 4)
    ); i--;) {
      let height = roomDice.pick([.03, .05, .08, .13])
      let place = thick + .15 + roomDice.random() * (count - 2 * thick - .3)
      const lower = thick + .15
      const span = count - 2 * thick - .3
      const held = type =>
        lit.some(from => Math.abs(from - type) < wide + height) ||
        runs.some(([from, to]) => Math.abs(from - type) < to + height + .03)
      // a low corridor: the thick ones keep to the sides, clear of the hanging boards
      if (corr && !room.main && height > .1) {
        const near = lower + .02
        const far = count - lower - .02
        const points = place < count / 2 ? [near, far] : [far, near]
        place = points.find(place => !held(place)) ?? place
        if (held(place)) height = .05
      }
      // never one inside another
      for (let index = 0; index < 24 && held(place); index++) place = lower + (place - lower + .13) % span
      runs.push([place, height])
      pipe(site, [innerPlace(0, fullHeight - .16 - height, place), innerPlace(long, fullHeight - .16 - height, place)],
        height, roomDice.pick([[.7, .7, .72], [.7, .7, .72], [1.4, .8, .5], [.9, .5, .35], [.55, .85, .8]]),
        roomDice.chance(.3) ? PANEL : STEEL)
    }
  }
}

// loose cables
function hanging(build) {
  const { roomDice, fullWidth, fullDepth, big, cond, thick, fullHeight, site } = build
  for (let i = Math.ceil(fullWidth * fullDepth / 9); i--;) {
    const x = roomDice.between(thick + .3, fullWidth - thick - .3)
    const z = roomDice.between(thick + .3, fullDepth - thick - .3)
    if (!roomDice.chance(cond.broken)) continue
    if (roomDice.chance(.5))
      dangling(site, [x, fullHeight, z], roomDice.between(.3, big ? 3 : 1.1), roomDice.whole(2, 6))
    if (roomDice.chance(.55)) {
      cable(site, [x, fullHeight - .02, z], [
        Math.min(fullWidth - thick, Math.max(thick, x + roomDice.between(-2, 2))),
        fullHeight - .02,
        Math.min(fullDepth - thick, Math.max(thick, z + roomDice.between(-2, 2)))
      ], roomDice.between(.1, big ? 1.6 : .55), roomDice.between(.008, .025),
        roomDice.pick([[1, 1, 1], [1, 1, 1], [5, 1, .7], [1, 2, 4]]), 11)
    }
  }
}
