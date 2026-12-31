// The middle of the technical rooms: what the pipes along the walls lead to. Same frame as middle.js: origin at the
// centre of the floor, x along the
// longer side, A and B half the usable length and width. Everything stands on a painted plinth inside a yellow line,
// the way yards do it.
import { made } from './made.js'
import { M, curve } from './geo.js'
import { text } from './signs.js'
import { front } from './mainframe.js'
import { PROPS, valve, gauge, pipe, screen, keys, lights } from './props.js'

const { PANEL, STEEL, RUBBER, CERAMIC, GLOW, PAPER } = M
const DARK = [.7, .7, .72]
const YEL = [1.15, .75, .12]
const OLD = { rust: .55, grow: .18 }
const OK = { rust: .3, grow: .2 }
const PAINT = [[.26, .42, .34], [.24, .36, .5], [.5, .17, .11], [.56, .5, .4], [.62, .44, .16]]
const COPPER = [2.4, 1.25, .75]

const plinth = (g, a, b, h = .16) => { // a kerb, and the line you were meant to stay behind
  g.set(PANEL, [.55, .54, .5], OLD).slab(-a, 0, -b, a, h, b, .03)
  const o = g.solid
  g.solid = false
  g.set(PANEL, YEL, { rust: .7, grow: .5 })
  const p = a + .42
  const q = b + .42
  const w = .07
  for (const s of [-1, 1]) {
    g.slab(-p, 0, s * q - w / 2, p, .006, s * q + w / 2, 0).slab(s * p - w / 2, 0, -q, s * p + w / 2, .006, q, 0)
  }
  g.solid = o
}

const bolts = (g, x, R, y, z, n = 8) => {
  g.set(STEEL, [1.1, 1, .9], OLD)
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.2832
    g.cyl([x, y + Math.sin(a) * R, z + Math.cos(a) * R], [x + .03, y + Math.sin(a) * R, z + Math.cos(a) * R], .018,
      .018, 6)
  }
}

const UTIL = {
  pumps(k, A) { // motor, coupling, pump: two or three alike, side by side, one of them opened up
    const { c, g, r, H } = k
    const n = A > 3 ? 3 : 2
    const t = r.pick(PAINT)
    const S = g.low ? 16 : 26
    const a = n * .62
    plinth(g, a, .95)
    const open = r.i(0, n * 2)
    for (let i = 0; i < n; i++) {
      g.push().move((i - (n - 1) / 2) * 1.2, .16, 0).rotY(-Math.PI / 2)
      const y = .42
      g.set(STEEL, DARK, OLD).slab(-.85, 0, -.26, .8, .08, .26, .015)
      g.set(PANEL, t, OK).cyl([-.75, y, 0], [-.12, y, 0], .23, .23, S)
      g.set(PANEL, t.map(v => v * .8), OK).cyl([-.84, y, 0], [-.75, y, 0], .17, .24, S)
      if (!g.low) {
        for (let q = 0; q < 14; q++) {
          const w = q * .4488
          if (Math.sin(w) < -.7) continue
          g.slab(-.7, y + Math.sin(w) * .225, Math.cos(w) * .225 - .006, -.18,
            y + Math.sin(w) * .225 + .045 * Math.sign(Math.sin(w) + .001), Math.cos(w) * .225 + .006, .002)
        }
      }
      g.slab(-.6, .08, -.2, -.25, .25, .2, .01).slab(-.52, y + .2, -.09, -.3, y + .34, .09, .012)
      g.set(STEEL, [1.5, 1.5, 1.45], OK).cyl([-.12, y, 0], [.2, y, 0], .035, .035, 10)
      if (i !== open) {
        g.set(PANEL, YEL, { rust: .5 }).slab(-.08, y - .12, -.13, .14, y + .13, .13, .03)
      }
      g.set(PANEL, t, OK).cyl([.24, y, 0], [.46, y, 0], .3, .3, S).slab(.28, .08, -.16, .42, .2, .16, .01).cyl([.46, y,
        0], [.62, y, 0], .11, .11, 14).cyl([.35, y + .2, .19], [.35, y + .52, .19], .085, .085, 14)
      bolts(g, .455, .255, y, 0)
      g.set(STEEL, [1.1, 1, .9], OLD).cyl([.6, y, 0], [.64, y, 0], .16, .16, 16).cyl([.35, y + .5, .19], [.35, y + .54,
        .19], .135, .135, 16)
      pipe(c, [[.35, y + .54, .19], [.35, H - .18, .19]], .075, r.pick([DARK, COPPER, t]))
      pipe(c, [[.64, y, 0], [.82, y, 0], [.82, -.1, 0]], .09, DARK)
      g.push().move(.35, 1.25, .19 + .16)
      valve(c, 0, 0, 0, .1)
      g.pop()
      gauge(c, .35, y + .8, .3)
      g.pop()
    }
    g.hit(0, .5, 0, a * 2, 1, 1.9)
  },
  boiler(k, A) { // a riveted drum with a round door, and the fire long out. Or nearly
    const { c, g, r, H } = k
    const L = Math.min(1.7, A + .1)
    const R = .72
    const y = 1.05
    const t = r.pick(PAINT)
    const S = g.low ? 22 : 34
    const on = c.lampState(.45)
    plinth(g, L + .15, .85)
    g.set(STEEL, DARK, OLD)
    for (const x of [-L * .6, L * .55]) g.slab(x - .12, .16, -.6, x + .12, y - .3, .6, .03)
    g.set(PANEL, t, { rust: .6, grow: .3 }).cyl([-L, y, 0], [L - .15, y, 0], R, R, S)
    g.set(STEEL, [1.1, 1.05, 1], OLD)
    for (const x of [-L, -L * .35, L * .3, L - .2]) {
      g.cyl([x, y, 0], [x + .06, y, 0], R + .025, R + .025, S)
    }
    g.set(PANEL, [.16, .16, .17], OK).cyl([L - .15, y, 0], [L - .06, y, 0], R * .93, R * .9, S)
    g.push().move(L - .06, y, 0).rotY(Math.PI / 2)
    g.set(STEEL, [.8, .78, .75], OLD).cyl([0, -.1, 0], [0, -.1, .07], .33, .31, 26)
    g.set(GLOW, on ? [1, .3, .06] : [.05, .03, .02], { ex: on, grow: 0 }).cyl([0, -.1, .07], [0, -.1, .078], .11, .11,
      18)
    g.set(STEEL, [1.2, 1.1, 1], OLD).cyl([0, -.1, .066], [0, -.1, .085], .135, .125, 18, false)
    valve(c, .23, -.3, .13, .07)
    gauge(c, -.25, .4, .06)
    gauge(c, 0, .47, .06)
    gauge(c, .25, .4, .06)
    if (on) c.lamp([0, -.1, .4], [1.6, .5, .12], on, 5)
    c.use('look', [0, .1, .25], { what: 'boiler', label: 'A boiler' })
    g.pop()
    pipe(c, [[-L * .5, y + R - .05, 0], [-L * .5, H - .1, 0]], .16, [.5, .5, .52])
    pipe(c, [[.1, y + R - .05, .15], [.1, y + R + .35, .15], [L * .6, y + R + .35, .15], [L * .6, H - .1, .15]], .05,
      COPPER)
    g.push().move(.1, y + R + .2, .2)
    valve(c, 0, 0, .1, .1)
    g.pop()
    g.hit(-.05, 1, 0, L * 2 + .1, 2, R * 2 + .1)
  },
  transformer(k, A) { // cooling ribs, three white horns, and a rail to keep the children off
    const { c, g, r, H } = k
    const a = Math.min(.95, A * .55)
    const t = r.pick(PAINT)
    const on = c.lampState(.6)
    plinth(g, a + .5, 1)
    g.set(PANEL, t, { rust: .45 }).slab(-a, .16, -.4, a, 1.45, .4, .03).slab(-a - .05, 1.45, -.46, a + .05, 1.52, .46,
      .012)
    const n = g.low ? 9 : 14
    for (let i = 0; i < n; i++) {
      const x = -a + .08 + i * (2 * a - .16) / (n - 1)
      for (const s of [-1, 1]) {
        g.slab(x - .012, .3, s > 0 ? .4 : -.6, x + .012, 1.34, s > 0 ? .6 : -.4, .004)
      }
    }
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * a * .62
      const p = [[.06, 0]]
      for (let q = 0; q < 5; q++) {
        const e = .118 - q * .009
        const h = .045 + q * .07
        p.push([.052, h], [e * .8, h + .004], [e, h - .012], [e + .003, h - .004], [e * .82, h + .018], [.056,
          h + .034], [.048, h + .046])
      }
      g.set(CERAMIC, [.62, .3, .16], { rust: 0, grow: .2, ex: 2 }).lathe(x, 1.52, 0, [...p, [0, .42]], 18)
      g.set(STEEL, COPPER, OK).cyl([x, 1.92, 0], [x, 2.02, 0], .022, .022, 8).tube(
        curve([[x, 2, 0], [x + .04, 2.25, .1], [x * .4, H - .5, .05], [x * .4, H, 0]], 12),
        .018,
        6
      )
    }
    g.push().move(0, 0, .6)
    g.set(PANEL, [.75, .74, .66], OK).slab(-.24, .7, 0, .24, 1.28, .09, .012)
    gauge(c, -.1, 1.12, .12)
    gauge(c, .1, 1.12, .12)
    lights(c, 0, .88, .1, 4, 2, .07, .06)
    g.pop()
    g.set(PANEL, YEL, { rust: .5 })
    const p = a + .42
    const q = .92
    for (const x of [-p, p]) {
      for (const z of [-q, q]) g.cyl([x, .16, z], [x, 1.1, z], .022, .022, 8)
    }
    for (const y of [.62, 1.08]) {
      for (const s of [-1, 1]) {
        g.cyl([-p, y, s * q], [p, y, s * q], .018, .018, 7)
        g.cyl([s * p, y, -q], [s * p, y, q], .018, .018, 7)
      }
    }
    if (on) c.lamp([0, 1.3, .9], [.5, .7, .4], on, 3)
    g.hit(0, .8, 0, p * 2 + .05, 1.6, q * 2 + .05)
    c.use('look', [0, 1.1, q], { what: 'hum', label: 'A transformer' })
    c.hold?.('volts', 0, .8, 0, a * 2, 1.3, .8)
  },
  blower(k, A) { // a snail as tall as a man, breathing for the deck above
    const { c, g, r, H } = k
    const t = r.pick(PAINT)
    const S = g.low ? 24 : 40
    const R = .78
    const y = 1.05
    plinth(g, 1.25, .85)
    g.set(PANEL, t, { rust: .55 }).cyl([0, y, -.32], [0, y, .32], R, R, S).slab(-R, y, -.32, -R + .62, H, .32, .02)
      .slab(-.5, .16, -.36, .5, .5, .36, .02)
    g.set(STEEL, [1.1, 1.05, 1], OLD)
    for (const z of [-.33, .3]) g.cyl([0, y, z], [0, y, z + .03], R + .03, R + .03, S)
    for (const h of [1.7, 2.5]) {
      if (h < H - .1) g.slab(-R - .03, h, -.35, -R + .65, h + .05, .35, .006)
    }
    g.set(PANEL, [.05, .05, .055], OK).cyl([0, y, .33], [0, y, .336], .42, .42, 28)
    g.set(STEEL, [1, .95, .9], OLD)
    g.push().move(0, y, .35)
    for (let i = 0; i < 9; i++) {
      g.push().rotZ(i * .698).slab(.07, -.05, -.004, .4, .05, .004, .002)
      g.pop()
    }
    g.cyl([0, 0, -.02], [0, 0, .05], .08, .06, 16)
    for (const q of [.16, .29, .42]) {
      g.tube(Array.from({ length: 25 }, (_, i) => [Math.cos(i * .2618) * q, Math.sin(i * .2618) * q, .06]), .007, 5)
    }
    for (let i = 0; i < 4; i++) {
      const w = i * .7854
      g.cyl([-Math.cos(w) * .43, -Math.sin(w) * .43, .06], [Math.cos(w) * .43, Math.sin(w) * .43, .06], .006, .006, 5)
    }
    g.pop()
    g.set(PANEL, t.map(v => v * .75), OK).cyl([.5, .5, 0], [1.05, .5, 0], .2, .2, 20).slab(.55, .16, -.18, 1, .36, .18,
      .01)
    g.set(PANEL, YEL, { rust: .5 }).slab(.36, .32, -.42, .5, .68, .42, .02)
    gauge(c, .45, 1.6, .36)
    g.hit(-.05, 1, 0, 2.1, 2, 1)
    c.use('look', [0, y, .5], { what: 'blower', label: 'A blower' })
  }
}

export function utility(...a) {
  return made('iron', utility_, a)
}

function utility_(k, A, B) {
  const { c, r } = k
  const was = k.g.solid
  UTIL[r.weighted({ pumps: 3, boiler: 2, transformer: 2, blower: 2 })](k, A, B)
  k.g.solid = was
}

// A double row of tape cabinets with the operator's desk at the end, and a floor plate left up beside it.
export function server(...a) {
  return made('iron', server_, a)
}

function server_(k, A) {
  const { c, g, r } = k
  const n = Math.max(2, Math.floor((A * 2 - .9) / .74))
  const w = .74
  const x0 = -A + .1
  const t = r.pick([[.8, .78, .68], [.42, .5, .5], [.75, .74, .72]])
  const hue = r.pick([[.2, .36, .5], [.6, .22, .1], [.25, .42, .32]])
  const was = g.solid
  let turned = 0
  g.solid = false
  for (const s of [1, -1]) {
    for (let i = 0; i < n; i++) {
      const x = x0 + (i + .5) * w
      g.push().move(s * x + (s < 0 ? (x0 + x0 + n * w) : 0), 0, 0)
      if (s < 0) g.rotY(Math.PI)
      g.set(PANEL, t, { rust: .25, grow: .3 }).slab(-w / 2 + .006, 0, .01, w / 2 - .006, 1.95, .52, .014)
      g.set(PANEL, hue, OK).slab(-w / 2 + .006, 1.78, .515, w / 2 - .006, 1.93, .535, .006)
      g.set(PANEL, [.1, .1, .11], OK).slab(-w / 2 + .05, .92, .515, w / 2 - .05, 1.72, .53, .006)
      const on = c.lampState(.6)
      const tape = r.chance(.45)
      const spin = tape && on && turned < 2
      if (spin) turned++
      g.push().move(0, .33, .524).basis([.6, 0, 0], [0, .6, 0], [0, 0, .6])
      front(c, i, s, 9, { live: on, tape, body: t, spin })
      g.pop()
      g.set(PANEL, t.map(v => v * .8), OK).slab(-w / 2 + .05, .12, .515, w / 2 - .05, .84, .53, .006)
      if (i % 2) {
        for (let j = 0; j < 6; j++) {
          g.set(PANEL, t.map(v => v * .35), OK).slab(-.22, .2 + j * .05, .529, .22, .222 + j * .05, .533, .001)
        }
      }
      if (r.chance(.1)) { g.set(PAPER, [1, .97, .85], { rust: 0, ex: 99 }).slab(-.2, .6, .53, .02, .78, .534, 0) }
      g.pop()
    }
  }
  g.solid = was
  const m = x0 + n * w / 2
  g.hit(m, .98, 0, n * w, 1.96, 1.06)
  const d = x0 + n * w
  g.push().move(d + .55, 0, 0).rotY(Math.PI / 2)
  g.set(CERAMIC, [.62, .6, .54], { rust: .2, grow: .1, ex: 4 }).slab(-.75, .705, -.3, .75, .74, .32, .01)
  g.set(CERAMIC, t.map(v => v * .7), { rust: .3, grow: .12, ex: 4 }).slab(-.74, .02, -.28, -.71, .705, .28, .004).slab(
    -.71,
    .25,
    -.27,
    .3,
    .705,
    -.255,
    .002
  ).slab(.3, .06, -.28, .72, .705, .27, .006)
  g.set(CERAMIC, [.08, .08, .08], { rust: 0, grow: 0, ex: 2 }).slab(.33, 0, -.25, .69, .06, .24, 0).slab(-.74, 0, -.28,
    -.71, .02, .28, 0)
  for (let i = 0; i < 3; i++) {
    const y = .08 + i * .205
    g.set(CERAMIC, t.map(v => v * .85), { rust: .3, grow: .1, ex: 4 }).slab(.315, y, .27, .705, y + .195, .288, .005)
    g.set(STEEL, [1.4, 1.4, 1.4], { rust: .3 }).slab(.44, y + .13, .288, .58, y + .142, .305, .003)
  }
  PROPS.chair(c, -.24 + r.r(-.08, .08), .78)
  screen(c, -.3, 1.02, .02, .42, .32, c.lampState(.7), -.08)
  keys(c, -.3, .745, .17, .42, .15, 4)
  g.set(PAPER, [.9, 1, .88], { rust: 0, grow: 0, ex: 99 })
  for (let i = 0; i < 5; i++) {
    g.push().move(.32 + r.r(-.01, .01), .748 + i * .003, .05).rotY(r.r(-.04, .04)).box(0, 0, 0, .34, .003, .26, 0).pop()
  }
  g.hit(0, .5, 0, 1.5, 1, .62)
  c.surf([.55, .76, -.1])
  c.use('terminal', [-.3, 1.0, .2])
  g.pop()
}

const OLIVE = [.3, .36, .2]
const BRASS = [2.1, 1.45, .55]
const clean = { rust: 0, grow: 0 }

// The armourer's bench: a gun taken apart in the order it goes back together, boxes counted into rows, and the book
// everybody signed.
export function armory(k, A) {
  const { c, g, r } = k
  const a = Math.min(A, 1.35)
  const T = .905
  const S = g.low ? 12 : 20
  g.set(M.TIMBER, [1.1, .85, .6], { rust: .1, grow: .2 }).slab(-a, .84, -.5, a, .9, .5, .012)
  g.set(PANEL, OLIVE, OK).slab(-a + .08, .06, -.42, a - .08, .84, .36, .012)
  g.set(CERAMIC, [.05, .05, .05], { rust: 0, grow: .1, ex: 2 }).slab(-a + .12, 0, -.38, a - .12, .06, .32, 0)
  g.set(PANEL, OLIVE.map(v => v * 1.2), OK)
  for (const y of [.06, .76]) g.slab(-a + .08, y, -.436, a - .08, y + .08, -.42, .004)
  for (let i = 0; i < 4; i++) {
    const x = -a + .08 + i * (a * 2 - .24) / 3
    g.slab(x, .14, -.436, x + .08, .76, -.42, .004)
  }
  for (let i = 0; i < 4; i++) {
    const w = (a * 2 - .2) / 4
    const x = -a + .1 + i * w
    for (const y of [.1, .46]) {
      g.set(PANEL, OLIVE.map(v => v * 1.25), OK).slab(x + .012, y, .355, x + w - .012, y + .33, .378, .008)
      g.set(STEEL, [1.2, 1.1, .9], OK).slab(x + w / 2 - .06, y + .2, .376, x + w / 2 + .06, y + .222, .4, .006)
    }
  }
  g.hit(0, .45, 0, a * 2, .9, 1)
  const was = g.solid
  g.solid = false
  g.push().move(-a * .42, T, .06).rotY(r.r(-.06, .06))
  g.set(RUBBER, [1.1, 1.9, 1.3], clean).slab(-.42, 0, -.27, .42, .006, .27, .002)
  const GUN = [.5, .5, .54]
  const q = () => r.r(-.05, .05)
  // the slide
  g.push().move(-.2, .006, -.16).rotY(q())
  g.set(STEEL, GUN, { rust: .1, grow: 0 }).slab(-.1, 0, -.014, .1, .028, .014, .004)
  for (let i = 0; i < 6; i++) {
    g.set(STEEL, [.2, .2, .2], clean).slab(-.092 + i * .007, .004, -.0148, -.089 + i * .007, .026, .0148, 0)
  }
  g.set(STEEL, [.1, .1, .1], clean).slab(.0, .0275, -.008, .05, .0286, .008, 0)
  g.pop()
  // the barrel
  g.push().move(-.2, .015, -.08).rotY(q())
  g.set(STEEL, [1, 1, 1.05], { rust: .1, grow: 0 }).cyl([-.055, 0, 0], [.055, 0, 0], .0075, .0075, S).slab(-.06, -.009,
    -.01, -.03, .011, .01, .002)
  g.pop()
  // its spring
  g.push().move(-.2, .013, -.02).rotY(q())
  g.set(STEEL, [1.6, 1.6, 1.6], clean).tube(
    Array.from({ length: g.low ? 60 : 110 },
      (_, i, n = g.low ? 60 : 110) => [-.05 + i / n * .11, Math.cos(i / n * 82) * .0055, Math.sin(i / n * 82) * .0055]),
    .001,
    4
  ).cyl([-.058, 0, 0], [-.05, 0, 0], .0075, .0075, 10)
  g.pop()
  // the frame, lying on its side
  g.push().move(-.17, .012, .13).rotY(q()).rotX(Math.PI / 2)
  g.set(PANEL, [.16, .16, .17], { rust: .1, grow: 0 }).slab(-.09, -.012, -.012, .085, .012, .012, .004)
  g.push().move(-.07, .0, 0).rotZ(.28).slab(-.022, -.012, -.013, .024, .1, .013, .006).pop()
  g.tube([[-.03, .01, 0], [-.02, .036, 0], [.012, .036, 0], [.018, .01, 0]], .003, 5)
  g.pop()
  // nine places, eight rounds
  g.push().move(.02, .006, .1).rotY(.12 + q())
  g.set(STEEL, GUN, { rust: .15, grow: 0 }).slab(-.011, 0, -.055, .011, .02, .055, .003).slab(-.014, 0, .055, .014,
    .022, .062, .002)
  g.pop()
  const brass = (x, z) => {
    g.set(STEEL, BRASS, clean).cyl([x, .006, z], [x, .025, z], .0049, .0049, 10)
    g.set(STEEL, COPPER, clean).cyl([x, .025, z], [x, .035, z], .0045, .0018, 10)
  }
  for (let i = 0; i < 9; i++) {
    if (i !== 6) brass(.09 + (i % 9) * .018, .19)
  }
  g.set(PAPER, [1, .96, .84], { ...clean, ex: 99 }).push().move(.17, .007, -.1).rotY(.3).slab(-.07, 0, -.055, .07, .002,
    .055, 0).pop()
  g.set(STEEL, [1.2, 1.2, 1.2], clean).cyl([.05, .011, 0], [.33, .011, .03], .0025, .0025, 6)
  g.set(PANEL, [.5, .16, .08], clean).cyl([.33, .011, .03], [.4, .011, .037], .008, .009, 10)
  g.set(STEEL, [1.4, .5, .2], OK).lathe(.34, .006, -.16, [[0, 0], [.036, 0], [.036, .055], [.012, .085], [.004, .15], [
    0,
    .15
  ]], S)
  g.pop()
  let x = a * .3
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4 - i % 2 * (1 + r.i(0, 1)); j++) {
      g.push().move(x + i * .2, T + j * .093, -.3).rotY(r.r(-.04, .04))
      g.set(PANEL, OLIVE.map(v => v * 1.1), OK).slab(-.085, 0, -.06, .085, .09, .06, .006)
      g.set(PANEL, YEL, { rust: .2, grow: 0 }).slab(-.0855, .03, -.0605, .0855, .042, .0605, 0)
      g.pop()
    }
  }
  g.push().move(a * .68, T, .17).rotY(-.12)
  g.set(PANEL, [.28, .09, .07], clean).slab(-.23, 0, -.155, .23, .008, .155, .003)
  for (const s of [-1, 1]) {
    g.push().rotZ(s * .05)
    g.set(PAPER, [1, .97, .86], { ...clean, ex: 99 }).slab(s > 0 ? .002 : -.22, .008, -.147, s > 0 ? .22 : -.002, .02,
      .147, .002)
    for (let i = 0; i < 9; i++) {
      if (s > 0 && i > 5) break
      const z = -.115 + i * .029
      g.set(PANEL, [.08, .1, .3], clean).slab(s > 0 ? .02 : -.2, .0202, z, (s > 0 ? .02 : -.2) + .06 + r.r(0, .035),
        .0206, z + .004, 0).slab(s > 0 ? .13 : -.08, .0202, z, (s > 0 ? .13 : -.08) + r.r(.03, .06), .0206, z + .004, 0)
    }
    g.pop()
  }
  g.set(STEEL, [.2, .25, .5], clean).cyl([.06, .027, .06], [.17, .027, .1], .005, .005, 8)
  c.use('look', [0, .05, 0], { what: 'signout', label: 'The sign-out book' })
  g.pop()
  g.solid = was
  g.push().move(a + .55, 0, -.1)
  g.set(PANEL, [.5, .14, .08], OLD).cyl([0, 0, 0], [0, .78, 0], .27, .27, S + 8)
  g.set(STEEL, DARK, OLD)
  for (const y of [.02, .26, .52, .76]) {
    g.cyl([0, y, 0], [0, y + .02, 0], .282, .282, S + 8)
  }
  g.set(M.FABRIC, [.75, .62, .4], { rust: 0, grow: .3 }).cyl([0, .77, 0], [0, .785, 0], .255, .24, S)
  g.set(STEEL, [.8, .8, .82], OLD).cyl([0, .7, -.02], [0, 1.02, .16], .075, .075, S)
  g.set(RUBBER, [.3, .3, .3], clean).cyl([0, 1.0, .149], [0, 1.026, .1636], .066, .066, S)
  text(g, 'UNLOAD', 0, .42, .2725, .055, [.62, .6, .5], { ink: 1, width: .3 })
  g.hit(0, .4, 0, .56, .8, .56)
  g.pop()
  k.pendant(k, -a * .3, 0, 2.05, [1, .8, .52], 2.2)
  c.surf([a * .22, T + .005, .26])
  c.surf([a * .22, T + .005, .05])
}

// What goes around a turbine: a kerb and a line, and the telegraph the bridge gave its orders by.
export function engineroom(k, L, R, lead) {
  const { c, g, r } = k
  const b = R * .8 + .2
  plinth(g, L / 2 + .1, b, .07)
  if (!lead) return
  const S = g.low ? 20 : 32
  const y = 1.16
  const on = c.lampState(.6)
  const names = ['FULL', 'HALF', 'SLOW', 'STOP', 'SLOW', 'HALF', 'FULL']
  g.push().move(L / 2 + 1.05, 0, 0).rotY(Math.PI / 2)
  g.set(STEEL, BRASS, { rust: .25, grow: .3 }).lathe(0, 0, 0, [[0, 0], [.2, 0], [.2, .03], [.13, .07], [.06, .14], [.05,
    .5], [.058, .52], [.05, .54], [.05, .86], [.09, .93], [0, .93]], S)
  g.cyl([0, y, -.1], [0, y, .1], .25, .25, S)
  for (const s of [.1, -.112]) g.cyl([0, y, s], [0, y, s + .012], .262, .262, S)
  g.set(CERAMIC, [.62, .59, .48], { ...clean, ex: 2 }).cyl([0, y, .112], [0, y, .114], .225, .225, S)
  const was = g.solid
  g.solid = false
  for (let i = 0; i < 7; i++) {
    const w = (i - 3) * .62
    const m = w + .31
    g.push().move(0, y, .1145).rotZ(-w)
    text(g, names[i], 0, .165, .0006, .034, [.62, .59, .48], { ink: 1, width: .11 })
    g.pop()
    if (i < 6) {
      g.push().move(0, y, .1145).rotZ(-m)
      g.set(PANEL, [.1, .1, .1], clean).slab(-.002, .07, 0, .002, .222, .001, 0)
      g.pop()
    }
  }
  g.set(PANEL, [.1, .1, .1], clean)
  for (const [t, s] of [['ASTERN', -1], ['AHEAD', 1]]) {
    text(g, t, s * .075, y - .115, .1152, .026, [.62, .59, .48], { ink: 1, width: .13 })
  }
  const at = 2 * .62 + .62
  g.push().move(0, y, .118).rotZ(-at)
  g.set(PANEL, [.75, .1, .06], clean).slab(-.007, -.05, 0, .007, .2, .004, .002)
  g.pop()
  g.set(STEEL, BRASS, OK).cyl([0, y, .114], [0, y, .135], .022, .018, 14)
  g.push().move(0, y, 0).rotZ(-at)
  for (const s of [-.135, .135]) g.cyl([0, 0, s], [0, .3, s], .011, .009, 8)
  g.set(M.TIMBER, [.9, .45, .25], clean).cyl([0, .3, -.15], [0, .3, .15], .017, .017, 12)
  g.pop()
  g.solid = was
  if (on) c.lamp([0, y + .55, .7], [.22, .16, .09], on, 3)
  g.hit(0, .6, 0, .5, 1.2, .4)
  c.use('look', [0, y, .15], { what: 'telegraph', label: 'The telegraph', f: [0, 0, -1] })
  g.pop()
}
