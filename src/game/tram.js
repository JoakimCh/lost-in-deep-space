// The tram ride. The car stands still in the ship and everything outside goes past it: he is moved to the stop he is going to as soon as the door has closed, and
// from then on only the pieces of scenery (src/ship/tram.js), two passing lamps and the place the far picture is painted from (R.ride) follow the line.
// All stops lie on the same deck along the same side of the Hollow. The way: straight through the pressure tube, out from the wall, along it, and back in.
import * as THREE from 'three/webgpu'
import { wgslFn, positionLocal, normalLocal, uniform, uv } from 'three/tsl'
import { Geo } from '../ship/geo.js'
import { Rng, hash, CELL, DECK, VOID_Z } from '../ship/core.js'
import { layout, doorsOf, isBridge } from '../ship/layout.js'
import { sectionName } from '../ship/plan.js'
import { car, belly, tube, rail, post, bridge, facade, hatch, PANES, TUBELAMPS, POSTLAMP } from '../ship/tram.js'
import { toGeometry } from './world.js'
import { cap } from './dev.js'
const GLASS = `fn pane(p: vec3f, cam: vec3f, n: vec3f, u: vec2f, on: f32) -> vec4f {
  let V = normalize(p - cam); let c = abs(dot(V, n)); let fr = .04 + .96 * pow(1. - c, 5.); let R = reflect(V, n); var l = 0.;
  if (R.y > .02) { let h = p + R * ((2.54 - p.y) / R.y); l = smoothstep(.13, .05, abs(h.z - 2.15)) * step(3.1, h.x) * step(h.x, 16.9) * (1. - step(9.2, h.x) * step(h.x, 10.8)); }
  let q = p.xy + p.zy; let s = fract(sin(dot(floor(q * vec2f(260., 90.)), vec2f(12.99, 78.2))) * 43758.5); let e = min(min(u.x, 1. - u.x) * 6., min(u.y * 3., (1. - u.y) * 9.));
  let grime = smoothstep(1., 0., e) * (.42 + .05 * s) + .01 * s; let run = smoothstep(.93, 1., fract(sin(floor(q.x * 34.) * 12.99) * 43758.5)) * .1 * u.y; let a = clamp(fr * .55 + grime * .4 + run, 0., .9);
  return vec4f(vec3f(1., .86, .62) * l * fr * 1.6 * on + vec3f(.05, .05, .042) * (grime + run) * (.15 + on), a); }`
const smooth = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x) }
const LINES = ['A voice, warm and slightly worn: "Please hold on. The car leans here. It always has."', '"On the hollow side you can see the gardens. If you cannot see the gardens, please look down."', '"This seat may be needed by somebody more tired than you."', '"The line is one hundred and eleven years older than its conductor. Both are in good health."', '"Passengers are reminded that waving is free."', '"Mind your hat at the footbridge."', 'The voice begins to say something, and only breathes. Then: "Thank you."', '"If you have left something on a tram, it is still there."', '"We are running on time." It does not say whose.', '"There is no smoking, and no hurry."']
export class Trams {
  constructor(game) { this.g = game; this.on = null; this.items = []; this.live = 0; this.lit = 1 }
  make(f) { const g = new Geo(new Rng(f.length + 71)); g.solid = false; g.low = this.g.R.t.low; g.place({ rust: 1, grow: .8, grime: .75 }); f(g, g.rng); return toGeometry(g.finish()) }
  build() { // once, the first time a car comes near
    const R = this.g.R, stub = new Proxy({}, { get: () => () => 1 }); this.group = new THREE.Group(); R.scene.add(this.group); this.geo = { tube: this.make(tube), hatch: this.make(hatch), rail: this.make(rail), post: this.make(post) }; this.late = [() => this.geo.wall0 = this.make((g, r) => facade(g, r, 0)), () => this.geo.wall1 = this.make((g, r) => facade(g, new Rng(5), 1)), () => this.geo.wall2 = this.make((g, r) => facade(g, new Rng(9), 2)), () => this.geo.wall3 = this.make((g, r) => facade(g, new Rng(14), 3)), () => this.geo.bridge = this.make(bridge), () => this.geo.car = this.make((g, r) => { car(stub, g, r); g.solid = false; belly(g) })] // the rest one at a time, before the car leaves
    const m = this.glassMat = new THREE.NodeMaterial(); this.eye = uniform(new THREE.Vector3()); this.glow = uniform(1); m.fragmentNode = wgslFn(GLASS)({ p: positionLocal, cam: this.eye, n: normalLocal, u: uv(), on: this.glow }); m.transparent = true; m.depthWrite = false; m.side = THREE.DoubleSide; m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor
    const P = [], N = [], U = [], I = []; for (const [c, w, h, x] of PANES) { const b = P.length / 3; for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(c[0] + (x ? 0 : s * w / 2), c[1] + t * h / 2, c[2] + (x ? s * w / 2 : 0)); N.push(x, 0, 1 - x); U.push((s + 1) / 2, (t + 1) / 2) } I.push(b, b + 1, b + 2, b, b + 2, b + 3) }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setIndex(I); this.glass = new THREE.Mesh(q, m); this.glass.renderOrder = 9; this.group.add(this.glass); this.dock = this.mesh('tube'); this.docked = [this.dock, ...[-10, 30].map(x => { const h = this.mesh('hatch'); h.position.x = x; return h })]; for (let i = -3; i < 6; i++) { const a = this.mesh('rail'); a.position.x = i * 8; this.docked.push(a) }
  }
  mesh(k) { const m = new THREE.Mesh(this.geo[k], this.g.R.mat); m.userData.rest = [(hash(this.group.children.length, 5) % 97), 60, 100]; this.group.add(m); return m }
  // where the car is after s metres, in its own frame: x along the line, z away from the wall is negative
  way(s, L = this.on.L) { const r = Math.min(95, (L - 48) / 2), w = smooth((s - 24) / r) * smooth((L - 24 - s) / r); return [this.on.dir * s, -w * (1.5 + 1.3 * Math.sin(s / 58 + 1)), -w * (7.5 + 1.8 * Math.sin(s / 44))] }
  start(from, to, name) { // from, to: the rooms the car stands in
    const w = this.g.w, flip = from.open === 'z1', dx = (to.cx - from.cx) * CELL, L = Math.abs(dx), dir = Math.sign(dx) * (flip ? -1 : 1), key = r => doorsOf(r)[0].key; this.on = { from, to, name, flip, L, dir, s: 0, v: 0, t: 0, V: L > 500 ? 21 : L > 300 ? 18 : 14.5, said: 0, clack: 0, hum: 0, lines: new Rng(Math.random() * 1e9).shuffle([...LINES]) }
    const o = w.doors.get(key(from)); if (o && o.target > .5) { w.toggle(o); this.g.audio.door(o.p) } delete this.g.save.doors[key(from)]; this.g.save.doors[key(to)] = 0; w.hold = to.id
  }
  lay() { // everything that will be passed
    const o = this.on, G = this.geo, put = (k, s, y = 0, z = 0, turn = 0) => { const m = this.mesh(k); m.visible = false; this.items.push({ m, q: [s, y, z], turn }); return m }, D = o.dir, [sx, sy, sz] = o.from.id.split(',').map(Number), x0 = o.from.cx * CELL, W = o.from.w * CELL, along = x => o.flip ? x0 + W - x : x - x0; o.lamps = []
    for (let i = 0; i <= o.L / 192; i++) { const X = D * 192 * i; put('tube', X); for (const x of [-10, 30]) { const m = put('hatch', X + x), end = i === 0 && (x > 0) === (D > 0) ? 0 : i === Math.round(o.L / 192) && (x > 0) !== (D > 0) ? 1 : -1; if (end >= 0) this.items.at(-1).lift = end } if (i === 0 || i === Math.round(o.L / 192)) for (const l of TUBELAMPS) o.lamps.push([D * 192 * i + l[0], l[1], l[2]]) }
    for (let s = -72; s < o.L + 104; s += 8) { const a = this.way(Math.max(0, Math.min(o.L, s))), b = this.way(Math.max(0, Math.min(o.L, s + 8))), x = D * s + 10; const lo = D > 0 ? a : b, hi = D > 0 ? b : a, yaw = -Math.atan2(hi[2] - lo[2], 8), m = put('rail', D > 0 ? x : x - 8, lo[1], lo[2]); m.rotation.y = yaw; m.rotation.z = Math.atan2(hi[1] - lo[1], 8) }
    for (let s = 48; s < o.L - 30; s += 48) { const p = this.way(s); put('post', p[0] + 10, p[1], p[2]); o.lamps.push([p[0] + 10 + POSTLAMP[0], p[1] + POSTLAMP[1], p[2] + POSTLAMP[2]]) }
    for (let i = -4; i <= o.L / 48 + 4; i++) { const n = i & 1 ? 1 + 2 * (hash(sx + i * D, sy, sz, 236) & 1) : 2 * (hash(sx + i * D, sy, sz, 236) & 1); put('wall' + n, D * i * 48 - 14, 0, 5.4) }
    for (let i = -2; i <= o.L / 48 + 2; i++) { const a = sx + i * D * (o.flip ? -1 : 1); if (isBridge(a, sy + 1)) put('bridge', along(a * 48 + 22), 0, 0) }
    if (o.L > 300 && Math.random() < .45) { o.other = put('car', 0); this.items.pop(); o.meet = o.L * (.45 + Math.random() * .2) }
  }
  clear() { for (const i of this.items) this.group.remove(i.m); this.items = []; if (this.on?.other) this.group.remove(this.on.other) }
  hurry() { const o = this.on; if (o && !o.skip && o.go) { o.skip = 1; this.g.fadeTo = 1; this.g.ui.say('You close your eyes. The rails sing.', 3) } }
  get busy() { return !!this.on }
  // before the picture is drawn: the shift between where the car stands and where it is on the line
  update(dt) {
    const g = this.g, w = g.w, R = g.R, A = g.audio; let o = this.on, here = o ? w.rooms.get((o.moved ? o.to : o.from).id) : null
    if (!here) { let b = 60; for (const d of w.rooms.values()) if (d.room.type === 'tram') { const k = Math.hypot(d.org[0] + 10 - g.pl.p[0], d.org[2] + 2 - g.pl.p[2]) + Math.abs(d.org[1] - g.pl.p[1]) * 4; if (k < b) { b = k; here = d } } }
    const inside = w.cur?.type === 'tram'; this.sky = inside || w.cur?.type === 'station' ? .03 : 1; if (!here) { R.ride = null; if (this.group) this.group.visible = false; return }
    if (!this.group) this.build(); if (this.late?.length && (inside || o)) { this.late.shift()() } if (o) o = this.ride(o, dt, here) || (this.on = null)
    const flip = here.room.open === 'z1', O = R.O, G = this.group, t = o?.go ? o : null, p = t ? this.way(t.s) : [0, 0, 0]; G.visible = here.mesh.visible; G.position.set(here.org[0] - O[0] + (flip ? 20 : 0), here.org[1] - O[1], here.org[2] - O[2] + (flip ? 4 : 0)); G.rotation.y = flip ? Math.PI : 0
    const c = R.camera.position, e = [c.x - G.position.x, c.y - G.position.y, c.z - G.position.z]; this.eye.value.set(flip ? -e[0] : e[0], e[1], flip ? -e[2] : e[2]); for (const m of this.docked) m.visible = !t
    const open = t ? smooth((t.s - 12) / 20) * smooth((t.L - 12 - t.s) / 20) : 0, dim = (o?.dark ?? 1) * (1 - .62 * open); if (inside) this.sky = .03 + 2.6 * open; this.glow.value = dim * R.env.power; this.open = open
    if (!here.tramlit) { here.tramlit = here.lampsW.map(l => [...l.c]); const y = here.org[1]; for (const l of here.lampsW) { l.lo = [l.p[0] - 7, y - 1.5, here.org[2] - 1.2]; l.hi = [l.p[0] + 7, y + 4, here.org[2] + 5.2] } here.mover = [0, 1].map(() => ({ p: [0, -99, 0], c: [2.1, 1.35, .7], s: 1, r: 9, lo: [0, 0, 0], hi: [0, 0, 0], i: 0, moving: 1 })); here.lampsW.push(...here.mover) }
    here.tramlit.forEach((k, i) => { for (let j = 0; j < 3; j++) here.lampsW[i].c[j] = k[j] * dim })
    const L = (t ? t.lamps : TUBELAMPS).map(q => [q[0] - p[0], q[1] - p[1], q[2] - p[2]]).sort((a, b) => Math.abs(a[0] - 10) - Math.abs(b[0] - 10)); here.mover.forEach((l, i) => { const q = L[i], y = here.org[1]; if (!q || Math.abs(q[0] - 10) > 26) { l.p[1] = -99; return } l.p = [here.org[0] + (flip ? 20 - q[0] : q[0]), y + q[1], here.org[2] + (flip ? 4 - q[2] : q[2])]; l.lo = [l.p[0] - 9, y - 3, l.p[2] - 7]; l.hi = [l.p[0] + 9, y + 6, l.p[2] + 7] })
    if (!t) { R.ride = null; return }
    o.up = Math.min(1, (o.up || 0) + dt * .3); for (const { m, q, lift } of this.items) { if (lift !== undefined) q[1] = 4.8 * (lift ? smooth((t.s - t.L + 110) / 45) : smooth(o.up)); const x = q[0] - p[0]; m.visible = x > -230 && x < 230; if (m.visible) m.position.set(x, q[1] - p[1], q[2] - p[2]) }
    if (t.other) { const s = t.meet + (t.meet - t.s) * .9, a = this.way(Math.max(30, Math.min(t.L - 30, s))), x = a[0] - p[0]; t.other.visible = Math.abs(x) < 200 && s > 30 && s < t.L - 30; t.other.position.set(x, a[1] - p[1], a[2] - p[2] - 4.6); if (!t.met && Math.abs(x) < 9) { t.met = 1; A.noise(null, .3, 1.5, 420, .6, 'bandpass', .4, .25, 160); g.ui.say('A tram goes by the other way. Every lamp is lit. Every seat is empty.', 6) } }
    const k = flip ? -1 : 1; R.ride = [t.from.cx * CELL - here.org[0] + p[0] * k, p[1], p[2] * k]
  }
  ride(o, dt, here) { // returns the ride, or nothing when it is over
    const g = this.g, w = g.w, A = g.audio, P = g.pl.p; o.t += dt
    if (!o.go) { // the door closes, the lamps drop out for a moment, and in the dark he is moved
      const d = w.doors.get(doorsOf(o.moved ? o.to : o.from)[0].key); if (!o.moved) { if (d && d.t > .01) return o; if (w.cur?.id !== o.from.id) { w.hold = null; delete g.save.doors[doorsOf(o.to)[0].key]; return } if (this.late?.length || !w.rooms.has(o.to.id)) { if (o.t > 40) { w.hold = null; g.ui.say('The motors hum, and think better of it.'); return } return o }
        const dx = (o.to.cx - o.from.cx) * CELL; P[0] += dx; if (g.sit) { g.sit.back[0] += dx } o.moved = 1; o.wait = 0; o.dark = .02; w.cur = o.to; w.hold = null; A.clunk(null); return o }
      o.wait += dt; o.dark = o.wait < 1.1 ? .02 : o.wait < 1.6 ? Math.sin(o.wait * 60) > 0 ? .7 : .1 : 1; if (o.wait > 1.8) { o.go = 1; this.lay(); g.R.light.solo(here, w.rooms.values()); A.clunk(null); A.tone(null, .06, 5, 48, 120, 'sawtooth', .4, 1.4); g.ui.say(`"Next stop: ${o.name}."`, 5) } return o
    }
    if (o.skip === 1 && g.fade > .97) { o.skip = 2; o.s = Math.max(o.s, o.L - 9); o.v = 3; g.fadeTo = 0 }
    const a = 1.25, left = o.L - o.s; o.v = Math.min(o.v + a * .85 * dt * ((o.up || 0) > .75 ? 1 : 0), o.V, Math.sqrt(2 * a * Math.max(0, left)) + .12); o.s = Math.min(o.L, o.s + o.v * dt); const f = o.v / 21
    if ((o.hum -= dt) < 0) { o.hum = .45; A.noise(null, .035 + .11 * f, 1.1, 120 + 260 * f, .6, 'lowpass', .3, .35); A.tone(null, .012 + .018 * f, .9, 62 + 190 * f, 62 + 190 * f, 'sawtooth', .3, .3); if (this.open > .5) A.noise(null, .05 * f, 1.2, 700, .5, 'bandpass', .5, .5, 500) }
    if ((o.clack += o.v * dt) > 8) { o.clack -= 8; A.noise(null, .05 + .06 * f, .05, 480, 1, 'lowpass', .4); setTimeout(() => A.noise(null, .04 + .05 * f, .05, 400, 1, 'lowpass', .4), 130) }
    const say = (o.s / o.L > .3 && !o.said) || (o.said === 1 && o.L > 500 && o.s / o.L > .62); if (say && !o.skip) { g.ui.say(o.lines[o.said++], 7); A.tone(null, .02, .3, 520, 500, 'sine', .5, .05) }
    g.shake = Math.max(g.shake, .05 + .1 * f); g.lean = this.lean = Math.sin(o.s / 23) * .008 * f + Math.sin(g.t * 2.1) * .0025 * f
    if (left < 9 && g.R.light.alone) { g.R.light.solo(null, w.rooms.values()); for (const d of w.doors.values()) w.stamp(d) }
    if (left > .02) return o
    g.lean = 0; this.clear(); const d = w.doors.get(doorsOf(o.to)[0].key); g.save.doors[doorsOf(o.to)[0].key] = 0; if (d && d.target < .5) { w.toggle(d); A.door(d.p) } A.clunk(null); const q = o.to.id.split(',').map(Number); g.ui.say(`${cap(o.name)}. Deck ${o.to.cy}.`, 5); g.store()
  }
}
export const carAt = st => { const [x, y, z] = st.id.split(',').map(Number); return layout(x, y, z === VOID_Z ? z - 1 : z + 1).rooms.find(r => r.type === 'tram') }
