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
    const array = this.array
    if (!this.buffer) {
      const all = new Uint8Array(array.buffer, array.byteOffset, array.byteLength)
      const open = openBuffer(device, this.bytes, USE())
      this.buffer = open || this.room(device)
      if (open) {
        new Uint8Array(open.getMappedRange()).set(all)
        open.unmap()
      } else {
        const bytes = new Uint8Array(this.bytes)
        bytes.set(all)
        device.queue.writeBuffer(this.buffer, 0, bytes)
      }
    } else if (this.to > this.from) {
      const perWord = 4 / array.BYTES_PER_ELEMENT || 1
      const from = Math.floor(this.from / perWord) * perWord
      const to = Math.ceil(this.to / perWord) * perWord
      if (to <= array.length) {
        device.queue.writeBuffer(this.buffer, from * array.BYTES_PER_ELEMENT, array, from, to - from)
      } else { // a list that does not end on a whole four is filled up with zeros: the chip refuses it otherwise
        const rest = new array.constructor(to - from)
        rest.set(array.subarray(from))
        device.queue.writeBuffer(this.buffer, from * array.BYTES_PER_ELEMENT, rest)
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
    this.kinds = null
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
    const attributes = this.attributes
    for (const key in attributes) {
      const attribute = attributes[key]
      if (!attribute.buffer || attribute.to > attribute.from) attribute.send(device)
    }
    const index = this.index
    if (!index.buffer || index.to > index.from) index.send(device)
  }

  // off the graphics chip. Drawn again, it is sent again
  dispose() {
    for (const list of this.lists) list.free()
  }

  bounds() {
    const points = this.attributes.position.array
    const lower = [Infinity, Infinity, Infinity]
    const upper = [-Infinity, -Infinity, -Infinity]
    for (let i = 0; i < points.length; i += 3) {
      for (let axis = 0; axis < 3; axis++) {
        const v = points[i + axis]
        if (v < lower[axis]) lower[axis] = v
        if (v > upper[axis]) upper[axis] = v
      }
    }
    return [lower, upper]
  }

  get boundingSphere() { // the ball round it, worked out once
    if (this.ball) return this.ball
    const points = this.attributes.position.array
    const [lower, upper] = this.bounds()
    const middle = lower.map((v, axis) => (v + upper[axis]) / 2)
    let far = 0
    for (let i = 0; i < points.length; i += 3) {
      far = Math.max(far,
        (points[i] - middle[0]) ** 2 + (points[i + 1] - middle[1]) ** 2 + (points[i + 2] - middle[2]) ** 2)
    }
    return this.ball = new Ball(new Vec3(...middle), Math.sqrt(far))
  }

  centred() { // a copy that turns about its own middle, and where that middle was
    const [lower, upper] = this.bounds()
    const mid = lower.map((v, axis) => (v + upper[axis]) / 2)
    const points = this.attributes.position.array.map((v, i) => v - mid[i % 3])
    const geometry = new Geometry({ ...this.attributes, position: new Attribute(points, 3) }, this.index)
    geometry.rare = this.rare
    geometry.kinds = this.kinds
    return { geometry, middle: new Vec3(...mid) }
  }
}

// Many of the same shape in one go: two lists with four numbers for each, `ip` (where) and `ia` (how). Only as many are
// sent as there are.
// `put(a, i)` writes the i-th with four(array, i, ...) for each of the lists
export const four = (array, i, x, y, z, last) => {
  i *= 4
  array[i] = x
  array[i + 1] = y
  array[i + 2] = z
  array[i + 3] = last
}

export function crowd(herd, things, put) {
  const geometry = herd.geometry
  const count = Math.min(things.length, herd.ip.array.length / 4)
  herd.mesh.visible = count > 0
  if (!count && !geometry.instanceCount) return
  geometry.instanceCount = count
  const list = herd.ip.array
  const turns = herd.ia.array
  for (let i = 0; i < count; i++) put(things[i], list, turns, i)
  herd.ip.touch(0, count * 4)
  herd.ia.touch(0, count * 4)
}
