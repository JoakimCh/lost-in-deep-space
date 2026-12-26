// The glow round bright things: the picture shrunk to a quarter and a sixteenth, each blurred sideways and downwards. Six small passes that never change, so they are handed to the
// graphics chip in one go. Through Three each of them took a tenth of a millisecond of bookkeeping, four times that on a phone.
export class Glow {
  constructor(r, device, { HDR, DOWN, BLUR }) {
    this.r = r; this.dev = device; this.smp = device.createSampler({ magFilter: 'linear', minFilter: 'linear' })
    const head = `@group(0) @binding(0) var T: texture_2d<f32>; @group(0) @binding(1) var S: sampler; struct O { @builtin(position) p: vec4f, @location(0) uv: vec2f };
      @vertex fn vs(@builtin(vertex_index) i: u32) -> O { let q = vec2f(f32(i & 2u) * 2. - 1., f32(i & 1u) * 4. - 1.); return O(vec4f(q, 0., 1.), vec2f(q.x * .5 + .5, .5 - q.y * .5)); }\n`
    const layout = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: GPUShaderStage.FRAGMENT, texture: {} }, { binding: 1, visibility: GPUShaderStage.FRAGMENT, sampler: {} }] }), L = device.createPipelineLayout({ bindGroupLayouts: [layout] }); this.layout = layout
    const pipe = (code, call) => { const module = device.createShaderModule({ code: head + code + `\n@fragment fn fs(o: O) -> @location(0) vec4f { return ${call}; }` }); return device.createRenderPipeline({ layout: L, vertex: { module, entryPoint: 'vs' }, fragment: { module, entryPoint: 'fs', targets: [{ format: 'rgba16float' }] }, primitive: { topology: 'triangle-list', cullMode: 'none' } }) }
    const first = pipe(HDR + DOWN, 'down(T, S, o.uv, 1.)'), down = pipe(HDR + DOWN, 'down(T, S, o.uv, 0.)'), h = pipe(BLUR, 'blur(T, S, o.uv, vec2f(1., 0.))'), v = pipe(BLUR, 'blur(T, S, o.uv, vec2f(0., 1.))'); this.pipes = [first, h, v, down, h, v]
  }
  run(rt, b1, b1b, b2, b2b) {
    const B = this.r.backend, G = [rt, b1, b1b, b2, b2b].map((x, i) => { let t = B.get(x.texture).texture; if (!t && i) { this.r.initRenderTarget(x); t = B.get(x.texture).texture } return t }); if (this.was?.some((t, i) => t !== G[i]) ?? true) { // a new size: Three has made new textures
      this.was = G; const V = G.map(t => t.createView()), [s, a, c, d, e] = V, steps = [[s, a], [a, c], [c, a], [a, d], [d, e], [e, d]]
      this.steps = steps.map(([from, to], i) => ({ pipe: this.pipes[i], bg: this.dev.createBindGroup({ layout: this.layout, entries: [{ binding: 0, resource: from }, { binding: 1, resource: this.smp }] }), pass: { colorAttachments: [{ view: to, loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 0] }] } }))
    }
    const enc = this.dev.createCommandEncoder(); for (const s of this.steps) { const p = enc.beginRenderPass(s.pass); p.setPipeline(s.pipe); p.setBindGroup(0, s.bg); p.draw(3); p.end() } this.dev.queue.submit([enc.finish()])
  }
}
