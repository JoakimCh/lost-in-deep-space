// What lies on a bed: a mattress somebody has worn a hollow into, a pillow with a dent in it, and a blanket left the
// way it was left.
// Drawn in the bed's own frame: long along x, the wall at the back (small z), the front edge towards the room.
import { MATERIAL, V } from './geo.js'

const { FABRIC } = MATERIAL
const TAU = Math.PI * 2

const smooth = (from, to, x) => {
  const top = Math.max(0, Math.min(1, (x - from) / (to - from)))
  return top * top * (3 - 2 * top)
}

const WOOL = [[.35, .3, .26], [.3, .36, .4], [.5, .25, .18], [.28, .34, .27], [.46, .4, .3]]
const TICK = [[.75, .7, .62], [.68, .7, .7], [.78, .72, .58]]

// creases: sharp on top, round between
const ripple = dice => {
  const window = Array.from({ length: 5 }, (_, i) => {
    const from = dice.between(0, TAU)
    const over = 4 + i * 4.3
    return [Math.cos(from) * over, Math.sin(from) * over, dice.between(0, TAU), 1 / (1 + i * .8)]
  })
  return (x, z) => {
    let along = 0
    for (const [freqX, freqZ, phase, strength] of window)
      along += strength * (1 - Math.abs(Math.sin(freqX * x + freqZ * z + phase)) * 1.6)
    return along * .45
  }
}

// lies on something: no underside
export function pillow(geo, dice, x, y, z, yaw = 0, wide = .56, distance = .38, height = .13) {
  const tiltX = dice.between(-.25, .25)
  const tiltZ = dice.between(-.2, .2)
  const dent = dice.between(.2, .55)
  const corner = ripple(dice)
  const cosine = Math.cos(yaw)
  const sine = Math.sin(yaw)
  geo.sheet(16, 12, (u, v) => {
    const farX = 1 - 2 * u
    const farZ = 2 * v - 1
    const pointX = farX * wide / 2 * (1 - .09 * (1 - farZ ** 4))
    const pointZ = farZ * distance / 2 * (1 - .1 * (1 - farX ** 4))
    const up = Math.pow(Math.max(0, (1 - farX ** 4) * (1 - farZ ** 4)), .55)
    const halfY = height * up * (1 - dent * Math.exp(-((farX - tiltX) ** 2 * 5 + (farZ - tiltZ) ** 2 * 5))) +
      corner(pointX, pointZ) * .012 * up
    return [x + cosine * pointX + sine * pointZ, y + .004 + halfY, z + cosine * pointZ - sine * pointX]
  })
}

// The mattress: [x0, x1] by [z0, z1], y is what it lies on, thickness how thick. Returns the height of its top at a
// place
export function mattress(geo, dice, x0, x1, y, thickness, z0, z1, wear = .5) {
  const cx = (x0 + x1) / 2 + dice.between(-.15, .15)
  const cz = (z0 + z1) / 2
  const halfLong = (x1 - x0) / 2
  const halfWide = (z1 - z0) / 2
  const corner = ripple(dice)
  const top = (x, z) =>
    y + thickness - wear * .045 * Math.exp(-(((x - cx) / halfLong) ** 2 * 3 + ((z - cz) / halfWide) ** 2 * 2.5)) +
    corner(x, z) * .004
  const radius = .045
  // from the middle of the top out over a round edge and down to the bed
  geo.set(FABRIC, dice.pick(TICK), { grow: .3 })
  const rim = (u, v) => {
    const from = u * TAU
    const innerCosine = Math.cos(from)
    const sine = Math.sin(from)
    const cosine = Math.max(Math.abs(innerCosine), Math.abs(sine))
    const cornerX = innerCosine / cosine
    const cornerZ = sine / cosine
    const upper = Math.min(1, v / .7)
    const thin = Math.max(0, (v - .7) / .3)
    const out = thin < .5 ? Math.sin(thin * Math.PI) * radius : radius
    const down = thin < .5 ? (1 - Math.cos(thin * Math.PI)) * radius : radius + (thin - .5) * 2 * (thickness - radius)
    const farX = (x0 + x1) / 2 + cornerX * ((halfLong - radius) * upper + out)
    const farZ = cz + cornerZ * ((halfWide - radius) * upper + out)
    return [farX, Math.max(y, top(farX, farZ) - down), farZ]
  }
  {
    const vertexStart = geo.vertexCount
    geo.sheet(48, 12, rim).laid(vertexStart)
    const origin = geo.point(rim(0, 0))
    const up = V.sub(geo.point([0, 1, 0]), geo.point([0, 0, 0]))
    for (let firstVertex = vertexStart; firstVertex < geo.vertexCount; firstVertex++) {
      if (Math.hypot(geo.pos[firstVertex * 3] - origin[0], geo.pos[firstVertex * 3 + 2] - origin[2]) < .002) {
        for (let j = 0; j < 3; j++) geo.nor[firstVertex * 4 + j] = up[j] * 127
      }
    }
  } /* the middle point belongs to every wedge and has no slope of its own */
  geo.set(FABRIC, [.42, .38, .34], { grow: .3 })
  for (const [from, back] of [[[x0, z1], [x1, z1]], [[x0, z0], [x0, z1]], [[x1, z0], [x1, z1]]]) {
    geo.cyl([from[0], y + thickness - .05, from[1]], [back[0], y + thickness - .05, back[1]], .006, .006, 5, false)
  }
  return top
}

// The blanket, over [x0, x1], tucked in at the wall; drop: how far it hangs over the front
export function blanket(geo, dice, top, x0, x1, z0, z1, { drop = .22, heap = 0, colour = dice.pick(WOOL) } = {}) {
  const corner = ripple(dice)
  const waves = dice.between(5, 8)
  const phase = dice.between(0, TAU)
  const otherPhase = dice.between(0, TAU)
  const depth = z1 - z0
  const len = depth + drop
  const slack = dice.between(.35, 1)
  const lean = dice.between(-.05, .05)
  geo.set(FABRIC, colour, { grow: .25 })
  const surfaceAt = (u, v) => {
    // hp: thrown together
    const x = x1 + (x0 - x1) * u + lean * v * (1 - u)
    const along = v * len
    const thin = .035
    const edge = .5 + .5 * Math.sin(x * waves * 2.3 + phase) * Math.sin(x * waves + otherPhase)
    const heaped = heap * smooth(.0, .25, u) * smooth(1.02, .72, u)
    const crease = corner(x, Math.min(along, depth))
    if (along < depth) {
      return [x, top(x, z0 + along) + .013 + (.009 + heaped * .05) * Math.max(-.6, crease) +
        heaped * (.06 + .05 * Math.sin(u * 16 + phase + along * 3)) * smooth(0, .1, along) *
          smooth(depth + .02, depth - .16, along), z0 + along]
    }
    const over = along - depth
    const lay = Math.min(1, over / thin)
    const farY = top(x, z1) + .013
    return [x + Math.sin(x * waves * 3 + phase) * .012 * over / drop,
      farY - over * (1 - .16 * slack * edge * over / drop),
      z1 + .012 + Math.sin(lay * Math.PI / 2) * .02 + (edge * .05 * slack) * smooth(0, drop, over)]
  }
  geo.sheet(34, 22, surfaceAt)
  // the sheet turned down over it
  if (!heap) {
    geo.set(FABRIC, [.84, .82, .76], { grow: .2 })
    const thick = dice.between(.12, .17)
    geo.sheet(6, 20, (u, v) => {
      const x = x0 + .01 + thick * (1 - u)
      const along = v * (depth + drop * .3)
      const z = Math.min(z1 + .034, z0 + along)
      return [x, (along < depth ? top(x, z) : top(x, z1) - (along - depth)) + .024 + Math.sin(u * Math.PI) * .012,
        z + (along > depth ? .012 : 0)]
    })
  }
  return surfaceAt
}

// squared off, the way they taught it
export function folded(geo, dice, x, y, z, wide = .44, depth = .36, colour = dice.pick(WOOL)) {
  geo.push().move(x, y, z).rotY(dice.between(-.12, .12))
  for (let i = 0; i < 4; i++) {
    const width = dice.between(-.008, .008)
    geo.set(FABRIC, colour.map(v => v * dice.between(.93, 1.05)), { grow: .2 }).slab(-wide / 2 + width, i * .026,
      -depth / 2, wide / 2 + width, i * .026 + .029, depth / 2 - (i % 2) * .008, .013)
  }
  geo.pop()
}

// A whole bed. state: made, slept in, or stripped and left ready for somebody
export function bedding(geo, dice, x0, x1, y, height, z0, z1,
  { state = dice.weighted({ made: 4, slept: 4, bare: 2 }), drop = .2, colour = dice.pick(WOOL) } = {})
{
  const top = mattress(geo, dice, x0, x1, y, height, z0, z1, state === 'made' ? .4 : dice.between(.5, 1))
  const cz = (z0 + z1) / 2
  const white = dice.pick([[1, .96, .88], [.88, .9, .88], [.92, .86, .72]])
  const onTop = (x, z) => top(x, z)
  if (state === 'bare') {
    const width = dice.between(.26, .34)
    folded(geo, dice, x1 - width, onTop(x1 - width, cz) - .01, cz, .44, .36, colour)
    geo.set(FABRIC, white, { grow: .25 })
    pillow(geo, dice, x1 - width, onTop(x1 - width, cz) + .1, cz, dice.between(-.2, .2))
    return
  }
  geo.set(FABRIC, white, { grow: .25 })
  pillow(geo, dice, x0 + .27, onTop(x0 + .27, cz) - .012, cz,
    Math.PI / 2 + (state === 'made' ? dice.between(-.06, .06) : dice.between(-.5, .5)), Math.min(.58, z1 - z0 - .1))
  if (state === 'made') {
    blanket(geo, dice, top, x0 + .52, x1 + .005, z0, z1, { drop, colour })
  } else {
    const width = dice.between(.35, .8)
    blanket(geo, dice, top, x0 + .5 + width, x1 - .02, z0 + .02, z1, { drop: drop * dice.between(.7, 1.5),
      heap: dice.between(.6, 1), colour })
  }
}

// One towel or sheet folded in three, all in one surface, the round edge to the front, .06 high
export function towel(geo, dice, x, y, z, wide, distance, tint) {
  const vertexStart = geo.vertexCount
  const from = dice.between(-.03, .03)
  const height = .06
  const x0 = x - wide / 2 + dice.between(-.008, .008)
  const shift = dice.between(-.012, .012)
  const frontZ = z + distance / 2 + shift
  const backZ = z - distance / 2
  geo.set(FABRIC, tint.map(v => v * dice.between(.92, 1.06)), { rust: 0, grow: 0 })
  const place = v =>
    v < .12
      ? [0, backZ + (distance - .02) * v / .12]
      : v > .88
      ? [height, backZ + (distance - .02) * (1 - v) / .12]
      : (corner => [height * corner,
        frontZ - .02 + .02 * Math.abs(Math.sin(corner * 9.4248)) ** .6 * (1 - .25 * Math.abs(corner * 2 - 1))])(
          (v - .12) / .76
        )
  geo.sheet(3, 20, (u, v) => {
    const [back, side] = place(v)
    return [x0 + wide * u, y + back + .004 * Math.sin(u * 3 + from * 90) * (back > .03 ? 1 : 0), side + from * (u - .5)]
  })
  for (let firstVertex = vertexStart; firstVertex < geo.vertexCount; firstVertex++) {
    const [back, side] = place(geo.uv[firstVertex * 2 + 1])
    geo.uv[firstVertex * 2] *= wide * 3
    geo.uv[firstVertex * 2 + 1] = (back + side) * 3
  }
  for (const end of [0, 1]) {
    const farX = x0 + wide * end
    const quad = [[farX, y, backZ], [farX, y, frontZ - .012], [farX, y + height, frontZ - .012], [farX, y + height,
      backZ]]
    if (!end) quad.reverse()
    geo.quad(...(end ? [quad[1], quad[0], quad[3], quad[2]] : [quad[3], quad[2], quad[1], quad[0]]), [end ? 1 : -1, 0,
      0])
  }
}
