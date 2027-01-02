// Getting about on a floor with things on it: a grid of small squares, which of them are free, and the way from one
// place to another round whatever stands there. For whoever walks or drives: robots, cats, walkers, the tour.
//   const floor = new Floor(origin, size, boxes, { step: .25, radius: .27, low: .05, high: 1.1 })
//   floor.way(from, to)       the corners to go by, or null
// origin and size as of a loaded room; boxes: six numbers each, in the room's own metres. radius: how wide it is. A box
// is in the way when it reaches over `low` and begins under `high`.
const BESIDE = [[1, 0], [-1, 0], [0, 1], [0, -1]]

export class Floor {
  constructor(origin, size, boxes, { step, radius, low, high }) {
    const columns = Math.round(size[0] / step)
    const rows = Math.round(size[2] / step)
    const blocked = new Uint8Array(columns * rows)
    Object.assign(this, { origin, step, columns, rows, blocked })
    for (let x = 0; x < columns; x++) blocked[x] = blocked[(rows - 1) * columns + x] = 1
    for (let z = 0; z < rows; z++) blocked[z * columns] = blocked[z * columns + columns - 1] = 1
    for (let i = 0; i < boxes.length; i += 6) {
      if (boxes[i + 4] <= low || boxes[i + 1] >= high) continue
      for (let z = Math.max(0, Math.ceil((boxes[i + 2] - radius) / step - .5));
        z < rows && (z + .5) * step < boxes[i + 5] + radius; z++)
      {
        for (let x = Math.max(0, Math.ceil((boxes[i] - radius) / step - .5));
          x < columns && (x + .5) * step < boxes[i + 3] + radius; x++)
        {
          blocked[z * columns + x] = 1
        }
      }
    }
  }

  cell(pos) {
    const { origin, step, columns, rows } = this
    return Math.max(0, Math.min(rows - 1, Math.floor((pos[2] - origin[2]) / step))) * columns +
      Math.max(0, Math.min(columns - 1, Math.floor((pos[0] - origin[0]) / step)))
  }

  middle(cell) {
    const { origin, step, columns } = this
    return [origin[0] + (cell % columns + .5) * step, origin[1], origin[2] + (Math.floor(cell / columns) + .5) * step]
  }

  // every cell's distance to pos in steps, as far as one gets; -1 where nobody can go
  flood(pos) {
    const { columns, blocked } = this
    const steps = new Int32Array(blocked.length).fill(-1)
    let queue = [this.cell(pos)]
    steps[queue[0]] = 0
    for (let distance = 1; queue.length; distance++) {
      const nextQueue = []
      for (const cell of queue) {
        for (const [u, v] of BESIDE) {
          const next = cell + u + v * columns
          if (next >= 0 && next < blocked.length && !blocked[next] && steps[next] < 0) {
            steps[next] = distance
            nextQueue.push(next)
          }
        }
      }
      queue = nextQueue
    }
    return steps
  }

  way(from, to) { // walk downhill, then cut the corners
    const { columns, blocked } = this
    const beside = [1, -1, columns, -columns]
    const steps = this.flood(to)
    const path = []
    let i = this.cell(from)
    if (steps[i] < 0) {
      let best = -1
      for (const index of [...beside, columns + 1, columns - 1, -columns + 1, -columns - 1, 2, -2, 2 * columns,
        -2 * columns, 3, -3, 3 * columns, -3 * columns])
      {
        if (steps[i + index] >= 0 && (best < 0 || steps[i + index] < steps[best])) best = i + index
      }
      if (best < 0) return null
      i = best
      path.push(this.middle(i))
    }
    while (steps[i] > 0) {
      let cell = i
      for (const index of beside) if (steps[i + index] >= 0 && steps[i + index] < steps[cell]) cell = i + index
      if (cell === i) break
      i = cell
      path.push(this.middle(i))
    }
    path.push([...to])
    const see = (start, end) => {
      const count = Math.ceil(Math.hypot(end[0] - start[0], end[2] - start[2]) / .1)
      for (let j = 1; j < count; j++) {
        const share = j / count
        if (blocked[
          this.cell([start[0] + (end[0] - start[0]) * share, 0, start[2] + (end[2] - start[2]) * share])
        ]) {
          return false
        }
      }
      return true
    }
    const out = []
    let at = from
    for (let j = 0; j < path.length;) {
      let next = j
      while (next + 1 < path.length && next - j < 40 && see(at, path[next + 1])) next++
      out.push(path[next])
      at = path[next]
      j = next + 1
    }
    return out
  }
}
