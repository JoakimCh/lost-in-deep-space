// How larger things get to the graphics chip. On an old tablet writeBuffer and writeTexture stop the picture for up to
// 0.2 s as soon as more than about 100 KB a picture go through them (they share
// a small space with the graphics process, and wait when it is full). The same bytes in a buffer that is open from the
// start (mappedAtCreation), copied over from there, cost about 1 ms.
// Same order, same result: both take their place in the queue at the moment of the call. G.renderer.carry.on = false
// goes back to the plain way.
import { openBuffer } from './gpu.js'

const LEAST = 16384 // bytes. Below that the plain way is cheaper
const TEXEL = { r8unorm: 1, rg8unorm: 2, rgba8unorm: 4, 'rgba8unorm-srgb': 4, r16float: 2, rg16float: 4, rgba16float: 8,
  r32float: 4, rgba32float: 16 }

export function carry(device) {
  const queue = device.queue
  const writeBuffer = queue.writeBuffer
  const writeTexture = queue.writeTexture
  const me = { on: true, sends: 0, bytes: 0 }
  const open = size => openBuffer(device, size, GPUBufferUsage.COPY_SRC)
  // destroyed only once the copy is done, says the standard
  const send = (from, copy) => {
    from.unmap()
    const commandEncoder = device.createCommandEncoder()
    copy(commandEncoder)
    queue.submit([commandEncoder.finish()])
    from.destroy()
    me.sends++
  }
  queue.writeBuffer = function(to, at, data, off = 0, size) {
    const view = ArrayBuffer.isView(data)
    const unit = view ? data.BYTES_PER_ELEMENT ?? 1 : 1
    const bytes = size === undefined ? data.byteLength - off * unit : size * unit
    if (!me.on || bytes < LEAST || bytes & 3) return writeBuffer.call(this, to, at, data, off, size)
    const from = open(bytes)
    if (!from) return writeBuffer.call(this, to, at, data, off, size)
    new Uint8Array(from.getMappedRange()).set(
      new Uint8Array(view ? data.buffer : data, (view ? data.byteOffset : 0) + off * unit, bytes)
    )
    me.bytes += bytes
    send(from, encoder => encoder.copyBufferToBuffer(from, 0, to, at, bytes))
  }
  queue.writeTexture = function(to, data, lay, size) {
    const [width, rowsPerImage = 1, layers = 1] = Array.isArray(size)
      ? size
      : [size.width, size.height, size.depthOrArrayLayers]
    const texel = TEXEL[to.texture.format]
    const row = width * texel
    const sourceRow = lay.bytesPerRow ?? row
    const rows = lay.rowsPerImage ?? rowsPerImage
    const paddedRow = Math.ceil(row / 256) * 256
    const bytes = paddedRow * rowsPerImage * layers
    if (!me.on || !texel || bytes < LEAST) return writeTexture.call(this, to, data, lay, size)
    const view = ArrayBuffer.isView(data)
    const sourceBytes = new Uint8Array(view ? data.buffer : data, view ? data.byteOffset : 0, data.byteLength)
    const from = open(bytes)
    if (!from) return writeTexture.call(this, to, data, lay, size)
    const mapped = new Uint8Array(from.getMappedRange())
    const offset = lay.offset ?? 0
    if (sourceRow === paddedRow && rows === rowsPerImage) {
      mapped.set(sourceBytes.subarray(offset, offset + Math.min(bytes, sourceRow * rows * layers - (sourceRow - row))))
    } else {
      for (let z = 0; z < layers; z++) {
        for (let y = 0; y < rowsPerImage; y++) {
          const source = offset + (z * rows + y) * sourceRow
          mapped.set(sourceBytes.subarray(source, source + row), (z * rowsPerImage + y) * paddedRow)
        }
      }
    }
    me.bytes += bytes
    send(from,
      encoder =>
        encoder.copyBufferToTexture({ buffer: from, bytesPerRow: paddedRow, rowsPerImage }, to, [width, rowsPerImage,
          layers]))
  }
  return me
}
