// A big room is 3 to 5 MB of triangles. Sent in the picture in which it is first drawn, that picture takes half as long again on a slow processor. Here the buffers Three would make are
// made and filled beforehand, a piece in every picture, and put where Three looks for them only when they are complete. A room seen before that is finished on the spot.
const PIECE = 384 * 1024
export class Sender {
  constructor(renderer, device) {
    const be = this.be = renderer.backend; this.dev = device; this.on = true; this.job = null; this.early = 0
    for (const n of ['createAttribute', 'createIndexAttribute']) { // something in the room was changed (a lamp broken) after its piece had gone: Three takes the buffer as it is, so the change is sent after it
      const make = be[n]; be[n] = function (a) { const q = this.get(a), v = q.sent; make.call(this, a); if (v !== undefined) { q.sent = undefined; if (v !== a.version) this.updateAttribute(a) } }
    }
  }
  begin(geometry) {
    const U = GPUBufferUsage, C = U.COPY_SRC | U.COPY_DST, parts = [...Object.values(geometry.attributes).map(a => [a, U.VERTEX | C]), [geometry.index, U.INDEX | C]].map(([a, usage]) => {
      const x = a.array; return { a, v: a.version, data: new Uint8Array(x.buffer, x.byteOffset, x.byteLength), buf: this.dev.createBuffer({ size: Math.ceil(x.byteLength / 4) * 4, usage }) } })
    this.job = { geometry, parts, k: 0, at: 0 }
  }
  // Sends on. True when all of it has gone
  go(most = PIECE) {
    const j = this.job, Q = this.dev.queue; if (!j) return true
    while (j.k < j.parts.length && most > 0) {
      const p = j.parts[j.k], left = p.data.length - j.at, n = Math.min(left, most), whole = n & ~3; if (whole) Q.writeBuffer(p.buf, j.at, p.data, j.at, whole)
      if (n === left && n > whole) { const t = new Uint8Array(4); t.set(p.data.subarray(j.at + whole)); Q.writeBuffer(p.buf, j.at + whole, t) }
      most -= Math.max(n, 4); if (n === left) { j.k++; j.at = 0 } else j.at += whole
    }
    if (j.k < j.parts.length) return false
    for (const p of j.parts) { const q = this.be.get(p.a); if (q.buffer) p.buf.destroy(); else { q.buffer = p.buf; q.sent = p.v } } this.job = null; return true
  }
  finish(geometry) { if (this.job?.geometry === geometry) { this.early++; this.go(Infinity) } } // he sees it already
  drop(geometry) { // thrown away before Three ever drew it. Call it after geometry.dispose()
    if (this.job?.geometry === geometry) { for (const p of this.job.parts) p.buf.destroy(); this.job = null; return }
    for (const a of [...Object.values(geometry.attributes), geometry.index]) if (this.be.has(a) && this.be.get(a).sent !== undefined) { this.be.get(a).buffer.destroy(); this.be.delete(a) }
  }
}
