// Lamps under the ceiling, and where there is space for one.
// One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.
import { chanceOf } from '../../lib/chance.js'
import { curve, MATERIAL } from '../geo.js'
import { fitting } from '../walls.js'
import { LAMPCOL, lampGrid, lampShare } from './common.js'

const { PANEL, STEEL, LAMP, RUBBER } = MATERIAL

// a lamp beside the column, not through it: moved along its row until nothing that reaches the ceiling is in it
export function clear(build, x, z, alongX) {
  const { geo, fullWidth, fullDepth, thick, fullHeight } = build
  const colliders = geo.colliders
  const hit = (x, z) => {
    const halfX = alongX ? .72 : .22
    const halfZ = alongX ? .22 : .72
    for (let before = build.built; before < colliders.length; before += 6) {
      if (colliders[before + 4] > fullHeight - .3 && colliders[before] < x + halfX &&
        colliders[before + 3] > x - halfX && colliders[before + 2] < z + halfZ && colliders[before + 5] > z - halfZ)
      {
        return true
      }
    }
    return false
  }
  if (!hit(x, z)) return [x, z]
  for (let index = 2; index < 50; index++) {
    const shift = (index >> 1) * .1 * (index & 1 ? 1 : -1)
    const u = alongX ? x + shift : x
    const v = alongX ? z : z + shift
    if (u > thick + .8 && u < fullWidth - thick - .8 && v > thick + .8 && v < fullDepth - thick - .8 && !hit(u, v)) {
      return [u, v]
    }
  }
  return [x, z]
}

// y: how high, just under the ceiling if left out
export function ceilingLamp(build, x, z, lit, y, strength = 1) {
  const { room, live, isLift, roomDice, geo, fullWidth, fullDepth, style, mood, corr, big, fullHeight, lining, site } =
    build
  y ??= fullHeight - (big ? .4 : .15)
  let col = LAMPCOL[roomDice.pick(style[2])]
  let variant = site.lampState(lit)
  const chance = chanceOf('lamp', room.seed, build.lampN++)
  // alarm: a few on the battery of the district, red and weak if (room.den) s = 0
  if (mood === 'amber' && chance < .9) col = LAMPCOL.sodium
  if (mood === 'bright') {
    col = LAMPCOL.cold
    if (chance < .85) variant = 1
  }
  if (!live) {
    if (mood === 'alarm') {
      col = LAMPCOL.red
      variant = build.lampN === 1 || chance < .3 ? 1 : 0
      strength *= .55
    } else if (mood === 'dying') {
      variant = variant && chance < .8 ? 2 + Math.floor(chance * 300) : variant
    } else if (mood === 'dark') variant = 0
  }
  const dead = [.95, .92, .82] /* glass without light is milky, not black */
  const reach = big ? 4.5 : 1
  geo.push().move(x, y, z)
  if (room.along === 'z' || (!room.along && fullDepth > fullWidth)) geo.rotY(1.5708)
  if (roomDice.chance(.15) && !big) { // it has come down on one side and hangs by its cable
    const askew = roomDice.between(.1, .5)
    geo.set(RUBBER, [.12, .12, .12], { rust: 0 }).tube([[0, fullHeight - y, 0], [.02, .03, .01], [.1 * Math.sin(askew),
      -.1 * Math.cos(askew) + .02, 0]], .007, 5)
    geo.rotZ(askew).move(0, -.1, 0)
  }
  const type = roomDice.whole(0, 2)
  geo.solid = false
  if (big) { // in a hall it hangs down a little, on two rods
    geo.set(STEEL, [.5, .5, .5], { rust: .5 })
    for (const side of type < 2 ? [-.5, .5] : [0]) geo.cyl([side, 0, 0], [side, fullHeight - y, 0], .012, .012, 8)
  }
  if (lining && !corr && !big && !isLift) {
    fitting(geo, lining, variant, variant ? col : dead)
  } else if (type < 2) {
    geo.set(PANEL, [.9, .9, .85], { rust: .6 }).slab(-.65, -.05, -.12, .65, .03, .12, .012)
    for (const index of [-.055, .055]) {
      geo.set(LAMP, variant ? col : dead, { variant }).cyl([-.6, -.075, index], [.6, -.075, index], .019, .019, 10)
    }
    geo.set(STEEL, [1, 1, 1])
    for (const width of [-.62, .62]) geo.slab(width - .02, -.1, -.09, width + .02, -.04, .09, .004)
  } else {
    geo.set(STEEL, [.9, .85, .8], { rust: .8 }).lathe(0, -.06, 0, [[.05, 0], [.16, 0], [.15, .05], [.06, .1], [0, .1]],
      18)
    geo.set(LAMP, variant ? col : dead, { variant }).blob(0, -.1, 0, .085, .09, .085, 14, 0)
    geo.set(STEEL, [.8, .8, .8], { rust: .7 })
    for (let i = 0; i < 6; i++) {
      const from = i * 1.047
      geo.tube(
        curve([[Math.cos(from) * .13, -.06, Math.sin(from) * .13], [Math.cos(from) * .12, -.17, Math.sin(from) * .12], [
          0,
          -.21,
          0
        ]], 6),
        .005,
        5
      )
    }
  }
  site.lamp([0, -.22, 0], col.map(v => v * reach * strength), variant, big ? 16 : 9 * (.6 + .4 * strength))
  geo.solid = true
  geo.pop()
}

// as many as the size and the kind of the room ask for
export function ceilingLamps(build) {
  const { room, fullWidth, fullDepth, corr, big, fullHeight, lit } = build
  const often = room.type === 'garden' || room.type === 'machinehall' ? .85 : lit < .12 ? .1 : .62
  if (big || corr) {
    const step = big ? 6 : 5
    for (let z = Math.min(fullDepth / 2, step / 2); z < fullDepth; z += step) {
      for (let x = Math.min(fullWidth / 2, step / 2); x < fullWidth; x += step) {
        ceilingLamp(build, Math.min(x, fullWidth - 1), Math.min(z, fullDepth - 1), often)
      }
    }
    return
  }
  // the floor says how many there can be at the most. Each room has its own number up to that, and fewer are not made
  // stronger: dark corners belong to it
  const alongX = fullWidth >= fullDepth
  const [long, across] = alongX ? [fullWidth, fullDepth] : [fullDepth, fullWidth]
  const [along0, across0] = lampGrid(long, across, fullHeight)
  const [count, rows] = lampGrid(long, across, fullHeight, lampShare(room))
  const strength = Math.min(1.7, Math.max(1, (long * across / along0 / across0 / 16) ** .7))
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < count; i++) {
      const u = long * (i + .5) / count
      const v = across * (j + .5) / rows
      const [x, z] = clear(build, alongX ? u : v, alongX ? v : u, alongX)
      ceilingLamp(build, x, z, often, undefined, strength)
    }
  }
}
