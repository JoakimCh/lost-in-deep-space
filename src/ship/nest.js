// What crept in: cobwebs in the upper corners, and nests. Shells and scratches are the warning, live eggs are the
// problem.
import { MATERIAL } from './geo.js'
import { eggshell } from './props.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, PAPER, CERAMIC } = MATERIAL

export function cobwebs(
  { geo, room, width: roomWidth, depth: roomDepth, height: roomHeight, thick: wallThick, condName }
) {
  const dice = diceFor('nest', room.seed)
  const was = geo.dice
  const chance = { kept: .04, worn: .3, green: .45, foul: .55 }[condName]
  geo.dice = dice
  geo.solid = false
  for (const [x, z, dirX, dirZ] of [[wallThick, wallThick, 1, 1], [roomWidth - wallThick, wallThick, -1, 1], [
    wallThick,
    roomDepth - wallThick,
    1,
    -1
  ], [roomWidth - wallThick, roomDepth - wallThick, -1, -1]]) {
    if (dice.chance(chance)) {
      const list = dice.between(.45, .95)
      const y = roomHeight - .12
      const hub = [x + dirX * list * .36, y - list * .34, z + dirZ * list * .36]
      const ends = [[x + dirX * list, y, z + .05 * dirZ], [x + dirX * list * .9, y - list * .25, z + .04 * dirZ], [
        x + .05 * dirX,
        y - list,
        z + .05 * dirZ
      ], [x + .04 * dirX, y - list * .3, z + dirZ * list * .9], [
        x + .05 * dirX,
        y,
        z + dirZ * list
      ], [x + dirX * list * .55, y + .06, z + dirZ * list * .55]]
      geo.set(PAPER, [.85, .85, .8], { rust: 0, grow: 0 })
      for (const end of ends) geo.cyl(hub, end, .0011, .0011, 3, false)
      for (let index = 1; index < 6; index++) {
        for (let i = 0; i < 6; i++) {
          if (dice.chance(.12)) continue
          const share = index / 6 + dice.between(-.02, .02)
          const mixed = (hub, end) => hub.map((v, index) => v + (end[index] - v) * share)
          geo.cyl(mixed(hub, ends[i]), mixed(hub, ends[(i + 1) % 6]), .0008, .0008, 3, false)
        }
      }
    }
  }
  geo.solid = true
  geo.dice = was
}

// none: nothing nests in such a room
export function nest(
  { geo, room, width: roomWidth, depth: roomDepth, thick: wallThick, crossing, sides, inWall, plant, surfs, none }
) {
  const eggs = []
  const spots = []
  const dice = diceFor('eggs', room.seed)
  const close = room.infest || 0
  const brood = close > .4
  if (none || close <= 0) return { eggs, spots, brood }
  const was = geo.dice
  geo.dice = dice
  const free = place => {
    const colliders = geo.colliders
    for (let i = 0; i < colliders.length; i += 6) {
      if (place[0] > colliders[i] - .3 && place[0] < colliders[i + 3] + .3 && place[2] > colliders[i + 2] - .3 &&
        place[2] < colliders[i + 5] + .3 && colliders[i + 4] > .05 &&
        colliders[i + 1] < 1)
      {
        return false
      }
    }
    return true
  }
  const spot = () => {
    for (let index = 0; index < 12; index++) {
      const x = dice.between(wallThick + .4, roomWidth - wallThick - .4)
      const z = dice.between(wallThick + .4, roomDepth - wallThick - .4)
      if (!crossing.some(corner => Math.hypot(corner[0] - x, corner[1] - z) < 1.3) && free(geo.point([x, 0, z]))) {
        return [x, 0, z]
      }
    }
  }
  const shells = room.nest
    ? 9
    : brood
    ? Math.round(roomWidth * roomDepth / 16 * close * .8)
    : dice.chance(.55)
    ? dice.whole(1, 3)
    : 0
  for (let i = 0; i < shells; i++) {
    const thisSpot = spot()
    if (thisSpot) eggshell(geo, dice, ...thisSpot, dice.between(.2, .3))
  }
  if (brood) {
    for (let i = room.nest ? dice.whole(5, 8) : dice.chance(.3) ? dice.whole(1, 2) : 0; i--;) {
      const pos = spot()
      if (pos) eggs.push({ pos, size: dice.between(.8, 1.15) })
    }
    for (let i = 0; i < 4; i++) {
      const thisSpot = spot()
      if (thisSpot) spots.push(thisSpot)
    }
  }
  if (room.nest) {
    for (let i = 0; i < 26; i++) {
      const thisSpot = spot()
      if (!thisSpot) continue
      if (i < 12) {
        plant(thisSpot, dice.between(.4, .9), dice.pick(['polyp', 'tendril', 'sac']))
        continue
      }
      // bones
      geo.solid = false
      geo.set(CERAMIC, [1.3, 1.2, 1], { rust: 0, grow: .3 })
      const angle = dice.between(0, 6)
      const length = dice.between(.1, .3)
      geo.cyl([thisSpot[0], .03, thisSpot[2]], [thisSpot[0] + Math.cos(angle) * length, .03,
        thisSpot[2] + Math.sin(angle) * length], .014, .012, 6)
      geo.blob(thisSpot[0], .03, thisSpot[2], .025, .025, .025, 6, .1)
      geo.solid = true
    }
    for (let i = 0; i < 4; i++) {
      const thisSpot = spot()
      if (thisSpot) surfs.push(geo.point([thisSpot[0], .02, thisSpot[2]]))
    }
  }
  // claw marks
  for (const wall of ['z0', 'z1', 'x0', 'x1']) {
    inWall(wall, len => {
      for (let index = 0; index < Math.ceil(len / 7); index++) {
        if (dice.chance(brood ? close : .3)) {
          const u = dice.between(1, len - 1)
          const y = dice.between(.7, 1.6)
          if (sides[wall].some(item => Math.abs(item.along - u) < item.width / 2 + .4)) continue
          geo.solid = false
          geo.set(STEEL, [1.6, 1.5, 1.4], { rust: 0, grow: 0 })
          for (let i = 0; i < 4; i++) {
            geo.tube([[u + i * .07, y, wallThick + .034], [u + i * .07 - .1, y - .25, wallThick + .036], [
              u + i * .07 - .22,
              y - dice.between(.45, .6),
              wallThick + .034
            ]], share => .006 * (1.1 - share), 4)
          }
          geo.solid = true
        }
      }
    })
  }
  geo.dice = was
  return { eggs, spots, brood }
}
