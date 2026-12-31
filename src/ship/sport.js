// What else a gym has: wall bars, a rack of kit, and two bicycles that go nowhere.
// Wall pieces: the wall is z = 0, the room +z.
import { M, curve, plank } from './geo.js'
import { PROPS } from './props.js'
import { alone } from './modern.js'

const { STEEL, RUBBER, FABRIC, CERAMIC, TIMBER } = M
const TAU = Math.PI * 2
const NO = { rust: 0, grow: .04 }
const HOUSE = { rust: .3, grow: .1, ex: 4 }
const CHROME = [1.3, 1.3, 1.28]
const DARK = [.2, .2, .22]
const ring = (g, R, q, n = 32) =>
  g.tube(Array.from({ length: n + 1 }, (_, i) => [Math.sin(i * TAU / n) * R, Math.cos(i * TAU / n) * R, 0]), q, 7)

function rope(g, r, t) { // a skipping rope doubled over a peg at the origin
  g.set(FABRIC, t, NO)
  const L = r.r(.75, .95)
  const k = r.r(.05, .09)
  for (const s of [-1, 1]) {
    g.tube(curve([[0, .012, .03], [s * k, -.1, .035], [s * k * 1.25, -L * .5, .03], [s * k * .8, -L, .03]], 14), .0055,
      6)
    g.set(TIMBER, [1.3, .55, .3], NO).cyl([s * k * .8, -L + .01, .03], [s * k * .75, -L - .13, .03], .013, .017, 10)
    g.set(FABRIC, t, NO)
  }
  g.tube(
    curve([[-k * .4, 0, .04], [-k * .5, -L * .62, .05], [0, -L * .7, .05], [k * .5, -L * .62, .05], [k * .4, 0, .04]],
      16),
    .0055,
    6
  )
}

Object.assign(PROPS, alone({
  wallbars(c) { // three bays, fifteen bars, worn pale where the feet go
    const { g, r } = c
    const t = [1.9, 1.42, .92]
    g.solid = false
    g.set(TIMBER, t.map(v => v * .8), NO)
    for (const x of [-1.27, -.42, .42, 1.27]) {
      g.slab(x - .02, .02, .03, x + .02, 2.36, .13, .005).slab(x - .02, 2.22, .1, x + .02, 2.36, .24, .008)
      g.set(STEEL, CHROME, { rust: .3, grow: .02 })
      for (const y of [.3, 1.3, 2.1]) g.slab(x + .02, y, .012, x + .055, y + .05, .034, .002)
      g.set(TIMBER, t.map(v => v * .8), NO)
    }
    for (let i = 0; i < 15; i++) {
      const top = i === 14
      const y = top ? 2.31 : .14 + i * .148
      const z = top ? .2 : .088
      for (let b = 0; b < 3; b++) {
        g.set(TIMBER, plank(r, i < 5 ? t.map(v => v * 1.15) : t, .92, 1.08), { rust: 0, grow: 0 }).cyl([
          -1.27 + b * .847,
          y,
          z
        ], [-1.27 + (b + 1) * .847, y, z], .0165, .0165, 10, false)
      }
    }
    if (r.chance(.6)) {
      const x = r.r(-.2, .2) + r.pick([-.85, 0, .85]) - .18
      const y = .14 + r.i(7, 10) * .148
      const w = .36
      const q = r.pick([[1.5, 1.45, 1.3], [.5, .8, .85], [1.2, .75, .5]])
      const a = r.r(.35, .5)
      const b = r.r(.2, .4)
      const n0 = g.n
      g.set(FABRIC, q, NO)
      const band = (p, e) => {
        const d = e - Math.abs(p)
        return d > .05 && d < .11
      }
      for (const s of [1, -1]) {
        const n1 = g.n
        g.sheet(26, 20, (u, v) => {
          const U = s > 0 ? u : 1 - u
          const o = .021 + s * .0015
          const p = (v - a / (a + b)) * (a + b)
          const e = Math.PI * .5 * Math.max(-1, Math.min(1, p / .035))
          const k = Math.min(1, Math.abs(p) * 4)
          const f = k * (.011 + .009 * Math.sin(U * 21 + p * 3) + .003 * Math.sin(U * 47 + 1 - p * 6))
          const end = Math.max(0, Math.abs(p) - .035)
          return [x + w * (.5 + (U - .5) * (.93 + .1 * k)) + .008 * k * Math.sin(p * 9),
            y + Math.cos(e) * o - end * (1 - .035 * U + .015 * Math.sin(U * 5)), .088 - Math.sin(e) * (o + f)]
        })
        g.paint(n1, (u, v) => {
          const p = (v - a / (a + b)) * (a + b)
          return band(p, p < 0 ? a : b) ? q.map(z => z * .45) : q
        })
      }
      g.weave(n0, w * 3, 2)
    } // a towel over a bar
    g.solid = true
    g.hit(0, 1.18, .1, 2.6, 2.36, .16)
    c.use('look', [0, 1.3, .16], { what: 'wallbars', label: 'The wall bars' })
  },
  kit(c) { // hoops, ropes, and heavy balls on two shelves
    const { g, r } = c
    const t = [1.05, .76, .5]
    g.solid = false
    g.set(TIMBER, t, NO).slab(-.95, 1.72, .012, .95, 1.84, .034, .004)
    for (const x of [-.95, .93]) g.slab(x, 0, .02, x + .022, .95, .36, .003)
    for (const y of [.12, .62]) {
      g.slab(-.93, y, .02, .93, y + .02, .36, .002).slab(-.93, y + .02, .345, .93, y + .055, .36, .002)
    }
    const pegs = [-.75, -.42, -.09, .24, .5, .75]
    for (const x of pegs) {
      g.set(TIMBER, [1.4, 1, .62], NO).push().move(x, 1.78, .03).rotX(1.35).cyl([0, 0, 0], [0, .13, 0], .011, .013, 9)
        .pop()
    }
    const HOOP = [[.7, .12, .07], [.1, .32, .55], [.75, .55, .1], [.15, .42, .2]]
    for (let i = 0, n = r.i(2, 4); i < n; i++) {
      g.push().move(-.585 + r.r(-.02, .02), 1.795 - .37, .055 + i * .02).rotZ(r.r(-.05, .05))
      g.set(CERAMIC, HOOP[(i + c.who[0]) % 4], { rust: 0, grow: .06, ex: 4 })
      ring(g, .36, .0095)
      g.pop()
    }
    for (const x of pegs.slice(2)) {
      if (r.chance(.75)) {
        g.push().move(x, 1.8, .05)
        rope(g, r, r.pick([[1.1, 1, .8], [.7, .16, .1], [.2, .35, .5]]))
        g.pop()
      }
    }
    for (const y of [.14, .64]) {
      for (let x = -.8; x < .85;) {
        const R = r.r(.095, .135)
        if (r.chance(.85) && x + 2 * R < .92) {
          g.push().move(x + R, y + R * .97, .19).rotY(r.r(0, 6)).rotX(r.r(0, 3))
          g.set(CERAMIC, r.pick([[.3, .15, .07], [.22, .1, .05], [.4, .24, .12]]), { rust: 0, grow: .08, ex: 4 }).blob(
            0,
            0,
            0,
            R,
            R,
            R,
            18,
            0
          )
          g.set(CERAMIC, [.09, .05, .03], NO)
          for (const a of [0, 1.05, 2.09]) {
            g.push().rotY(a)
            ring(g, R + .0004, .0022, 22)
            g.pop()
          }
          g.pop()
        }
        x += 2 * R + r.r(.03, .09)
      }
    }
    g.solid = true
    g.hit(0, .48, .19, 1.92, .96, .36)
    g.hit(0, 1.5, .06, 1.92, .7, .1)
    c.use('look', [0, 1.1, .3], { what: 'kit', label: 'The kit' })
  },
  // two of them, nose to the wall, a heavy wheel in front and a strap round it to make it harder
  bicycle(c) {
    const { g, r } = c
    const pale = r.pick([[.74, .73, .68], [.55, .13, .09], [.2, .34, .46]])
    for (const x of [-.45, .45]) {
      g.solid = false
      g.push().move(x + r.r(-.04, .04), 0, .02).rotY(r.r(-.05, .05))
      const h = r.r(.86, .96)
      g.set(CERAMIC, DARK, HOUSE)
      for (const z of [.2, 1.12]) {
        g.slab(-.24, .012, z - .025, .24, .05, z + .025, .008)
        g.set(RUBBER, [.3, .3, .3], NO)
        for (const s of [-1, 1]) g.cyl([s * .22, 0, z], [s * .22, .055, z], .03, .028, 12)
        g.set(CERAMIC, DARK, HOUSE)
      }
      g.set(CERAMIC, pale, HOUSE).tube([[0, .06, .2], [0, .1, .4], [0, .1, .95], [0, .06, 1.12]], .03, 9).tube([[0, .1,
        .72], [0, .55, .9]], .028, 10).tube([[0, .1, .42], [0, .5, .46], [0, .92, .36]], .026, 10).tube([[0, .5, .47], [
          0,
          .42,
          .84
        ]], .022, 9)
      g.set(STEEL, CHROME, { rust: .2, grow: .02 }).tube([[0, .54, .895], [0, h, 1.03]], .016, 10).tube([[0, .9, .365],
        [0, 1.08, .32]], .015, 10)
      // saddle
      g.push().move(0, h, 1.03)
      g.set(CERAMIC, [.06, .06, .065], { rust: 0, grow: .05, ex: 4 })
      for (const top of [1, 0]) {
        g.sheet(18, 9, (u, v) => {
          const a = (top ? u : 1 - u) * TAU
          const k = .03 + v * .97
          const z = Math.cos(a)
          const w = z > 0 ? .115 : .115 * (1 + z * .72)
          return [Math.sin(a) * w * k, .05 + .014 * z * k + (top ? .012 - .042 * k ** 4 : -.03),
            z * (z > 0 ? .11 : .17) * k]
        })
      }
      g.pop()
      g.set(STEEL, CHROME, { rust: .2, grow: .02 }).tube(
        curve([[-.23, 1.06, .5], [-.24, 1.1, .36], [-.14, 1.1, .29], [0, 1.08, .32], [.14, 1.1, .29], [.24, 1.1, .36], [
          .23,
          1.06,
          .5
        ]], 22),
        .0125,
        8
      )
      g.set(RUBBER, [.25, .25, .25], NO)
      for (const s of [-1, 1]) {
        g.cyl([s * .23, 1.063, .49], [s * .239, 1.095, .385], .018, .018, 10)
      }
      for (const s of [-1, 1]) {
        g.push().move(s * .05, .33, .36).rotZ(Math.PI / 2)
        g.set(CERAMIC, [.12, .12, .13], HOUSE).cyl([0, -.012, 0], [0, .012, 0], .24, .24, 30)
        g.set(STEEL, CHROME, { rust: .2, grow: 0 }).cyl([0, -.02, 0], [0, .02, 0], .035, .035, 14)
        g.pop()
      }
      g.set(FABRIC, [.8, .7, .5], NO).sheet(24, 1, (u, v) => {
        const a = -.4 + u * 3.6
        return [(v - .5) * .05 * -1, .33 + Math.sin(a) * .247, .36 + Math.cos(a) * -.247]
      })
      const a0 = r.r(0, 6)
      g.set(CERAMIC, pale, HOUSE).slab(.055, .24, .32, .085, .43, .8, .014)
      g.set(STEEL, CHROME, { rust: .2, grow: 0 })
      for (const s of [-1, 1]) {
        const a = a0 + (s > 0 ? Math.PI : 0)
        const y = .34 + Math.sin(a) * .16
        const z = .72 + Math.cos(a) * .16
        g.tube([[s * .1, .34, .72], [s * .115, y, z]], .01, 7)
        g.set(CERAMIC, [.07, .07, .07], NO).slab(s * .165 - .045, y - .012, z - .045, s * .165 + .045, y + .012,
          z + .045, .004)
        g.set(STEEL, CHROME, { rust: .2, grow: 0 })
      }
      g.cyl([-.1, .34, .72], [.1, .34, .72], .014, .014, 10)
      g.push().move(0, 1.11, .3).rotX(.9)
      g.set(CERAMIC, [.1, .1, .1], NO).lathe(0, 0, 0, [[.055, 0], [.06, .008], [.06, .03], [.054, .034]], 24)
      g.set(CERAMIC, [.85, .83, .74], { rust: 0, grow: 0, ex: 2 }).cyl([0, 0, 0], [0, .03, 0], .054, .054, 24)
      g.set(CERAMIC, [.05, .05, .05], { rust: 0, grow: 0, ex: 2 })
      for (let i = 0; i < 9; i++) {
        g.push().rotY(-2.2 + i * .55)
        g.slab(-.002, .0302, -.047, .002, .031, -.036, 0)
        g.pop()
      }
      g.set(CERAMIC, [.6, .07, .04], { rust: 0, grow: 0, ex: 2 }).push().rotY(2.2).slab(-.0015, .031, -.04, .0015,
        .0325, .01, 0).pop()
      g.pop()
      g.pop()
      g.solid = true
      g.hit(x, .5, .66, .5, 1, 1.1)
    }
    c.use('look', [0, .95, .7], { what: 'bicycle', label: 'The bicycles' })
  }
}))
