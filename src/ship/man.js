// Himself, seen from outside: a man in ship's overalls, for when he is dead. The joints say how he lies; the limbs are
// drawn between them, so any pose works.
import { M } from './geo.js'
import { body } from './shops.js'

const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k)
const sub = (a, b) => a.map((v, i) => v - b[i])
const len = v => Math.hypot(...v)

const unit = v => {
  const l = len(v) || 1
  return v.map(q => q / l)
}

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const CLOTH = [.3, .36, .42]
const SKIN = [.78, .6, .5]
const HAIR = [.13, .1, .08]
const BOOT = [.3, .28, .27]
const o = { rust: 0, grow: 0 }

// Every joint in metres. Lying: y is up from the floor, head towards -z. s: left and right side
export const LIE = { // on his front, one arm reaching ahead, one knee drawn up
  hip: [0, .125, .02],
  chest: [.02, .14, -.4],
  neck: [.03, .15, -.56],
  head: [.05, .125, -.72],
  up: [0, -1, 0],
  look: [-.8, -.25, -.3],
  arm: [[[-.2, .1, -.5], [-.44, .055, -.62], [-.38, .04, -.88]], [[.22, .1, -.47], [.42, .06, -.27], [.3, .045, -.06]]],
  leg: [[[-.09, .11, .06], [-.13, .075, .5], [-.17, .06, .92]], [[.1, .11, .05], [.4, .085, .27], [.24, .06, .62]]],
  toe: [[-.25, -.35, .9], [.3, -.35, .88]]
}

// without weight: everything a little bent, nothing holding on to anything. Upright, y up, facing -z
export const DRIFT = {
  hip: [0, 0, 0],
  chest: [0, .42, -.05],
  neck: [0, .58, -.06],
  head: [.02, .75, -.1],
  up: [0, 0, -1],
  look: [.05, -.2, -1],
  arm: [[[-.2, .52, -.05], [-.44, .42, -.2], [-.52, .6, -.36]], [[.2, .52, -.05], [.47, .5, -.12], [.6, .3, -.32]]],
  leg: [[[-.09, -.04, 0], [-.15, -.42, -.2], [-.18, -.74, .06]], [[.09, -.04, 0], [.17, -.38, -.27], [.2, -.76, -.13]]],
  toe: [[0, -.6, -.75], [.1, -.75, -.6]]
}

// a sleeve through three points, thickest above, with folds at the bend
function limb(g, P, R, sides) {
  const pts = []
  const n = 16
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const a = add(P[0], sub(P[1], P[0]), t)
    const b = add(P[1], sub(P[2], P[1]), t)
    pts.push(add(a, sub(b, a), t))
  }
  const q = pts.map((p, i) => {
    const t = i / n
    const k = t < .5 ? add(P[0], sub(P[1], P[0]), t * 2) : add(P[1], sub(P[2], P[1]), t * 2 - 1)
    return add(p, sub(k, p), .55)
  })
  g.tube(q, t => R[0] + (R[1] - R[0]) * t + .005 * Math.sin(t * 40) * Math.exp(-((t - .5) ** 2) * 40), sides, true)
}

export function man(g, J, low) {
  // the trunk in its own frame: x across, y along, z to the front
  const n = low ? 9 : 16
  const was = g.solid
  g.solid = false
  const spine = unit(sub(J.chest, J.hip))
  const front = unit(J.up)
  const frame = (at, y, z) => {
    const x = unit(cross(y, z))
    const w = cross(x, y)
    return { x, y, z: w, at }
  }
  const put = (F, rows, m) => {
    const a = g.n
    body(g, 0, 0, 0, rows, m)
    for (let i = a; i < g.n; i++) {
      const p = [0, 1, 2].map(k => g.pos[i * 3 + k])
      const q = [0, 1, 2].map(k => g.nor[i * 4 + k])
      for (let k = 0; k < 3; k++) {
        g.pos[i * 3 + k] = F.at[k] + F.x[k] * p[0] + F.y[k] * p[1] + F.z[k] * p[2]
        g.nor[i * 4 + k] = F.x[k] * q[0] + F.y[k] * q[1] + F.z[k] * q[2]
      }
    }
  }
  g.set(M.FABRIC, CLOTH, o)
  put(frame(J.hip, spine, front), [[-.1, .01, .01], [-.085, .11, .08], [-.02, .165, .112], [.08, .16, .11], [.16, .152,
    .105], [.28, .17, .115], [.4, .19, .12], [.49, .175, .1], [.55, .1, .07], [.59, .065, .06], [.6, .01, .01]], n + 8)
  g.set(M.RUBBER, [.5, .4, .3], o)
  put(frame(add(J.hip, spine, .085), spine, front), [[-.02, .162, .113], [-.018, .168, .118], [.018, .168, .118], [.02,
    .155, .108]], n + 8)
  for (const i of [0, 1]) {
    g.set(M.FABRIC, CLOTH, o)
    limb(g, J.arm[i], [.062, .043], n)
    limb(g, J.leg[i], [.088, .058], n)
    // the glove he wears all the time, fingers bare
    const [, e, h] = J.arm[i]
    const d = unit(sub(h, e))
    const across = unit(cross(d, [0, 1, .01]))
    const up = cross(across, d)
    g.set(M.FABRIC, [.33, .35, .36], o).tube([add(h, d, -.05), add(h, d, .0), add(h, d, .045), add(h, d, .085)], t =>
      .037 + .004 * Math.sin(t * 3), n, true)
    g.set(M.FUR, SKIN, { ...o, ex: 2 })
    for (let f = 0; f < 4; f++) {
      const a = add(add(h, d, .08), across, (f - 1.5) * .019)
      const b = add(add(a, d, .035), up, -.004)
      const c = add(add(a, d, .062 - Math.abs(f - 1.4) * .006), up, -.016)
      g.tube([a, b, c], t => .0088 - t * .002, low ? 5 : 8, true)
    }
    g.tube([add(add(h, d, .03), across, (i ? 1 : -1) * .033), add(add(h, d, .06), across, (i ? 1 : -1) * .052),
      add(add(h, d, .085), across, (i ? 1 : -1) * .056)], t => .011 - t * .003, low ? 5 : 8, true)
    const f = J.leg[i][2]
    const T = unit(J.toe[i])
    const s = unit(sub(J.leg[i][1], f))
    g.set(M.RUBBER, BOOT, o).tube([add(f, s, .16), add(f, s, .08), f], t => .066 - t * .006, n, true)
    put(frame(add(add(f, s, -.02), T, -.06), T, s), [[-.01, .02, .02], [0, .04, .045], [.05, .043, .05], [.13, .047,
      .042], [.2, .045, .03], [.235, .025, .018], [.24, .005, .005]], n)
  }
  const hd = unit(sub(J.head, J.neck))
  const lk = unit(J.look)
  g.set(M.FUR, SKIN, { ...o, ex: 2 }).tube([add(J.neck, hd, -.04), add(J.neck, hd, .04), add(J.neck, hd, .09)], .052, n,
    true)
  // skull and jaw
  put(frame(add(J.head, hd, -.1), hd, lk), [[-.02, .02, .03, .02], [0, .05, .06, .018], [.04, .064, .082, .008], [.09,
    .072, .09], [.14, .074, .092, -.004], [.19, .062, .078, -.008], [.215, .035, .045, -.01], [.222, .005, .005, -.01]],
    n + 4)
  g.set(M.FABRIC, HAIR, o)
  put(frame(add(J.head, hd, -.1), hd, lk), [[.02, .03, .03, -.062], [.06, .072, .055, -.045], [.1, .079, .07, -.035], [
    .15,
    .08,
    .082,
    -.02
  ], [.195, .07, .083, -.012], [.224, .045, .056, -.012], [.234, .005, .005, -.012]], n + 4)
  const ear = unit(cross(hd, lk))
  g.set(M.FUR, SKIN, { ...o, ex: 2 })
  if (!low) {
    for (const s of [-1, 1]) {
      const p = add(add(J.head, hd, -.015), ear, s * .073)
      g.blob(...p, .012, .024, .016, 8, .1)
    }
    g.tube([add(add(J.head, hd, .02), lk, .083), add(add(J.head, hd, -.012), lk, .106),
      add(add(J.head, hd, -.022), lk, .09)], t => .009 + .005 * t, 7, true)
  }
  g.solid = was
  return g
}
