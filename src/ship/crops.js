// What grows (or swims) in the grow bays of the planned ship. Each sort has its own way of being grown: CROPS[name]
// stands in the middle of the floor,
// cropWall(name) against a wall. The older three (drums, beans on wires, lettuce in pipes) are in farm.js.
// Origin at the centre of the floor, x along the longer side, x0..x1 the length there is, B half the usable width.
import { M, curve } from './geo.js'
import { glass } from './aqua.js'

const { PANEL, STEEL, RUBBER, LAMP, CERAMIC, TIMBER, DIRT, LEAF, BARK, FABRIC } = M
const DARK = [.7, .7, .72]
const N = { rust: 0, grow: 0 }
const O = { rust: .35, grow: .3 }
const WOOD = [1.15, .92, .7]
const BONE = [1.1, 1.06, .95]

const rows = (B, gap) => {
  const n = Math.max(1, Math.floor((B * 2 + .2) / gap))
  return Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * gap)
}

const each = (k, B, gap, f) => {
  for (const z of rows(B, gap)) {
    k.g.push().move(0, 0, z)
    f()
    k.g.pop()
  }
}

// A strip of light over a bed, hung from the ceiling or (y0 given) held by its own posts
function strip(k, x0, x1, y, col, power = 1.8, hung = true) {
  const { c, g, H } = k
  const s = c.lampState(.78)
  const was = g.solid
  g.solid = false
  g.set(PANEL, [.9, .92, .85], { rust: .3, grow: .2 }).slab(x0, y, -.09, x1, y + .05, .09, .01)
  if (hung) {
    g.set(STEEL, DARK, { rust: .5 })
    for (const x of [x0 + .2, x1 - .2]) {
      g.cyl([x, y + .05, 0], [x, H, 0], .005, .005, 5, false)
    }
  }
  g.set(LAMP, s ? col : col.map(v => v * .09), { ex: s })
  for (const z of [-.045, .045]) {
    g.cyl([x0 + .06, y - .01, z], [x1 - .06, y - .01, z], .015, .015, 8)
  }
  if (s) {
    const n = x1 - x0 > 3 ? 2 : 1
    for (let i = 0; i < n; i++) {
      c.lamp([x0 + (x1 - x0) * (i + .5) / n, y - .12, 0], col.map(v => v * power), s, 5.5)
    }
  }
  g.solid = was
}

const DAY = [1, .92, .74]
const WHITE = [.86, .95, 1]
const PINK = [1, .45, .8]

function pot(g, x, y, z, R, t) {
  g.set(CERAMIC, t, { rust: 0, grow: .25 }).lathe(x, y, z, [[0, 0], [R * .72, 0], [R, R * 1.55], [R * 1.1, R * 1.55], [
    R * 1.1,
    R * 1.85
  ], [R * .92, R * 1.85], [R * .88, R * 1.6], [0, R * 1.6]], g.low ? 8 : 12)
  g.set(DIRT, [.8, .7, .6], N).cyl([x, y + R * 1.55, z], [x, y + R * 1.62, z], R * .9, R * .9, 8)
  return y + R * 1.62
}

const CLAY = [[.8, .4, .22], [.74, .35, .2], [.86, .5, .3], [.42, .5, .5]]

function box(g, x0, x1, y, h, w, wood) { // a tray of earth
  g.set(wood ? TIMBER : PANEL, wood ? WOOD : BONE, O)
  g.slab(x0, y, -w, x1, y + h, -w + .035, .007).slab(x0, y, w - .035, x1, y + h, w, .007).slab(x0, y, -w + .035,
    x0 + .035, y + h, w - .035, .007).slab(x1 - .035, y, -w + .035, x1, y + h, w - .035, .007).slab(x0, y - .02, -w, x1,
      y + .01, w, .004)
  g.set(DIRT, [.75, .66, .55], { rust: 0, grow: .8 }).slab(x0 + .03, y, -w + .03, x1 - .03, y + h - .04, w - .03, .015)
  return y + h - .04
}

function table(g, x0, x1, y, w) {
  g.set(STEEL, [.85, .95, .9], { rust: .5, grow: .3 }).slab(x0, y - .03, -w, x1, y, w, .006)
  for (let x = x0 + .08; x < x1; x += Math.max(.9, (x1 - x0 - .16) / Math.max(1, Math.round((x1 - x0) / 1.7)))) {
    for (const z of [-w + .06, w - .06]) g.cyl([x, 0, z], [x, y - .03, z], .02, .02, 8)
  }
}

// One plant each, with its foot at p
function flower(g, r, p, h, col) {
  const n = r.i(3, 5)
  for (let i = 0; i < n; i++) {
    const a = r.r(0, 6.28)
    const q = h * r.r(.05, .45)
    const l = h * r.r(.7, 1.15)
    const e = [p[0] + Math.cos(a) * q, p[1] + l, p[2] + Math.sin(a) * q]
    const R = h * r.r(.12, .19)
    const m = r.i(5, 7)
    const a0 = r.r(0, 6)
    g.set(LEAF, [.3, .55, .2], N).tube([p, [p[0] + Math.cos(a) * q * .3, p[1] + l * .55, p[2] + Math.sin(a) * q * .3],
      e], .0035, 4)
    g.leaf([p[0], p[1] + l * .2, p[2]], [Math.cos(a + 2), .9, Math.sin(a + 2)], h * .5, h * .13, 1.2, 3, .6)
    g.set(FABRIC, col.map(v => v * r.r(.8, 1.15)), N)
    for (let j = 0; j < m; j++) {
      const b = a0 + j * 6.283 / m
      g.leaf(e, [Math.cos(b), .55, Math.sin(b)], R, R * .62, .9, 1, .7)
    }
    g.set(FABRIC, [1, .72, .16], N).blob(e[0], e[1] + .006, e[2], R * .24, R * .17, R * .24, 5, 0)
  }
}

function wheat(g, r, p, h, ripe) {
  for (let i = 0; i < 6; i++) {
    const a = r.r(0, 6.28)
    const t = ripe.map(v => v * r.r(.8, 1.15))
    const l = h * r.r(.85, 1.1)
    const q = [p[0] + r.r(-.06, .06), p[1], p[2] + r.r(-.06, .06)]
    const d = [Math.cos(a) * .16, 1, Math.sin(a) * .16]
    const m = Math.hypot(...d)
    g.set(LEAF, t, { rust: .3 }).leaf(q, d, l, .011, .12, 2, .3)
    g.leaf([q[0] + d[0] / m * l * .93, q[1] + l * .93 / m, q[2] + d[2] / m * l * .93], [d[0] * 2.5, 1, d[2] * 2.5],
      h * .17, .03, .6, 2, .8)
    if (i < 3) g.leaf(q, [Math.cos(a + 2), 1.2, Math.sin(a + 2)], h * .6, .014, 1.3, 3, .4)
  }
}

function sprout(g, r, p, h) {
  const a = r.r(0, 6.28)
  g.set(LEAF, [.45, .8, .28].map(v => v * r.r(.8, 1.2)), N)
  for (const s of [0, Math.PI]) {
    g.leaf(p, [Math.cos(a + s), 1.4, Math.sin(a + s)], h, h * .42, 1.3, 2, .8)
  }
}

// a clump that hangs over the edge with fruit at the end of its stalks
function berry(c, g, r, p, h) {
  c.plant(p, h, 'broad')
  for (let i = 0; i < 4; i++) {
    const s = r.chance(.5) ? 1 : -1
    const e = [p[0] + r.r(-.14, .14), p[1] - r.r(.05, .24), p[2] + s * r.r(.1, .15)]
    const ripe = r.f() < .7
    g.set(LEAF, [.4, .6, .25], N).tube([p, [e[0], p[1] + .04, e[2] * .8 + p[2] * .2], e], .002, 4)
    g.set(CERAMIC, ripe ? [.85, .07, .05] : [.75, .8, .45], { ...N, ex: 2 }).blob(e[0], e[1] - .012, e[2], .013, .017,
      .013, 8, .04)
  }
}

function tree(k, x, y, h, kind) { // a small citrus in its tub, trimmed once and never since
  const { g, r } = k
  const bend = r.r(-.08, .08)
  const top = y + h * .45
  g.set(BARK, [1.15, .95, .7], { rust: 0, grow: .25 }).tube(
    curve([[x, y - .03, 0], [x + bend, y + h * .25, r.r(-.05, .05)], [x, top, 0]], 7),
    t => .035 * (1.25 - t * .5),
    9
  )
  const tint = [.24, .5, .16]
  const fruit = kind ? [1, .42, .05] : [1, .82, .1]
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + r.r(-.3, .3)
    const q = h * r.r(.18, .32)
    const e = [x + Math.cos(a) * q, top + h * r.r(.2, .5), Math.sin(a) * q]
    const P = [[x, top - .04, 0], [x + Math.cos(a) * q * .5, top + h * .16, Math.sin(a) * q * .5], e]
    g.set(BARK, [1, .95, .65], N).tube(P, t => .014 * (1.2 - t), 5)
    for (let j = 0; j < 22; j++) {
      const u = .35 + r.f() * .7
      const b = r.r(0, 6.28)
      const at = P[1].map((v, n) => v + (P[2][n] - v) * u + r.r(-.09, .09) * h)
      g.set(LEAF, tint.map(v => v * r.r(.7, 1.35)), { rust: r.f() < .06 ? 1 : 0 }).leaf(at, [Math.cos(b), r.r(-.2, .8),
        Math.sin(b)], r.r(.07, .12), .045, .7, 2, .7)
    }
    if (r.chance(.7)) {
      g.set(CERAMIC, fruit.map(v => v * r.r(.85, 1.05)), { ...N, ex: 4 }).blob(e[0] + r.r(-.06, .06),
        e[1] - r.r(.04, .12), e[2] + r.r(-.06, .06), .034, .034, .034, 10, .03)
    }
  }
}

const LOOK = { tomato: 'Tomatoes', wheat: 'Wheat', citrus: 'Citrus trees', herbs: 'Herbs', flowers: 'Flowers',
  seedlings: 'Seedlings', berries: 'Strawberries', mushrooms: 'Mushrooms', fish: 'Fish tanks' }

const told = (k, what, x, y, z) => {
  for (const q of k.wall ? [1] : [-1, 1]) {
    k.c.use('look', [x, y, q * z], { what: what === 'mushrooms' ? 'mushroombed' : what, label: LOOK[what] })
  }
}

export const CROPS = {
  // sacks of earth on a bench a hand high, a cord for each plant, and the fruit in trusses
  tomato(k, x0, x1, B) {
    each(k, B, 1.8, () => {
      const { c, g, r, H } = k
      const m = (x0 + x1) / 2
      const top = Math.min(2.2, H - .6)
      const y = box(g, x0, x1, .05, .3, .32, 0)
      g.hit(m, .7, 0, x1 - x0, 1.4, .62)
      g.solid = false
      g.set(STEEL, [.85, .85, .8], { rust: .5 }).cyl([x0, top, 0], [x1, top, 0], .013, .013, 7)
      for (const x of [x0 + .03, x1 - .03]) g.cyl([x, 0, 0], [x, top, 0], .02, .02, 8)
      for (let x = x0 + .3; x < x1 - .2; x += .45) {
        const l = r.r(.6, 1) * (top - y)
        const gone = r.f() < .14
        const a0 = r.r(0, 6)
        g.set(RUBBER, [1.6, 1.5, 1.2], N).cyl([x, y, 0], [x, top, 0], .0025, .0025, 4, false)
        if (gone) continue
        g.set(LEAF, [.32, .5, .2], N).tube(
          Array.from({ length: 9 },
            (_, i) => [x + Math.cos(a0 + i * 1.6) * .018, y + l * i / 8, Math.sin(a0 + i * 1.6) * .018]),
          t => .009 * (1.2 - t * .6),
          5
        )
        for (let h = .16, i = 0; h < l; h += .13, i++) {
          const a = a0 + i * 2.3
          g.set(LEAF, [.28, .55, .18].map(v => v * r.r(.75, 1.25)), { rust: h < .4 && r.f() < .5 ? 1 : 0 })
          for (const s of [-.5, 0, .5]) {
            g.leaf([x, y + h, 0], [Math.cos(a + s), .35, Math.sin(a + s)], r.r(.16, .26), .07, 1.5, 3, .5)
          }
          if (i % 3 === 1) {
            const red = h < l * .55 ? [.95, .1, .04] : h < l * .75 ? [1, .45, .08] : [.5, .7, .2]
            g.set(CERAMIC, red, { ...N, ex: 2 })
            for (let j = 0; j < 4; j++) {
              g.blob(x + Math.cos(a + 1.5) * .07 + r.r(-.03, .03), y + h - .03 - j * .035,
                Math.sin(a + 1.5) * .07 + r.r(-.03, .03), .026, .025, .026, 9, .03)
            }
          }
        }
      }
      strip(k, x0 + .2, x1 - .2, top + .22, DAY)
      g.solid = true
      told(k, 'tomato', m, 1.2, .35)
    })
  },
  wheat(k, x0, x1, B) {
    each(k, B, 2.3, () => {
      const { g, r } = k
      const m = (x0 + x1) / 2
      const w = k.wall ? .55 : .75 /* against a wall it is only reached from one side */
      const y = box(g, x0, x1, .02, .4, w, 1)
      const ripe = r.chance(.6) ? [1, .78, .32] : [.6, .75, .28]
      g.hit(m, .45, 0, x1 - x0, .9, w * 2)
      g.solid = false
      for (let x = x0 + .12; x < x1 - .08; x += .155) {
        for (let z = -w + .12; z < w - .08; z += .16) {
          const gone = r.f() < .1
          const p = [x + r.r(-.04, .04), y, z + r.r(-.04, .04)]
          const h = r.r(.62, .8)
          if (!gone) wheat(g, r, p, h, ripe)
        }
      }
      strip(k, x0 + .3, x1 - .3, 1.95, DAY, 2.2)
      g.solid = true
      told(k, 'wheat', m, .9, w)
    })
  },
  citrus(k, x0, x1, B) {
    each(k, B, 2.6, () => {
      const { g, r } = k
      const n = Math.max(1, Math.floor((x1 - x0) / 1.7))
      for (let i = 0; i < n; i++) {
        const x = x0 + (x1 - x0) * (i + .5) / n
        const kind = r.chance(.5)
        const R = .36
        g.set(TIMBER, WOOD, { rust: 0, grow: .4 }).lathe(x, 0, 0, [[0, .03], [R * .86, .03], [R, .55], [R - .03, .55], [
          R - .05,
          .1
        ]], 14)
        g.set(STEEL, [.5, .5, .5], { rust: .9 })
        for (const q of [.14, .43]) {
          g.lathe(x, q, 0, [[R * (.875 + q * .24), 0], [R * (.885 + q * .24), .035]], 20)
        }
        g.set(DIRT, [.75, .66, .55], { rust: 0, grow: 1 }).cyl([x, .44, 0], [x, .48, 0], R - .04, R - .04, 16)
        g.hit(x, .6, 0, R * 1.9, 1.2, R * 1.9)
        g.solid = false
        tree(k, x, .48, r.r(1.25, 1.6), kind)
        g.solid = true
        if (!(i & 1)) k.c.use('look', [x, 1.2, 0], { what: 'citrus', label: LOOK.citrus })
      }
      strip(k, x0 + .2, x1 - .2, Math.min(k.H - .3, 2.75), DAY, 2.2)
    })
  },
  // steps of pots on both sides, and what was hung up to dry above them
  herbs(k, x0, x1, B) {
    each(k, B, 2.4, () => {
      const { c, g, r, H } = k
      const m = (x0 + x1) / 2
      g.hit(m, .5, 0, x1 - x0, 1, 1.1)
      g.solid = false
      for (const [y, z0, z1] of [[.35, .3, .55], [.65, .06, .32]]) {
        for (const s of [-1, 1]) {
          g.set(TIMBER, WOOD, O).slab(x0, y - .03, Math.min(s * z0, s * z1), x1, y, Math.max(s * z0, s * z1), .006)
          for (let x = x0 + .15; x < x1 - .1; x += .26) {
            const gone = r.f() < .15
            const R = r.r(.06, .085)
            const t = r.pick(CLAY)
            const h = r.r(.14, .3)
            const kd = r.pick(['fern', 'broad', 'blade', 'broad'])
            if (!gone) c.plant([x, pot(g, x, y, s * (z0 + z1) / 2, R, t), s * (z0 + z1) / 2], h, kd)
          }
        }
      }
      g.set(TIMBER, WOOD, O)
      for (const x of [x0 + .02, m, x1 - .06]) {
        for (const s of [-1, 1]) {
          g.slab(x, 0, s * .5 - .02, x + .04, .33, s * .5 + .02, .004).slab(x, 0, s * .2 - .02, x + .04, .63,
            s * .2 + .02, .004)
        }
      }
      const y = Math.min(2.25, H - .5)
      g.set(TIMBER, [1.3, 1, .7], O).cyl([x0 + .2, y, 0], [x1 - .2, y, 0], .018, .018, 9)
      for (const x of [x0 + .4, x1 - .4]) {
        g.set(RUBBER, [1.4, 1.3, 1], N).cyl([x, y, 0], [x, H, 0], .004, .004, 4, false)
      }
      for (let x = x0 + .35; x < x1 - .25; x += .3) {
        const t = r.pick([[.55, .5, .25], [.5, .38, .5], [.62, .55, .32]])
        g.set(RUBBER, [1.5, 1.3, .9], N).cyl([x, y - .1, 0], [x, y + .02, 0], .012, .02, 7)
        for (let i = 0; i < 14; i++) {
          const a = i * 2.4
          g.set(LEAF, t.map(v => v * r.r(.7, 1.2)), { rust: .8 }).leaf([x, y - .08, 0], [Math.cos(a) * .35, -1,
            Math.sin(a) * .35], r.r(.2, .34), .03, .3, 2, .6)
        }
      }
      g.solid = true
      strip(k, x0 + .3, x1 - .3, 1.75, WHITE, 1.5)
      told(k, 'herbs', m, .8, .5)
    })
  },
  flowers(k, x0, x1, B) {
    each(k, B, 2.3, () => {
      const { g, r } = k
      const m = (x0 + x1) / 2
      const w = .55
      table(g, x0, x1, .78, w)
      g.hit(m, .4, 0, x1 - x0, .8, w * 2)
      g.solid = false
      let col = 0
      const T = r.shuffle([[1, .25, .3], [1, .7, .2], [.75, .4, 1], [1, 1, .95], [1, .5, .65], [.4, .5, 1]]) ?? 0
      const C = T || [[1, .25, .3], [1, .7, .2], [.75, .4, 1]]
      for (let x = x0 + .16; x < x1 - .1; x += .29, col++) {
        for (const z of [-.36, 0, .36]) {
          const gone = r.f() < .18
          const R = r.r(.08, .1)
          const h = r.r(.26, .42)
          const t = r.pick(CLAY)
          const y = pot(g, x, .78, z, R, t)
          if (!gone) flower(g, r, [x, y, z], h, C[(col / 3 | 0) % C.length])
        }
      }
      strip(k, x0 + .25, x1 - .25, 2, DAY, 1.8)
      g.solid = true
      told(k, 'flowers', m, 1.05, w)
    })
  },
  seedlings(k, x0, x1, B) {
    each(k, B, 2.2, () => {
      const { c, g, r } = k
      const m = (x0 + x1) / 2
      const w = .34
      g.hit(m, 1, 0, x1 - x0, 2, w * 2)
      g.solid = false
      g.set(STEEL, [.9, 1, .95], { rust: .4 })
      for (let x = x0 + .02, n = Math.max(1, Math.round((x1 - x0) / 1.8)), i = 0; i <= n; i++) {
        for (const z of [-w, w]) {
          g.cyl([x0 + .02 + (x1 - x0 - .04) * i / n, 0, z], [x0 + .02 + (x1 - x0 - .04) * i / n, 2.05, z], .016, .016,
            7)
        }
      }
      const tone = r.chance(.5) ? PINK : WHITE
      for (const y of [.3, .85, 1.4]) {
        const s = c.lampState(.8)
        g.set(PANEL, BONE, O).slab(x0, y - .02, -w, x1, y, w, .004)
        for (let x = x0 + .3; x < x1 - .2; x += .56) {
          const gone = r.f() < .2
          const h = r.r(.035, .09)
          g.set(RUBBER, [.3, .3, .32], N).slab(x - .25, y, -.28, x + .25, y + .05, .28, .006)
          g.set(DIRT, [.7, .62, .5], { rust: 0, grow: .5 }).slab(x - .235, y + .02, -.265, x + .235, y + .053, .265,
            .003)
          for (let i = 0; i < 7; i++) {
            for (let j = 0; j < 7; j++) {
              const p = [x - .2 + i * .067, y + .052, -.21 + j * .07]
              const no = r.f() < .15
              if (!gone && !no) sprout(g, r, p, h * r.r(.7, 1.2))
            }
          }
        }
        g.set(PANEL, [.9, .92, .85], O).slab(x0 + .05, y + .44, -.06, x1 - .05, y + .48, .06, .006)
        g.set(LAMP, s ? tone : tone.map(v => v * .09), { ex: s }).cyl([x0 + .1, y + .432, 0], [x1 - .1, y + .432, 0],
          .013, .013, 7)
        if (s) c.lamp([m, y + .36, 0], tone.map(v => v * 1.1), s, 3.6)
      }
      g.solid = true
      told(k, 'seedlings', m, 1.1, w)
    })
  },
  berries(k, x0, x1, B) {
    each(k, B, 1.7, () => {
      const { c, g, r } = k
      const m = (x0 + x1) / 2
      const y = 1.05
      g.hit(m, .6, 0, x1 - x0, 1.2, .34)
      g.solid = false
      g.set(STEEL, [.85, .95, .9], { rust: .45 })
      for (let i = 0, n = Math.max(1, Math.round((x1 - x0) / 1.8)); i <= n; i++) {
        const x = x0 + .05 + (x1 - x0 - .1) * i / n
        g.cyl([x, 0, 0], [x, y, 0], .022, .022, 8).slab(x - .09, 0, -.12, x + .09, .012, .12, .003)
      }
      g.set(PANEL, BONE, { rust: .15, grow: .35 }).slab(x0, y, -.12, x1, y + .015, .12, .003).slab(x0, y, -.13, x1,
        y + .13, -.115, .004).slab(x0, y, .115, x1, y + .13, .13, .004)
      g.set(DIRT, [.7, .62, .52], { rust: 0, grow: .7 }).slab(x0 + .01, y + .01, -.115, x1 - .01, y + .11, .115, .01)
      g.set(RUBBER, [.25, .25, .25], N).cyl([x0, y + .135, .03], [x1, y + .135, .03], .008, .008, 6)
      for (let x = x0 + .16; x < x1 - .1; x += .25) {
        const gone = r.f() < .12
        const h = r.r(.15, .24)
        if (!gone) berry(c, g, r, [x, y + .11, 0], h)
      }
      for (let i = 0; i < 3; i++) {
        c.use('plot', [x0 + (x1 - x0) * (i + .5) / 3, y + .13, .05], { wild: 'strawberry' })
      }
      strip(k, x0 + .2, x1 - .2, 2.05, PINK, 1.5)
      g.solid = true
      told(k, 'berries', m, y + .1, .2)
    })
  },
  mushrooms(k, x0, x1, B) {
    each(k, B, 2.2, () => {
      const { c, g, r } = k
      const m = (x0 + x1) / 2
      const w = .4
      g.hit(m, 1, 0, x1 - x0, 2, w * 2)
      g.solid = false
      g.set(TIMBER, [.95, .75, .55], { rust: 0, grow: .6 })
      for (let i = 0, n = Math.max(1, Math.round((x1 - x0) / 1.7)); i <= n; i++) {
        for (const z of [-w + .03, w - .03]) {
          const x = x0 + .03 + (x1 - x0 - .06) * i / n
          g.slab(x - .03, 0, z - .03, x + .03, 2, z + .03, .005)
        }
      }
      for (const y of [.15, .75, 1.35]) {
        g.set(TIMBER, [.9, .7, .5], { rust: 0, grow: .6 }).slab(x0, y - .03, -w, x1, y, w, .006)
        const bag = r.chance(.5)
        for (let x = x0 + .28; x < x1 - .2; x += .48) {
          const gone = r.f() < .14
          const s = r.r(.3, .5)
          const z = r.r(-.06, .06)
          if (gone) continue
          bag
            ? g.set(CERAMIC, [1.05, .98, .84], { rust: 0, grow: .2, ex: 4 }).blob(x, y + .12, z, .2, .15, .27, 12, .08)
            : g.set(BARK, [1.1, .95, .75], { rust: 0, grow: .5 }).cyl([x, y + .1, -w + .06], [x, y + .1, w - .06], .095,
              .1, 11)
          for (const q of [-.2, .02, .22]) c.plant([x, y + (bag ? .23 : .18), q], s, 'shroom')
        }
      }
      g.solid = true
      told(k, 'mushrooms', m, 1.1, w)
    })
  },
  // tanks in a frame, one after the other, with their air and their feeders overhead
  fish(k, x0, x1, B) {
    each(k, B, 2.7, () => {
      const { c, g, r, H } = k
      const n = Math.max(1, Math.floor((x1 - x0) / 2.6))
      for (let i = 0; i < n; i++) {
        const x = x0 + (x1 - x0) * (i + .5) / n
        const on = c.lampState(.8) ? 1 : 0
        const [hx, hz] = glass(g, x, 0, 2, 1, on)
        g.hit(x, 1.2, 0, hx * 2 + .1, 2.4, hz * 2 + .1)
        g.solid = false
        g.set(STEEL, [.55, .7, .68], { rust: .55, grow: .3 })
        for (const a of [-1, 1]) {
          for (const b of [-1, 1]) {
            g.slab(x + a * hx - .025, 0, b * hz - .025, x + a * hx + .025, 2.36, b * hz + .025, .004)
          }
        }
        for (const y of [.12, .54, 2.3]) {
          for (const b of [-1, 1]) {
            g.slab(x - hx, y, b * hz - .025, x + hx, y + .06, b * hz + .025, .004)
          }
        }
        for (const y of [.54, 2.3]) {
          for (const a of [-1, 1]) {
            g.slab(x + a * hx - .025, y, -hz, x + a * hx + .025, y + .06, hz, .004)
          }
        }
        g.set(CERAMIC, [.3, .42, .46], { rust: .1, grow: .3 }).slab(x - hx, .5, -hz, x + hx, .6, hz, .006)
        g.set(CERAMIC, [.9, .88, .8], { rust: 0, grow: .2 }).cyl([x - .3, .12, 0], [x - .3, .5, 0], .16, .16, 18).cyl([
          x + .3,
          .12,
          0
        ], [x + .3, .44, 0], .12, .12, 16)
        g.set(LAMP, on ? [.5, .95, 1] : [.08, .09, .09], { rust: 0, grow: 0, ex: on }).slab(x - hx + .05, 2.29, -.05,
          x + hx - .05, 2.3, .05, 0)
        if (on) {
          c.lamp([x, 1.5, hz + .4], [.24, .95, 1.05], 1, 5.5), c.lamp([x, 1.5, -hz - .4], [.24, .95, 1.05], 1, 5.5)
        }
        g.set(PANEL, [.95, .75, .2], { rust: .4 }).lathe(x + .4, 2.36, 0, [[.03, 0], [.13, .14], [.13, .34], [0, .36]],
          16)
        g.set(RUBBER, [.3, .3, .3], N).tube(
          curve([[x - .5, 2.3, .1], [x - .5, 2.55, .06], [x - .5, Math.min(H - .15, 2.8), 0]], 7),
          .012,
          6
        )
        g.solid = true
        for (const q of [-1, 1]) {
          c.use('look', [x, 1.45, q * hz], { what: on ? 'aquarium' : 'aquadead', label: LOOK.fish })
        }
      }
      g.solid = false
      g.set(STEEL, [.6, .75, .8], { rust: .4 }).cyl([x0, Math.min(H - .15, 2.8), 0], [x1, Math.min(H - .15, 2.8), 0],
        .045, .045, 12)
      g.solid = true
    })
  }
}

// Against a wall: two shelves of the same crop, or what belongs beside it. Origin at the foot of the wall, z out into
// the room
export function cropWall(c, name) {
  const { g, r } = c
  const k = { c, g, r, H: 3, wall: 1 }
  const z = .42
  if (name === 'fish') {
    g.push().move(0, 0, .55)
    CROPS.fish(k, -1.2, 1.2, .3)
    g.pop()
    return
  }
  if (name === 'citrus' || name === 'tomato' || name === 'wheat') {
    g.push().move(0, 0, z + (name === 'wheat' ? .16 : 0))
    CROPS[name](k, -1.3, 1.3, .3)
    g.pop()
    return
  }
  if (name === 'seedlings' || name === 'mushrooms' || name === 'berries') {
    g.push().move(0, 0, z)
    CROPS[name](k, -1.3, 1.3, .3)
    g.pop()
    return
  }
  const y1 = [.5, 1.35]
  g.hit(0, .9, .36, 2.7, 1.8, .64)
  g.solid = false
  g.set(STEEL, [.85, .95, .9], { rust: .4 })
  for (const x of [-1.32, 1.32]) {
    for (const q of [.06, .64]) g.cyl([x, 0, q], [x, 1.9, q], .016, .016, 7)
  }
  for (const y of y1) {
    g.set(PANEL, BONE, O).slab(-1.34, y - .025, .04, 1.34, y, .66, .005)
    for (let x = -1.15; x < 1.2; x += .29) {
      for (const q of [.2, .48]) {
        const gone = r.f() < .2
        const R = r.r(.065, .085)
        const t = r.pick(CLAY)
        const h = r.r(.18, .32)
        const kd = r.pick(['fern', 'broad', 'blade'])
        const col = r.pick([[1, .25, .3], [1, .7, .2], [.75, .4, 1], [1, 1, .95]])
        const Y = pot(g, x, y, q, R, t)
        if (!gone) {
          name === 'flowers' ? flower(g, r, [x, Y, q], h, col) : c.plant([x, Y, q], h, kd)
        }
      }
    }
    g.push().move(0, 0, .34)
    strip(k, -1.1, 1.1, y + .62, name === 'flowers' ? DAY : WHITE, 1.1, false)
    g.pop()
  }
  g.solid = true
  c.use('look', [0, 1.2, .66], { what: name, label: LOOK[name] })
}
