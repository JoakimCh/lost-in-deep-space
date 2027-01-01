// Everything that is stuffed: seats, backs and arms with round edges, crowned where nobody sat and hollow where they
// did.
// Lies in the current frame: wide along x, deep along z, its underside at y = 0 and thick upwards. Turn the frame for a
// back. It has no underside.
import { made } from './made.js'
import { MATERIAL } from './geo.js'

const ease = along => along * along * (3 - 2 * along)
// ridges: how many stuffed channels, repeating along `across`. sag: how deep the hollow is. stepsU, stepsV: how finely
// it is cut. Set the material first. Returns the surface, for stitching things on
export function cushion(...args) {
  return made('soft', cushion_, args)
}

function cushion_(geo, dice, width, height, otherDeep,
  { round = Math.min(.05, height * .45), ridges = 0, across = 'x', deep = .034, sag = .02, crown = .02,
    stepsU: wishU = 14, stepsV: wishV = 12, piping = null, split = 0 } = {})
{
  const bendX = dice.between(-.2, .2)
  const bendZ = dice.between(-.2, .2)
  const phase = [dice.between(0, 6), dice.between(0, 6)]
  const tear = dice.random() < split
  const buttonX = dice.between(-.4, .4)
  const buttonZ = dice.between(-.4, .4)
  const buttonTurn = dice.between(0, 3.14)
  const buttonLong = dice.between(.05, .11)
  const edgeFrom = .74
  const side = (place, half) => {
    const lengthways = Math.abs(place)
    const sign = Math.sign(place)
    if (lengthways <= edgeFrom) return [sign * lengthways / edgeFrom * (half - round), 0]
    const over = (lengthways - edgeFrom) / (1 - edgeFrom)
    return over < .62
      ? [sign * (half - round + Math.sin(over / .62 * 1.5708) * round), (1 - Math.cos(over / .62 * 1.5708)) * round]
      : [sign * half, round + (over - .62) / .38 * (height - round)]
  }
  const at = (crosswise, along) => {
    const [x, dx] = side(crosswise, width / 2)
    const [z, dz] = side(along, otherDeep / 2)
    const sideways = x / width * 2
    const lengthways = z / otherDeep * 2
    const in1 = Math.max(0, 1 - sideways ** 4) * Math.max(0, 1 - lengthways ** 4)
    let y = height + crown * in1 -
      (sag + crown) * Math.exp(-((sideways - bendX) ** 2 + (lengthways - bendZ) ** 2) * 2.6) * in1 +
      .004 * Math.sin(x * 23 + phase[0]) * Math.sin(z * 19 + phase[1]) * in1
    if (ridges) {
      const share = (across === 'x' ? x / width : z / otherDeep) + .5
      y -= deep * (1 - Math.abs(Math.sin(share * ridges * Math.PI)) ** .6) * Math.min(1, in1 * 4 + .25)
    }
    return [x, Math.max(0, y - Math.min(height, dx + dz)), z]
  }
  const fine = normal => Math.max(normal, 12)
  const stepsU = ridges && across === 'x' ? fine(ridges * 6) : wishU
  const stepsV = ridges && across === 'z' ? fine(ridges * 6) : wishV
  const vertexStart = geo.vertexCount
  // the weave goes by the way along the cloth, or a tall side shows streaks
  geo.sheet(stepsU, stepsV, (u, v) => at(1 - 2 * u, 2 * v - 1))
  const lie = (place, half) => {
    const lengthways = Math.abs(place)
    const over = (lengthways - edgeFrom) / (1 - edgeFrom)
    return Math.sign(place) *
      (lengthways <= edgeFrom
        ? lengthways / edgeFrom * (half - round)
        : half - round + round * 1.5708 * Math.min(1, over / .62) + Math.max(0, over - .62) / .38 * (height - round)) *
      1.4
  }
  for (let firstVertex = vertexStart; firstVertex < geo.vertexCount; firstVertex++) {
    geo.uv[firstVertex * 2] = lie(2 * geo.uv[firstVertex * 2] - 1, width / 2)
    geo.uv[firstVertex * 2 + 1] = lie(2 * geo.uv[firstVertex * 2 + 1] - 1, otherDeep / 2)
  }
  // thinner than a dot on the simplest, a dotted line: left out there, or thicker if it is white
  if (piping) {
    const list = width / 2 - round * .25
    const depth = otherDeep / 2 - round * .25
    const y = height - round * .32
    const points = []
    for (const [cx, cz, amount] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) {
      for (let i = 0; i <= 3; i++) {
        const angle = (amount + i / 3) * 1.5708
        points.push([cx * (list - round) + Math.cos(angle) * round, y, cz * (depth - round) + Math.sin(angle) * round])
      }
    }
    points.push(points[0])
    geo.set(MATERIAL.CERAMIC, piping, { rust: 0, grow: .1, variant: 4 })
    if (geo.low > 1 && Math.min(...piping) < .5) {
      geo.dice?.random()
    } else {
      geo.tube(points, geo.low > 1 ? .012 : .006, 5)
    }
  }
  // where the stuffing looks out
  if (tear) {
    const cosine = Math.cos(buttonTurn)
    const sine = Math.sin(buttonTurn)
    const on = (length, lift) => {
      const point = at(Math.max(-.9, Math.min(.9, buttonX + (cosine * length - sine * lift) / width * 2 * edgeFrom)),
        Math.max(-.9, Math.min(.9, buttonZ + (sine * length + cosine * lift) / otherDeep * 2 * edgeFrom)))
      return point
    }
    for (const [amount, col, up] of [[1.35, [.1, .07, .05], .002], [1, [1.5, 1.15, .55], .004]]) {
      geo.set(MATERIAL.FABRIC, col, { rust: 0, grow: 0 }).sheet(10, 2, (u, v) => {
        const length = (1 - 2 * u) * buttonLong * (amount > 1 ? 1.08 : 1)
        const width = .016 * amount * ease(1 - Math.abs(1 - 2 * u)) * (1 + .3 * Math.sin(u * 23 + phase[0]))
        const point = on(length, (v * 2 - 1) * width)
        return [point[0], point[1] + up, point[2]]
      })
    }
  }
  return at
}
