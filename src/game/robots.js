// The robots that still keep the place: scrubbers in the corridors, gardeners with a can, welders on the torn walls. Peaceful, busy, and not much company.
// They look after the ship but never visibly change it. Nothing here is saved.
import { Herd } from './fauna.js'
import { inst, start } from './insects.js'
import { M } from '../ship/geo.js'
import { hashf, VOX } from '../ship/core.js'
import { scrubber, gardener, welder, HOLE } from '../ship/bots.js'
const TAU = Math.PI * 2, C = .25, turn = (a, y, k) => { let e = y - a.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); a.yaw += e * Math.min(1, k); return Math.abs(e) }
// rig.x: rides on the telescope, rig.y: nods with the spout. ia.x: how far tipped, ia.w: metres of telescope
const GPOSE = `fn poseg(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f { var q = p; if (r.y > .5) { let t = a.x * .62; let c = cos(t); let s = sin(t); let o = vec3f(0., .92, .16) * (1. - isN); q -= o; q = vec3f(q.x, c * q.y - s * q.z, s * q.y + c * q.z); q += o; } q.y += r.x * a.w * (1. - isN); let c = cos(ip.w); let s = sin(ip.w); q = vec3f(c * q.x + s * q.z, q.y, c * q.z - s * q.x); return q + ip.xyz * (1. - isN); }`
const FPOSE = `fn posef(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f { var q = p; if (isN < .5) { q.y = ${HOLE.h} - (${HOLE.h} - q.y) * (1. - a.x * .94); } let c = cos(ip.w); let s = sin(ip.w); q = vec3f(c * q.x + s * q.z, q.y, c * q.z - s * q.x); return q + ip.xyz * (1. - isN); }`
const WPOSE = `fn posew(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f { var q = p; if (isN < .5) { q.z += r.x * sin(a.x + r.z) * a.y; q.y += r.x * max(0., cos(a.x + r.z)) * a.y; } let c = cos(ip.w); let s = sin(ip.w); var n = vec3f(1., 0., 0.); if (a.w > 3.5) { n = vec3f(0., 0., -1.); } else if (a.w > 2.5) { n = vec3f(0., 0., 1.); } else if (a.w > 1.5) { n = vec3f(-1., 0., 0.); } let f = vec3f(n.z * c, s, -n.x * c); return cross(n, f) * q.x + n * q.y + f * q.z + ip.xyz * (1. - isN); }`
export class Robots {
  constructor(R, w, pl, audio) {
    Object.assign(this, { R, w, pl, audio, homes: [], crew: [], welders: [], t: 0 }); const low = R.t.q === 0
    let g = start(8); scrubber(g); this.scrub = new Herd(R, 'i', 3, inst(g, []))
    let rig = []; g = start(9); gardener(g, n => { for (let i = n; i < g.n; i++) rig[i * 4] = 1 }, n => { for (let i = n; i < g.n; i++) rig[i * 4 + 1] = 1 }); this.water = new Herd(R, 'i', 3, inst(g, rig), GPOSE)
    rig = []; g = start(10); welder(g, (n, s, i) => { for (let j = n; j < g.n; j++) { rig[j * 4] = Math.max(0, Math.abs(g.pos[j * 3]) - .1) * .28; rig[j * 4 + 2] = (i % 2 ? 0 : Math.PI) + (s > 0 ? Math.PI : 0) } }); this.weld = new Herd(R, 'i', 4, inst(g, rig), WPOSE)
    g = start(11); const a = HOLE.w / 2; for (let i = 0; i < 7; i++) g.set(M.CERAMIC, i % 2 ? [.78, .79, .78] : [.9, .9, .87], { rust: .04, grow: 0, ex: 2 }).slab(-a, .012 + i * .104, .085, a, .108 + i * .104, .1 + (i === 0) * .012, .004); this.flap = new Herd(R, 'i', 12, inst(g, []), FPOSE)
    g = start(12); g.set(M.LAMP, [1, .62, .22], { rust: 0, grow: 0, ex: 1 }).box(0, 0, 0, .005, .022, .005, 0); this.spark = new Herd(R, 'i', low ? 40 : 90, inst(g, [])); g = start(13); g.set(M.GLOW, [.3, .4, .43], { rust: 0, grow: 0, ex: 1 }).box(0, 0, 0, .004, .035, .004, 0); this.drop = new Herd(R, 'i', 40, inst(g, []))
    w.listeners.push((e, d) => e === 'load' ? this.load(d) : this.unload(d))
  }
  load(d) {
    for (const h of d.hatches || []) { const pots = (d.pots || []).filter(p => p[1] < 1.5), kind = pots.length ? 'water' : 'scrub'; this.homes.push({ d, kind, tag: h.tag, pots, n: h.n, yaw: Math.atan2(...h.n), p: h.p.map((v, i) => v + d.org[i]), open: 0, bot: null, t: 2 + Math.random() * 25, fresh: Math.random() < .5, s: 1, v: 0, id: 0 }) }
    const T = d.tears || []; if (T.length && !d.nest && !d.brood && !d.wet && hashf(d.room.seed, 137) < (d.live ? .35 : .2)) { const q = T[d.room.seed % T.length], id = q.n[0] ? q.n[0] > 0 ? 1 : 2 : q.n[1] > 0 ? 3 : 4; this.welders.push({ kind: 'weld', d, q, id, at: q.p.map((v, i) => v + d.org[i]), u: 0, y: q.p[1], p: [0, 0, 0], yaw: 1.5, ph: 0, v: 0, s: 1, st: 'go', way: [[0, q.p[1]]], in: true, t: 1 }) }
  }
  unload(d) { this.homes = this.homes.filter(h => h.d !== d); this.crew = this.crew.filter(b => b.d !== d); this.welders = this.welders.filter(b => b.d !== d) }
  // which quarter metres of a room a robot fits on, from the room's own colliders
  grid(d) {
    if (d.fits) return d.fits; const nx = Math.round(d.size[0] / C), nz = Math.round(d.size[2] / C), b = new Uint8Array(nx * nz), c = d.colliders, r = .27; for (let x = 0; x < nx; x++) b[x] = b[(nz - 1) * nx + x] = 1; for (let z = 0; z < nz; z++) b[z * nx] = b[z * nx + nx - 1] = 1
    for (let i = 0; i < c.length; i += 6) if (c[i + 4] > .05 && c[i + 1] < 1.1) for (let z = Math.max(0, Math.ceil((c[i + 2] - r) / C - .5)); z < nz && (z + .5) * C < c[i + 5] + r; z++) for (let x = Math.max(0, Math.ceil((c[i] - r) / C - .5)); x < nx && (x + .5) * C < c[i + 3] + r; x++) b[z * nx + x] = 1
    return d.fits = { nx, nz, b }
  }
  cell(d, p) { const G = this.grid(d); return Math.max(0, Math.min(G.nz - 1, Math.floor((p[2] - d.org[2]) / C))) * G.nx + Math.max(0, Math.min(G.nx - 1, Math.floor((p[0] - d.org[0]) / C))) }
  // every cell's distance to p, as far as it goes; null if nobody can stand there
  flood(d, p) { const { nx, b } = this.grid(d), D = new Int32Array(b.length).fill(-1); let Q = [this.cell(d, p)]; D[Q[0]] = 0; for (let n = 1; Q.length; n++) { const N = []; for (const q of Q) for (const k of [1, -1, nx, -nx]) { const e = q + k; if (e >= 0 && e < b.length && !b[e] && D[e] < 0) { D[e] = n; N.push(e) } } Q = N } return D }
  mid(d, i) { const nx = this.grid(d).nx; return [d.org[0] + (i % nx + .5) * C, d.org[1], d.org[2] + (Math.floor(i / nx) + .5) * C] }
  way(d, from, to) { // walk downhill, then cut the corners
    const { nx, b } = this.grid(d), D = this.flood(d, to), P = []; let i = this.cell(d, from); if (D[i] < 0) { let q = -1; for (const k of [1, -1, nx, -nx, nx + 1, nx - 1, -nx + 1, -nx - 1, 2, -2, 2 * nx, -2 * nx, 3, -3, 3 * nx, -3 * nx]) if (D[i + k] >= 0 && (q < 0 || D[i + k] < D[q])) q = i + k; if (q < 0) return null; i = q; P.push(this.mid(d, i)) }
    while (D[i] > 0) { let q = i; for (const k of [1, -1, nx, -nx]) if (D[i + k] >= 0 && D[i + k] < D[q]) q = i + k; if (q === i) break; i = q; P.push(this.mid(d, i)) } P.push([...to]); const see = (a, e) => { const n = Math.ceil(Math.hypot(e[0] - a[0], e[2] - a[2]) / .1); for (let j = 1; j < n; j++) if (b[this.cell(d, [a[0] + (e[0] - a[0]) * j / n, 0, a[2] + (e[2] - a[2]) * j / n])]) return false; return true }
    const out = []; let a = from; for (let j = 0; j < P.length;) { let e = j; while (e + 1 < P.length && e - j < 40 && see(a, P[e + 1])) e++; out.push(P[e]); a = P[e]; j = e + 1 } return out
  }
  jobs(h) { // where it means to go this round
    const { d } = h, D = this.flood(d, this.front(h)), out = []; let far = []; for (let i = 0; i < D.length; i++) if (D[i] > 4) far.push(i); if (!far.length) return out
    if (h.kind === 'water') { const L = h.pots.map(p => p.map((v, i) => v + d.org[i])).sort(() => Math.random() - .5); for (const p of L) { let best = -1, m = .26; for (const i of far) { const q = this.mid(d, i), e = Math.abs(Math.hypot(q[0] - p[0], q[2] - p[2]) - .62); if (e < m) { m = e; best = i } } if (best >= 0) out.push({ p: this.mid(d, best), pot: p }); if (out.length > 3) break } }
    if (!out.length) for (let i = 0; i < 5; i++) out.push({ p: this.mid(d, far[Math.random() * far.length | 0]) }); return out
  }
  front(h) { return [h.p[0] + h.n[0] * .62, h.d.org[1], h.p[2] + h.n[1] * .62] }
  say(b, d) { if (b.met || d > 1.7) { if (d > 4) b.met = 0; return } b.met = 1; this.audio.chirp(b.p) }
  update(dt) {
    const P = this.pl.p, A = this.audio, near = (d, p, r) => Math.hypot(p[0] - P[0], p[2] - P[2]) < r && Math.abs(d.org[1] - P[1]) < 4; if (!dt) return
    for (const h of this.homes) {
      if (h.bot) { h.open = Math.max(0, Math.min(1, h.open + (h.bot.st === 'out' || h.bot.st === 'in' ? dt : -dt) * 1.4)); continue } h.open = h.peek ? Math.min(.85, h.open + dt * 1.6) : Math.max(0, h.open - dt * 1.4); if (h.peek || !near(h.d, h.p, 26) || (h.t -= dt) > 0 && !h.fresh) continue
      const seen = this.w.visible.has(h.d.id), busy = this.crew.filter(b => b.kind === h.kind).length > 1; if (busy) { h.t = 10; continue } if (h.fresh && seen) { h.fresh = false; continue }
      const b = { kind: h.kind, h, d: h.d, p: [h.p[0] - h.n[0] * .3, h.d.org[1], h.p[2] - h.n[1] * .3], yaw: h.yaw, v: 0, ph: 0, s: 1, id: 0, st: 'out', path: null, gift: h.kind === 'scrub', left: this.jobs(h), t: 0, snd: 0 }; if (!b.left.length) { h.t = 1e9; h.fresh = false; continue }
      if (h.fresh) { b.p = [...b.left[0].p]; b.yaw = Math.random() * TAU; b.st = 'work'; h.fresh = false } else { A.door && this.servo(h.p); } h.bot = b; this.crew.push(b)
    }
    this.crew = this.crew.filter(b => { const go = this.drive(b, dt, P); if (!go) { b.h.bot = null; b.h.t = 35 + Math.random() * 80 } return go }); this.arc(dt, P)
    const fly = (H, dt, g, floor) => { H.list = H.list.filter(a => { a.w[1] -= g * dt; for (let i = 0; i < 3; i++) a.p[i] += a.w[i] * dt; if (a.p[1] < a.y0) { if (!floor || a.hop++) return false; a.p[1] = a.y0; a.w[1] *= -.35; a.w[0] *= .6; a.w[2] *= .6 } a.life -= dt; a.s = Math.min(1, a.life * 4); return a.life > 0 }) }; fly(this.spark, dt, 7, 1); fly(this.drop, dt, 6, 0)
    this.scrub.list = this.crew.filter(b => b.kind === 'scrub'); this.water.list = this.crew.filter(b => b.kind === 'water'); this.flap.list = this.homes.filter(h => this.w.visible.has(h.d.id)).sort((a, b) => Math.hypot(a.p[0] - P[0], a.p[2] - P[2]) - Math.hypot(b.p[0] - P[0], b.p[2] - P[2])).slice(0, 12); for (const h of this.flap.list) h.ph = h.open; this.weld.list = this.welders.filter(b => this.w.visible.has(b.d.id)).slice(0, 4)
    if (this.R.ride) for (const H of [this.scrub, this.water, this.weld, this.flap]) H.list = [] // on the tram nothing of the ship by the dock is there
    for (const H of [this.scrub, this.water, this.weld, this.flap, this.spark, this.drop]) H.sync(this.R.O)
  }
  servo(p) { this.audio.tone(p, .07, .7, 240, 320, 'sawtooth', .5, .05); this.audio.noise(p, .07, .6, 900, .8, 'bandpass', .5, .05) }
  drive(b, dt, P) {
    const A = this.audio, h = b.h, dp = Math.hypot(P[0] - b.p[0], P[2] - b.p[2]); if (dp > 40 || Math.abs(P[1] - b.p[1]) > 6) return false; this.say(b, dp)
    const go = (q, sp) => { const dx = q[0] - b.p[0], dz = q[2] - b.p[2], l = Math.hypot(dx, dz); if (l < .05) return true; const y = Math.atan2(dx, dz), e = turn(b, y, dt * 5), ahead = b.st !== 'in' && dp < 1.05 && (P[0] - b.p[0]) * dx + (P[2] - b.p[2]) * dz > 0; b.v += ((ahead || e > .5 ? 0 : sp) - b.v) * Math.min(1, dt * 7); const m = Math.min(l, b.v * dt); b.p[0] += dx / l * m; b.p[2] += dz / l * m; if ((b.snd -= dt) < 0 && b.v > .1 && dp < 14) { b.snd = .5; A.noise(b.p, b.kind === 'scrub' ? .05 : .022, .55, b.kind === 'scrub' ? 1900 : 700, .9, 'bandpass', .4, .2) } return false }
    if (b.st === 'out') { if (h.open < .95) return true; if (go(this.front(h), .35)) { b.st = 'work'; this.servo(h.p) } return true }
    if (b.st === 'in') { if (h.open < .95) { b.v = 0; turn(b, h.yaw + Math.PI, dt * 4); return true } return !go([h.p[0] - h.n[0] * .32, 0, h.p[2] - h.n[1] * .32], .35) }
    if (b.st === 'pour') { // nod, pour, and a little pause to look at it
      const q = b.pot; b.v = 0; turn(b, Math.atan2(q[0] - b.p[0], q[2] - b.p[2]), dt * 4); b.t += dt; const up = Math.max(0, Math.min(.62, q[1] - b.p[1] - .52)), k = b.t < 1 ? b.t : b.t < 4.2 ? 1 : Math.max(0, 5 - b.t); b.id += Math.max(-dt * .5, Math.min(dt * .5, (b.t < 5 ? up : 0) - b.id)); b.ph = k * k * (3 - 2 * k)
      if (b.t > 1 && b.t < 4.2) { const s = Math.sin(b.yaw), c = Math.cos(b.yaw), f = .56, y = b.p[1] + .79 + b.id; for (let i = 0; i < 2; i++) if (this.drop.list.length < 40 && Math.random() < dt * 34) { const x = Math.random() * .05 - .025; this.drop.list.push({ p: [b.p[0] + s * f + c * x, y, b.p[2] + c * f - s * x], w: [s * .16, -.2, c * .16], y0: Math.max(b.p[1], q[1]), life: 1, s: 1, yaw: 0, ph: 0, v: 0, id: 0, hop: 0 }) } if ((b.snd -= dt) < 0 && dp < 9) { b.snd = .4; A.noise(q, .035, .5, 2600, 1.2, 'bandpass', .3, .1) } }
      if (b.t > 6) { b.st = 'work'; b.pot = null; b.path = null } return true
    }
    b.id = Math.max(0, b.id - dt * .5); b.ph = 0; if (!b.path) { const n = b.left[0], to = n ? n.p : this.front(h); b.path = this.way(b.d, b.p, to); if (!b.path) { if (!n) return this.w.visible.has(b.d.id); b.left.shift(); return true } }
    if (go(b.path[0], b.kind === 'scrub' ? .45 : .5)) { b.path.shift(); if (!b.path.length) { b.path = null; const n = b.left.shift(); if (!n) { b.st = 'in'; this.servo(h.p) } else if (n.pot) { b.st = 'pour'; b.pot = n.pot; b.t = 0 } } } return true
  }
  // Where a welder goes next. Never long in one place: to the next torn spot along the same wall, out over the wall for a look, or to the other end of its own hole.
  // d.vox (25 cm cells, made for the light) tells what is wall and what stands in front of it
  climb(b) {
    const { d, q } = b, [nx, ny, nz] = d.dims, tx = q.n[1], tz = -q.n[0], H = d.size[1], cell = (u, y, o) => { const x = Math.floor((q.p[0] + tx * u + q.n[0] * o) / VOX), v = Math.floor(y / VOX), z = Math.floor((q.p[2] + tz * u + q.n[1] * o) / VOX); return x < 0 || v < 0 || z < 0 || x >= nx || v >= ny || z >= nz ? -1 : d.vox[((z * ny + v) * nx + x) * 4 + 3] }
    const ok = (u, y) => { for (const [a, c] of [[0, 0], [.24, 0], [-.24, 0], [0, .24], [0, -.24]]) if (!(cell(u + a, y + c, -.12) > 0) || cell(u + a, y + c, .16) !== 0) return false; return true }
    const clear = (u, y, v, w) => { const n = Math.max(1, Math.ceil(Math.hypot(v - u, w - y) / .12)); for (let i = 1; i <= n; i++) if (!ok(u + (v - u) * i / n, y + (w - y) * i / n)) return false; return true }
    const route = (v, w) => { if (clear(b.u, b.y, v, w)) return [[v, w]]; for (let h = H - .5; h > 1.2; h -= .3) if (clear(b.u, b.y, b.u, h) && clear(b.u, h, v, h) && clear(v, h, v, w)) return [[b.u, h], [v, h], [v, w]]; return null }
    const spot = t => { const u = (t.p[0] - q.p[0]) * tx + (t.p[2] - q.p[2]) * tz, w = Math.max(0, t.w / 2 - .22), y0 = Math.max(.55, t.y0 + .25), y1 = Math.max(y0 + .05, Math.min(1.95, t.y1 - .25)); return [u + (Math.random() * 2 - 1) * w, y0 + Math.random() * (y1 - y0)] }
    const same = d.tears.filter(t => t.n[0] === q.n[0] && t.n[1] === q.n[1] && Math.abs((t.p[0] - q.p[0]) * q.n[0] + (t.p[2] - q.p[2]) * q.n[1]) < .1), here = b.in, r = Math.random()
    for (let i = 0; i < 10; i++) {
      const out = here && (same.length < 2 || r > .65) && i < 7, t = out ? null : same[Math.floor(Math.random() * same.length)], to = t ? spot(t) : [b.u + (Math.random() < .5 ? -1 : 1) * (1 + Math.random() * 2.6), .8 + Math.random() * (H - 1.5)]
      if (t && i < 8 && Math.hypot(to[0] - b.u, to[1] - b.y) < (same.length > 1 ? .9 : .35)) continue; const way = route(...to); if (way) { b.way = way; b.in = !!t; return }
    }
    b.way = [spot(q)]; b.in = true; if (Math.hypot(b.way[0][0] - b.u, b.way[0][1] - b.y) > 1.5) b.way = [[b.u, b.y]] // shut in: stay, and try again soon
  }
  arc(dt, P) { // the welders: climb, look, burn, climb on
    for (const b of this.welders) {
      const q = b.q, tx = q.n[1], tz = -q.n[0], a = b.at, near = Math.hypot(a[0] - P[0], a[2] - P[2]); b.t -= dt; const lit = b.L && b.d.lampsW.includes(b.L), off = () => { if (lit) b.d.lampsW.splice(b.d.lampsW.indexOf(b.L), 1) }; if (near > 28 || Math.abs(P[1] - b.d.org[1]) > 5) { off(); continue }
      if (b.st === 'go') { const to = b.way[0], du = to[0] - b.u, dy = to[1] - b.y, l = Math.hypot(du, dy), e = l < .03 ? 0 : turn(b, Math.atan2(dy, du), dt * 4); if (l < .03) { b.way.shift(); if (!b.way.length) { b.st = 'burn'; b.v = 0; b.t = b.in ? 2.2 + Math.random() * 2.3 : .8 + Math.random() * 1.4; b.look = b.in ? .5 : 9 } } else { const m = Math.min(l, dt * .34 * Math.max(.15, 1 - e)); b.u += du / l * m; b.y += dy / l * m; b.v = .5; b.ph += dt * 13 } }
      const s = Math.sin(b.yaw), c = Math.cos(b.yaw), at = (f, o) => [a[0] + tx * (b.u + c * f) + q.n[0] * o, b.d.org[1] + b.y + s * f, a[2] + tz * (b.u + c * f) + q.n[1] * o]; b.p = at(0, .012)
      const on = b.st === 'burn' && b.look < 0 && near > .9 && Math.sin(this.R.time * 2.3 + b.d.room.seed) > -.72; if (b.st === 'burn') { b.look -= dt; if (b.t < 0) { b.st = 'go'; this.climb(b) } }
      this.say(b, near); if (!on) { off(); continue } const z = this.w.rooms.get(b.d.id)?.lampsW[0]; b.L ||= { p: at(.24, .3), c: [0, 0, 0], s: 1, r: 8, lo: z?.lo || b.d.lo, hi: z?.hi || b.d.hi, i: 0 }; if (!lit) b.d.lampsW.push(b.L); const f = .35 + Math.random() * .65; b.L.p = at(.24, .22); b.L.c = [.5 * f, 1.02 * f, 1.7 * f]
      const tip = at(.21, .04); if (this.w.visible.has(b.d.id)) for (let i = 0; i < 3; i++) if (this.spark.list.length < this.spark.max && Math.random() < dt * 28) { const v = .3 + Math.random() * 1.1, k = Math.random() * 2 - 1; this.spark.list.push({ p: [...tip], w: [q.n[0] * v + tx * k, Math.random() * 1.6 - .2, q.n[1] * v + tz * k], y0: b.d.org[1] + .01, life: .4 + Math.random() * .7, s: 1, yaw: 0, ph: 0, v: 0, id: 0, hop: 0 }) }
      if ((b.snd = (b.snd || 0) - dt) < 0) { b.snd = .05 + Math.random() * .1; this.audio.noise(tip, .05 + Math.random() * .06, .09, 2600 + Math.random() * 2600, 1.4, 'bandpass', .5, .002); if (Math.random() < .2) this.audio.tone(tip, .03, .3, 100, 98, 'sawtooth', .4, .01) }
    }
  }
}
