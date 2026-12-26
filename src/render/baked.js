// Small steady lights (plants, screens, dials: reach of 5 m or less, never flickering), worked out once per room into a grid that follows him, shadows and all.
// A surface then reads one value however many of them there are. One texture holds how much light arrives, the other from which side. The bigger lamps, and everything that flickers or moves, are still lit one by one.
import { LIB } from './lib.js'
import { computePass } from './gpu.js'
import { WIN } from '../ship/core.js'
const MAX = 64
const CODE = (n, c) => LIB + /* wgsl */`
struct BU { base: vec4i, lamps: array<vec4f, ${MAX * 2}> }; // first cell, how many lamps | place, reach | colour
@group(0) @binding(0) var vox: texture_3d<f32>; @group(0) @binding(1) var S: sampler; @group(0) @binding(2) var<uniform> U: BU; @group(0) @binding(3) var o: texture_storage_3d<rgba16float, write>; @group(0) @binding(4) var q: texture_storage_3d<rgba8snorm, write>; @group(0) @binding(5) var<uniform> Z: vec4u;
@compute @workgroup_size(4, 4, 4) fn main(@builtin(global_invocation_id) id: vec3u) {
  if (any(id >= Z.xyz)) { return; } let cell = U.base.xyz + vec3i(id); let p = (vec3f(cell) + .5) * ${c.toFixed(3)}; let n = vec3i(${n.join(', ')}); var E = vec3f(0.); var D = vec3f(0.); var s = 0.;
  for (var i = 0; i < U.base.w; i++) { let a = U.lamps[i * 2]; let d = a.xyz - p; let d2 = dot(d, d); let r2 = a.w * a.w; if (d2 > r2) { continue; } let w = 1. - d2 * d2 / (r2 * r2); var e = w * w / (d2 + .12);
    if (d2 > .1) { e *= .5 * (voxShadow(vox, S, p, a.xyz, 9., .25) + voxShadow(vox, S, p, a.xyz, 9., .75)); } let c = U.lamps[i * 2 + 1].rgb * e; let l = max(c.r, max(c.g, c.b)); E += c; D += d * inverseSqrt(max(d2, 1e-4)) * l; s += l; }
  let t = ((cell % n) + n) % n; textureStore(o, t, vec4f(E, 0.)); textureStore(q, t, vec4f(D / max(s, 1e-5), 0.));
}`
export class Baked {
  constructor(device, light, q) {
    const U = GPUTextureUsage, c = this.c = q ? .25 : .5, n = this.n = WIN.map(v => v / c), T = format => device.createTexture({ size: n, dimension: '3d', format, usage: U.TEXTURE_BINDING | U.STORAGE_BINDING }); this.device = device; this.light = light; this.on = false; this.done = 0; this.P = 1
    this.tex = T('rgba16float'); this.dir = T('rgba8snorm'); this.pass = computePass(device, CODE(n, c), 'baked'); const B = size => device.createBuffer({ size, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
    this.u = B(16 + MAX * 32); this.z = B(16); this.bg = this.pass.bind([light.vox.createView(), device.createSampler({ addressModeU: 'repeat', addressModeV: 'repeat', addressModeW: 'repeat', magFilter: 'linear', minFilter: 'linear' }), { buffer: this.u }, this.tex.createView(), this.dir.createView(), { buffer: this.z }])
  }
  small(d) { return d.glows ||= d.lampsW.filter(l => l.fix).slice(0, MAX) }
  sig(d) { let s = 0; for (const l of this.small(d)) if (l.s && d.lampsW.includes(l)) s += l.p[0] * 1.3 + l.p[1] * 2.1 + l.p[2] * .7 + l.c[0] * 17 + l.c[1] * 29 + l.c[2] * 41; return s } // changes when one of them is broken, moved or put out
  takes(l, d) { return this.on && l.fix && d.baked && d.glows.includes(l) } // then nobody else needs to light with it
  update(enc, rooms, visible, O, power, frame) { // one room a picture, the ones he can see first
    if (!this.on || !this.light.min) return; const m = this.light.min.map(v => v / 4), k = 1 / this.c; let best = null, at = 1e9; this.P = Math.abs(power - this.P) > .12 ? power : this.P
    for (const d of rooms.values()) {
      const lo = d.org.map((v, a) => Math.round(Math.max(v, m[a]) * k)), hi = d.org.map((v, a) => Math.round(Math.min(v + d.size[a], m[a] + WIN[a]) * k)); if (lo.some((v, a) => v >= hi[a])) continue
      const b = d.baked; if (!b || (frame + d.room.seed) % 8 === 0) d.sg = this.sig(d); if (b && b.sig === d.sg && b.P === this.P && lo.every((v, a) => v >= b.lo[a] && hi[a] <= b.hi[a])) continue; const w = (visible.has(d.id) ? 0 : 500) + (b ? 100 : 0) + Math.abs(lo[0] + hi[0] - 2 * k * (m[0] + WIN[0] / 2)) + Math.abs(lo[2] + hi[2] - 2 * k * (m[2] + WIN[2] / 2)); if (w < at) { at = w; best = [d, lo, hi] }
    }
    if (!best) return; const [d, lo, hi] = best, L = this.small(d).filter(l => l.s && d.lampsW.includes(l)), base = lo.map((v, a) => v - Math.round(O[a] * k)), n = hi.map((v, a) => v - lo[a]), f = new Float32Array(L.length * 8); L.forEach((l, i) => { const p = 1.1 * (l.c[1] > l.c[0] * 2 ? 1 : this.P); f.set([l.p[0] - O[0], l.p[1] - O[1], l.p[2] - O[2], l.r, l.c[0] * p, l.c[1] * p, l.c[2] * p, 0], i * 8) })
    this.device.queue.writeBuffer(this.u, 0, new Int32Array([...base, L.length])); if (L.length) this.device.queue.writeBuffer(this.u, 16, f); this.device.queue.writeBuffer(this.z, 0, new Uint32Array([...n, 0])); this.pass.go(enc, this.bg, ...n.map(v => Math.ceil(v / 4))); d.baked = { lo, hi, sig: d.sg, P: this.P }; this.done++
  }
  forget(rooms) { for (const d of rooms.values()) d.baked = null }
}
