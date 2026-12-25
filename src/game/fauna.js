// Rats (many) and a few cats. One instanced draw each; the skeleton is a few lines in the vertex shader.
import * as THREE from 'three/webgpu'
import { wgslFn, attribute, positionGeometry, normalGeometry, uniform } from 'three/tsl'
import { Geo, M, curve, V } from '../ship/geo.js'
import { Rng, DECK } from '../ship/core.js'
import { toGeometry } from './world.js'

function buildBot() { // a squat floor scrubber with a lamp for a face
  const r = new Rng(8), g = new Geo(r), o = { rust: .3, grow: .05 }; g.solid = false; g.dirt = 24
  g.set(M.RUBBER, [1, 1, 1], o).cyl([0, .03, 0], [0, .1, 0], .25, .25, 24); g.set(M.PANEL, [1.05, 1, .85], o).lathe(0, .1, 0, [[.23, 0], [.24, .04], [.23, .26], [.17, .34], [0, .36]], 28); g.set(M.PANEL, [1.3, .75, .15], o).cyl([0, .2, 0], [0, .24, 0], .243, .243, 28, false)
  g.set(M.STEEL, [1, 1, 1], o).cyl([0, .44, -.05], [0, .62, -.05], .025, .02, 9).box(0, .67, -.03, .2, .13, .14, .02); g.set(M.LAMP, [.4, 1, .55], { ex: 1 }).cyl([0, .67, .035], [0, .67, .05], .04, .035, 14); g.set(M.STEEL, [.8, .8, .8], o).box(0, .33, .2, .26, .05, .12, .01); g.set(M.FABRIC, [1, .95, .8], o); for (let i = 0; i < 18; i++) { const a = i * .349; g.box(Math.cos(a) * .27, .03, Math.sin(a) * .27, .05, .05, .05, .01) }
  const geo = toGeometry(g.finish()), I = new THREE.InstancedBufferGeometry(); I.index = geo.index; for (const k in geo.attributes) I.setAttribute(k, geo.attributes[k]); I.setAttribute('rig', new THREE.BufferAttribute(new Float32Array(g.n * 4), 4)); return I
}
function build(cat) {
  if (cat === 'bot') return buildBot()
  const r = new Rng(cat ? 5 : 3), g = new Geo(r), rig = [], mark = (n0, f) => { for (let i = n0; i < g.n; i++) rig[i] = f(i) }, fur = (c, k = 1) => g.set(M.FUR, c.map(v => v * k), { rust: 0, grow: 0 })
  const body = cat ? [1.5, 1.35, 1.2] : [1.5, 1.25, 1.05], s = cat ? 1 : .5, y = cat ? .245 : .062; let n = 0; g.solid = false
  fur(body); const spine = cat ? [[0, y, -.2], [0, y + .01, -.12], [0, y - .005, 0], [0, y + .005, .12], [0, y + .06, .2]] : [[0, y - .012, -.1], [0, y + .008, -.055], [0, y + .004, 0], [0, y - .006, .05], [0, y - .004, .085]]
  g.tube(curve(spine, 14), t => (cat ? .072 : .043) * Math.pow(Math.sin(Math.PI * (.10 + t * .82)), .6) * (cat ? 1 : 1.12 - t * .38), 12); mark(n, () => [0, 0, 0, 0]); n = g.n
  if (cat) { g.blob(0, y + .1, .245, .052, .046, .055, 12, .02); g.blob(0, y + .085, .29, .026, .02, .025, 8, 0); for (const k of [-1, 1]) { g.cyl([k * .032, y + .13, .235], [k * .04, y + .185, .228], .021, .002, 8, false); g.set(M.EYE, [1, 1, 1], { grow: 0 }).blob(k * .021, y + .108, .288, .009, .009, .007, 7, 0); fur(body) } } else {
    g.tube(curve([[0, y - .004, .07], [0, y, .1], [0, y - .01, .128], [0, y - .017, .147]], 7), t => .029 * (1 - t * .8), 10); for (const k of [-1, 1]) { g.set(M.FLESH, [2.2, 1.6, 1.5], { grow: 0, rust: 0 }).blob(k * .019, y + .026, .094, .012, .013, .004, 8, 0); g.set(M.EYE, [1, 1, 1], { grow: 0 }).blob(k * .0135, y + .006, .118, .0042, .0042, .0042, 6, 0); g.set(M.FUR, [2, 2, 2]); for (let i = 0; i < 3; i++) g.cyl([k * .006, y - .016, .143], [k * .045, y - .014 + i * .008, .15], .0005, .0002, 3, false); fur(body) } g.set(M.FLESH, [2.4, 1.6, 1.6], { grow: 0 }).blob(0, y - .016, .15, .0045, .004, .004, 6, 0) }
  mark(n, () => [0, 0, 0, 1]); n = g.n
  for (const [k, z, ph] of cat ? [[-1, .13, 0], [1, .13, 3.14], [-1, -.15, 1.9], [1, -.15, 5]] : [[-1, .05, 0], [1, .05, 3.14], [-1, -.055, 3.3], [1, -.055, .2]]) {
    const x = k * (cat ? .035 : .026), L = y; fur(body, .9); const n0 = g.n; g.tube([[x * .8, L * .95, z], [x * 1.1, L * .5, z + (z > 0 ? .3 : -.3) * L * .3], [x * 1.1, L * .15, z], [x * 1.1, L * .04, z + L * .12], [x * 1.1, L * .04, z + L * .3]], t => (cat ? .028 : .014) * (1.1 - t * .72), 6); mark(n0, i => [1 - g.pos[i * 3 + 1] / L, 0, ph, 0])
  }
  n = g.n; if (cat) fur(body); else g.set(M.FLESH, [1.6, 1.1, 1], { grow: 0, rust: 0 }); g.tube(curve(cat ? [[0, y + .02, -.19], [0, y + .06, -.28], [0, y + .16, -.33], [0, y + .27, -.31]] : [[0, y - .015, -.095], [0, .02, -.15], [0, .008, -.21], [.01, .008, -.29]], 12), t => (cat ? .017 : .0075) * (1.1 - t * .8), 7); mark(n, i => [0, Math.min(1, Math.max(0, (-g.pos[i * 3 + 2] - (cat ? .19 : .1)) / .2)), 0, 0])
  const geo = toGeometry(g.finish()), I = new THREE.InstancedBufferGeometry(); I.index = geo.index; for (const k in geo.attributes) I.setAttribute(k, geo.attributes[k]); I.setAttribute('rig', new THREE.BufferAttribute(new Float32Array(rig.flat()), 4)); return I
}
const POSE = `fn pose(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f { var q = p; let ph = a.x; let m = a.y; if (isN < .5) { let c = sin(ph + r.z); q.z += c * r.x * .055 * m * a.z; q.y += max(0., cos(ph + r.z)) * r.x * .022 * m * a.z; q.x += sin(ph * .5 + a.w + p.z * 14.) * r.y * .05; q.y += sin(ph * 2.) * .004 * m * (1. - r.x) * a.z; q.y += r.w * sin(a.w * 5. + ph * .1) * .004; q *= a.z; } let c = cos(ip.w); let s = sin(ip.w); q = vec3f(c * q.x + s * q.z, q.y, c * q.z - s * q.x); return q + ip.xyz * (1. - isN); }`
export class Herd {
  constructor(R, cat, max, geo, pose = POSE) {
    this.max = max; const g = this.g = geo || build(cat); this.ip = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.ia = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.ip.setUsage(THREE.DynamicDrawUsage); this.ia.setUsage(THREE.DynamicDrawUsage); g.setAttribute('ip', this.ip); g.setAttribute('ia', this.ia); g.instanceCount = 0
    const f = wgslFn(pose), a = { r: attribute('rig', 'vec4'), ip: attribute('ip', 'vec4'), a: attribute('ia', 'vec4') }
    this.mesh = new THREE.Mesh(g, R.makeMaterial(f({ p: positionGeometry, ...a, isN: 0 }), { normal: f({ p: normalGeometry, ...a, isN: 1 }).toVarying() })); this.mesh.frustumCulled = false; R.scene.add(this.mesh); this.list = []
  }
  sync(O) { const L = this.list; this.g.instanceCount = L.length; this.mesh.visible = L.length > 0; for (let i = 0; i < L.length; i++) { const a = L[i], k = i * 4; this.ip.array.set([a.p[0] - O[0], a.p[1], a.p[2] - O[2], a.yaw], k); this.ia.array.set([a.ph, Math.min(1, a.v / .5), a.s, a.id], k) } this.ip.needsUpdate = this.ia.needsUpdate = true }
}
export class Fauna {
  constructor(R, world, player, audio, max) { this.R = R; this.w = world; this.pl = player; this.audio = audio; this.rats = new Herd(R, false, max); this.cats = new Herd(R, true, 3); this.bots = new Herd(R, 'bot', 2); this.t = 0; this.id = 0; world.listeners.push((e, d) => { if (e === 'unload') for (const h of [this.rats, this.cats, this.bots]) h.list = h.list.filter(a => a.room !== d) }) }
  spawn() {
    const P = this.pl.p, w = this.w, seen = d => w.visible.has(d.id), rooms = [...w.rooms.values()].filter(d => Math.abs(d.org[1] - P[1]) < 1 && d.holesW.length && !d.wet && d.room.type !== 'drift'); if (!rooms.length) return
    const k = rooms.filter(d => d.cond === 'kept' && d.room.type === 'corridor' && Math.max(d.room.w, d.room.d) > 3 && !seen(d)); if (k.length && this.bots.list.length < 1 && Math.random() < .25) { const d = k[Math.random() * k.length | 0], b = this.make(d, [d.org[0] + d.size[0] / 2, d.org[1], d.org[2] + d.size[2] / 2], 1); b.cat = 1; b.gift = 1; if (!w.solid(b.p, .24, b.p[1] + .1, b.p[1] + .5, []).length) this.bots.list.push(b) }
    const d = rooms[Math.random() * rooms.length | 0]; if (d.brood && Math.random() < .7) return; if (Math.random() > { kept: .12, worn: .7, green: .8, foul: 1 }[d.cond]) return; const h = d.holesW[Math.random() * d.holesW.length | 0], q = Math.hypot(h[0] - P[0], h[2] - P[2]); if (q < 3 || q > 22) return
    if (this.rats.list.length < this.rats.max) for (let i = 1 + (Math.random() * 3 | 0); i-- && this.rats.list.length < this.rats.max;) this.rats.list.push(this.make(d, [h[0], d.org[1], h[2]], .8 + Math.random() * .7))
    if (this.cats.list.length < 2 && Math.random() < .05 && !seen(d)) { const c = this.make(d, [d.org[0] + d.size[0] / 2, d.org[1], d.org[2] + d.size[2] / 2], .85 + Math.random() * .2); c.cat = 1; if (!w.solid(c.p, .12, c.p[1] + .1, c.p[1] + .4, []).length) this.cats.list.push(c) }
  }
  make(room, p, s) { return { room, p: [...p], home: [...p], yaw: Math.random() * 6.28, ph: Math.random() * 6, v: 0, s, id: this.id++ % 97, st: 'idle', t: Math.random() * 2, tg: null, tries: 0 } }
  step(a, dt, speed, tg) {
    const dx = tg[0] - a.p[0], dz = tg[2] - a.p[2], d = Math.hypot(dx, dz); let y = Math.atan2(dx, dz); if (a.avoid > 0) { y += a.side * 1.3; a.avoid -= dt } let e = y - a.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); a.yaw += e * Math.min(1, dt * 9); a.v += (speed - a.v) * Math.min(1, dt * 6)
    const nx = a.p[0] + Math.sin(a.yaw) * a.v * dt, nz = a.p[2] + Math.cos(a.yaw) * a.v * dt, r = a.cat ? .1 : .05, buf = this.buf ||= []; this.w.solid([nx, a.p[1], nz], r, a.p[1] + .03, a.p[1] + .15, buf); if (!buf.length) { a.p[0] = nx; a.p[2] = nz } else { a.avoid = .35; a.side = Math.random() < .5 ? 1 : -1; if (++a.tries > 12) { a.tries = 0; return 0 } } a.ph += a.v * dt * (a.cat ? 14 : 42) / a.s; return d
  }
  update(dt, noise, beam) {
    if ((this.t -= dt) < 0) { this.t = .5; this.spawn() } const P = this.pl.p
    this.rats.list = this.rats.list.filter(a => {
      const dx = P[0] - a.p[0], dz = P[2] - a.p[2], d = Math.hypot(dx, dz); if (d > 26 || Math.abs(P[1] - a.p[1]) > 6) return false; a.t -= dt; const cat = this.cats.list.find(c => Math.hypot(c.p[0] - a.p[0], c.p[2] - a.p[2]) < 1.8)
      if (a.st !== 'flee' && (cat || d < noise * 3.4 || d < 4 && beam && beam(a.p) && Math.random() < dt * 1.5)) { a.st = 'flee'; let b = 1e9; for (const h of a.room.holesW) { const q = Math.hypot(h[0] - a.p[0], h[2] - a.p[2]) - .7 * Math.hypot(h[0] - P[0], h[2] - P[2]); if (q < b) { b = q; a.tg = h } } a.tg ||= a.home; if (Math.random() < .5) this.audio.squeak(a.p) }
      if (a.st === 'idle') { a.v *= 1 - Math.min(1, dt * 8); if (a.t < 0) { a.st = 'roam'; const o = a.room.org, s = a.room.size, e = Math.random() < .7; a.tg = [o[0] + .4 + Math.random() * (s[0] - .8), 0, o[2] + .4 + Math.random() * (s[2] - .8)]; if (e) a.tg[Math.random() < .5 ? 0 : 2] = Math.random() < .5 ? a.home[0] * 0 + o[0] + .5 : a.tg[0]; a.t = 6 } }
      else if (a.st === 'roam') { const q = this.step(a, dt, .55 + a.id % 5 * .12, a.tg); if (q < .15 || a.t < 0) { a.st = 'idle'; a.t = Math.random() * 3.5 } }
      else { const q = this.step(a, dt, 2.7, a.tg); if (q < .3) return d < 2.5 && Math.random() < .3 } return true
    })
    for (const c of this.cats.list) { const d = Math.hypot(P[0] - c.p[0], P[2] - c.p[2]); c.t -= dt; if (c.st === 'idle') { c.v *= 1 - Math.min(1, dt * 6); if (d < 7) { const y = Math.atan2(P[0] - c.p[0], P[2] - c.p[2]); let e = y - c.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); if (Math.abs(e) > .6) c.yaw += e * dt * 1.5 } if (c.t < 0) { c.st = 'roam'; const prey = this.rats.list[Math.random() * this.rats.list.length | 0], o = c.room.org, s = c.room.size; c.tg = prey && prey.room === c.room ? prey.p : [o[0] + .6 + Math.random() * (s[0] - 1.2), 0, o[2] + .6 + Math.random() * (s[2] - 1.2)]; c.t = 8; if (Math.random() < .25 && d < 12) this.audio.meow(c.p) } } else if (this.step(c, dt, d < 1.6 ? 1.3 : .7, c.tg) < .3 || c.t < 0) { c.st = 'idle'; c.t = 4 + Math.random() * 14 } }
    this.bots.list = this.bots.list.filter(b => { // up and down its corridor for ever; it stops for you
      const d = Math.hypot(P[0] - b.p[0], P[2] - b.p[2]); if (d > 34 || Math.abs(P[1] - b.p[1]) > 3) return false; b.t -= dt; b.v0 = (b.v0 || 0) - dt; const o = b.room.org, s = b.room.size, X = s[0] > s[2]
      if (d < 1.5) { b.v *= 1 - Math.min(1, dt * 6); if (!b.met) { b.met = 1; this.audio.chirp(b.p) } const y = Math.atan2(P[0] - b.p[0], P[2] - b.p[2]); let e = y - b.yaw; b.yaw += Math.atan2(Math.sin(e), Math.cos(e)) * Math.min(1, dt * 2); return true } if (d > 5) b.met = 0
      if (!b.tg || b.t < 0 || this.step(b, dt, .42, b.tg) < .4) { b.side2 = -(b.side2 || 1); b.t = 90; const w = Math.sin(b.id + this.R.time) * .5; b.tg = X ? [o[0] + (b.side2 > 0 ? s[0] - 1.6 : 1.6), 0, o[2] + s[2] / 2 + w] : [o[0] + s[0] / 2 + w, 0, o[2] + (b.side2 > 0 ? s[2] - 1.6 : 1.6)] } if (b.v0 < 0) { b.v0 = .5; this.audio.noise(b.p, .05, .5, 1900, .9, 'bandpass', .4, .2) } return true
    }); this.bots.sync(this.R.O)
    this.rats.sync(this.R.O); this.cats.sync(this.R.O)
  }
}
