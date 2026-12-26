// The second renderer. The surfaces, the light and the haze are those of src/render; how a picture comes about is new.
// The old one works every pixel out afresh in every frame. Here less than half the pixels are drawn, each time a hair to the side, and `Resolve` puts them
// together with what earlier frames already found out, moved to where it is seen from now. Edges get smooth the same way, so there is no 4x smoothing.
import * as THREE from 'three/webgpu'
import { texture, sampler, uv, float, vec4, select, positionGeometry } from 'three/tsl'
import { Renderer, TIERS, DOWN, METER, FINAL } from '../render/renderer.js'
import { wrap } from '../render/gpu.js'
import { Movers } from './movers.js'
import { Resolve } from './resolve.js'

const K = 2 / 3 // drawn size to finished size
const SHARP = FINAL.replace('* .25) * .9, lo, hi)', '* .25) * 1.6, lo, hi)') // putting pictures together softens them a little; this gives it back
const halton = (i, b) => { let f = 1, r = 0; for (; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b) } return r }
export const JITTER = Array.from({ length: 16 }, (_, i) => [halton(i + 1, 2) - .5, halton(i + 1, 3) - .5])

export class Renderer2 extends Renderer {
  constructor(canvas, tier) { super(canvas, tier); const t = TIERS[tier]; this.t = { ...t, msaa: 0, out: t.scale, scale: t.scale * K }; this.lights(this.lit); this.scale = this.t.scale; this.v2 = true }
  surface(code) { return code.replace('let ux = dpdx(uv); let uy = dpdy(uv);', 'let lb = gl(4).w; let ux = dpdx(uv) * lb; let uy = dpdy(uv) * lb;') } // as crisp as the finished size, not the drawn one
  async init(progress) {
    await super.init(progress); this.scene.matrixWorldAutoUpdate = false; this.movers = new Movers()
    const mark = (m, still) => { const f = m.fragmentNode; m.fragmentNode = vec4(f.xyz, still ? select(positionGeometry.y.greaterThan(still), f.w, .5) : .5) }, make = this.makeMaterial; mark(this.mat.full); this.makeMaterial = (p, o) => { const m = make(p, o); mark(m.full, o?.still); if (p) mark(m, o?.still); return m } // screens and mirrors, and creatures: nothing of their past is trusted
    this.rts = [this.rt, this.rt.clone()]; this.rts[1].depthTexture = new THREE.DepthTexture(8, 8, THREE.FloatType); this.resolve = new Resolve(this.dev); this.cut = true; this.resize()
  }
  resize() {
    if (!this.resolve) return super.resize()
    const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 2), z = (k, m = 64) => [Math.max(m, Math.round(w * d * k)), Math.max(m, Math.round(h * d * k))], out = z(this.t.out)
    const [rw, rh] = this.size = z(this.scale); for (const x of this.rts) x.setSize(rw, rh) // only this one follows the frame rate; the finished picture and its history keep their size
    if (this.out2?.join() !== out.join()) {
      this.out2 = out; this.r.setPixelRatio(1); this.r.setSize(...z(Math.min(1, this.t.out * 1.15)), false); for (const x of [this.b1, this.b1b]) x.setSize(out[0] >> 2, out[1] >> 2); for (const x of [this.b2, this.b2b]) x.setSize(out[0] >> 4, out[1] >> 4)
      const { quad, b1, b2, state0, F, fog, inc } = this.kit; this.sets?.forEach(s => Object.values(s).forEach(q => q.material.dispose()))
      this.sets = this.resolve.size(...out).map(g => { const t = texture(wrap(g, { half: true })), s = sampler(t), UV = uv(); return { down: quad(DOWN, { t, s, uv: UV, k: float(1) }), lum: quad(METER, { t, s, uv: UV }), fin: quad(SHARP, { t, s, b1, b2, state0, f0: F[0], f1: F[1], fog, fs: sampler(fog), uv0: UV }, inc) } }); this.qFin = this.sets[0].fin; this.cut = true
    }
    const a = w / h; this.camera.aspect = a; this.camera.fov = a > 1 ? 70 : 84; this.camera.updateProjectionMatrix()
  }
  jolt() { // did the light jump, by a shot, a switch, or a lamp that flickers? Then the history has to be made brighter or darker, for this picture and the next
    const was = this.seenLit, now = this.seenLit = new Map(); let j = was && !!this.flashOn !== this.flash.power > 0; this.flashOn = this.flash.power > 0
    for (const l of this.lamps.slice(0, this.t.lamps)) { const v = l.i * Math.max(...l.c); now.set(l.k === 99 ? 'shot' : l, v); if (l.k === 99 && !was?.has('shot')) j = true; const o = was?.get(l); if (o !== undefined && Math.abs(v - o) > .6 * Math.max(v, o) && Math.max(v, o) > .05) j = true }
    if (was?.has('shot') && !now.has('shot')) j = true; return j
  }
  render(dt) {
    this.preDraw?.(); this.scene.updateMatrixWorld(); this.camera.updateMatrixWorld(); const movers = this.movers.find(this.scene, this.camera, this.O) // before anything is sent off, or the graphics chip would stand waiting for it
    const r = this.r, cam = this.camera, c = cam.position, g = this.gData, enc = this.dev.createCommandEncoder(), put = (rt, q) => { r.setRenderTarget(rt); q.render(r) }; this.time += dt; this.frame++
    this.far.update(enc, [c.x + this.O[0], c.y + this.O[1], c.z + this.O[2]], dt); this.shade.update(enc, this.lamps, Math.min(this.lamps.length, this.lamps.near ?? this.t.lamps), this.O, this.frame); this.writeG(); this.light.update(enc); this.dev.queue.submit([enc.finish()])
    g[4 * 4 + 3] = this.size[0] / this.out2[0] * .7; r.setClearColor(0x000000, 0)
    if (this.flash.power > 0) { this.scene.overrideMaterial = this.shadowMat; r.setClearColor(0xffffff, 1); r.setRenderTarget(this.shadowRT); this.preShadow?.(); this.preLamp?.(this.shadowCam); this.pipe.lamp = true; r.render(this.scene, this.shadowCam); this.pipe.lamp = false; this.postShadow?.(); this.scene.overrideMaterial = null; r.setClearColor(0x000000, 0) }
    // the scene, moved by part of a pixel: j is where it moved to, in drawn pixels, right and down
    const [rw, rh] = this.size, j = JITTER[this.frame % JITTER.length], P = cam.projectionMatrix.elements, p8 = P[8], p9 = P[9]; P[8] -= 2 * j[0] / rw; P[9] += 2 * j[1] / rh; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    const was = this.rts[this.frame + 1 & 1], fresh = this.drawn !== rw * 1e4 + rh; this.rt = this.rts[this.frame & 1]; this.drawn = rw * 1e4 + rh // two, by turns: the depth of the last one is still needed
    r.setRenderTarget(this.rt); this.pipe.on = true; r.render(this.scene, cam); this.pipe.on = false; P[8] = p8; P[9] = p9; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    const gpu = t => r.backend.get(t).texture, view = { p: [c.x, c.y, c.z], O: [...this.O], r: [...g.subarray(64, 67)], u: [...g.subarray(68, 71)], f: [...g.subarray(72, 75)] }, q = this.view
    if (!q || Math.hypot(...view.p.map((v, i) => v + view.O[i] - q.p[i] - q.O[i])) > 1.5) this.cut = true
    const S = this.sets[this.resolve.go(gpu(this.rt.texture), gpu(this.rt.depthTexture), gpu((fresh ? this.rt : was).texture), gpu((fresh ? this.rt : was).depthTexture), { movers, light: this.jolt(), view, last: q || view, j, j1: fresh ? j : this.j, size: this.size, near: cam.near, far: cam.far, cut: this.cut })]; this.qFin = S.fin; this.view = view; this.j = j; this.cut = false
    put(this.b1, S.down); put(this.b1b, this.qH1); put(this.b1, this.qV1); put(this.b2, this.qDown2); put(this.b2b, this.qH2); put(this.b2, this.qV2)
    if (this.frame % 20 === 0 && !this.metering) { put(this.lumRT, S.lum); this.metering = true; this.meter() }
    put(this.out || null, S.fin)
  }
}
