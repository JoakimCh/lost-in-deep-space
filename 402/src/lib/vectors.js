// Places and directions as plain lists, [x, y, z]. Every one of these makes a new list and leaves what it gets alone.
// Vec3 in maths.js is the other kind: an object that is changed in place, for whatever happens in every picture.
//   import * as V from '../lib/vectors.js'      V.add(pos, dir, 2)      two along dir from pos
export const add = (from, dir,
  times = 1) => [from[0] + dir[0] * times, from[1] + dir[1] * times, from[2] + dir[2] * times]
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const mul = (v, times) => [v[0] * times, v[1] * times, v[2] * times]
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const len = v => Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2])

// the same direction, one long
export const unit = v => {
  const long = len(v) || 1
  return [v[0] / long, v[1] / long, v[2] / long]
}

// part of the way from one to the other. Colours are mixed the same way
export const mix = (from, to, share) => from.map((v, i) => v + (to[i] - v) * share)

// how far apart, seen from above
export const levelDistance = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2])
