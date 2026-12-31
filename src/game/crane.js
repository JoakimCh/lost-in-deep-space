// The crane in a cargo bay. One container stands on top of a stack; the control that hangs by the painted square brings
// it down. Bridge, trolley, hook and
// container are separate meshes, and the container's colliders are appended to the room's own and moved along.
// save.crates[room] = 1 down, 2 opened.
import { Mesh } from '../lib/things.js'
import { Geo, M } from '../ship/geo.js'
import { text } from '../ship/signs.js'
import { castings, folds } from '../ship/box.js'
import { toGeometry } from '../render/shape.js'
import { Dice, diceFor, numberOf } from '../lib/chance.js'

const { PANEL, STEEL, TIMBER, PAPER, FABRIC, CERAMIC, LAMP, RUBBER } = M
const YEL = [1.25, .85, .2]
const DARK = [.3, .3, .3]
const O = { rust: .5, grow: .2 }
const NEW = { rust: .1, grow: 0 }
const L = 3.05
const B = 1.25
const H = 2.55
const GAP = 1.4
const PAINT = [[.9, .42, .14], [.42, .58, .66], [.55, .6, .42], [.95, .78, .25], [.62, .2, .2]]
const BOX = [1.5, 1.2, .85]

// Things packed for a place nobody has reached yet. loot: what is worth taking, near the door
const LOADS = {
  piano: { loot: ['battery', 'can'],
    say: 'Blankets, straps, and under them a piano. Somebody packed a piano for the other end.' },
  seeds: { loot: ['seeds', 'seeds', 'seeds', 'bottle'],
    say: 'Drawers to the ceiling, every one with a painted flower on it. A garden, folded flat.' },
  food: { loot: ['can', 'can', 'can', 'can', 'bottle', 'bottle'],
    say: 'Food, in rows. Enough for a village, once. The rats never learned to work a crane.' },
  school: { loot: ['battery', 'filter', 'coil'],
    say: 'Small chairs, stacked. A globe of a place with no names on it yet.' },
  parts: { loot: ['fuse', 'coil', 'gasket', 'filter', 'fuse'],
    say: 'Spares, greased and wrapped, each with a card tied on. Whoever packed this expected to be needed.' }
}

const loadOf = seed => Object.keys(LOADS)[numberOf('crane load', seed) % 5]

const make = f => {
  const g = new Geo(new Dice(7))
  g.solid = false
  g.dirt = 20
  f(g)
  return toGeometry(g.finish())
}

function shell(g, t, code) { // the steel box, open in the middle of one long side
  g.set(PANEL, t, O).slab(-L, 0, -B, L, .06, B, .02).slab(-L, 0, B - .06, L, H, B, .02).slab(-L, 0, -B, -L + .06, H, B,
    .02).slab(L - .06, 0, -B, L, H, B, .02).slab(-L, H - .06, -B, L, H, B, .02).slab(-L, 0, -B, -GAP, H, -B + .06, .02)
    .slab(GAP, 0, -B, L, H, -B + .06, .02).slab(-GAP, H - .22, -B, GAP, H, -B + .06, .01)
  {
    const e = .037
    folds(g, L - .1, B + e, -L + .1, B + e, .12, H - .1)
    folds(g, -L - e, B - .1, -L - e, -B + .1, .12, H - .1)
    folds(g, L + e, -B + .1, L + e, B - .1, .12, H - .1)
    folds(g, -L + .1, -B - e, -GAP - .08, -B - e, .12, H - .1)
    folds(g, GAP + .08, -B - e, L - .1, -B - e, .12, H - .1)
    g.set(PANEL, t.map(v => v * .82), O)
    for (const x of [-L - e, L + e]) {
      for (const z of [-B - e, B + e]) {
        const a = -Math.sign(x) * .13
        const b = -Math.sign(z) * .13
        g.slab(Math.min(x, x + a), 0, Math.min(z, z + b), Math.max(x, x + a), H, Math.max(z, z + b), .01)
      }
    }
    for (const [y0, y1] of [[0, .13], [H - .11, H]]) {
      g.slab(-L - e, y0, B, L + e, y1, B + e + .004, .004).slab(-L - e - .004, y0, -B, -L, y1, B, .004).slab(L, y0, -B,
        L + e + .004, y1, B, .004).slab(-L - e, y0, -B - e - .004, -GAP, y1, -B, .004).slab(GAP, y0, -B - e - .004,
          L + e, y1, -B, .004)
    }
    castings(g, -L - e, -B - e, L + e, B + e, 0, H)
  }
  g.set(TIMBER, [1.2, .95, .65], O).slab(-L + .07, .06, -B + .07, L - .07, .08, B - .07, .004)
  g.push().move(-2.2, H - .5, -B - .045).rotY(Math.PI)
  text(g, code, 0, 0, 0, .2, t.map(v => v * .22))
  g.pop()
}

// hinge at the origin, the leaf towards s
const leaf = (g, t, s) => {
  g.set(PANEL, t, O).slab(Math.min(0, s * GAP), .08, -.03, Math.max(0, s * GAP), H - .24, .03, .012)
  for (const q of [.35, 1]) g.slab(s * q - .13, .2, -.055, s * q + .13, H - .4, -.02, .01)
  g.set(STEEL, [1.2, 1.2, 1.2], O).cyl([s * (GAP - .16), .15, -.075], [s * (GAP - .16), H - .3, -.075], .02, .02, 8)
    .slab(s * (GAP - .36) - .14, 1.05, -.1, s * (GAP - .36) + .14, 1.1, -.07, .008)
}

function cargo(g, kind, r) {
  const crate = (x, y, z, w, h, d, c = BOX) => {
    g.push().move(x, y, z).rotY(r.r(-.05, .05))
    g.set(TIMBER, c, NEW).slab(-w / 2, 0, -d / 2, w / 2, h, d / 2, .006)
    g.set(TIMBER, c.map(v => v * .7), NEW)
    for (const q of [-1, 1]) {
      g.slab(q * w * .36 - .04, -.005, -d / 2 - .012, q * w * .36 + .04, h + .008, d / 2 + .012, .003)
    }
    g.pop()
  }
  const f = .08
  if (kind === 'piano') {
    g.push().move(.55, f, .55)
    g.set(TIMBER, [.42, .2, .12], NEW).slab(-.76, .12, .02, .76, 1.28, .5, .01).slab(-.8, 1.28, -.02, .8, 1.32, .54,
      .008).slab(-.76, .62, -.3, .76, .72, .05, .01).slab(-.76, 0, .0, -.7, .7, .5, .008).slab(.7, 0, 0, .76, .7, .5,
        .008)
    for (const x of [-.72, .72]) {
      g.slab(x - .035, 0, -.28, x + .035, .62, -.21, .012).slab(x - .035, .72, -.29, x + .035, .8, .05, .01)
    }
    g.set(CERAMIC, [1.1, 1.06, .95], { rust: 0, grow: 0, ex: 2 })
    for (let i = 0; i < 36; i++) {
      g.slab(-.665 + i * .037, .72, -.27, -.63 + i * .037, .738, -.07, .001)
    }
    g.set(CERAMIC, [.05, .05, .05], { rust: 0, grow: 0 })
    for (let i = 0; i < 35; i++) {
      if (![2, 6].includes(i % 7)) {
        g.slab(-.64 + i * .037, .738, -.19, -.62 + i * .037, .75, -.07, .001)
      }
    }
    g.set(PAPER, [1.05, 1, .88], { rust: 0, grow: 0, ex: 99 }).push().move(.05, .82, -.0).rotX(-.16).slab(-.2, 0, -.004,
      -.002, .28, 0, 0).slab(.002, 0, -.004, .2, .28, 0, 0).pop()
    g.set(STEEL, [2, 1.5, .6], NEW)
    for (const x of [-.07, .02]) g.slab(x, .03, -.12, x + .05, .045, .04, .004)
    g.pop()
    g.push().move(.5, f, -.1)
    g.set(TIMBER, [.42, .2, .12], NEW).slab(-.36, .44, -.16, .36, .49, .16, .008)
    for (const x of [-.31, .31]) {
      for (const z of [-.12, .12]) g.slab(x - .02, 0, z - .02, x + .02, .44, z + .02, .005)
    }
    g.set(FABRIC, [.55, .16, .13], NEW).slab(-.35, .49, -.15, .35, .535, .15, .02)
    g.pop()
    for (let i = 0; i < 4; i++) {
      g.set(FABRIC, r.pick([[.5, .5, .55], [.35, .42, .36], [.6, .5, .32]]), NEW).push().move(-1.3 + r.r(-.08, .08),
        f + i * .1, .75).rotY(r.r(-.1, .1)).slab(-.42, 0, -.3, .42, .095, .3, .035).pop()
    }
    crate(-2.3, f, .4, .9, 1.1, 1.2)
    crate(-2.3, f + 1.1, .5, .8, .6, .9)
    crate(2.35, f, .5, .9, .9, 1.1)
  } else if (kind === 'seeds') {
    const hue = [[1, .35, .3], [1.1, .85, .2], [.55, .4, .9], [1.1, 1.05, .95], [.95, .5, .7], [.3, .5, .95]]
    for (let a = 0; a < 7; a++) {
      for (let b = 0; b < 6; b++) {
        const x = -2.45 + a * .7
        const y = f + .1 + b * .35
        g.set(TIMBER, BOX.map(v => v * .95), NEW).slab(x - .34, y, .72, x + .34, y + .335, 1.15, .006)
        g.set(TIMBER, [1.9, 1.6, 1.2], NEW).slab(x - .3, y + .03, .7, x + .3, y + .305, .725, .004)
        g.set(STEEL, [2, 1.5, .6], NEW).cyl([x, y + .08, .7], [x, y + .08, .675], .016, .02, 8)
        const h = r.pick(hue)
        const n = 5 + b % 2
        const cx = x
        const cy = y + .205
        for (let i = 0; i < n; i++) {
          const w = i / n * 6.2832
          g.set(PANEL, h, { rust: 0, grow: 0 }).cyl([cx + Math.cos(w) * .032, cy + Math.sin(w) * .032, .7], [
            cx + Math.cos(w) * .032,
            cy + Math.sin(w) * .032,
            .697
          ], .021, .021, 8)
        }
        g.set(PANEL, [1.2, .9, .2], { rust: 0, grow: 0 }).cyl([cx, cy, .7], [cx, cy, .695], .016, .016, 8)
      }
    }
    crate(1.9, f, .1, 1, .5, .6)
    crate(-2.35, f, -.35, .9, .45, .7)
  } else if (kind === 'food') {
    for (let a = 0; a < 6; a++) {
      for (let b = 0, n = r.i(2, 4); b < n; b++) {
        const x = -2.45 + a * .98
        crate(x, f + b * .5, .75, .9, .48, .75)
        g.set(PAPER, [1, .6, .3], { ...NEW, ex: 99 }).slab(x - .14, f + b * .5 + .13, .36, x + .14, f + b * .5 + .35,
          .362, 0)
      }
    }
    crate(-2.4, f, -.35, .8, .5, .8)
    crate(2.4, f, -.4, .8, .5, .7)
  } else if (kind === 'school') {
    for (let s = 0; s < 4; s++) {
      for (let i = 0; i < 6; i++) {
        g.push().move(-2.35 + s * .62, f + i * .1, .7).rotY(r.r(-.04, .04))
        g.set(TIMBER, [1.7, 1.2, .7], NEW).slab(-.17, .3, -.16, .17, .315, .16, .004).slab(-.17, .5, .14, .17, .62,
          .155, .004)
        g.set(STEEL, PAINT[s % 4], NEW)
        for (const x of [-.16, .16]) {
          g.tube([[x, 0, -.2], [x, .3, -.15], [x, .305, .14], [x, .62, .165]], .009, 6).cyl([x, .3, .1], [x, 0, .22],
            .009, .009, 6)
        }
        g.pop()
      }
    }
    for (let i = 0; i < 3; i++) {
      g.set(TIMBER, [1.6, 1.25, .85], NEW).slab(.5, f + .5 + i * .06, .45, 1.6, f + .53 + i * .06, 1.05, .006)
    }
    g.set(STEEL, DARK, NEW)
    for (const x of [.55, 1.55]) {
      for (const z of [.5, 1]) g.cyl([x, f, z], [x, f + .5, z], .014, .014, 7)
    }
    g.set(STEEL, [2, 1.5, .6], NEW).cyl([1.05, f + .65, .75], [1.05, f + .74, .75], .09, .03, 18).tube(
      Array.from({ length: 13 },
        (_, i) => [1.05 + Math.sin(i * .2618) * .185, f + .93 - Math.cos(i * .2618) * .185, .75]),
      .007,
      5
    )
    g.set(CERAMIC, [.24, .48, .62], { rust: 0, grow: 0, ex: 2 }).blob(1.05, f + .93, .75, .165, .165, .165, 26, 0)
    g.set(CERAMIC, [.6, .55, .3], { rust: 0, grow: 0, ex: 2 })
    for (const [a, b, q] of [[2.4, .3, .1], [3.4, -.2, .08], [2.9, .8, .06]]) {
      g.blob(1.05 + Math.cos(b) * Math.cos(a) * .085, f + .93 + Math.sin(b) * .085,
        .75 + -Math.abs(Math.cos(b) * Math.sin(a)) * .085, q, q, q, 14, .15)
    }
    crate(2.45, f, .5, .8, .9, 1)
  } else {
    for (let a = 0; a < 5; a++) {
      const x = -2.4 + a * 1.1
      g.set(STEEL, [.5, .55, .6], NEW)
      for (const q of [-.48, .48]) {
        g.slab(x + q - .02, f, .5, x + q + .02, f + 2.1, .54, .004).slab(x + q - .02, f, 1.1, x + q + .02, f + 2.1,
          1.14, .004)
      }
      for (let b = 0; b < 4; b++) {
        const y = f + .1 + b * .55
        g.set(STEEL, [.6, .65, .7], NEW).slab(x - .5, y, .5, x + .5, y + .025, 1.14, .004)
        for (let i = 0; i < 3; i++) {
          if (r.chance(.8)) {
            const X = x - .32 + i * .32
            const k = r.i(0, 2)
            if (k === 0) {
              g.set(PAPER, r.pick([[.8, .6, .38], [.9, .7, .45], [.55, .6, .5]]), { ...NEW, ex: 99 }).slab(X - .12,
                y + .025, .62, X + .12, y + r.r(.18, .34), .95, .008)
            } else if (k === 1) {
              g.set(STEEL, [1.8, 1, .55], NEW).cyl([X, y + .025, .8], [X, y + .3, .8], .1, .1, 14)
            } else {
              g.set(RUBBER, [1.6, .5, .35], NEW).cyl([X, y + .025, .8], [X, y + .12, .8], .13, .13, 16)
            }
          }
        }
      }
    }
    crate(2.3, f, -.4, .9, .55, .7)
  }
}

export class Crane {
  constructor(game) {
    this.g = game
    this.on = new Map()
    this.geos = {}
  }

  geo(k, f) {
    return this.geos[k] ||= make(f)
  }

  load(d) {
    const u = d.uses.find(q => q.t === 'crane')
    if (!u) return
    const { R } = this.g
    const q = u.rig
    const r = diceFor('crane', d.room.seed)
    const t = r.pick(PAINT)
    const kind = loadOf(d.room.seed)
    const W = p => [p[0] + d.org[0], p[1] + d.org[1], p[2] + d.org[2]]
    const st = this.g.save.crates[d.id] || 0
    const mesh = geo => {
      const m = new Mesh(geo, R.mat)
      R.scene.add(m)
      return m
    }
    const c = { d, u, kind, st, flip: q.flip, top: q.y + d.org[1], at: W(q.at), pad: W(q.pad), park: W(q.park),
      z: [q.z[0] + d.org[2], q.z[1] + d.org[2]].sort((a, b) => a - b), open: st > 1 ? 1 : 0, job: null, hold: 0,
      own: [], base: d.colliders.length }
    const span = c.z[1] - c.z[0]
    c.own.push(c.shell = make(g => {
      shell(g, t, `${r.pick(['EREB', 'HAUL', 'SEED', 'HOME'])} ${r.i(1000, 9999)}`)
      cargo(g, kind, r)
    }), c.gl = make(g => leaf(g, t, 1)), c.gr = make(g => leaf(g, t, -1)), c.gb = make(g => {
      g.set(PANEL, YEL, O)
      for (const s of [-.8, .8]) g.slab(s - .18, .3, -span / 2, s + .18, 1.1, span / 2, .03)
      for (const z of [-span / 2 + .2, span / 2 - .2]) {
        g.slab(-1.3, .32, z - .16, 1.3, .7, z + .16, .03)
      }
    }))
    c.box = mesh(c.shell)
    c.dl = mesh(c.gl)
    c.dr = mesh(c.gr)
    c.bridge = mesh(c.gb)
    c.trolley = mesh(this.geo('trolley', g => {
      g.set(PANEL, [.4, .42, .4], O).slab(-1.1, .9, -.7, 1.1, 1.7, .7, .05)
      g.set(STEEL, DARK, O).cyl([-.7, .8, 0], [.7, .8, 0], .34, .34, 18)
      g.set(LAMP, [1, .5, .08], { ex: 1, grow: 0 }).blob(0, .72, .55, .07, .09, .07, 10, 0)
    }))
    c.rope = mesh(this.geo('rope', g => {
      g.set(STEEL, [.4, .4, .4], NEW)
      for (const x of [-.16, .16]) g.cyl([x, 0, 0], [x, 1, 0], .018, .018, 6, false)
    }))
    c.hook = mesh(this.geo('hook', g => {
      g.set(PANEL, YEL, O).slab(-.3, .45, -.18, .3, 1, .18, .05).slab(-1.6, .1, -.09, 1.6, .28, .09, .02)
      g.set(STEEL, DARK, O).cyl([0, .28, 0], [0, .46, 0], .06, .06, 10)
      for (const s of [-1.5, 1.5]) {
        for (const z of [-1.1, 1.1]) g.tube([[s, .12, 0], [s * 1.6, -.0, z]], .022, 6)
      }
    }))
    c.p = st ? [...c.pad] : [...c.at]
    c.h = [c.park[0], c.park[1], c.park[2]]
    d.colliders = Float32Array.from([...d.colliders, ...Array(8 * 6).fill(0)])
    if (st) this.loot(c)
    this.on.set(d.id, c)
    this.solid(c)
    this.place(c)
  }

  unload(d) {
    const c = this.on.get(d.id)
    if (!c) return
    for (const m of [c.box, c.dl, c.dr, c.bridge, c.trolley, c.rope, c.hook]) {
      this.g.R.scene.remove(m)
    }
    for (const q of c.own) q.dispose()
    this.on.delete(d.id)
  }

  solid(c) { // the container's walls, wherever it is now
    const o = c.d.org
    const S = c.flip ? -1 : 1
    const a = c.d.colliders
    let i = c.base
    const box = (x0, y0, z0, x1, y1, z1) => {
      const x = [c.p[0] - o[0] + S * x0, c.p[0] - o[0] + S * x1]
      const z = [c.p[2] - o[2] + S * z0, c.p[2] - o[2] + S * z1]
      const y = c.p[1] - o[1]
      a.set([Math.min(...x), y + y0, Math.min(...z), Math.max(...x), y + y1, Math.max(...z)], i)
      i += 6
    }
    box(-L, 0, B - .08, L, H, B)
    box(-L, 0, -B, -L + .08, H, B)
    box(L - .08, 0, -B, L, H, B)
    box(-L, H - .08, -B, L, H, B)
    box(-L, 0, -B, -GAP, H, -B + .08)
    box(GAP, 0, -B, L, H, -B + .08)
    box(-L, .08, .45, L, 1.3, B)
    if (c.open < .5) {
      box(-GAP, 0, -B, GAP, H, -B + .08)
    } else {
      box(0, -9, 0, 0, -9, 0)
    }
  }

  loot(c) { // set out just inside the doors, once
    const g = this.g
    const S = c.flip ? -1 : 1
    const L_ = LOADS[c.kind].loot
    for (const [i, t] of L_.entries()) {
      const key = c.d.id + ':k' + i
      if (g.save.taken[key] || c.d.items.some(q => q.key === key)) continue
      const it = { t, key, room: c.d,
        w: [c.pad[0] + S * (-1.15 + i * 2.3 / Math.max(1, L_.length - 1)), c.pad[1] + .085,
          c.pad[2] + S * (-.35 + (i % 2) * .22)], s: numberOf('load piece', c.d.room.seed, i) }
      if (c.open) {
        c.d.items.push(it)
        g.placeItems({ room: {}, items: [it] })
      }
    }
  }

  start(c) {
    c.job = 0
    this.g.audio.clunk(c.u.w)
    this.g.ui.say('High up, something wakes and starts to roll.', 6)
  }

  target(u) {
    const c = this.on.get(u.room.id)
    if (!c) return null
    if (c.job !== null) {
      return { label: 'Crane control', sub: 'It is moving', f: () => this.g.audio.clunk(u.w) }
    }
    if (c.st) {
      return { label: 'Crane control', sub: 'Nothing else is on its list', f: () => this.g.audio.clunk(u.w) }
    }
    return this.g.save.ship.power < 5
      ? { label: 'Crane control', sub: 'No power', f: () => this.g.audio.clunk(u.w) }
      : { label: 'Bring down the container', sub: 'The one on top', f: () => this.start(c) }
  }

  see(see) {
    for (const c of this.on.values()) {
      if (c.st) {
        const S = c.flip ? -1 : 1
        const w = [c.pad[0], c.pad[1] + 1.2, c.pad[2] - S * B]
        if (c.st === 1 && c.job === null) {
          see(w, 2.6, 1.2, () => ({ label: 'Open the container', f: () => {
            c.st = this.g.save.crates[c.d.id] = 2
            this.g.audio.door(w)
            this.g.audio.creak(w)
            this.g.ui.say(LOADS[c.kind].say, 9)
          } }))
        } else if (c.st === 2 && c.kind === 'piano') {
          see([c.pad[0] + S * .55, c.pad[1] + .82, c.pad[2] + S * .35], 1.9, .6,
            () => ({ label: 'Touch the keys', f: () => this.play(c) }))
        }
      }
    }
  }

  play(c) {
    this.g.parlour.play([c.pad[0], c.pad[1] + .9, c.pad[2]])
  }

  place(c) {
    const O = this.g.R.O
    const y = c.top
    const S = c.flip ? Math.PI : 0
    const at = (m, x, yy, z) => m.position.set(x - O[0], yy - O[1], z - O[2])
    const k = c.open * 1.9
    const s = c.flip ? -1 : 1
    at(c.box, ...c.p)
    c.box.rotation.y = S
    at(c.dl, c.p[0] - s * GAP, c.p[1], c.p[2] - s * (B + .02))
    c.dl.rotation.y = S + k
    at(c.dr, c.p[0] + s * GAP, c.p[1], c.p[2] - s * (B + .02))
    c.dr.rotation.y = S - k
    at(c.bridge, c.h[0], y, (c.z[0] + c.z[1]) / 2)
    at(c.trolley, c.h[0], y, c.h[2])
    at(c.hook, ...c.h)
    at(c.rope, c.h[0], c.h[1] + .95, c.h[2])
    c.rope.scale.y = Math.max(.05, y + .8 - c.h[1] - .95)
  }

  update(dt) {
    for (const c of this.on.values()) {
      if (c.st > 1 && c.open < 1) {
        c.open = Math.min(1, c.open + dt * .5)
        if (c.open >= 1) {
          this.solid(c)
          this.loot(c)
        }
      } else if (c.st > 1 && !c.done) {
        c.done = 1
        this.solid(c)
        this.loot(c)
      }
      if (c.job !== null) this.run(c, dt)
      this.place(c)
    }
  }

  run(c, dt) { // roll over, lower, take, lift, roll back, lower, let go, lift
    const h = c.h
    const A = this.g.audio
    const high = c.top - .92
    const seat = p => p[1] + H + .08
    const goal =
      [[c.at[0], high, c.at[2]], [c.at[0], seat(c.at), c.at[2]], [c.at[0], high, c.at[2]], [c.pad[0], high, c.pad[2]], [
        c.pad[0],
        seat(c.pad),
        c.pad[2]
      ], [c.pad[0], high, c.pad[2]]][c.job]
    const P = this.g.pl.p
    const roll = c.job === 0 || c.job === 3
    const v = roll ? 1.7 : c.job === 1 || c.job === 5 ? 1.9 : 1.25
    if (c.job === 4 && Math.abs(P[0] - c.pad[0]) < L + .5 && Math.abs(P[2] - c.pad[2]) < B + .5 &&
      h[1] < c.pad[1] + H + 3.4)
    {
      if (!c.waits) {
        c.waits = 1
        A.clunk(h)
        this.g.ui.say('It stops over your head, and waits.', 5)
      }
      return
    }
    c.waits = 0
    let left = 0
    for (let i = 0; i < 3; i++) {
      const e = goal[i] - h[i]
      const m = Math.min(Math.abs(e),
        v * dt * Math.min(1, .15 + Math.abs(e) * .9, .1 + (c.run = (c.run || 0) + dt / 3) * .7))
      h[i] += Math.sign(e) * m
      left = Math.max(left, Math.abs(goal[i] - h[i]))
    }
    if (c.hold) {
      const sway = roll ? Math.sin(c.run * 1.9) * .05 * Math.min(1, left) : 0
      c.p = [h[0] + sway, h[1] - H - .08, h[2]]
      this.solid(c)
    }
    if ((c.snd = (c.snd || 0) - dt) < 0) {
      c.snd = .9
      const q = [h[0], c.top, h[2]]
      const f = roll ? 52 : 78
      A.tone(q, .16, 1.3, f, f * 1.02, 'sawtooth', .8, .2)
      A.noise(q, .1, 1.1, roll ? 320 : 900, 2, 'bandpass', .8, .2)
    }
    if (left < .012) {
      c.run = 0
      c.job++
      A.clunk(h)
      A.noise(h, .3, .25, 220, .8, 'lowpass', 1)
      if (c.job === 2) {
        c.hold = 1
      } else if (c.job === 5) {
        c.hold = 0
        c.p = [...c.pad]
        this.solid(c)
        this.g.shake = Math.max(this.g.shake, .5)
        this.g.ui.say('It sets it down as if it were asleep.', 6)
      } else if (c.job === 6) c.job = null
      if (c.job === 5) c.st = this.g.save.crates[c.d.id] = 1
    }
  }
}
