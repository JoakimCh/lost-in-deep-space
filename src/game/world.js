// Streams rooms around the player, owns doors, colliders and visibility. There are no levels and no loading screens.
import * as THREE from 'three/webgpu'
import { SEED, OPT, CELL, DECK, SECT, SM, VOID_Z, HULL_Z, hash, hashf, Rng, flick, WIN, field } from '../ship/core.js'
import { roomAt, roomById, doorsOf, layout } from '../ship/layout.js'
import { holeSize, buildRoom } from '../ship/rooms.js'
import { Geo, M } from '../ship/geo.js'
import { floodAt, levelAt, DISTRICTS, districtOf, COND, conditionOf } from '../ship/plan.js'
import ShipWorker from '../ship/worker.js?worker&inline'

export function toGeometry(g) {
  const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(g.pos, 3)); b.setAttribute('normal', new THREE.BufferAttribute(g.nor, 4, true)); b.setAttribute('uv', new THREE.BufferAttribute(g.uv, 2))
  b.setAttribute('color', new THREE.BufferAttribute(g.col, 4, true)); b.setAttribute('mat', new THREE.BufferAttribute(g.mat, 4, true)); b.setIndex(new THREE.BufferAttribute(g.idx, 1)); b.computeBoundingSphere(); return b
}
// One quad of black water per room, with what floats on it. The quad comes first, so a drained room can draw only the litter.
function waterGeo(d) {
  const r = new Rng(hash(d.room.seed, 98)), g = new Geo(r), [W, , D] = d.size; g.solid = false; g.place(COND[d.cond]); g.set(M.WATER, [1, 1, 1], { rust: 0, grow: 0 }).quad([0, 0, D], [W, 0, D], [W, 0, 0], [0, 0, 0], [0, 1, 0], [0, D, W, D, W, 0, 0, 0])
  for (let i = Math.round(W * D * .22); i--;) { const e = r.chance(.65), x = e && r.chance(.5) ? r.pick([d.T + .25, W - d.T - .25]) + r.r(-.15, .15) : r.r(.8, W - .8), z = e ? r.pick([d.T + .25, D - d.T - .25]) + r.r(-.15, .15) : r.r(.8, D - .8), k = r.i(0, 6); g.push().move(x, 0, z).rotY(r.r(0, 6.3))
    if (k < 2) g.set(M.PAPER, [.9, .85, .7], { ex: r.i(0, 2), rust: 0 }).box(0, .002, 0, .21, .003, .29, .001); else if (k === 2) g.set(M.STEEL, [1.3, 1.1, .9], { rust: .8 }).cyl([-.055, .008, 0], [.055, .008, 0], .036, .036, 12); else if (k === 3) g.set(M.BARK, [1.6, 1.4, 1.1], { rust: 0 }).box(0, .006, 0, r.r(.3, .8), .035, .09, .006); else if (k === 4) g.set(M.CERAMIC, [.5, .8, .6], { rust: 0 }).cyl([-.09, .01, 0], [.06, .01, 0], .034, .034, 12).cyl([.06, .01, 0], [.12, .012, 0], .014, .012, 8); else for (let q = r.i(3, 7); q--;) { const a = r.r(0, 6.3), s = r.r(.03, .09); g.set(M.LEAF, [.4, .6, .2], { rust: r.f() }).leaf([r.r(-.2, .2), .004, r.r(-.2, .2)], [Math.cos(a), .02, Math.sin(a)], s * 2, s, 0, 2, 0) } g.pop() }
  return toGeometry(g.finish())
}
export const secOf = id => id.split(',').slice(0, 3).join()
export class World {
  constructor(R, save) {
    this.R = R; this.save = save; this.rooms = new Map(); this.pending = new Map(); this.doors = new Map(); this.cur = null; this.visible = new Set(); this.tick = 0; this.queue = []; this.inflight = 0; this.finished = []; this.lv = new Map(); this.hold = null // lv: water on its way to a new level
    this.group = new THREE.Group(); R.scene.add(this.group); this.listeners = []
    try { this.workers = Array.from({ length: Math.min(3, Math.max(1, (navigator.hardwareConcurrency || 4) - 2)) }, () => { const w = new ShipWorker(); w.postMessage({ seed: SEED, opt: { ...OPT } }); w.onmessage = e => { w.busy = false; this.receive(e.data) }; w.onerror = e => { console.warn('worker failed, generating inline', e.message); this.workers = null; this.pending.clear() }; return w }) } catch (e) { this.workers = null }
  }
  live(id) { return !!(this.save.lit?.[id.split(',').slice(0, 3).join()] || this.save.pads?.[id]) }
  relight(sec) { for (const [id, d] of this.rooms) if (id.startsWith(sec + ',') && !d.live) d.stale = true } // rebuilt one by one, swapped in place
  settled(sec) { return this.save.tide[sec] ?? levelAt(...sec.split(',').map(Number)) }
  depth(sec) { return this.lv.get(sec) ?? this.settled(sec) }
  level(d) { return d?.wet ? this.depth(secOf(d.id)) : 0 }
  joined(sec) { // sections that share their water through open watertight doors
    const all = new Set([sec]); for (const s of all) for (const d of layout(...s.split(',').map(Number)).doors) if (d.lock && this.save.doors[d.key] === 1) for (const c of [d.a, d.b]) { const q = [Math.floor(c[0] / 12), c[1], Math.floor(c[2] / 12)]; if (floodAt(...q)) all.add(q.join()) } return [...all]
  }
  pour(secs, to) { for (const s of secs) { if (!this.lv.has(s)) this.lv.set(s, this.depth(s)); this.save.tide[s] = to } } // the new level holds at once, the surface follows
  mix(sec) { const q = this.joined(sec), m = q.reduce((a, s) => a + this.settled(s), 0) / q.length, d = q.reduce((a, s) => Math.max(a, Math.abs(this.settled(s) - m)), 0); if (d > .01) this.pour(q, m); return d }
  float(d) { const l = this.level(d), O = this.R.O, on = l > .012; if (d.waterOn !== on) { d.waterOn = on; d.water.geometry.setDrawRange(on ? 0 : 6, Infinity) } d.water.position.set(d.org[0] - O[0], d.org[1] + Math.max(.012, l), d.org[2] - O[2]) }
  receive(d) { this.pending.delete(d.id); this.finished.push(d) }
  request(id) {
    if (this.rooms.has(id) && !this.rooms.get(id).stale || this.pending.has(id)) return
    if (!this.workers) { if (this.inline) return; this.inline = true; const o = buildRoom(roomById(id), this.R.t.density, this.live(id)); this.receive(o); return }
    const w = this.workers.find(w => !w.busy); if (!w) return; w.busy = true; this.pending.set(id, 1); w.postMessage([id, this.R.t.density, this.live(id)])
  }
  install(d) {
    const old = this.rooms.get(d.id); if (old) { if (!old.stale || !!d.live !== this.live(d.id)) return; this.remove(d.id) }
    const room = roomById(d.id), O = this.R.O, m = new THREE.Mesh(toGeometry(d.geo), this.R.mat); d.tris = d.geo.idx.length / 3; d.geo = null; m.position.set(d.org[0] - O[0], d.org[1] - O[1], d.org[2] - O[2]); m.matrixAutoUpdate = false; m.updateMatrix(); m.visible = false; this.group.add(m)
    const [W, , D] = d.size, x = d.org, pad = .5, ext = room.type === 'overlook' ? 3 : 0
    d.room = room; d.mesh = m; d.lo = [x[0] - pad, x[1] - (room.down ? DECK : .4), x[2] - pad - (room.open === 'z0' ? ext : 0)]; d.hi = [x[0] + W + pad, x[1] + room.h * DECK, x[2] + D + pad + (room.open === 'z1' ? ext : 0)]
    d.lampsW = d.lamps.map(l => ({ p: [l[0] + x[0], l[1] + x[1], l[2] + x[2]], c: [l[3], l[4], l[5]], s: l[6], r: l[7], lo: d.lo, hi: d.hi, i: 0 }))
    const wp = p => [p[0] + x[0], p[1] + x[1], p[2] + x[2]]; for (const u of d.uses) { u.w = wp(u.p); u.room = d } for (const u of d.items) { u.w = wp(u.p); u.room = d; u.key = d.id + ':' + u.n } d.holesW = d.holes.map(wp)
    if (d.wet) { d.water = new THREE.Mesh(waterGeo(d), this.R.mat); this.group.add(d.water); this.float(d) }
    this.rooms.set(d.id, d); this.R.light.writeRoom(d); for (const k of doorsOf(room)) this.addDoor(k); for (const f of this.listeners) f('load', d)
  }
  remove(id) { const d = this.rooms.get(id); if (!d) return; for (const f of this.listeners) f('unload', d); this.group.remove(d.mesh); d.mesh.geometry.dispose(); if (d.water) { this.group.remove(d.water); d.water.geometry.dispose() } this.rooms.delete(id); for (const k of doorsOf(d.room)) { const o = this.doors.get(k.key); if (o && !this.rooms.has(o.ra?.id) && !this.rooms.has(o.rb?.id)) { if (o.mesh) { this.group.remove(o.mesh); o.mesh.geometry.dispose() } this.doors.delete(k.key) } } }
  addDoor(k) {
    if (this.doors.has(k.key)) { this.stamp(this.doors.get(k.key)); return }
    const [w, h] = holeSize(k.kind), ax = k.a[0] !== k.b[0] ? 'x' : 'z', y = k.a[1] * DECK, p = ax === 'x' ? [Math.max(k.a[0], k.b[0]) * CELL, y, (k.a[2] + .5) * CELL] : [(k.a[0] + .5) * CELL, y, Math.max(k.a[2], k.b[2]) * CELL]
    const o = { ...k, w, h, ax, p, ra: roomAt(...k.a), rb: roomAt(...k.b), leaf: k.kind === 'door' || k.kind === 'gate' || k.kind === 'stuck' || k.kind === 'vent' || k.kind === 'dead', t: 1, target: 1 }
    if (o.leaf) {
      const hs = hash(...k.key.split(',').slice(0, 3).map(Number), ax === 'x' ? 1 : 2), s = this.save.doors[k.key]; o.t = o.target = k.kind === 'stuck' ? .52 : s !== undefined ? s : k.kind === 'dead' || k.lock ? 0 : hs % 100 < 22 ? 1 : 0; o.seed = hs
      const r = new Rng(hs), g = new Geo(r), rm = o.rb?.type === 'corridor' || !o.rb ? o.ra : o.rb, ds = DISTRICTS[districtOf(Math.floor((rm || o.rb).cx / SECT), y / DECK, Math.floor((rm || o.rb).cz / SECT))], tint = r.pick([ds.walls[0], ds.walls[1], ds.col.map(v => .15 + v * 2)]); g.place([o.ra, o.rb].filter(Boolean).map(q => COND[conditionOf(q)]).sort((a, b) => a.grime - b.grime)[0]); g.set(M.PANEL, tint, { rust: .85, grow: .6 })
      if (k.kind === 'vent') { // louvred cover on a rail
        for (const [a, b, c, d] of [[-w / 2, 0, w / 2, .09], [-w / 2, h - .09, w / 2, h], [-w / 2, .09, -w / 2 + .09, h - .09], [w / 2 - .09, .09, w / 2, h - .09]]) g.slab(a, b, -.035, c, d, .035, .01); g.set(M.STEEL, [.7, .7, .7], { rust: .8 }); for (let y = .13; y < h - .1; y += .085) { g.push().move(0, y, 0).rotX(.6); g.box(0, 0, 0, w - .18, .012, .085, .003); g.pop() } for (const z of [-1, 1]) g.tube([[w / 2 - .14, .5, z * .035], [w / 2 - .14, .5, z * .08], [w / 2 - .14, .66, z * .08], [w / 2 - .14, .66, z * .035]], .01, 6)
      } else for (let i = 0; i < 4; i++) g.slab(-w / 2, i * h / 4 + .004, -.05, w / 2, (i + 1) * h / 4 - .004, .05, .015); if (k.kind !== 'vent') g.set(M.STEEL, [.8, .8, .8], { rust: .8 }); if (k.kind !== 'vent') for (const z of [-1, 1]) { g.slab(-w / 2, 0, z * .055 - .01, -w / 2 + .1, h, z * .055 + .01, .006).slab(w / 2 - .1, 0, z * .055 - .01, w / 2, h, z * .055 + .01, .006); g.slab(-w * .3, h * .62, z * .06 - .012, w * .3, h * .8, z * .06 + .012, .01); g.tube([[w / 2 - .18, .9, z * .06], [w / 2 - .18, .92, z * .11], [w / 2 - .18, 1.2, z * .11], [w / 2 - .18, 1.22, z * .06]], .012, 6); g.set(M.PAPER, [1, .9, .7], { ex: 4 + r.i(0, 3), rust: .4 }).slab(-.2, h * .42, z * .052 - .003, .2, h * .55, z * .052 + .003, .001).set(M.STEEL, [.8, .8, .8], { rust: .8 }) }
      if (o.lock) { o.sides = [k.a, k.b].sort((p, q) => p[0] - q[0] || p[2] - q[2]).map(c => [Math.floor(c[0] / 12), c[1], Math.floor(c[2] / 12)].join()); o.sig = this.sig(o) }
      o.mesh = new THREE.Mesh(o.lock ? this.lockGeo(o) : toGeometry(g.finish()), this.R.mat); if (ax === 'x') o.mesh.rotation.y = Math.PI / 2; this.group.add(o.mesh); this.place(o)
    }
    this.doors.set(k.key, o); this.stamp(o)
  }
  sig(o) { return o.sides.map(s => this.depth(s) > .03 ? 1 : 0).join('') }
  lamps(o) { const s = this.sig(o); if (s === o.sig || !o.mesh) return; o.sig = s; o.mesh.geometry.dispose(); o.mesh.geometry = this.lockGeo(o) }
  lockGeo(o) { // watertight door: a ribbed slab, a hand wheel, and a lamp that tells what stands behind it
    const { w, h } = o, r = new Rng(o.seed), g = new Geo(r), S = M.STEEL, P = M.PANEL; g.place(COND.worn); g.set(P, [.62, .66, .62], { rust: .9 }).slab(-w / 2, 0, -.075, w / 2, h, .075, .03); g.solid = false
    for (const z of [-1, 1]) {
      const f = (a, b, c, d, t) => g.slab(a, b, z > 0 ? .06 : -.075 - t, c, d, z > 0 ? .075 + t : -.06, .008); g.set(S, [.85, .85, .82], { rust: .8 }); for (const y of [.35, .95, 1.75, 2.15]) f(-w / 2 + .06, y - .04, w / 2 - .06, y + .04, .04); for (const x of [-w / 2 + .09, w / 2 - .09]) f(x - .05, .05, x + .05, h - .05, .045)
      g.set(P, [1.35, .85, .15], { rust: .6 }); const R = .24, y = 1.34, Z = z * .17, ring = []; for (let i = 0; i <= 24; i++) ring.push([Math.cos(i * .2618) * R, y + Math.sin(i * .2618) * R, Z]); g.tube(ring, .02, 8); g.set(S, [1, 1, 1], { rust: .6 }).cyl([0, y, z * .07], [0, y, Z], .035, .035, 12); for (let i = 0; i < 3; i++) { const a = i * 1.047; g.cyl([Math.cos(a) * R, y + Math.sin(a) * R, Z], [-Math.cos(a) * R, y - Math.sin(a) * R, Z], .012, .012, 7) }
      const wet = o.sig[z > 0 ? 0 : 1] === '1'; g.set(S, [.4, .4, .4]).cyl([0, 1.95, z * .07], [0, 1.95, z * .13], .085, .085, 18); g.set(M.GLOW, wet ? [1, .16, .03] : [.1, .9, .3], { ex: 1, rust: 0, grow: 0 }).blob(0, 1.95, z * .13, .062, .062, .04, 14, 0)
    }
    return toGeometry(g.finish())
  }
  place(o) { const O = this.R.O, s = o.t * (o.w - .06); o.mesh.position.set(o.p[0] - O[0] + (o.ax === 'z' ? s : 0), o.p[1] - O[1], o.p[2] - O[2] - (o.ax === 'x' ? s : 0)) }
  box(o) { const c = o.t < .3 ? o.w : o.w * Math.max(0, 1 - o.t), a = o.w / 2; return o.ax === 'x' ? [o.p[0] - .06, o.p[1], o.p[2] - a, o.p[0] + .06, o.p[1] + o.h, o.p[2] - a + c] : [o.p[0] + a - c, o.p[1], o.p[2] - .06, o.p[0] + a, o.p[1] + o.h, o.p[2] + .06] }
  stamp(o) { if (!o.leaf) return; const a = o.w / 2, f = o.ax === 'x' ? [o.p[0] - .06, o.p[1] + .25, o.p[2] - a, o.p[0] + .06, o.p[1] + o.h, o.p[2] + a] : [o.p[0] - a, o.p[1] + .25, o.p[2] - .06, o.p[0] + a, o.p[1] + o.h, o.p[2] + .06]; this.R.light.door(f, false); if (o.t < .95) { const b = this.box(o); b[1] += .25; this.R.light.door(b, true) } this.R.light.warm = Math.max(this.R.light.warm, 5) }
  locked(o) { return o.kind === 'dead' && this.save.doors[o.key] === undefined }
  toggle(o) { if (!o.leaf || o.kind === 'stuck' || this.locked(o)) return false; o.target = o.target > .5 ? 0 : 1; this.save.doors[o.key] = o.target; return true }
  roomAtPos(x, y, z) { return roomAt(Math.floor(x / CELL), Math.floor((y + .3) / DECK), Math.floor(z / CELL)) }
  others(r) { // neighbouring rooms: [door|null, room]
    const out = []; for (const k of doorsOf(r)) { const a = roomAt(...k.a), b = roomAt(...k.b), o = a?.id === r.id ? b : a; if (o) out.push([k.key, o]) }
    if (r.type === 'ladder') { if (r.up) out.push([null, roomAt(r.cx, r.cy + 1, r.cz)]); if (r.down) out.push([null, roomAt(r.cx, r.cy - 1, r.cz)]) } return out
  }
  update(p, dt, cam) { // p absolute feet position
    const R = this.R, room = this.roomAtPos(p[0], p[1], p[2]) || this.cur; if (room) this.cur = room
    if (R.O[0] === undefined || Math.abs(p[0] - R.O[0]) > 300 || Math.abs(p[2] - R.O[2]) > 300) this.reorigin(p)
    this.inline = false; if (this.finished.length) this.install(this.finished.shift())
    if (R.light.recenter(p[0], p[1] + 1, p[2], this.rooms.values())) for (const o of this.doors.values()) this.stamp(o)
    for (const o of this.doors.values()) if (o.leaf && o.t !== o.target) { const s = o.lock ? .4 : o.kind === 'gate' ? .55 : .9; o.t += Math.sign(o.target - o.t) * Math.min(Math.abs(o.target - o.t), dt * s); this.place(o); if (o.t === o.target) this.stamp(o); else if (Math.abs(o.t - .5) < .03) this.stamp(o) }
    if (this.tick++ % 6 === 0 && this.cur) { // breadth-first by walking distance
      const want = new Map([[this.cur.id, 0]]), q = [[this.cur, 0, 0]]
      while (q.length) { const [r, dep, dist] = q.shift(); if (dep >= (this.R.t.q ? 4 : 3)) continue; for (const [key, n] of this.others(r)) { if (!n || want.has(n.id)) continue; const cx = Math.max(n.cx * CELL - p[0], 0, p[0] - (n.cx + n.w) * CELL), cz = Math.max(n.cz * CELL - p[2], 0, p[2] - (n.cz + n.d) * CELL), d = Math.hypot(cx, cz, (n.cy - r.cy) * 3); const corr = n.type === 'corridor' || n.type === 'bridge'; if (d > (dep < 1 ? 60 : (corr ? 34 : dep < 2 ? 22 : 13) * (this.R.t.q ? 1 : .8))) continue; want.set(n.id, dep + 1); q.push([n, dep + 1, d]) } }
      if (this.hold) want.set(this.hold, 1)
      this.want = want; for (const id of want.keys()) this.request(id)
      for (const d of this.rooms.values()) if (!want.has(d.id)) { d.idle = (d.idle || 0) + 1; if (d.idle > 60 || this.rooms.size > (this.R.t.q ? 70 : 34)) this.remove(d.id) } else d.idle = 0
    }
    if (this.lv.size) { for (const [sec, v] of this.lv) { const t = this.settled(sec), n = v + Math.sign(t - v) * Math.min(Math.abs(t - v), dt * .035); n === t ? this.lv.delete(sec) : this.lv.set(sec, n) } for (const d of this.rooms.values()) if (d.water) this.float(d); for (const o of this.doors.values()) if (o.lock) this.lamps(o) }
    this.cull(cam); this.collectLamps(p)
  }
  reorigin(p) { const R = this.R, N = [Math.round(p[0] / SM) * SM, 0, Math.round(p[2] / SM) * SM], d = [N[0] - R.O[0], 0, N[2] - R.O[2]]; R.O = N; for (const r of this.rooms.values()) { r.mesh.position.set(r.org[0] - N[0], r.org[1], r.org[2] - N[2]); r.mesh.updateMatrix(); if (r.water) this.float(r) } for (const o of this.doors.values()) if (o.mesh) this.place(o); for (const f of this.listeners) f('origin', d) }
  // Portal visibility: walk through open doorways, shrinking a screen rectangle at each one.
  cull(cam) {
    const vis = this.visible; vis.clear(); if (!this.cur) return; const O = this.R.O, vp = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements, cp = cam.position
    const project = o => { // screen bounds of a doorway
      const a = o.w / 2 + .05, x0 = o.p[0] - O[0], y0 = o.p[1] - O[1], z0 = o.p[2] - O[2], d = o.ax === 'x' ? Math.abs(cp.x - x0) : Math.abs(cp.z - z0); if (d < .9 && Math.abs(o.ax === 'x' ? cp.z - z0 : cp.x - x0) < a + .9) return [-1, -1, 1, 1]
      let b = [9, 9, -9, -9], behind = 0; for (const u of [-a, a]) for (const y of [-.05, o.h + .05]) for (const t of [-.6, .6]) { const X = x0 + (o.ax === 'x' ? t : u), Y = y0 + y, Z = z0 + (o.ax === 'x' ? u : t), w = vp[3] * X + vp[7] * Y + vp[11] * Z + vp[15]; if (w < .05) { behind++; continue } const sx = (vp[0] * X + vp[4] * Y + vp[8] * Z + vp[12]) / w, sy = (vp[1] * X + vp[5] * Y + vp[9] * Z + vp[13]) / w; b = [Math.min(b[0], sx), Math.min(b[1], sy), Math.max(b[2], sx), Math.max(b[3], sy)] }
      return behind === 8 ? null : behind ? [-1, -1, 1, 1] : b }
    const walk = (r, rect, dep, from) => {
      vis.add(r.id); if (dep > 7) return
      for (const [key, n] of this.others(r)) { if (n.id === from?.id) continue; if (!key) { vis.add(n.id); if (n.type === 'ladder' && dep < 3) for (const [k2, n2] of this.others(n)) if (!k2 && n2.id !== r.id) vis.add(n2.id); continue } const o = this.doors.get(key); if (!o || o.leaf && o.t < .02) continue; const b = project(o); if (!b) continue; const c = [Math.max(rect[0], b[0]), Math.max(rect[1], b[1]), Math.min(rect[2], b[2]), Math.min(rect[3], b[3])]; if (c[2] <= c[0] || c[3] <= c[1]) continue; walk(n, c, dep + 1, r) }
    }
    walk(this.cur, [-1, -1, 1, 1], 0, null)
    if (this.cur.type === 'overlook' || this.cur.type === 'bridge') for (const d of this.rooms.values()) if (d.room.type === 'overlook' || d.room.type === 'bridge') vis.add(d.id)
    let tris = 0; for (const d of this.rooms.values()) { d.mesh.visible = vis.has(d.id); if (d.water) d.water.visible = d.mesh.visible; if (d.mesh.visible) tris += d.tris } this.tris = tris
    for (const o of this.doors.values()) if (o.mesh) o.mesh.visible = vis.has(o.ra?.id) || vis.has(o.rb?.id)
  }
  collectLamps(p) {
    const L = []; for (const d of this.rooms.values()) { const v = this.visible.has(d.id), c = d === this.rooms.get(this.cur?.id); for (const l of d.lampsW) { const q = Math.hypot(l.p[0] - p[0], l.p[1] - p[1] - 1, l.p[2] - p[2]); if (q > 30) continue; l.k = q + (v ? 0 : 40) - (c ? 5 : 0) - l.r * .4; l.i = flick(l.s, this.R.time % 3600) * (l.c[1] > l.c[0] * 2 ? 1 : this.R.env.power) * (l.r > 5 ? 3.2 : 1.1); L.push(l) } }
    L.sort((a, b) => a.k - b.k); this.R.lamps = L.slice(0, 24)
  }
  *collidersNear(p, c = this.cur) { const n = c ? [c, ...this.others(c).map(o => o[1])] : []; for (const r of n) { const d = r && this.rooms.get(r.id); if (d) yield d } }
  solid(p, rad, y0, y1, out, room) { // gather AABBs overlapping an expanded box
    out.length = 0; for (const d of this.collidersNear(p, room)) { const c = d.colliders, o = d.org; for (let i = 0; i < c.length; i += 6) { const a = c[i] + o[0], b = c[i + 1] + o[1], e = c[i + 2] + o[2], f = c[i + 3] + o[0], g = c[i + 4] + o[1], h = c[i + 5] + o[2]; if (p[0] + rad > a && p[0] - rad < f && p[2] + rad > e && p[2] - rad < h && y1 > b && y0 < g) out.push([a, b, e, f, g, h]) } }
    for (const o of this.doors.values()) if (o.leaf && o.t < .9) { const b = this.box(o); if (p[0] + rad > b[0] && p[0] - rad < b[3] && p[2] + rad > b[2] && p[2] - rad < b[5] && y1 > b[1] && y0 < b[4]) out.push(b) }
    return out
  }
  ray(o, d, max) { // nearest collider hit: [t, normal]
    let best = max, n = null; const test = (lo, hi) => { let t0 = 0, t1 = best, ax = -1; for (let a = 0; a < 3; a++) { const i = 1 / (d[a] || 1e-9); let u = (lo[a] - o[a]) * i, v = (hi[a] - o[a]) * i; if (u > v) [u, v] = [v, u]; if (u > t0) { t0 = u; ax = a } if (v < t1) t1 = v; if (t0 > t1) return } if (ax >= 0 && t0 < best) { best = t0; n = [0, 0, 0]; n[ax] = -Math.sign(d[ax]) } }
    for (const r of this.collidersNear(o)) { const c = r.colliders, g = r.org; for (let i = 0; i < c.length; i += 6) test([c[i] + g[0], c[i + 1] + g[1], c[i + 2] + g[2]], [c[i + 3] + g[0], c[i + 4] + g[1], c[i + 5] + g[2]]); const H = g[1] + r.size[1]; if (r.room.type !== 'bridge') test([g[0], H, g[2]], [g[0] + r.size[0], H + .3, g[2] + r.size[2]]) }
    for (const q of this.doors.values()) if (q.leaf && q.t < .9) { const b = this.box(q); test(b.slice(0, 3), b.slice(3)) } return [best, n]
  }
}
