// Cinema chairs: a bowed back in a plywood shell, a seat that tips up by itself, cast standards between them with a
// round wooden arm on top.
// In rows by the hundred, so everything is plain sheets: no dice thrown by any shape, and few triangles.
import { made } from './made.js'
import { MATERIAL } from './geo.js'

const { FABRIC, TIMBER, CERAMIC } = MATERIAL
const IRON = [.13, .12, .11]
const PLY = [.62, .36, .19]
// stuffed, w wide and h high in the xy plane, its front towards +z. top, foot: how round the corners are. wrap: how far
// the sides come forward
export function pad(...args) {
  return made('soft', pad_, args)
}

function pad_(geo, cloth, width, height,
  { top = .13, foot = .04, soft = .06, shell = .03, wrap = .035, sag = .3, stepsU = 8, stepsV = 9,
    back = [TIMBER, PLY, { rust: 0, grow: .06 }] })
{
  const edge = y => {
    const edge = y > height - top ? (y - height + top) / top : y < foot ? (foot - y) / foot : 0
    const radius = y > height / 2 ? top : foot
    return width / 2 - radius * (1 - Math.sqrt(Math.max(0, 1 - edge * edge)))
  }
  // closer together towards the edges
  const row = v => height * (.5 - .5 * Math.cos(Math.PI * (.08 + v * .84)) - .0157) / .9686
  const at = (innerPlace, v, innerSoft) => {
    const y = Math.max(0, Math.min(height, row(v)))
    const place = y / height * 2 - 1
    const full = (1 - Math.abs(innerPlace) ** 5) * (1 - Math.abs(place) ** 7)
    let z = full * innerSoft
    if (innerSoft > 0) { z -= soft * sag * Math.exp(-(innerPlace * innerPlace * 2 + (place + .15) ** 2 * 1.6)) * full }
    return [innerPlace * edge(y), y, z + wrap * innerPlace * innerPlace]
  }
  // the weave and the grain run straight, whatever the outline does
  const flat = (from, facing, scale) => {
    for (let vertex = from; vertex < geo.vertexCount; vertex++) {
      const x = 2 * geo.uv[vertex * 2] - 1
      const y = row(geo.uv[vertex * 2 + 1])
      geo.uv[vertex * 2] = facing * x * edge(Math.max(0, Math.min(height, y))) * scale
      geo.uv[vertex * 2 + 1] = y * scale
    }
  }
  const vertexStart = geo.vertexCount
  const known = ['pad', width, height, top, foot, soft, shell, wrap, sag].join(' ')
  geo.set(FABRIC, cloth, { rust: 0, grow: .06 }).sheet(stepsU, stepsV, (u, v) => at(2 * u - 1, v, soft), 1,
    known + ' front')
  flat(vertexStart, 1, 3.4)
  const firstVertex = geo.vertexCount
  geo.set(...back).sheet(5, stepsV, (u, v) => at(1 - 2 * u, v, -shell), 1, known + ' back')
  flat(firstVertex, -1, 1.5)
}

// from the side: [height, front, back], front being towards the screen
const CAST = [[0, -.13, .2], [.035, -.12, .19], [.1, -.03, .12], [.3, -.015, .13], [.44, -.05, .17], [.53, -.14, .17], [
  .565,
  -.17,
  .16
]]

// the cast piece two neighbours share. aisle: the open side, 1 or -1, gets a wooden panel
export function standard(geo, aisle) {
  geo.set(CERAMIC, IRON, { rust: .35, grow: .08, variant: 4 })
  const THICK = .017
  const count = CAST.length - 1
  for (let i = 0; i < count; i++) {
    const [y0, x0, z0] = CAST[i]
    const [y1, x1, z1] = CAST[i + 1]
    geo.quad([x0, y0, THICK], [z0, y0, THICK], [z1, y1, THICK], [x1, y1, THICK], [0, 0, 1]).quad([z0, y0, -THICK], [x0,
      y0, -THICK], [x1, y1, -THICK], [z1, y1, -THICK], [0, 0, -1]).quad([x0, y0, -THICK], [x0, y0, THICK], [x1, y1,
        THICK], [x1, y1, -THICK], null).quad([z0, y0, THICK], [z0, y0, -THICK], [z1, y1, -THICK], [z1, y1, THICK], null)
  }
  const firstVertex = geo.vertexCount
  geo.set(TIMBER, [.8, .46, .24], { rust: 0, grow: .06 }).sheet(10, 7, (u, hereV) => {
    const edge = u * Math.PI * 2
    const v = .5 - .5 * Math.cos(hereV * Math.PI)
    const swell = Math.max(.02, 1 - Math.abs(2 * v - 1) ** 9) ** .5
    return [-.21 + v * .4, .578 + Math.sin(edge) * .017 * swell + .012 * Math.sin(v * 3),
      Math.cos(edge) * (.031 - .006 * v) * swell]
  }, 1, 'arm rest')
  geo.weave(firstVertex, .5, 1.2)
  if (aisle) {
    const firstVertex = geo.vertexCount
    const z = aisle * (THICK + .012)
    const curveAt = y => .5 - .5 * Math.cos(Math.min(1, y) * Math.PI)
    geo.set(TIMBER, PLY, { rust: 0, grow: .06 })
    const surfaceAt = (u,
      v) => [(aisle > 0 ? 1 : -1) * (u - .5) * (.27 - .05 * curveAt(v * 1.4)) + .015, .09 + v * .45, z]
    geo.sheet(2, 5, surfaceAt)
    geo.weave(firstVertex, .4, .7)
    for (const end of [0, 1]) {
      geo.quad(...[[end, 0, 1], [end, 0, 0], [end, 1, 0], [end, 1, 1]].map(([u, v, side]) => {
        const pos = surfaceAt(u, v)
        return [pos[0], pos[1], side ? z : aisle * THICK]
      }), null)
    }
  }
}

// faces -x, stands on y = 0, the row runs along z. up: 0 for down, 1 for tipped up
export function chair(geo, cloth, up) {
  geo.push().rotY(-Math.PI / 2)
  geo.push().move(0, .37, -.17).rotX(-.17)
  pad(geo, cloth, .53, .6, {})
  geo.pop()
  geo.push().move(0, .43, -.1).rotX(-Math.PI / 2 - .07 - up * 1.2).move(0, -.43, 0)
  pad(geo, cloth, .5, .46, { top: .03, foot: .09, soft: .085, shell: .035, wrap: .012, sag: .28 })
  geo.pop()
  geo.pop()
}
