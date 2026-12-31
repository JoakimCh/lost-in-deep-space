// The washing machines: a pressed front round a porthole, a steel drum with holes and paddles, a rubber lip, and hoses
// up to two taps. One of them was left open.
import { made } from './made.js'
import { M } from './geo.js'
import { PROPS } from './props.js'
import { alone } from './modern.js'
import { folded } from './bedding.js'
import { text } from './signs.js'

const { STEEL, RUBBER, FABRIC, CERAMIC, PAPER, GLOW } = M
const TAU = 6.28318
const O = { rust: .3, grow: .06 }
const NO = { rust: 0, grow: .04 }
const E4 = { rust: .35, grow: .14, ex: 4 }
const CY = .46
const R = .215
const F = .76
const B = .14
const W2 = .385
const ring = (r, z, n) =>
  Array.from({ length: n + 1 }, (_, i) => [Math.cos(i / n * TAU) * r, CY + Math.sin(i / n * TAU) * r, z])
function machine(...a) {
  return made('iron', machine_, a)
}

function machine_(c, r, k) {
  const { g } = c
  const n = g.low ? 40 : 60
  const lip = .035
  const open = r.chance(.38)
  const full = r.chance(.55)
  const tone = r.r(.92, 1.02)
  const box = a => {
    const co = Math.cos(a)
    const si = Math.sin(a)
    const e = (Math.abs(co) ** 11 + Math.abs(si) ** 11) ** (-1 / 11)
    return [co * e * W2, .53 + si * e * .46]
  }
  g.set(CERAMIC, [.92 * tone, .92 * tone, .87 * tone], E4).sheet(n, 14, (u, v) => {
    const a = -u * TAU
    const [X, Y] = box(a)
    const x0 = Math.cos(a) * R
    const y0 = CY + Math.sin(a) * R
    if (v < .5) {
      const t = v / .5 * .94
      return [x0 + (X - x0) * t, y0 + (Y - y0) * t, F - .012 * Math.exp(-t * 14)]
    }
    if (v < .79) {
      const q = (v - .5) / .29 * 1.5708
      const d = Math.hypot(X, Y - CY)
      const k = (d - lip * (1 - Math.sin(q)) * Math.min(1, d / .4)) / d
      return [X * k, CY + (Y - CY) * k, F - lip * (1 - Math.cos(q))]
    }
    return [X, Y, F - lip - (v - .79) / .21 * (F - lip - B)]
  })
  g.set(RUBBER, [.2, .2, .2], NO).slab(-W2 + .02, 0, B + .02, W2 - .02, .075, F - .05, .004)
  // the drum, seen from inside
  g.set(STEEL, [1.25, 1.27, 1.3], { rust: .12, grow: 0 }).sheet(n >> 1, 3, (u, v) => {
    const a = u * TAU
    return [Math.cos(a) * .205, CY + Math.sin(a) * .205, F - .03 - v * .36]
  }).sheet(n >> 1, 3, (u, v) => {
    const a = -u * TAU
    const q = .02 + v * .185
    return [Math.cos(a) * q, CY + Math.sin(a) * q, F - .39 + .03 * (1 - v)]
  })
  g.set(RUBBER, [.03, .03, .03], NO)
  for (let i = 0; i < 18; i++) {
    for (let j = 0; j < 4; j++) {
      const a = (i + (j & 1) * .5) / 18 * TAU
      const z = F - .09 - j * .075
      const co = Math.cos(a) * .2035
      const si = Math.sin(a) * .2035
      const tx = -Math.sin(a) * .006
      const ty = Math.cos(a) * .006
      g.quad([co - tx, CY + si - ty, z], [co - tx, CY + si - ty, z - .012], [co + tx, CY + si + ty, z - .012], [co + tx,
        CY + si + ty, z])
    }
  }
  g.set(STEEL, [1.2, 1.2, 1.2], O)
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * TAU + r.r(0, .3)
    g.cyl([Math.cos(a) * .2, CY + Math.sin(a) * .2, F - .05], [Math.cos(a) * .2, CY + Math.sin(a) * .2, F - .37], .024,
      .024, 8)
  }
  // still in there
  if (full) {
    for (let i = 0; i < 4; i++) {
      const t = r.pick([[.72, .68, .6], [.3, .36, .48], [.6, .28, .22], [.8, .8, .78]])
      const p = [r.r(0, 6), r.r(0, 6)]
      const x = r.r(-.07, .07)
      const z = F - .12 - i * .06
      const h = r.r(.1, .16)
      g.set(FABRIC, t, { rust: 0, grow: .12 }).sheet(20, 9, (u, v) => {
        const a = u * TAU
        const q = Math.sin(v * 1.5708)
        const e = 1 + .16 * Math.sin(a * 3 + p[0]) * q + .1 * Math.sin(a * 7 + p[1]) * q
        const X = x + Math.cos(a) * .125 * q * e
        return [X,
          Math.max(CY - Math.sqrt(Math.max(0, .2 ** 2 - X * X)) + .004,
            CY - .2 + h * (1 - q ** 3) * e + .012 * Math.sin(a * 5 + v * 9 + p[0])), z + Math.sin(a) * .07 * q * e]
      })
    }
  }
  // the lip
  g.set(RUBBER, [.34, .34, .35], { rust: 0, grow: .1 }).tube(ring(R - .006, F - .016, n >> 1), .017, 8)
  const door = c.part([-.235, CY, F + .012], 'door', () => {
    g.push().move(-.235, 0, F + .012)
    if (open) g.rotY(-1.95)
    g.move(.235, 0, 0)
    g.set(STEEL, [1.55, 1.55, 1.55], { rust: .15, grow: .03 }).sheet(n >> 1, 5, (u, v) => {
      const a = -u * TAU
      const q = .158 + v * .08
      return [Math.cos(a) * q, CY + Math.sin(a) * q, .004 + .026 * Math.sin(Math.min(1, .12 + v) * 2.8)]
    }).sheet(n >> 1, 2, (u, v) => {
      const a = u * TAU
      const q = .12 + v * .118
      return [Math.cos(a) * q, CY + Math.sin(a) * q, .002]
    })
    g.set(GLOW, [.045, .055, .06], { rust: 0, grow: .05 }).sheet(24, 6, (u, v) => {
      const a = -u * TAU
      const q = v * .162
      return [Math.cos(a) * q, CY + Math.sin(a) * q, .012 + .012 * (1 - v * v)]
    })
    const m = g.n
    g.sheet(24, 6, (u, v) => {
      const a = u * TAU
      const q = v * .15
      return [Math.cos(a) * q, CY + Math.sin(a) * q, -.075 * Math.sqrt(1 - v * v * .98)]
    })
    g.set(STEEL, [1.3, 1.3, 1.3], O).slab(.19, CY - .05, .022, .222, CY + .05, .05, .008)
    for (const y of [-.07, .07]) {
      g.cyl([-.235, CY + y - .02, .008], [-.235, CY + y + .02, .008], .012, .012, 10)
    }
    g.pop()
  }, { to: open ? 1.95 : -1.95, open: open ? 1 : 0, at: [.1, CY, F + .05], name: 'washing machine' })
  g.set(RUBBER, [.23, .24, .25], NO).slab(-.13, .83, F - .004, .355, .935, F + .004, .003)
  g.set(STEEL, [1.5, 1.5, 1.5], O).cyl([.29, .882, F + .004], [.29, .882, F + .008], .043, .043, 22)
  g.set(CERAMIC, [.85, .84, .78], { rust: 0, grow: 0, ex: 2 }).cyl([.29, .882, F + .008], [.29, .882, F + .034], .033,
    .028, 20)
  const a = r.r(-2, 2)
  g.push().move(.29, .882, F + .0345).rotZ(a)
  g.set(RUBBER, [.6, .1, .06], NO).slab(-.003, .004, 0, .003, .026, .0015, 0)
  g.pop()
  g.set(CERAMIC, [.8, .8, .76], { rust: 0, grow: 0, ex: 2 })
  for (let i = 0; i < 4; i++) {
    g.slab(-.105 + i * .062, .862, F + .004, -.06 + i * .062, .884, F + (r.chance(.25) ? .007 : .013), .003)
  }
  const on = c.lampState(.7) > 0
  for (let i = 0; i < 4; i++) {
    g.set(GLOW, on && i === k ? [.7, .35, .06] : [.05, .05, .05], NO).cyl([-.082 + i * .062, .91, F + .004], [
      -.082 + i * .062,
      .91,
      F + .007
    ], .006, .006, 8)
  }
  c.part([-.26, .882, F - .01], 'slide', () => {
    const o = r.chance(.2) ? .07 : 0
    g.set(CERAMIC, [.84 * tone, .84 * tone, .79 * tone], E4).slab(-.36, .84, F - .012 + o, -.165, .925, F + .008 + o,
      .006)
    g.set(RUBBER, [.2, .2, .2], NO).slab(-.32, .85, F + .0075 + o, -.205, .866, F + .0095 + o, .002)
    g.set(CERAMIC, [.8, .8, .78], NO).slab(-.345, .846, F - .16 + o, -.18, .9, F - .012 + o, .003)
  }, { mv: [0, 0, .13], at: [-.26, .882, F + .03], name: 'soap drawer' })
  for (const s of [-1, 1]) {
    const x = s * .12
    const t = s < 0 ? [.55, .14, .1] : [.16, .26, .5]
    g.set(STEEL, [1.2, 1, .65], O).cyl([x, 1.25, .03], [x, 1.25, .1], .012, .012, 9).blob(x, 1.25, .1, .02, .02, .02,
      10, 0)
    g.set(STEEL, t.map(v => v * 1.6), NO).slab(x - .03, 1.268, .092, x + .03, 1.278, .108, .003)
    g.set(RUBBER, [.42, .43, .44], NO).tube([[x, 1.24, .1], [x, 1.19, .105], [x + s * .03, 1.1, .085], [x + s * .015,
      .9, .075], [x - s * .03, .82, .1], [x - s * .03, .82, .15]], .0095, 7)
  }
  const note = k === 2 && r.chance(.5)
  c.use('washer', [.29, .882, F + .03], { glass: g.pt([0, CY, F + .0265]), ahead: g.pt([0, CY, F + 1]), door, note,
    lit: on })
  if (note) {
    g.push().move(.02, .68, F + .036).rotZ(r.r(-.06, .06))
    if (open) g.move(0, .1, -.026)
    g.set(PAPER, [1, .95, .8], { rust: 0, grow: 0 }).slab(-.09, -.034, 0, .09, .034, .0015, 0)
    text(g, 'OUT OF ORDER', 0, 0, .002, .021, [.95, .9, .76], { ink: 1, pad: 0 })
    g.pop()
  }
}

Object.assign(PROPS, alone({
  washers(c) {
    const { g, r } = c
    g.solid = false
    for (let k = 0; k < 3; k++) {
      g.push().move(-.86 + k * .86, 0, 0)
      machine(c, r, k)
      g.pop()
    }
    g.set(STEEL, [1, .8, .55], O).cyl([-1.3, 1.25, .03], [1.3, 1.25, .03], .014, .014, 9)
    for (const x of [-1.3, -.43, .43, 1.3]) {
      g.slab(x - .02, 1.225, 0, x + .02, 1.275, .045, .004)
    }
    g.set(FABRIC, r.pick([[.7, .65, .55], [.35, .4, .5], [.62, .34, .28]]), { rust: 0, grow: .1 })
    if (r.chance(.75)) folded(g, r, r.pick([-.86, 0]) + r.r(-.1, .1), .992, .42, .36, .3)
    {
      const x = .86 + r.r(-.2, .2)
      const t = r.pick([[.2, .35, .62], [.72, .3, .16], [.3, .5, .32]])
      g.push().move(x, .991, .4).rotY(r.r(-.5, .5))
      g.set(PAPER, t, { rust: 0, grow: 0 }).slab(-.075, 0, -.03, .075, .21, .03, .003)
      text(g, 'SOAP', 0, .13, .0312, .05, t.map(v => v * .6), { ink: 0, pad: 0 })
      g.pop()
    }
    g.solid = true
    g.hit(0, .5, .45, 2.52, 1, .64)
    c.surf([.55, 1, .45])
  }
}))
