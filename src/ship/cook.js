// What a big kitchen cooks with: the range with its burners and grates, pans on their rail, the tilting kettle, the
// fronts of the ovens, and steel sinks with a bottom to them.
import { made } from './made.js'
import { M, curve } from './geo.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, LAMP, PAPER, RUBBER } = M
const S = { rust: .4, grow: .1 }
const B = { rust: .2, grow: .08 }
const BRIGHT = [1.35, 1.35, 1.32]
const IRON = [.2, .2, .2]
const COPPER = [1.9, 1, .55]
const BLACK = [.05, .05, .05]
const NO = { rust: 0, grow: .05 }
const TAU = Math.PI * 2

function knob(g, x, y, z, a, R = .026) {
  g.set(STEEL, BRIGHT, B).cyl([x, y, z], [x, y, z + .006], R * 1.35, R * 1.35, 12)
  g.set(CERAMIC, BLACK, NO).cyl([x, y, z + .006], [x, y, z + .034], R, R * .82, 9)
  g.push().move(x, y, z + .034).rotZ(a)
  g.set(CERAMIC, [.85, .83, .76], NO).slab(-.0025, .004, 0, .0025, R * .8, .002, 0)
  g.pop()
}

export function burners(...a) {
  return made('iron', burners_, a)
}

// one plate of the range, 1.2 wide, two fires on this side: its front at z .62, its top at .9
function burners_(c, u) {
  c.g.loose(diceFor('hob', c.seed, ...c.g.spot([u, .9, .3])), (g, r) => {
    g.set(CERAMIC, [.045, .045, .05], { rust: .2, grow: .06, ex: 4 }).slab(u - .54, .9, .06, u + .54, .906, .55, 0)
    g.set(STEEL, BRIGHT, S)
    for (const [a, b, d, e] of [[-.56, .045, .56, .06], [-.56, .55, .56, .565], [-.56, .06, -.54, .55], [.54, .06, .56,
      .55]])
    {
      g.slab(u + a, .898, b, u + d, .914, e, 0)
    }
    for (const e of [-.27, .27]) {
      const x = u + e
      const z = .305
      g.set(STEEL, [.5, .5, .48], S).cyl([x, .905, z], [x, .918, z], .075, .07, 12)
      g.set(STEEL, IRON, { rust: .7, grow: .04 }).cyl([x, .918, z], [x, .93, z], .052, .046, 12)
      const T = .952
      const h = .226
      for (const s of [-1, 1]) {
        g.slab(x - h, T - .016, z + s * h - .007, x + h, T, z + s * h + .007, 0).slab(x + s * h - .007, T - .016, z - h,
          x + s * h + .007, T, z + h, 0)
      }
      for (const s of [-1, 1]) {
        for (const q of [-.075, .075]) {
          g.slab(x + (s < 0 ? -h : .05), T - .014, z + q - .005, x + (s < 0 ? -.05 : h), T, z + q + .005, 0).slab(
            x + q - .005,
            T - .014,
            z + (s < 0 ? -h : .05),
            x + q + .005,
            T,
            z + (s < 0 ? -.05 : h),
            0
          )
        }
      }
      for (const s of [-1, 1]) {
        for (const q of [-1, 1]) {
          g.slab(x + s * h - .01, .905, z + q * h - .01, x + s * h + .01, T, z + q * h + .01, 0)
        }
      }
    }
    // the front: a sloping row of knobs, the oven door with its window, the slots under it
    g.set(STEEL, BRIGHT, S).slab(u - .59, .75, .62, u + .59, .868, .634, 0)
    for (let j = 0; j < 4; j++) {
      knob(g, u - .36 + j * .24, .812, .634, r.chance(.25) ? r.r(-2, 2) : 0)
    }
    g.set(STEEL, [.95, .95, .92], S).slab(u - .5, .2, .62, u + .5, .725, .65, .008)
    g.set(STEEL, BRIGHT, S).slab(u - .36, .29, .65, u + .36, .57, .656, 0)
    g.set(CERAMIC, [.03, .03, .035], NO).slab(u - .33, .315, .656, u + .33, .545, .659, 0)
    g.set(STEEL, BRIGHT, B).cyl([u - .43, .665, .705], [u + .43, .665, .705], .013, .013, 10)
    for (const s of [-.38, .38]) {
      g.cyl([u + s, .665, .65], [u + s, .665, .705], .009, .009, 8)
    }
    g.set(STEEL, [.3, .3, .3], S)
    for (let j = 0; j < 4; j++) {
      g.slab(u - .44, .118 + j * .018, .618, u + .44, .126 + j * .018, .624, 0)
    }
  })
}

export function flue(...a) {
  return made('iron', flue_, a)
}

// the slots down the middle, where the ovens breathe out
function flue_(c, a, b) {
  c.g.loose(diceFor('sink', c.seed, ...c.g.spot([0, .9, 0])), g => {
    g.set(STEEL, BRIGHT, S).slab(a + .02, .9, -.04, b - .02, .985, .04, .006)
    g.set(STEEL, [.1, .1, .1], S)
    for (let x = a + .1; x < b - .12; x += .075) {
      g.slab(x, .984, -.022, x + .05, .987, .022, 0)
    }
  })
}

// one thing on the rail: a pan by its handle, a pot, a ladle or a sieve
export function hang(c, x, y, z) {
  c.g.loose(diceFor('pan', c.seed, ...c.g.spot([x, y, z])), (g, r) => {
    const k = r.weighted({ pan: 5, pot: 2, ladle: 3, sieve: 1 })
    const t = r.chance(.35) ? COPPER : r.chance(.5) ? [.16, .16, .16] : BRIGHT
    const m = { rust: t[0] < .3 ? .5 : .15, grow: .06 }
    g.push().move(x, y, z).rotY(r.r(-.35, .35) + (r.chance(.5) ? Math.PI : 0))
    g.set(STEEL, BRIGHT, B).tube([[0, .016, -.004], [0, .018, .012], [0, -.004, .018], [0, -.04, .003], [0, -.052,
      -.006], [0, -.044, -.016]], .0028, 5)
    if (k === 'ladle' || k === 'sieve') {
      const L = r.r(.26, .36)
      const R = k === 'ladle' ? .045 : .075
      g.set(STEEL, BRIGHT, B).slab(-.009, -L, -.002, .009, -.04, .001, 0)
      g.push().move(0, -L - R * .75, .012).rotX(Math.PI / 2 - .5)
      g.lathe(0, -R * .5, 0, [[0, 0], [R * .6, R * .1], [R * .92, R * .45], [R, R * .8], [R * .95, R * .8], [R * .86,
        R * .46], [R * .55, R * .16], [0, R * .08]], 18)
      g.pop()
    } else {
      const R = k === 'pan' ? r.r(.1, .155) : r.r(.075, .1)
      const d = k === 'pan' ? .038 : R * 1.15
      const L = r.r(.15, .19)
      const w = k === 'pan' ? .8 : .97
      g.set(STEEL, t === COPPER ? [.7, .55, .35] : [.5, .5, .5], m).tube([[0, -.042, 0], [0, -.05 - L * .5, .004], [0,
        -.045 - L, d * .5 - .012]], .0065, 7)
      g.push().move(0, -.04 - L - R, 0).rotX(Math.PI / 2)
      const Y = -d / 2
      g.set(STEEL, t, m).lathe(0, Y, 0, [[0, 0], [R * w, 0], [R * (w + .06), .006], [R, d], [R * 1.03, d + .002]], 18)
      g.set(STEEL, t === COPPER ? [1.1, 1.1, 1.05] : t, m).lathe(0, Y, 0, [[R * 1.03, d + .002], [R * .985, d - .001], [
        R * (w + .03),
        .008
      ], [R * w * .95, .004], [0, .004]], 18)
      g.pop()
    }
    g.pop()
  })
}

export function kettle(...a) {
  return made('iron', kettle_, a)
}

function kettle_(c, x, z) { // the size of a man, hung between two posts, tipped with the wheel
  c.g.loose(diceFor('oven', c.seed, ...c.g.spot([x, .5, z])), (g, r) => {
    const on = c.lampState(.3)
    const lid = r.chance(.45) ? 0 : r.r(1.1, 1.5)
    const R = .37
    for (const s of [-1, 1]) {
      g.set(STEEL, [1.15, 1.15, 1.12], S).slab(x + s * .47 - .07, .04, z - .2, x + s * .47 + .07, .86, z + .2, .014)
        .slab(x + s * .47 - .09, 0, z - .24, x + s * .47 + .09, .04, z + .24, .006)
      g.set(STEEL, IRON, S).cyl([x + s * .37, .66, z], [x + s * .41, .66, z], .055, .055, 16)
    }
    // what was left has dried on
    g.set(STEEL, BRIGHT, { rust: .25, grow: .06 }).lathe(x, 0, z, [[0, .24], [.13, .255], [.26, .32], [.345, .44], [.36,
      .56], [.36, .77], [.375, .775], [.375, .8], [.36, .81], [.36, .86], [R + .012, .864], [R + .012, .878], [.35,
      .878]], 32)
    g.set(STEEL, [.75, .75, .72], { rust: .35, grow: .05 }).lathe(x, 0, z, [[.35, .878], [.342, .8], [.335, .56], [.31,
      .44], [.22, .345], [0, .31]], 28)
    g.set(CERAMIC, [.11, .075, .04], { rust: 0, grow: .3, ex: 4 }).lathe(x, 0, z, [[.327, .43], [.2, .425], [0, .424]],
      24)
    g.push().move(x, .884, z - R - .004).rotX(-lid)
    g.set(STEEL, BRIGHT, S).lathe(0, 0, R + .004,
      [[0, .014], [.15, .017], [.3, .012], [R + .01, .004], [R + .01, -.004]].reverse(), 30)
    g.lathe(0, 0, R + .004, [[R + .01, -.004], [.3, .001], [.15, .006], [0, .004]].reverse(), 24)
    g.tube(curve([[-.1, .012, R * 1.72], [-.1, .06, R * 1.75], [.1, .06, R * 1.75], [.1, .012, R * 1.72]], 9), .009, 7)
    g.pop()
    g.set(STEEL, IRON, S).cyl([x - .09, .884, z - R - .004], [x + .09, .884, z - R - .004], .014, .014, 9)
    g.set(STEEL, BRIGHT, B).cyl([x, .4, z + .3], [x, .36, z + .43], .032, .03, 14).cyl([x, .38, z + .42], [x, .29,
      z + .435], .028, .028, 14).cyl([x, .4, z + .41], [x, .46, z + .425], .008, .008, 7)
    g.set(RUBBER, [.3, .3, .3], NO).cyl([x - .05, .465, z + .426], [x + .05, .465, z + .426], .011, .011, 8)
    const X = x + .47
    const Z = z + .2
    g.set(STEEL, IRON, S).cyl([X, .66, Z], [X, .66, Z + .06], .013, .013, 8)
    const P = Array.from({ length: 25 },
      (_, i) => [X + Math.cos(i * TAU / 24) * .105, .66 + Math.sin(i * TAU / 24) * .105, Z + .055])
    g.tube(P, .009, 7)
    for (let i = 0; i < 3; i++) {
      g.cyl([X, .66, Z + .055], [X + Math.cos(i * TAU / 3 + .4) * .1, .66 + Math.sin(i * TAU / 3 + .4) * .1, Z + .055],
        .006, .006, 6)
    }
    g.set(RUBBER, [.3, .3, .3], NO).cyl([X + .09, .7, Z + .055], [X + .09, .7, Z + .12], .013, .015, 9)
    knob(g, x - .47, .7, Z, r.r(-1, 1))
    g.set(LAMP, on ? [.9, .25, .08] : [.12, .03, .02], { rust: 0, grow: 0, ex: on ? 1 : 0 }).cyl([x - .47, .79, Z], [
      x - .47,
      .79,
      Z + .012
    ], .012, .01, 10)
    g.set(PAPER, [1, .97, .88], { rust: 0, ex: 3 }).slab(x - .51, .5, Z, x - .43, .61, Z + .002, 0)
  })
}

export function controls(c, x, y0, y1, z) {
  c.g.loose(diceFor('hood', c.seed, ...c.g.spot([x, y0, z])), (g, r) => {
    for (const y of [y0, y1]) {
      const on = c.lampState(.3)
      g.set(CERAMIC, [.1, .1, .11], { rust: .1, grow: .06, ex: 4 }).slab(x - .095, y, z, x + .095, y + .62, z + .006,
        .002)
      knob(g, x, y + .13, z + .006, r.r(-2, 2), .032)
      knob(g, x, y + .29, z + .006, r.r(-2, 2), .032)
      g.set(STEEL, BRIGHT, B).cyl([x, y + .46, z + .006], [x, y + .46, z + .018], .05, .05, 18)
      g.set(PAPER, [1, 1, .94], { rust: 0, ex: 3 }).cyl([x, y + .46, z + .018], [x, y + .46, z + .02], .043, .043, 18)
      g.set(LAMP, on ? [.9, .3, .08] : [.12, .04, .02], { rust: 0, grow: 0, ex: on ? 1 : 0 }).cyl([x, y + .565,
        z + .006], [x, y + .565, z + .016], .011, .009, 10)
    }
  })
}

export function trough(...a) {
  return made('iron', trough_, a)
}

function trough_(c) { // two bowls and a drainer in one steel top, 2.6 wide
  const { g } = c
  const Y = .9
  const Z0 = .13
  const Z1 = .6
  const bowls = [[-1.02, -.3], [-.18, .54]]
  c.g.loose(diceFor('crumbs', c.seed, ...c.g.spot([0, .9, .3])), (g, r) => {
    g.set(STEEL, BRIGHT, S)
    let x = -1.3
    for (const [a, b] of [...bowls, [1.3, 1.3]]) {
      g.slab(x, .86, Z0, a, Y, Z1, 0)
      x = b
    }
    g.slab(-1.3, .86, .02, 1.3, Y, Z0, 0).slab(-1.3, .86, Z1, 1.3, Y, .7, 0).slab(-1.31, .84, .7, 1.31, .908, .712,
      .004).slab(-1.3, Y, .02, 1.3, 1.3, .035, .004).slab(-1.3, 1.3, .02, 1.3, 1.312, .06, .003)
    for (const s of [-1, 1]) {
      g.slab(s * 1.306 - .006, .84, .02, s * 1.306 + .006, .908, .712, .002)
    }
    for (let j = 0; j < 9; j++) {
      g.slab(.66 + j * .066, Y, .17, .674 + j * .066, .907, .58, .003)
    }
    bowls.forEach(([a, b], i) => {
      const d = Y - .3
      const t = .03
      const q = (p, m) => g.quad(...p, m)
      g.set(STEEL, [.95, .95, .92], { rust: .45, grow: .1 })
      const A = [a, Y, Z0]
      const B2 = [b, Y, Z0]
      const C = [b, Y, Z1]
      const D = [a, Y, Z1]
      const e = [a + t, d, Z0 + t]
      const f = [b - t, d, Z0 + t]
      const h = [b - t, d, Z1 - t]
      const k = [a + t, d, Z1 - t]
      q([k, h, f, e], null)
      q([e, f, B2, A], null)
      q([h, k, D, C], null)
      q([k, e, A, D], null)
      q([f, h, C, B2], null)
      g.set(STEEL, [1, 1, 1], S)
      g.slab(a, d - .02, Z0, b, d - .012, Z1, 0).slab(a - .006, d, Z0 - .006, a, .86, Z1, 0).slab(b, d, Z0 - .006,
        b + .006, .86, Z1, 0).slab(a, d, Z1, b, .86, Z1 + .006, 0)
      const m = (a + b) / 2
      const z = .37
      g.set(STEEL, [.5, .5, .5], S).cyl([m, d, z], [m, d + .004, z], .045, .042, 16)
      g.set(CERAMIC, BLACK, NO).cyl([m, d + .004, z], [m, d + .005, z], .028, .028, 12)
      g.set(STEEL, BRIGHT, S).tube([[m, d - .01, z], [m, d - .14, z], [m, .3, z], [m, .3, .02]], .028, 10)
      g.set(STEEL, BRIGHT, B).cyl([m, Y, .085], [m, Y + .03, .085], .026, .02, 14).tube(
        curve([[m, Y, .085], [m, 1.16, .085], [m, 1.25, .16], [m, 1.2, .27], [m, 1.12, .29]], 12),
        .013,
        9
      )
      for (const s of [-.11, .11]) {
        g.set(STEEL, BRIGHT, B).cyl([m + s, Y, .085], [m + s, Y + .06, .085], .018, .013, 12)
        for (const w of [0, 1.57]) {
          const v = w + r.r(0, 1)
          g.cyl([m + s - Math.cos(v) * .032, Y + .064, .085 - Math.sin(v) * .032], [m + s + Math.cos(v) * .032,
            Y + .064, .085 + Math.sin(v) * .032], .006, .006, 6)
        }
        g.set(CERAMIC, s < 0 ? [.6, .08, .05] : [.08, .2, .5], NO).cyl([m + s, Y + .07, .085], [m + s, Y + .074, .085],
          .01, .009, 9)
      }
    })
    g.set(STEEL, [1, 1, 1], S)
    for (const s of [-1.22, 1.22]) {
      for (const z of [.1, .63]) {
        g.slab(s - .02, .03, z - .02, s + .02, .86, z + .02, .003)
        g.cyl([s, 0, z], [s, .03, z], .022, .016, 10)
      }
    }
    g.slab(-1.22, .2, .6, 1.22, .23, .62, .002).slab(-1.22, .2, .1, 1.22, .215, .62, .002)
  })
  for (const [a, b] of bowls) c.part([(a + b) / 2, 1.12, .29], 'tap')
}
