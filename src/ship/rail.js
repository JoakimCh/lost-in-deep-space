// The arm that lives on a rail under the ceiling (it moves in game/railarm.js). Links point along +z from their joint.
import { M } from './geo.js'

const { CERAMIC, STEEL, RUBBER, LAMP } = M
const SHELL = [.9, .9, .87]
const S2 = { rust: .06, grow: 0, ex: 2 }
const O = { rust: .15, grow: 0 }
export const LINK = [.6, .56]
export const DROP = .16
// the two arms that hold tools, longer than the one with the eye, and how far a tool reaches out of its wrist
export const ARM = [1, .95]
export const TIP = .2

// { c, g, H, T, W, D, r, runs, alongX }: the track itself, and where it runs. runs: pipes already there, [across,
// radius]
export function rail(k) {
  // beside the big lamp, on the side of the tray
  const { g, H, T, W, D, r, runs, alongX, over } = k
  const L = alongX ? W : D
  const Q = alongX ? D : W
  const P = (s, y, t) => alongX ? [s, y, t] : [t, y, s]
  let best = 0
  let bd = -1
  for (let i = 0; i < 9; i++) {
    const t = Q / 2 + (r.f() - .5) * Math.min(2.6, Q - 2 * T - 1.8)
    const d = Math.min(.5, ...runs.map(([q, R]) => Math.abs(q - t) - R))
    if (d > bd) {
      bd = d
      best = t
    }
  }
  if (over) {
    best = (alongX ? over[2] : over[0]) +
      (k.job === 'surgery' ? (alongX ? k.tray[2] - over[2] : k.tray[0] - over[0]) * .8 : 0)
  } else if (bd < .09) return null
  const a = T + .35
  const b = L - T - .35
  const y = Math.min(H - .24, 2.86)
  const was = g.solid
  g.solid = false
  g.tough = true
  const S = (s0, y0, t0, s1, y1, t1, e) => {
    const p = P(s0, y0, best + t0)
    const q = P(s1, y1, best + t1)
    g.slab(Math.min(p[0], q[0]), y0, Math.min(p[2], q[2]), Math.max(p[0], q[0]), y1, Math.max(p[2], q[2]), e)
  }
  g.set(CERAMIC, SHELL, { rust: .4, grow: .3, ex: 4 })
  S(a, y - .03, -.045, b, y + .035, .045, .01)
  g.set(RUBBER, [.2, .2, .2], O)
  S(a + .02, y - .034, -.012, b - .02, y - .028, .012, 0)
  g.set(STEEL, [.7, .7, .72], { rust: .5 })
  for (let s = a + .15; s < b; s += Math.max(1.1, (b - a - .3) / 4)) {
    S(s - .02, y + .03, -.02, s + .02, H, .02, .003)
  }
  for (const s of [a, b]) S(s - .03, y - .07, -.06, s + .03, y + .05, .06, .01)
  g.solid = was
  g.tough = false
  g.tough = false
  return { a: g.pt(P(a + .25, y, best)), b: g.pt(P(b - .25, y, best)), mend: over, job: k.job, tray: k.tray }
}

export const PIECES = [
  g => {
    g.set(CERAMIC, SHELL, S2).slab(-.14, -.1, -.07, .14, -.035, .07, .02)
    g.set(RUBBER, [.2, .2, .22], O)
    for (const x of [-.09, .09]) g.cyl([x, -.02, -.06], [x, -.02, .06], .022, .022, 12)
    g.set(CERAMIC, [.16, .16, .18], S2).lathe(0, -.17, 0, [[0, 0], [.05, .004], [.062, .03], [.062, .06], [.08, .075], [
      0,
      .075
    ]], 22)
    g.set(LAMP, [.4, .75, .6], { ...S2, ex: 1 }).cyl([.142, -.07, 0], [.144, -.07, 0], .008, .008, 10)
  },
  ...LINK.map((L, i) => g => {
    const R = i ? .034 : .042
    g.set(CERAMIC, [.16, .16, .18], S2).cyl([-.045 + i * .006, 0, 0], [.045 - i * .006, 0, 0], .05 - i * .008,
      .05 - i * .008, 20)
    g.set(CERAMIC, SHELL, S2).cyl([0, 0, .03], [0, 0, L * .5], R, R * 1.08, 16, false).cyl([0, 0, L * .5], [0, 0,
      L - .03], R * 1.08, R * .82, 16, false)
    g.set(CERAMIC, [.92, .5, .16], S2).cyl([0, 0, L * .7], [0, 0, L * .74], R * 1.02, R * 1.01, 16, false)
    g.set(RUBBER, [1, 1, 1], O).tube([[R * .9, .01, .02], [R * 1.5, .03, L * .3], [R * 1.4, .03, L * .7], [R * .8, .01,
      L - .02]], .006, 5)
  }),
  g => {
    g.set(CERAMIC, [.16, .16, .18], S2).blob(0, 0, 0, .036, .036, .036, 14, 0)
    g.set(CERAMIC, SHELL, S2).push().move(0, 0, .02).rotX(Math.PI / 2).lathe(0, 0, 0, [[0, -.05], [.045, -.045], [.068,
      -.01], [.074, .05], [.07, .085], [.06, .09]], 26).pop()
    g.set(CERAMIC, [.03, .032, .036], S2).cyl([0, 0, .1], [0, 0, .108], .06, .058, 24)
    g.set(LAMP, [.75, .72, .62], { ...S2, ex: 1 }).cyl([0, 0, .1075], [0, 0, .1105], .024, .024, 18)
    g.set(LAMP, [.35, .7, .55], { ...S2, ex: 1 })
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * 6.2832
      const b = (i + 1) / 24 * 6.2832
      const p = (t, q) => [Math.cos(t) * q, Math.sin(t) * q, .1092]
      g.quad(p(a, .046), p(a, .051), p(b, .051), p(b, .046), [0, 0, 1])
    }
    for (const s of [-1, 1]) {
      g.set(STEEL, [1.2, 1.2, 1.25], O).push().move(s * .05, -.066, .06).rotX(-.2).slab(-.007, -.012, 0, .007, .004,
        .085, .003).slab(-.006, -.02, .075, .006, .004, .087, .002).pop()
    }
  }
]

// The tool arms: only where there is work for hands, over the table in a robot bay and in surgery. Upper arm, forearm,
// and then one tool of the pair for the job
const joint = (g, w, R) => g.set(CERAMIC, [.16, .16, .18], S2).cyl([-w, 0, 0], [w, 0, 0], R, R, 20)

export const LIMBS = ARM.map((L, i) => g => {
  const R = i ? .026 : .034
  joint(g, .042 - i * .006, .042 - i * .006)
  g.set(CERAMIC, SHELL, S2).cyl([0, 0, .025], [0, 0, L * .3], R, R * 1.12, 16, false).cyl([0, 0, L * .3], [0, 0,
    L - .025], R * 1.12, R * .74, 16, false)
  g.set(CERAMIC, [.92, .5, .16], S2).cyl([0, 0, L * .82], [0, 0, L * .85], R * .9, R * .88, 16, false)
  g.set(RUBBER, [1, 1, 1], O).tube([[R * .9, .01, .02], [R * 1.7, .025, L * .25], [R * 1.6, .025, L * .75], [R * .8,
    .01, L - .02]], .005, 5)
})

// every tool sits in the same ring, so that it can be changed
const wrist = g => {
  g.set(CERAMIC, [.16, .16, .18], S2).blob(0, 0, 0, .029, .029, .029, 14, 0)
  g.set(CERAMIC, SHELL, S2).cyl([0, 0, .012], [0, 0, .07], .026, .022, 18)
  g.set(STEEL, [1.1, 1.1, 1.15], O).cyl([0, 0, .07], [0, 0, .078], .024, .024, 18)
}

const jaws = (g, w, l, t) => {
  for (const s of [-1, 1]) {
    g.push().move(s * w, 0, .085).rotY(-s * .1).slab(-t, -t * 1.6, 0, t, t * 1.6, l, .002).pop()
  }
}

export const TOOLS = {
  welder(g) {
    wrist(g)
    g.set(CERAMIC, [.2, .2, .22], S2).cyl([0, 0, .078], [0, 0, .13], .017, .014, 16)
    g.set(STEEL, [1.5, 1.05, .55], O).cyl([0, 0, .13], [0, 0, .185], .008, .005, 12).cyl([0, 0, .185], [0, 0, TIP],
      .0015, .0015, 6)
    g.set(RUBBER, [.3, .3, .3], O).tube([[.02, .012, .03], [.04, .02, .07], [.014, .008, .12]], .004, 5)
  },
  gripper(g) {
    wrist(g)
    g.set(CERAMIC, [.2, .2, .22], S2).slab(-.034, -.016, .078, .034, .016, .098, .005)
    g.set(STEEL, [1.2, 1.2, 1.25], O)
    jaws(g, .024, .1, .006)
    g.set(RUBBER, [.2, .2, .2], O)
    jaws(g, .0155, .1, .002)
  },
  scalpel(g) {
    wrist(g)
    g.set(STEEL, [1.4, 1.4, 1.45], O).cyl([0, 0, .078], [0, 0, .15], .006, .005, 10).slab(-.001, -.007, .15, .001, .003,
      .185, .0005).slab(-.0008, -.003, .185, .0008, .002, TIP, .0004)
  },
  forceps(g) {
    wrist(g)
    g.set(STEEL, [1.4, 1.4, 1.45], O)
    jaws(g, .013, .112, .0022)
    g.cyl([-.018, 0, .1], [.018, 0, .1], .004, .004, 8)
  }
}

export const JOBS = { bots: ['welder', 'gripper'], surgery: ['scalpel', 'forceps'] }
