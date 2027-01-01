// A big room is 3 to 5 MB of triangles. Sent in the picture in which it is first drawn, that picture takes half as long
// again on a slow processor. So it is sent beforehand, a piece in every
// picture, and handed to the shape when it is complete. A room seen before that is finished on the spot.
const PIECE = 384 * 1024

export class Sender {
  constructor(device) {
    this.device = device
    this.on = true
    this.job = null
    this.early = 0
  }

  begin(geometry) {
    this.job = { geometry,
      parts: geometry.lists.map(list => ({ a: list,
        data: new Uint8Array(list.array.buffer, list.array.byteOffset, list.array.byteLength),
        buffer: list.room(this.device) })
      ), count: 0, at: 0 }
  }

  // Sends on. True when all of it has gone
  go(most = PIECE) {
    const job = this.job
    const queue = this.device.queue
    if (!job) return true
    while (job.count < job.parts.length && most > 0) {
      const part = job.parts[job.count]
      const left = part.data.length - job.at
      const portion = Math.min(left, most)
      const whole = portion & ~3
      if (whole) queue.writeBuffer(part.buffer, job.at, part.data, job.at, whole)
      if (portion === left && portion > whole) {
        const padded = new Uint8Array(4)
        padded.set(part.data.subarray(job.at + whole))
        queue.writeBuffer(part.buffer, job.at + whole, padded)
      }
      most -= Math.max(portion, 4)
      if (portion === left) {
        job.count++
        job.at = 0
      } else {
        job.at += whole
      }
    }
    if (job.count < job.parts.length) return false
    // what was changed in the meantime (a lamp broken) is still marked, and goes with the next picture
    for (const { a: list, buffer } of job.parts) {
      if (list.buffer) {
        buffer.destroy()
      } else {
        list.buffer = buffer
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
      for (const part of this.job.parts) part.buffer.destroy()
      this.job = null
    }
  }
}
