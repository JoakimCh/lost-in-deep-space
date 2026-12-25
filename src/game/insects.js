// Small harmless life: moths at the lamps, beetles and roaches that cannot stand light, spiders that can, butterflies in lit rooms and fireflies in dark ones
// where the gardens got loose, and crickets that fall silent when something is wrong. Decoration only: never saved.
import * as THREE from 'three/webgpu'
import { Geo, M } from '../ship/geo.js'
import { Rng } from '../ship/core.js'
import { toGeometry } from './world.js'
import { Herd } from './fauna.js'
import { Crawlers, FACE } from './crawl.js'

const TAU = Math.PI * 2, o = { rust: 0, grow: 0 }
// ia.w: 0 on the floor, 1-4 on a wall facing +x -x +z -z, where the yaw becomes the heading on that wall.
// rig.x: leg swing, rig.y: wing beat, both in metres at that vertex; rig.z: phase
const POSE = `fn posei(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f { var q = p; if (isN < .5) { q.y += r.y * sin(a.x) * a.y; q.x -= sign(p.x) * r.y * .35 * (1. - cos(a.x)) * a.y; q.z += r.x * sin(a.x + r.z) * a.y; q *= a.z; } let c = cos(ip.w); let s = sin(ip.w); ${FACE} if (a.w > .5) { var n = vec3f(1., 0., 0.); if (a.w > 3.5) { n = vec3f(0., 0., -1.); } else if (a.w > 2.5) { n = vec3f(0., 0., 1.); } else if (a.w > 1.5) { n = vec3f(-1., 0., 0.); } let f = vec3f(n.z * c, s, -n.x * c); return cross(n, f) * q.x + n * q.y + f * q.z + ip.xyz * (1. - isN); } q = vec3f(c * q.x + s * q.z, q.y, c * q.z - s * q.x); return q + ip.xyz * (1. - isN); }`
export const inst = (g, rig) => { const geo = toGeometry(g.finish()), I = new THREE.InstancedBufferGeometry(); I.index = geo.index; for (const k in geo.attributes) I.setAttribute(k, geo.attributes[k]); I.setAttribute('rig', new THREE.BufferAttribute(new Float32Array(g.n * 4).map((_, i) => rig[i] || 0), 4)); return I }
export const start = seed => { const g = new Geo(new Rng(seed)); g.solid = false; g.dirt = 20; return g }
function winged(body, wing, size) {
  const g = start(41), rig = []; g.set(M.FUR, body, o).blob(0, 0, 0, .0035 * size, .003 * size, .011 * size, 6, .1); const n = g.n
  for (const s of [-1, 1]) { g.set(M.FABRIC, wing, o); g.leaf([s * .002, .002, .003 * size], [s, .1, .35], .026 * size, .021 * size, 0, 2, 0); g.leaf([s * .002, .001, -.003 * size], [s, .05, -.55], .02 * size, .018 * size, 0, 2, 0) }
  for (let i = n; i < g.n; i++) rig[i * 4 + 1] = Math.abs(g.pos[i * 3]) * .95; return inst(g, rig)
}
function beetle() {
  const g = start(43), rig = []; g.set(M.CERAMIC, [.16, .085, .05], o).blob(0, .007, -.004, .009, .006, .015, 9, .03).set(M.CERAMIC, [.09, .05, .035], o).blob(0, .006, .012, .006, .004, .005, 7, .03); g.set(M.STEEL, [.4, .3, .22], o); for (const s of [-1, 1]) g.cyl([s * .002, .008, .015], [s * .012, .012, .034], .0006, .0003, 3, false)
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const n = g.n; g.tube([[s * .006, .006, .008 - i * .008], [s * .014, .009, .012 - i * .012], [s * .019, 0, .015 - i * .016]], .0008, 3); for (let k = n; k < g.n; k++) { rig[k * 4] = Math.max(0, Math.abs(g.pos[k * 3]) - .006) * .4; rig[k * 4 + 2] = (i % 2 ? 0 : Math.PI) + (s > 0 ? Math.PI : 0) } }
  return inst(g, rig)
}
function roach() { // flat, amber, and mostly feelers
  const g = start(44), rig = []; g.set(M.CERAMIC, [.42, .17, .06], o).blob(0, .007, -.005, .0095, .005, .021, 10, .02).set(M.CERAMIC, [.24, .1, .045], o).blob(0, .0085, .012, .0088, .0045, .008, 8, .02); g.set(M.STEEL, [.5, .28, .15], o); for (const s of [-1, 1]) g.tube([[s * .002, .008, .02], [s * .012, .014, .038], [s * .028, .01, .06]], .0004, 3)
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const n = g.n; g.tube([[s * .006, .006, .01 - i * .009], [s * .017, .01, .017 - i * .018], [s * .025, 0, .021 - i * .026]], .0009, 3); for (let k = n; k < g.n; k++) { rig[k * 4] = Math.max(0, Math.abs(g.pos[k * 3]) - .006) * .45; rig[k * 4 + 2] = (i % 2 ? 0 : Math.PI) + (s > 0 ? Math.PI : 0) } }
  return inst(g, rig)
}
function spider(z, thread) { // about 22 cm across the legs at z = 1
  const g = start(45), rig = []; g.set(M.FUR, [1.5, 1.05, .7], o).blob(0, .034 * z, -.034 * z, .02 * z, .018 * z, .028 * z, 12, .05).set(M.FUR, [1.2, .8, .55], o).blob(0, .028 * z, .008 * z, .014 * z, .01 * z, .017 * z, 9, .04); g.set(M.STEEL, [.1, .1, .1], o); for (let i = 0; i < 6; i++) g.blob((i % 3 - 1) * .005 * z, (.034 + (i > 2) * .004) * z, .022 * z, .0018 * z, .0018 * z, .0018 * z, 5, 0); for (const s of [-1, 1]) g.set(M.FUR, [.2, .12, .09], o).cyl([s * .004 * z, .026 * z, .022 * z], [s * .005 * z, .014 * z, .031 * z], .0032 * z, .001 * z, 5)
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = -.95 + i * .62, c = Math.cos(a), e = -Math.sin(a), L = (i === 1 || i === 2 ? .1 : .118) * z, n = g.n; g.set(M.FUR, [1.25, .85, .55], o).tube([[s * .01 * z, .028 * z, (.012 - i * .007) * z], [s * c * L * .5, .06 * z, e * L * .5], [s * c * L * .86, .026 * z, e * L * .86], [s * c * L * 1.05, 0, e * L * 1.05]], t => .0055 * z * (1.15 - t * .8), 5); for (let k = n; k < g.n; k++) { const q = Math.hypot(g.pos[k * 3], g.pos[k * 3 + 2]) / z; rig[k * 4] = Math.max(0, q - .02) * .3 * z; rig[k * 4 + 2] = ((i + (s > 0)) % 2) * Math.PI } }
  if (thread) g.set(M.PAPER, [1.2, 1.2, 1.2], o).cyl([0, .034 * z, -.05 * z], [0, 2.7, -.05 * z], .0007, .0007, 3, false); return inst(g, rig)
}
function firefly() { const g = start(47); g.set(M.GLOW, [.75, 1.1, .16], { ...o, ex: 1 }).blob(0, 0, 0, .006, .006, .006, 6, 0); return inst(g, []) }

export class Insects {
  constructor(R, w, pl, audio) {
    Object.assign(this, { R, w, pl, audio }); const k = [.5, 1, 1.4][R.t.q] ?? 1, H = (n, g, still) => new Herd(R, 'i', Math.round(n * k), g, POSE, still)
    this.moths = H(24, winged([.8, .7, .55], [.95, .82, .6], 1)); this.flies = H(14, winged([.2, .15, .12], [.25, .75, 1.5], 1.5)); this.beetles = H(36, beetle()); this.roaches = H(44, roach()); this.spiders = H(5, spider(1)); this.hang = H(12, spider(.34, true), .05); this.glow = H(44, firefly()); this.t = 0; this.song = 3; this.hush = 0; this.id = 0; this.buf = []; this.crawlers = new Crawlers(this)
    w.listeners.push((e, d) => { if (e === 'unload') for (const h of this.all()) h.list = h.list.filter(a => a.room !== d) })
  }
  all() { return [this.moths, this.flies, this.beetles, this.roaches, this.spiders, this.hang, this.glow] }
  add(h, room, p, more) { if (h.list.length < h.max) h.list.push({ room, p: [...p], c: [...p], yaw: Math.random() * TAU, ph: Math.random() * TAU, v: .5, s: .8 + Math.random() * .5, id: 0, n: this.id++ % 97, r: Math.random() * TAU, t: 0, ...more }) }
  spot(d, y) { const [x, , z] = d.org, m = .5; return [x + m + Math.random() * (d.size[0] - 2 * m), d.org[1] + y, z + m + Math.random() * (d.size[2] - 2 * m)] }
  dist(p) { const P = this.pl.p; return Math.hypot(P[0] - p[0], P[2] - p[2]) }
  // A place on a wall, found by looking for one.
  wall(h, d, more) {
    const e = this.spot(d, .5 + Math.random() * 1.7), k = Math.random() * 4 | 0, dir = [[-1, 0, 0], [1, 0, 0], [0, 0, -1], [0, 0, 1]][k], [t, n] = this.w.ray(e, dir, 3); if (!n || t < .15 ) return; const p = e.map((v, i) => v + dir[i] * (t - .036)); const ax = k < 2 ? 0 : 2, gap = k % 2 ? d.org[ax] + d.size[ax] - p[ax] : p[ax] - d.org[ax]; if (Math.abs(gap - .036 - d.T) > .05 || this.dist(p) < 2 || !this.flat(p, k)) return; // bare wall, not the front of a shelf
    this.add(h, d, p, { v: 0, id: k + 1, t: 2 + Math.random() * 8, st: 'sit', ...more })
  }
  flat(p, k) { const s = k % 2 ? -1 : 1, x = k < 2 ? s : 0, z = k < 2 ? 0 : s, [t, n] = this.w.ray([p[0] + x * .3, p[1], p[2] + z * .3], [-x, 0, -z], .6); return n && Math.abs(t - .336) < .03 }
  crawl(h, dt, noise, beam, far, { walk, run, stay, shy }) { // light or a footstep, and they go: along the floor to a wall, along a wall upwards
    const P = this.pl.p, T = this.R.time; h.list = h.list.filter(a => {
      a.c = a.p; if (far(a)) return false; a.t -= dt; const d = Math.hypot(this.dist(a.p), a.id ? a.p[1] - P[1] - 1.2 : 0), O = a.room.org, S = a.room.size
      if (a.st !== 'run' && (d < Math.max(shy, noise * 1.5) || beam && d < 7 && Math.random() < dt * (stay ? .9 : 5) && beam(a.p))) {
        a.st = 'run'; a.t = stay ? .5 + Math.random() * .9 : 4; if (a.id) a.dir = Math.PI / 2 + Math.random() * 1.8 - .9; else { const e = [a.p[0] - O[0], O[0] + S[0] - a.p[0], a.p[2] - O[2], O[2] + S[2] - a.p[2]], k = e.indexOf(Math.min(...e)), away = Math.atan2(a.p[0] - P[0], a.p[2] - P[2]); a.dir = (d < 1.2 ? away : [-Math.PI / 2, Math.PI / 2, Math.PI, 0][k]) + Math.random() * .8 - .4 } if (stay && d < 5) this.audio.patter(a.p)
      }
      if (a.st === 'sit') { a.v = 0; if (a.t < 0) { a.st = 'walk'; a.t = 1 + Math.random() * 3; a.dir = Math.random() * TAU } return true }
      if (a.t < 0) { if (a.st === 'run' && !stay) return false; a.st = 'sit'; a.t = Math.random() * (stay ? 25 : 6); return true }
      const sp = a.st === 'run' ? run : walk; a.v = .5; a.ph += dt * (a.st === 'run' ? 70 : 16) * (stay ? .55 : 1); const e = a.dir + Math.sin(T * 6 + a.n) * .3 - a.yaw; a.yaw += Math.atan2(Math.sin(e), Math.cos(e)) * Math.min(1, dt * 12); const c = Math.cos(a.yaw) * sp * dt, s = Math.sin(a.yaw) * sp * dt
      let q, ok; if (a.id) { const g = a.id % 2 ? 1 : -1, x = a.id < 3 ? g : 0, z = a.id < 3 ? 0 : g; q = [a.p[0] + z * c, a.p[1] + s, a.p[2] - x * c]; ok = q[1] > O[1] + .2 && q[1] < O[1] + 2.75 && this.flat(q, a.id - 1) } else { q = [a.p[0] + s, a.p[1], a.p[2] + c]; ok = q[0] > O[0] && q[2] > O[2] && q[0] < O[0] + S[0] && q[2] < O[2] + S[2] && !this.w.solid(q, stay ? .08 : .025, q[1] + .02, q[1] + .1, this.buf, a.room.room).length }
      if (!ok) { if (a.st === 'run' && !stay) return false; a.dir += 2; if (stay) a.t -= .1; return true } a.p = q; return true // gone under the panelling
    })
  }
  spawn() {
    const P = this.pl.p, near = [...this.w.rooms.values()].filter(d => d.org[1] - 1 < P[1] && d.org[1] + d.size[1] > P[1] && this.dist([Math.max(d.org[0], Math.min(P[0], d.org[0] + d.size[0])), 0, Math.max(d.org[2], Math.min(P[2], d.org[2] + d.size[2]))]) < 14); if (!near.length) return
    const front = near.filter(d => this.w.visible.has(d.id)), pick = front.length && Math.random() < .6 ? front : near, d = pick[Math.random() * pick.length | 0], count = h => h.list.reduce((n, a) => n + (a.room === d), 0), area = d.size[0] * d.size[2] / 16
    const lamps = d.lampsW.filter(l => l.s > 0 && l.r >= 4 && this.dist(l.p) < 16 && !this.moths.list.some(a => a.l === l)); if (lamps.length && count(this.moths) < 9 && Math.random() < { kept: .2, worn: .5, green: .9, foul: .5 }[d.cond]) { const l = lamps[Math.random() * lamps.length | 0]; for (let i = 1 + Math.random() * 3 | 0; i--;) this.add(this.moths, d, l.p, { l }) }
    if (d.room.type !== 'ladder' && d.room.type !== 'drift') {
      const crowd = (h, per, many) => { if (count(h) >= area * per) return; const c = this.spot(d, .002); for (let i = 1 + Math.random() * many | 0; i--;) { const p = [c[0] + Math.random() * .5 - .25, c[1], c[2] + Math.random() * .5 - .25]; if (this.dist(p) > 2.5 && !this.w.solid(p, .06, p[1] + .02, p[1] + .1, this.buf, d.room).length) this.add(h, d, p, { v: 0, s: 1 + Math.random() * .5, t: Math.random() * 5, st: 'sit' }) } }, C = d.cond
      crowd(this.beetles, { kept: 0, worn: .5, green: 1.6, foul: 1 }[C], 4); const many = area * { kept: 0, worn: 1.2, green: .7, foul: 3.5 }[C] * (['galley', 'kitchen', 'mess', 'diner', 'washroom', 'shower', 'storage'].includes(d.room.type) ? 2 : 1); for (let i = 4; i-- && count(this.roaches) < many;) this.crawlers.put(this.roaches, d)
      if (Math.random() < { kept: 0, worn: .05, green: .12, foul: .2 }[C] && !count(this.spiders)) this.wall(this.spiders, d, { s: .6 + Math.random() * .75 })
      if (d.room.h === 1 && Math.random() < { kept: .02, worn: .25, green: .5, foul: .5 }[C] && count(this.hang) < Math.min(4, area)) { const p = this.spot(d, 0); if (this.dist(p) > 2 && !this.w.solid(p, .25, p[1] + 1.2, p[1] + 2.4, this.buf, d.room).length) this.add(this.hang, d, p, { len: 1.35 + Math.random() * .9, y: 2.6, s: .6 + Math.random() * .6, v: .1 }) }
    }
    if (d.cond === 'green') { const night = d.dim ??= !d.lampsW.some(l => l.s > 0 && l.r >= 4); if (count(this.glow) < area * (night ? 5 : 2)) for (let i = 0; i < 3; i++) this.add(this.glow, d, this.spot(d, .4 + Math.random() * 1.7)); if (!night && count(this.flies) < area * .8) this.add(this.flies, d, this.spot(d, .7 + Math.random())) }
  }
  update(dt, noise, beam, lampOn, danger) {
    const P = this.pl.p, T = this.R.time; if ((this.t -= dt) < 0) { this.t = .25; this.spawn() }
    const far = a => this.dist(a.c) > 22 || Math.abs(P[1] - a.room.org[1]) > a.room.size[1] + 1, d0 = this.pl.dir(), eye = [P[0] + d0[0] * 1.3, P[1] + this.pl.h + d0[1] * 1.3, P[2] + d0[2] * 1.3]
    const fly = (a, to, speed) => { let q = 0; for (let i = 0; i < 3; i++) { const v = to[i] - a.p[i]; q += v * v } q = Math.sqrt(q); const k = Math.min(1, speed * dt / (q || 1)); for (let i = 0; i < 3; i++) a.p[i] += (to[i] - a.p[i]) * k; if (q > .01) { const e = Math.atan2(to[0] - a.p[0], to[2] - a.p[2]) - a.yaw; a.yaw += Math.atan2(Math.sin(e), Math.cos(e)) * Math.min(1, dt * 9) } }
    this.moths.list = this.moths.list.filter(a => { // round the lamp, or round yours if you come close
      if (far(a)) return false; a.ph += dt * 62; a.r += dt * (2.2 + a.n % 5 * .5); const mine = lampOn && a.n % 3 === 0 && Math.hypot(a.p[0] - eye[0], a.p[1] - eye[1], a.p[2] - eye[2]) < 3.2; if (!mine && a.l.s <= 0) return false
      const c = mine ? eye : a.l.p, r = (.14 + .3 * Math.abs(Math.sin(T * .9 + a.n))) * (mine ? .8 : 1); fly(a, [c[0] + Math.cos(a.r) * r, c[1] - .08 + Math.sin(a.r * 2.3 + a.n) * (mine ? .25 : .1), c[2] + Math.sin(a.r) * r], 1.7); return true
    })
    this.flies.list = this.flies.list.filter(a => { // butterflies wander, and rest with slow wings
      if (far(a)) return false; a.t -= dt; if (a.t < 0) { a.t = 1.5 + Math.random() * 4; a.rest = Math.random() < .3; a.c = this.spot(a.room, .6 + Math.random() * 1.2) } a.ph += dt * (a.rest ? 2.5 : 21); if (!a.rest) fly(a, [a.c[0], a.c[1] + Math.sin(T * 5 + a.n) * .25, a.c[2]], .75); return true
    })
    this.glow.list = this.glow.list.filter(a => { if (far(a)) return false; const b = Math.sin(T * .8 + a.n * 1.7); a.s = .15 + 1.1 * Math.max(0, b) ** 2; a.p[0] = a.c[0] + Math.sin(T * .31 + a.n) * .5; a.p[1] = a.c[1] + Math.sin(T * .47 + a.n * 2) * .22; a.p[2] = a.c[2] + Math.cos(T * .27 + a.n * 3) * .5; return true })
    this.crawl(this.beetles, dt, noise, beam, far, { walk: .07, run: .6, shy: 0 }); this.crawlers.update(this.roaches, dt, noise, beam, far); this.crawl(this.spiders, dt, noise * .7, beam, far, { walk: .12, run: 1.5, shy: .7, stay: true })
    this.hang.list = this.hang.list.filter(a => { // lets itself down, and hauls up when you get close
      if (far(a)) return false; const up = this.dist(a.c) < 1.1, to = up ? 2.7 : a.len + Math.sin(T * .13 + a.n) * .3, k = Math.max(-dt * .25, Math.min(dt * 1.1, to - a.y)); a.y += k; a.v = Math.abs(k) > dt * .1 ? .5 : .06; a.ph += dt * (Math.abs(k) > dt * .1 ? 24 : 2); a.yaw += Math.sin(T * .4 + a.n) * dt * .5; const w = (2.9 - a.y) * .012; a.p = [a.c[0] + Math.sin(T * 1.1 + a.n) * w, a.room.org[1] + a.y, a.c[2] + Math.cos(T * .9 + a.n) * w]; return true
    })
    this.hush = danger > 0 ? 9 : noise > 1.2 ? Math.max(this.hush, 4) : this.hush - dt; if ((this.song -= dt) < 0) { this.song = .5 + Math.random() * 1.6; if (this.hush < 0) { const L = this.glow.list, a = L[Math.random() * L.length | 0]; if (a && this.dist(a.p) > 2) this.audio.cricket(a.p, a.n) } }
    for (const l of this.all()) l.sync(this.R.O)
  }
}
