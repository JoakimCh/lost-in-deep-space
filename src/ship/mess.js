// Where people ate together, and where the children learned. Mess halls come in three moods: any day, a birthday, and
// closed for the night.
// Middle pieces: origin on the floor in the middle, the long side along x. Wall pieces: origin at the wall, z out into
// the room.
import { made } from './made.js'
import { M, curve } from './geo.js'
import { PROPS } from './props.js'
import { MIDDLE } from './middle.js'
import { drape } from './craft.js'
import { text } from './signs.js'

const { PANEL, STEEL, RUBBER, FABRIC, LAMP, CERAMIC, TIMBER, DIRT, GLOW } = M
const NO = { rust: 0, grow: 0 }
const O = { rust: .3, grow: .2 }
const TIN = [1.3, 1.3, 1.3]
const DARK = [.6, .6, .62]
const WOOD = [1.35, 1.02, .7]
const WHITE = [1, .98, .92]
const GAY = [[.85, .2, .14], [.95, .7, .2], [.2, .45, .6], [.35, .55, .3], [.9, .5, .45], [.92, .88, .76]]
const NAMES = ['MIA', 'OLE', 'ANA', 'JON', 'IDA', 'TOM', 'EVA', 'PER', 'LIV', 'SAM', 'NOA', 'KIM', 'ADA', 'BEN']
const plate = (g, x, y, z, R = .11, t = WHITE) =>
  g.set(CERAMIC, t, { ...NO, ex: 2 }).lathe(x, y, z, [[0, .003], [R * .6, 0], [R, .016], [R * .97, .019], [R * .62,
    .006], [0, .006]], 18)

const cup = (g, x, y, z, t) =>
  g.set(CERAMIC, t, { ...NO, ex: 2 }).lathe(x, y, z, [[0, 0], [.03, 0], [.038, .085], [.034, .085], [.027, .008], [0,
    .008]], 12).tube(
      curve([[x + .036, y + .068, z], [x + .062, y + .055, z], [x + .056, y + .026, z], [x + .033, y + .022, z]], 6),
      .005,
      5
    )

const spoon = (g, x, y, z, a) => {
  g.push().move(x, y, z).rotY(a)
  g.set(STEEL, [1.7, 1.7, 1.7], NO).slab(-.004, 0, -.07, .004, .003, .06, .001).blob(0, .003, .078, .014, .003, .021, 8,
    0)
  g.pop()
}

function table(...a) {
  return made('wood', table_, a)
}

function table_(k, x, z, L, mood) { // two metres and more, with a bench on either side
  const { c, g, r } = k
  const a = L / 2
  const top = r.pick([[.92, .9, .8], [.75, .85, .8], [.95, .82, .62]])
  g.push().move(x, 0, z).rotY(mood === 0 && r.chance(.12) ? r.r(-.12, .12) : 0)
  g.set(CERAMIC, top, { rust: 0, grow: .2, ex: 4 }).slab(-a, .73, -.38, a, .765, .38, .012)
  g.set(STEEL, TIN, O).slab(-a - .006, .735, -.386, a + .006, .755, .386, .004)
  for (const s of [-a + .3, a - .3]) {
    g.slab(s - .025, 0, -.3, s + .025, .73, -.25, .006).slab(s - .025, 0, .25, s + .025, .73, .3, .006).slab(s - .03, 0,
      -.36, s + .03, .03, .36, .006)
  }
  g.hit(0, .39, 0, L, .78, .78)
  const bench = (y, zz, flip) => {
    g.push().move(0, y, zz)
    if (flip) g.rotX(Math.PI)
    g.set(TIMBER, WOOD, { rust: 0, grow: .26 }).slab(-a + .05, .41, -.15, a - .05, .45, .15, .01)
    g.set(STEEL, DARK, O)
    for (const s of [-a + .35, a - .35]) {
      g.slab(s - .02, 0, -.13, s + .02, .41, -.1, .004).slab(s - .02, 0, .1, s + .02, .41, .13, .004).slab(s - .02, 0,
        -.13, s + .02, .025, .13, .004)
    }
    g.pop()
  }
  if (mood === 2) {
    for (const s of [-.19, .19]) bench(1.217, s, true)
    g.hit(0, 1, 0, L - .1, .46, .7)
  } else {
    for (const s of [-.62, .62]) {
      bench(0, s)
      g.hit(0, .22, s, L - .1, .45, .3)
    }
  }
  g.solid = false
  const y = .766
  if (mood < 2) {
    for (const s of [-1, 1]) {
      for (let i = 0; i < Math.floor(L / .62); i++) {
        const px = -a + .36 + i * .62
        if (r.f() < (mood ? .15 : .58)) continue
        if (mood) {
          plate(g, px, y, s * .23, .115)
          g.set(CERAMIC, GAY[(i + (s > 0 ? 3 : 0)) % 6], { ...NO, ex: 2 }).lathe(px, y + .02, s * .23, [[.055, 0], [
            .002,
            .15
          ], [0, .15]], 14)
          cup(g, px + .16, y, s * .13, GAY[(i * 2 + 1) % 6])
          spoon(g, px - .15, y, s * .23, 0)
        } else {
          g.push().move(px, y, s * .2).rotY(r.r(-.2, .2))
          g.set(PANEL, r.pick([[.5, .62, .6], [.7, .45, .3], [.62, .62, .56]]), O).slab(-.2, 0, -.14, .2, .012, .14,
            .004)
          g.pop()
          plate(g, px - .05, y + .012, s * .2, .095)
          if (r.chance(.6)) cup(g, px + .12, y + .012, s * .16, r.pick(GAY))
          spoon(g, px + .07, y + .013, s * .22, r.r(-.6, .6))
        }
      }
    }
    g.set(CERAMIC, [.8, .16, .1], { ...NO, ex: 2 }).lathe(.05, y, 0, [[0, 0], [.03, 0], [.032, .13], [.008, .17], [.006,
      .2], [0, .2]], 12)
    g.set(CERAMIC, WHITE, { ...NO, ex: 2 }).lathe(.14, y, .02, [[0, 0], [.022, 0], [.018, .07], [.02, .08], [0, .088]],
      10)
    if (r.chance(.5)) {
      g.set(CERAMIC, [.4, .55, .55], NO).lathe(-.16, y, 0, [[0, 0], [.045, 0], [.05, .1], [.03, .16], [.034, .18], [0,
        .17]], 14)
      g.solid = true
      c.plant([-.16, y + .15, 0], .22, r.pick(['fern', 'broad']))
      g.solid = false
    }
  }
  g.solid = true
  if (mood < 2) c.surf([r.r(-a * .6, a * .6), .775, r.r(-.05, .05)])
  g.pop()
}

// paper flags from corner to corner, lanterns, and what is left of a cake
function party(k, A, B) {
  const { c, g, r, H } = k
  const y = Math.min(H - .25, 3.1)
  g.solid = false
  for (const [x0, z0, x1, z1] of [[-A - 1, -B - .8, A + 1, B + .8], [-A - 1, B + .8, A + 1, -B - .8], [-A - 1, 0, A + 1,
    0]])
  {
    const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / .34)
    const at = t => [x0 + (x1 - x0) * t, y - .55 * (1 - (t * 2 - 1) ** 2), z0 + (z1 - z0) * t]
    g.set(FABRIC, WHITE, NO).tube(Array.from({ length: 21 }, (_, i) => at(i / 20)), .005, 4)
    for (let i = 1; i < n; i++) {
      if (r.chance(.09)) continue
      const a = at((i - .33) / n)
      const b = at((i + .33) / n)
      const t = GAY[i % 6]
      const m = [(a[0] + b[0]) / 2 + r.r(-.03, .03), (a[1] + b[1]) / 2 - .24, (a[2] + b[2]) / 2 + r.r(-.03, .03)]
      g.set(CERAMIC, t, { ...NO, ex: 2 }).quad(a, m, m, b).quad(b, m, m, a)
    }
  }
  for (let i = 0; i < 5; i++) {
    const x = -A + i * A / 2
    const z = (i & 1 ? 1 : -1) * B * .55
    const h = y - .55 - (i % 3) * .12
    const on = c.lampState(.75)
    const t = GAY[i % 5]
    g.set(STEEL, DARK, NO).cyl([x, h + .16, z], [x, H, z], .003, .003, 4, false)
    g.set(on ? LAMP : CERAMIC, on ? t.map(v => v * .5 + .1) : t, { ...NO, ex: on ? 1 : 2 }).lathe(x, h, z, [[0, -.14], [
      .06,
      -.14
    ], [.14, -.07], [.16, 0], [.14, .07], [.06, .14], [0, .14]], 16)
    if (on) c.lamp([x, h - .3, z], t.map(v => v * 1.1 + .25), on, 6.5)
  }
  g.solid = true
}

const cake = (c, g, r) => {
  const y = .775
  g.solid = false
  g.set(CERAMIC, [.75, .82, .8], { ...NO, ex: 2 }).cyl([0, y, 0], [0, y + .012, 0], .24, .24, 26)
  g.set(CERAMIC, [.96, .86, .78], { ...NO, ex: 2 })
  for (let i = 0; i < 9; i++) {
    const a = i * .5236
    const m = a + .26
    g.push().move(Math.cos(m) * .004, 0, Math.sin(m) * .004)
    for (const [q, w] of [[y + .012, 0], [y + .15, 1]]) {
      g.quad(
        ...(w
          ? [[0, q, 0], [Math.cos(a + .5) * .19, q, Math.sin(a + .5) * .19], [Math.cos(a) * .19, q, Math.sin(a) * .19],
            [0, q, 0]]
          : [[0, q, 0], [Math.cos(a) * .19, q, Math.sin(a) * .19], [Math.cos(a + .5) * .19, q, Math.sin(a + .5) * .19],
            [0, q, 0]]),
        [0, w ? 1 : -1, 0]
      )
    }
    const P = (t, h) => [Math.cos(t) * .19, h, Math.sin(t) * .19]
    g.quad(P(a, y + .012), P(a, y + .15), P(a + .5, y + .15), P(a + .5, y + .012))
    g.pop()
    g.set(CERAMIC, i % 2 ? [.85, .2, .2] : [.96, .86, .78], { ...NO, ex: 2 }).blob(Math.cos(m) * .15, y + .16,
      Math.sin(m) * .15, .018, .016, .018, 8, 0).set(CERAMIC, [.96, .86, .78], { ...NO, ex: 2 })
  }
  for (const [t, s] of [[0, 1], [4.71, -1]]) {
    const q = [[0, y + .012, 0], [Math.cos(t) * .19, y + .012, Math.sin(t) * .19], [Math.cos(t) * .19, y + .15,
      Math.sin(t) * .19], [0, y + .15, 0]]
    g.set(CERAMIC, [.6, .36, .2], { ...NO, ex: 2 }).quad(...q).quad(q[3], q[2], q[1], q[0])
  }
  g.solid = true
  c.use('look', [0, 1, 0], { what: 'cake', label: 'A cake' })
}

Object.assign(MIDDLE, {
  mess(k, A, B) {
    const { c, g, r } = k
    const mood = r.weighted({ 0: 5, 1: 3, 2: 3 }) | 0
    const nz = Math.max(1, Math.floor((B * 2 + .5) / 2.15))
    const nx = Math.max(1, Math.floor((A * 2 + .9) / 3.5))
    const L = Math.min(2.7, A * 2 / nx - .6)
    const skip = mood === 1 ? r.i(0, nx * nz - 1) : -1
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const x = (i - (nx - 1) / 2) * 3.5
        const z = (j - (nz - 1) / 2) * 2.15
        if (j * nx + i === skip) {
          table(k, x, z, L, 3)
          g.push().move(x, 0, z)
          cake(c, g, r)
          g.pop()
        } else if (r.f() > .06) table(k, x, z, L, mood)
      }
    }
    if (mood === 1) party(k, A, B)
  }
})

Object.assign(PROPS, {
  // the serving hatch: steel, wells for the pans, a rail to push a tray along, the menu of a day like any other
  counter(c) {
    const { g, r } = c
    g.set(STEEL, [1.15, 1.15, 1.12], { rust: .25, grow: .1 }).slab(-1.42, .1, .06, 1.42, .86, .72, .02).slab(-1.46, .86,
      .03, 1.46, .9, .78, .008)
    g.hit(0, .45, .42, 2.9, .9, .84)
    g.solid = false
    g.set(RUBBER, [.6, .6, .6], NO).slab(-1.4, 0, .1, 1.4, .1, .68, 0)
    g.set(STEEL, [1.5, 1.5, 1.5], { rust: .1 })
    for (const z of [.86, .93, 1]) g.cyl([-1.44, .84, z], [1.44, .84, z], .011, .011, 8)
    for (const x of [-1.2, 0, 1.2]) g.slab(x - .015, .8, .72, x + .015, .83, 1.01, .003)
    for (let i = 0; i < 4; i++) {
      const x = -1.02 + i * .52
      g.set(STEEL, [.35, .35, .34], O).slab(x - .22, .9, .16, x + .22, .903, .6, 0)
      g.set(STEEL, [1.4, 1.4, 1.4], O).slab(x - .22, .9, .14, x + .22, .912, .165, .002).slab(x - .22, .9, .595,
        x + .22, .912, .62, .002).slab(x - .235, .9, .14, x - .21, .912, .62, .002).slab(x + .21, .9, .14, x + .235,
          .912, .62, .002)
      if (i !== 2) {
        g.set(DIRT, [[.9, .5, .25], [.5, .6, .3], [1, .9, .6], [.5, .3, .2]][i], { rust: 0, grow: .7 }).blob(x, .895,
          .38, .19, .025, .19, 12, .1, true)
      } else {
        g.tube(curve([[x + .1, .915, .3], [x + .02, .93, .44], [x - .14, 1.0, .62]], 6), .008, 5)
      }
    }
    const on = c.lampState(.75)
    g.set(STEEL, [1.2, 1.2, 1.2], O).slab(-1.35, 1.52, .22, 1.35, 1.56, .6, .006)
    for (const x of [-1.3, 1.3]) g.cyl([x, .9, .25], [x, 1.52, .25], .014, .014, 8)
    g.set(on ? LAMP : GLOW, on ? [1, .55, .25] : [.06, .05, .05], { ...NO, ex: on ? 1 : 0 })
    for (const x of [-.8, 0, .8]) {
      g.cyl([x - .28, 1.5, .4], [x + .28, 1.5, .4], .016, .016, 8)
    }
    if (on) c.lamp([0, 1.35, .75], [.5, .27, .12], on, 4.5)
    g.set(CERAMIC, [.1, .14, .12], { ...NO, ex: 2 }).slab(-1.15, 1.72, .02, 1.15, 2.42, .05, .01)
    g.set(TIMBER, WOOD, NO).slab(-1.18, 1.69, .015, 1.18, 1.72, .06, .003).slab(-1.18, 2.42, .015, 1.18, 2.45, .06,
      .003)
    const D = [['BEANS', 'WITH BREAD'], ['SOUP', 'ASK WHICH'], ['PIE', 'WHILE IT LASTS'], ['CARP', 'AGAIN'], ['NOODLES',
      'BRING A BOWL']]
    const p = c.who[0] % 5
    text(g, ' ', 0, 2.07, .0512, .69, [.1, .14, .12], { pad: 0, width: 2.28 })
    text(g, 'TODAY', -.78, 2.31, .052, .12, [.1, .14, .12], { pad: 0 })
    D[p].forEach((s, i) => text(g, s, 0, 2.1 - i * .23, .052, i ? .12 : .2, [.1, .14, .12], { pad: 0 }))
    for (let i = 0, n = r.i(4, 13); i < n; i++) {
      g.set(PANEL, i % 5 ? [.5, .62, .6] : [.7, .45, .3], NO).slab(1.02, .912 + i * .014, .2, 1.4, .922 + i * .014, .52,
        .003)
    }
    g.solid = true
    c.surf([.52, .92, .4])
    c.use('look', [0, 1.6, .5], { what: 'menu', label: 'Today', f: [0, 0, -1] })
  },
  frames(c) { // the wall of teams, choirs and winners
    const { g, r } = c
    g.solid = false
    for (let i = 0; i < 9; i++) {
      const x = -.92 + (i % 5) * .46 + r.r(-.03, .03) + (i > 4 ? .2 : 0)
      const y = (i > 4 ? 1.98 : 1.5) + r.r(-.03, .03)
      const w = r.r(.14, .2)
      const h = r.r(.11, .16)
      g.push().move(x, y, .012).rotZ(r.r(-.035, .035) * (r.chance(.15) ? 5 : 1))
      g.set(TIMBER, r.pick([WOOD, [.5, .32, .2], [.25, .22, .2]]), NO).slab(-w, -h, 0, w, h, .022, .004)
      g.set(CERAMIC, [.95, .9, .78], { ...NO, ex: 2 }).slab(-w + .018, -h + .018, .0215, w - .018, h - .018, .024, 0)
      g.set(CERAMIC, [.5, .45, .37], { ...NO, ex: 2 }).slab(-w + .04, -h + .04, .0235, w - .04, h - .04, .0255, 0)
      const n = r.i(4, 7)
      for (let q = 0; q < 2; q++) {
        for (let j = 0; j < n; j++) {
          const u = (j - (n - 1) / 2) * (w * 1.35 / n) + (q ? .008 : 0)
          const v = -h * .32 + q * h * .34
          g.set(CERAMIC, r.pick([[.16, .13, .11], [.3, .25, .2], [.75, .7, .6]]), { ...NO, ex: 2 }).slab(u - w * .5 / n,
            v - h * .3, .025, u + w * .5 / n, v + h * .08, .0265 - q * .0004, 0).set(CERAMIC, [.78, .68, .56], { ...NO,
              ex: 2 }).blob(u, v + h * .16, .0262, w * .3 / n, h * .1, .0008, 8, 0)
        }
      }
      g.pop()
    }
    g.solid = true
    c.use('look', [0, 1.7, .1], { what: 'teams', label: 'Old photographs', f: [0, 0, -1] })
  },
  trolley(c) { // trays that were cleared away and never washed
    const { g, r } = c
    g.set(STEEL, TIN, O)
    for (const x of [-.36, .36]) {
      for (const z of [.12, .62]) {
        g.cyl([x, .1, z], [x, 1.5, z], .015, .015, 8).cyl([x, .05, z - .015], [x, .05, z + .015], .05, .05, 12)
      }
    }
    g.hit(0, .75, .37, .8, 1.5, .58)
    g.solid = false
    for (let i = 0; i < 9; i++) {
      const y = .22 + i * .145
      for (const x of [-.36, .36]) {
        g.set(STEEL, TIN, O).slab(x - .012, y - .008, .12, x + .012, y, .62, .001)
      }
      if (r.f() < .3) continue
      g.set(PANEL, r.pick([[.5, .62, .6], [.7, .45, .3], [.62, .62, .56]]), O).slab(-.345, y, .15 + r.r(-.03, .06),
        .345, y + .012, .62, .004)
      if (r.f() < .7) plate(g, r.r(-.18, .05), y + .012, .38, .1)
      if (r.f() < .6) cup(g, .2, y + .012, .3, r.pick(GAY))
    }
    g.solid = true
    if (r.chance(.4)) c.surf([.05, 1.53, .4])
  },
  cubbies(c) { // a hook, a name and a pair of boots each
    const { g, r } = c
    const n = 6
    g.set(TIMBER, WOOD, O).slab(-1.25, 1.18, 0, 1.25, 1.28, .03, .006).slab(-1.25, .3, .02, 1.25, .335, .36, .008).slab(
      -1.25,
      1.42,
      .02,
      1.25,
      1.445,
      .26,
      .006
    )
    for (const x of [-1.24, 1.21]) g.slab(x, 0, .02, x + .03, 1.6, .34, .005)
    g.hit(0, .2, .2, 2.5, .4, .36)
    g.hit(0, 1.4, .14, 2.5, .42, .26)
    g.solid = false
    for (let i = 0; i < n; i++) {
      const x = -1.03 + i * .41
      const t = GAY[(c.who[0] + i * 5) % 6]
      g.set(CERAMIC, t, { ...NO, ex: 2 }).slab(x - .1, 1.305, .012, x + .1, 1.385, .02, .002)
      text(g, ' ', x, 1.345, .0205, .078, t, { width: .198, pad: 0 })
      text(g, NAMES[(c.who[1] + i * 3) % 14], x, 1.345, .0215, .05, t, { ink: 1, pad: 0 })
      g.set(STEEL, [2, 1.5, .62], NO).tube(curve([[x, 1.24, .03], [x, 1.22, .075], [x, 1.25, .1]], 6), .006, 5)
      const w = r.f()
      const q = r.pick(GAY)
      if (w < .36) {
        g.set(FABRIC, q.map(v => v * .85), NO)
        const ph = r.r(0, 6)
        drape(g, 7, 4,
          (s,
            u) => [x + (s - .5) * (.13 + .17 * Math.min(1, u * 1.6)), 1.22 - u * .55,
            .085 + Math.sin(s * 3.14) * .05 + Math.sin(s * 11 + ph) * .012 * u])
        for (const s of [-1, 1]) {
          g.tube(curve([[x + s * .07, 1.14, .1], [x + s * .15, .98, .1], [x + s * .15, .78, .11]], 7), .03, 7)
        }
      } else if (w < .6) {
        g.set(FABRIC, q, NO).blob(x, .98, .12, .12, .15, .065, 13, .05).slab(x - .09, .93, .17, x + .09, 1.02, .19, .01)
          .tube(curve([[x - .07, 1.1, .1], [x, 1.25, .07], [x + .07, 1.1, .1]], 7), .008, 5)
      }
      if (r.f() < .62) {
        for (const s of [-.055, .055]) {
          g.set(RUBBER, q.map(v => v * 2), NO).blob(x + s, .035, .24, .034, .035, .078, 10, 0).cyl([x + s, .03, .2], [
            x + s,
            .2,
            .19
          ], .033, .038, 12)
        }
      }
      if (r.f() < .3) g.set(TIMBER, WOOD, NO).slab(x - .1, 1.447, .06, x + .08, 1.48, .22, .004)
    }
    g.solid = true
    c.surf([.2, .345, .2])
    c.use('look', [0, 1.3, .15], { what: 'cubbies', label: 'Names and hooks', f: [0, 0, -1] })
  },
  nature(c) { // the nature table: beans in jars, shells, a skull, all with labels
    const { g, r } = c
    g.set(TIMBER, WOOD, O).slab(-1.1, .6, .04, 1.1, .635, .62, .008)
    for (const x of [-1.04, 1.04]) {
      for (const z of [.1, .56]) g.slab(x - .025, 0, z - .025, x + .025, .6, z + .025, .005)
    }
    g.hit(0, .32, .33, 2.2, .64, .58)
    g.solid = false
    for (let i = 0; i < 6; i++) {
      const x = -.92 + i * .22
      const h = r.r(.12, .7)
      g.set(CERAMIC, [.62, .72, .7], NO).lathe(x, .636, .2, [[0, 0], [.045, 0], [.048, .1], [.038, .12], [.04, .13], [
        .034,
        .13
      ], [.03, .1], [0, .09]], 14)
      if (r.f() < .8) {
        g.solid = true
        c.plant([x, .72, .2], .1 + h * .45, 'broad')
        g.solid = false
        g.set(TIMBER, WOOD, NO).cyl([x + .01, .66, .2], [x + .02, .75 + h, .19], .003, .002, 4)
      }
      g.set(CERAMIC, WHITE, { ...NO, ex: 2 }).slab(x - .04, .636, .28, x + .04, .67, .284, 0)
      text(g, NAMES[(c.who[1] + i * 3) % 14], x, .653, .2855, .024, WHITE, { ink: 1, pad: 0 })
    }
    for (let i = 0; i < 6; i++) {
      const x = .42 + (i % 3) * .17
      const z = .2 + (i > 2 ? .22 : 0)
      g.set(CERAMIC, r.pick([[.95, .85, .72], [.8, .6, .5], [.7, .75, .72]]), { ...NO, ex: 2 })
      if (i % 2) {
        g.tube(Array.from({ length: 18 }, (_, j) => {
          const q = j / 17
          return [x + Math.cos(j * .75) * .04 * (1 - q), .65 + q * .045, z + Math.sin(j * .75) * .04 * (1 - q)]
        }), q => .019 * (1.1 - q), 7)
      } else {
        g.blob(x, .65, z, r.r(.025, .045), .018, r.r(.025, .04), 9, .25)
      }
    }
    g.solid = true
    c.surf([.95, .64, .4])
    c.use('look', [-.3, .95, .3], { what: 'nature', label: 'The nature table', f: [0, 0, -1] })
  },
  gallery(c) { // three lines of children's pictures, pegged up
    const { g, r } = c
    const SUN = [.98, .8, .2]
    g.solid = false
    for (let j = 0; j < 2; j++) {
      const y = 2.02 - j * .52
      const at = x => y - .06 * (1 - (x / 1.3) ** 2)
      g.set(FABRIC, WHITE, NO).tube(Array.from({ length: 11 }, (_, i) => [-1.3 + i * .26, at(-1.3 + i * .26), .03]),
        .003, 4)
      for (let i = 0; i < 6; i++) {
        if (r.f() < .13) continue
        const x = -1.08 + i * .43
        const h = .3
        const w = .19
        const Y = at(x) - h / 2 - .01
        g.push().move(x, Y, .035).rotZ(r.r(-.06, .06))
        const F = (t, a, b, d, e, z) => g.set(CERAMIC, t, { ...NO, ex: 2 }).slab(a, b, z, d, e, z + .0006, 0)
        const night = r.f() < .3
        F(WHITE, -w, -h / 2, w, h / 2, 0)
        F(night ? [.1, .13, .3] : [.62, .8, .9], -w + .015, -.03, w - .015, h / 2 - .015, .001)
        F(r.pick([[.3, .6, .25], [.2, .4, .65], [.7, .55, .35]]), -w + .015, -h / 2 + .015, w - .015, -.02, .002)
        const kind = r.i(0, 3)
        const t = r.pick(GAY)
        const D = (t, x, y, a, b) => g.set(CERAMIC, t, { ...NO, ex: 2 }).blob(x, y, .004, a, b, .0012, 9, 0)
        D(night ? WHITE : SUN, w * .6, h * .3, .024, .024)
        if (kind === 0) {
          F(t, -.09, -.05, .01, .04, .003)
          g.quad([-.105, .04, .0045], [.025, .04, .0045], [-.04, .095, .0045], [-.04, .095, .0045], [0, 0, 1])
          F([.3, .18, .1], -.055, -.05, -.03, -.005, .004)
        } else if (kind === 1) {
          for (let q = 0; q < 3; q++) {
            const u = -.1 + q * .07
            const H = [.1, .13, .065][q]
            const b = GAY[(i + q) % 6]
            F(b, u - .015, -.06, u + .015, -.06 + H * .6, .003)
            D([.85, .66, .5], u, -.06 + H * .78, .015, .016)
            for (const s of [-.007, .007]) {
              F([.15, .15, .2], u + s - .003, -.09, u + s + .003, -.06, .003)
            }
          }
        } else if (kind === 2) {
          D([.9, .55, .2], -.04, -.02, .055, .03)
          D([.9, .55, .2], .025, .02, .026, .024)
          for (const s of [-.012, .012]) {
            g.set(CERAMIC, [.9, .55, .2], { ...NO, ex: 2 }).quad([.025 + s - .009, .037, .0045], [.025 + s + .009, .037,
              .0045], [.025 + s, .058, .0045], [.025 + s, .058, .0045], [0, 0, 1])
          }
          g.tube([[-.09, -.01, .004], [-.12, .03, .004], [-.11, .06, .004]], .004, 4)
        } else {
          F([.75, .75, .72], -.12, -.005, .07, .03, .003)
          F(t, -.14, -.02, -.1, .045, .0035)
          for (let q = 0; q < 5; q++) F(SUN, -.08 + q * .028, .008, -.07 + q * .028, .018, .004)
        }
        g.pop()
        g.set(TIMBER, WOOD, NO).slab(x - .006, at(x) - .03, .03, x + .006, at(x) + .02, .046, .001)
      }
    }
    g.solid = true
    c.use('look', [0, 1.7, .1], { what: 'gallery', label: 'Pictures on a line', f: [0, 0, -1] })
  }
})
