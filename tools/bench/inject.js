// wraps WebGPU so every pass gets a timestamp pair
;(() => {
  const T = window.__T = { on: false, passes: [], names: [], n: 0 }
  const rd = GPUAdapter.prototype.requestDevice
  GPUAdapter.prototype.requestDevice = async function(d = {}) {
    d.requiredFeatures = [
      ...new Set([...(d.requiredFeatures || []), ...(this.features.has('timestamp-query') ? ['timestamp-query'] : [])])
    ]
    const dev = await rd.call(this, d)
    T.dev = dev
    T.hasTS = dev.features.has('timestamp-query')
    T.adapter = this.info && { v: this.info.vendor, a: this.info.architecture, d: this.info.description }
    if (T.hasTS) {
      T.qs = dev.createQuerySet({ type: 'timestamp', count: 512 })
      T.rb = dev.createBuffer({ size: 4096, usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC })
    }
    dev.addEventListener('uncapturederror', e => {
      ;(T.err ||= []).push(e.error.message.slice(0, 600))
    })
    return dev
  }
  const E = GPUCommandEncoder.prototype
  const br = E.beginRenderPass
  const bc = E.beginComputePass
  const sz = new WeakMap()
  const cv = GPUTexture.prototype.createView
  GPUTexture.prototype.createView = function(d) {
    const v = cv.call(this, d)
    sz.set(v, [this.width, this.height, this.format, this.sampleCount])
    return v
  }
  E.beginRenderPass = function(d) {
    if (T.on && T.n < 256) {
      const i = T.n++
      const v = d.colorAttachments[0]?.view
      const s = v && (sz.get(v) || [v.width, v.height, v.format, v.sampleCount])
      T.names[i] = 'R ' + (s ? s.join('x') : '?')
      d = { ...d,
        timestampWrites: { querySet: T.qs, beginningOfPassWriteIndex: i * 2, endOfPassWriteIndex: i * 2 + 1 } }
    }
    return br.call(this, d)
  }
  E.beginComputePass = function(d = {}) {
    let i = -1
    if (T.on && T.n < 256) {
      i = T.n++
      T.names[i] = 'C'
      d = { ...d,
        timestampWrites: { querySet: T.qs, beginningOfPassWriteIndex: i * 2, endOfPassWriteIndex: i * 2 + 1 } }
    }
    const p = bc.call(this, d)
    p.__i = i
    return p
  }
  const sp = GPUComputePassEncoder.prototype.setPipeline
  GPUComputePassEncoder.prototype.setPipeline = function(p) {
    if (this.__i >= 0) T.names[this.__i] = 'C ' + p.label
    return sp.call(this, p)
  }
  T.begin = () => {
    T.on = true
    T.n = 0
  }
  T.end = async () => {
    T.on = false
    const n = T.n
    const dev = T.dev
    const out = dev.createBuffer({ size: n * 16, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ })
    const e = dev.createCommandEncoder()
    e.resolveQuerySet(T.qs, 0, n * 2, T.rb, 0)
    e.copyBufferToBuffer(T.rb, 0, out, 0, n * 16)
    dev.queue.submit([e.finish()])
    await out.mapAsync(GPUMapMode.READ)
    const a = new BigInt64Array(out.getMappedRange())
    const r = []
    for (let i = 0; i < n; i++) r.push([T.names[i], Number(a[i * 2 + 1] - a[i * 2]) / 1e6])
    const span = Number(a[n * 2 - 1] - a[0]) / 1e6
    out.destroy()
    return { r, span }
  }
})()
