// Lamp shadows, remembered. A lamp on the ceiling throws the same shadow until it is moved, or a door or a room near it
// changes, so how much of it
// reaches each spot is worked out once, into a box of small cells, and every pixel just looks it up. One box ("slot")
// per lamp that lights surfaces.
import { LIB, SLOTS } from './lib.js'
import { computePass } from '../lib/gpu.js'
import { VOX } from '../ship/core.js'

// the box: its room, but no more than its light reaches
export const reach =
  lamp => [lamp.min.map((v, index) => Math.max(v, lamp.pos[index] - lamp.reach)),
    lamp.max.map((v, index) => Math.min(v, lamp.pos[index] + lamp.reach))]

const CODE = cells =>
  LIB + /* wgsl */ `
    // the box, w: slot | the lamp, all from the same origin as everything else
    struct SU { lo: vec4f, hi: vec4f, p: vec4f, a: vec4f, b: vec4f, h: array<vec4f, 24> } ;
    @group(0) @binding(0) var vox: texture_3d<f32>;
    @group(0) @binding(1) var S: sampler;
    @group(0) @binding(2) var<uniform> U: SU;
    @group(0) @binding(3) var o: texture_storage_3d<rgba8unorm, write>;
    @compute @workgroup_size(4, 4, 4) fn main(@builtin(global_invocation_id) id: vec3u) {
      let n = vec3f(${cells.join('., ')}.);
      let p = mix(U.lo.xyz, U.hi.xyz, (vec3f(id) + .5) / n);
      let d = U.p.xyz - p;
      let b = p + d * min(1., 7. * inverseSqrt(max(dot(d, d), 1e-4)));
      // second channel: near a wall of the lamp's own room, is this in front of an opening? What lies beyond the wall
      // gets light only there (uber). a, b: where its walls stand, w: how many openings
      var o1 = 0.;
      for (var i = 0; i < i32(U.a.w); i++) {
        if (all(p > U.h[i * 2].xyz) && all(p < U.h[i * 2 + 1].xyz)) { o1 = 1.; }
      }
      let near = min(abs(p.xz - U.a.xz), abs(p.xz - U.b.xz));
      if (U.b.w < .5 || all(near > vec2f(1.))) { o1 = 1.; }
      var v = 0.;
      for (var i = 0; i < 4; i++) { v += voxShadow(vox, S, p, b, 9., (f32(i) + .5) * .25); }
      textureStore(o, vec3i(id) + vec3i(0, 0, i32(U.lo.w) * ${cells[2]}), vec4f(v * .25, o1, 0., 1.));
    }
  `

export class Shade {
  constructor(device, light, cells) { // cells: cells in a box
    const usage = GPUTextureUsage
    this.cells = cells
    this.device = device
    this.done = 0
    this.tex = device.createTexture({ size: [cells[0], cells[1], cells[2] * SLOTS], dimension: '3d',
      format: 'rgba8unorm', usage: usage.TEXTURE_BINDING | usage.STORAGE_BINDING })
    this.pass = computePass(device, CODE(cells), 'shade')
    const sampler = device.createSampler({ addressModeU: 'repeat', addressModeV: 'repeat', addressModeW: 'repeat',
      magFilter: 'linear', minFilter: 'linear' })
    const view = this.tex.createView()
    const vox = light.vox.createView()
    this.slots = Array.from({ length: SLOTS }, () => {
      const buffer = device.createBuffer({ size: 464, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
      return { lamp: null, pos: [0, 0, 0], min: null, reachMin: null, reachMax: null, dirty: false, used: 0, at: -1,
        buffer, binding: this.pass.bind([vox, sampler, { buffer }, view]) }
    })
    light.changed = box => this.changed(box.map(v => v * VOX))
  }

  // something solid came or went inside it
  changed(box) {
    for (const slot of this.slots) {
      if (slot.at >= 0 &&
        [0, 1, 2].every(axis => slot.reachMin[axis] - .3 < box[axis + 3] && slot.reachMax[axis] + .3 > box[axis]))
      {
        slot.dirty = true
      }
    }
  }

  update(enc, lamps, count, origin, frame) {
    const todo = []
    for (let i = 0; i < count; i++) {
      const lamp = lamps[i]
      let slot = this.slots.find(slot => slot.lamp === lamp)
      if (!slot) {
        slot = this.slots.reduce((oldest, one) => one.used < oldest.used ? one : oldest)
        slot.lamp = lamp
        slot.at = -1
      }
      slot.used = frame
      lamp.wait = false
      lamp.slot = this.slots.indexOf(slot)
      if (slot.dirty && lamp.brief) slot.at = -1 // a blast is over before its turn would come
      if (slot.at < 0 || slot.dirty || slot.min !== lamp.min ||
        lamp.pos.some((v, index) => Math.abs(v - slot.pos[index]) > .01))
      {
        todo.push(slot)
      }
    }
    todo.sort((a, b) => a.at - b.at)
    this.done = 0
    // a lamp that is new gets its shadows at once, the others take turns: about a millisecond each on a small graphics
    // chip
    for (const due of todo) {
      // small glows come one at a time, dark until then
      if (due.at >= 0 && this.done >= 2) break
      if (due.at < 0 && due.lamp.reach <= 5 && this.done >= 1) {
        due.lamp.wait = true
        continue
      }
      const lamp = due.lamp
      const toScene = v => [v[0] - origin[0], v[1] - origin[1], v[2] - origin[2]]
      ;[due.reachMin, due.reachMax] = reach(lamp)
      due.pos = [...lamp.pos]
      due.min = lamp.min
      due.dirty = false
      due.at = frame
      this.done++
      const walls = lamp.min.walls
      const holes = walls
        ? walls.holes.filter(hole =>
          [0, 1, 2].every(axis => hole[axis] < due.reachMax[axis] && hole[axis + 3] > due.reachMin[axis])
        )
          .slice(0, 12)
        : []
      const numbers = new Float32Array(116)
      numbers.set([...toScene(due.reachMin), lamp.slot, ...toScene(due.reachMax), 0, ...toScene(lamp.pos), 0,
        ...(walls ? [...toScene(walls.min), holes.length, ...toScene(walls.max), 1] : [])])
      holes.forEach((hole, i) =>
        numbers.set([...toScene(hole.slice(0, 3)), 0, ...toScene(hole.slice(3)), 0], 20 + i * 8)
      )
      this.device.queue.writeBuffer(due.buffer, 0, numbers)
      this.pass.go(enc, due.binding, this.cells[0] / 4, this.cells[1] / 4, this.cells[2] / 4)
    }
  }
}
