// What happens where a bullet or the bar arrives. The first thing really drawn on the way decides: metal throws sparks and keeps a hole with a bright lip, tile and plaster burst and
// dust, wood splinters, cloth only gets a hole, soil jumps, water splashes, and glass has its own place (panes.js, and shards below). Marks stay as long as the room is loaded.
import * as THREE from 'three/webgpu'
import { M } from '../ship/geo.js'
import { scarMat, flyMat } from '../render/scar.js'
import { touch } from './crawl.js'
const IRON = 0, STONE = 1, WOOD = 2, SOFT = 3, SOIL = 4, WET = 5, GLASS = 6
export const stuff = l => l <= M.GRATE || l === M.SIGN ? IRON : l === M.TILE || l === M.CERAMIC || l === M.EYE || l === M.WALLPAPER ? STONE : l === M.TIMBER || l === M.BARK ? WOOD : l === M.MOSS || l === M.DIRT || l === M.LEAF ? SOIL : l === M.WATER ? WET : l === M.LAMP || l === M.GLOW || l === M.SCREEN ? GLASS : SOFT
const HOLE = [.04, .06, .055, .024, .06], BLOW = [.075, .075, .085, 0, .07], DUST = [[.42, .4, .38], [.8, .77, .7], [.62, .5, .36], [.5, .48, .45], [.3, .24, .16]], r = () => Math.random() * 2 - 1
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l) }, at = (p, v, t) => p.map((q, i) => q + v[i] * t)
class Quads { // a handful of loose squares in one mesh
  constructor(R, mat, max, order) {
    this.max = max; const g = this.g = new THREE.BufferGeometry(), N = max * 4, I = new Uint16Array(max * 6); for (let i = 0; i < max; i++) I.set([0, 1, 2, 0, 2, 3].map(k => i * 4 + k), i * 6)
    for (const [n, k] of [['position', 3], ['normal', 3], ['uv', 2], ['aux', 4], ['tone', 3]]) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(N * k), k).setUsage(THREE.DynamicDrawUsage)); g.setIndex(new THREE.BufferAttribute(I, 1)); for (let i = 0; i < N; i++) g.attributes.uv.array.set([[-1, -1], [1, -1], [1, 1], [-1, 1]][i & 3], i * 2)
    this.mesh = new THREE.Mesh(g, mat); this.mesh.layers.set(1); this.mesh.renderOrder = order; this.mesh.frustumCulled = false; this.mesh.visible = false; R.scene.add(this.mesh)
  }
  put(i, p, u, v, n, a, c) { const A = this.g.attributes; for (let k = 0; k < 4; k++) { const s = k === 1 || k === 2 ? 1 : -1, t = k > 1 ? 1 : -1, j = i * 4 + k; for (let q = 0; q < 3; q++) { A.position.array[j * 3 + q] = p[q] + u[q] * s + v[q] * t; A.normal.array[j * 3 + q] = n[q]; A.tone.array[j * 3 + q] = c[q] } A.aux.array.set(a, j * 4) } }
  done(n) { this.mesh.visible = n > 0; this.g.setDrawRange(0, n * 6); if (n) for (const k of ['position', 'normal', 'aux', 'tone']) { const a = this.g.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, n * 4 * a.itemSize); a.needsUpdate = true } }
}
export class Impacts {
  constructor(game) {
    this.g = game; this.w = game.w; const R = this.R = game.R, low = R.t.low; this.scars = new Quads(R, scarMat(R), low ? 60 : 110, 4); this.air = new Quads(R, flyMat(R), low ? 70 : 150, 8); this.L = []; this.fly = []; this.ray = new THREE.Raycaster(); this.base = [0, 0]
    this.warm = 8; for (const q of [this.scars, this.air]) q.done(1) // one square without size: the shaders are made behind the loading screen, or the first shot leaves nothing
    this.w.listeners.push((e, d) => { if (e !== 'load') { this.L = this.L.filter(q => q.d !== d); this.dirty = true } })
  }
  // What is drawn first along a line: { p, n: which way it faces, l: material, t, c: its tint, on: the door or loose piece it belongs to, d: the room }
  find(e, v, max) {
    let best = null, t = max; const O = this.R.O, rooms = new Set([...this.w.collidersNear(e), ...[...this.w.visible].map(id => this.w.rooms.get(id))]); for (const d of rooms) { if (!d?.mesh) continue; const h = touch(d, [e[0] - d.org[0], e[1] - d.org[1], e[2] - d.org[2]], v, t, true); if (h) { t = h[0]; const g = d.mesh.geometry; best = { t, n: h[1], l: h[2], d, g, i: g.index.array[h[3]] } } }
    const L = []; for (const a of this.g.parts.live.values()) if (a.m.visible) L.push([a.m, a.d]); for (const o of this.w.doors.values()) if (o.mesh?.visible && o.kind !== 'pane') L.push([o.mesh, this.w.rooms.get(o.ra?.id) || this.w.rooms.get(o.rb?.id)])
    for (const d of rooms) for (const m of d?.papers || []) if (d.mesh.visible) L.push([m, d, M.PAPER])
    this.ray.set(new THREE.Vector3(e[0] - O[0], e[1], e[2] - O[2]), new THREE.Vector3(...v)); this.ray.near = 0; this.ray.far = t; for (const [m, d, l] of L) { m.updateMatrixWorld(); const h = this.ray.intersectObject(m, false)[0]; if (h && h.distance < t) { t = h.distance; const n = h.face.normal.clone().transformDirection(m.matrixWorld); best = { t, n: [n.x, n.y, n.z], l: l ?? Math.round(m.geometry.attributes.mat.array[h.face.a * 4]), d, g: m.geometry, i: h.face.a, on: l ? null : m, sheet: l } } }
    if (!best) return null; if (dot(best.n, v) > 0) best.n = best.n.map(q => -q); best.p = at(e, v, t); const C = best.g.attributes.color.array; best.c = [0, 1, 2].map(k => C[best.i * 4 + k] / 63.75); best.k = stuff(best.l); return best
  }
  // bar: a blow and no bullet. Hands back the kind of stuff
  arrive(e, v, h, bar) {
    const tube = h.d && !h.on && !h.sheet && h.k < 2 && this.g.steam.tube(h.d, h.p), into = tube && !bar && this.g.steam.pierce(h.d, tube, h.p, h.n, v, this.g.arms.cur); if (tube) { h.k = IRON; h.solid = 1; if (bar) this.g.react.knock(h.d, tube, h.p) } // painted pipes are iron too
    const { k, p, n } = h, A = this.g.audio, d = this.w.rooms.get(this.w.cur?.id), out = unit(at(n, at(v, n, -2 * dot(v, n)), .55)), q = at(p, n, .02), P = this.g.parts, far = h.t > 14
    if (k === IRON) { this.sparks(q, out, bar ? 7 : 16, bar ? .6 : 1); if (!bar) this.dust(p, n, 1, k, .5) } else if (k === STONE) { this.dust(p, n, bar ? 2 : 4, k, bar ? .5 : 1); if (d) P.burst('pale', d, q, n, bar ? 2 : 5, .03) } else if (k === WOOD) { this.dust(p, n, bar ? 1 : 2, k, .6); if (d) P.burst('sliver', d, q, n, bar ? 3 : 7, .03) } else if (k === SOIL) { this.dust(p, n, 2, k, .7); if (d) P.burst('clod', d, q, n, bar ? 3 : 7, .04) } else if (k === SOFT) this.dust(p, n, 1, k, .5)
    if (!bar) { if (k === IRON) A.ping(p); else if (k === STONE) { A.noise(p, .55, .09, 1500, .6, 'bandpass', .7, .001, 500); A.noise(p, .16, .3, 3800, .7, 'highpass', .4, .05) } else if (k === WOOD) { A.noise(p, .6, .05, 900, .8, 'bandpass', .5, .001, 380); A.tone(p, .3, .08, 190, 90, 'triangle', .4, .001) } else if (k === WET) { A.noise(p, .5, .25, 900, .7, 'bandpass', .6, .003, 2400) } else if (k === GLASS) A.clang(p, 4, .8); else A.thud(p) }
    if (k === WET) { if (d) P.burst('drop', d, p, [0, 1.6, 0], 9, .03); return k } if (k === GLASS || far && this.R.t.low > 1 || h.d?.room.type === 'tram') return k; const s = (bar ? BLOW : HOLE)[k]; if (s) this.mark(h, bar && k === IRON ? 5 : h.tank && !h.tank.in ? 7 : k, Math.min(s * (tube && !into && !bar ? .6 : 1) * (.85 + Math.random() * .3), tube ? tube.r * .8 : 9), v); return k
  }
  // Where a line that goes in at h comes out again: the nearest drawn face on the far side. null: nothing thin
  exit(h, v) { for (const Z of [.03, .07, .15, .3, .5, .72]) { const b = this.find(at(h.p, v, Z), v.map(q => -q), Z - .002); if (b && b.t < Z - .0015) return { ...b, n: dot(b.n, v) < 0 ? b.n.map(q => -q) : b.n, thick: Z - b.t } } return null }
  leave(h, x, v) { // out on the other side: the hole is bigger there and most of the dirt flies on with the bullet
    const { p, n, k } = x, P = this.g.parts, d = x.d; if (k === WOOD) { this.dust(p, n, 2, k, .7); if (d) P.burst('sliver', d, at(p, n, .02), at(v, [0, .2, 0], 1), 7, .03) } else if (k === STONE) { this.dust(p, n, 2, k, .8); if (d) P.burst('pale', d, at(p, n, .02), v, 3, .03) } else if (k === IRON) this.sparks(at(p, n, .02), v, 5, .8); else this.dust(p, n, 1, k, .5); if (k < 5) this.mark(x, k, (HOLE[k] || .03) * 1.35, v)
  }
  flame(p, v, s, T) { if (this.fly.length < this.air.max) this.fly.push({ k: 4, p: [...p], u: v, t: 0, T, id: Math.random(), s, g: s * 1.6 }) }
  run(p, v, T, c, s, a) { if (this.fly.length < this.air.max) this.fly.push({ k: 3, p, u: v, t: 0, T, id: Math.random(), s, c, a }) } // a bit of something that runs out of a hole
  soot(h, s) { if (h && !h.on && h.k < 3) this.mark(h, 6, s, [0, 0, 0]) }
  puff(p, n, c, m, s) { for (let i = 0; i < m && this.fly.length < this.air.max; i++) this.fly.push({ k: 1, p: at(p, n, .04), u: n.map(q => q * (.2 + Math.random() * .5) * s + r() * .2), t: 0, T: 1.4 + Math.random() * 1.6, id: Math.random(), s: (.06 + Math.random() * .06) * s, g: .5 * s, c, a: .4 }) }
  mark(h, kind, s, v) { // lies flat on what was hit, a little in front of it. Near an edge it is drawn smaller, or it would hang over
    const { p, n } = h; let u = Math.abs(n[1]) > .9 ? unit(cross(n, [Math.random() + .1, 0, r()])) : unit(cross([0, 1, 0], n)), w = cross(n, u); if (kind === 5 || kind === 1 || kind === 0) { const a = kind === 5 ? .5 + r() * .4 : Math.random() * 6.3, c = Math.cos(a), q = Math.sin(a); [u, w] = [u.map((x, i) => x * c + w[i] * q), w.map((x, i) => x * c - u[i] * q)] } const flat = kind === 5 ? .55 : 1
    if (h.d && !h.on && !h.sheet) for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const o = at(at(at(p, u, s * a * .7), w, s * b * .7 * flat), n, .03), t = touch(h.d, o.map((x, i) => x - h.d.org[i]), n.map(x => -x), .06, true); if (!t || Math.abs(t[0] - .03) > .006) { s *= .5; break } }
    const q = { p, n, u: u.map(x => x * s), w: w.map(x => x * s * flat), kind, id: Math.random(), c: h.c, d: h.d, on: h.on }; if (h.on) { const m = h.on.matrixWorld.clone().invert(), O = this.R.O, V = new THREE.Vector3(p[0] - O[0], p[1], p[2] - O[2]).applyMatrix4(m); q.lp = V; for (const k of ['n', 'u', 'w']) q['l' + k] = new THREE.Vector3(...q[k]).applyMatrix4(new THREE.Matrix4().extractRotation(m)) }
    if (this.L.length >= this.scars.max) this.L.shift(); this.L.push(q); this.dirty = true
  }
  sparks(p, v, n, pow = 1) { // white hot, thrown off the metal, cooling as they fall, and some of them bounce
    for (let i = 0; i < n && this.fly.length < this.air.max; i++) { const s = (1.2 + Math.random() ** 2 * 7) * pow, d = unit([v[0] + r() * .75, v[1] + r() * .75 + .15, v[2] + r() * .75]); this.fly.push({ k: 0, p: [...p], u: d.map(q => q * s), t: 0, T: .12 + Math.random() ** 2 * .75, id: Math.random(), s: .7 + Math.random() * .8, floor: undefined }) }
  }
  dust(p, n, c, k, s) { for (let i = 0; i < c && this.fly.length < this.air.max; i++) this.fly.push({ k: 1, p: at(p, n, .03 + i * .03 * s), u: n.map(q => q * (.15 + Math.random() * .7) * s + r() * .16), t: 0, T: (.6 + Math.random() * .9) * (.6 + s * .4), id: Math.random(), s: (.05 + Math.random() * .05) * s, g: .3 * s, c: DUST[k], a: k === SOFT ? .25 : k === IRON ? .16 : .42 }) }
  muzzle(p, d, s) { this.fly.push({ k: 2, p: at(p, d, .05 * s), u: [0, 0, 0], t: 0, T: .045, id: Math.random(), s: .13 * s }, { k: 2, p: at(p, d, .16 * s), u: [0, 0, 0], t: 0, T: .035, id: Math.random(), s: .085 * s }); if (this.fly.length < this.air.max - 2) this.fly.push({ k: 1, p: at(p, d, .06), u: at(d.map(v => v * .8), [0, .22, 0], 1), t: 0, T: .9 + Math.random() * .5, id: Math.random(), s: .02, g: .22, c: [.62, .62, .62], a: .13 }) }
  update(dt) {
    if (this.warm > 0) { this.warm--; return }
    const O = this.R.O, F = this.fly, c = this.R.camera; for (const a of F) { a.t += dt; if (a.k === 3) { a.u[1] -= 9.8 * dt; a.p = at(a.p, a.u, dt) } else if (a.k === 0) { a.u[1] -= 9.8 * dt; const f = Math.exp(-dt * 1.6); a.u = a.u.map(v => v * f); a.p = at(a.p, a.u, dt); if (a.floor === undefined) { const [t] = this.w.ray(a.p, [0, -1, 0], 5); a.floor = t < 4.9 ? a.p[1] - t : -1e9 } if (a.p[1] < a.floor + .004) { a.p[1] = a.floor + .004; a.u = [a.u[0] * .6, Math.abs(a.u[1]) * .35, a.u[2] * .6] } } else if (a.k === 1) { const f = Math.exp(-dt * 3.2); a.u = a.u.map(v => v * f); a.u[1] += (a.c === DUST[1] ? -.05 : .06) * dt; a.p = at(a.p, a.u, dt) } else { a.p = at(a.p, a.u, dt); if (a.g) a.s += a.g * dt } }
    if (F.length) this.fly = F.filter(a => a.t < a.T); const n = this.fly.length; if (n || this.air.mesh.visible) {
      const X = new THREE.Vector3(1, 0, 0).applyQuaternion(c.quaternion).toArray(), Y = new THREE.Vector3(0, 1, 0).applyQuaternion(c.quaternion).toArray(), e = [c.position.x, c.position.y, c.position.z]
      this.fly.slice(0, this.air.max).forEach((a, i) => { const p = [a.p[0] - O[0], a.p[1], a.p[2] - O[2]], k = a.t / a.T; if (a.k === 0) { const V = unit(a.u), to = at(e, p, -1), D = Math.hypot(...to), L = Math.max(.004, Math.min(.16, Math.hypot(...a.u) * .016)), W = unit(cross(V, to)), h = (1 - k) ** 1.3, w = Math.max(.0013, D * (this.R.t.low > 1 ? .004 : this.R.t.low ? .0024 : .0017)) * a.s; this.air.put(i, at(p, V, -L), V.map(v => v * L), W.map(v => v * w), Y, [0, a.id, 1, 0], [24 * h + .9, 15 * h ** 1.6 + .12, 8 * h ** 3]) } else if (a.k === 3) { const V = unit(a.u), to = at(e, p, -1), D = Math.hypot(...to), L = Math.max(.03, Math.hypot(...a.u) * .03), W = unit(cross(V, to)), w = Math.max(a.s, D * .0022); this.air.put(i, p, V.map(v => v * L), W.map(v => v * w), Y, [1, a.id, a.a, 0], a.c) } else { const s = a.k === 1 ? a.s + a.g * (1 - Math.exp(-a.t * 2.6)) : a.s * (.8 + .4 * k), t = a.id * 6.3, C = Math.cos(t) * s, S = Math.sin(t) * s; this.air.put(i, p, X.map((v, j) => v * C + Y[j] * S), Y.map((v, j) => v * C - X[j] * S), Y, [a.k, a.id, a.k === 1 ? a.a * Math.min(1, a.t * 14) * (1 - k) ** 1.4 : a.k === 4 ? (1 - k) ** .7 : 1, k], a.c || [1, 1, 1]) } }); this.air.done(Math.min(n, this.air.max))
    }
    let turn = false; if (!this.L.length && this.scars.mesh.visible) this.dirty = true; for (const q of this.L) if (q.on) { const m = q.on.matrixWorld.elements, s = m[12] * 7 + m[13] * 3 + m[14] + m[0] * 5 + m[8] + (q.on.visible ? 50 : 0) + O[0] + O[2]; if (s !== q.sum) { q.sum = s; turn = true } }
    if (this.dirty || turn) { this.dirty = false; this.base = [O[0], O[2]]; let n = 0; const q3 = (v, m) => v.clone().transformDirection(m).multiplyScalar(v.length()).toArray(); for (const q of this.L) { let { p, n: N, u, w } = q; p = [p[0] - O[0], p[1], p[2] - O[2]]; if (q.on) { if (!q.on.visible || !q.on.parent) continue; const m = q.on.matrixWorld; p = q.lp.clone().applyMatrix4(m).toArray(); N = q3(q.ln, m); u = q3(q.lu, m); w = q3(q.lw, m) } this.scars.put(n++, at(p, N, .0016), u, w, N, [q.kind, q.id, 1, 0], q.c) } this.scars.done(n) }
    this.scars.mesh.position.set(this.base[0] - O[0], 0, this.base[1] - O[2])
  }
}
