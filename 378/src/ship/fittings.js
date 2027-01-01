// What hangs on pipes and walls: cables, loose wires, pipes, valves and gauges.
import { MATERIAL, curve } from './geo.js'
import { made } from './made.js'
import { DARK, RED, COPPER } from './palette.js'
import * as V from '../lib/vectors.js'

const { PANEL, STEEL, RUBBER, CERAMIC } = MATERIAL

export function cable(site, from, to, sag, radius = .012, tint = [1, 1, 1], count = 9) {
  const geo = site.geo
  const middle = V.mul(V.add(from, to), .5)
  middle[1] -= sag
  geo.set(RUBBER, tint, { grow: .6 }).tube(
    curve([from, [(from[0] + middle[0]) / 2, from[1] * .25 + middle[1] * .75, (from[2] + middle[2]) / 2], middle, [
      (to[0] + middle[0]) / 2,
      to[1] * .25 + middle[1] * .75,
      (to[2] + middle[2]) / 2
    ], to], count),
    radius,
    5
  )
}

// Loose bundle dangling from a point, frayed copper ends
export function dangling(site, x0, len, count) {
  const { geo, dice } = site
  for (let i = 0; i < count; i++) {
    const list = len * dice.between(.4, 1)
    const dx = dice.between(-.3, .3)
    const dz = dice.between(-.3, .3)
    const rad = dice.between(.006, .02)
    const start = [x0[0] + dx, x0[1] - list, x0[2] + dz]
    geo.set(RUBBER, dice.pick([[1, 1, 1], [1, 1, 1], [5, .9, .6], [4, 3.4, .8], [1, 2, 4]]), { grow: .7 })
    geo.tube(
      curve([x0, [x0[0] + dx * .2, x0[1] - list * .4, x0[2] + dz * .3], [x0[0] + dx * 1.4, x0[1] - list * .85,
        x0[2] + dz], start], 9),
      rad,
      5
    )
    geo.set(STEEL, COPPER, { rust: .2 }).cyl(start, [start[0] + dice.between(-.02, .02), start[1] - .04, start[2]],
      rad * .5, rad * .2, 5, false)
  }
}

export function pipe(...args) {
  return made('iron', pipe_, args)
}

// straight runs with elbows, flanges and brackets
function pipe_(site, pts, radius, tint = DARK, layer = STEEL) {
  const { geo } = site
  geo.set(layer, tint, { rust: .75 })
  const points = [pts[0]]
  for (let i = 1; i < pts.length - 1; i++) {
    const y0 = V.unit(V.sub(pts[i - 1], pts[i]))
    const dir = V.unit(V.sub(pts[i + 1], pts[i]))
    const bend = radius * 2.2
    for (let index = 0; index <= 4; index++) {
      const u = index / 4
      points.push(V.add(pts[i], V.add(V.mul(y0, bend * (1 - u) * (1 - u)), V.mul(dir, bend * u * u))))
    }
  }
  // for bullets (game/steam.js); i: which line it is part of
  points.push(pts[pts.length - 1])
  geo.tube(points, radius, radius > .06 ? 12 : 8)
  if (site.tubes) {
    const tubeCount = site.tubes.length
    for (let index = 1; index < pts.length; index++) {
      site.tubes.push({ from: geo.point(pts[index - 1]), to: geo.point(pts[index]), radius, index: tubeCount })
    }
  }
  for (let i = 0; i < pts.length - 1; i++) {
    const leg = V.sub(pts[i + 1], pts[i])
    const count = V.len(leg)
    const line = V.unit(leg)
    if (count > 1) {
      for (let index = .5; index < count; index += site.dice.between(1.3, 2.4)) {
        const point = V.add(pts[i], V.mul(line, index))
        geo.set(STEEL, [.8, .7, .6], { rust: .9 }).cyl(V.add(point, V.mul(line, -.025)),
          V.add(point, V.mul(line, .025)), radius * 1.45, radius * 1.45, 12)
      }
    }
  }
}

// the collar where a pipe goes into the wall
export const rose = (geo, x, y, z, radius0) => {
  const was = geo.solid
  geo.solid = false
  geo.set(STEEL, [1.3, 1.3, 1.3], { rust: .4 }).cyl([x, y, z - .012], [x, y, z + .008], radius0, radius0 * .92, 18)
  geo.solid = was
}

export function valve(...args) {
  return made('iron', valve_, args)
}

function valve_(site, x, y, z, radius = .11) {
  const { geo } = site
  geo.push().move(x, y, z)
  geo.set(STEEL, DARK, { rust: .9 }).cyl([0, 0, -.1], [0, 0, 0], .02)
  const wheel = () => {
    geo.set(PANEL, RED, { rust: .8 })
    const ring = []
    for (let i = 0; i <= 18; i++) {
      ring.push([Math.cos(i / 18 * 6.2832) * radius, Math.sin(i / 18 * 6.2832) * radius, 0])
    }
    geo.tube(ring, .012, 6)
    for (let i = 0; i < 3; i++) {
      const y0 = i * 1.047
      geo.cyl([Math.cos(y0) * radius, Math.sin(y0) * radius, 0], [-Math.cos(y0) * radius, -Math.sin(y0) * radius, 0],
        .008, .008, 6, false)
    }
  }
  if (site.part) {
    site.part([0, 0, 0], 'spin', wheel, { axis: [0, 0, 1], name: 'handwheel' })
  } else {
    wheel()
  }
  geo.pop()
}

export function gauge(site, x, y, z) {
  const { geo } = site
  geo.set(STEEL, [1.3, 1.2, 1], { rust: .4 }).cyl([x, y, z - .05], [x, y, z], .07, .075, 18)
  geo.push().move(x, y, z)
  dialOf(geo)
  geo.pop()
}

// a white dial, looking along +z: marks round three quarters of it, the last stretch red, a needle
export function dialOf(geo) {
  const smooth = { rust: 0, grow: .05, variant: 2 }
  const at = i => (-135 + i * 27) * Math.PI / 180
  const y0 = geo.point([0, 0, 0])
  const face = (angle, inner, outer, width0, width1, z) => {
    const sine = Math.sin(angle)
    const cosine = Math.cos(angle)
    const pointAt = (radius, wide) => [sine * radius + cosine * wide, cosine * radius - sine * wide, z]
    geo.quad(pointAt(inner, -width0), pointAt(inner, width0), pointAt(outer, width1), pointAt(outer, -width1), [0, 0,
      1])
  }
  geo.set(CERAMIC, [.95, .93, .85], smooth).cyl([0, 0, 0], [0, 0, .003], .06, .06, 18)
  geo.set(CERAMIC, [.04, .04, .04], smooth)
  for (let i = 0; i < 11; i++) face(at(i), i % 5 ? .044 : .038, .052, .0014, .0014, .0035)
  face(at((Math.abs(Math.sin(y0[0] * 12.99 + y0[1] * 78.2 + y0[2] * 37.7)) * 97 % 1) ** 2 * 9), -.012, .044, .0026,
    .0006, .0048)
  geo.set(CERAMIC, [.6, .06, .03], smooth)
  for (const i of [8.5, 9.5]) face(at(i), .0535, .0575, .0125, .0132, .0035)
}

export function gaugeFlat(site, x, y, z) {
  const { geo } = site
  geo.set(STEEL, [1.2, 1.2, 1.1], { rust: .3 }).cyl([x, y, z], [x, y + .015, z], .07, .065, 18)
  geo.push().move(x, y + .014, z).rotX(-Math.PI / 2)
  dialOf(geo)
  geo.pop()
}
