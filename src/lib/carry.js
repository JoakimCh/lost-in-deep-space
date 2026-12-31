// How larger things get to the graphics chip. On an old tablet writeBuffer and writeTexture stop the picture for up to
// 0.2 s as soon as more than about 100 KB a picture go through them (they share
// a small space with the graphics process, and wait when it is full). The same bytes in a buffer that is open from the
// start (mappedAtCreation), copied over from there, cost about 1 ms.
// Same order, same result: both take their place in the queue at the moment of the call. G.R.carry.on = false goes back
// to the plain way.
import { openBuffer } from './gpu.js'

const LEAST = 16384 // bytes. Below that the plain way is cheaper
const TEXEL = { r8unorm: 1, rg8unorm: 2, rgba8unorm: 4, 'rgba8unorm-srgb': 4, r16float: 2, rg16float: 4, rgba16float: 8,
  r32float: 4, rgba32float: 16 }

export function carry(device) {
  const q = device.queue
  const wb = q.writeBuffer
  const wt = q.writeTexture
  const me = { on: true, n: 0, bytes: 0 }
  const open = size => openBuffer(device, size, GPUBufferUsage.COPY_SRC)
  // destroyed only once the copy is done, says the standard
  const send = (from, copy) => {
    from.unmap()
    const e = device.createCommandEncoder()
    copy(e)
    q.submit([e.finish()])
    from.destroy()
    me.n++
  }
  q.writeBuffer = function(to, at, data, off = 0, size) {
    const view = ArrayBuffer.isView(data)
    const unit = view ? data.BYTES_PER_ELEMENT ?? 1 : 1
    const bytes = size === undefined ? data.byteLength - off * unit : size * unit
    if (!me.on || bytes < LEAST || bytes & 3) return wb.call(this, to, at, data, off, size)
    const from = open(bytes)
    if (!from) return wb.call(this, to, at, data, off, size)
    new Uint8Array(from.getMappedRange()).set(
      new Uint8Array(view ? data.buffer : data, (view ? data.byteOffset : 0) + off * unit, bytes)
    )
    me.bytes += bytes
    send(from, e => e.copyBufferToBuffer(from, 0, to, at, bytes))
  }
  q.writeTexture = function(to, data, lay, size) {
    const [w, h = 1, d = 1] = Array.isArray(size) ? size : [size.width, size.height, size.depthOrArrayLayers]
    const t = TEXEL[to.texture.format]
    const row = w * t
    const src = lay.bytesPerRow ?? row
    const rows = lay.rowsPerImage ?? h
    const step = Math.ceil(row / 256) * 256
    const bytes = step * h * d
    if (!me.on || !t || bytes < LEAST) return wt.call(this, to, data, lay, size)
    const view = ArrayBuffer.isView(data)
    const A = new Uint8Array(view ? data.buffer : data, view ? data.byteOffset : 0, data.byteLength)
    const from = open(bytes)
    if (!from) return wt.call(this, to, data, lay, size)
    const B = new Uint8Array(from.getMappedRange())
    const o = lay.offset ?? 0
    if (src === step && rows === h) {
      B.set(A.subarray(o, o + Math.min(bytes, src * rows * d - (src - row))))
    } else {
      for (let z = 0; z < d; z++) {
        for (let y = 0; y < h; y++) {
          const a = o + (z * rows + y) * src
          B.set(A.subarray(a, a + row), (z * h + y) * step)
        }
      }
    }
    me.bytes += bytes
    send(from, e => e.copyBufferToTexture({ buffer: from, bytesPerRow: step, rowsPerImage: h }, to, [w, h, d]))
  }
  return me
}
