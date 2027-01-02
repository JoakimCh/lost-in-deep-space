// From what a builder made (ship/geo.js) to a shape that can be drawn. This is the only place that knows both.
import { Geometry, Attribute } from '../lib/geometry.js'
import { Vec3, Ball } from '../lib/maths.js'
import { rareOf, finishRuns } from '../ship/geo.js'

// rig: four numbers for every corner, for what moves by a function of its own (poses.js): what they mean is up to that
// function
// faces: are they needed, and the runs of the finishes? (finished.js)
export const WANTED = { faces: false }

export function toGeometry(geo, rig) {
  const lists = { position: new Attribute(geo.pos, 3), normal: new Attribute(geo.nor, 4), uv: new Attribute(geo.uv, 2),
    color: new Attribute(geo.col, 4), mat: new Attribute(geo.mat, 4) }
  if (rig) lists.rig = new Attribute(rig, 4)
  if (WANTED.faces) lists.face = new Attribute(geo.face || new Int16Array(geo.pos.length / 3 * 4), 4)
  const geometry = new Geometry(lists, new Attribute(geo.idx, 1))
  geometry.rare = geo.rare || rareOf(geo) || []
  if (WANTED.faces) geometry.kinds = geo.kinds || finishRuns(geo)
  if (geo.ball) geometry.ball = new Ball(new Vec3(...geo.ball), geo.ball[3])
  return geometry
}
