// What stands in the grow bays besides the potting bench: growing drums, beans on wires, or pipes on trestles. Origin
// at the centre of the
// floor, x along the longer side; x0..x1: the length left over past the bench, B: half the usable width.
import { M } from './geo.js'
import { chanceOf } from '../lib/chance.js'

// what has sown itself and can be picked
const seeded = (c, n, p, L, max) => {
  c.wilds ??= 0
  const h = chanceOf('crop', c.seed, n)
  if (c.wilds < max && h < .5) {
    c.wilds++
    c.use('plot', p, { wild: L[h * 2 * L.length | 0] })
  }
}

const { PANEL, STEEL, RUBBER, LAMP, CERAMIC, TIMBER, DIRT, LEAF } = M
const DARK = [.7, .7, .72]
const BONE = [1.15, 1.1, .95]
const N = { rust: 0, grow: 0 }

const rows = (B, gap) => {
  const n = Math.max(1, Math.floor((B * 2 + .2) / gap))
  return Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * gap)
}

// plants all the way round, every one of them reaching for the lamp in the middle
function drum(k, L) {
  const { c, g, r } = k
  const R = 1.2
  const Y = 1.5
  const a = L / 2
  const s = c.lampState(.9)
  const turn = r.r(0, .6)
  const ring = (x, q, t) =>
    g.tube(Array.from({ length: 37 }, (_, i) => [x, Y + Math.cos(i / 36 * 6.2832) * q, Math.sin(i / 36 * 6.2832) * q]),
      t, 6)
  g.solid = false
  c.turning([0, Y, 0], () => {
    g.set(PANEL, BONE, { rust: .45, grow: .2 })
    for (const x of [-a, 0, a]) ring(x, R, .045)
    g.set(STEEL, DARK, { rust: .5 })
    for (const x of [-a, a]) {
      ring(x, R - .1, .016)
      for (let i = 0; i < 3; i++) {
        const t = turn + i * 2.0944
        g.cyl([x, Y, 0], [x, Y + Math.cos(t) * R, Math.sin(t) * R], .018, .018, 7)
      }
      g.cyl([x - .05, Y, 0], [x + .05, Y, 0], .09, .09, 14)
    }
    for (let i = 0; i < 12; i++) { // trays, and what grows in them
      g.push().move(0, Y, 0).rotX(turn + i * .5236)
      g.set(PANEL, [1.05, 1.03, .95], { rust: .3, grow: .3 }).slab(-a, -R, -.2, a, -R + .015, .2, .004).slab(-a, -R,
        -.2, a, -R + .1, -.185, .003).slab(-a, -R, .185, a, -R + .1, .2, .003)
      g.set(DIRT, [.7, .62, .52], { rust: 0, grow: 1 }).slab(-a + .02, -R + .015, -.18, a - .02, -R + .075, .18, .01)
      const kind = r.pick(['broad', 'blade', 'broad', 'fern'])
      for (let x = -a + .22; x < a - .1; x += .42) {
        const gone = r.f() < .16
        const z = r.r(-.08, .08)
        const h = r.r(.24, .46)
        if (!gone) c.plant([x + r.r(-.08, .08), -R + .07, z], h, kind)
      }
      g.pop()
    }
  })
  g.set(LAMP, s ? [1, .93, .78] : [.1, .095, .085], { ex: s }).cyl([-a + .12, Y, 0], [a - .12, Y, 0], .035, .035, 14)
  if (s) {
    for (const x of [-a * .5, a * .5]) c.lamp([x, Y, 0], [2.6, 2.3, 1.75], s, 6.5)
  }
  g.set(STEEL, [.55, .75, .68], { rust: .5 })
  for (const x of [-a, a]) {
    g.slab(x - .09, 0, -.95, x + .09, .09, .95, .01)
    for (const z of [-.72, .72]) { g.slab(x - .07, .09, z - .06, x + .07, .42, z + .06, .01) }
  }
  g.set(RUBBER, [1, 1, 1])
  for (const x of [-a, a]) {
    for (const z of [-.72, .72]) g.cyl([x - .045, .47, z], [x + .045, .47, z], .085, .085, 16)
  }
  g.set(PANEL, [.95, .4, .14], { rust: .4 }).slab(-a - .16, .09, .82, -a + .2, .4, 1.1, .02)
  g.set(STEEL, DARK, { rust: .4 }).cyl([-a - .1, .47, .72], [-a - .1, .47, .96], .03, .03, 10)
  g.set(CERAMIC, [.35, .55, .75], { rust: 0, grow: .3 }).slab(-a + .3, 0, -.5, a - .3, .16, .5, .03)
  g.solid = true
  g.hit(0, 1.35, 0, L + .3, 2.7, 2.1)
  for (const q of [-1, 1]) {
    c.use('look', [0, 1.4, q * 1.15], { what: c.live ? 'drumon' : 'drum', label: 'A growing drum' })
  }
}

function climber(k, x, top, z, l) { // up its wire and over the top
  const { g, r } = k
  const t = r.pick([[.3, .62, .2], [.36, .66, .18], [.42, .6, .2]])
  const P = []
  const n = 9
  const h = .3
  const a0 = r.r(0, 6.28)
  l = Math.max(l, 1.3)
  for (let i = 0; i <= n; i++) {
    const a = a0 + i * 1.3
    P.push([x + Math.cos(a) * .022, h + (top - h) * i / n, z + Math.sin(a) * .022])
  }
  P.push([x + r.r(-.12, .12), top + .05, z * .4], [x + r.r(-.2, .2), top - .2, z * -.6])
  g.set(M.BARK, [.8, 1.1, .5], { rust: 0, grow: .2 }).tube(P, q => .009 * (1.3 - q), 4)
  for (let y = h + .1; y < top + .02; y += .085) {
    const a = a0 + y * 21
    const q = r.r(.15, .28) * (1.15 - y / top * .35)
    g.set(LEAF, t.map(v => v * r.r(.75, 1.25)), { rust: r.f() < .12 ? 1 : 0 })
    g.leaf([x, y, z], [Math.cos(a), r.r(.1, .7), Math.sin(a)], q, q * .8, 1.5, 3, .5)
  }
}

function bed(k, x0, x1) { // beans on wires, long past the top of them
  const { c, g, r, H } = k
  const m = (x0 + x1) / 2
  const w = .4
  const top = Math.min(2.15, H - .7)
  const s = c.lampState(.75)
  g.set(TIMBER, [1.15, .92, .7], { rust: 0, grow: .4 })
  for (const y of [0, .17]) {
    g.slab(x0, y, -w, x1, y + .16, -w + .04, .008).slab(x0, y, w - .04, x1, y + .16, w, .008)
    for (const x of [x0, x1 - .04]) g.slab(x, y, -w + .04, x + .04, y + .16, w - .04, .008)
  }
  g.hit(m, .17, 0, x1 - x0, .34, w * 2)
  g.solid = false
  g.set(DIRT, [.75, .66, .55], { rust: 0, grow: 1 }).slab(x0 + .03, .05, -w + .03, x1 - .03, .29, w - .03, .02)
  g.set(STEEL, [.9, .88, .82], { rust: .6 })
  const n = Math.max(2, Math.round((x1 - x0) / 1.6) + 1)
  for (let i = 0; i < n; i++) {
    const x = x0 + .06 + (x1 - x0 - .12) * i / (n - 1)
    g.cyl([x, .1, 0], [x, top + .06, 0], .017, .017, 8).cyl([x, top, -.24], [x, top, .24], .012, .012, 6)
  }
  for (const z of [-.22, .22]) {
    g.cyl([x0 + .06, top, z], [x1 - .06, top, z], .004, .004, 4, false)
  }
  g.hit(m, 1.2, 0, x1 - x0, 1.8, .3)
  for (let x = x0 + .25; x < x1 - .15; x += .3) {
    const z = r.chance(.5) ? .22 : -.22
    const l = r.r(1, top - .3)
    const low = r.chance(.45)
    g.set(STEEL, [1, 1, .95], { rust: .3 }).cyl([x, .28, z], [x, top, z], .003, .003, 4, false)
    climber(k, x, top, z, l)
    if (low) c.plant([x, .28, -z * .7], r.r(.2, .42), r.pick(['broad', 'blade', 'fern']))
    if (r.chance(.3)) {
      g.set(CERAMIC, r.pick([[.95, .16, .06], [1, .42, .08], [.4, .62, .15]]), { ...N, ex: 2 })
      const y = r.r(.8, top - .25)
      for (let i = 0; i < 3; i++) {
        g.blob(x + r.r(-.06, .06), y - i * .07, z + r.r(-.05, .05), .027, .028, .027, 9, .04)
      }
    }
  }
  const y = top + .28
  g.set(STEEL, DARK, { rust: .5 }).slab(x0 + .3, y, -.09, x1 - .3, y + .06, .09, .01)
  for (const x of [x0 + .5, x1 - .5]) {
    g.cyl([x, y + .06, 0], [x, H, 0], .005, .005, 5, false)
  }
  g.set(LAMP, s ? [1, .42, .8] : [.08, .07, .07], { ex: s })
  for (const z of [-.05, .05]) {
    g.cyl([x0 + .36, y - .012, z], [x1 - .36, y - .012, z], .016, .016, 8)
  }
  if (s) {
    for (const x of [m - (x1 - x0) / 4, m + (x1 - x0) / 4]) {
      c.lamp([x, y - .1, 0], [1.9, .85, 1.5], s, 5.5)
    }
  }
  g.solid = true
  for (const x of [x0 + .45, m, x1 - .45]) {
    for (const q of [-1, 1]) {
      seeded(c, Math.round(x * 40) + q, [x, .3, q * .3], ['tomato', 'bean', 'radish'], 4)
    }
  }
  for (const q of [-1, 1]) {
    c.use('look', [m, 1.15, q * .3], { what: 'beans', label: 'Climbing beans' })
  }
  g.push().move(x0 - .012, .23, 0).rotY(-Math.PI / 2)
  g.set(CERAMIC, [1.1, 1.05, .9], { ...N, ex: 2 }).slab(-.09, -.05, 0, .09, .05, .012, .004)
  g.pop()
}

// white pipes with a hole for every plant, water running down through all of them
function trestle(k, x0, x1) {
  const { c, g, r, H } = k
  const m = (x0 + x1) / 2
  const s = c.lampState(.8)
  const P = []
  g.solid = false
  g.set(STEEL, [.5, .7, .62], { rust: .55 })
  const n = Math.max(2, Math.round((x1 - x0) / 2) + 1)
  for (let i = 0; i < n; i++) {
    const x = x0 + .1 + (x1 - x0 - .2) * i / (n - 1)
    for (const q of [-1, 1]) g.cyl([x, 0, q * .72], [x, 1.95, q * .1], .022, .022, 8)
    g.cyl([x, .55, -.5], [x, .55, .5], .014, .014, 7)
  }
  for (const q of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const y = .5 + i * .42
      const z = q * (.72 - y * .318 + .07)
      P.push([y, z])
      g.set(CERAMIC, [1.05, 1.05, 1], { rust: 0, grow: .35, ex: 2 }).cyl([x0, y, z], [x1, y, z], .055, .055, 14)
      g.set(CERAMIC, [.3, .32, .34], { rust: 0, grow: 0 })
      for (const x of [x0, x1]) g.cyl([x - .02, y, z], [x + .02, y, z], .064, .064, 14)
      if (i < 3) {
        const X = i & 1 ? x0 + .1 : x1 - .1
        g.set(RUBBER, [.9, .9, .9], N).cyl([X, y, z], [X, y + .42, z - q * .134], .014, .014, 7, false)
      }
      for (let x = x0 + .22; x < x1 - .1; x += .32) {
        const gone = r.f() < .22
        const h = r.r(.15, .3)
        const kd = r.pick(['broad', 'broad', 'blade'])
        g.set(RUBBER, [.5, .5, .5], N).cyl([x, y + .045, z], [x, y + .062, z], .03, .034, 10)
        if (!gone) {
          c.plant([x, y + .055, z], h, kd)
        } else if (i === 1 || i === 2) {
          seeded(c, Math.round(x * 50) + i * 7 + (q > 0 ? 3 : 0), [x, y + .06, z + q * .02], ['strawberry',
            'strawberry', 'radish'], 4)
        }
      }
    }
  }
  g.set(PANEL, [.42, .6, .75], { rust: .35, grow: .5 }).slab(x0 + .1, .02, -.42, x1 - .1, .3, .42, .03)
  g.set(M.WATER ?? CERAMIC, [.1, .2, .16], N).slab(x0 + .16, .3, -.36, x1 - .16, .304, .36, .001)
  const y = Math.min(2.5, H - .4)
  g.set(STEEL, DARK, { rust: .5 })
  for (const x of [x0 + .5, x1 - .5]) g.cyl([x, y, 0], [x, H, 0], .005, .005, 5, false)
  g.set(PANEL, [.9, .92, .85], { rust: .3 }).slab(x0 + .3, y, -.16, x1 - .3, y + .05, .16, .012)
  g.set(LAMP, s ? [.85, .95, 1] : [.09, .1, .1], { ex: s })
  for (const z of [-.09, .09]) {
    g.cyl([x0 + .36, y - .01, z], [x1 - .36, y - .01, z], .017, .017, 8)
  }
  if (s) {
    for (const x of [m - (x1 - x0) / 4, m + (x1 - x0) / 4]) {
      c.lamp([x, y - .1, 0], [1.5, 1.7, 1.75], s, 6)
    }
  }
  g.solid = true
  g.hit(m, .5, 0, x1 - x0, 1, 1.5)
  g.hit(m, 1.45, 0, x1 - x0, 1, .8)
  for (const q of [-1, 1]) {
    c.use('look', [m, 1, q * .6], { what: 'lettuce', label: 'Lettuce in pipes' })
  }
}

export function farm(k, x0, x1, B) {
  const { g, r } = k
  const roll = r.i(0, 2)
  const kind = k.farm ?? roll
  const at = (z, f) => {
    g.push().move(0, 0, z)
    f()
    g.pop()
  }
  if (kind === 0) {
    for (const z of rows(B, 3.5)) {
      at(z, () => {
        const L = Math.min(3.4, x1 - x0 - .4)
        g.move((x0 + x1) / 2, 0, 0)
        drum(k, L)
      })
    }
  } else if (kind === 1) {
    for (const z of rows(B, 1.9)) at(z, () => bed(k, x0, x1))
  } else {
    for (const z of rows(B, 2.6)) at(z, () => trestle(k, x0, x1))
  }
}
