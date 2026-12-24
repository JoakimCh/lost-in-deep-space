// Thin bridge between Three.js and raw WebGPU: compute passes write GPU textures that Three materials sample.
import { ExternalTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, ClampToEdgeWrapping, HalfFloatType, UnsignedByteType, NoColorSpace } from 'three/webgpu'

export function computePass(device, code, label) {
  const module = device.createShaderModule({ code, label })
  module.getCompilationInfo?.().then(i => { for (const m of i.messages) if (m.type === 'error') console.error('WGSL', label, m.lineNum, m.linePos, m.message) })
  const pipeline = device.createComputePipeline({ layout: 'auto', compute: { module, entryPoint: 'main' }, label })
  return {
    pipeline,
    bind: res => device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: res.map((resource, binding) => ({ binding, resource })) }),
    run(enc, res, x, y = 1, z = 1) { this.go(enc, this.bind(res), x, y, z) },
    go(enc, bg, x, y = 1, z = 1) { const p = enc.beginComputePass(); p.setPipeline(pipeline); p.setBindGroup(0, bg); p.dispatchWorkgroups(x, y, z); p.end() }
  }
}
export function wrap(gpuTex, { half = false, repeat = false, mips = false, aniso = 1 } = {}) {
  const t = new ExternalTexture(gpuTex), w = repeat ? RepeatWrapping : ClampToEdgeWrapping
  t.is3DTexture = gpuTex.dimension === '3d'; t.isArrayTexture = !t.is3DTexture && gpuTex.depthOrArrayLayers > 1
  t.image = { width: gpuTex.width, height: gpuTex.height, depth: gpuTex.depthOrArrayLayers }
  t.type = half ? HalfFloatType : UnsignedByteType; t.wrapS = t.wrapT = t.wrapR = w; t.magFilter = LinearFilter; t.minFilter = mips ? LinearMipmapLinearFilter : LinearFilter
  t.anisotropy = aniso; t.generateMipmaps = false; t.colorSpace = NoColorSpace; t.flipY = false
  return t
}
