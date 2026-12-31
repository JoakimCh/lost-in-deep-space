// What the regulations hang up: first aid, eye wash, extinguisher, drain; and the boxes of the power net.
// One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.
import { diceFor, numberOf } from '../../lib/chance.js'
import { needs as needsOf } from '../../plan/manifest.js'
import { CELL } from '../core.js'
import { hose, extinguisher, HOSE } from '../extinguisher.js'
import { wide, junction } from '../junction.js'
import { HANGS, hang as hangKit, floorDrain } from '../kit.js'
import { hosePipe } from '../pipes.js'
import { lineBoard } from '../trails.js'
import { wall } from './walls.js'

// a thing that needs a pipe: where it stands on its wall and how far it reaches, for branches() in pipes.js
export function tap(build, side, u, name, innerVertexCount) {
  const { room, geo, corr, thick, taps, inWall } = build
  const need = needsOf(name)
  if (!need || !room.has || corr) return
  const wall = ['x0', 'x1', 'z0', 'z1'].indexOf(side)
  const pos = [0, 0, 0]
  inWall(side, () => {
    pos.splice(0, 3, ...geo.point([u, 0, thick]))
  })
  const axis = wall < 2 ? 2 : 0
  const at = pos[axis]
  let lower = at - .3
  let upper = at + .3
  for (let vertexCount = innerVertexCount; vertexCount < geo.vertexCount; vertexCount++) {
    if (geo.pos[vertexCount * 3 + 1] < 1.3 && Math.abs(geo.pos[vertexCount * 3 + 2 - axis] - pos[2 - axis]) < .7) {
      lower = Math.min(lower, geo.pos[vertexCount * 3 + axis])
      upper = Math.max(upper, geo.pos[vertexCount * 3 + axis])
    }
  }
  taps.push({ need, wall, at, min: Math.max(lower, at - 1.55), max: Math.min(upper, at + 1.55),
    deep: !need.includes('any') })
}

// The room was told where the pipes come in (room.inputs), and arranges itself round that: what needs water mostly
// stands on that side, what needs none leaves the place to it
export function near(build, list, side, u) {
  const { room, frames } = build
  const input = room.inputs?.find(input => input[0] === 'water')
  if (!input) return list
  const [wallX, wallZ, turn] = frames[side]
  const distance = Math.hypot(wallX + Math.cos(turn) * u - input[1], wallZ - Math.sin(turn) * u - input[2])
  const share = distance < 4.5 ? 2.6 : distance < 7 ? 1 : .3
  return Object.fromEntries(
    Object.entries(list).map(([name, v]) => [name, needsOf(name)?.includes('water') ? v * share : v])
  )
}

// What the regulations want in here, on the free wall nearest to a door, before the furniture comes. In a run-down
// room some of it was taken long ago
export function kit(build) {
  const { room, geo, condName, thick, kept, tears, site, meets, doors, sides, frames, inWall } = build
  const was = [site.dice, geo.dice]
  const at = doors.filter(door => door.kind !== 'vent' && door.kind !== 'pane').map(door => {
    const i = door.from[0] >= room.cx && door.from[0] < room.cx + room.width && door.from[2] >= room.cz &&
        door.from[2] < room.cz + room.depth &&
        door.from[1] === room.cy
      ? 0
      : 1
    const middle = [door.from, door.to][i]
    const other = [door.from, door.to][1 - i]
    return [(middle[0] - room.cx + .5) * CELL + (other[0] - middle[0]) * 2,
      (middle[2] - room.cz + .5) * CELL + (other[2] - middle[2]) * 2]
  })
  for (const [index, kind] of (room.must || []).entries()) {
    if (!HANGS(kind)) continue
    const dice = site.dice = geo.dice = diceFor('safety', room.seed, index)
    const half = kind === 'extinguisher' ? .36 : .24
    const left = dice.random() < { kept: 0, worn: .15, green: .3, foul: .5 }[condName] ? 'gone' : 'there'
    const spots = []
    for (const side of ['x0', 'x1', 'z0', 'z1']) {
      const [wallX, wallZ, frontAngle, len] = frames[side]
      for (let u = thick + half + .06; u < len - thick - half - .06; u += .1) {
        if (sides[side].some(hole => Math.abs(hole.along - u) < hole.width / 2 + half + .34) ||
          tears.some(tear =>
            Math.hypot(tear.pos[0] - wallX - Math.cos(frontAngle) * u, tear.pos[2] - wallZ + Math.sin(frontAngle) * u) <
              tear.width / 2 + half + .06
          ))
        {
          continue
        }
        const x = wallX + Math.cos(frontAngle) * u
        const z = wallZ - Math.sin(frontAngle) * u
        spots.push([Math.min(...at.map(point => Math.hypot(point[0] - x, point[1] - z)), 99), side, u])
      }
    }
    spots.sort((a, b) => a[0] - b[0])
    for (const [, side, u] of spots) {
      let hit = false
      inWall(side, () => {
        hit = meets(geo.aabb(u, 1, thick + .14, half * 2, 1.9, .24), .02)
      })
      if (hit) continue
      inWall(side, () => {
        geo.push().move(u, 0, thick)
        hangKit(kind, site, geo, dice, left)
        const wall = ['x0', 'x1', 'z0', 'z1'].indexOf(side)
        const at = geo.point([0, 0, 0])[wall < 2 ? 2 : 0]
        kept.push({ wall, min: at - half, max: at + half })
        geo.pop()
      })
      break
    }
  }
  ;[site.dice, geo.dice] = was
}

export function grate(build) {
  const { room, geo, fullWidth, fullDepth, thick, meets, taken } = build // the drain, somewhere near the middle where nothing stands
  const dice = diceFor('floor drain', room.seed)
  for (let i = 0; i < 40; i++) {
    const from = dice.random() * 6.28
    const distance = i * .06
    const x = fullWidth / 2 + Math.cos(from) * distance
    const z = fullDepth / 2 + Math.sin(from) * distance
    if (x < thick + .5 || z < thick + .5 || x > fullWidth - thick - .5 || z > fullDepth - thick - .5 ||
      taken([x, .3, z]) ||
      meets([x - .2, .02, z - .2, x + .2, .6, z + .2], .01))
    {
      continue
    }
    return floorDrain(geo, dice, x, z)
  }
}

// a junction box or district board, at the free piece of wall nearest to where the plan has it
export function gridBox(build, part) {
  const { room, geo, thick, fullHeight, tears, mapsAt, site, along, sides, frames, inWall, nearFrame, plates, nooks,
    slots } = build
  const fire = ['extinguisher', 'hose', 'lines'].includes(part.kind)
  const half = (fire ? { hose: .84, lines: 1.46 }[part.kind] || .4 : wide(part)) / 2
  const alongX = room.along !== 'z'
  const pointX = (part.cx - room.cx + .5) * CELL
  const pointZ = (part.cz - room.cz + .5) * CELL
  let best = null
  for (const wall of ['z0', 'z1', 'x0', 'x1']) {
    const [wallX, wallZ, frontAngle, len] = frames[wall]
    for (let along = thick + half + .1; along < len - thick - half - .1; along += .15) {
      const x = wallX + Math.cos(frontAngle) * along
      const z = wallZ - Math.sin(frontAngle) * along
      const depth = Math.hypot(x - pointX, z - pointZ) + ((wall[0] === 'z') === alongX ? 0 : 4) +
        (fire && wall !== ['x0', 'x1', 'z0', 'z1'][part.side] ? 3 : 0) +
        (numberOf('safety side', part.id, wall.charCodeAt(1)) % 100) * .003
      if (best && depth >= best.depth ||
        room.main && Math.abs((alongX ? x : z) - Math.round((alongX ? x : z) / 8) * 8) < half + .4 ||
        sides[wall].some(hole => Math.abs(hole.along - along) < hole.width / 2 + half + .1) ||
        nearFrame([x, 0, z], half + .25) ||
        tears.some(tear => Math.hypot(tear.pos[0] - x, tear.pos[2] - z) < tear.width / 2 + half + .1) ||
        mapsAt.some(other => Math.hypot(other[0] - x, other[2] - z) < half + .6) || plates.some(([other, length]) =>
          (part.kind === 'board' || part.kind === 'lines') && Math.hypot(other[0] - x, other[2] - z) < length + half
        ))
      {
        continue
      }
      best = { depth, side: wall, along, x, z }
    }
  }
  if (!best) return
  const { side, along: onward } = best
  for (const list of [slots, nooks]) {
    for (let count = list.length; count--;) {
      if (list[count][0] === side && Math.abs(list[count][1] - onward) < half + 1.05) list.splice(count, 1)
    }
  }
  inWall(side, () => {
    const pos = geo.point([onward, 0, thick])
    mapsAt.push(pos)
    along.push(pos)
    geo.push().move(onward, 0, thick)
    if (fire) {
      const was = [site.dice, geo.dice]
      const dice = site.dice = geo.dice = diceFor('services', room.seed, part.id)
      ;(part.kind === 'hose' ? hose : part.kind === 'lines' ? lineBoard : extinguisher)(site, geo, dice, part)
      ;[site.dice, geo.dice] = was
    } else {
      junction(site, part)
    }
    if (part.kind === 'hose') {
      const normal = geo.point([0, 0, 1])
      const other = geo.point([0, 0, 0])
      part.at = [other, normal.map((v, i) => v - other[i])]
    }
    geo.pop()
  })
  if (part.at) hosePipe({ site, geo, room, height: fullHeight }, part, ...part.at, HOSE)
}
