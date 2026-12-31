// The shape of a thing: lists of numbers, one entry per corner, and an index that ties three corners at a time to a
// triangle.
// The lists stay here, for whoever asks what a shot hit, and are copied to the graphics chip before they are first
// drawn.
import { Vec3, Ball } from './maths.js'
import { openBuffer } from './gpu.js'

const USE = () => GPUBufferUsage.VERTEX | GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST

export class Attribute {
  // buffer: the copy on the graphics chip. from, to: what has changed since
  constructor(array, size) {
    this.array = array
    this.size = size
    this.count = array.length / size
    this.buffer = null
    this.from = this.to = 0
  }

  // Call this after changing the numbers. Without a range everything is sent again
  touch(from = 0, to = this.array.length) {
    if (this.to > this.from) {
      this.from = Math.min(this.from, from)
      this.to = Math.max(this.to, to)
    } else {
      this.from = from
      this.to = to
    }
  }

  get bytes() {
    return this.array.byteLength + 3 & ~3
  } // the chip counts in fours
  room(device) {
    return device.createBuffer({ size: this.bytes, usage: USE() })
  }

  send(device) {
    const a = this.array
    if (!this.buffer) {
      const all = new Uint8Array(a.buffer, a.byteOffset, a.byteLength)
      const open = openBuffer(device, this.bytes, USE())
      this.buffer = open || this.room(device)
      if (open) {
        new Uint8Array(open.getMappedRange()).set(all)
        open.unmap()
      } else {
        const q = new Uint8Array(this.bytes)
        q.set(all)
        device.queue.writeBuffer(this.buffer, 0, q)
      }
    } else if (this.to > this.from) {
      const n = 4 / a.BYTES_PER_ELEMENT || 1
      const from = Math.floor(this.from / n) * n
      const to = Math.ceil(this.to / n) * n
      if (to <= a.length) {
        device.queue.writeBuffer(this.buffer, from * a.BYTES_PER_ELEMENT, a, from, to - from)
      } else { // a list that does not end on a whole four is filled up with zeros: the chip refuses it otherwise
        const rest = new a.constructor(to - from)
        rest.set(a.subarray(from))
        device.queue.writeBuffer(this.buffer, from * a.BYTES_PER_ELEMENT, rest)
      }
    }
    this.from = this.to = 0
  }

  free() {
    this.buffer?.destroy()
    this.buffer = null
  }
}

export class Geometry {
  // lists: { position: Attribute, ... }. index: Attribute, or plain numbers
  constructor(lists, index) {
    this.attributes = lists
    this.index = index instanceof Attribute
      ? index
      : new Attribute(index.BYTES_PER_ELEMENT ? index : new Uint32Array(index), 1)
    this.start = 0
    this.count = Infinity // the part of the index that is drawn
    this.instanceCount = 1
    this.rare = null
    this.ball = null
  }

  setDrawRange(start, count) {
    this.start = start
    this.count = count
  }

  get end() {
    return Math.min(this.index.count, this.start + this.count)
  }
  get lists() {
    return [...Object.values(this.attributes), this.index]
  }
  get sent() {
    return !!this.index.buffer
  }

  send(device) {
    const A = this.attributes
    for (const k in A) {
      const a = A[k]
      if (!a.buffer || a.to > a.from) a.send(device)
    }
    const i = this.index
    if (!i.buffer || i.to > i.from) i.send(device)
  }

  // off the graphics chip. Drawn again, it is sent again
  dispose() {
    for (const a of this.lists) a.free()
  }

  bounds() {
    const P = this.attributes.position.array
    const lo = [Infinity, Infinity, Infinity]
    const hi = [-Infinity, -Infinity, -Infinity]
    for (let i = 0; i < P.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        const v = P[i + k]
        if (v < lo[k]) lo[k] = v
        if (v > hi[k]) hi[k] = v
      }
    }
    return [lo, hi]
  }

  get boundingSphere() { // the ball round it, worked out once
    if (this.ball) return this.ball
    const P = this.attributes.position.array
    const [lo, hi] = this.bounds()
    const c = lo.map((v, k) => (v + hi[k]) / 2)
    let far = 0
    for (let i = 0; i < P.length; i += 3) {
      far = Math.max(far, (P[i] - c[0]) ** 2 + (P[i + 1] - c[1]) ** 2 + (P[i + 2] - c[2]) ** 2)
    }
    return this.ball = new Ball(new Vec3(...c), Math.sqrt(far))
  }

  centred() { // a copy that turns about its own middle, and where that middle was
    const [lo, hi] = this.bounds()
    const mid = lo.map((v, k) => (v + hi[k]) / 2)
    const P = this.attributes.position.array.map((v, i) => v - mid[i % 3])
    const geometry = new Geometry({ ...this.attributes, position: new Attribute(P, 3) }, this.index)
    geometry.rare = this.rare
    return { geometry, mid: new Vec3(...mid) }
  }
}

// Many of the same shape in one go: two lists with four numbers for each, `ip` (where) and `ia` (how). Only as many are
// sent as there are.
// `put(a, i)` writes the i-th with four(A, i, ...) for each of the lists
export const four = (A, i, x, y, z, w) => {
  i *= 4
  A[i] = x
  A[i + 1] = y
  A[i + 2] = z
  A[i + 3] = w
}

export function crowd(h, L, put) {
  const n = L.length
  const g = h.g
  h.mesh.visible = n > 0
  if (!n && !g.instanceCount) return
  g.instanceCount = n
  const P = h.ip.array
  const A = h.ia.array
  for (let i = 0; i < n; i++) put(L[i], P, A, i)
  h.ip.touch(0, n * 4)
  h.ia.touch(0, n * 4)
}
