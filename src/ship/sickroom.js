// The middle of a sickbay: a small ward. Beds side by side with a panel behind their heads, curtains on a rail between
// them, and what was within reach of whoever lay there.
import { made } from './made.js'
import { M, curve } from './geo.js'
import { bedding } from './bedding.js'
import { drape } from './props.js'
import { drip, chart } from './ward.js'
import { openbook } from './reading.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, RUBBER, PAPER, LAMP } = M
const C = { rust: .32, grow: .14, ex: 4 }
const K = { rust: 0, grow: .03, ex: 2 }
const N = { rust: .25, grow: .05 }
const NO = { rust: 0, grow: .04 }
const CHROME = [1.35, 1.35, 1.32]
const WHITE = [.86, .85, .79]
function frame(...a) {
  return made('iron', frame_, a)
}

function frame_(g, r, tint) { // long along x, the head at -1
  for (const [x, h] of [[-1, 1.02], [1, .82]]) {
    g.set(STEEL, CHROME, N).tube(
      curve([[x, .1, -.4], [x, h - .12, -.4], [x, h - .02, -.35], [x, h, -.25], [x, h, .25], [x, h - .02, .35], [x,
        h - .12, .4], [x, .1, .4]], 26),
      .016,
      8
    )
    g.set(CERAMIC, tint, C).slab(x - .009, .5, -.375, x + .009, h - .06, .375, .008)
    for (const z of [-.4, .4]) {
      g.set(RUBBER, [.3, .3, .3], NO).cyl([x, .045, z - .014], [x, .045, z + .014], .045, .045, 14)
      g.set(STEEL, CHROME, N).slab(x - .02, .04, z - .022, x + .02, .11, z - .016, .001).slab(x - .02, .04, z + .016,
        x + .02, .11, z + .022, .001)
    }
  }
  g.set(CERAMIC, [.6, .63, .62], C)
  for (const z of [-.38, .38]) g.slab(-.99, .385, z - .018, .99, .435, z + .018, .004)
  g.slab(-.97, .425, -.37, .97, .442, .37, .003)
  // the crank
  g.set(STEEL, CHROME, N).cyl([.72, .3, -.3], [1.06, .3, -.3], .008, .008, 7).tube([[1.06, .3, -.3], [1.06, .24, -.3], [
    1.1,
    .24,
    -.3
  ]], .007, 6)
  for (const [z, down] of [[-.43, r.chance(.5)], [.43, r.chance(.8)]]) {
    const y = down ? .34 : .72
    g.set(STEEL, CHROME, N).tube(
      curve([[-.52, y - .2, z], [-.52, y - .04, z], [-.46, y, z], [.26, y, z], [.32, y - .04, z], [.32, y - .2, z]],
        18),
      .01,
      7
    ).cyl([-.52, y - .11, z], [.32, y - .11, z], .006, .006, 6)
    for (const x of [-.52, .32]) {
      g.slab(x - .012, Math.min(y - .2, .39), z - .006, x + .012, Math.max(y - .2, .43), z + .006, .002)
    }
  }
}

function cabinet(...a) {
  return made('wood', cabinet_, a)
}

// beside the bed: a drawer, a door, and on top what somebody wanted near
function cabinet_(c, r, x, z, tint) {
  const { g } = c
  const w = .2
  const d = .19
  g.push().move(x, 0, z)
  g.set(CERAMIC, WHITE, C).slab(-w, .07, -d, w, .1, d, .003).slab(-w, .1, -d, -w + .014, .72, d - .02, .002).slab(
    w - .014,
    .1,
    -d,
    w,
    .72,
    d - .02,
    .002
  ).slab(-w, .1, -d, w, .72, -d + .012, .002).slab(-w, .53, -d, w, .545, d - .02, .002)
  g.set(CERAMIC, tint, C).slab(-w - .01, .72, -d - .01, w + .01, .745, d + .01, .008)
  g.set(RUBBER, [.3, .3, .3], NO)
  for (const a of [-w + .03, w - .03]) {
    for (const b of [-d + .03, d - .05]) g.cyl([a, 0, b], [a, .07, b], .018, .018, 9)
  }
  const id = c.part([0, .63, d - .02], 'slide', () => {
    g.set(CERAMIC, WHITE, C).slab(-w + .004, .55, d - .02, w - .004, .716, d, .004).slab(-w + .02, .56, -d + .03,
      w - .02, .568, d - .02, 0).slab(-w + .02, .56, -d + .03, -w + .028, .66, d - .02, 0).slab(w - .028, .56, -d + .03,
        w - .02, .66, d - .02, 0).slab(-w + .02, .56, -d + .03, w - .02, .66, -d + .038, 0)
    g.set(STEEL, CHROME, N).slab(-.05, .64, d, .05, .652, d + .022, .003)
  }, { mv: [0, 0, .24], name: 'drawer' })
  c.stash([0, .585, 0], id)
  c.part([-w + .004, .1, d - .02], 'door', () => {
    g.set(CERAMIC, WHITE, C).slab(-w + .004, .104, d - .02, w - .004, .542, d, .004)
    g.set(STEEL, CHROME, N).slab(w - .05, .4, d, w - .038, .5, d + .022, .003)
  }, { to: -1.6, at: [0, .32, d], name: 'cupboard' })
  // a glass
  const y = .745
  const k = r.i(0, 3)
  g.set(CERAMIC, [.62, .72, .74], K).lathe(-.12, y, .1, [[0, .004], [.026, .004], [.031, .1], [.033, .1], [.029, 0], [0,
    0]], 18)
  if (k === 0) {
    g.push().move(.05, y, .02).rotY(r.r(-.4, .4))
    openbook(g, r)
    g.pop()
  } // flowers, long dry
  else if (k === 1) {
    const col = r.pick([[.85, .5, .3], [.75, .62, .25], [.6, .35, .5]])
    g.set(CERAMIC, [.35, .55, .62], K).lathe(.05, y, -.03, [[0, 0], [.04, 0], [.052, .05], [.03, .12], [.034, .15], [
      .028,
      .15
    ], [0, .14]], 20)
    for (let i = 0; i < 7; i++) {
      const a = r.r(0, 6.283)
      const l = r.r(.13, .2)
      const p = [.05 + Math.cos(a) * l * .55, y + .14 + l * r.r(.35, .8), -.03 + Math.sin(a) * l * .55]
      g.set(M.TIMBER, [.75, .62, .32], NO).tube(
        curve([[.05, y + .1, -.03], [.05 + Math.cos(a) * .02, y + .2, -.03 + Math.sin(a) * .02], p], 7),
        .0018,
        4
      )
      g.set(M.FABRIC, col.map(v => v * r.r(.7, 1)), NO).blob(...p, .018, .012, .018, 8, .4)
    }
  } // a card, folded so that it stands
  else if (k === 2) {
    g.set(PAPER, [1, .96, .86], { ...NO, ex: 99 })
    const a = [.05, y, .03]
    for (const s of [-1, 1]) {
      const q = [[a[0] - .07, y, a[2] + s * .045], [a[0] + .07, y, a[2] + s * .045], [a[0] + .07, y + .16, a[2]], [
        a[0] - .07,
        y + .16,
        a[2]
      ]]
      g.quad(...q, [0, .27, s])
      g.quad(q[1], q[0], q[3], q[2], [0, -.27, -s])
    }
    for (const [t, h, s] of [['GET WELL', .1, .019], ['SOON', .065, .019]]) {
      g.push().move(.05, y + h, .03 + .045 * (1 - h / .16) + .002).rotX(-.274)
      text(g, t, 0, 0, 0, s, [1, .96, .86], { ink: 1, pad: 0 })
      g.pop()
    }
  } else {for (let i = 0; i < 3; i++) {
      const X = -.03 + i * .055
      const h = r.r(.05, .075)
      g.set(CERAMIC, [.32, .15, .05], K).lathe(X, y, -.06 + r.r(-.02, .02), [[0, 0], [.02, 0], [.021, h], [.014,
        h + .008], [0, h + .008]], 14)
      g.set(CERAMIC, [.92, .9, .84], K).cyl([X, y + h + .006, -.06], [X, y + h + .022, -.06], .016, .016, 12)
    }}
  g.pop()
  g.hit(x, .37, z, .42, .75, .4)
}

export function ward(k, A) {
  // room to get round the ends, also past a bed along the wall
  A = A > 2.5 ? Math.min(A - .75, 3.6) : A - .1
  const { c, g, H } = k
  const r = diceFor('sickbed', c.seed)
  const n = A > 2 ? 3 : 2
  const s = A * 2 / n
  const tint = r.pick([[.5, .66, .66], [.78, .72, .58], [.62, .7, .56], [.72, .56, .5]])
  const cloth = r.pick([[.62, .8, .72], [.85, .8, .66], [.55, .7, .82]])
  const shut = r.chance(.45) ? r.i(0, n - 1) : -1
  const lit = r.i(0, n - 1)
  const first = r.i(0, 2) * 3 + 1
  g.own(r, c)
  // the panel along the heads: a rail, a number, a lamp on an arm, air and a cord to pull for each
  g.set(CERAMIC, WHITE, C).slab(-A, .86, -1.2, A, 1.3, -1.12, .012)
  g.set(CERAMIC, tint, C).slab(-A - .004, 1.02, -1.206, A + .004, 1.06, -1.112, .004)
  g.set(STEEL, CHROME, N)
  for (let i = 0; i <= n; i++) {
    const x = -A + .1 + i * (A * 2 - .2) / n
    g.slab(x - .02, 0, -1.18, x + .02, .86, -1.14, .004).slab(x - .025, 0, -1.3, x + .025, .02, -1.02, .004)
  }
  // the rails under the ceiling
  const y = 2.12
  const z0 = -1.08
  const z1 = 1.28
  g.set(STEEL, CHROME, N).cyl([-A, y, z1], [A, y, z1], .011, .011, 7)
  for (let i = 0; i <= n; i++) {
    const x = -A + i * s
    g.set(STEEL, CHROME, N).cyl([x, y, z0], [x, y, z1], .011, .011, 7)
    for (const z of [z0 + .1, z1]) g.cyl([x, y, z], [x, H, z], .007, .007, 6)
    const near = i === shut || i === shut + 1
    const len = near ? z1 - z0 - .06 : r.chance(.18) ? 0 : r.pick([.42, .5, 1.1, 1.6])
    if (len) {
      g.push().move(x, 0, z0).rotY(-Math.PI / 2)
      drape(g, .03, .03 + len, y, .32, 0, r, cloth, 0, Math.round(5 + len * 5) + (len < .6 ? 3 : 0))
      g.pop()
    }
  }
  if (shut >= 0) {
    drape(g, -A + shut * s + .04, -A + (shut + 1) * s - (r.chance(.4) ? .35 : .05), y, .32, z1, r, cloth)
  }
  for (let i = 0; i < n; i++) {
    const x = -A + (i + .5) * s - .27
    const no = first + i
    g.push().move(x, 0, 0).rotY(-Math.PI / 2)
    frame(g, r, tint)
    const state = r.weighted({ made: 4, slept: 4, bare: 2 })
    if (state === 'bare') g.rotY(Math.PI) /* stripped: its things lie at the head */
    bedding(g, r, -.95, .95, .442, .13, -.36, .36, { state, drop: .2,
      colour: r.pick([[.8, .78, .7], [.55, .72, .68], [.62, .68, .76]]) })
    g.pop()
    g.hit(x, .3, 0, .9, .6, 2.05)
    g.hit(x, .8, -1, .84, .45, .06)
    // the chart
    {
      const y = .56
      g.set(M.TIMBER, [.9, .62, .38], NO).slab(x - .11, y - .06, 1.018, x + .11, y + .23, 1.024, .002)
      chart(g, r, x, y + .0775, 1.024, .19, .245, 'BED ' + no)
      g.set(STEEL, CHROME, N).slab(x - .04, y + .195, 1.022, x + .04, y + .235, 1.034, .002)
    }
    cabinet(c, r, x + .7, -.84, tint)
    text(g, String(no), x, 1.19, -1.1185, .1, tint, { ink: 1, pad: .03 })
    {
      const X = x + .34
      const on = i === lit ? c.lampState(.7) : 0
      const P = [X - .12, 1.52, -.9]
      g.set(STEEL, CHROME, N).cyl([X, 1.18, -1.12], [X, 1.18, -1.09], .03, .03, 14).tube(
        curve([[X, 1.18, -1.1], [X + .02, 1.4, -1.07], [X - .04, 1.56, -1], P], 14),
        .007,
        6
      )
      g.push().move(...P).rotX(-.5).rotZ(-.35)
      g.set(CERAMIC, tint, C).lathe(0, 0, 0, [[.072, -.075], [.066, -.05], [.035, -.008], [.012, .01], [0, .012]], 20)
      g.set(on ? LAMP : CERAMIC, on ? [1, .86, .62] : [.75, .74, .68], on ? { ex: on } : K).lathe(0, 0, 0, [[0, -.05], [
        .045,
        -.055
      ], [.07, -.0745]], 18)
      g.pop()
      if (on) c.lamp([P[0] - .04, P[1] - .14, P[2] + .05], [.85, .66, .42], on, 3.6)
    }
    {
      const X = x - .32
      g.set(CERAMIC, [.2, .42, .55], K).cyl([X, 1.18, -1.12], [X, 1.18, -1.105], .026, .026, 14)
      g.set(STEEL, CHROME, N).cyl([X, 1.18, -1.105], [X, 1.18, -1.085], .013, .011, 10)
      g.set(CERAMIC, [.8, .22, .14], K).tube(
        curve([[X + .11, 1.18, -1.115], [X + .12, 1.1, -1.08], [X + .14, .9, -1.0], [X + .13, .74, -.9]], 12),
        .003,
        5
      ).cyl([X + .13, .755, -.905], [X + .13, .7, -.875], .011, .009, 9)
    }
  }
  if (r.chance(.75)) {
    const i = r.i(0, n - 1)
    const x = -A + (i + .5) * s - .27
    drip(c, r, x + .62, -.42, [x + .2, .62, -.1], r.chance(.7))
    g.hit(x + .62, 1, -.42, .24, 2, .24)
  }
  g.back()
  g.hit(0, 1.08, -1.16, A * 2, .46, .1)
  const b = shut === 1 ? 0 : 1
  const x = -A + (b + .5) * s - .27
  c.use('bed', [x, .62, .2])
  c.use('look', [-A + (1.5 - b) * s - .27, .65, 1.05], { what: 'ward', label: 'The chart', f: [0, 0, -1] })
  c.surf([x + .74, .75, -.8])
}
