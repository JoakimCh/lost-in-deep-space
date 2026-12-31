// From what a builder made (ship/geo.js) to a shape that can be drawn. This is the only place that knows both.
import { Geometry, Attribute } from '../lib/geometry.js'
import { Vec3, Ball } from '../lib/maths.js'
import { rareOf } from '../ship/geo.js'

// rig: four numbers for every corner, for what moves by a function of its own (poses.js): what they mean is up to that
// function
export function toGeometry(g, rig) {
  const lists = { position: new Attribute(g.pos, 3), normal: new Attribute(g.nor, 4), uv: new Attribute(g.uv, 2),
    color: new Attribute(g.col, 4), mat: new Attribute(g.mat, 4) }
  if (rig) lists.rig = new Attribute(rig, 4)
  const s = new Geometry(lists, new Attribute(g.idx, 1))
  s.rare = g.rare || rareOf(g) || []
  if (g.ball) s.ball = new Ball(new Vec3(...g.ball), g.ball[3])
  return s
}
