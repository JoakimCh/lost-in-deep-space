// The section board: a steel cabinet with two leaves, meters, a main switch, four porcelain fuses (one missing while
// the section is dark) and two rows of breakers.
import { M, curve, BLANK } from './geo.js'
import { PROPS, cable, dangling, dialOf } from './props.js'
import { alone } from './modern.js'
import { text } from './signs.js'

const { STEEL, CERAMIC, PAPER, RUBBER, GLOW } = M
const K = { rust: 0, grow: .04, ex: 2 }
const L4 = { rust: .28, grow: .12, ex: 4 }
const S = { rust: .3, grow: .04 }
const CHROME = [1.4, 1.4, 1.38]
const BRASS = [1.5, 1.1, .5]
const SHEET = { rust: 0, grow: .03, ex: BLANK }

Object.assign(PROPS, alone({
  breaker(c) {
    const { g, r } = c
    const live = c.live
    const t = r.pick([[.46, .52, .48], [.6, .6, .55], [.42, .47, .54]])
    const B = .7
    const T = 2
    const F = .22
    const dim = t.map(v => v * .8)
    const z = .1
    g.solid = false
    // the plate everything is screwed to
    g.set(CERAMIC, t, L4).slab(-.5, B, .02, .5, T, .034, 0).slab(-.5, B, .02, -.484, T, F, .004).slab(.484, B, .02, .5,
      T, F, .004).slab(-.5, B, .02, .5, B + .016, F, .004).slab(-.5, T - .016, .02, .5, T, F, .004)
    g.set(CERAMIC, dim, L4).slab(-.47, B + .03, z - .008, .47, T - .03, z, 0)
    g.set(STEEL, CHROME, S)
    for (const x of [-.455, .455]) {
      for (const y of [B + .045, T - .045]) g.cyl([x, y, z], [x, y, z + .004], .007, .006, 8)
    }
    // meters, lamps and the main switch
    for (const x of [-.36, -.21]) {
      g.set(CERAMIC, [.1, .1, .1], K).cyl([x, 1.84, z], [x, 1.84, z + .022], .069, .066, 22)
      g.push().move(x, 1.84, z + .0222)
      dialOf(g)
      g.pop()
    }
    for (let i = 0; i < 3; i++) {
      const x = -.085 + i * .065
      const on = live && i < 2
      g.set(STEEL, CHROME, S).cyl([x, 1.84, z], [x, 1.84, z + .012], .02, .018, 14)
      g.set(on ? GLOW : CERAMIC,
        on ? [[.1, .55, .2], [.6, .4, .08]][i] : [[.05, .16, .07], [.2, .13, .04], [.22, .04, .03]][i],
        on ? { ex: 1 } : K).blob(x, 1.84, z + .012, .013, .013, .009, 10, 0)
    }
    g.push().move(.28, 1.84, z)
    g.set(CERAMIC, [.82, .66, .1], L4).slab(-.1, -.085, 0, .1, .085, .012, .002)
    g.set(CERAMIC, [.62, .07, .05], L4).cyl([0, 0, .012], [0, 0, .035], .046, .042, 20)
    g.push().rotZ(live ? 0 : -Math.PI / 2)
    g.slab(-.017, -.062, .035, .017, .062, .062, .005)
    g.set(CERAMIC, [.9, .88, .8], K).slab(-.002, .02, .062, .002, .056, .0625, 0)
    g.pop()
    text(g, 'MAIN', 0, -.0685, .0125, .024, [.82, .66, .1], { ink: 1, pad: 0, grow: .05 })
    g.pop()
    // four fuses in porcelain; the third is what he has to bring
    for (let i = 0; i < 4; i++) {
      const x = -.33 + i * .165
      const y = 1.57
      g.set(CERAMIC, [.88, .86, .78], K).slab(x - .058, y - .125, z, x + .058, y + .125, z + .018, .005)
      for (const s of [-1, 1]) {
        g.slab(x - .045, y + s * .1 - .022, z + .018, x + .045, y + s * .1 + .022, z + .042, .005)
        g.set(STEEL, BRASS, S).slab(x - .026, y + s * .072 - .006, z + .018, x - .02, y + s * .072 + .012, z + .05, 0)
          .slab(x + .02, y + s * .072 - .006, z + .018, x + .026, y + s * .072 + .012, z + .05, 0)
        g.cyl([x, y + s * .1, z + .042], [x, y + s * .1, z + .046], .008, .008, 9)
        g.set(CERAMIC, [.88, .86, .78], K)
      }
      // the last one left a black mark
      r.apart(() => {
        if (i !== 2 || live) {
          g.set(CERAMIC, [.78, .74, .62], K).cyl([x, y - .055, z + .038], [x, y + .055, z + .038], .017, .017, 14)
          g.set(STEEL, BRASS, S).cyl([x, y - .082, z + .038], [x, y - .055, z + .038], .0185, .0185, 14).cyl([x,
            y + .055, z + .038], [x, y + .082, z + .038], .0185, .0185, 14)
        } else {g.set(CERAMIC, [.1, .08, .06], K).sheet(8, 8, (u, v) => {
            const a = -u * 6.2832
            const q = v * (.024 + .008 * Math.sin(a * 3))
            return [x + .004 + Math.cos(a) * q, y + .02 + Math.sin(a) * q * 1.5, z + .0184]
          })}
      })
    }
    // two rows of breakers with a strip of names under each
    for (const y of [1.21, .93]) {
      g.set(CERAMIC, [.12, .12, .12], K).slab(-.42, y - .075, z, .42, y + .075, z + .006, 0)
      for (let i = 0; i < 12; i++) {
        const x = -.385 + i * .07
        const ok = !r.chance(.35)
        const up = live || ok
        g.set(CERAMIC, [.2, .19, .18], K).slab(x - .031, y - .068, z + .006, x + .031, y + .068, z + .045, .003)
        g.set(CERAMIC, up ? [.75, .73, .66] : [.68, .1, .06], K).slab(x - .011, y + (up ? .004 : -.032), z + .045,
          x + .011, y + (up ? .032 : -.004), z + .068, .003)
      }
      g.set(PAPER, [1, .95, .8], SHEET).slab(-.42, y - .108, z, .42, y - .083, z + .0015, 0)
      g.set(CERAMIC, [.1, .1, .18], K)
      for (let i = 0; i < 12; i++) {
        if (!r.chance(.15)) {
          g.slab(-.41 + i * .07, y - .098, z + .0015, -.41 + i * .07 + r.r(.02, .05), y - .0945, z + .002, 0)
        }
      }
    }
    // the loom up both sides, and where the cables leave
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const x = s * (.435 + i * .011)
        g.set(RUBBER, [[.9, .25, .2], [.3, .35, .4], [1.4, 1.2, .3]][i], S).tube(
          curve([[s * .4, .95 + i * .02, z + .02], [x, 1.05, z + .014], [x, 1.4, z + .014], [x, 1.7, z + .014], [
            s * .36,
            1.72 + i * .012,
            z + .012
          ]], 14),
          .0045,
          5
        )
      }
    }
    for (let i = 0; i < 4; i++) {
      const x = -.3 + i * .2
      g.set(RUBBER, [.3, .3, .3], S).cyl([x, T, .12], [x, T + .03, .12], .03, .026, 12)
      cable(c, [x, T + .02, .12], [-.6 + i * .4, c.H, .1], -.1, .02)
    }
    // two leaves with a folded edge; inside the left one, the drawing of what goes where
    for (const s of [-1, 1]) {
      const x = s * .5
      const a = r.r(1.75, 2.5)
      const w = -s * .495
      const X = (p, q) => [Math.min(w * p, w * q), Math.max(w * p, w * q)]
      c.part([x, 1.35, F], 'door', () => {
        g.push().move(x, B, F).rotY(s * a)
        const H = T - B
        const box = (p, q, y0, y1, z0, z1, b = 0) => {
          const [l, h] = X(p, q)
          g.slab(l, y0, z0, h, y1, z1, b)
        }
        g.set(CERAMIC, t, L4)
        box(0, 1, .003, H - .003, 0, .008)
        box(0, 1, .003, .012, -.022, 0)
        box(0, 1, H - .012, H - .003, -.022, 0)
        box(0, .02, .003, H - .003, -.022, 0)
        box(.98, 1, .003, H - .003, -.022, 0)
        g.set(CERAMIC, t.map(v => v * .55), L4)
        for (let i = 0; i < 6; i++) box(.2, .8, .13 + i * .022, .14 + i * .022, .008, .011)
        g.set(STEEL, CHROME, S)
        for (const y of [.16, H - .16]) {
          g.cyl([0, y - .04, .002], [0, y + .04, .002], .009, .009, 9)
        }
        if (s > 0) {
          g.cyl([w * .9, H * .52, .008], [w * .9, H * .52, .022], .016, .016, 14)
          g.slab(w * .9 - .008, H * .52 - .055, .022, w * .9 + .008, H * .52 + .01, .032, .003)
          g.set(CERAMIC, [.85, .66, .08], K)
          const m = w * .5
          const y = H * .62
          for (const [k, z1, col] of [[.075, .0088, [.05, .05, .05]], [.062, .0094, [.88, .68, .08]]]) {
            g.set(CERAMIC, col, K)
            const A = [m - k, y - k * .6, z1]
            const C = [m + k, y - k * .6, z1]
            const D = [m, y + k * 1.13, z1]
            g.quad(A, C, D, D, [0, 0, 1])
          }
          g.set(CERAMIC, [.05, .05, .05], K)
          for (const q of [[[.008, .045], [-.016, .006], [.0, .006], [.008, .045]], [[.0, .012], [.016, .012], [-.006,
            -.03], [-.006, -.03]]])
          {
            g.quad(...q.map(([a, b]) => [m + a, y + b, .0098]).reverse(), [0, 0, 1]).quad(
              ...q.map(([a, b]) => [m + a, y + b, .0098]),
              [0, 0, 1]
            )
          }
        } else {
          const [l, h] = X(.14, .86)
          g.set(PAPER, [1, .95, .82], SHEET).quad([h, .42, -.0012], [l, .42, -.0012], [l, 1.06, -.0012], [h, 1.06,
            -.0012], [0, 0, -1])
          g.set(CERAMIC, [.12, .16, .3], K)
          const line = (x0, y0, x1, y1) => {
            const e = .0011
            x0 = l + (h - l) * x0
            x1 = l + (h - l) * x1
            y0 = .42 + .64 * y0
            y1 = .42 + .64 * y1
            g.slab(Math.min(x0, x1) - e, Math.min(y0, y1) - e, -.0018, Math.max(x0, x1) + e, Math.max(y0, y1) + e,
              -.0013, 0)
          }
          line(.08, .9, .92, .9)
          line(.5, .9, .5, .97)
          for (let i = 0; i < 7; i++) {
            const q = .1 + i * .133
            const y = .25 + ((i * 5) % 4) * .14
            line(q, .9, q, y)
            for (const d of [0, .05]) line(q - .035, .74 + d, q + .035, .74 + d)
            line(q - .04, y, q + .04, y)
            line(q - .04, y - .06, q - .04, y)
            line(q + .04, y - .06, q + .04, y)
            line(q - .04, y - .06, q + .04, y - .06)
          }
          line(.08, .1, .55, .1)
          line(.08, .06, .4, .06)
        }
        g.pop()
      }, { to: s * a, open: 1, at: [s * .75, 1.35, F + .2], name: 'leaf' })
    }
    g.solid = true
    c.hold?.('volts', 0, 1.35, .13, 1, 1.3, .24)
    g.hit(0, 1.35, .12, 1, 1.3, .2)
    c.use('relay', [0, 1.45, .3])
    if (r.chance(.4)) c.surf([.2, .02, .4])
    if (!live) dangling(c, [.2, B + .02, .15], .5, 3)
  }
}))
