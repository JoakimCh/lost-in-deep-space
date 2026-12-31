// The ship's cats. Strays keep to the room they are met in. The first one he feeds remembers him: it turns up again,
// watches him from a distance, and after the
// third meal it goes where he goes. It walks in his own footsteps (`trail`), so it never needs to find a way. It cannot
// climb ladders and will not get wet: it stays
// behind, and some time later it comes round the corner after all, by ways of its own. It looks at what moves behind
// the walls before he can hear it, and runs from it.
// It cannot be hurt and never starves. What is saved is only { c: coat, n: meals, h: when it last ate }, never where it
// is.
import { pose } from '../render/poses.js'
import { M } from '../ship/geo.js'
import { inst, start } from './insects.js'
import { Herd } from './fauna.js'
import { OPT } from '../ship/core.js'
import { chanceOf, luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'
import { crowd, four } from '../lib/geometry.js'

const luck = luckOf('cats')
const TAU = Math.PI * 2
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2])

// rig: which part (0 trunk, 1 front leg, 2 back leg, 3 tail, 4 head, 5 eye), how far along it, step offset. a: step
// phase, walking 0-1, pose (0 up, 1 sitting, 2 loaf, 3 curled up), where the head looks.
const POSE = pose(`
  fn poseicat(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f {
    let P = 1. - isN;
    let part = i32(r.x + .5);
    let sit = max(0., 1. - abs(a.z - 1.));
    let down = clamp(a.z - 1., 0., 1.);
    let curl = clamp(a.z - 2., 0., 1.);
    let u = r.y;
    let still = 1. - a.y;
    let sd = sign(p.x);
    let th = .8 * sit;
    let ct = cos(th);
    let st = sin(th);
    var q = p;
    let hip = vec2f(.2, -.13);
    let to = vec2f(.2 - .095 * sit - .15 * down, -.13 + .03 * sit);
    if (part == 0) {
      if (isN < .5) {
        let b = q.yz - hip;
        q = vec3f(q.x * (1. + .025 * still * sin(a.x) + .16 * down), to.x + b.x * ct + b.y * st, to.y + b.y * ct -
          b.x * st);
        q.y += sin(a.x * 2.) * .004 * a.y;
      } else {
        q = vec3f(q.x, q.y * ct + q.z * st, q.z * ct - q.y * st);
      }
    } else if (part == 1) {
      if (isN < .5) {
        let c = sin(a.x + r.z);
        q.z += c * u * .075 * a.y - .045 * sit * (1. - u) - .03 * sit * u + down * u * .02;
        q.x *= 1. - .4 * curl;
        q.y = q.y * (1. + .3 * sit - .68 * down) + max(0., cos(a.x + r.z)) * u * .035 * a.y;
      }
    } else if (part == 2) {
      if (isN < .5) {
        let c = sin(a.x + r.z);
        let f = max(sit, down);
        q.z += c * u * .075 * a.y + (.045 + .1 * u) * f - .02 * down;
        q.x *= 1. + .3 * f - .75 * curl;
        q.y = q.y * (1. - .42 * f) + max(0., cos(a.x + r.z)) * u * .035 * a.y;
      }
    } else if (part == 3) {
      let L = .31;
      let s = max(sit, down);
      let a0 = .75;
      let a1 = .9 - .5 * u;
      let al = a0 + a1 * u;
      let sway = sin(a.x * .5 + u * 2.2) * u;
      let up = vec3f(sway * .05, .245 + (cos(a0) - cos(al)) / a1 * L, -.195 - (sin(al) - sin(a0)) / a1 * L);
      let bt = max(.02, 2.5 * u + sway * .22);
      let lay = vec3f((1. - cos(bt)) / 2.5 * L, .02 + .08 * pow(max(0., 1. - u * 3.6), 2.), to.y - .075 - sin(bt) /
        2.5 * L);
      let ring = vec3f(-.045 * u, .03, -.2 - u * .3);
      let nu = vec3f(p.x, p.y * cos(al), p.y * sin(al));
      let nl = vec3f(p.x * cos(bt), p.y, p.x * sin(bt));
      let nr = vec3f(p.x, p.y, 0.);
      q = mix(mix(nu, nl, s), nr, curl) + P * mix(mix(up, lay, s), ring, curl);
    } else {
      let N = vec3f(0., .325, .205);
      var h = p - N * P;
      if (part == 5) { h = mix(h, h * vec3f(.6, .7, .55), clamp((curl - .5) * 2., 0., 1.) * P); }
      let cy = cos(a.w);
      let sy = sin(a.w);
      h = vec3f(h.x * cy + h.z * sy, h.y, h.z * cy - h.x * sy);
      let b = N.yz - hip;
      q = h + P * vec3f(0., to.x + b.x * ct + b.y * st + .012 * sit - .06 * curl + sin(a.x * 2.) * .003 * a.y,
        to.y + b.y * ct - b.x * st + .01 * sit);
    }
    if (curl > .001) {
      let k = curl / .105;
      let f = select(q.z, clamp(p.z, -.2, .24), isN > .5 && part != 3) * k;
      let c = cos(f);
      let s = sin(f);
      if (isN < .5) {
        q = vec3f((1. - c) / k + q.x * c - curl * .105, q.y, s / k - q.x * s);
      } else {
        q = vec3f(q.x * c + q.z * s, q.y, q.z * c - q.x * s);
      }
    }
    let c = cos(ip.w);
    let s = sin(ip.w);
    return vec3f(c * q.x + s * q.z, q.y, c * q.z - s * q.x) + ip.xyz * P;
  }
`)

const NO = { rust: 0, grow: 0 }

const soft = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

const blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

// Coats: colour of the back, of the stripes, of the belly; white bib and paws; eyes
export const COATS = [
  // brown tabby
  { back: [1.55, 1.3, 1.02], bar: [.42, .34, .27], belly: [2.3, 2, 1.65], white: 0 },
  // ginger with a white bib
  { back: [2.5, 1.32, .55], bar: [1.5, .66, .22], belly: [3.2, 2.4, 1.6], white: 1 },
  // black with white paws
  { back: [.3, .28, .28], bar: [.2, .19, .19], belly: [.36, .33, .32], white: 1 },
  { back: [1.15, 1.2, 1.3], bar: [.66, .7, .78], belly: [1.7, 1.75, 1.8], white: 0 } // grey
]

const BODY = [[-.212, .252, .004, .004], [-.2, .25, .034, .036], [-.165, .243, .054, .06], [-.11, .235, .06, .067], [
  -.04,
  .229,
  .058,
  .068
], [.04, .226, .058, .07], [.1, .234, .056, .072], [.145, .256, .05, .06], [.18, .289, .042, .046], [.208, .316, .034,
  .036]]

const row = v => {
  const n = BODY.length - 1
  const x = clamp(v, 0, 1) * n
  const i = Math.min(n - 1, x | 0)
  const t = x - i
  const p = k => BODY[clamp(k, 0, n)]
  return [0, 1, 2, 3].map(k => {
    const a = p(i - 1)[k]
    const b = p(i)[k]
    const c = p(i + 1)[k]
    const d = p(i + 2)[k]
    return b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
  })
}

function build(k, low) {
  const C = COATS[k]
  const g = start(520 + k)
  const rig = []
  const W = [3.9, 3.8, 3.6]
  const fur = (c = C.back) => g.set(M.FUR, c, NO)
  const part = (n, id, f) => {
    for (let i = n; i < g.n; i++) {
      const q = f ? f(i) : [0, 0]
      rig[i * 4] = id
      rig[i * 4 + 1] = q[0]
      rig[i * 4 + 2] = q[1]
    }
  }
  g.low = low
  // the colour at a place on the body: stripes across the back, light underneath, a bib at the front
  const at = (x, y, z, cy) => {
    const under = soft(.1, -.75, (y - cy) / .068)
    const bar = soft(.35, .75, Math.sin(z * 88 + Math.sin(z * 31 + Math.abs(x) * 40) * 1.3)) *
      soft(-.55, .1, (y - cy) / .068)
    const spine = soft(.012, .004, Math.abs(x)) * soft(.6, .9, (y - cy) / .068)
    let c = blend(blend(C.back, C.bar, Math.max(bar * .85, spine * .8)), C.belly, under)
    if (C.white) c = blend(c, W, soft(.1, .17, z) * soft(.55, -.25, (y - cy) / .055))
    return c
  }
  let n = g.n
  fur()
  g.sheet(low ? 14 : 22, low ? 22 : 40, (u, v) => {
    const [z, y, a, b] = row(v)
    const t = u * TAU
    return [Math.cos(t) * a, y + Math.sin(t) * b, z]
  }, 1)
  g.paint(n, (u, v) => {
    const [z, y, a, b] = row(v)
    const t = u * TAU
    return at(Math.cos(t) * a, y + Math.sin(t) * b, z, y)
  })
  part(n, 0)
  for (const [id, z, phL, phR] of [[1, .112, 0, Math.PI], [2, -.13, Math.PI + .5, .5]]) {
    for (const s of [-1, 1]) {
      // rows from the top: height, half width, half depth, forward
      const R = id === 1
        ? [[.262, .008, .012, -.004], [.245, .026, .036, -.004], [.2, .028, .034, -.006], [.15, .0205, .023, -.008], [
          .1,
          .0165,
          .0175,
          -.002
        ], [.05, .0145, .0145, -.004], [.026, .0165, .019, .004], [.01, .0185, .026, .012], [0, .016, .023, .012]]
        : [[.272, .01, .015, -.01], [.25, .03, .05, .005], [.2, .034, .06, .015], [.155, .028, .046, .016], [.115, .019,
          .026, -.008], [.085, .0145, .0175, -.034], [.05, .0135, .0145, -.03], [.024, .016, .02, -.016], [.01, .0185,
          .028, -.004], [0, .016, .025, -.004]]
      const X = id === 1 ? .034 : .036
      const pick = v => {
        const m = R.length - 1
        const x = v * m
        const i = Math.min(m - 1, x | 0)
        const t = soft(0, 1, x - i) * .4 + (x - i) * .6
        return blend(R[i], R[i + 1], t)
      }
      n = g.n
      fur()
      g.sheet(low ? 9 : 12, low ? 16 : 24, (u, v) => {
        const [y, a, b, f] = pick(v)
        const t = u * TAU
        return [s * X + Math.cos(t) * a, y, z + f + Math.sin(t) * b]
      })
      g.paint(n, (u, v) => {
        const [y] = pick(v)
        const bar = soft(.3, .8, Math.sin(y * 130)) * soft(.05, .1, y)
        return C.white && y < (id === 1 ? .075 : .05)
          ? W
          : blend(blend(C.back, C.bar, bar * .7), C.belly, soft(.09, .03, y) * .4)
      })
      part(n, id, i => [1 - g.pos[i * 3 + 1] / .2, s < 0 ? phL : phR])
    }
  }
  n = g.n
  fur()
  g.sheet(low ? 7 : 9, low ? 12 : 20, (u, v) => {
    const t = u * TAU
    const r = .0165 * (1.05 - v * .3) * Math.sqrt(Math.max(0, 1 - Math.pow(v, 14)))
    return [-Math.cos(t) * r, Math.sin(t) * r, -v * .31]
  })
  g.paint(n, (u, v) => v > .86 ? (C.white ? W : C.bar) : blend(C.back, C.bar, soft(.2, .7, Math.sin(v * 34))))
  {
    const m = n
    part(n, 3, i => [-g.pos[i * 3 + 2] / .31, 0])
    for (let i = m; i < g.n; i++) g.pos[i * 3 + 2] = 0
  }
  // head: skull, cheeks and muzzle in one skin
  n = g.n
  const Y = .338
  const Z = .232
  const head = (u, v) => {
    const t = u * TAU
    const e = v * Math.PI
    const z = -Math.cos(e)
    const q = Math.sin(e)
    const f = soft(.25, .95, z)
    const dn = Math.max(0, -Math.sin(t))
    return [Math.cos(t) * q * (.05 - .013 * f + .004 * Math.exp(-((z - .15) ** 2) * 9)),
      Y + Math.sin(t) * q * (.0445 - .013 * f) - f * .011 - dn * q * .002, Z + z * (.045 + .01 * f)]
  }
  fur()
  g.sheet(low ? 16 : 26, low ? 12 : 20, head)
  g.paint(n, (u, v) => {
    const [x, y, z] = head(u, v)
    const h = (y - Y) / .04
    const fz = (z - Z) / .05
    const bar = soft(.2, .7, Math.cos(x * 420)) * soft(.25, .5, h) * soft(-.6, .1, fz)
    const eye = soft(.25, .6, Math.sin(y * 300 + 1)) * soft(.022, .034, Math.abs(x)) * .6
    let c = blend(C.back, C.bar, Math.max(bar, eye))
    c = blend(c, C.belly, soft(-.1, -.45, h) * soft(-.2, .5, fz))
    return C.white
      ? blend(c, W, soft(.012, .002, Math.abs(x) - Math.max(0, -h) * .022) * soft(.3, .7, fz) +
        soft(-.2, -.5, h) * soft(.1, .5, fz))
      : c
  })
  for (const s of [-1, 1]) {
    const e0 = (u, v, k) => {
      const w = (1 - v) ** .8 * .0205 * k
      const x = (u - .5) * 2
      return [s * (.029 + v * .009) + x * w, Y + .028 + v * .043 * k - (1 - v) * Math.abs(x) * .006,
        Z - .006 - v * .004 - (1 - x * x) * .010 * (1 - v)]
    }
    fur(C.back)
    g.sheet(6, 5, (u, v) => e0(1 - u, v, 1))
    g.set(M.FLESH, [1.5, .95, .85], NO).sheet(6, 5, (u, v) => {
      const p = e0(u, v, .86)
      p[2] += .0022
      return p
    })
    g.set(M.FUR, C.white ? W : C.belly, NO).blob(s * .0085, Y - .021, Z + .047, .0105, .0085, .009, 10, 0)
    g.set(M.CERAMIC, [2.6, 2.6, 2.4], { ...NO, ex: 2 })
    if (!low) {
      for (let i = 0; i < 4; i++) {
        g.cyl([s * .012, Y - .021 + i * .0015, Z + .05], [s * (.055 + (i % 2) * .008), Y - .03 + i * .009,
          Z + .044 - i * .003], .00045, .0002, 3, false)
      }
    }
  }
  g.set(M.FLESH, [2.1, 1.1, 1.05], NO).blob(0, Y - .0125, Z + .0545, .0042, .0032, .0032, 8, 0)
  part(n, 4)
  n = g.n
  for (const s of [-1, 1]) {
    g.set(M.CERAMIC, k === 2 ? [1.5, 1.15, .22] : [.95, 1.2, .35], { ...NO, ex: 2 }).blob(s * .0205, Y + .005,
      Z + .0395, .0095, .0088, .007, 12, 0)
    g.set(M.EYE, [1, 1, 1], NO).blob(s * .0217, Y + .005, Z + .0446, .0034, .0066, .0028, 8, 0)
  }
  part(n, 5)
  return inst(g, rig)
}

const LIKES = [['rat', 'rat'], ['fish', 'fish'], ['can', 'ration can']]
const NOT = ['drift', 'tram', 'lift', 'duct', 'ladder', 'freezer']

export class Cats {
  constructor(game) {
    Object.assign(this, { g: game, w: game.w, herds: {}, strays: [], me: null, list: [], trail: [], n: 0, back: 12,
      t: 0, chk: 0, buf: [] })
    game.w.listeners.push((e, d) => {
      if (e !== 'unload') return
      this.strays = this.strays.filter(a => a.d !== d)
      if (this.me && !this.w.rooms.has(this.w.roomAtPos(...this.me.p)?.id)) this.leave(15)
    })
  }

  get known() {
    return this.g.save.cat
  }
  get friend() {
    return this.known?.n > 2
  }
  herd(c) {
    return this.herds[c] ||= new Herd(this.g.R, 'c', 3, build(c, this.g.R.t.low), POSE)
  }

  make(c, p) {
    return { c, p: [...p], yaw: luck.f() * TAU, ph: luck.f() * 6, v: 0, pose: 0, want: 0, look: 0, rest: 0, t: 0,
      st: 'idle', path: [], n: -1, luck: luck.split() }
  }

  leave(t) {
    this.me = null
    this.back = t
  }

  unseen(p) {
    const r = this.w.roomAtPos(...p)
    if (!r || !this.w.visible.has(r.id)) return true
    const P = this.g.pl.p
    const d = this.g.pl.dir()
    const v = [p[0] - P[0], p[2] - P[2]]
    const l = Math.hypot(...v)
    return l > 5 && (v[0] * d[0] + v[1] * d[2]) / l < -.1
  }

  // ---- where he has walked
  steps() {
    const P = this.g.pl.p
    const T = this.trail
    const z = T.at(-1)
    const d = z ? Math.hypot(P[0] - z.p[0], P[1] - z.p[1], P[2] - z.p[2]) : 9
    if (d > 4) {
      this.n += 3
      this.trail = [{ p: [...P], n: this.n, r: this.w.cur?.id }]
      return
    }
    if (d < .45 || this.g.pl.onLadder || !this.g.pl.gnd && Math.abs(P[1] - z.p[1]) < .6) {
      return
    }
    const d2 = this.w.rooms.get(this.w.cur?.id)
    const wet = d2?.wet && this.w.level(d2) > .03
    T.push({ p: [...P], n: ++this.n, wet, r: this.w.cur?.id })
    if (T.length > 90) T.shift()
  }

  point(n) {
    const T = this.trail
    return T.length ? T[n - T[0].n] : null
  }

  appear() { // somewhere on the way he came, where he is not looking
    const T = this.trail
    const P = this.g.pl.p
    let L = 0
    for (let i = T.length - 1; i > 0; i--) {
      const a = T[i]
      const b = T[i - 1]
      L += flat(a.p, b.p)
      if (a.wet || Math.abs(a.p[1] - P[1]) > .7) return false
      if (L > 7 && flat(b.p, P) > 5 && this.w.rooms.has(b.r) && this.unseen(b.p)) {
        const c = this.me = this.make(this.known.c, b.p)
        c.n = b.n
        c.yaw = Math.atan2(a.p[0] - b.p[0], a.p[2] - b.p[2])
        c.st = 'follow'
        c.stay = 90
        return true
      }
      if (L > 30) return false
    }
    return false
  }

  // ---- getting about
  turn(a, y, dt, k = 8) {
    a.yaw += wrap(y - a.yaw) * Math.min(1, dt * k)
  }

  // straight at a point. false: something is in the way (a door that has closed)
  go(a, to, speed, dt) {
    a.want = 0
    if (a.pose > .35) {
      a.v = 0
      return true
    }
    const y = Math.atan2(to[0] - a.p[0], to[2] - a.p[2])
    this.turn(a, y, dt, 9)
    a.v += (speed - a.v) * Math.min(1, dt * 5)
    const l = flat(a.p, to)
    const m = Math.min(l, a.v * dt)
    const x = a.p[0] + (l ? (to[0] - a.p[0]) / l * m : 0)
    const z = a.p[2] + (l ? (to[2] - a.p[2]) / l * m : 0)
    for (const o of this.w.doors.values()) {
      if (o.leaf && (o.t < .6 || o.big && !o.dead)) {
        const b = this.w.box(o)
        if (x > b[0] - .22 && x < b[3] + .22 && z > b[2] - .22 && z < b[5] + .22 && a.p[1] + .2 > b[1] &&
          a.p[1] < b[4])
        {
          a.v = 0
          return false
        }
      }
    }
    a.p[0] = x
    a.p[2] = z
    a.p[1] += clamp(to[1] - a.p[1], -2.4 * dt, 2.4 * dt)
    a.ph += a.v * dt * 15
    a.rest = 0
    return true
  }

  nav(a, to) {
    const d = this.w.rooms.get(this.w.roomAtPos(...a.p)?.id)
    if (!d || this.w.roomAtPos(...to)?.id !== d.id) return null
    return this.g.robots.way(d, a.p, to)
  }

  walk(a, speed, dt) {
    if (!a.path.length) return true
    const ok = this.go(a, a.path[0], speed, dt)
    if (flat(a.p, a.path[0]) < .12) a.path.shift()
    return ok
  }

  join(a) { // back to his footsteps, from anywhere in the same room
    const r = this.w.roomAtPos(...a.p)?.id
    const T = this.trail
    for (let i = T.length - 1; i >= 0; i--) {
      if (T[i].r === r && !T[i].wet) {
        const p = this.nav(a, T[i].p)
        if (!p) return false
        a.path = p
        a.n = T[i].n
        return true
      }
    }
    return false
  }

  // ---- what it notices
  uneasy(a) { // [where, how far it dares to let it come]
    const near = (L, r, flee) => {
      for (const q of L) {
        if (q.st !== 'dead' && q.p && Math.abs(q.p[1] - a.p[1]) < 2.5) {
          const d = flat(q.p, a.p)
          if (d < r) return [q.p, d < flee]
        }
      }
    }
    return near(this.g.walkers.list, 15, 7) || near(this.g.brood.live, 9, 2.6) || near(this.g.weavers.list, 9, 4)
  }

  update(dt) {
    const g = this.g
    const s = g.save
    const P = g.pl.p
    this.steps()
    if ((this.t -= dt) < 0) {
      this.t = 1
      this.stray()
    }
    const K = s.cat
    if (K && !this.me && s.hours > (K.off || 0) && (this.back -= dt) < 0) {
      this.back = this.appear() ? 0 : 3
    }
    this.strays = this.strays.filter(a => flat(a.p, P) < 30 && Math.abs(a.p[1] - P[1]) < 6)
    for (const a of this.strays) this.idle(a, dt)
    if (this.me) this.mine(this.me, dt)
    const L = this.list = this.me ? [...this.strays, this.me] : this.strays
    const O = g.R.O
    for (const a of L) {
      a.pose += clamp(a.want - a.pose, -dt * 2.4, dt * (a.pose < 1 ? 2 : 1.1))
      if (a.v < .05) a.ph += dt * (a.st === 'stare' ? 3.4 : 1.5)
      a.look += (clamp(a.see || 0, -1.25, 1.25) * (a.pose > 2.4 ? 0 : 1) - a.look) * Math.min(1, dt * 5)
    }
    for (let c = 0; c < COATS.length; c++) {
      const M = L.filter(a => a.c === c)
      if (!M.length && !this.herds[c]) continue
      const H = this.herd(c)
      crowd(H, M, (a, P, A, i) => {
        four(P, i, a.p[0] - O[0], a.p[1], a.p[2] - O[2], a.yaw)
        four(A, i, a.ph, Math.min(1, a.v / .5), a.pose, a.look)
      })
    }
  }

  settle(a, dt, q, long = 1) {
    a.v = 0
    a.rest += dt
    a.want = a.rest < 1.4 ? 0 : a.rest < 15 * long ? 1 : a.rest < 45 * long ? 2 : 3
    if (q) {
      const e = wrap(Math.atan2(q[0] - a.p[0], q[2] - a.p[2]) - a.yaw)
      a.see = e
      if (Math.abs(e) > 1.3 && a.pose < 1.5) this.turn(a, a.yaw + e, dt, 2.5)
    } else {
      a.see = Math.sin(a.ph * .17) * .7
    }
  }

  stray() {
    if (this.strays.length > 1 || this.g.save.hours < (this.g.save.felt.nocats || 0) ||
      luck.f() > .1 * Math.min(1.5, OPT.creatures))
    {
      return
    }
    const P = this.g.pl.p
    const R = [...this.w.rooms.values()].filter(d =>
      Math.abs(d.org[1] - P[1]) < 1 && !d.wet && !d.brood && !d.room.web && !d.room.odd && !NOT.includes(d.room.type) &&
      !this.w.visible.has(d.id) && !this.strays.some(a => a.d === d)
    )
    const d = luck.pick(R)
    if (!d || luck.f() > { kept: .15, worn: .7, green: .8, foul: .8 }[d.cond]) return
    const { nx, nz, b } = this.g.robots.grid(d)
    for (let k = 0; k < 20; k++) {
      const i = luck.f() * nx * nz | 0
      if (b[i]) continue
      let c = chanceOf('coat of a cat', d.room.cx / 12 | 0, d.room.cy, d.room.cz / 12 | 0) * COATS.length | 0
      if (c === this.known?.c) c = (c + 1) % COATS.length
      const a = this.make(c, this.g.robots.mid(d, i))
      a.d = d
      a.rest = luck.f() * 60
      a.want = a.pose = a.rest > 45 ? 3 : a.rest > 15 ? 2 : 1
      a.t = 5 + luck.f() * 20
      this.strays.push(a)
      return
    }
  }

  idle(a, dt) { // one that does not know him
    if (a.st === 'bolt') return this.bolt(a, dt)
    const P = this.g.pl.p
    const d = flat(a.p, P)
    a.t -= dt
    if (a.st === 'walk') {
      const sp = d < 2.2 && this.g.pl.moving > 2 ? 2.4 : .75
      if (!this.walk(a, sp, dt) || !a.path.length) {
        a.st = 'idle'
        a.path = []
        a.t = 8 + a.luck.f() * 30
      }
      a.see = 0
      return
    }
    this.settle(a, dt, d < 7 ? P : null, 1)
    if (d < 7 && a.want > 2) a.want = 2
    if (d < 1.9 && this.g.pl.moving > 2) a.t = Math.min(a.t, 0)
    if (a.t < 0) {
      a.t = 6
      const { nx, nz, b } = this.g.robots.grid(a.d)
      const i = a.luck.f() * nx * nz | 0
      if (!b[i]) {
        const p = this.nav(a, this.g.robots.mid(a.d, i))
        if (p) {
          a.path = p
          a.st = 'walk'
          if (d < 12 && a.luck.chance(.25)) this.g.audio.meow(a.p)
        }
      }
    }
  }

  mine(a, dt) {
    const g = this.g
    const s = g.save
    const P = g.pl.p
    const d = flat(a.p, P)
    const level = Math.abs(a.p[1] - P[1]) < 1.2
    const A = g.audio
    a.t -= dt
    this.chk -= dt
    if (a.st === 'bolt') return this.bolt(a, dt)
    if (d > 28 || !level && a.away > 20) { if (this.unseen(a.p)) return this.leave(20 + a.luck.f() * 30) }
    a.away = level ? 0 : (a.away || 0) + dt
    if (this.chk < 0) {
      this.chk = .5
      const q = this.uneasy(a)
      const loud = (g.uproar || 0) > .5 && d < 14
      if (q?.[1] || loud) {
        if (a.st !== 'flee') {
          a.st = 'flee'
          a.path = []
          if (q) A.hiss(a.p)
        }
      } else if (q && d < 6) {
        if (a.st !== 'stare') A.noise(a.p, .03, .5, 900, 1, 'bandpass', .3, .1)
        a.st = 'stare'
        a.at = q[0]
        a.t = 1.2
      } else if (a.st === 'follow' && a.rest > 1 && this.friend) this.whim(a)
    }
    if (a.st === 'flee') {
      a.see = 0
      const back = a.path.length ? null : this.point(a.n - 1)
      let ok = true
      if (a.path.length) {
        ok = this.walk(a, 4.2, dt)
      } else if (back) {
        ok = this.go(a, back.p, 4.2, dt)
        if (flat(a.p, back.p) < .15) a.n--
      } else {
        ok = false
      }
      if (this.unseen(a.p) && d > 6 || !ok && this.unseen(a.p)) {
        return this.leave(45 + a.luck.f() * 50)
      }
      if (!ok) {
        this.settle(a, dt, null)
        if ((g.uproar || 0) < .1 && !this.uneasy(a)) {
          a.st = 'follow'
          a.n = -1
        }
      }
      return
    }
    if (a.st === 'stare') {
      if (a.t < 0) a.st = 'follow'
      a.v = 0
      a.want = 1
      a.rest = 5
      const e = wrap(Math.atan2(a.at[0] - a.p[0], a.at[2] - a.p[2]) - a.yaw)
      a.see = e
      if (Math.abs(e) > .5) this.turn(a, a.yaw + e, dt, 4)
      return
    }
    if (a.st === 'nothing') {
      a.v = 0
      a.want = 1
      a.see = -1 + 2 * soft(5, 13, 16 - a.t)
      if (a.t < 0) {
        a.st = 'follow'
        a.rest = 2
      }
      return
    }
    if (a.st === 'eat') {
      a.v = 0
      a.want = 0
      a.see = 0
      if (a.t < 0) {
        a.st = 'follow'
        a.rest = 0
        a.n = -1
      }
      return
    }
    if (a.st === 'bed') {
      a.v = 0
      a.want = d < 1.5 && a.t < 0 ? 2 : 3
      a.see = 0
      if (d > 3.5 && a.t < 0) {
        a.st = 'follow'
        a.n = -1
        a.rest = 0
      }
      return
    }
    if (a.st === 'hunt') {
      const r = a.rat
      if (a.t < 0 || !g.fauna.rats.list.includes(r)) {
        a.st = 'follow'
        a.n = -1
        a.path = []
        return
      }
      a.see = 0
      if ((a.re = (a.re || 0) - dt) < 0) {
        a.re = .35
        a.path = this.nav(a, r.p) || []
      }
      if (a.path.length < 2) a.path = [[r.p[0], a.p[1], r.p[2]]]
      this.walk(a, 3.4, dt)
      if (flat(a.p, r.p) < .38) {
        g.fauna.rats.list = g.fauna.rats.list.filter(x => x !== r)
        A.squeak(r.p)
        s.cat.h = s.hours
        a.st = 'eat'
        a.t = 7
        a.path = []
      }
      return
    }
    // going where he goes
    a.see = 0
    const here = this.w.roomAtPos(...a.p)?.id === this.w.cur?.id
    const shy = !this.friend
    const stop = (a.v > .1 ? 1.7 : 3) + (shy ? 1.2 : 0)
    if (shy && (a.stay -= dt) < 0 && this.unseen(a.p)) {
      return this.leave(150 + a.luck.f() * 150)
    }
    if (level && d < stop && (here || d < .9)) {
      a.path = []
      a.stuck = 0
      return this.settle(a, dt, P, g.sit ? .5 : 1)
    }
    if (a.wait > 0) {
      a.wait -= dt
      this.settle(a, dt, a.at)
      a.see = 0
      return
    }
    let ok = true
    const run = d > 6 ? 3.5 : Math.max(1.3, Math.min(3, (g.pl.moving || 0) + .3))
    if (a.path.length) {
      ok = this.walk(a, run, dt)
    } else {
      const q = a.n > 0 && this.point(a.n)
      if (!q || flat(a.p, q.p) > 1.4) { ok = this.join(a) }
      else {
        const m = this.point(a.n + 1)
        if (!m) return this.settle(a, dt, P)
        if (m.wet || Math.abs(m.p[1] - a.p[1]) > .7) {
          ok = false
        } else {
          ok = this.go(a, m.p, run, dt)
          if (flat(a.p, m.p) < .13) a.n++
        }
        if (!ok) a.at = m.p
      }
    }
    if (ok) {
      a.stuck = 0
    } else {
      a.wait = 1
      a.stuck = (a.stuck || 0) + 1
      if (a.stuck === 2 || a.stuck === 9) A.meow(a.p)
      if (a.stuck > 25 && this.unseen(a.p)) this.leave(20 + a.luck.f() * 20)
    }
  }

  // Shot at, or struck at. Nothing ever hits it: it is out of the room at once, and stays away for some hours
  spook(a) {
    const g = this.g
    const s = g.save
    const K = s.cat
    const LEFT = ['Eight', 'Seven', 'Six', 'Five', 'Four', 'Three', 'Two', 'One']
    if (a.st === 'bolt') return
    g.audio.hiss(a.p)
    after(() => g.audio.meow(a.p), 160)
    a.st = 'bolt'
    a.pose = a.want = 0
    a.v = 3
    a.re = 0
    a.path = this.out(a)
    if (a === this.me) {
      K.off = s.hours + 4 + a.luck.f() * 3
    } else {
      s.felt.nocats = s.hours + 2
    }
    const n = s.felt.nine = (s.felt.nine || 0) + 1
    g.ui.say(
      LEFT[n - 1]
        ? `Nothing there but the place where it was. ${LEFT[n - 1]} left.`
        : 'It should not be possible. You stop counting.',
      6
    )
  }

  // something stands between him and it
  hidden(p) {
    const P = this.g.pl.p
    const e = [P[0], P[1] + this.g.pl.h, P[2]]
    const v = [p[0] - e[0], p[1] + .15 - e[1], p[2] - e[2]]
    const l = Math.hypot(...v)
    return this.w.ray(e, v.map(x => x / l), l)[0] < l - .3
  }

  out(a) { // through an open door, away from him; or the far corner
    const w = this.w
    const r = w.roomAtPos(...a.p)
    const P = this.g.pl.p
    const d = r && w.rooms.get(r.id)
    if (!d) return []
    let best = []
    let m = 1e9
    for (const o of w.doors.values()) {
      if (o.lock || o.kind === 'pane' || o.kind === 'vent' || o.kind === 'fan' || o.leaf && o.t < .7 ||
        o.ra?.id !== r.id && o.rb?.id !== r.id || Math.abs(o.p[1] - a.p[1]) > 1)
      {
        continue
      }
      const i = o.ax === 'x' ? 0 : 2
      const k = Math.sign(o.p[i] - (d.org[i] + d.size[i] / 2))
      const q = l => {
        const v = [o.p[0], a.p[1], o.p[2]]
        v[i] += k * l
        return v
      }
      const c = flat(a.p, o.p) - 1.3 * flat(P, o.p)
      if (c > m) continue
      const p = this.nav(a, q(-.6))
      if (p) {
        m = c
        best = [...p, q(.7), q(1.6)]
      }
    }
    if (best.length) return best
    const { b } = this.g.robots.grid(d)
    let far = 0
    let to = null
    for (let i = 0; i < 40; i++) {
      const j = a.luck.f() * b.length | 0
      if (b[j]) continue
      const q = this.g.robots.mid(d, j)
      const l = flat(q, P)
      if (l + (this.hidden(q) ? 30 : 0) > far) {
        far = l + (this.hidden(q) ? 30 : 0)
        to = q
      }
    }
    return to && this.nav(a, to) || []
  }

  bolt(a, dt) {
    a.see = 0
    a.gone = this.hidden(a.p) ? (a.gone || 0) + dt : 0
    if (a.gone > .2 || this.unseen(a.p) || flat(a.p, this.g.pl.p) > 17) {
      if (a === this.me) return this.leave(20)
      this.strays = this.strays.filter(q => q !== a)
      return
    }
    const ok = a.path.length && this.walk(a, 5.4, dt)
    if (!ok || !a.path.length) {
      a.v = 0
      if ((a.re -= dt) < 0) {
        a.re = .6
        a.path = this.out(a)
      }
    }
  }

  whim(a) {
    const g = this.g
    const s = g.save
    const r = this.w.roomAtPos(...a.p)?.id
    const rat = g.fauna.rats.list.find(q => !q.up && q.room.id === r && flat(q.p, a.p) < 6)
    if (rat && a.luck.chance(.3)) {
      a.st = 'hunt'
      a.rat = rat
      a.t = 6
      a.re = 0
      return
    }
    if (!s.felt.catsaw && s.hours > 20 && a.rest > 6 && g.pl.moving < .1 && !g.sit && a.luck.chance(.006)) {
      s.felt.catsaw = 1
      a.st = 'nothing'
      a.t = 16
      a.rest = 5
    }
    if (this.hungry && a.rest > 5 && a.luck.chance(.008)) g.audio.meow(a.p)
  }

  get hungry() {
    return !this.known || this.g.save.hours - this.known.h > (this.friend ? 5 : 1)
  }

  // ---- what he can do
  see(see) {
    for (const a of this.list) {
      see([a.p[0], a.p[1] + .22, a.p[2]], 2.1, .42, () => this.offer(a))
    }
  }

  offer(a) {
    const s = this.g.save
    const mine = a === this.me
    const say = (t, n = 6) => this.g.ui.say(t, n)
    if (a.st === 'nothing') {
      return { label: 'What is it?', f: () => {
        if (!a.told) {
          a.told = 1
          s.hints++
        }
        say(
          'It is following something with its eyes, slowly, from one end of the room to the other.\nThere is nothing there.',
          9
        )
      } }
    }
    const eat = (!mine && !s.cat || mine && this.hungry) && LIKES.find(([k]) => s.inv[k] > 0)
    if (eat && a.st !== 'eat') {
      return { label: `Give it the ${eat[1]}`, sub: mine ? 'It is hungry' : '', f: () => this.feed(a, eat[0]) }
    }
    return { label: mine && this.friend ? 'Stroke the cat' : 'Pet the cat',
      sub: mine && this.hungry ? 'It would rather have something to eat' : '', f: () => this.pet(a) }
  }

  feed(a, k) {
    const s = this.g.save
    s.inv[k]--
    if (a !== this.me) {
      this.strays = this.strays.filter(q => q !== a)
      this.me = a
      s.cat = { c: a.c, n: 0, h: 0 }
      a.n = -1
    }
    const K = s.cat
    K.n++
    K.h = s.hours
    a.st = 'eat'
    a.t = 8
    a.path = []
    a.stay = 40
    this.g.store()
    this.g.audio.purr(a.p, 5)
    this.g.ui.say(
      K.n === 1
        ? 'It eats all of it, looking at you the whole time. Then it washes, as if you had already left.'
        : K.n === 2
        ? 'The same one. It eats quicker this time, and does not look up.'
        : K.n === 3
        ? 'It eats, sits down beside your foot, and begins to wash.\nIt seems to have been decided.'
        : a.luck.pick(['It eats with its eyes shut.', 'Gone before the tin has stopped rolling.',
          'It puts one paw on your hand, so that you do not take it back.']),
      8
    )
  }

  pet(a) {
    const s = this.g.save
    const mine = a === this.me && this.friend
    if (a.st === 'idle' || a.st === 'follow') {
      a.t = 12
      a.path = []
      a.rest = Math.max(a.rest, 3)
    }
    if (this.g.t - (this.pt ?? -99) > 60) {
      this.pt = this.g.t
      s.rest = clamp(s.rest + 6, 0, 100)
      s.warmth = clamp(s.warmth + 4, 0, 100)
    }
    this.g.audio.purr(a.p, mine ? 6 : 3)
    this.g.ui.say(
      (mine
        ? ['It pushes its forehead into your palm and leaves it there.',
          'You find the place behind the ear. It has a small old scar there.',
          'You tell it where you mean to go next. It has no objections.', 'It smells of dust and warm machinery.']
        : ['It leans into your hand. It is so warm.', 'It allows this.',
          'You can feel it purring through the deck plates.'])[a.luck.f() * (mine ? 4 : 3) | 0],
      5
    )
  }

  slept(u) { // it has found him in the night. Returns what there is to say about it, if anything
    if (!this.friend || this.g.save.hours < (this.known.off || 0) || !u || u.mod || u.room.wet ||
      !this.me && luck.chance(.4) || this.me && flat(this.me.p, this.g.pl.p) > 22)
    {
      return ''
    }
    const s = this.g.save
    const y = u.w[1] + .5
    const [t] = this.w.ray([u.w[0], y, u.w[2]], [0, -1, 0], 2)
    const a = this.me = this.make(this.known.c, [u.w[0], y - t, u.w[2]])
    a.st = 'bed'
    a.t = 3
    a.pose = a.want = 3
    a.rest = 60
    const n = s.felt.catbed = (s.felt.catbed || 0) + 1
    if (n > 1 && luck.chance(.3)) {
      this.g.give('rat')
      return 'There is a rat beside your shoes, laid out neatly.\nIt is meant kindly, and it is watching to see what you do with it.'
    }
    return n === 1
      ? 'Something warm is lying against your legs. It opened the door by itself, or it was never shut.'
      : luck.chance(.5)
      ? ['You wake because it is standing on you.', 'It is asleep in the hollow where your knees were.',
        'It has been awake for a while, looking at the door. Now that you are up, it shuts its eyes.'][n % 3]
      : ''
  }
}
