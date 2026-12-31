// Which triangles of a room can show up in a part of the picture. A room's triangles come in blocks (BLOCK, ship/geo.js), each with a box round it, and every block in small pieces (FINE) with boxes of their own.
// A block wholly in view is drawn as it is. One that the edge runs through is looked at piece by piece. The answer is a list of runs: from where in the index, and how much.
// This is asked for every room in view, twice for each picture (his eyes and his lamp), thousands of boxes in all, so nothing is made here that is not kept.
import { BLOCK, FINE } from '../ship/geo.js'

const N = BLOCK * 3, F = FINE * 3, K = BLOCK / FINE, NEAR = 64 * 3 // a gap this small is drawn along: cheaper than another call
export const MOST = 24 // runs in a room, at the most: then the narrowest gaps are drawn along
const Q = new Float64Array(20), HI = new Int32Array(15), LO = new Int32Array(15) // five planes; and which corner of a box lies furthest to their inner side, and which furthest out
let from = new Int32Array(4096), to = new Int32Array(4096), gaps = new Int32Array(4096)

// Which of these planes (a bit for each) run through this box. 0: it is inside all of them. -1: outside one, so out of view.
// What lies in the box need not be asked about the others: mostly one plane is left of five
function crossed(B, b, planes) {
  let through = 0
  for (let k = 0, c = 0, bit = 1; bit <= planes; k += 4, c += 3, bit <<= 1) {
    if (!(planes & bit)) continue; const x = Q[k], y = Q[k + 1], z = Q[k + 2], w = Q[k + 3]
    if (x * B[b + HI[c]] + y * B[b + HI[c + 1]] + z * B[b + HI[c + 2]] + w < 0) return -1
    if (x * B[b + LO[c]] + y * B[b + LO[c + 1]] + z * B[b + LO[c + 2]] + w < 0) through |= bit
  } return through
}
function out(B, b, planes) { // the same for the smallest pieces, where only out of view or not matters
  for (let k = 0, c = 0, bit = 1; bit <= planes; k += 4, c += 3, bit <<= 1) if (planes & bit && Q[k] * B[b + HI[c]] + Q[k + 1] * B[b + HI[c + 1]] + Q[k + 2] * B[b + HI[c + 2]] + Q[k + 3] < 0) return true
  return false
}
// The boxes round every eight blocks: a room is built thing by thing, so neighbours in the list are neighbours in the room, and most of it is settled with one look
const GROUP = 8
function around(B) {
  const W = new Float32Array(Math.ceil(B.length / 6 / GROUP) * 6); for (let i = 0; i < W.length; i++) W[i] = i % 6 < 3 ? Infinity : -Infinity
  for (let b = 0; b < B.length; b += 6) { const o = Math.floor(b / 6 / GROUP) * 6; for (let k = 0; k < 3; k++) { if (B[b + k] < W[o + k]) W[o + k] = B[b + k]; if (B[b + k + 3] > W[o + k + 3]) W[o + k + 3] = B[b + k + 3] } } return W
}
// boxes, fine: six numbers a box. at: where the room stands. rect: the part of the picture, [left, bottom, right, top] from -1 to 1. view: the camera's matrix. end: the length of the index. list: the one to fill, [{ start, count }]
export function inView(boxes, fine, at, rect, view, end, list) {
  const spare = .02
  for (let k = 0; k < 5; k++) { // left, bottom, right, top, and what is behind him
    const a = k & 1, s = k < 2 ? 1 : -1, e = k < 4 ? rect[k] + (k < 2 ? -spare : spare) : 0, o = k * 4; for (let i = 0; i < 4; i++) Q[o + i] = k === 4 ? view[i * 4 + 3] : s * (view[i * 4 + a] - e * view[i * 4 + 3])
    Q[o + 3] += Q[o] * at.x + Q[o + 1] * at.y + Q[o + 2] * at.z; for (let i = 0; i < 3; i++) { const up = Q[o + i] > 0; HI[k * 3 + i] = up ? i + 3 : i; LO[k * 3 + i] = up ? i : i + 3 }
  }
  let c = 0; if (from.length < fine.length / 6 + 1) { from = new Int32Array(fine.length); to = new Int32Array(fine.length); gaps = new Int32Array(fine.length) }
  const M = fine.length / 6
  const wide = boxes.wide ||= around(boxes); let some = 31
  for (let b = 0, i = 0; b < boxes.length; b += 6, i++) {
    if (i % GROUP === 0) { some = crossed(wide, i / GROUP * 6, 31); if (some < 0) { b += (GROUP - 1) * 6; i += GROUP - 1; continue } }
    const q = some && crossed(boxes, b, some); if (q < 0) continue
    if (!q) { const s = i * N; if (c && s - to[c - 1] <= NEAR) to[c - 1] = s + N; else { from[c] = s; to[c++] = s + N } continue }
    for (let j = i * K, l = Math.min(j + K, M); j < l; j++) if (!out(fine, j * 6, q)) { const s = j * F; if (c && s - to[c - 1] <= NEAR) to[c - 1] = s + F; else { from[c] = s; to[c++] = s + F } }
  }
  if (c > MOST) { // the widest gaps stay. Of equal ones the later
    for (let i = 1; i < c; i++) gaps[i - 1] = from[i] - to[i - 1]
    const least = gaps.subarray(c - 1, 2 * c - 2); least.set(gaps.subarray(0, c - 1)); least.sort(); const w = least[c - MOST]; let drop = 0; for (let i = 0; i < c - MOST; i++) if (least[i] === w) drop++ // w: the narrowest that stays; drop: how many as wide as that go
    let n = 0; for (let i = 1; i < c; i++) { const g = gaps[i - 1]; if (g > w || g === w && drop-- <= 0) { to[n++] = to[i - 1]; from[n] = from[i] } } to[n] = to[c - 1]; c = n + 1
  }
  const kept = list.kept ||= []; list.length = c; for (let i = 0; i < c; i++) { const r = kept[i] ||= { start: 0, count: 0 }; r.start = from[i]; r.count = Math.min(to[i], end) - from[i]; list[i] = r } return list
}
