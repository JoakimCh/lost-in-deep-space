// Lamp shadows, remembered. A lamp on the ceiling throws the same shadow until it is moved, or a door or a room near it
// changes, so how much of it
// reaches each spot is worked out once, into a box of small cells, and every pixel just looks it up. One box ("slot")
// per lamp that lights surfaces.
import { LIB, SLOTS } from './lib.js'
import { computePass } from '../lib/gpu.js'
import { VOX } from '../ship/core.js'

// the box: its room, but no more than its light reaches
export const reach = l => [l.lo.map((v, a) => Math.max(v, l.p[a] - l.r)), l.hi.map((v, a) => Math.min(v, l.p[a] + l.r))]

const CODE = n =>
  LIB + /* wgsl */ `
    // the box, w: slot | the lamp, all from the same origin as everything else
    struct SU { lo: vec4f, hi: vec4f, p: vec4f, a: vec4f, b: vec4f, h: array<vec4f, 24> } ;
    @group(0) @binding(0) var vox: texture_3d<f32>;
    @group(0) @binding(1) var S: sampler;
    @group(0) @binding(2) var<uniform> U: SU;
    @group(0) @binding(3) var o: texture_storage_3d<rgba8unorm, write>;
    @compute @workgroup_size(4, 4, 4) fn main(@builtin(global_invocation_id) id: vec3u) {
      let n = vec3f(${n.join('., ')}.);
      let p = mix(U.lo.xyz, U.hi.xyz, (vec3f(id) + .5) / n);
      let d = U.p.xyz - p;
      let b = p + d * min(1., 7. * inverseSqrt(max(dot(d, d), 1e-4)));
      // second channel: near a wall of the lamp's own room, is this in front of an opening? What lies beyond the wall gets light only there (uber). a, b: where its walls stand, w: how many openings
      var o1 = 0.;
      for (var i = 0; i < i32(U.a.w); i++) {
        if (all(p > U.h[i * 2].xyz) && all(p < U.h[i * 2 + 1].xyz)) { o1 = 1.; }
      }
      let near = min(abs(p.xz - U.a.xz), abs(p.xz - U.b.xz));
      if (U.b.w < .5 || all(near > vec2f(1.))) { o1 = 1.; }
      var v = 0.;
      for (var i = 0; i < 4; i++) { v += voxShadow(vox, S, p, b, 9., (f32(i) + .5) * .25); }
      textureStore(o, vec3i(id) + vec3i(0, 0, i32(U.lo.w) * ${n[2]}), vec4f(v * .25, o1, 0., 1.));
    }
  `

export class Shade {
  constructor(device, light, n) { // n: cells in a box
    const U = GPUTextureUsage
    this.n = n
    this.device = device
    this.done = 0
    this.tex = device.createTexture({ size: [n[0], n[1], n[2] * SLOTS], dimension: '3d', format: 'rgba8unorm',
      usage: U.TEXTURE_BINDING | U.STORAGE_BINDING })
    this.pass = computePass(device, CODE(n), 'shade')
    const S = device.createSampler({ addressModeU: 'repeat', addressModeV: 'repeat', addressModeW: 'repeat',
      magFilter: 'linear', minFilter: 'linear' })
    const view = this.tex.createView()
    const vox = light.vox.createView()
    this.slots = Array.from({ length: SLOTS }, () => {
      const buffer = device.createBuffer({ size: 464, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
      return { lamp: null, p: [0, 0, 0], lo: null, b0: null, b1: null, dirty: false, used: 0, at: -1, buffer,
        bg: this.pass.bind([vox, S, { buffer }, view]) }
    })
    light.changed = b => this.changed(b.map(v => v * VOX))
  }

  // something solid came or went inside it
  changed(b) {
    for (const s of this.slots) {
      if (s.at >= 0 && [0, 1, 2].every(a => s.b0[a] - .3 < b[a + 3] && s.b1[a] + .3 > b[a])) {
        s.dirty = true
      }
    }
  }

  update(enc, lamps, n, O, frame) {
    const todo = []
    for (let i = 0; i < n; i++) {
      const l = lamps[i]
      let s = this.slots.find(s => s.lamp === l)
      if (!s) {
        s = this.slots.reduce((a, b) => b.used < a.used ? b : a)
        s.lamp = l
        s.at = -1
      }
      s.used = frame
      l.wait = false
      l.slot = this.slots.indexOf(s)
      if (s.dirty && l.brief) s.at = -1 // a blast is over before its turn would come
      if (s.at < 0 || s.dirty || s.lo !== l.lo || l.p.some((v, a) => Math.abs(v - s.p[a]) > .01)) {
        todo.push(s)
      }
    }
    todo.sort((a, b) => a.at - b.at)
    this.done = 0
    // a lamp that is new gets its shadows at once, the others take turns: about a millisecond each on a small graphics
    // chip
    for (const s of todo) {
      // small glows come one at a time, dark until then
      if (s.at >= 0 && this.done >= 2) break
      if (s.at < 0 && s.lamp.r <= 5 && this.done >= 1) {
        s.lamp.wait = true
        continue
      }
      const l = s.lamp
      const r = v => [v[0] - O[0], v[1] - O[1], v[2] - O[2]]
      ;[s.b0, s.b1] = reach(l)
      s.p = [...l.p]
      s.lo = l.lo
      s.dirty = false
      s.at = frame
      this.done++
      const f = l.lo.walls
      const H = f ? f.holes.filter(h => [0, 1, 2].every(a => h[a] < s.b1[a] && h[a + 3] > s.b0[a])).slice(0, 12) : []
      const F = new Float32Array(116)
      F.set([...r(s.b0), l.slot, ...r(s.b1), 0, ...r(l.p), 0, ...(f ? [...r(f.lo), H.length, ...r(f.hi), 1] : [])])
      H.forEach((h, i) => F.set([...r(h.slice(0, 3)), 0, ...r(h.slice(3)), 0], 20 + i * 8))
      this.device.queue.writeBuffer(s.buffer, 0, F)
      this.pass.go(enc, s.bg, this.n[0] / 4, this.n[1] / 4, this.n[2] / 4)
    }
  }
}
