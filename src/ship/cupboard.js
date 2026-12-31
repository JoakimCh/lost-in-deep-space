// Three more things people kept behind small doors: a darkroom, the lost property, and the boxes for the day they
// arrive.
// Each is called by SECRET in closet.js: origin at the wall, z out into the room, about 2.1 wide.
import { M, curve, BLANK } from './geo.js'
import { shoe } from './home.js'
import { suitcase } from './seats.js'
import { rabbit } from './playroom.js'
import { carton } from './carton.js'
import { spin } from './shared.js'
import { text } from './signs.js'

const { STEEL, TIMBER, CERAMIC, FABRIC, PAPER, LAMP } = M
const TAU = Math.PI * 2
const WOOD = [1.15, .88, .6]
const CHROME = [1.45, 1.45, 1.42]
const N = { rust: 0, grow: .05 }
const S = { rust: .3, grow: .05 }
const L4 = { rust: .1, grow: .12, ex: 4 }
const C2 = { rust: 0, grow: .03, ex: 2 }
const SHEET = { rust: 0, grow: .03, ex: BLANK }
const turned = (g, n, P) => {
  for (let i = 0; i + 1 < P.length; i++) spin(g, n, [P[i], P[i + 1]])
}

const soft = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

const oval = (u, v, x, y, a, b) => 1 - soft(.8, 1.15, Math.hypot((u - x) / a, (v - y) / b))
const mix = (a, b, t) => a + (b - a) * t

// what is on the photographs: brightness by place, u to the right, v up
const SEEN = [
  // a corridor with a light at its end
  (u, v) => {
    const d = Math.max(Math.abs(u - .5) * 2, Math.abs(v - .52) * 2)
    const q = .5 + .5 * Math.cos(9 / (d + .16))
    return d < .16 ? .95 : mix(.5 - d * .3, .12, q * .7) + (v > .8 ? .1 : 0)
  },
  // somebody
  (u, v) =>
    mix(mix(mix(.62 + v * .2, .2, oval(u, v, .5, .02, .4, .36)), .72, oval(u, v, .5, .55, .17, .22)), .1,
      oval(u, v, .5, .76, .19, .12)),
  // two of them
  (u, v) =>
    mix(
      mix(mix(mix(.4, .75, oval(u, v, .3, .1, .26, .42)), .7, oval(u, v, .32, .6, .12, .15)), .15,
        oval(u, v, .72, .05, .26, .42)),
      .62,
      oval(u, v, .68, .55, .12, .15)
    ),
  // something round and very large, from a window
  (u, v) => {
    const R = Math.hypot(u - .9, v + .5)
    return R < 1.02 ? mix(.9, .14, soft(1, .62, R)) : .05
  },
  // the cat
  (u, v) =>
    mix(mix(mix(.7, .3, soft(.32, .26, v)), .12, oval(u, v, .48, .36, .22, .2)), .12,
      Math.max(oval(u, v, .62, .62, .12, .12), oval(u, v, .55, .76, .04, .08), oval(u, v, .69, .76, .04, .08))),
  // a plant on a sill
  (u, v) =>
    mix(.8, .25, oval(u, v, .5, .5, .1, .5)) - .35 * oval(u, v, .3, .62, .2, .08) -
    .35 * oval(u, v, .72, .74, .2, .08) - .3 * oval(u, v, .7, .4, .17, .07)
]

// hangs from (0, 0), its picture towards +z; dev: how far it has come
function photo(g, k, w, h, dev = 1, f = 1) {
  const e = .012
  const bend = v => f * .014 * Math.sin(v * 2.6) * (1 - v)
  g.set(CERAMIC, [.9, .88, .8], C2).sheet(2, 6, (u, v) => [(u - .5) * w, (v - 1) * h, bend(v)]).sheet(2, 6,
    (u, v) => [(.5 - u) * w, (v - 1) * h, bend(v) - .0008])
  const from = g.n
  g.sheet(20, 24, (u, v) => {
    const q = (v * (h - 2 * e) + e) / h
    return [(u - .5) * (w - 2 * e), (q - 1) * h, bend(q) + .0008]
  })
  g.paint(from, (u, v) => {
    const s = mix(.86, Math.max(.03, SEEN[k](u, v)), dev)
    return [s * 1.02, s, s * .93]
  })
}

const rack = (g, ys, d = .45) => {
  g.set(TIMBER, WOOD, { rust: .1, grow: .12 })
  for (const y of ys) {
    g.slab(-1.05, y, .03, 1.05, y + .025, d, .004)
    g.hit(0, y, d / 2, 2.1, .05, d)
  }
  for (const x of [-1.05, 1.05]) g.slab(x - .02, 0, .03, x + .02, ys.at(-1) + .3, d, .004)
}

export const CUPBOARD = {
  darkroom(c) { // a red lamp, three trays and a line with pegs
    const { g, r } = c
    const H = .88
    const D = .6
    g.set(TIMBER, WOOD, { rust: .1, grow: .1 }).slab(-1.05, H - .04, .02, 1.05, H, D, .006).slab(-1.02, .3, .05, 1.02,
      .325, D - .06, .004)
    for (const x of [-1, 1]) {
      for (const z of [.07, D - .05]) {
        g.slab(x - .03, 0, z - .03, x + .03, H - .04, z + .03, .005)
      }
    }
    g.hit(0, H / 2, D / 2, 2.1, H, D)
    g.solid = false
    // the trays, each with what is in it; in the middle one a picture is still on its way
    for (let i = 0; i < 3; i++) {
      const x = -.02 + i * .34
      const w = .15
      const d = .19
      const z = .32
      const t = [[.75, .2, .15], [.82, .8, .72], [.3, .42, .5]][i]
      const y = H
      g.set(CERAMIC, t, L4).slab(x - w, y, z - d, x + w, y + .008, z + d, 0)
      for (const s of [-1, 1]) {
        g.slab(x + s * w - .006, y, z - d, x + s * w + .006, y + .06, z + d, .003).slab(x - w, y, z + s * d - .006,
          x + w, y + .06, z + s * d + .006, .003)
      }
      g.set(CERAMIC, [[.2, .1, .06], [.16, .16, .13], [.1, .13, .14]][i], C2).slab(x - w + .006, y + .008, z - d + .006,
        x + w - .006, y + .034, z + d - .006, 0)
      if (i < 2) {
        g.push().move(x + r.r(-.02, .02), y + .0355, z - .1).rotY(r.r(-.12, .12)).rotX(-Math.PI / 2)
        photo(g, r.i(0, 5), .16, .21, i ? .95 : r.r(.25, .55), 0)
        g.pop()
      }
      g.set(STEEL, CHROME, S).tube([[x + w - .03, y + .036, z + .08], [x + w + .03, y + .075, z + .17]], .004, 5)
    }
    // the enlarger: board, column, lamp house, bellows, lens
    g.push().move(-.68, H, .3)
    g.set(TIMBER, WOOD.map(v => v * .8), N).slab(-.23, 0, -.22, .23, .025, .24, .005)
    g.set(PAPER, [1, .97, .9], SHEET).slab(-.1, .025, -.06, .1, .0262, .19, 0)
    g.set(STEEL, CHROME, S).cyl([0, .025, -.17], [0, .82, -.17], .016, .016, 14)
    g.set(CERAMIC, [.16, .17, .17], L4).slab(-.035, .5, -.2, .035, .6, -.12, .006).slab(-.02, .53, -.13, .02, .57, .02,
      .004)
    g.push().move(0, .55, .08)
    turned(g, 26, [[.001, .3], [.05, .285], [.082, .24], [.088, .16], [.088, .06], [.07, .04], [.07, .02]])
    g.set(CERAMIC, [.06, .06, .06], L4)
    turned(g, 22, [[.062, .02], [.05, .005], [.058, -.01], [.045, -.025], [.052, -.04], [.036, -.055]])
    g.set(STEEL, CHROME, S)
    turned(g, 20, [[.034, -.052], [.034, -.085], [.022, -.09], [.001, -.086]])
    g.pop()
    g.set(CERAMIC, [.1, .1, .1], L4).cyl([.036, .55, -.16], [.06, .55, -.16], .026, .026, 16)
    g.pop()
    // brown bottles under the bench, and a tongs' worth of small things
    for (let i = 0; i < 6; i++) {
      if (r.chance(.2)) continue
      const x = -.85 + i * .3
      const h = r.r(.18, .27)
      g.push().move(x + r.r(-.03, .03), .325, .3 + r.r(-.05, .05))
      g.set(CERAMIC, r.pick([[.2, .1, .04], [.2, .1, .04], [.75, .74, .68]]), C2)
      turned(g, 18, [[.052, 0], [.055, h * .7], [.03, h * .86], [.02, h * .9], [.02, h]])
      g.set(CERAMIC, [.08, .08, .08], C2)
      turned(g, 14, [[.024, h - .01], [.024, h + .02], [.001, h + .02]])
      g.set(PAPER, [1, .94, .78], SHEET).sheet(6, 1, (u, v) => {
        const a = (u - .5) * 1.7
        return [Math.sin(a) * .0562, h * (.2 + v * .36), Math.cos(a) * .0562]
      })
      g.pop()
    }
    // the lamp, and the line with what came out well
    const on = c.lampState(.75)
    g.set(CERAMIC, [.14, .14, .14], L4).slab(-.06, 1.94, .01, .06, 2.02, .06, .006)
    g.push().move(0, 1.9, .1)
    g.set(LAMP, on ? [1, .07, .03] : [.2, .03, .02], { ex: on })
    turned(g, 20, [[.001, -.075], [.036, -.066], [.052, -.03], [.046, .015], [.03, .035]])
    g.set(CERAMIC, [.14, .14, .14], L4)
    turned(g, 20, [[.034, .03], [.036, .075], [.001, .08]])
    g.pop()
    if (on) c.lamp([0, 1.85, .28], [1.7, .16, .07], on, 4)
    const Y = x => 1.71 - .05 * (1 - (x / 1.05) ** 2)
    g.set(STEEL, [1, 1, .95], S).tube(Array.from({ length: 13 }, (_, i) => {
      const x = -1.05 + i * .175
      return [x, Y(x), .2]
    }), .0016, 4)
    for (const s of [-1, 1]) {
      g.cyl([s * 1.05, 1.71, .0], [s * 1.05, 1.71, .205], .006, .006, 8)
    }
    const K = r.shuffle([0, 1, 2, 3, 4, 5])
    for (let i = 0; i < 7; i++) {
      if (i && r.chance(.15)) continue
      const x = -.9 + i * .3 + r.r(-.02, .02)
      const wide = K[i % 6] % 3 === 0
      g.push().move(x, Y(x) - .012, .2).rotY(r.r(-.25, .25))
      photo(g, K[i % 6], wide ? .24 : .17, wide ? .18 : .22)
      g.set(TIMBER, [1.4, 1.1, .7], N)
      for (const s of [-1, 1]) {
        g.slab(s * .06 - .005, -.02, -.006, s * .06 + .005, .035, .008, .001)
      }
      g.pop()
    }
    g.solid = true
    g.hit(0, 1.6, .2, 2, .3, .06)
    c.surf([.5, .355, .3])
    return ['darkroom', 'Photographs, hung up to dry', [0, 1.55, .25]]
  },
  lost(c) { // everything somebody put down and somebody else picked up
    const { g, r } = c
    const Y = [.12, .62, 1.12]
    const T = [[.5, .24, .18], [.2, .34, .42], [.62, .5, .28], [.3, .4, .28], [.55, .5, .44]]
    rack(g, Y)
    for (const y of [1.68]) {
      g.set(CERAMIC, [.84, .8, .68], L4).slab(-.62, y, .03, .62, y + .2, .042, .003)
      text(g, ' ', 0, y + .1, .0428, .2, [.84, .8, .68], { ink: 1, pad: 0, width: 1.24, grow: .12 })
      text(g, 'LOST AND FOUND', 0, y + .1, .0437, .1, [.84, .8, .68], { ink: 1, pad: 0, grow: .12 })
    }
    g.set(TIMBER, WOOD, N)
    for (const y of Y.slice(0, 2)) {
      for (const x of [-.35, .35]) g.slab(x - .009, y + .025, .04, x + .009, y + .5, .43, .003)
    }
    g.solid = false
    const tag = (x, y, z, a = 0) => {
      g.push().move(x, y, z).rotZ(a)
      g.set(PAPER, [.95, .8, .52], SHEET).slab(-.022, -.075, 0, .022, 0, .0012, 0)
      g.set(CERAMIC, [.12, .1, .12], C2)
      for (let i = 0; i < 3; i++) {
        g.quad([-.015, -.03 - i * .013, .0016], [r.r(0, .015), -.03 - i * .013, .0016], [r.r(0, .015), -.027 - i * .013,
          .0016], [-.015, -.027 - i * .013, .0016], [0, 0, 1])
      }
      g.set(STEEL, [1.3, 1.2, 1], N).tube([[0, -.006, .001], [.004, .03, -.02]], .0008, 3)
      g.pop()
    }
    const glove = (x, y, z, yaw, t) => {
      g.push().move(x, y, z).rotY(yaw)
      g.set(FABRIC, t, N)
      g.sheet(16, 8, (u, v) => {
        const a = -u * TAU
        const w = [.04, .042, .036, .044, .05, .052, .05, .045, .036][Math.min(8, Math.floor(v * 8))]
        const w2 = [.04, .042, .036, .044, .05, .052, .05, .045, .036][Math.min(8, Math.floor(v * 8) + 1)]
        const k = v * 8 - Math.floor(v * 8)
        const q = w + (w2 - w) * k
        return [Math.cos(a) * q, .014 + Math.sin(a) * .013, .09 - v * .17]
      })
      for (let i = 0; i < 4; i++) {
        const X = -.028 + i * .0187
        const l = [.05, .065, .07, .055][i]
        g.tube([[X, .013, -.07], [X * 1.15, .014, -.08 - l * .6], [X * 1.25, .009, -.08 - l]], .0098, 7, true)
      }
      g.tube([[.045, .013, 0], [.068, .013, -.03], [.075, .009, -.06]], .011, 7, true)
      g.pop()
    }
    // gloves on pegs, never two alike, and knitted hats on the shelf under them
    const G = r.shuffle([...T])
    g.set(TIMBER, WOOD.map(v => v * .8), N).slab(-.98, 1.56, .01, .98, 1.62, .03, .003)
    for (let i = 0; i < 6; i++) {
      const x = -.85 + i * .34
      g.set(TIMBER, WOOD, N).cyl([x, 1.59, .03], [x, 1.6, .085], .008, .01, 9)
      if (r.chance(.12)) continue
      g.push().move(x, 1.5, .066).rotZ(r.r(-.08, .08)).rotX(-Math.PI / 2)
      glove(0, 0, 0, 0, G[i % 5].map(v => v * r.r(1.5, 1.9)))
      g.pop()
      tag(x + .055, 1.585, .07, r.r(-.15, .15))
    }
    for (let i = 0; i < 5; i++) {
      if (r.chance(.2)) continue
      const t = r.pick(T).map(v => v * 1.6)
      const R = r.r(.095, .11)
      g.push().move(-.8 + i * .4 + r.r(-.05, .05), 1.146, .25)
      g.set(FABRIC, t, N).sheet(48, 12, (u, v) => {
        const a = u * TAU
        const rib = v < .3 ? .003 * Math.sin(a * 24) * Math.sin(v / .3 * Math.PI) : 0
        const q = v < .3 ? 1.06 + .05 * Math.sin(v / .3 * Math.PI) : Math.sqrt(Math.max(0, 1 - ((v - .3) / .7) ** 2.4))
        return [Math.sin(a) * (R * q + rib), .15 * v, Math.cos(a) * (R * q + rib)]
      })
      g.set(FABRIC, r.pick(T).map(v => v * 1.8), N).blob(0, .165, 0, .027, .025, .027, 12, .3)
      g.pop()
    }
    // middle: spectacles, the rabbit, single shoes
    for (let i = 0; i < 4; i++) {
      g.push().move(-.84 + (i & 1) * .22, .645, .16 + (i >> 1) * .15).rotY(r.r(-.3, .3))
      g.set(r.chance(.5) ? CERAMIC : STEEL, r.pick([[.14, .08, .05], [.05, .05, .06], [1.4, 1.2, .7]]), C2)
      for (const s of [-1, 1]) {
        g.tube(
          Array.from({ length: 15 },
            (_, k) => [s * .034 + Math.cos(k / 14 * TAU) * .024, .024 + Math.sin(k / 14 * TAU) * .02, 0]),
          .0019,
          5
        ).tube([[s * .058, .03, 0], [s * .06, .03, -.09], [s * .058, .012, -.125]], .0016, 4)
      }
      g.tube(curve([[-.01, .028, 0], [0, .034, .002], [.01, .028, 0]], 5), .0018, 4)
      g.pop()
    }
    g.push().move(0, .645, .14).rotY(r.r(-.3, .3))
    rabbit(g, r, r.pick([[1, .85, .7], [.7, .72, .78]]))
    g.pop()
    tag(.12, .62, .455)
    for (let i = 0; i < 3; i++) {
      shoe(g, .47 + i * .19, .645, .22, r.pick(T), r.r(-.2, .2) + (i & 1 ? 0 : .1))
      tag(.47 + i * .19, .62, .455, r.r(-.12, .12))
    }
    // bottom: a case nobody opened, a pile of scarves, boots
    g.push().move(-.7, .145, .22)
    suitcase(g, r, .46, .36, .15, r.pick([[.4, .2, .12], [.2, .3, .32]]))
    g.pop()
    tag(-.6, .34, .36, .1)
    for (let i = 0; i < 4; i++) {
      g.set(FABRIC, r.pick(T), N).blob(r.r(-.09, .09), .18 + i * .035, .24 + r.r(-.03, .03), .19 - i * .025, .032,
        .14 - i * .015, 14, .16)
    }
    g.push().move(.72, .145, .24)
    carton(g, r, .42, .28, .3, 'KEYS')
    g.pop()
    g.push().move(.9, 1.6, .06)
    g.set(STEEL, CHROME, S).tube(curve([[0, .02, -.05], [0, 0, 0], [0, .025, .02]], 5), .005, 6)
    g.pop()
    g.solid = true
    c.surf([.15, .15, .3])
    return ['lost', 'Lost property', [0, 1.1, .35]]
  },
  arrival(c) { // for the day they get there
    const { g, r } = c
    const P = [[.8, .22, .16], [.9, .68, .2], [.2, .5, .52], [.85, .82, .7], [.4, .5, .25]]
    rack(g, [.12, .72, 1.3], .5)
    g.solid = false
    for (const [x, w, h, s] of [[-.68, .6, .4, 'LANTERNS'], [.05, .56, .34, 'FLAGS'], [.7, .5, .42, 'CUPS']]) {
      g.push().move(x, .145, .27).rotY(r.r(-.05, .05))
      carton(g, r, w, h, .36, s)
      g.pop()
    }
    // paper lanterns, one of them pulled open to see if it still would
    for (let i = 0; i < 4; i++) {
      const open = i === 1
      const x = -.82 + i * .3 + (i > 1 ? .12 : 0)
      const R = open ? .15 : .13
      const h = open ? .27 : .035
      const n = 9
      const t = P[i % 5]
      g.push().move(x, .746, .26)
      g.set(CERAMIC, t, C2).sheet(30, open ? 36 : 6, (u, v) => {
        const a = u * TAU
        const q = Math.sin(v * Math.PI)
        const z = open ? Math.sin(v * n * TAU) * .004 : 0
        return [Math.sin(a) * (R * (.42 + .58 * Math.sqrt(q)) + z), v * h,
          Math.cos(a) * (R * (.42 + .58 * Math.sqrt(q)) + z)]
      })
      g.set(TIMBER, WOOD, N)
      turned(g, 22, [[R * .42, h], [R * .44, h + .006], [R * .36, h + .006], [R * .36, h - .004]])
      g.pop()
    }
    // paper hats in each other, a bundle of candles, a tin of whistles
    g.push().move(.55, .746, .25)
    for (let i = 0; i < 6; i++) {
      g.set(CERAMIC, P[(i * 2 + 1) % 5], C2)
      const y = i * .03
      turned(g, 22, [[.075, y], [.002, y + .19]])
    }
    g.set(FABRIC, [1.5, 1.2, .6], N).blob(0, .345, 0, .02, .02, .02, 9, .3)
    g.pop()
    g.push().move(.86, .746, .25).rotY(.3)
    for (let i = 0; i < 7; i++) {
      const a = i / 6 * TAU
      const q = i === 6 ? 0 : .021
      g.set(CERAMIC, [.92, .86, .68], C2).cyl([-.12, .032 + Math.sin(a) * q, Math.cos(a) * q], [.12,
        .032 + Math.sin(a) * q, Math.cos(a) * q], .0098, .0098, 9).cyl([.12, .032 + Math.sin(a) * q, Math.cos(a) * q], [
          .135,
          .032 + Math.sin(a) * q,
          Math.cos(a) * q
        ], .001, .001, 3, false)
    }
    g.set(FABRIC, P[0], N)
    for (const x of [-.05, .05]) {
      g.tube(
        Array.from({ length: 13 }, (_, i) => [x, .032 + Math.sin(i / 12 * TAU) * .032, Math.cos(i / 12 * TAU) * .032]),
        .002,
        4
      )
    }
    g.pop()
    // the banner lies over the top shelf, painted by hand
    // letters by brush: strokes in a box one wide and one high
    {
      const W = .98
      const top = 1.332
      const z = .505
      const L = .3
      const t = [.86, .8, .64]
      const F = (u, v) => {
        const k = .006 * Math.sin(u * 17) * (1 - v)
        return v > .45
          ? [(u - .5) * 2 * W, top + .004 * Math.sin(u * 23), z - (v - .45) / .55 * .4]
          : [(u - .5) * 2 * W, top - (.45 - v) / .45 * L, z + .008 + k]
      }
      const from = g.n
      g.set(FABRIC, t.map(v => v * 1.5), N).sheet(36, 12, F)
      g.weave(from, 5, 2)
      const f2 = g.n
      g.sheet(18, 5, (u, v) => {
        const p = F(1 - u, v * .45)
        return [p[0], p[1], p[2] - .002]
      })
      g.weave(f2, 5, 1)
      const A = { W: [[0, 1, .24, 0, .5, .72, .76, 0, 1, 1]],
        E: [[.92, .98, .06, 1, .04, .02, .95, 0], [.05, .52, .74, .5]], A: [[0, 0, .5, 1, 1, 0], [.2, .36, .8, .36]],
        R: [[.06, 0, .04, 1, .7, .98, .88, .76, .68, .54, .06, .5], [.42, .5, .96, 0]],
        H: [[.04, 1, .05, 0], [.94, 1, .96, 0], [.05, .5, .95, .52]] }
      const h = .165
      const w = .1
      const b = .0115
      const P2 = (x, y) => {
        const u = x / (2 * W) + .5
        const p = F(u, Math.max(0, Math.min(.44, (y - (top - L)) / L * .45)))
        return [p[0], y, p[2] + .0016]
      }
      g.set(CERAMIC, [.5, .07, .05], C2)
      let x = -.735
      for (const ch of 'WE ARE HERE') {
        if (ch === ' ') {
          x += .1
          continue
        }
        const dy = r.r(-.006, .006)
        const a = r.r(-.05, .05)
        const y0 = top - .232 + dy
        for (const l of A[ch]) {
          for (let i = 0; i + 3 < l.length; i += 2) {
            const p = [x + l[i] * w + a * l[i + 1] * .1, y0 + l[i + 1] * h]
            const q = [x + l[i + 2] * w + a * l[i + 3] * .1, y0 + l[i + 3] * h]
            const d = Math.hypot(q[0] - p[0], q[1] - p[1])
            const e = [(q[0] - p[0]) / d * b, (q[1] - p[1]) / d * b]
            const n = [-e[1], e[0]]
            const K = Math.ceil(d / .05)
            for (let k = 0; k < K; k++) {
              const m = (t, s) =>
                P2(p[0] - e[0] * .8 + (q[0] - p[0] + e[0] * 1.6) * t + n[0] * s,
                  p[1] - e[1] * .8 + (q[1] - p[1] + e[1] * 1.6) * t + n[1] * s)
              g.quad(m(k / K, -1), m((k + 1) / K, -1), m((k + 1) / K, 1), m(k / K, 1), [0, 0, 1])
            }
          }
        }
        x += w + .043
      }
    }
    // a string of flags, tried out once and left hanging from the shelf's end
    {
      const n = 11
      const A = i => {
        const q = i / n
        return [-1.02 + q * 2.04, 1.95 - .2 * Math.sin(q * Math.PI), .12]
      }
      g.set(FABRIC, [1.2, 1.1, .9], N).tube(Array.from({ length: n + 1 }, (_, i) => A(i)), .0025, 4)
      for (let i = 0; i < n; i++) {
        const a = A(i + .12)
        const b = A(i + .88)
        const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - .17, .125 + r.r(-.01, .03)]
        g.set(CERAMIC, P[i % 5], C2).quad(a, m, m, b, [0, 0, 1]).quad(b, m, m, a, [0, 0, -1])
      }
      for (const s of [-1, 1]) {
        g.set(STEEL, CHROME, S).cyl([s * 1.02, 1.95, 0], [s * 1.02, 1.95, .125], .005, .005, 7)
      }
    }
    g.solid = true
    g.hit(0, 1.88, .12, 2, .3, .06)
    c.surf([-.3, 1.335, .2])
    return ['arrival', 'Boxes for the day they arrive', [0, 1.15, .5]]
  }
}
