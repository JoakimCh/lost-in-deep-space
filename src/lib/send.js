// A big room is 3 to 5 MB of triangles. Sent in the picture in which it is first drawn, that picture takes half as long
// again on a slow processor. So it is sent beforehand, a piece in every
// picture, and handed to the shape when it is complete. A room seen before that is finished on the spot.
const PIECE = 384 * 1024

export class Sender {
  constructor(device) {
    this.dev = device
    this.on = true
    this.job = null
    this.early = 0
  }

  begin(geometry) {
    this.job = { geometry,
      parts: geometry.lists.map(a => ({ a, data: new Uint8Array(a.array.buffer, a.array.byteOffset, a.array.byteLength),
        buffer: a.room(this.dev) })
      ), k: 0, at: 0 }
  }

  // Sends on. True when all of it has gone
  go(most = PIECE) {
    const j = this.job
    const Q = this.dev.queue
    if (!j) return true
    while (j.k < j.parts.length && most > 0) {
      const p = j.parts[j.k]
      const left = p.data.length - j.at
      const n = Math.min(left, most)
      const whole = n & ~3
      if (whole) Q.writeBuffer(p.buffer, j.at, p.data, j.at, whole)
      if (n === left && n > whole) {
        const t = new Uint8Array(4)
        t.set(p.data.subarray(j.at + whole))
        Q.writeBuffer(p.buffer, j.at + whole, t)
      }
      most -= Math.max(n, 4)
      if (n === left) {
        j.k++
        j.at = 0
      } else {
        j.at += whole
      }
    }
    if (j.k < j.parts.length) return false
    // what was changed in the meantime (a lamp broken) is still marked, and goes with the next picture
    for (const { a, buffer } of j.parts) {
      if (a.buffer) {
        buffer.destroy()
      } else {
        a.buffer = buffer
      }
    }
    this.job = null
    return true
  }

  // he sees it already
  finish(geometry) {
    if (this.job?.geometry === geometry) {
      this.early++
      this.go(Infinity)
    }
  }

  // the room is gone again
  drop(geometry) {
    if (this.job?.geometry === geometry) {
      for (const p of this.job.parts) p.buffer.destroy()
      this.job = null
    }
  }
}
