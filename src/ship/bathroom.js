// The small washroom: a toilet and a basin side by side, and the corner with towels, a robe on its hook and the scales.
import { M, curve, BLANK } from './geo.js'
import { PROPS, wc, pipe, rose, towel as hung } from './props.js'
import { alone } from './modern.js'
import { basin, shoe } from './home.js'
import { towel } from './lock.js'
import { coat } from './berth.js'
import { spin } from './shared.js'

const { STEEL, TIMBER, CERAMIC, FABRIC, PAPER, RUBBER } = M
const TAU = Math.PI * 2
const WOOD = [1.2, .92, .6]
const N = { rust: 0, grow: .1 }
const S = { rust: .3, grow: .05 }
const C2 = { rust: 0, grow: .06, ex: 2 }
const L4 = { rust: .15, grow: .14, ex: 4 }
const CHROME = [1.5, 1.5, 1.5]
const BONE = [1.15, 1.1, .95]
const CLOTH = [[1.35, 1.3, 1.15], [.5, .72, .78], [.85, .62, .4], [.62, .32, .28], [.5, .6, .42]]
const turned = (g, n, P) => {
  for (let i = 0; i + 1 < P.length; i++) spin(g, n, [P[i], P[i + 1]])
}

Object.assign(PROPS, alone({
  loo(c) {
    const { g, r } = c
    const s = r.chance(.5) ? 1 : -1
    const X = s * .68
    const B = -s * .6
    const lam = r.pick([[.5, .6, .55], [.62, .56, .42], [.42, .5, .6], [.72, .7, .62]])
    wc(c, X, r.chance(.5))
    g.solid = false
    // a screen between them, as high as a shoulder
    g.set(CERAMIC, lam, L4).slab(s * .14 - .014, .14, .02, s * .14 + .014, 1.5, .98, .004)
    g.set(STEEL, CHROME, S).cyl([s * .14, 0, .95], [s * .14, .14, .95], .014, .014, 8)
    turnedAt(g, s * .14, 0, .95, [[.034, 0], [.03, .012], [.014, .014]])
    for (const y of [.35, 1.3]) {
      g.slab(s * .14 - .022, y - .03, .0, s * .14 + .022, y + .03, .05, .003)
    }
    // paper on the screen, two more rolls on the cistern, and the brush
    g.push().move(s * .154, .82, .62).rotY(s * Math.PI / 2)
    g.set(STEEL, CHROME, S).tube(curve([[-.075, .06, 0], [-.075, .06, .05], [-.075, 0, .062], [.05, 0, .062]], 9),
      .0055, 6)
    if (r.chance(.75)) {
      g.set(PAPER, [1, .98, .92], { rust: 0, grow: .1, ex: BLANK })
      g.push().move(-.058, 0, .062).rotZ(-Math.PI / 2)
      turned(g, 22, [[.018, 0], [.05, 0], [.05, .1], [.018, .1], [.018, 0]])
      g.pop()
      const l = r.r(.06, .22)
      g.sheet(2, 5, (u, v) => [-.057 + u * .098, -v * l, .1125 + .004 * Math.sin(v * 5)])
    }
    g.pop()
    for (let i = 0; i < r.i(0, 3); i++) {
      g.push().move(X + [-.09, .05, -.02][i], .806 + (i > 1 ? .098 : 0), .125)
      g.set(PAPER, [1, .98, .92], { rust: 0, grow: .08, ex: BLANK })
      turned(g, 22, [[.05, 0], [.05, .097], [.018, .097], [.018, .02]])
      g.pop()
    }
    g.push().move(X + s * .3, 0, .16)
    g.set(CERAMIC, [.85, .86, .82], L4)
    turned(g, 20, [[.05, 0], [.055, .02], [.045, .13], [.04, .13], [.038, .03]])
    g.set(CERAMIC, [.85, .86, .82], C2).tube([[0, .05, 0], [.006, .4, .01]], .008, 7)
    g.pop()
    // the basin, its glass and its shelf
    basin(g, B, .86, BONE)
    g.set(STEEL, CHROME, S).tube(curve([[B, .86, .08], [B, 1.0, .1], [B, 1.02, .2], [B, .965, .23]], 8), .013, 8)
    for (const q of [-1, 1]) {
      g.push().move(B + q * .1, .858, .085)
      turned(g, 14, [[.022, 0], [.02, .035], [.026, .04], [.024, .055], [.001, .058]])
      g.pop()
    }
    pipe(c, [[B, .72, .27], [B, .5, .27], [B, .5, -.04]], .022)
    rose(g, B, .5, .005, .05)
    c.part([B, .965, .23], 'tap')
    const round = r.chance(.5)
    const my = 1.56
    if (round) {
      g.set(TIMBER, WOOD.map(v => v * .8), N).tube(
        Array.from({ length: 33 },
          (_, i) => [B + Math.cos(i / 32 * TAU) * .305, my + Math.sin(i / 32 * TAU) * .305, .03]),
        .014,
        7
      )
      g.set(CERAMIC, [.5, .5, .5], { rust: 0, grow: 0, ex: 6 }).sheet(40, 1, (u, v) => {
        const a = -u * TAU
        return [B + Math.cos(a) * .3 * (v * .999 + .001), my + Math.sin(a) * .3 * (v * .999 + .001), .028]
      })
    } else {
      g.set(STEEL, CHROME, S).slab(B - .29, my - .37, .01, B + .29, my + .37, .026, .003)
      g.set(CERAMIC, [.5, .5, .5], { rust: 0, grow: 0, ex: 6 }).slab(B - .275, my - .355, .026, B + .275, my + .355,
        .03, 0)
    }
    {
      const y = 1.13
      g.set(CERAMIC, [.8, .84, .82], L4).slab(B - .3, y, .02, B + .3, y + .014, .14, .004)
      g.set(STEEL, CHROME, S)
      for (const q of [-.22, .22]) {
        g.slab(B + q - .008, y - .04, .015, B + q + .008, y, .1, .002)
      }
      const cup = r.pick([[.75, .35, .25], [.3, .5, .55], [.9, .86, .75]])
      g.push().move(B - .2, y + .0145, .08)
      g.set(CERAMIC, cup, C2)
      turned(g, 20, [[.03, 0], [.035, .09], [.032, .09], [.028, .01], [.001, .01]])
      for (let i = r.i(1, 3); i--;) {
        const a = r.r(0, 6)
        const t = r.pick([[.75, .2, .15], [.15, .4, .6], [.85, .7, .2], [.3, .5, .25]])
        const q = [Math.cos(a) * .035, .165, Math.sin(a) * .03]
        g.set(CERAMIC, t, C2).tube([[-q[0] * .4, .015, -q[2] * .4], q], .0034, 5)
        g.set(FABRIC, [1.5, 1.5, 1.45], N).tube([[q[0] * .96 + .003, .143, q[2]], [q[0] + .003, .165, q[2]]], .0056, 5)
      }
      g.pop()
      for (let i = 0; i < 4; i++) {
        if (r.chance(.25)) continue
        const x = B - .08 + i * .095
        const h = r.r(.06, .13)
        const R = r.r(.016, .026)
        const t = r.pick([[.2, .32, .22], [.55, .35, .15], [.8, .78, .7], [.25, .3, .45], [.65, .3, .3]])
        g.push().move(x, y + .0145, .08 + r.r(-.02, .02))
        g.set(CERAMIC, t, C2)
        turned(g, 16, [[R, 0], [R, h * .75], [R * .45, h * .86]])
        g.set(CERAMIC, [.12, .12, .12], C2)
        turned(g, 14, [[R * .5, h * .86], [R * .5, h], [.001, h]])
        g.pop()
      }
    }
    // the soap
    if (r.chance(.75)) {
      g.set(CERAMIC, r.pick([[.85, .8, .6], [.6, .7, .55], [.85, .6, .6]]), C2).blob(B + .33, .876, .17, .042, .014,
        .028, 14, .02)
    }
    {
      const x = B - s * .53
      g.set(STEEL, CHROME, S).cyl([x, 1.32, .012], [x, 1.32, .018], .02, .02, 12).tube(
        curve([[x, 1.325, .016], [x, 1.305, .05], [x, 1.33, .066]], 6),
        .0045,
        6
      )
      if (r.chance(.85)) hung(g, x, 1.312, .045, 1, r, r.pick(CLOTH), r.r(.45, .6))
    }
    {
      const x = B + s * .32
      g.push().move(x, 0, .3)
      g.set(CERAMIC, r.pick([[.7, .72, .68], [.3, .42, .45], [.6, .3, .2]]), L4)
      turned(g, 24, [[.1, 0], [.125, .26], [.12, .262], [.095, .012], [.001, .012]])
      g.set(PAPER, [1, .97, .9], { rust: 0, grow: .1, ex: BLANK })
      for (let i = r.i(1, 5); i--;) {
        g.blob(r.r(-.05, .05), .04 + i * .035, r.r(-.05, .05), .04, .03, .035, 9, .35)
      }
      g.pop()
    }
    g.solid = true
    g.hit(s * .14, .82, .5, .04, 1.36, .97)
    g.hit(B, .5, .26, .9, .8, .48)
    c.use('look', [B, my, .05], { what: 'mirror', label: 'The mirror', f: [0, 0, 1], hw: .29 })
  },
  hamper(c) { // towels on a rack, a robe, a basket for what is to be washed, the scales
    const { g, r } = c
    const t = r.shuffle([...CLOTH])
    g.solid = false
    g.set(STEEL, CHROME, S)
    for (const x of [-1.05, -.15]) {
      g.slab(x - .008, 1.5, .01, x + .008, 1.62, .03, .002).cyl([x, 1.6, .02], [x, 1.6, .3], .007, .007, 8)
    }
    for (const z of [.06, .12, .18, .24, .3]) {
      g.cyl([-1.05, 1.6, z], [-.15, 1.6, z], .006, .006, 8)
    }
    for (const x of [-.83, -.38]) {
      for (let i = r.i(1, 4), y = 1.607; i--; y += .058) {
        g.push().move(x, y, .18)
        towel(g, r, 0, 0, 0, .36, .24, t[r.i(0, 1)])
        g.pop()
      }
    }
    g.set(STEEL, CHROME, S).cyl([-1.05, 1.36, .07], [-.15, 1.36, .07], .007, .007, 8)
    for (const x of [-1.05, -.15]) g.cyl([x, 1.36, .01], [x, 1.36, .076], .007, .007, 8)
    // folded once over the rail, a border woven into each end
    {
      const w = .25
      const x = r.r(-.8, -.45)
      const a = r.r(.42, .6)
      const b = a * r.r(.6, .85)
      const ph = r.r(0, 6)
      const tint = t[1]
      const T = a + b
      for (const f of [1, -1]) {
        const from = g.n
        g.set(FABRIC, tint, N).sheet(26, 26, (u, v) => {
          const e = f > 0 ? u : 1 - u
          const l = v * T
          const d = Math.abs(l - a)
          const k = Math.min(1, d * 3.2)
          const X = x + (e - .5) * w * 2 * (.93 + .07 * k + .03 * Math.sin(d * 9 + ph))
          const n = (.013 * Math.sin(e * 15 + ph) + .006 * Math.sin(e * 31 + ph * 2)) * k
          const front = l < a
          const o = Math.min(1, d / .012)
          return [X, 1.369 - d + .006 * Math.sin(e * 15 + ph) * k,
            .07 + (front ? 1 : -1) * (.011 * Math.sqrt(1 - (1 - o) ** 2) + (front ? .012 * k : 0)) +
            n * (front ? 1 : .5) + f * .0011]
        })
        g.paint(from, (u, v) => {
          const q = Math.min(v, 1 - v) * T
          const on = q > .045 && q < .075 || q > .09 && q < .1
          return tint.map(z => z * (on ? .5 : 1))
        })
        g.weave(from, 1.6, 3)
      }
    }
    const robe = r.chance(.8)
    if (robe) {
      g.set(STEEL, CHROME, S).tube(curve([[.3, 1.62, .01], [.3, 1.6, .06], [.3, 1.63, .09]], 6), .006, 6)
      g.push().move(.3, 1.6, .09)
      coat(g, r, t[2].map(v => v * .9), .95)
      g.pop()
      c.use('look', [.3, 1.2, .2], { what: 'robe', label: 'A bathrobe' })
    }
    // the basket: woven round, its lid a little to one side
    {
      const x = .88
      const z = .3
      const R = .21
      const q = 48
      g.push().move(x, 0, z)
      g.set(TIMBER, [1.1, .8, .46], N)
      for (let j = 0; j < 11; j++) {
        const y = .02 + j * .046
        const k = R * (.9 + .1 * Math.sin(j / 10 * 2.2))
        g.sheet(q, 2, (u, v) => {
          const a = u * TAU
          const e = Math.sin(a * 12 + (j & 1) * Math.PI) * .006 + .007 * Math.sin(v * Math.PI)
          return [Math.sin(a) * (k + e), y + v * .046, Math.cos(a) * (k + e)]
        })
      }
      g.tube(
        Array.from({ length: 25 },
          (_, i) => [Math.sin(i / 24 * TAU) * R * .985, .53, Math.cos(i / 24 * TAU) * R * .985]),
        .011,
        6
      )
      if (r.chance(.6)) {
        g.push().move(.02, .545, .01).rotZ(.05)
        turned(g, 32, [[R + .01, 0], [R + .012, .014], [R * .5, .034], [.001, .038]])
        g.set(TIMBER, WOOD, N)
        turned(g, 14, [[.016, .036], [.02, .06], [.001, .066]])
        g.pop()
      } else {
        g.set(FABRIC, t[3], N)
        g.blob(0, .5, 0, R * .85, .08, R * .85, 16, .2)
        g.set(FABRIC, t[0], N).blob(.05, .55, .05, .1, .05, .12, 12, .25)
      }
      g.pop()
    }
    // the scales
    {
      g.push().move(-.62, 0, .62).rotY(r.r(-.25, .25))
      const q = r.pick([[.82, .8, .72], [.45, .62, .6], [.8, .55, .5]])
      g.set(CERAMIC, q, L4).slab(-.15, .012, -.17, .15, .048, .15, .014)
      g.set(RUBBER, [.3, .3, .3], N).slab(-.125, .048, -.06, .125, .052, .135, .002)
      for (let i = 0; i < 9; i++) {
        g.slab(-.12, .052, -.052 + i * .021, .12, .054, -.044 + i * .021, 0)
      }
      g.set(STEEL, CHROME, S)
      for (const x of [-.12, .12]) {
        for (const z of [-.14, .12]) g.cyl([x, 0, z], [x, .012, z], .016, .016, 10)
      }
      g.push().move(0, .0485, -.115)
      turned(g, 26, [[.045, 0], [.044, .006], [.038, .006]])
      g.set(CERAMIC, [.93, .92, .86], C2)
      spin(g, 26, [[.038, .004], [.001, .004]])
      g.set(CERAMIC, [.1, .1, .1], C2)
      for (let i = -6; i <= 6; i++) {
        const a = i * .2
        const w = .0008
        const p = (k, e) => [Math.sin(a) * k + Math.cos(a) * e, .0045, -Math.cos(a) * k + Math.sin(a) * e]
        g.quad(p(i % 3 ? .031 : .027, -w), p(i % 3 ? .031 : .027, w), p(.036, w), p(.036, -w), [0, 1, 0])
      }
      g.set(CERAMIC, [.75, .08, .05], C2).quad([-.0009, .005, .008], [.0009, .005, .008], [.0009, .005, -.031], [-.0009,
        .005, -.031], [0, 1, 0])
      g.pop()
      g.pop()
    }
    if (r.chance(.6)) {
      for (const s of [-1, 1]) {
        shoe(g, .3 + s * .06 + r.r(-.02, .02), 0, .42 + r.r(-.04, .04), t[2].map(v => v * .8), r.r(-.3, .3))
      }
    }
    g.solid = true
    if (robe) g.hit(.3, 1.2, .09, .5, 1, .16)
    g.hit(.88, .28, .3, .44, .56, .44)
    g.hit(-.6, 1.62, .16, .95, .3, .3)
    g.hit(-.6, 1, .06, .95, .75, .09)
    c.use('look', [-.62, .08, .66], { what: 'bathscale', label: 'The scales' })
    c.use('search', [.88, .5, .32], { what: 'basket' })
  }
}))

function turnedAt(g, x, y, z, P) {
  g.push().move(x, y, z)
  turned(g, 14, P)
  g.pop()
}
