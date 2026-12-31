// Places for waiting: the tram platform and the telephone exchange. Own random stream, given in as r.
import { M, curve } from './geo.js'
import { PROPS, cable } from './props.js'
import { shell, suitcase } from './seats.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const { PANEL, STEEL, RUBBER, CERAMIC, LAMP, GLOW, TIMBER, PAPER } = M
const NEAT = { rust: .15, grow: .2 }
const O = { rust: .45, grow: .22 }
const DARK = [.7, .7, .72]
const INK = [.015, .017, .015]

const CASES = [[.42, .24, .13], [.2, .28, .24], [.5, .42, .24], [.16, .18, .3], [.45, .14, .12]]

// z0: the platform edge. A clear lane is left along the wall, along the edge and in front of the tram
export function platform({ c, g, r, H, on, lines, col, clean }, W, z0) {
  const z = z0 * .55
  const mid = W / 2
  g.solid = true
  for (const x of [mid - 4.6]) { // seats back to back
    g.set(STEEL, DARK, O).slab(x - 1.35, .3, z - .04, x + 1.35, .36, z + .04, .01)
    for (const q of [-1, 0, 1]) {
      g.slab(x + q * 1.1 - .035, 0, z - .035, x + q * 1.1 + .035, .32, z + .035, .008).slab(x + q * 1.1 - .04, 0,
        z - .3, x + q * 1.1 + .04, .035, z + .3, .008)
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        if (r.chance(.08)) continue
        g.push().move(x - 1.02 + i * .68, .4, z + s * .29).rotY(s > 0 ? 0 : Math.PI)
        g.solid = false
        shell(g, i === 2 && s > 0 ? [.55, .2, .1] : [.9, .46, .14])
        g.solid = true
        g.pop()
      }
    }
    g.hit(x, .22, z, 2.8, .44, 1.05)
    g.hit(x, .65, z, 2.8, .5, .3)
    c.surf([x - .34, .445, z + .3])
    c.use('seat', [x + .34, .6, z + .3], { what: 'platform', f: [0, 0, 1] })
  }
  { // departures, hung where the whole platform can read them
    const y = Math.min(H - .9, 2.4)
    const h = .78
    const w = 3.5
    g.solid = false
    g.set(STEEL, DARK, O)
    for (const x of [-1.3, 1.3]) {
      g.cyl([mid + x, y + h / 2, z], [mid + x, H, z], .018, .018, 7)
    }
    g.set(PANEL, [.12, .13, .13], NEAT).slab(mid - w / 2, y - h / 2, z - .09, mid + w / 2, y + h / 2, z + .09, .02)
    for (const s of [0, Math.PI]) {
      g.push().move(mid, 0, z).rotY(s)
      text(g, 'DEPARTURES', -w / 2 + .1 + 10 * .026, y + .3, .094, .1, INK, { lamp: 1, ink: on ? 2 : 0, pad: 0 })
      lines.forEach(([a, b], i) => {
        const q = y + .16 - i * .135
        text(g, a, -w / 2 + .1 + a.length * .0247, q, .094, .095, INK, { lamp: 1, ink: on ? 2 : 0, pad: 0 })
        text(g, b, w / 2 - .1 - b.length * .0247, q, .094, .095, INK, { lamp: 1, ink: on ? 2 : 0, pad: 0 })
      })
      g.pop()
    }
    if (on) c.lamp([mid, y - .7, z], [.3, .9, .5], 1, 5)
    g.solid = true
  }
  { // a kiosk: papers, tins, a shutter half down
    const x = mid + 7.3
    const t = r.pick([[.2, .42, .38], [.62, .2, .12], [.22, .3, .5]])
    g.push().move(x, 0, z).rotY(-Math.PI / 2)
    g.set(PANEL, t, O).slab(-.95, 0, -.5, .95, .98, .5, .03).slab(-.95, .98, -.5, -.87, 2.15, .5, .01).slab(.87, .98,
      -.5, .95, 2.15, .5, .01).slab(-.95, .98, -.5, .95, 2.15, -.44, .01)
    g.set(PANEL, [1.2, 1.1, .85], O).slab(-1.05, 2.15, -.6, 1.05, 2.24, .72, .02)
    g.set(TIMBER, [1.5, 1.1, .75], NEAT).slab(-1, .98, -.5, 1, 1.02, .62, .01)
    g.solid = false
    g.set(STEEL, [1, 1, 1], O)
    const down = r.r(.25, .6)
    for (let y = 2.14; y > 2.14 - down; y -= .075) {
      g.slab(-.87, y - .07, .43, .87, y, .455, .004)
    }
    for (let i = 0; i < 3; i++) {
      g.set(TIMBER, [1.2, .85, .55], NEAT).slab(-.86, 1.28 + i * .28, -.44, .86, 1.3 + i * .28, -.26, .004)
      r.apart(() => {
        if (i < 2 || !g.low) {
          for (let q = -.78; q < .8; q += .13) {
            if (r.chance(.6)) {
              g.set(r.chance(.5) ? STEEL : PAPER, r.pick([[1.3, .5, .3], [.5, .9, .9], [1.2, 1, .5], [1.4, 1.4, 1.3]]),
                { rust: .3, ex: 2 }).cyl([q, 1.3 + i * .28, -.35], [q, 1.41 + i * .28, -.35], .042, .042, 10)
            }
          }
        }
      })
    }
    for (let i = 0; i < 5; i++) {
      const n = r.i(3, 9)
      g.push().move(-.74 + i * .37, 1.02, .36).rotY(r.r(-.12, .12))
      g.set(PAPER, [1, .96, .82], { rust: 0, ex: 8 }).box(0, n * .004, 0, .25, n * .008, .34, .003)
      g.pop()
    }
    text(g, 'NEWS  TEA  TOBACCO', 0, 2.33, .7, .15, [.05, .05, .045], { lamp: 1, ink: on ? 2 : 0, width: 2 })
    g.solid = true
    g.hit(0, 1.1, 0, 2, 2.2, 1.05)
    c.surf([.2, 1.09, .5])
    c.use('look', [0, 1.3, .5], { what: 'kiosk', label: 'The kiosk' })
    if (on) c.lamp([0, 1.9, .2], [1.2, .85, .45], 1, 5)
    g.pop()
  }
  { // the kiosk's back and side are what one sees first
    const x = mid + 7.3
    g.push().move(x, 0, z).rotY(Math.PI / 2)
    g.solid = false
    const o = { rust: .25, grow: .15, ex: 4 }
    for (const q of [-.46, .46]) {
      g.set(CERAMIC, [.84, .8, .68], o).slab(q - .4, .28, .495, q + .4, 1.5, .512, .006)
      g.set(PAPER, [1, .95, .82], { rust: 0, grow: 0, ex: q < 0 ? 9 : 12 }).slab(q - .33, .37, .512, q + .33, 1.41,
        .514, 0)
    }
    g.set(CERAMIC, [.84, .8, .68], o).slab(-.96, 1.66, .49, .96, 1.9, .508, .004)
    text(g, 'NEWS  TEA  TOBACCO', 0, 1.78, .509, .13, [.84, .8, .68], { ink: 1, pad: 0 })
    for (const s of [-1, 1]) {
      g.push().rotY(s * Math.PI / 2).move(0, 0, .95)
      g.set(CERAMIC, [.84, .8, .68], o).slab(-.42, .2, -.005, .42, .86, .012, .005)
      g.slab(-.36, 1.2, -.005, .36, 2.02, .012, .005)
      g.set(PAPER, [1, .95, .82], { rust: 0, grow: 0, ex: s < 0 ? 13 : 10 }).slab(-.27, 1.26, .01, .27, 1.96, .014, 0)
      g.pop()
    }
    g.solid = true
    g.pop()
  }
  { // luggage that missed its tram
    g.push().move(mid + 3.7, 0, z + .1).rotY(r.r(-.5, .5))
    g.set(STEEL, [1.2, 1.1, .9], O).slab(-.75, .2, -.38, .75, .25, .38, .012)
    g.tube(
      curve([[-.75, .22, -.32], [-.86, .7, -.3], [-.86, 1.02, -.22], [-.86, 1.02, .22], [-.86, .7, .3], [-.75, .22,
        .32]], 14),
      .018,
      7
    )
    g.set(RUBBER)
    for (const x of [-.55, .55]) {
      for (const s of [-.33, .33]) g.cyl([x, .09, s - .022], [x, .09, s + .022], .09, .09, 14)
    }
    let y = .25
    for (let i = 0; i < 3; i++) {
      const h = r.r(.2, .3)
      g.push().move(r.r(-.1, .1), y, 0).rotY(r.r(-.14, .14))
      suitcase(g, r, r.r(.7, 1.05), h, r.r(.42, .58), r.pick(CASES))
      g.pop()
      y += h + .01
    }
    g.hit(0, y / 2, 0, 1.65, y, .8)
    c.surf([.1, y + .01, .1])
    g.pop()
    g.push().move(mid - 2.6, 0, z + .75).rotY(r.r(-.6, .6))
    suitcase(g, r, .62, .46, .2, r.pick(CASES))
    g.hit(0, .23, 0, .62, .46, .22)
    g.pop()
    c.use('look', [mid + 3.7, .7, z + .1], { what: 'luggage', label: 'Suitcases' })
  }
}

// The side the operator never saw: a frame with panels in it, and one of them off for whoever mended it last. Seen from
// the back, z outwards from it
function behind(c, g, r) {
  const wood = [1.2, .75, .48]
  const WIRE = [[.7, .12, .08], [.12, .35, .2], [.75, .55, .15], [.7, .68, .6], [.12, .2, .5]]
  const off = r.i(0, 2)
  const X = i => -1.09 + i * .7267
  for (const [y0, y1] of [[.8, 1.7], [.03, .73]]) {
    g.set(TIMBER, wood, NEAT)
    for (const y of [y0, y1 - .07]) g.slab(-1.13, y, 0, 1.13, y + .07, .022, .004)
    for (let i = 0; i <= 3; i++) {
      g.slab(X(i) - .035, y0 + .07, 0, X(i) + .035, y1 - .07, .022, .004)
    }
    for (let i = 0; i < 3; i++) {
      const a = X(i) + .035
      const b = X(i + 1) - .035
      const top = y0 > .5
      if (top && i === off) continue
      g.set(TIMBER, wood.map(v => v * .82), NEAT).slab(a + .02, y0 + .09, 0, b - .02, y1 - .09, .012, .006)
      // slots for the warm air
      if (top) {
        g.set(CERAMIC, [.02, .02, .02], { rust: 0, grow: 0, ex: 2 })
        for (let j = 0; j < 7; j++) {
          g.slab(a + .12, y1 - .2 - j * .035, .012, b - .12, y1 - .188 - j * .035, .0135, 0)
        }
      }
      g.set(CERAMIC, [.66, .5, .24], { rust: .1, ex: 4 })
      for (const x of [a + .045, b - .045]) {
        for (const y of [y0 + .115, y1 - .115]) g.cyl([x, y, .012], [x, y, .016], .008, .008, 8)
      }
    }
  }
  // what it hid: rows of relays, and a wire from every one of them
  const a = X(off) + .035
  const b = X(off + 1) - .035
  const w = b - a
  g.set(CERAMIC, [.05, .045, .04], { rust: 0, ex: 4 }).slab(a, .87, .001, b, 1.63, .004, 0)
  for (let j = 0; j < 4; j++) {
    const y = 1.52 - j * .13
    g.set(STEEL, [1.2, 1.2, 1.2], NEAT).slab(a + .01, y - .045, .004, b - .01, y - .038, .02, 0)
    for (let i = 0; i < 9; i++) {
      const x = a + .05 + i * (w - .1) / 8
      if (r.f() < .06) continue
      g.set(CERAMIC, r.f() < .12 ? [.6, .3, .1] : [.62, .6, .52], { rust: .15, ex: 4 }).slab(x - .021, y - .036, .004,
        x + .021, y + .036, .034, .003)
      g.set(CERAMIC, [.62, .32, .12], { rust: 0, ex: 4 }).cyl([x, y - .012, .034], [x, y + .022, .034], .009, .009, 8)
    }
  }
  for (let i = 0; i < 12; i++) {
    const x = a + .04 + i * (w - .08) / 11
    const m = (a + b) / 2 + (i - 5.5) * .009
    g.set(RUBBER, WIRE[i % 5].map(v => v * 3), { rust: 0, grow: .1 }).tube(
      curve([[x, 1.09, .012], [x + (m - x) * .3, 1.0, .03], [m, .93, .034], [m, .87, .02]], 7),
      .0045,
      5
    )
  }
  // and the strap that keeps them together
  g.set(CERAMIC, [.1, .1, .1], { rust: 0, ex: 4 }).slab((a + b) / 2 - .075, .925, .012, (a + b) / 2 + .075, .945, .044,
    .003)
  // the panel itself, against the desk
  const side = off === 0 ? 1 : -1
  const px = off === 1 ? X(1) - .36 : (a + b) / 2 + side * .5
  g.push().move(px, .02, .2).rotX(-.2).set(TIMBER, wood.map(v => v * .82), NEAT).slab(-.31, 0, -.012, .31, .74, .004,
    .006).pop()
  // the trunk that comes up through the deck
  g.set(CERAMIC, [.13, .13, .13], { rust: .3, ex: 4 }).cyl([1.0, .02, .05], [1.0, .74, .05], .024, .024, 12).cyl([1.0,
    .02, .05], [1.0, .035, .05], .05, .05, 14)
}

// one operator's place, cords still in their sockets
export function switchboard({ c, g, r }, W, D) {
  g.push().move(W / 2, 0, D / 2).rotY(W >= D ? 0 : Math.PI / 2)
  g.set(TIMBER, [1.35, .85, .55], NEAT).slab(-1.15, 0, -.5, 1.15, .74, -.06, .02).slab(-1.2, .74, -.52, 1.2, .78, .42,
    .012).slab(-1.15, .78, -.5, 1.15, 1.72, -.2, .02)
  for (const x of [-1.12, 1.06]) g.slab(x, 0, -.1, x + .06, .74, .38, .008)
  g.set(PANEL, [.13, .13, .14], NEAT).slab(-1.05, .86, -.2, 1.05, 1.64, -.185, .004)
  g.hit(0, .87, -.35, 2.35, 1.74, .32)
  g.hit(0, .4, -.04, 2.4, .8, .92)
  g.solid = false
  const P = (i, j) => [-.95 + i * .126, 1.56 - j * .105, -.182]
  for (let j = 0; j < 6; j++) {
    for (let i = 0; i < 16; i++) {
      const p = P(i, j)
      g.set(STEEL, [1.7, 1.35, .75], NEAT).cyl(p, [p[0], p[1], p[2] + .006], .017, .015, 8, true)
      g.set(CERAMIC, [.03, .03, .03], NEAT).cyl([p[0], p[1], p[2] + .006], [p[0], p[1], p[2] + .0065], .008, .008, 6)
    }
  }
  for (let i = 0; i < 9; i++) {
    const a = P(r.i(0, 15), r.i(0, 5))
    const x = -.9 + i * .22
    const t = r.pick([[.7, .12, .08], [.12, .35, .2], [.75, .55, .15], [.14, .14, .15]])
    const far = r.chance(.6)
    g.set(CERAMIC, [.85, .75, .5], NEAT).cyl([x, .78, .06], [x, .85, .06], .013, .01, 8)
    if (far) {
      g.set(CERAMIC, [.1, .1, .1], NEAT).cyl([a[0], a[1], a[2]], [a[0], a[1], a[2] + .075], .012, .012, 8)
      cable(c, [a[0], a[1], a[2] + .07], [x, .82, .06], .1, .007, t, 9)
    }
  }
  for (let i = 0; i < 16; i++) {
    const lit = i === 5 || r.chance(.08)
    g.set(GLOW, lit ? [1.2, .55, .1] : [.07, .06, .05], { ex: 1, rust: 0 }).cyl([P(i, 0)[0], .92, -.183], [P(i, 0)[0],
      .92, -.174], .011, .011, 7)
  }
  g.set(STEEL, [1.4, 1.4, 1.4], NEAT).tube(
    curve([[.55, .83, .2], [.56, .93, .18], [.64, .99, .17], [.72, .93, .18], [.73, .83, .2]], 11),
    .008,
    6
  )
  g.set(RUBBER, [1.5, 1.5, 1.5], { rust: 0 }).cyl([.54, .82, .2], [.565, .82, .2], .038, .038, 14).cyl([.715, .82, .2],
    [.74, .82, .2], .038, .038, 14)
  g.set(PAPER, [1, .95, .78], { rust: 0 }).push().move(-.5, .783, .24).rotY(.12).box(0, 0, 0, .4, .012, .27, .003).pop()
  g.set(CERAMIC, [1.2, 1.1, .9], NEAT).lathe(-.92, .78, .28, [[0, 0], [.036, 0], [.04, .085], [.035, .085], [.031, .01],
    [0, .01]], 14)
  g.set(STEEL, [.5, .42, .3], NEAT).cyl([.98, .78, .05], [.98, 1.12, .05], .012, .012, 8).cyl([.98, .78, .05], [.98,
    .795, .05], .07, .07, 16)
  g.set(PANEL, [.15, .4, .28], NEAT).lathe(.98, 1.1, .05, [[.11, 0], [.07, .09], [0, .1]], 18)
  g.set(LAMP, [1, .8, .5], { ex: 1 }).blob(.98, 1.11, .05, .035, .03, .035, 10, 0)
  c.lamp([.7, 1.25, .5], [1.3, .9, .5], 1, 5)
  g.solid = true
  {
    const q = diceFor('waiting things', c.seed)
    g.own(q, c)
    g.push().move(0, 0, -.5).rotY(Math.PI)
    behind(c, g, q)
    g.pop()
    g.back()
  }
  PROPS.chair({ ...c, g, r }, 0, .95)
  c.surf([.2, .785, .3])
  c.use('look', [0, 1.2, -.1], { what: 'switchboard', label: 'The switchboard' })
  g.pop()
}
