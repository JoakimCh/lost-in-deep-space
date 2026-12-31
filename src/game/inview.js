// Which triangles of a room can show up in a part of the picture. A room's triangles come in blocks (BLOCK,
// ship/geo.js), each with a box round it, and every block in small pieces (FINE) with boxes of their own.
// A block wholly in view is drawn as it is. One that the edge runs through is looked at piece by piece. The answer is a
// list of runs: from where in the index, and how much.
// This is asked for every room in view, twice for each picture (his eyes and his lamp), thousands of boxes in all, so
// nothing is made here that is not kept.
import { BLOCK, FINE } from '../ship/geo.js'

// a gap this small is drawn along: cheaper than another call
const BLOCK_LONG = BLOCK * 3
const FINE_LONG = FINE * 3
const FINE_IN_BLOCK = BLOCK / FINE
const NEAR = 64 * 3
const MOST = 24 // runs in a room, at the most: then the narrowest gaps are drawn along
// five planes; and which corner of a box lies furthest to their inner side, and which furthest out
const PLANES = new Float64Array(20)
const INNER = new Int32Array(15)
const OUTER = new Int32Array(15)
let from = new Int32Array(4096)
let ends = new Int32Array(4096)
let gaps = new Int32Array(4096)

// Which of these planes (a bit for each) run through this box. 0: it is inside all of them. -1: outside one, so out of
// view.
// What lies in the box need not be asked about the others: mostly one plane is left of five
function crossed(bounds, box, planes) {
  let through = 0
  for (let step = 0, index = 0, bit = 1; bit <= planes; step += 4, index += 3, bit <<= 1) {
    if (!(planes & bit)) continue
    const planeA = PLANES[step]
    const planeB = PLANES[step + 1]
    const planeC = PLANES[step + 2]
    const planeD = PLANES[step + 3]
    if (planeA * bounds[box + INNER[index]] + planeB * bounds[box + INNER[index + 1]] +
        planeC * bounds[box + INNER[index + 2]] + planeD < 0) return -1
    if (planeA * bounds[box + OUTER[index]] + planeB * bounds[box + OUTER[index + 1]] +
        planeC * bounds[box + OUTER[index + 2]] + planeD < 0) through |= bit
  }
  return through
}

// the same for the smallest pieces, where only out of view or not matters
function out(bounds, box, planes) {
  for (let step = 0, index = 0, bit = 1; bit <= planes; step += 4, index += 3, bit <<= 1) {
    if (planes & bit &&
      PLANES[step] * bounds[box + INNER[index]] + PLANES[step + 1] * bounds[box + INNER[index + 1]] +
            PLANES[step + 2] * bounds[box + INNER[index + 2]] + PLANES[step + 3] < 0)
    {
      return true
    }
  }
  return false
}

// The boxes round every eight blocks: a room is built thing by thing, so neighbours in the list are neighbours in the
// room, and most of it is settled with one look
const GROUP = 8

function around(boxes) {
  const window = new Float32Array(Math.ceil(boxes.length / 6 / GROUP) * 6)
  for (let i = 0; i < window.length; i++) window[i] = i % 6 < 3 ? Infinity : -Infinity
  for (let step = 0; step < boxes.length; step += 6) {
    const offset = Math.floor(step / 6 / GROUP) * 6
    for (let index = 0; index < 3; index++) {
      if (boxes[step + index] < window[offset + index]) window[offset + index] = boxes[step + index]
      if (boxes[step + index + 3] > window[offset + index + 3]) window[offset + index + 3] = boxes[step + index + 3]
    }
  }
  return window
}

// boxes, fine: six numbers a box. position: where the room stands. rect: the part of the picture, [left, bottom, right,
// top] from -1 to 1. view: the camera's matrix. end: the length of the index. list: the one to fill, [{ start, count }]
export function inView(boxes, fine, position, rect, view, end, list) {
  const spare = .02
  for (let index = 0; index < 5; index++) { // left, bottom, right, top, and what is behind him
    const axis = index & 1
    const from = index < 2 ? 1 : -1
    const edge = index < 4 ? rect[index] + (index < 2 ? -spare : spare) : 0
    const offset = index * 4
    for (let i = 0; i < 4; i++) {
      PLANES[offset + i] = index === 4 ? view[i * 4 + 3] : from * (view[i * 4 + axis] - edge * view[i * 4 + 3])
    }
    PLANES[offset + 3] += PLANES[offset] * position.x + PLANES[offset + 1] * position.y +
      PLANES[offset + 2] * position.z
    for (let i = 0; i < 3; i++) {
      const up = PLANES[offset + i] > 0
      INNER[index * 3 + i] = up ? i + 3 : i
      OUTER[index * 3 + i] = up ? i : i + 3
    }
  }
  let total = 0
  if (from.length < fine.length / 6 + 1) {
    from = new Int32Array(fine.length)
    ends = new Int32Array(fine.length)
    gaps = new Int32Array(fine.length)
  }
  const middle = fine.length / 6
  const wide = boxes.wide ||= around(boxes)
  let some = 31
  for (let box = 0, i = 0; box < boxes.length; box += 6, i++) {
    if (i % GROUP === 0) {
      some = crossed(wide, i / GROUP * 6, 31)
      if (some < 0) {
        box += (GROUP - 1) * 6
        i += GROUP - 1
        continue
      }
    }
    const planes = some && crossed(boxes, box, some)
    if (planes < 0) continue
    if (!planes) {
      const source = i * BLOCK_LONG
      if (total && source - ends[total - 1] <= NEAR) {
        ends[total - 1] = source + BLOCK_LONG
      } else {
        from[total] = source
        ends[total++] = source + BLOCK_LONG
      }
      continue
    }
    for (let j = i * FINE_IN_BLOCK, rows = Math.min(j + FINE_IN_BLOCK, middle); j < rows; j++) {
      if (!out(fine, j * 6, planes)) {
        const source = j * FINE_LONG
        if (total && source - ends[total - 1] <= NEAR) {
          ends[total - 1] = source + FINE_LONG
        } else {
          from[total] = source
          ends[total++] = source + FINE_LONG
        }
      }
    }
  }
  if (total > MOST) { // the widest gaps stay. Of equal ones the later
    for (let i = 1; i < total; i++) gaps[i - 1] = from[i] - ends[i - 1]
    // w: the narrowest that stays; drop: how many as wide as that go
    const least = gaps.subarray(total - 1, 2 * total - 2)
    least.set(gaps.subarray(0, total - 1))
    least.sort()
    const width = least[total - MOST]
    let drop = 0
    for (let i = 0; i < total - MOST; i++) {
      if (least[i] === width) drop++
    }
    let count = 0
    for (let i = 1; i < total; i++) {
      const gap = gaps[i - 1]
      if (gap > width || gap === width && drop-- <= 0) {
        ends[count++] = ends[i - 1]
        from[count] = from[i]
      }
    }
    ends[count] = ends[total - 1]
    total = count + 1
  }
  const kept = list.kept ||= []
  list.length = total
  for (let i = 0; i < total; i++) {
    const room = kept[i] ||= { start: 0, count: 0 }
    room.start = from[i]
    room.count = Math.min(ends[i], end) - from[i]
    list[i] = room
  }
  return list
}
