// The long hall with the panes: round sofas with something green in the middle, tea and blankets on a trolley, a step
// for the children, a runner worn down the side where everybody walked, and the board about tonight's talk.
import { M, BLANK } from './geo.js'
import { text } from './signs.js'
import { folded } from './bedding.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, TIMBER, CERAMIC, RUBBER, FABRIC, DIRT, PAPER } = M
const TAU = Math.PI * 2
const L4 = { rust: .2, grow: .14, ex: 4 }
const S = { rust: .3, grow: .06 }
const NO = { rust: 0, grow: .05 }
const CLOTH = { rust: .12, grow: .12 }
const WOOD = { rust: 0, grow: .1 }
const BRIGHT = [1.35, 1.35, 1.3]
const BRASS = [1.5, 1.12, .6]
// the line of the sofa from the floor side of the seat over the front edge, across, up the back and over into the bowl:
// how far out, how high
const LINE = [[.86, .13], [.9, .2], [.94, .3], [.955, .37], [.945, .42], [.9, .448], [.82, .455], [.72, .445], [.62,
  .435], [.545, .445], [.51, .49], [.49, .6], [.465, .72], [.44, .84], [.425, .92], [.4, .965], [.36, .985], [.32,
  .975], [.3, .94], [.295, .88]]

function island(c, tint) {
  c.g.loose(diceFor('evening sofa', c.seed, ...c.g.spot()), (g, r) => {
    const N = 14
    const ph = r.r(0, 6)
    const worn = [r.r(0, TAU), r.r(0, TAU), r.r(0, TAU)]
    g.set(TIMBER, [.62, .42, .28], WOOD).lathe(0, 0, 0, [[.78, 0], [.78, .1], [.8, .115], [.86, .125], [.87, .14], [.5,
      .14]], 32)
    const from = g.n
    const hollow = a =>
      Math.max(...worn.map(w => Math.exp(-((Math.abs(((a - w) % TAU + TAU + Math.PI) % TAU - Math.PI)) ** 2) * 9)))
    const seam = (a, v) => {
      const s = 1 - Math.abs(Math.sin(a * N / 2)) ** .5
      return v > .5 ? s : v > .16 ? s * .45 : s * .3
    }
    g.set(FABRIC, tint, CLOTH).sheet(N * 6, LINE.length - 1, (u, v) => {
      const a = u * TAU
      const q = Math.min(LINE.length - 1.001, v * (LINE.length - 1))
      const i = q | 0
      const f = q - i
      const R = LINE[i][0] + (LINE[i + 1][0] - LINE[i][0]) * f
      const y = LINE[i][1] + (LINE[i + 1][1] - LINE[i][1]) * f
      const s = seam(a, v)
      const seat = Math.max(0, 1 - ((R - .72) / .2) ** 2) * (v < .55 ? 1 : 0)
      const Q = R - s * (v > .5 ? .028 : .012)
      return [Math.cos(a) * Q,
        y - s * .012 * (seat > 0 ? 1 : 0) - seat * (.012 + .03 * hollow(a)) + .003 * Math.sin(a * 11 + ph) * seat,
        -Math.sin(a) * Q]
    })
    g.paint(from, (u, v) => {
      const a = u * TAU
      const k = 1 - .5 * seam(a, v) + (v < .5 && v > .2 ? .16 * hollow(a) : 0)
      return tint.map(q => q * k)
    }).weave(from, 17, 4.6)
    g.set(CERAMIC, [.62, .6, .54], L4).lathe(0, 0, 0, [[.3, .86], [.305, .97], [.3, .99], [.285, .985], [.275, .9]], 28)
    g.set(DIRT, [.6, .5, .4], { grow: .5, rust: 0 }).cyl([0, .8, 0], [0, .915, 0], .28, .278, 20)
  })
  const { g } = c
  g.hit(0, .23, 0, 1.76, .46, 1.76)
  g.hit(0, .72, 0, .9, .54, .9)
  const r = diceFor('evening', c.seed, Math.round(g.pt([0, 0, 0])[0] * 20))
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + r.r(0, .8)
    c.plant([Math.cos(a) * .12, .915, Math.sin(a) * .12], r.r(.4, .75))
  }
  c.use('seat', [0, .55, .68], { what: 'stargaze', f: [0, 0, 1] })
  c.use('seat', [0, .55, -.68], { what: 'island', f: [0, 0, -1] })
}

function trolley(c) { // tea for whoever stayed late: worked from -z
  c.g.loose(diceFor('evening side table', c.seed, ...c.g.spot()), (g, r) => {
    const col = r.pick([[.8, .76, .64], [.42, .55, .5], [.62, .3, .2]])
    g.set(STEEL, BRIGHT, S)
    for (const x of [-.46, .46]) {
      g.tube([[x, .09, -.22], [x, .93, -.22], [x, .96, -.19], [x, .96, .19], [x, .93, .22], [x, .09, .22]], .011, 8)
      for (const z of [-.22, .22]) g.cyl([x, .06, z], [x, .1, z], .016, .016, 8)
    }
    for (const x of [-.46, .46]) {
      for (const z of [-.22, .22]) {
        const a = r.r(0, 3)
        g.push().move(x, .04, z).rotY(a)
        g.set(RUBBER, [.3, .3, .3], NO).cyl([-.011, 0, 0], [.011, 0, 0], .04, .04, 14)
        g.set(STEEL, BRIGHT, S).slab(-.017, -.006, -.008, -.013, .05, .008, 0).slab(.013, -.006, -.008, .017, .05, .008,
          0)
        g.pop()
      }
    }
    g.set(CERAMIC, col, L4)
    for (const y of [.28, .78]) {
      g.slab(-.45, y, -.215, .45, y + .016, .215, .003)
      for (const z of [-.215, .207]) g.slab(-.45, y + .016, z, .45, y + .045, z + .008, .002)
    }
    // the urn, its tap over the edge of a tray
    g.set(STEEL, BRIGHT, S).lathe(-.25, .796, .02, [[.12, 0], [.125, .012], [.1, .03], [.095, .045], [.135, .075], [
      .145,
      .12
    ], [.145, .33], [.138, .36], [.142, .365], [.142, .378], [.12, .41], [.06, .43], [.02, .435], [0, .435]], 26)
    g.set(CERAMIC, [.05, .05, .05], NO).cyl([-.25, 1.228, .02], [-.25, 1.262, .02], .014, .02, 12)
    g.set(STEEL, BRASS, S).cyl([-.25, .9, -.12], [-.25, .9, -.18], .011, .011, 8).cyl([-.25, .905, -.176], [-.25, .872,
      -.176], .011, .008, 8).slab(-.253, .91, -.182, -.247, .945, -.17, .001)
    g.set(CERAMIC, [.05, .05, .05], NO).slab(-.272, .945, -.183, -.228, .954, -.169, .002)
    for (const s of [-1, 1]) {
      g.tube([[-.25 + s * .143, 1.03, .02], [-.25 + s * .178, 1.04, .02], [-.25 + s * .178, 1.1, .02], [-.25 + s * .143,
        1.11, .02]], .009, 7)
    }
    // cups upside down on a cloth, one the right way up
    const t = r.pick([[1.4, 1.35, 1.2], [.9, 1.05, 1.2]])
    g.set(FABRIC, t, CLOTH).slab(-.07, .796, -.17, .42, .8, .17, .001)
    const up = r.i(0, 11)
    for (let i = 0; i < 12; i++) {
      const x = -.02 + (i % 4) * .108
      const z = -.11 + (i >> 2) * .108
      const have = r.chance(.85)
      if (!have) continue
      g.set(CERAMIC, [.92, .9, .82], { rust: .05, grow: .08, ex: 4 }).lathe(x, .8, z, i === up
        ? [[.022, 0], [.036, .03], [.04, .07], [.037, .07], [.03, .02], [0, .014]]
        : [[.04, 0], [.036, .04], [.022, .07], [.02, .07], [.019, .064], [0, .064]], 16)
      if (i === up) {
        g.set(CERAMIC, [.16, .08, .03], NO).cyl([x, .81, z], [x, .822, z], .029, .031, 14)
      }
    }
    // blankets below, for the cold off the glass
    const W = [[.55, .3, .2], [.3, .4, .45], [.6, .52, .36], [.38, .42, .3]]
    for (const x of [-.22, .22]) {
      let y = .296
      for (let i = 0, n = r.i(1, 3); i < n; i++) {
        folded(g, r, x + r.r(-.015, .015), y, 0, .37, .32, r.pick(W))
        y += .115
      }
    }
    g.push().move(.24, .7, -.226).rotY(Math.PI).rotZ(r.r(-.05, .05))
    text(g, 'TAKE ONE', 0, .025, .001, .034, [.86, .82, .7], { ink: 1, pad: .7 })
    text(g, 'BRING IT BACK', 0, -.022, .001, .02, [.86, .82, .7], { ink: 1, pad: 1 })
    g.pop()
  })
  const { g } = c
  g.hit(0, .5, 0, .96, 1, .46)
  c.surf([.36, .8, .1])
  c.use('look', [0, .95, -.1], { what: 'evening', label: 'A tea trolley' })
}

// so the small ones could see out: against the wall under the panes, its front towards -z
function step(c) {
  c.g.loose(diceFor('evening sag', c.seed, ...c.g.spot()), (g, r) => {
    const w = .8
    const dip = (u, v) =>
      .016 * (Math.exp(-((u - .32) ** 2) * 60) + Math.exp(-((u - .7) ** 2) * 60)) * Math.sin(v * Math.PI)
    const col = r.pick([[.75, .22, .12], [.2, .4, .5], [.85, .6, .16]])
    g.set(TIMBER, [1.2, .95, .68], WOOD)
    for (const x of [-w + .06, 0, w - .06]) g.slab(x - .02, 0, -.16, x + .02, .2, .16, .003)
    g.slab(-w, .09, -.165, w, .2, -.145, .003).slab(-w, .2, -.18, w, .218, .18, .004)
    // the paint gone where they stood
    const from = g.n
    g.sheet(26, 5, (u, v) => [(u - .5) * w * 1.99, .2365 - dip(u, v), .178 - v * .356], 1)
    g.paint(from, (u, v) => {
      const k = Math.min(1, dip(u, v) / .009)
      return col.map((q, i) => q * 1.1 * (1 - k) + [1.25, .98, .7][i] * k)
    })
    g.weave(from, 1.6, .36)
    g.set(CERAMIC, col, L4).slab(-w, .218, -.182, w, .236, -.177, 0)
  })
  const { g } = c
  g.hit(0, .115, 0, 1.6, .23, .36)
  c.use('look', [0, .3, 0], { what: 'smallstep', label: 'A low step' })
}

function talk(c) { // read from +z
  c.g.loose(diceFor('evening book', c.seed, ...c.g.spot()), (g, r) => {
    const lean = -.2
    g.set(TIMBER, [1.1, .85, .58], WOOD)
    for (const s of [-1, 1]) {
      g.push().move(s * .3, 0, .16).rotZ(s * .05).rotX(lean)
      g.slab(-.017, 0, -.011, .017, 1.62, .011, .003)
      g.pop()
    }
    g.push().move(0, 0, -.52).rotX(.23)
    g.slab(-.017, 0, -.011, .017, 1.6, .011, .003)
    g.pop()
    g.push().move(0, 0, .16).rotX(lean)
    g.slab(-.36, .66, .011, .36, .69, .05, .003).slab(-.31, 1.52, -.012, .31, 1.555, .012, .003)
    g.set(TIMBER, [.75, .52, .34], WOOD).slab(-.33, .69, .012, .33, 1.47, .034, .004)
    g.set(CERAMIC, [.05, .085, .075], { rust: .03, grow: .1, ex: 4 }).slab(-.305, .715, .034, .305, 1.445, .036, 0)
    const bg = [.05, .085, .075]
    const z = .0368
    const T =
      [['THE STARS THAT MOVE', 'AND WHY THEY DO'], ['NAMES FOR NEW', 'CONSTELLATIONS'], ['WHAT THE FIRST', 'ONES SAW'],
        ['HOW FAR IS FAR', 'WITH LAMP AND ORANGE']][r.i(0, 3)]
    // letters bring their own ground: the whole board gets the same
    for (let y = .75; y < 1.42; y += .066) {
      text(g, ' ', 0, y + .02, .0364, .066, bg, { ink: 2, pad: 0, width: .605 })
    }
    text(g, 'TONIGHT', 0, 1.33, z, .085, bg, { ink: 2, pad: .3 })
    text(g, T[0], 0, 1.17, z, .042, bg, { ink: 2, pad: .3 })
    text(g, T[1], 0, 1.105, z, .042, bg, { ink: 2, pad: .3 })
    text(g, 'AFTER SUPPER', 0, .94, z, .034, bg, { ink: 2, pad: .3 })
    text(g, 'BRING A BLANKET', 0, .82, z, .034, bg, { ink: 2, pad: .3 })
    g.set(PAPER, [.9, .9, .85], { ...NO, ex: BLANK })
    g.quad([-.2, 1.262, z], [.2, 1.266, z], [.2, 1.27, z], [-.2, 1.266, z], [0, 0, 1])
    g.set(CERAMIC, [1.1, 1.1, 1.05], NO).cyl([-.12, .698, .044], [-.05, .698, .046], .006, .006, 7)
    g.pop()
  })
  const { g } = c
  g.hit(0, .8, 0, .64, 1.6, .3)
  c.use('look', [0, 1.1, .12], { what: 'talk', label: 'A board on an easel' })
}

function runner(c, L, tint) { // along x, 1.3 wide
  c.g.loose(diceFor('evening low table', c.seed, ...c.g.spot()), (g, r) => {
    const w = .65
    const edge = tint.map(v => v * .55)
    const n = Math.round(L / .45)
    const ph = r.r(0, 9)
    const from = g.n
    g.set(FABRIC, tint, { rust: .35, grow: .34 })
    const nv = 10
    g.sheet(n, nv, (u, v) => [(u - .5) * L, .012 + .0025 * Math.sin(u * L * 1.7 + ph) * Math.sin(v * 5), w - v * w * 2],
      1)
    g.paint(from, (u, v) => {
      const q = Math.abs(v - .5) * 2
      const x = u * L
      const wear = Math.exp(-((v - .5 - .07 * Math.sin(x * .5 + ph)) ** 2) * 26) *
        (.6 + .4 * Math.sin(x * .83 + ph * 2))
      return tint.map((t, i) => (q > .64 && q < .95 ? edge[i] : t) * (1 - wear * .1) + wear * .16)
    }).weave(from, L * 3, 3.9)
    g.set(FABRIC, edge, { rust: .35, grow: .34 })
    for (const s of [-1, 1]) {
      g.quad([s * L / 2, .001, s * w], [s * L / 2, .001, -s * w], [s * L / 2, .013, -s * w], [s * L / 2, .013, s * w], [
        s,
        0,
        0
      ])
      g.quad([-s * L / 2, .001, s * w], [s * L / 2, .001, s * w], [s * L / 2, .013, s * w], [-s * L / 2, .013, s * w], [
        0,
        0,
        s
      ])
    }
  })
}

// Called with +z towards the panes. gaps: free places between the chairs, chairs: where they stand; z0: their line
export function evening(k, A, B, gaps, chairs, z0, tint) {
  const { c, g } = k
  const r = diceFor('game table', c.seed)
  const G = r.shuffle([...gaps])
  const C = r.shuffle([...chairs])
  const at = (x, z, a, f) => {
    g.push().move(x, 0, z).rotY(a)
    f()
    g.pop()
  }
  runner(((g.push().move(0, 0, -B - .6)), c), A * 2 + 1.6, tint.map(v => v * .62))
  g.pop()
  const n = gaps.length > 3 ? 2 : 1
  for (const x of G.splice(0, n)) at(x, z0 - 1.45, 0, () => island(c, tint))
  if (G.length) at(G.pop(), z0 - 1.05, r.r(-.12, .12), () => trolley(c))
  if (G.length) at(G.pop(), z0 - 1.2, Math.PI + r.r(-.25, .25), () => talk(c))
  if (C.length) at(C[0], B + 1.9, 0, () => step(c))
}
