// The graphics chip (WebGPU) without the paperwork: opening it, pictures on it, what a shader is given, and passes over
// a whole picture or list.
// All of it takes the device first and keeps nothing to itself.

export async function openDevice() {
  const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' })
  if (!adapter) throw new Error('WebGPU is not available in this browser')
  return adapter.requestDevice({ requiredFeatures: ['shader-f16'].filter(key => adapter.features.has(key)) })
}

// A buffer that can be filled at once, before the chip gets it: the quickest way in. Null when the browser has no room
// for more of them, which happens on a small device while
// its graphics process is busy making shaders and collects nothing. Then the caller goes the slower way
export function openBuffer(device, size, usage) {
  try {
    return device.createBuffer({ size, usage, mappedAtCreation: true })
  } catch {
    return null
  }
}

// A shader that does not compile draws nothing and says nothing. This makes it say something
export function compile(device, code, label) {
  const module = device.createShaderModule({ code, label })
  module.getCompilationInfo?.().then(info => {
    for (const message of info.messages) {
      if (message.type === 'error') console.error('WGSL', label, message.lineNum, message.linePos, message.message)
    }
  })
  return module
}

// ---- pictures
const DRAWN = () => GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT
export const levels = (width, height) => 1 + Math.floor(Math.log2(Math.max(width, height)))

// from a canvas, or from four bytes a dot
export function pictureOf(device, source, width, height, { mips = true } = {}) {
  const texture = device.createTexture({ size: [width, height], format: 'rgba8unorm',
    mipLevelCount: mips ? levels(width, height) : 1, usage: DRAWN() | GPUTextureUsage.COPY_DST })
  repaint(device, texture, source)
  return texture
}

export function repaint(device, texture, source) {
  const { width, height } = texture
  if (source.BYTES_PER_ELEMENT) {
    device.queue.writeTexture({ texture }, source, { bytesPerRow: width * 4 }, [width, height])
  } else {
    device.queue.copyExternalImageToTexture({ source }, { texture }, [width, height])
  }
  if (texture.mipLevelCount > 1) shrink(device, texture)
}

const shrinkers = new WeakMap()

export function shrink(device, texture) { // the smaller copies a picture is read from when it is far away
  if (!shrinkers.has(device)) {
    shrinkers.set(device,
      new Pass(device, { name: 'smaller copy', given: { T: 'texture_2d<f32>', S: 'sampler' }, format: texture.format,
        call: 'textureSampleLevel(T, S, uv, 0.)', now: true }))
  }
  const shrinker = shrinkers.get(device)
  const samplers = sampler(device)
  const view = level => texture.createView({ baseMipLevel: level, mipLevelCount: 1 })
  const enc = device.createCommandEncoder()
  for (let index = 1; index < texture.mipLevelCount; index++) {
    shrinker.run(enc, view(index), shrinker.give({ T: view(index - 1), S: samplers }))
  }
  device.queue.submit([enc.finish()])
}

// sharp: how many extra looks along a surface seen at a flat angle
export const sampler = (device, { repeat = false, mips = false, sharp = 1 } = {}) => {
  const mode = repeat ? 'repeat' : 'clamp-to-edge'
  return device.createSampler({ addressModeU: mode, addressModeV: mode, addressModeW: mode, magFilter: 'linear',
    minFilter: 'linear', mipmapFilter: mips ? 'linear' : 'nearest', maxAnisotropy: sharp })
}

// A picture that is drawn into: colour, and if wanted depth and several samples for every dot
export class Target {
  constructor(device, { format = 'rgba16float', depth = null, samples = 1, clear = [0, 0, 0, 0], usage = 0 } = {}) {
    Object.assign(this, { device, format, depth, samples, usage, texture: null, all: [] })
    this.pass = { colorAttachments: [{ clearValue: clear, loadOp: 'clear', storeOp: 'store' }] }
  }

  resize(width, height) {
    if (this.texture?.width === width && this.texture.height === height) return false
    for (const texture of this.all) texture.destroy()
    this.all = []
    const make = (format, sampleCount, usage) => {
      const texture = this.device.createTexture({ size: [width, height], format, sampleCount, usage })
      this.all.push(texture)
      return texture
    }
    const colorAttachment = this.pass.colorAttachments[0]
    const many = this.samples > 1
    this.texture = make(this.format, 1, DRAWN() | this.usage)
    this.view = this.texture.createView()
    // only the finished dots are kept: sending all samples of each to memory is what costs a phone most
    if (many) {
      colorAttachment.view = make(this.format, this.samples, GPUTextureUsage.RENDER_ATTACHMENT).createView()
      colorAttachment.resolveTarget = this.view
      colorAttachment.storeOp = 'discard'
    } else {
      colorAttachment.view = this.view
    }
    if (this.depth) {
      this.pass.depthStencilAttachment = {
        view: make(this.depth, this.samples, GPUTextureUsage.RENDER_ATTACHMENT).createView(),
        depthClearValue: 1,
        depthLoadOp: 'clear',
        depthStoreOp: 'discard'
      }
    }
    return true
  }
}

// Reads a picture back: its rows without gaps, as bytes
export async function readBack(device, texture, bytes = 4) {
  const { width, height } = texture
  const row = width * bytes
  const step = Math.ceil(row / 256) * 256
  const buffer = device.createBuffer({ size: step * height, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ })
  const enc = device.createCommandEncoder()
  enc.copyTextureToBuffer({ texture }, { buffer, bytesPerRow: step }, [width, height])
  device.queue.submit([enc.finish()])
  await buffer.mapAsync(GPUMapMode.READ)
  const from = new Uint8Array(buffer.getMappedRange())
  const to = new Uint8Array(row * height)
  for (let y = 0; y < height; y++) to.set(from.subarray(y * step, y * step + row), y * row)
  buffer.destroy()
  return to
}

// The same list as a shader writes it
export const given = (group, kinds) =>
  Object.entries(kinds).map(([name, kind], i) => {
    const [key, ...of] = kind.split(' ')
    const texture = of.join(' ')
    return `@group(${group}) @binding(${i}) var${texture ? '<uniform>' : ''} ${name}: ${texture || key};`
  }).join('\n')

// ---- what a shader is given
// One list says it all: { GB: 'uniform array<vec4f, 296>', A: 'texture_2d_array<f32>', As: 'sampler', me: 'moving Me'
// }. From it come the lines at the top of the shader and what the chip wants to know.
// `moving` is a uniform of which every draw takes another piece
export class Given {
  constructor(device, group, kinds) {
    this.device = device
    this.names = Object.keys(kinds)
    this.kinds = Object.values(kinds)
    const visibility = GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT
    this.wgsl = given(group, kinds)
    this.layout = device.createBindGroupLayout({
      entries: this.kinds.map((kind, binding) => ({ binding, visibility, ...kind === 'sampler'
        ? { sampler: {} }
        : kind.startsWith('texture')
        ? { texture: { viewDimension: dimension(kind) } }
        : { buffer: { hasDynamicOffset: kind.startsWith('moving') } } })
      )
    })
  }

  with(values) { // values by name: textures, views of them, samplers, buffers, { buffer, size }
    return this.device.createBindGroup({ layout: this.layout, entries: this.names.map((name, binding) => {
      const value = values[name]
      const kind = this.kinds[binding]
      if (!value) throw new Error(`a shader is not given its ${name}`)
      return { binding, resource: value instanceof GPUTexture
        ? value.createView({ dimension: dimension(kind) })
        : value instanceof GPUBuffer
        ? { buffer: value }
        : value }
    }) })
  }
}

const dimension = kind => /3d/.test(kind) ? '3d' : /2d_array/.test(kind) ? '2d-array' : '2d'

// A few numbers for a shader
export class Uniform {
  constructor(device, count) {
    this.device = device
    this.numbers = new Float32Array(count)
    this.buffer = device.createBuffer({ size: count * 4, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
  }

  set(...v) {
    this.numbers.set(v)
    this.device.queue.writeBuffer(this.buffer, 0, this.numbers)
  }
}

// ---- passes
// Shaders are made in the background, side by side. `ready` is null until then, and whoever wanted to draw with it
// waits or does without. `making` holds everything on its way
export const making = new Set()

export class Pipeline {
  constructor(device, description, now) {
    this.ready = null
    if (now) {
      this.ready = device.createRenderPipeline(description)
      return
    }
    this.done = device.createRenderPipelineAsync(description).then(pipeline => {
      this.ready = pipeline
    }, error => console.error('no pipeline:', description.label, error.message)).finally(() => making.delete(this.done))
    making.add(this.done)
  }
}

// Paints a whole picture: for every dot, `call` with its place uv, from 0, 0 at the top left. head: what must stand at the
// very top of the shader
const WHOLE = `
  struct Dot { @builtin(position) spot: vec4f, @location(0) uv: vec2f }
  @vertex fn whole(@builtin(vertex_index) i: u32) -> Dot {
    let q = vec2f(f32(i & 2u) * 2. - 1., f32(i & 1u) * 4. - 1.);
    return Dot(vec4f(q, 0., 1.), vec2f(q.x * .5 + .5, .5 - q.y * .5));
  }
  \n
`

export class Pass {
  constructor(device, { name, given, head = '', code = '', call, format = 'rgba16float', now = false }) {
    this.given = new Given(device, 0, given)
    const module = compile(device, `
      ${head}
      ${this.given.wgsl}\n${WHOLE}${code}\n@fragment fn dots(d: Dot) -> @location(0) vec4f {
        let uv = d.uv;
        return ${call};
      }
    `, name)
    const layout = device.createPipelineLayout({ bindGroupLayouts: [this.given.layout] })
    this.make = (format, now) =>
      new Pipeline(device, { label: name, layout, vertex: { module }, fragment: { module, targets: [{ format }] } },
        now)
    this.pipeline = this.make(format, now)
  }

  give(values) {
    return this.given.with(values)
  }

  run(enc, view, group, pipeline = this.pipeline) {
    if (!pipeline.ready) return
    const pass = enc.beginRenderPass({
      colorAttachments: [{ view, clearValue: [0, 0, 0, 0], loadOp: 'clear', storeOp: 'store' }]
    })
    pass.setPipeline(pipeline.ready)
    pass.setBindGroup(0, group)
    pass.draw(3)
    pass.end()
  }
}

// Works through a list or a block of numbers
export function computePass(device, code, label) {
  const module = compile(device, code, label)
  const pipeline = device.createComputePipeline({ layout: 'auto', compute: { module, entryPoint: 'main' }, label })
  return {
    pipeline,
    bind: res =>
      device.createBindGroup({ layout: pipeline.getBindGroupLayout(0),
        entries: res.map((resource, binding) => ({ binding, resource })) }),
    run(enc, res, x, y = 1, z = 1) {
      this.go(enc, this.bind(res), x, y, z)
    },
    go(enc, group, x, y = 1, z = 1) {
      const pass = enc.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, group)
      pass.dispatchWorkgroups(x, y, z)
      pass.end()
    }
  }
}
