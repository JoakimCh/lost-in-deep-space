// Himself, seen from outside: a man in ship's overalls, for when he is dead. The joints say how he lies; the limbs are
// drawn between them, so any pose works.
import { MATERIAL } from './geo.js'
import { body } from './shops.js'

const add = (first, second, amount = 1) => first.map((v, i) => v + second[i] * amount)
const sub = (a, b) => a.map((v, i) => v - b[i])
const len = v => Math.hypot(...v)

const unit = v => {
  const length = len(v) || 1
  return v.map(ring => ring / length)
}

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const CLOTH = [.3, .36, .42]
const SKIN = [.78, .6, .5]
const HAIR = [.13, .1, .08]
const BOOT = [.3, .28, .27]
const clean = { rust: 0, grow: 0 }

// Every joint in metres. Lying: y is up from the floor, head towards -z. s: left and right side
export const LIE = { // on his front, one arm reaching ahead, one knee drawn up
  hip: [0, .125, .02],
  chest: [.02, .14, -.4],
  neck: [.03, .15, -.56],
  head: [.05, .125, -.72],
  up: [0, -1, 0],
  look: [-.8, -.25, -.3],
  arm: [[[-.2, .1, -.5], [-.44, .055, -.62], [-.38, .04, -.88]], [[.22, .1, -.47], [.42, .06, -.27], [.3, .045, -.06]]],
  leg: [[[-.09, .11, .06], [-.13, .075, .5], [-.17, .06, .92]], [[.1, .11, .05], [.4, .085, .27], [.24, .06, .62]]],
  toe: [[-.25, -.35, .9], [.3, -.35, .88]]
}

// without weight: everything a little bent, nothing holding on to anything. Upright, y up, facing -z
export const DRIFT = {
  hip: [0, 0, 0],
  chest: [0, .42, -.05],
  neck: [0, .58, -.06],
  head: [.02, .75, -.1],
  up: [0, 0, -1],
  look: [.05, -.2, -1],
  arm: [[[-.2, .52, -.05], [-.44, .42, -.2], [-.52, .6, -.36]], [[.2, .52, -.05], [.47, .5, -.12], [.6, .3, -.32]]],
  leg: [[[-.09, -.04, 0], [-.15, -.42, -.2], [-.18, -.74, .06]], [[.09, -.04, 0], [.17, -.38, -.27], [.2, -.76, -.13]]],
  toe: [[0, -.6, -.75], [.1, -.75, -.6]]
}

// a sleeve through three points, thickest above, with folds at the bend
function limb(geo, place, thick, sides) {
  const pts = []
  const count = 16
  for (let i = 0; i <= count; i++) {
    const share = i / count
    const near = add(place[0], sub(place[1], place[0]), share)
    const far = add(place[1], sub(place[2], place[1]), share)
    pts.push(add(near, sub(far, near), share))
  }
  const points = pts.map((point, i) => {
    const share = i / count
    const bent = share < .5
      ? add(place[0], sub(place[1], place[0]), share * 2)
      : add(place[1], sub(place[2], place[1]), share * 2 - 1)
    return add(point, sub(bent, point), .55)
  })
  geo.tube(points,
    share =>
      thick[0] + (thick[1] - thick[0]) * share + .005 * Math.sin(share * 40) * Math.exp(-((share - .5) ** 2) * 40),
    sides, true)
}

export function man(geo, lie, low) {
  // the trunk in its own frame: x across, y along, z to the front
  const sides = low ? 9 : 16
  const was = geo.solid
  geo.solid = false
  const spine = unit(sub(lie.chest, lie.hip))
  const front = unit(lie.up)
  const frame = (at, y, z) => {
    const x = unit(cross(y, z))
    const side = cross(x, y)
    return { x, y, z: side, at }
  }
  const put = (frame, rows, layer) => {
    const before = geo.vertexCount
    body(geo, 0, 0, 0, rows, layer)
    for (let vertexCount = before; vertexCount < geo.vertexCount; vertexCount++) {
      const point = [0, 1, 2].map(axis => geo.pos[vertexCount * 3 + axis])
      const ring = [0, 1, 2].map(axis => geo.nor[vertexCount * 4 + axis])
      for (let index = 0; index < 3; index++) {
        geo.pos[vertexCount * 3 + index] = frame.at[index] + frame.x[index] * point[0] + frame.y[index] * point[1] +
          frame.z[index] * point[2]
        geo.nor[vertexCount * 4 + index] = frame.x[index] * ring[0] + frame.y[index] * ring[1] +
          frame.z[index] * ring[2]
      }
    }
  }
  geo.set(MATERIAL.FABRIC, CLOTH, clean)
  put(frame(lie.hip, spine, front), [[-.1, .01, .01], [-.085, .11, .08], [-.02, .165, .112], [.08, .16, .11], [.16,
    .152, .105], [.28, .17, .115], [.4, .19, .12], [.49, .175, .1], [.55, .1, .07], [.59, .065, .06], [.6, .01, .01]],
    sides + 8)
  geo.set(MATERIAL.RUBBER, [.5, .4, .3], clean)
  put(frame(add(lie.hip, spine, .085), spine, front), [[-.02, .162, .113], [-.018, .168, .118], [.018, .168, .118], [
    .02,
    .155,
    .108
  ]], sides + 8)
  for (const end of [0, 1]) {
    geo.set(MATERIAL.FABRIC, CLOTH, clean)
    limb(geo, lie.arm[end], [.062, .043], sides)
    limb(geo, lie.leg[end], [.088, .058], sides)
    // the glove he wears all the time, fingers bare
    const [, elbow, hand] = lie.arm[end]
    const dir = unit(sub(hand, elbow))
    const across = unit(cross(dir, [0, 1, .01]))
    const up = cross(across, dir)
    geo.set(MATERIAL.FABRIC, [.33, .35, .36], clean).tube([add(hand, dir, -.05), add(hand, dir, .0),
      add(hand, dir, .045), add(hand, dir, .085)], share => .037 + .004 * Math.sin(share * 3), sides, true)
    geo.set(MATERIAL.FUR, SKIN, { ...clean, variant: 2 })
    for (let index = 0; index < 4; index++) {
      const knuckle = add(add(hand, dir, .08), across, (index - 1.5) * .019)
      const tip = add(add(knuckle, dir, .035), up, -.004)
      const site = add(add(knuckle, dir, .062 - Math.abs(index - 1.4) * .006), up, -.016)
      geo.tube([knuckle, tip, site], share => .0088 - share * .002, low ? 5 : 8, true)
    }
    geo.tube([add(add(hand, dir, .03), across, (end ? 1 : -1) * .033),
      add(add(hand, dir, .06), across, (end ? 1 : -1) * .052),
      add(add(hand, dir, .085), across, (end ? 1 : -1) * .056)], share => .011 - share * .003, low ? 5 : 8, true)
    const foot = lie.leg[end][2]
    const toe = unit(lie.toe[end])
    const shin = unit(sub(lie.leg[end][1], foot))
    geo.set(MATERIAL.RUBBER, BOOT, clean).tube([add(foot, shin, .16), add(foot, shin, .08), foot], share =>
      .066 - share * .006, sides, true)
    put(frame(add(add(foot, shin, -.02), toe, -.06), toe, shin), [[-.01, .02, .02], [0, .04, .045], [.05, .043, .05], [
      .13,
      .047,
      .042
    ], [.2, .045, .03], [.235, .025, .018], [.24, .005, .005]], sides)
  }
  const headDir = unit(sub(lie.head, lie.neck))
  const look = unit(lie.look)
  geo.set(MATERIAL.FUR, SKIN, { ...clean, variant: 2 }).tube([add(lie.neck, headDir, -.04), add(lie.neck, headDir, .04),
    add(lie.neck, headDir, .09)], .052, sides, true)
  // skull and jaw
  put(frame(add(lie.head, headDir, -.1), headDir, look), [[-.02, .02, .03, .02], [0, .05, .06, .018], [.04, .064, .082,
    .008], [.09, .072, .09], [.14, .074, .092, -.004], [.19, .062, .078, -.008], [.215, .035, .045, -.01], [.222, .005,
    .005, -.01]], sides + 4)
  geo.set(MATERIAL.FABRIC, HAIR, clean)
  put(frame(add(lie.head, headDir, -.1), headDir, look), [[.02, .03, .03, -.062], [.06, .072, .055, -.045], [.1, .079,
    .07, -.035], [
    .15,
    .08,
    .082,
    -.02
  ], [.195, .07, .083, -.012], [.224, .045, .056, -.012], [.234, .005, .005, -.012]], sides + 4)
  const ear = unit(cross(headDir, look))
  geo.set(MATERIAL.FUR, SKIN, { ...clean, variant: 2 })
  if (!low) {
    for (const side of [-1, 1]) {
      const point = add(add(lie.head, headDir, -.015), ear, side * .073)
      geo.blob(...point, .012, .024, .016, 8, .1)
    }
    geo.tube([add(add(lie.head, headDir, .02), look, .083), add(add(lie.head, headDir, -.012), look, .106),
      add(add(lie.head, headDir, -.022), look, .09)], share => .009 + .005 * share, 7, true)
  }
  geo.solid = was
  return geo
}
