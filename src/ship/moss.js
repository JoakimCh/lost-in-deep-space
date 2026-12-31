// Where the moss is. It grows where the water is: every overgrown room has one way of being damp, and its leaks and
// burst pipes on top. All of it is one map in space, 0 bare, .3 half covered, .7 all green, that floor, walls,
// ceiling, frames, torn spots and things read where they are. So they agree wherever they meet, and nothing changes
// faster than over a metre or two
import { growthAt } from './core.js'
import { chanceOf } from '../lib/chance.js'
import { each } from '../rooms/index.js'

const smooth = (from, to, value) => {
  value = Math.max(0, Math.min(1, (value - from) / (to - from)))
  return value * value * (3 - 2 * value)
}

const SEED = 384
// Chances for [from below, from above, from a spot, along the walls, from the middle, drifting]
const HOME = [.15, .15, .2, .2, .05, .25]
const WET = [.1, .45, .2, .1, .05, .1]
const STORE = [.35, .1, .15, .2, .05, .15]
const HALL = [.2, .05, .15, .15, .3, .15]
const NAMED = { wet: WET, store: STORE, hall: HALL }
const diceOf = each('moss')
// Where the moss of a room is: 0 low on the walls, 1 high up, 2 round one spot, 3 on the walls, 4 in the middle, 5 in
// drifts

function kindOf(room, low) {
  const row = NAMED[diceOf[room.type]] || diceOf[room.type] || HOME
  let roll = chanceOf('moss rocks', room.seed, SEED) * (low ? 1.5 : 1)
  let i = 0
  if (low && (roll -= .5) < 0) return 0
  for (; i < 5; i++) {
    if ((roll -= row[i]) < 0) break
  }
  return i
}

// doors: [x, z, level], the level both rooms ease towards. springs: { pos, radius, hot } leaks and burst pipes, in the
// room's own metres
export function mossMap(
  { room, width: roomWidth, depth: roomDepth, height: roomHeight, thick: wallThick, origin: org, hold, foul, low, doors,
    springs, plate, tide = -1, fresh = false, kind = kindOf(room, low) }
) {
  const chance = normal => chanceOf('moss rocks', room.seed, SEED, normal)
  const phase = [chance(1) * 9, chance(2) * 9, chance(3) * 9]
  const much = (.8 + chance(4) * .4) * (foul ? .85 : 1) * (tide >= 0 ? 1 : .25 + .75 * hold)
  const reach = Math.min(4, Math.min(roomWidth, roomDepth) * .4)
  const top = Math.min(roomHeight, 3.4)
  const cx = roomWidth * (.35 + chance(5) * .3)
  const cz = roomDepth * (.35 + chance(6) * .3)
  const radius = Math.max(2.4, Math.min(roomWidth, roomDepth) * .5)
  const side = chance(7) * 4 | 0
  const along = .2 + chance(8) * .6
  const spot = [side === 0 ? wallThick : side === 1 ? roomWidth - wallThick : roomWidth * along, chance(9) * top,
    side === 2 ? wallThick : side === 3 ? roomDepth - wallThick : roomDepth * along]
  const far = Math.min(6.5, 3.5 + Math.max(roomWidth, roomDepth) * .2)
  const vary = .06 + chance(10) * .34 // from nearly even all over to big patches
  // Flooded: the same all the way round, thickest at the water. How deep it stands decides how far up it goes (owner):
  // over shallow water it thins out going up, a deep room is green all over. Algae under water: a door post
  // has corners only at its foot and its top, so a bare foot would leave all of it bare. fresh: the water came lately
  // (the ship decides, a whole section at a time, never his opening of doors): a thinner band, and rust above
  const deep = smooth(.3, 1, tide)
  const upper = fresh ? .86 : 1.12
  const up = fresh ? .24 : .34 + .48 * deep
  const flood = (x, y) => up + (upper - up) * (1 - smooth(.2, fresh ? 1.7 : 2.4 + deep, y - tide))
  const shape = tide >= 0 ? flood : [
    (x, y) => .2 + .72 * (1 - smooth(0, 3.2, y)) - Math.max(0, y - 3.2) * .02,
    (x, y) => .24 + .7 * smooth(0, 1, y / roomHeight),
    (x, y, z) => .14 + .84 * (1 - smooth(.4, far, Math.hypot(x - spot[0], y - spot[1], z - spot[2]))),
    (x, y, z) =>
      .12 + .72 * smooth(0, 1, 1 - (Math.min(x, z, roomWidth - x, roomDepth - z) - wallThick) / reach) -
      Math.max(0, y - 3) * .04,
    (x, y, z) => .14 + .78 * (1 - smooth(.2, 1, Math.hypot(x - cx, z - cz) / radius)),
    (x, y, z) =>
      .48 + vary * Math.sin(x * .55 + phase[1] + Math.sin(z * .4 + phase[0])) * Math.sin(z * .6 + phase[2] + y * .3)
  ][kind]
  return (x, y, z, grown = growthAt(org[0] + x, org[1] + y, org[2] + z)) => {
    const uneven =
      Math.sin(x * .9 + phase[0] + Math.sin(z * .7 + y * .6) * 1.2) * Math.sin(z * 1.1 + phase[1] + y * .5) +
      .5 * Math.sin((x + z) * 1.7 + phase[2] - y * .8)
    let v = Math.max(.02, shape(x, y, z) + uneven * (tide >= 0 ? .05 : .11)) * much * (.78 + .5 * grown)
    // where it is hot nothing holds on: the ring round it is the greenest
    for (const spring of springs) {
      const distance = Math.hypot(x - spring.pos[0], (y - spring.pos[1]) * (spring.flat || 1), z - spring.pos[2])
      if (distance > spring.radius) continue
      const bare = .85 * (1 - smooth(.3, spring.radius, distance))
      v += bare * Math.max(0, 1 - v)
      if (spring.hot) v *= .08 + .92 * smooth(.25, 1.1, distance)
    }
    v *= y < .1 ? plate : 1
    for (const [doorX, doorZ, amount] of doors) {
      const worn = 1 - smooth(.5, 2.4, Math.hypot(x - doorX, z - doorZ))
      if (worn > 0) v += (amount - v) * worn
    }
    return Math.max(0, v)
  }
}

// Rust follows the same water in its own way. Only steel has any, so a sharp edge towards tiles or plastic is right.
// This is how many times its usual amount a piece of steel has where it stands: 1 on average, so a room is as brown
// as before, only in other places. It eats most where water runs down from a leak, just above a waterline, at a hot jet
// (where moss gives up) and along the floor, and little deep under water, where there is no air
export function rustMap({ width: roomWidth, depth: roomDepth, height: roomHeight, drips, jets, tide = -1 }) {
  return (x, y, z, damp) => { // damp: what mossMap says there
    let v = .3 + .8 * Math.exp(-y / .4) + .6 * Math.min(1, damp) + .35 * (1 - smooth(0, .7, roomHeight - y))
    for (const drip of drips) {
      v += (2 + 1.2 * smooth(.4, 1, y / roomHeight)) * (1 - smooth(.2, 2.1, Math.hypot(x - drip[0], z - drip[2])))
    }
    for (const jet of jets) v += 3.2 * (1 - smooth(.4, 2, Math.hypot(x - jet[0], y - jet[1], z - jet[2])))
    // over the green band, where it is wet and moss does not hide it
    if (tide >= 0) {
      const distance = y - tide
      v += 1.5 * smooth(-.1, .8, distance) * (1 - smooth(1.1, 2.4, distance)) - .5 * smooth(0, .8, -distance)
    }
    return Math.max(.12, v * (tide >= 0 ? .72 : .89))
  }
}
