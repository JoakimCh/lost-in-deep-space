// The stacks in the cargo holds, and the one container that stands open: a family's things, tied down and kept for the
// arrival.
import { M, curve, plank } from './geo.js'
import { PROPS } from './props.js'
import { text } from './signs.js'
import { container } from './box.js'
import { carton } from './carton.js'
import { folded } from './bedding.js'
import { LEFT } from './street.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, TIMBER, CERAMIC, FABRIC, CARPET } = M
const WOOD = [[1.25, .92, .6], [.78, .5, .32], [1.0, .68, .42]]
const N = { rust: 0, grow: .05 }
const S = { rust: .2, grow: .04 }
const BRASS = [1.5, 1.12, .6]
const TAU = Math.PI * 2
const K = .84
const PAINT = [[1.1, .45, .12], [.18, .4, .5], [.75, .68, .5], [.5, .12, .08], [.28, .36, .2]]
const STRAP = [.62, .34, .1]

function chest(g, r, t, w, h, d) { // four drawers, wrapped round the middle so they stay shut
  g.set(TIMBER, t, N).slab(-w / 2, .06, 0, w / 2, h, d, .004).slab(-w / 2 - .015, h, -.005, w / 2 + .015, h + .022,
    d + .02, .005)
  for (const x of [-w / 2 + .03, w / 2 - .03]) {
    for (const z of [.03, d - .03]) {
      g.slab(x - .022, 0, z - .022, x + .022, .06, z + .022, .003)
    }
  }
  const n = 4
  const q = (h - .1) / n
  for (let i = 0; i < n; i++) {
    const y = .08 + i * q
    g.set(TIMBER, plank(r, t, .9, 1.12), N).slab(-w / 2 + .02, y + .008, d, w / 2 - .02, y + q - .008, d + .014, .004)
    g.set(STEEL, BRASS, S)
    for (const x of [-w * .28, w * .28]) {
      g.push().move(x, y + q / 2, d + .014).rotX(Math.PI / 2).lathe(0, 0, 0, [[.007, 0], [.007, .012], [.017, .02], [
        .014,
        .03
      ], [0, .032]], 12).pop()
    }
  }
}

export function chair(g, r, t) { // plain and well made
  g.set(TIMBER, t, N)
  for (const s of [-1, 1]) {
    g.cyl([s * .17, 0, .17], [s * .155, .43, .15], .014, .018, 8)
    g.tube([[s * .17, 0, -.2], [s * .155, .43, -.16], [s * .15, .66, -.18], [s * .14, .88, -.225]], .016, 8)
    g.cyl([s * .164, .2, .16], [s * .163, .2, -.18], .009, .009, 6)
  }
  g.cyl([-.163, .25, -.01], [.163, .25, -.01], .009, .009, 6)
  g.sheet(12, 10, (u, v) => {
    const x = (u - .5) * 2
    const z = (v - .5) * 2
    const e = 1 - .1 * z ** 2
    return [x * .195 * e, .455 - .014 * Math.exp(-(x * x + z * z) * 2.2), z * .185]
  }, .5)
  g.slab(-.18, .428, -.175, .18, .443, .175, .003)
  for (const y of [.62, .72, .82]) {
    g.sheet(8, 2, (u, v) => [(u - .5) * .29, y + v * .05, -.172 - (y - .6) * .2 - .022 * Math.sin(u * Math.PI)], .3)
      .sheet(8, 2, (u, v) => [(.5 - u) * .29, y + v * .05, -.182 - (y - .6) * .2 - .022 * Math.sin(u * Math.PI)], .3)
  }
}

function cradle(g, r, t) { // along x, on two rockers
  const w = .37
  const d = .2
  for (const s of [-1, 1]) {
    g.set(TIMBER, t, N).tube(
      curve([[s * .28, .075, -.28], [s * .28, .02, -.12], [s * .28, .008, 0], [s * .28, .02, .12], [s * .28, .075,
        .28]], 11),
      .013,
      7
    )
    g.slab(s * .28 - .012, .02, -.03, s * .28 + .012, .16, .03, .002)
  }
  g.set(TIMBER, t, N).slab(-w, .15, -d + .02, w, .165, d - .02, .002)
  for (const s of [-1, 1]) {
    g.push().move(0, .155, s * d).rotX(s * .16)
    g.slab(-w, 0, -.008, w, .24, .008, .004)
    g.pop()
    g.push().move(s * w, .155, 0)
    g.slab(-.008, 0, -d - .03, .008, s < 0 ? .42 : .28, d + .03, .006)
    g.pop()
  }
  g.set(FABRIC, [1.5, 1.45, 1.3], N).slab(-w + .02, .17, -d + .01, w - .02, .22, d - .01, .02)
  folded(g, r, .14, .22, 0, .3, .28, [.62, .5, .26])
}

function rolled(g, r, h, R) {
  const t = r.pick([[.5, .14, .12], [.2, .3, .42], [.24, .34, .24]])
  g.set(CARPET, t, N).cyl([0, 0, 0], [0, h, 0], R, R, 20)
  g.set(FABRIC, [.85, .78, .6], N)
  for (const y of [h * .25, h * .72]) {
    g.tube(
      Array.from({ length: 17 },
        (_, q) => [Math.cos(q / 16 * TAU) * (R + .004), y, Math.sin(q / 16 * TAU) * (R + .004)]),
      .006,
      5
    )
  }
}

function lamp(g, r) { // for beside a chair that is packed further in
  const t = r.pick([[.9, .72, .42], [.5, .62, .55], [.8, .42, .3]])
  g.set(STEEL, BRASS, S).lathe(0, 0, 0, [[.13, 0], [.13, .014], [.03, .03], [.011, .05], [.011, 1.3], [0, 1.3]], 20)
  g.set(FABRIC, t, N).lathe(0, 1.22, 0, [[.19, 0], [.11, .24]], 26).lathe(0, 1.22, 0, [[.108, .238], [.188, 0]], 26)
  g.tube(curve([[.12, .02, 0], [.05, .3, .03], [-.02, .6, .018], [.02, .9, -.018], [0, 1.15, .014]], 14), .004, 5)
}

// floor at y = 0, the back at -x, the doors at +x; 2.7 by 1.9 and 1.85 high. A way in is left down the middle
function goods(c) {
  // flat webbing: w is half its width
  const { g } = c
  const r = diceFor('household', c.seed)
  const w = r.pick(WOOD)
  g.own(r)
  const at = (x, y, z, a, f) => {
    g.push().move(x, y, z).rotY(a)
    f()
    g.pop()
  }
  const strap = (P, w) => {
    g.set(FABRIC, STRAP, N)
    const q = P.map(p => [p.map((v, k) => v - w[k]), p.map((v, k) => v + w[k])])
    for (let k = 0; k < P.length - 1; k++) {
      const [a, b] = q[k]
      const [d, e] = q[k + 1]
      const l = Math.hypot(...P[k + 1].map((v, m) => v - P[k][m])) * 3
      g.quad(a, b, e, d, null, [0, 0, .1, 0, .1, l, 0, l])
      g.quad(b, a, d, e, null, [.1, 0, 0, 0, 0, l, .1, l])
    }
  }
  at(-1.33, 0, -.42, Math.PI / 2, () => {
    chest(g, r, w, .86, .84, .44)
    g.push().move(-.16, .862, .2)
    carton(g, r, .44, .3, .34, 'CURTAINS')
    g.move(.02, .3, 0)
    carton(g, r, .4, .24, .32, 'FRAGILE')
    g.pop()
    g.push().move(.28, .862, .2).rotY(.4)
    g.set(CERAMIC, r.pick([[.62, .3, .2], [.3, .42, .5]]), { rust: 0, grow: .05, ex: 2 }).lathe(0, 0, 0, [[0, 0], [.05,
      0], [.085, .06], [.09, .12], [.05, .2], [.036, .23], [.045, .26], [.036, .258], [.028, .23], [0, .2]], 22)
    g.pop()
  })
  at(-1.2, 0, .32, .1, () => {
    g.push().rotX(.05)
    rolled(g, r, 1.72, .105)
    g.pop()
  })
  at(-1.14, 0, .72, 0, () => lamp(g, r))
  at(-.38, 0, -.67, 0, () => {
    carton(g, r, .56, .4, .46, 'BOOKS')
    g.move(.02, .4, 0).rotY(.05)
    carton(g, r, .54, .38, .44, 'KITCHEN')
    g.move(-.03, .38, .01).rotY(-.09)
    carton(g, r, .46, .3, .4, r.pick(['WINTER', 'LETTERS', 'SUNDAYS']))
  })
  at(.27, 0, -.68, .04, () => {
    carton(g, r, .58, .42, .44, 'BOOKS')
    g.move(-.01, .42, 0).rotY(-.06)
    carton(g, r, .48, .3, .4, 'BALCONY')
  })
  at(-.5, 0, .7, Math.PI, () => {
    chair(g, r, w)
    g.push().move(0, .915, .02).rotZ(Math.PI)
    chair(g, r, w)
    g.pop()
  })
  at(.22, 0, .69, Math.PI, () => cradle(g, r, w))
  for (const x of [-.52, -.24]) {
    strap([[x, 1.1, -.94], [x, 1.1, -.46], [x, .79, -.44], [x, .02, -.425]], [.018, 0, 0])
  }
  for (const x of [.12, .42]) {
    strap([[x, .74, -.94], [x, .74, -.47], [x, .43, -.455], [x, .02, -.45]], [.018, 0, 0])
  }
  strap([[-1.36, .52, -.862], [-.868, .52, -.862], [-.868, .52, .022], [-1.36, .52, .022]], [0, .018, 0])
  strap([[-.78, .62, .95], [-.7, .62, .5], [-.3, .62, .5], [-.22, .62, .95]], [0, .018, 0])
  g.push().move(1.02, 1.28, -.965)
  g.set(CERAMIC, [.8, .77, .66], { rust: .1, grow: .08, ex: 4 }).slab(-.26, -.17, -.012, .26, .17, -.001, .002)
  const bg = [.8, .77, .66]
  for (let y = -.15; y < .13; y += .05) {
    text(g, ' ', 0, y + .025, 0, .05, bg, { ink: 1, pad: 0, width: .5 })
  }
  text(g, 'HOUSEHOLD ' + r.i(12, 988), 0, .1, .001, .055, bg, { ink: 1, pad: 0 })
  text(g, r.i(2, 6) + ' PERSONS', 0, .015, .001, .036, bg, { ink: 1, pad: 0 })
  text(g, 'OPEN ON ARRIVAL', 0, -.085, .001, .044, bg, { ink: 1, pad: 0 })
  g.pop()
  if (r.chance(.7)) at(.72, 0, .62, Math.PI / 2, () => LEFT.trike(c, g, r))
  g.back()
  g.hit(-1.12, .7, -.42, .48, 1.4, .88)
  g.hit(-1.18, .85, .5, .36, 1.7, .72)
  g.hit(-.04, .55, -.68, 1.24, 1.1, .5)
  g.hit(-.1, .45, .7, 1.2, .9, .46)
  c.surf([-.1, .725, -.62])
  c.surf([.62, .01, -.25])
  c.use('look', [-.5, 1.05, 0], { what: 'household', label: "Somebody's things" })
}

PROPS.containers = (c, home) => { // freight, up to three high
  const { g, r } = c
  const n = Math.max(r.i(1, 3), home ? r.i(1, 3) : 1)
  let y = 0
  for (let i = 0; i < n; i++) {
    const open = home && !i
    const t = r.pick(PAINT)
    const code = (open ? 'HOME' : r.pick(['EREB', 'HAUL', 'FARM', 'COLD', 'SEED', 'HOME'])) + ' ' + r.i(1000, 9999)
    g.push().move(r.r(-.08, .08), y, r.r(-.08, .08)).rotY(r.r(-.03, .03))
    if (!open && r.chance(.5)) g.rotY(Math.PI)
    g.push().move(-1.45, 0, -1.05).basis([K, 0, 0], [0, K, 0], [0, 0, K])
    container(g, r, 0, t, code, 2.9 / K, open ? 1 : 0)
    g.pop()
    if (open) {
      g.hit(0, .09, 0, 2.9, .18, 2.1)
      g.hit(0, 2.12, 0, 2.9, .1, 2.1)
      for (const s of [-1, 1]) {
        g.hit(0, 1.1, s * 1.02, 2.9, 2.15, .07)
        g.hit(1.02, 1.1, s * 1.28, .86, 2.1, .42)
      }
      g.hit(-1.41, 1.1, 0, .08, 2.15, 2.1)
      g.push().move(0, .176, 0)
      goods(c)
      g.pop()
    } else {
      g.hit(0, 1.1, 0, 2.9, 2.2, 2.1)
    }
    g.pop()
    y += 2.62 * K
  }
  if (!home && r.chance(.4)) c.surf([1.8, .01, .3])
}
