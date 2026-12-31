// The guns, as they lie on a table, hang in an armoury and are held in his hand, and the hand itself. Muzzle towards
// -z, up is y, the top of the grip at the origin.
// Every part with a shape of its own is cut out of a side view: plate() takes the outline as [z, y] and gives it
// thickness and rounded edges.
import { M, curve } from './geo.js'

const { STEEL, PANEL, RUBBER, TIMBER, FABRIC, PAPER, CERAMIC, GLOW } = M
const NO = { rust: 0, grow: 0 }
const clear = { rust: 0, grow: 0, ex: 2 }

export const GUNS = {
  colt: { name: 'Old pistol', mag: 8, dmg: 44, gap: .27, spread: .008, kick: .046, noise: 27, reload: 1.35,
    muzzle: [.055, -.165], at: [.13, -.135, -.43], slide: .034, tilt: -.25, grip: [.0155, .022] },
  beretta: { name: 'Service pistol', mag: 15, dmg: 30, gap: .2, spread: .007, kick: .03, noise: 25, reload: 1.3,
    muzzle: [.0615, -.168], at: [.13, -.135, -.43], slide: .034, tilt: -.25, grip: [.0165, .024] },
  mac: { name: 'Machine pistol', big: 1, mag: 32, dmg: 14, gap: .063,
    /* 950 a minute: by feel (owner), the real one is faster */ slide: .045, spread: .042, kick: .017, noise: 31,
    reload: 1.8, auto: 1, muzzle: [.058, -.16], at: [.15, -.15, -.42], tilt: 0, grip: [.0165, .025] },
  mp7: { name: 'Submachine gun', big: 1, mag: 30, dmg: 19, gap: .0857, /* 700, by feel too */ pull: .055, spread: .018,
    kick: .011, noise: 30, reload: 2, auto: 1, muzzle: [.06, -.29], at: [.12, -.15, -.38], tilt: -.1,
    grip: [.017, .025] },
  crowbar: { name: 'Crowbar', mag: 1, dmg: 32, gap: .55, melee: 1.95, tilt: 0, grip: [.012, .012] }
}

// How a gun was finished and how it has aged: [steel, wear, what the grips are made of, their colour]
export const LOOK = {
  colt: [[[.4, .42, .48], .25, TIMBER, [.85, .42, .22]], [[1.15, 1.14, 1.08], .2, CERAMIC, [.92, .88, .72]], [[.5, .48,
    .42], .5, TIMBER, [.4, .24, .15]]],
  beretta: [[[.31, .32, .355], .15, RUBBER, [.4, .4, .42]], [[1.1, 1.1, 1.08], .15, RUBBER, [.35, .35, .36]], [[.43,
    .44, .39], .45, TIMBER, [.6, .33, .2]]],
  mac: [[[.35, .37, .37], .35, STEEL, [.34, .36, .36]], [[.48, .48, .41], .55, STEEL, [.5, .5, .42]], [[.3, .3, .33],
    .2, STEEL, [.3, .3, .33]]],
  mp7: [[[.3, .31, .33], .1, RUBBER, [.42, .43, .45]], [[.3, .31, .33], .1, RUBBER, [2.5, 2.1, 1.45]], [[.3, .31, .33],
    .2, RUBBER, [1.3, 1.5, 1.05]]],
  crowbar: [[]]
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1]]

const unit = a => {
  const l = Math.hypot(...a) || 1
  return [a[0] / l, a[1] / l]
}

function ears(P) { // cut a polygon that runs anticlockwise into triangles
  const I = P.map((_, i) => i)
  const out = []
  const area = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
  let guard = 400
  while (I.length > 3 && guard--) {
    for (let i = 0; i < I.length; i++) {
      const a = I[(i + I.length - 1) % I.length]
      const b = I[i]
      const c = I[(i + 1) % I.length]
      if (area(P[a], P[b], P[c]) <= 1e-12) continue
      if (I.some(k =>
        k !== a && k !== b && k !== c && area(P[a], P[b], P[k]) >= 0 && area(P[b], P[c], P[k]) >= 0 &&
        area(P[c], P[a], P[k]) >= 0
      )) {
        continue
      }
      out.push([a, b, c])
      I.splice(i, 1)
      break
    }
  }
  out.push(I)
  return out
}

// An edge that has been in and out of a holster for years: the finish is gone in places, and there it is bare and
// bright. g.wear: how far that has gone
function rub(g, k, p, x) {
  const s = v => Math.sin(v)
  const n = .5 + .5 * s(p[0] * 210 + x * 900) * s(p[1] * 260 - x * 500 + 1.7) + .3 * s(p[0] * 610 + p[1] * 480)
  const w = Math.max(0, Math.min(1, n * 1.5 - .75 + g.wear)) * g.wear
  for (let i = 0; i < 3; i++) {
    const c = g.col[k * 4 + i]
    g.col[k * 4 + i] = Math.min(255, Math.max(c, c + (72 - i * 2 - c) * w))
  }
}

// Lines of small print, too worn to read
function stamp(g, x, y, z0, n, h) {
  let z = z0
  for (let i = 0; i < n; i++) {
    const f = Math.abs(Math.sin(i * 12.9 + x * 700))
    const w = .0008 + f * .0012
    if (i % 6 !== 5) {
      g.set(CERAMIC, [.5, .5, .48], clear).slab(x - .00012, y - h / 2, z, x + .00012, y + h / 2 * (f > .6 ? .3 : 1),
        z + w * .6, 0)
    }
    z += w + .0012
  }
}

export function plate(g, pts, hw, b = .002, x = 0) {
  // outward normals
  let P = pts
  let A = 0
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length]
    A += p[0] * q[1] - q[0] * p[1]
  })
  if (A < 0) P = [...P].reverse()
  const n = P.length
  const E = P.map((p, i) => {
    const d = unit(sub(P[(i + 1) % n], p))
    return [d[1], -d[0]]
  })
  const face = (a, c, d, N) => {
    const q = [0, 1, 2].map(i => g.pos[a * 3 + i])
    const r = [0, 1, 2].map(i => g.pos[c * 3 + i] - q[i])
    const s = [0, 1, 2].map(i => g.pos[d * 3 + i] - q[i])
    const k = [r[1] * s[2] - r[2] * s[1], r[2] * s[0] - r[0] * s[2], r[0] * s[1] - r[1] * s[0]]
    const w = [0, 1, 2].map(i => g.nor[N * 4 + i])
    k[0] * w[0] + k[1] * w[1] + k[2] * w[2] > 0 ? g.tri(a, c, d) : g.tri(a, d, c)
  }
  if (g.low) b = 0
  const inner = P.map((p, i) => {
    const u = E[(i + n - 1) % n]
    const v = E[i]
    const k = 1 + Math.max(-.5, u[0] * v[0] + u[1] * v[1])
    return [p[0] - (u[0] + v[0]) / k * b, p[1] - (u[1] + v[1]) / k * b]
  })
  const T = ears(inner)
  const K = 3
  for (const s of [-1, 1]) {
    const id = inner.map(p => g.v([x + s * hw, p[1], p[0]], [s, 0, 0], p[0] * K, p[1] * K))
    for (const t of T) face(id[t[0]], id[t[1]], id[t[2]], id[t[0]])
  }
  const soft = (i, j) => {
    const u = E[i]
    const v = E[(j + n) % n]
    return u[0] * v[0] + u[1] * v[1] > .7 ? unit([u[0] + v[0], u[1] + v[1]]) : u
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    const a = P[i]
    const c = P[j]
    const na = soft(i, i - 1)
    const nc = soft(i, i + 1)
    const L = Math.hypot(...sub(c, a))
    const M = b && g.wear ? Math.max(1, Math.min(28, Math.round(L / .007))) : 1
    const rows = [[-hw, inner, -.9], [-hw + b, P, 0], [hw - b, P, 0], [hw, inner, .9]].slice(b ? 0 : 1, b ? 4 : 3)
    const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]
    const row = rows.map(([X, Q, m]) =>
      Array.from({ length: M + 1 }, (_, s) => {
        const t = s / M
        const p = mix(Q[i], Q[j], t)
        const q = unit(mix(na, nc, t))
        const l = Math.hypot(1, m)
        const k = g.v([x + X, p[1], p[0]], [m / l, q[1] / l, q[0] / l], L * t * K, X * K)
        if (M > 1 && !m) rub(g, k, p, X)
        return k
      })
    )
    for (let k = 1; k < row.length; k++) {
      for (let s = 0; s < M; s++) {
        face(row[k - 1][s], row[k][s], row[k][s + 1], row[k][s])
        face(row[k - 1][s], row[k][s + 1], row[k - 1][s + 1], row[k][s])
      }
    }
  }
  return g
}

const guard = (g, P, r = .0026) => g.tube(curve(P.map(p => [0, p[1], p[0]]), 14), r, 6)

const SHAPE = {
  colt: {
    body: [[-.09, .04], [-.09, .027], [-.034, .022], [.002, .016], [.007, .0], [.028, -.088], [.066, -.094], [.05,
      -.02], [.055, .012], [.08, .03], [.078, .036], [.062, .04]],
    slide: [[-.15, .04], [-.15, .06], [-.144, .067], [.057, .067], [.062, .06], [.062, .04]]
  },
  beretta: {
    body: [[-.128, .041], [-.128, .028], [-.045, .023], [.0, .017], [.006, .0], [.024, -.088], [.03, -.096], [.068,
      -.1], [.053, -.02], [.055, .01], [.077, .027], [.076, .035], [.062, .041]],
    slide: [[-.152, .041], [-.152, .063], [-.146, .07], [-.136, .07], [-.128, .055], [-.022, .055], [-.012, .071], [
      .056,
      .071
    ], [.064, .063], [.064, .041]]
  },
  mac: { body: [[-.115, .034], [-.115, .083], [.108, .083], [.112, .079], [.112, .034]] },
  mp7: {
    body: [[-.225, .034], [-.225, .066], [-.2, .08], [.135, .08], [.142, .07], [.142, .034], [.07, .022], [-.05, .02], [
      -.075,
      .03
    ]]
  }
}

// The magazine by itself, where it sits in the gun. down: the way it comes out
// where the cases fly out; height of the sights and how far from the eye he holds them
export const MAG = { colt: { down: [0, -.96, .29], long: .11 }, beretta: { down: [0, -.96, .29], long: .115 },
  mac: { down: [0, -1, 0], long: .17 }, mp7: { down: [0, -.99, .1], long: .16 } }
export const PORT = { colt: [.013, .062, .003], beretta: [.012, .07, .0], mac: [.021, .062, -.01],
  mp7: [.024, .065, -.004] }
export const SIGHT = { colt: [.0735, -.4], beretta: [.0775, -.4], mac: [.1035, -.36], mp7: [.112, -.27] }

// fifty rounds wound up like a clock spring: a short neck, and the drum hanging under the grip
function drumGeo(g, steel) {
  const O = { rust: 0, grow: 0 }
  const S = k => g.set(STEEL, steel.map(v => v * k), O)
  const P = (a, b, r) => g.cyl([a, -.196, .013], [b, -.196, .013], r, r, 26)
  const brass = y =>
    g.set(STEEL, [1.9, 1.3, .55], O).cyl([0, y, .0225], [0, y, .0065], .0045, .0045, 8).set(STEEL, [1.6, .8, .5], O)
      .cyl([0, y, .0065], [0, y, -.001], .0044, .0018, 8)
  // the key it is wound with
  S(.6).slab(-.0115, -.15, -.01, .0115, .01, .031, .002).slab(-.0145, -.16, -.014, .0145, -.142, .036, .002)
  S(.5)
  P(-.02, .02, .052)
  S(.72)
  for (const s of [-1, 1]) {
    P(s * .0195, s * .0225, .0485)
    P(s * .022, s * .0245, .03)
  }
  S(.34)
  for (const s of [-1, 1]) P(s * .024, s * .0275, .012)
  S(1)
  for (const s of [-1, 1]) {
    g.slab(s * .0285 - .0015, -.1985, .003, s * .0285 + .0015, -.1935, .023, .0008)
  }
  S(.42)
  for (let i = 0; i < 9; i++) {
    const a = -.5 + i * .5
    if (Math.sin(a) < .9) {
      g.cyl([-.0185, -.196 + Math.sin(a) * .0522, .013 + Math.cos(a) * .0522], [.0185, -.196 + Math.sin(a) * .0522,
        .013 + Math.cos(a) * .0522], .0022, .0022, 6)
    }
  }
  brass(.0145)
}

export function magGeo(kind, g, skin = 0, drum = 0) {
  if (drum) {
    const was = g.solid
    g.solid = false
    drumGeo(g, LOOK[kind][skin % LOOK[kind].length][0])
    g.solid = was
    return g
  }
  const was = g.solid
  g.solid = false
  const steel = LOOK[kind][skin % LOOK[kind].length][0]
  const O = { rust: .15, grow: 0 }
  const S = k => g.set(STEEL, steel.map(v => v * k), O)
  const brass = (y, z) =>
    g.set(STEEL, [1.9, 1.3, .55], NO).cyl([0, y, z + .008], [0, y, z - .008], .0045, .0045, 8).set(STEEL, [1.6, .8, .5],
      NO).cyl([0, y, z - .008], [0, y, z - .015], .0044, .0018, 8)
  if (kind === 'mac') {
    S(.6).slab(-.012, -.158, -.0165, .012, .02, .0225, .002).slab(-.0138, -.166, -.019, .0138, -.157, .0255, .002)
    for (const s of [-1, 1]) {
      for (const z of [-.006, .012]) {
        S(.34).slab(s * .012 - .0004, -.15, z - .0012, s * .012 + .0004, -.01, z + .0012, 0)
      }
    }
    brass(.0245, .003)
  } else if (kind === 'mp7') {
    S(.6).slab(-.0115, -.15, -.01, .0115, .01, .031, .002).slab(-.0135, -.157, -.0125, .0135, -.149, .034, .002)
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        S(.3).slab(s * .0115 - .0004, -.136 + i * .02, .008, s * .0115 + .0004, -.132 + i * .02, .0125, 0)
      }
    }
    brass(.0145, .01)
  } else {
    const c = kind === 'colt'
    const y = c ? -.088 : -.093
    const z = c ? .029 : .0275
    S(.55)
    plate(g, [[.012, .012], [z + .004, y], [z + .031, y - .004], [.043, .012]], c ? .0078 : .0095, .001)
    S(.4)
    plate(g, [[z, y], [z + .001, y - .006], [z + .036, y - .01], [z + .035, y - .004]], c ? .0095 : .0125, .001)
    brass(.0165, .026)
  }
  g.solid = was
  return g
}

// part: 'slide' only what flies back when it fires, 'body' everything else, nothing: the whole gun
export function gunGeo(kind, g, skin = 0, part) {
  const was = g.solid
  g.solid = false
  const [steel, wear, gm, gt] = LOOK[kind][skin % LOOK[kind].length]
  const O = { rust: wear, grow: 0 }
  const body = part !== 'slide'
  const slide = part !== 'body'
  const S = (k = 1) => g.set(STEEL, steel.map(v => v * (steel[0] > 1 && k > 1 ? 1 : k)), O)
  const blued = k => steel[0] > 1 ? S() : g.set(CERAMIC, steel.map(v => v * .28 * k), clear)
  const frame = (k = 1) =>
    steel[0] > 1 ? g.set(STEEL, steel.map(v => v * .82 * k), O) : g.set(RUBBER, steel.map(v => v * .4 * k), NO)
  const dark = () => g.set(RUBBER, [.12, .12, .13], NO)
  const bright = () => g.set(STEEL, [1.25, 1.24, 1.2], { rust: .1, grow: 0 })
  const few = g.low
  const worn = g.wear
  g.wear = few ? 0 : [.75, .55, .95][skin % 3] * (kind === 'mp7' ? .45 : 1)
  if (kind === 'crowbar') { // held low on the bar, the hook up and forward
    // hexagonal bar stock. The paint is thick in the middle, darker where the hand goes, and off wherever it has been
    // used: at both ends, and in chips along the edges
    const red = [.62, .085, .05]
    const bare = [1.2, 1.2, 1.22]
    const R = .0132
    const A0 = Math.PI / 6
    const P = curve([[0, -.165, 0], [0, 0, 0], [0, .2, 0], [0, .4, 0], [0, .452, -.008], [0, .484, -.045], [0, .47,
      -.085]], few ? 16 : 54)
    const N = P.length - 1
    const h = v => {
      const s = Math.sin(v * 127.1 + 3.3) * 43758.5
      return s - Math.floor(s)
    }
    const side = (i, a, k = 1) => {
      const A = P[Math.max(0, i - 1)]
      const B = P[Math.min(N, i + 1)]
      const T = unit([B[1] - A[1], B[2] - A[2]])
      const c = Math.cos(a) * R * k
      const s = Math.sin(a) * R * k
      return [P[i][0] + c, P[i][1] - T[1] * s, P[i][2] + T[0] * s]
    }
    const wear = (i, k) => {
      const y = P[i][1]
      const e = Math.max(0, 1 - i / N * 9) + Math.max(0, (i / N - .84) * 6)
      return Math.max(0, Math.min(1, e + (h(i * 7 + k * 31) - .84) * 3))
    }
    const tone = i => (1 - .38 * Math.max(0, 1 - Math.abs(P[i][1] - .02) / .11)) * (.9 + .2 * h(i + .5))
    for (let k = 0; k < 6; k++) {
      const a = A0 + k * Math.PI / 3
      const b = a + Math.PI / 3
      const m = (a + b) / 2
      const e = .13
      for (const [u, v, edge] of [[a + e, b - e, 0], [b - e, b + e, 1]]) {
        g.set(PANEL, red, { rust: .34, grow: 0 })
        const id = P.map((_, i) =>
          [u, v].map((q, z) => {
            const c = side(i, q, edge ? 1.0 : 1.0)
            const n = side(i, edge ? q : m, 1)
            const o = P[i]
            const L = Math.hypot(n[0] - o[0], n[1] - o[1], n[2] - o[2])
            const w = wear(i, edge ? k : k + .5) * (edge ? 1 : .8)
            const f = tone(i)
            const K = g.v(c, [(n[0] - o[0]) / L, (n[1] - o[1]) / L, (n[2] - o[2]) / L], z * .012 + k * .1, P[i][1] * 3)
            for (let y = 0; y < 3; y++) {
              g.col[K * 4 + y] = Math.min(255, (red[y] * f * (1 - w) + (.62 - y * .03) * w) * 63.75)
            }
            return K
          })
        )
        for (let i = 0; i < N; i++) {
          g.tri(id[i][0], id[i + 1][0], id[i + 1][1])
          g.tri(id[i][0], id[i + 1][1], id[i][1])
        }
      }
    }
    g.set(STEEL, bare, { rust: .3, grow: 0 }).tube([P[N], [0, .452, -.103], [0, .425, -.12]], t => .0128 - t * .002, 8,
      true)
    for (const s of [-1, 1]) {
      g.push().move(s * .009, .42, -.122).rotX(.5).slab(-.007, -.03, -.004, .007, .012, .004, .002).pop()
    }
    g.set(STEEL, bare, { rust: .3, grow: 0 }).push().move(0, -.16, 0).rotX(-.28).slab(-.017, -.055, -.004, .017, .004,
      .005, .002).pop()
  } else if (kind === 'colt') {
    if (slide) {
      S()
      plate(g, SHAPE.colt.slide, .0118, .0035)
      bright().cyl([0, .055, -.156], [0, .055, -.149], .0088, .0088, 18).cyl([0, .055, -.158], [0, .055, -.15], .0066,
        .0066, 16)
      dark().cyl([0, .055, -.1586], [0, .055, -.157], .0047, .0047, 14)
      g.cyl([0, .0435, -.1508], [0, .0435, -.149], .0058, .0058, 12)
      dark().slab(.004, .053, -.022, .0121, .0674, .028, .001)
      bright().slab(.003, .054, -.02, .0112, .0655, .026, .002)
      S()
      if (!few) {
        for (let i = 0; i < 9; i++) {
          for (const s of [-1, 1]) {
            g.set(STEEL, steel.map(v => v * .4), NO).push().move(s * .0118, .053, .032 + i * .003).rotX(.18).slab(
              -.0003,
              -.0095,
              -.0005,
              .0003,
              .0095,
              .0005,
              0
            ).pop()
          }
        }
      }
      S().slab(-.0016, .066, -.14, .0016, .0705, -.133, .0006)
      for (const s of [-1, 1]) {
        g.slab(s > 0 ? .0018 : -.007, .066, .046, s > 0 ? .007 : -.0018, .0725, .054, .0008)
      }
    }
    // hammer, grip safety
    if (body) {
      S()
      frame()
      plate(g, SHAPE.colt.body, .0102, .0025)
      S()
      guard(g, [[-.036, .024], [-.04, .008], [-.03, -.006], [-.008, -.008], [.006, .002]])
      bright()
      plate(g, [[-.012, .018], [-.017, .004], [-.013, -.001], [-.007, .003], [-.004, .018]], .0032, .001)
      S()
      plate(g, [[.066, .042], [.063, .058], [.073, .066], [.079, .063], [.071, .057], [.074, .042]], .0038, .001)
      plate(g, [[.05, -.004], [.066, .02], [.084, .032], [.084, .036], [.07, .034], [.056, .012]], .0075, .0015)
      g.set(gm, gt, { rust: .1, grow: 0, ex: gm === CERAMIC ? 2 : 0 })
      plate(g, [[.012, .004], [.0285, -.08], [.058, -.085], [.044, -.018], [.047, .006]], .0152, .0035)
      bright()
      for (const s of [-1, 1]) {
        for (const [z, y] of [[.03, -.004], [.046, -.074]]) {
          g.cyl([s * .0146, y, z], [s * .0158, y, z], .0032, .003, 10)
        }
      }
      S()
      plate(g, [[-.01, .034], [-.01, .041], [.03, .041], [.034, .036], [.012, .033]], .0014, .0005, -.0114)
      plate(g, [[.045, .033], [.04, .042], [.056, .042], [.06, .034]], .0016, .0005, -.0114)
      bright().cyl([-.0102, .012, .013], [-.0128, .012, .013], .0034, .003, 10)
      g.set(STEEL, steel.map(v => v * .7), O).slab(-.009, -.0985, .029, .009, -.09, .066, .002)
    }
  } else if (kind === 'beretta') { // the slide is open on top: two rails with the barrel lying between them, and a block at each end
    if (slide) {
      S(.9)
      plate(g, [[-.152, .041], [-.152, .0535], [.064, .0535], [.064, .041]], .0133, .002)
      for (const s of [-1, 1]) {
        plate(g, [[-.14, .052], [-.137, .0605], [-.03, .0625], [-.018, .0685], [-.012, .052]], .0023, .001, s * .0111)
      }
      S()
      plate(g, [[-.153, .044], [-.153, .065], [-.147, .0716], [-.137, .0716], [-.131, .061], [-.129, .044]], .0135,
        .0042)
      plate(g, [[-.024, .046], [-.02, .0605], [-.011, .0712], [.054, .0712], [.0635, .0635], [.0635, .046]], .0136,
        .0046)
      if (!few) {
        for (let i = 0; i < 9; i++) {
          for (const s of [-1, 1]) {
            g.push().move(s * .0137, .0545, .0335 + i * .0029).rotX(.12).set(RUBBER, [.07, .07, .075], NO).slab(-.0005,
              -.0095, -.00055, .0005, .0095, .00055, 0).pop()
          }
        }
      }
      // the port, and what is stamped in the side
      dark().slab(.0045, .0585, -.0165, .0141, .0705, .0125, .001)
      S(.8).slab(.004, .0592, -.015, .0131, .0672, .0115, .0012)
      if (!few) stamp(g, -.0137, .0535, -.118, 15, .0021)
      S().slab(-.0016, .069, -.147, .0016, .0748, -.139, .0006)
      for (const s of [-1, 1]) {
        g.slab(s > 0 ? .0019 : -.0076, .07, .046, s > 0 ? .0076 : -.0019, .0762, .054, .0008)
      }
      g.set(CERAMIC, [.92, .9, .82], clear).cyl([0, .073, -.1392], [0, .073, -.1387], .0011, .0011, 8)
      for (const s of [-1, 1]) {
        g.cyl([s * .0047, .0732, .0538], [s * .0047, .0732, .0543], .0011, .0011, 8)
      }
      S(.85).cyl([-.0163, .0605, .0245], [.0163, .0605, .0245], .0056, .0056, 16)
      for (const s of [-1, 1]) {
        plate(g, [[.0245, .055], [.0215, .0655], [.029, .0662], [.0435, .0608], [.044, .0568]], .0016, .0007, s * .0158)
      }
      g.set(CERAMIC, [.9, .06, .04], clear).cyl([-.0139, .0685, .0335], [-.0143, .0685, .0335], .0016, .0016, 8)
    }
    if (body) {
      blued(1.3)
      g.cyl([0, .0615, -.1655], [0, .0615, .0], .0074, .0074, 24).cyl([0, .0615, -.168], [0, .0615, -.1655], .0066,
        .0074, 24)
      dark().cyl([0, .0615, -.1686], [0, .0615, -.1675], .0047, .0047, 14)
      S().cyl([0, .0452, -.1545], [0, .0452, -.14], .0048, .0048, 14)
      frame()
      plate(g, SHAPE.beretta.body, .0124, .0034)
      guard(g, [[-.05, .025], [-.059, .0135], [-.0605, .004], [-.054, -.004], [-.03, -.0075], [.004, -.004]], .0031)
      bright()
      plate(g, [[-.018, .02], [-.027, .005], [-.021, -.002], [-.014, .004], [-.008, .02]], .0034, .0014)
      S(1.1).tube(
        Array.from({ length: 15 },
          (_, i) => [0, .0635 + Math.cos(i * .4488) * .0056, .0745 + Math.sin(i * .4488) * .0056]),
        .0025,
        8
      ).slab(-.003, .044, .066, .003, .06, .0745, .001)
      S()
      plate(g, [[-.012, .033], [-.013, .0395], [.022, .0405], [.027, .0355], [.01, .0335]], .0015, .0006, -.0137)
      for (const s of [-1, 1]) {
        g.cyl([s * .0122, .0335, -.052], [s * .0139, .0335, -.052], .0034, .0032, 12)
      }
      g.slab(-.0148, .0315, -.053, -.0136, .0355, -.043, .0006)
      const F = gt.map(v => v * .85)
      g.set(gm, F, { rust: .05, grow: 0 })
      for (const s of [-1, 1]) {
        plate(g, [[.0125, .006], [.0275, -.084], [.0595, -.089], [.0455, -.022], [.0465, .008]], .0034, .0024,
          s * .0138)
      }
      if (!few) {
        for (const s of [-1, 1]) {
          for (const q of [-1, 1]) {
            for (let i = 0; i < 9; i++) {
              g.set(gm, gt.map(v => v * .42), NO).push().move(s * .0171, -.012 - i * .0083, .0305 + i * .0017).rotX(
                q * .55 - .1
              ).slab(-.0003, -.0005, -.0112, .0003, .0005, .0112, 0).pop()
            }
          }
        }
      }
      for (const s of [-1, 1]) {
        g.set(CERAMIC, [.1, .1, .105], clear).cyl([s * .0168, -.034, .0375], [s * .0177, -.034, .0375], .0062, .006, 18)
        S(1.5).cyl([s * .0168, -.034, .0375], [s * .01785, -.034, .0375], .0042, .004, 3)
        for (const [z, y] of [[.029, -.003], [.0475, -.077]]) {
          S(1.4).cyl([s * .0165, y, z], [s * .0178, y, z], .0031, .0028, 12)
          dark().slab(s * .01782 - .0002, y - .0024, z - .0004, s * .01782 + .0002, y + .0024, z + .0004, 0)
        }
      }
      // ribs on the front of the grip
      if (!few) {
        for (let i = 0; i < 9; i++) {
          frame(.6).push().move(0, -.022 - i * .0065, .0095 + i * .00155).slab(-.0085, -.0006, -.0006, .0085, .0006,
            .0008, 0).pop()
        }
      }
      g.set(CERAMIC, [.1, .1, .11], clear).slab(-.0112, -.108, .026, .0112, -.097, .073, .003)
      S().tube(
        Array.from({ length: 9 },
          (_, i) => [0, -.103 - Math.sin(i * .3927) * .009, .07 - Math.cos(i * .3927) * .007 + .004]),
        .0014,
        6
      )
    }
  } else if (kind === 'mac') { // a steel box with a pipe in it
    // the knob on top, which goes back and forth with the bolt
    if (slide) {
      S().cyl([0, .082, -.042], [0, .094, -.042], .006, .006, 14).cyl([0, .094, -.042], [0, .1, -.042], .0095, .0085,
        16)
    }
    if (body) {
      S()
      frame(1.3)
      plate(g, SHAPE.mac.body, .0195, .0035)
      S()
      S(.85).slab(-.0202, .034, -.114, .0202, .054, .111, .002)
      for (const z of [-.1, .098]) {
        for (const s of [-1, 1]) {
          bright().cyl([s * .0195, .044, z], [s * .0213, .044, z], .003, .003, 8)
        }
      }
      S().cyl([0, .058, -.152], [0, .058, -.113], .0098, .0098, 16)
      if (!few) {
        for (let i = 0; i < 9; i++) {
          g.cyl([0, .058, -.15 + i * .0036], [0, .058, -.1485 + i * .0036], .0108, .0108, 14)
        }
      }
      dark().cyl([0, .058, -.1528], [0, .058, -.151], .0058, .0058, 14)
      dark().slab(.0125, .058, -.03, .0199, .077, .028, .001)
      bright().slab(.012, .06, -.026, .0193, .075, .02, .002)
      dark().slab(-.0035, .0828, -.075, .0035, .0838, .05, 0)
      S()
      plate(g, [[-.112, .083], [-.112, .094], [-.106, .098], [-.1, .083]], .0016, .0005)
      for (const s of [-1, 1]) {
        plate(g, [[.09, .083], [.092, .097], [.1, .097], [.104, .083]], .0014, .0005, s * .008)
      }
      g.slab(-.009, .083, .096, .009, .0935, .0985, .0005)
      S(.8)
      plate(g, [[-.022, .034], [-.022, -.06], [-.018, -.064], [.028, -.064], [.03, -.058], [.03, .034]], .0155, .003)
      if (!few) {
        for (let i = 0; i < 8; i++) {
          for (const s of [-1, 1]) {
            S(.5).slab(s * .0155 - .0005, -.05 + i * .009, -.016, s * .0155 + .0005, -.0465 + i * .009, .025, 0)
          }
        }
      }
      S()
      guard(g, [[-.068, .036], [-.072, .012], [-.062, -.003], [-.034, -.004], [-.021, .0]])
      plate(g, [[-.042, .036], [-.048, .012], [-.042, .008], [-.037, .014], [-.032, .036]], .003, .001)
      // wire stock pushed in, a loop of webbing to hold on to
      for (const s of [-1, 1]) {
        g.tube(
          curve([[s * .012, .042, .1], [s * .012, .042, .128], [s * .013, .038, .136], [s * .013, -.004, .139]], 12),
          .0024,
          6
        )
      }
      g.cyl([-.014, -.004, .139], [.014, -.004, .139], .0026, .0026, 7)
      g.set(FABRIC, [.34, .36, .26], NO)
      g.tube(
        curve([[0, .034, -.108], [.006, .004, -.116], [.004, -.04, -.108], [-.004, -.04, -.098], [-.006, .0, -.092], [0,
          .034, -.1]], 16),
        .0032,
        6
      )
    }
  } else { // mostly plastic
    // the handle he cocks it with
    if (slide) {
      S().slab(-.012, .083, .128, .012, .0905, .15, .002).slab(-.019, .0835, .14, .019, .09, .15, .002)
    }
    if (body) {
      const P = () => g.set(gm, gt, { rust: .08, grow: 0 })
      P()
      plate(g, SHAPE.mp7.body, .021, .005)
      plate(g, [[-.02, .024], [-.012, -.08], [.036, -.086], [.034, -.02], [.05, .012], [.056, .026]], .0165, .005)
      P()
      g.slab(-.0225, .046, -.21, .0225, .052, .128, .0015)
      S().slab(-.0118, .079, -.2, .0118, .0855, .126, .001)
      for (let i = 0; i < (few ? 0 : 26); i++) {
        S(1.15).slab(-.0108, .0855, -.197 + i * .0124, .0108, .0888, -.1905 + i * .0124, .0004)
      }
      S().cyl([0, .06, -.262], [0, .06, -.22], .0082, .0082, 14).cyl([0, .06, -.285], [0, .06, -.25], .0112, .0112, 16)
      for (let i = 0; i < 4; i++) {
        for (const s of [-1, 1]) {
          dark().slab(s * .0108 - .001, .057, -.281 + i * .0075, s * .0108 + .001, .063, -.277 + i * .0075, 0)
        }
      }
      dark().cyl([0, .06, -.2857], [0, .06, -.284], .0062, .0062, 14).slab(.016, .056, -.03, .0214, .073, .022, .001)
      P()
      plate(g, [[-.186, .036], [-.182, -.052], [-.176, -.058], [-.158, -.058], [-.152, -.05], [-.144, .036]], .0135,
        .005)
      if (!few) {
        for (let i = 0; i < 6; i++) {
          g.set(gm, gt.map(v => v * .7), NO).slab(-.0142, -.044 + i * .011, -.176, .0142, -.041 + i * .011, -.158,
            .0005)
        }
      }
      P()
      guard(g, [[-.074, .032], [-.078, .012], [-.066, -.004], [-.034, -.006], [-.018, .0]], .0032)
      S(.8)
      plate(g, [[-.04, .024], [-.048, .004], [-.042, .0], [-.036, .005], [-.03, .024]], .0034, .001)
      for (const s of [-1, 1]) {
        g.cyl([s * .013, .056, .1], [s * .013, .056, .165], .0034, .0034, 8)
      }
      P()
      plate(g, [[.158, .078], [.176, .078], [.18, .06], [.178, -.012], [.17, -.018], [.16, .02]], .0165, .005)
      S().cyl([-.024, .03, .012], [.024, .03, .012], .005, .005, 10).slab(-.0265, .026, -.004, -.0225, .033, .013, .001)
      // a red dot sight: a short tube with glass at both ends
      S().slab(-.012, .0885, -.045, .012, .096, .012, .002)
      g.set(RUBBER, [.3, .31, .33], NO).cyl([0, .112, -.044], [0, .112, .012], .0185, .0185, 24, false)
      g.sheet(24, 1, (u, v) => {
        const a = u * Math.PI * 2
        return [Math.cos(a) * .0162, .112 + Math.sin(a) * .0162, .013 - v * .058]
      })
      for (const [z, r] of [[-.044, .0024], [.012, .0024], [-.03, .0012], [-.004, .0012]]) {
        g.push().move(0, .112, z).tube(
          Array.from({ length: 29 }, (_, i) => [Math.cos(i * .2244) * .0175, Math.sin(i * .2244) * .0175, 0]),
          r,
          6
        ).pop()
      }
      S().cyl([.016, .113, -.012], [.024, .113, -.012], .006, .0055, 12)
      g.set(GLOW, [1, .06, .03], { ex: 1, ...NO }).cyl([0, .112, -.04], [0, .112, -.0398], .00055, .00055, 6)
    }
  }
  g.wear = worn
  g.solid = was
  if (!part && kind !== 'crowbar') magGeo(kind, g, skin)
  return g
}

export function shadow(g, kind) { // the painted outline where one used to hang
  if (kind === 'crowbar') return
  const A = SHAPE[kind]
  plate(g, A.body, .0006, 0)
  if (A.slide) plate(g, A.slide, .0006, 0)
  if (kind === 'mac') {
    plate(g, [[-.022, .034], [-.018, -.162], [.024, -.162], [.03, .034]], .0006, 0)
  }
  if (kind === 'mp7') {
    plate(g, [[-.02, .024], [-.012, -.152], [.034, -.152], [.056, .026]], .0006, 0)
    plate(g, [[-.186, .036], [-.18, -.056], [-.154, -.056], [-.144, .036]], .0006, 0)
  }
}

// A hand round something upright, in the frame of the grip: w and d are half its width and depth, m -1 makes it a left
// hand. It wears a leather work glove with the
// fingertips cut off, and the sleeve of the suit he woke up in. arm: where the elbow is
// small things need a finer weave
const SKIN = [.6, .335, .235]
const GLOVE = [2.5, 1.5, .9]

const fine = (g, k, f) => {
  const a = g.n
  f()
  for (let i = a * 2; i < g.n * 2; i++) g.uv[i] *= k
}

// only: 'hand' or 'arm', when the wrist has to bend
export function hand(g, { w, d, m = 1, trigger, arm = [.1, -.16, .42], y0 = 0, close = 0, only }) {
  const was = g.solid
  g.solid = false
  const low = g.low
  const n = low ? 6 : 11
  const p = (x, y, z) => [m * x, y + y0, z]
  const leather = (k = 1) => g.set(RUBBER, GLOVE.map(v => v * k), { rust: .12, grow: 0 })
  const skin = (k = 1) => g.set(PAPER, SKIN.map((v, i) => v * (i ? k : Math.sqrt(k))), { rust: 0, grow: 0, ex: 99 })
  // rows: middle x y z, half thickness, half height, and which way the thickness points (x, z)
  const loft = (rows, nu = 18) =>
    g.sheet(nu, rows.length * (low ? 1 : 3), (u, v) => {
      const k = Math.min(rows.length - 1.0001, v * (rows.length - 1))
      const i = k | 0
      const t = k - i
      const at = j => rows[Math.max(0, Math.min(rows.length - 1, j))]
      const L = q => {
        const a = at(i - 1)[q]
        const b = at(i)[q]
        const c = at(i + 1)[q]
        const e = at(i + 2)[q]
        return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t * t * t)
      }
      const a = -m * u * Math.PI * 2
      const c = Math.cos(a)
      const s = Math.sin(a)
      const sq = v => Math.sign(v) * Math.pow(Math.abs(v), .8)
      return [m * L(0) + m * (sq(c) * L(3)) * L(5) + 0, y0 + L(1) + sq(s) * L(4), L(2) + sq(c) * L(3) * L(6)]
    }, 1)
  const finger = (path, r, split, nail) => {
    const C = curve(path, low ? 7 : 16)
    const N = C.length - 1
    const k = Math.round(N * split)
    const at = t => r * (1 - .2 * t + .1 * Math.max(0, 1 - Math.abs(t - .46) * 7))
    leather().tube(C.slice(0, k + 1), t => at(t * split) + .0013, n)
    leather(.7).tube(C.slice(k - 1, k + 1), () => at(split) + .0028, n)
    skin().tube(C.slice(k - 1), t => at(split + t * (1 - split)), n)
    const e = C[N]
    skin(.96).blob(e[0], e[1], e[2], r * .8, r * .8, r * .8, low ? 6 : 10, 0)
    if (!low && nail) {
      const f = C[N - 1]
      const q = [0, 1, 2].map(i => (e[i] - f[i]) * .5)
      const L = Math.hypot(...q) || 1
      g.set(PAPER, [SKIN[0] * 1.16, SKIN[1] * 1.22, SKIN[2] * 1.3], { rust: 0, grow: 0, ex: 99 }).blob(
        e[0] - m * r * .5 + q[0] / L * .001,
        e[1],
        e[2] + q[2] / L * .001,
        r * .42,
        r * .55,
        r * .74,
        9,
        0
      )
    }
    return [C[N - 1], e]
  }
  const X = w + .0085 - close
  const Z = d + .0085 - close
  const R = [.0094, .0093, .0088, .0076]
  if (only !== 'arm') {
    for (let i = trigger ? 1 : 0; i < 4; i++) {
      const y = -.004 - i * .0195
      const r = R[i]
      const e = i === 3 ? .006 : 0
      finger([p(X + .006, y, Z * .55), p(X + .005, y - .001, -Z * .45), p(X * .62, y - .002, -Z - .004),
        p(-X * .35, y - .002, -Z - .003), p(-X - .001, y - .001, -Z * .45 + e), p(-X - .002, y, Z * .2 + e)], r, .52, 1)
    }
    if (trigger) {
      finger([p(X + .006, .0, Z * .4), p(X + .003, .012, -Z - .004), p(X * .8, .016, -Z - .024),
        p(.004, .012, trigger - .002), p(-.006, .01, trigger)], R[0], .5)
    }
    // the back of the hand, from the knuckles to the wrist
    leather()
    loft([[X + .003, -.031, -Z * .55, .001, .03, 1, 0], [X + .0045, -.031, -Z * .42, .009, .04, 1, 0], [X + .005, -.031,
      Z * .4, .0125, .0425, 1, .1], [X + .001, -.032, Z + .012, .0165, .0405, .92, .4], [X - .012, -.036, Z + .036,
      .0185, .034, .86, .5], [X - .02, -.043, Z + .058, .0205, .0275, .88, .46], [X - .022, -.05, Z + .074, .0225, .026,
      .9, .4]], 20)
    for (let i = trigger ? 1 : 0; i < 4; i++) {
      leather(1.05).blob(m * (X + .0095), y0 - .003 - i * .0195, -Z * .42, .0065, .0088, .0105, low ? 6 : 10, 0)
    }
    // the ball of the thumb behind the grip
    leather().blob(m * (w * .3), y0 - .02, Z + .0095, .0165, .032, .0145, low ? 7 : 14, 0)
    // and the heel of the hand, which covers the rest of its back
    if (trigger) {
      leather(.96).blob(m * (w * .45), y0 - .053, Z + .0085, .0172, .033, .0135, low ? 7 : 14, 0)
    }
    const T = finger([p(X * .75, -.012, Z + .017), p(.002, .006, Z + .015), p(-X - .003, .011, Z * .55),
      p(-X - .0055, .013, -Z * .45), p(-X - .004, .013, -Z - .012)], .0112, .56)
    skin(1.12).blob(T[1][0] - m * .0052, T[1][1], T[1][2] + .001, .0035, .0052, .0068, low ? 5 : 9, 0)
  }
  // strap at the wrist, sleeve, and its rolled edge
  const W = [X - .022, -.05, Z + .074]
  const E = arm
  const A = t => [m * (W[0] + (E[0] - W[0]) * t), y0 + W[1] + (E[1] - W[1]) * t, W[2] + (E[2] - W[2]) * t]
  if (only !== 'arm') {
    leather(.8).tube(only ? [A(-.03), A(0), A(.022)] : [A(-.02), A(.03), A(.08)], only ? t => .0262 + t * .0022 : .0268,
      low ? 9 : 18)
  }
  if (only !== 'arm') {
    g.set(STEEL, [1.2, 1.1, .85], { rust: .2, grow: 0 }).blob(A(.03)[0] + m * .025, A(.03)[1] + .008, A(.03)[2], .004,
      .005, .006, 8, 0)
  }
  if (only === 'hand') {
    g.solid = was
    return g
  }
  skin()
  if (only) g.blob(...A(0), .0245, .0245, .0245, low ? 8 : 18, 0)
  g.tube([A(only ? 0 : -.04), A(.14)], .0235, low ? 9 : 16)
  const c0 = [.42, .5, .55]
  fine(g, 4, () => {
    g.set(FABRIC, c0, { rust: .1, grow: 0 }).tube(
      Array.from({ length: low ? 9 : 26 }, (_, i, q = low ? 8 : 25) => A(.1 + i / q * .95)),
      t => .031 + t * .02 + Math.sin(t * 46 + Math.sin(t * 17) * 2) * .0013 * (1 - t * .5) + (t < .05 ? .002 : 0),
      low ? 10 : 22
    )
    g.set(FABRIC, c0.map(v => v * .8), { rust: .1, grow: 0 }).tube([A(.092), A(.104), A(.15)], t => .036, low ? 10 : 20)
    g.set(FABRIC, [.75, .3, .12], { rust: .1, grow: 0 }).tube([A(.158), A(.17)], .0342, low ? 10 : 20)
  })
  g.solid = was
  return g
}

// Gun and hand, the way he carries it
// of the hand on the crowbar, seen from the grip
export const WRIST = [-.0015, -.015, .0945]
export const ELBOW = [.03, -.165, .36]

export function held(kind, g, only) {
  const G = GUNS[kind]
  const [w, d] = G.grip
  g.push()
  if (kind === 'crowbar') {
    g.move(0, .035, 0)
    hand(g, { w, d, arm: [.03, -.2, .36], only })
  } else {
    const z = { colt: .031, beretta: .031, mac: .004, mp7: .014 }[kind]
    const y = { colt: .008, beretta: .008, mac: .016, mp7: .012 }[kind]
    g.move(0, y, z).rotX(G.tilt)
    hand(g, { w, d, trigger: { colt: -.046, beretta: -.052, mac: -.05, mp7: -.058 }[kind], arm: [.07, -.2, .4] })
  }
  g.pop()
  return g
}

// The left hand: under the barrel of the big ones, and what loads all of them. fore: where it rests; foot: the lower
// end of the magazine; well: the lower end of the grip; bolt: what it pulls
export const LEFT = {
  colt: { foot: [0, -.099, .045], well: -.099, bolt: [0, .052, .036] },
  beretta: { foot: [0, -.104, .0455], well: -.106, bolt: [0, .055, .036] },
  mac: { fore: [0, -.002, -.105], foot: [0, -.166, .003], well: -.064, bolt: [0, .097, -.042] },
  mp7: { fore: [0, .022, -.166], foot: [0, -.157, .01], well: -.086, bolt: [0, .087, .14] }
}

export const left = (kind, g) =>
  hand(g, { m: -1,
    ...{ colt: { w: .011, d: .0165, arm: [.12, -.13, .48] }, beretta: { w: .0125, d: .017, arm: [.12, -.13, .48] },
      mac: { w: .009, d: .013, arm: [.18, -.17, .5] }, mp7: { w: .0135, d: .017, arm: [.17, -.19, .5] } }[kind] }) && g

// What hangs along the walls of an armoury. Origin at the foot of the wall, z out into the room
const DRAB = [.42, .47, .36]
const OK = { rust: .3, grow: .12 }

// text, body and the props' own surface are handed in, so this file stays free of the big ones
const ARM = {
  // a board with a painted outline for every gun, a shutter above it, drawers below
  rack(c, text) {
    const { g, r } = c
    const was = g.solid
    g.push().move(0, 0, .12)
    g.solid = true
    g.set(PANEL, DRAB, OK).slab(-1.42, .6, -.12, 1.42, 2.3, .02, .01)
    g.set(PANEL, [.5, .53, .5], OK).slab(-1.4, .66, .02, 1.4, 2.12, .06, .01)
    g.solid = false
    g.set(STEEL, [.55, .56, .56], OK)
    for (const x of [-1.42, 1.42]) g.slab(x - .03, .6, .01, x + .03, 2.16, .3, .008)
    g.set(PANEL, DRAB, OK).slab(-1.47, 2.12, .01, 1.47, 2.38, .32, .02)
    const d = r.r(.02, .22)
    for (let i = 0; i < d / .045; i++) {
      g.set(STEEL, [.8, .8, .78], OK).slab(-1.39, 2.12 - i * .045 - .043, .262, 1.39, 2.12 - i * .045, .275, .006)
    }
    text(g, ['WATCH 1', 'WATCH 2', 'WATCH 3', 'RESERVE'][(c.boards = (c.boards ?? -1) + 1) % 4], 0, 2.25, .322, .085, [
      .8,
      .78,
      .66
    ], { ink: 1, width: .7 })
    const on = c.lampState(.8)
    if (on && !c.board) {
      c.board = 1
      c.lamp([0, 1.95, .55], [.42, .47, .48], on, 4)
    }
    g.set(M.LAMP, on ? [.8, .92, 1] : [.1, .1, .1], { ex: on }).slab(-1.2, 2.095, .1, 1.2, 2.119, .13, .004)
    let n = r.i(1, 60)
    for (const [y, L, w] of [[1.72, ['mp7', 'mac'], .56], [1.32, ['mac', 'mp7'], .56], [.9, ['beretta', 'colt'], .4]]) {
      const m = Math.floor(2.7 / w)
      for (let i = 0; i < m; i++) {
        const x = (i - (m - 1) / 2) * w
        const k = L[y < 1 ? +(i > 3) : 0]
        const there = r.chance(.3)
        const f = r.i(0, 2)
        const tag = r.chance(.5)
        const at = z => g.push().move(x, y, z).rotY(Math.PI / 2)
        g.set(PAPER, [.13, .19, .18], clear)
        at(.0612)
        shadow(g, k)
        g.pop()
        g.set(STEEL, [1.1, 1.1, 1.05], OK)
        for (const q of [-.03, .05]) {
          g.cyl([x + q, y + .026, .06], [x + q, y + .026, .115], .0045, .0045, 7).cyl([x + q, y + .026, .113], [x + q,
            y + .036, .117], .0045, .003, 6)
        }
        g.set(PANEL, [.95, .78, .24], OK).slab(x - .035, y + .128, .06, x + .035, y + .158, .064, .002)
        text(g, String(n + i).padStart(3, '0'), x, y + .143, .0645, .02, [.95, .78, .24], { ink: 1, pad: 0 })
        if (there) {
          at(.088)
          g.rng.apart(() => gunGeo(k, g, f))
          g.pop()
          if (tag) {
            g.push().move(x + .005, y - .02, .118).rotZ(r.r(-.15, .15))
            g.set(PAPER, [.85, .16, .1], clear).slab(-.018, -.085, 0, .018, -.02, .0012, 0)
            g.set(FABRIC, [1, .9, .7], NO).cyl([0, -.022, .001], [0, .03, -.004], .0009, .0009, 4, false)
            g.pop()
          }
        }
      }
      n += m
    }
    g.solid = true
    g.set(PANEL, DRAB, OK).slab(-1.4, 0, .02, 1.4, .6, .46, .015)
    g.solid = false
    for (let i = 0; i < 4; i++) {
      for (const y of [.06, .33]) {
        const x = -1.36 + i * .685
        g.set(PANEL, DRAB.map(v => v * 1.2), OK).slab(x, y, .455, x + .665, y + .245, .478, .008)
        g.set(STEEL, [1.2, 1.15, 1], OK).slab(x + .26, y + .16, .476, x + .405, y + .18, .498, .006)
        g.set(PAPER, [1, .95, .82], clear).slab(x + .27, y + .195, .478, x + .395, y + .222, .4795, 0)
      }
    }
    g.set(RUBBER, [.7, .8, .7], OK).slab(-1.36, .6, .05, 1.36, .606, .45, .002)
    g.solid = was
    g.hit(0, 1.2, .2, 2.86, 2.4, .42)
    c.use('look', [0, 1.4, .3], { what: 'gunboard', label: 'The gun board' })
    c.surf([-.7, .612, .3])
    c.surf([.7, .612, .3])
    g.pop()
  },
  vests(c, text, body) { // what the watch wore
    const { g, r } = c
    const was = g.solid
    g.solid = false
    g.set(STEEL, [.9, .9, .88], OK)
    for (const y of [1.62, 1.93]) g.cyl([-1.3, y, .3], [1.3, y, .3], .016, .016, 10)
    for (const x of [-1.3, 0, 1.3]) {
      for (const y of [1.62, 1.93]) {
        g.cyl([x, y, .02], [x, y, .3], .014, .014, 8).cyl([x, y, .02], [x, y, .03], .04, .04, 12)
      }
    }
    g.set(STEEL, [.7, .7, .68], OK).slab(-1.32, 1.94, .06, 1.32, 1.96, .4, .004)
    for (let i = 0; i < 4; i++) {
      const x = -.98 + i * .65
      text(g, 'POST ' + (i + 1), x, 1.79, .022, .05, [.8, .78, .66], { ink: 1 })
      if (r.chance(.3)) {
        g.set(STEEL, [1, 1, 1], OK).tube(curve([[x - .19, 1.47, .3], [x, 1.55, .3], [x + .19, 1.47, .3]], 9), .006, 6)
          .cyl([x, 1.55, .3], [x, 1.64, .3], .004, .004, 6)
      } else {
        g.push().move(x, 0, .29).rotY(r.r(-.14, .14))
        const t = r.pick([[.24, .29, .36], [.3, .33, .26], [.24, .29, .36]])
        fine(g, 4, () => {
          g.set(FABRIC, t, { rust: .15, grow: .06 })
          body(g, 0, 0, 0, [[.98, .17, .1, 0], [1.0, .19, .115, 0], [1.2, .205, .125, .005], [1.36, .2, .12, .005], [
            1.44,
            .155,
            .1,
            0
          ], [1.5, .13, .07, 0], [1.53, .125, .045, 0]])
        })
        for (const s of [-1, 1]) {
          g.set(RUBBER, t.map(v => v * 1.6), NO).slab(s * .105 - .03, 1.42, -.075, s * .105 + .03, 1.56, .075, .02)
        }
        g.set(RUBBER, t.map(v => v * 1.7), NO)
        for (let k = 0; k < 3; k++) {
          g.slab(-.15 + k * .105, 1.04, .1, -.06 + k * .105, 1.17, .155, .012).slab(-.152 + k * .105, 1.13, .1,
            -.058 + k * .105, 1.18, .162, .006)
        }
        g.push().move(0, 1.3, .131).rotX(-.04)
        g.set(PAPER, [.8, .78, .68], clear).slab(-.115, -.027, 0, .115, .027, .003, .001)
        text(g, 'WATCH', 0, 0, .0035, .036, [.8, .78, .68], { ink: 1, pad: 0 })
        g.pop()
        g.set(STEEL, [1, 1, 1], OK).cyl([0, 1.52, 0], [0, 1.64, .01], .004, .004, 6)
        g.pop()
      }
      if (r.chance(.7)) {
        g.push().move(x + r.r(-.05, .05), 1.96, .23).rotY(r.r(-.5, .5))
        g.set(CERAMIC, r.pick([[.25, .3, .36], [.32, .35, .28], [.85, .85, .8]]), { rust: .15, grow: .05, ex: 4 }).blob(
          0,
          .035,
          0,
          .122,
          .128,
          .142,
          18,
          0,
          true
        ).cyl([0, .012, 0], [0, .04, 0], .124, .122, 20, false)
        g.set(RUBBER, [.3, .3, .3], NO).slab(-.1, .035, .118, .1, .052, .15, .006)
        g.set(CERAMIC, [.07, .08, .09], clear).push().move(0, .085, .118).rotX(-.35).slab(-.095, -.035, 0, .095, .045,
          .02, .012).pop()
        g.pop()
      }
      if (r.chance(.6)) {
        for (const s of [-1, 1]) {
          g.push().move(x + s * .075, 0, .24).rotY(s * -.1 + r.r(-.1, .1))
          g.set(RUBBER, [.35, .32, .3], OK).slab(-.045, 0, -.13, .045, .03, .15, .012).slab(-.04, .025, -.12, .04, .1,
            .1, .03).slab(-.042, .09, -.12, .042, .27, .0, .028).blob(0, .045, .1, .043, .04, .05, 10, 0)
          g.pop()
        }
      }
    }
    g.solid = was
    g.hit(0, 1, .22, 2.7, 2.1, .4)
  },
  rounds(c, text) { // cartridges by the case
    const { g, r } = c
    const was = g.solid
    g.solid = true
    g.set(STEEL, [.62, .66, .62], OK)
    for (const x of [-1.3, 0, 1.3]) {
      for (const z of [.05, .43]) g.slab(x - .02, 0, z - .02, x + .02, 2.05, z + .02, .004)
    }
    for (const y of [.12, .68, 1.24, 1.8]) g.slab(-1.32, y, .03, 1.32, y + .03, .46, .004)
    g.solid = false
    for (const y of [.15, .71, 1.27]) {
      for (let x = -1.22; x < 1.1;) {
        const q = r.f()
        const w = q < .55 ? .34 : .22
        if (x < 0 && x + w > -.03) {
          x = .06
          continue
        }
        if (r.chance(.32)) {
          x += w + r.r(.03, .2)
          continue
        }
        const n = r.i(1, 3)
        for (let i = 0; i < n; i++) {
          g.push().move(x + w / 2, y + i * (q < .55 ? .152 : .17), .25).rotY(r.r(-.05, .05))
          if (q < .55) {
            const t = [1, .74, .46].map(v => v * r.r(.8, 1.05))
            g.set(TIMBER, t, { rust: 0, grow: .04 }).slab(-.165, 0, -.13, .165, .15, .13, .006)
            g.set(TIMBER, t.map(v => v * .8), { rust: 0, grow: .04 })
            for (const s of [-.13, .1]) g.slab(s, 0, .13, s + .03, .15, .142, .003)
            text(g, i & 1 ? '9 MM' : '.45', -.015, .078, .1312, .05, [.8, .6, .4], { ink: 1, pad: 0 })
          } else {
            g.set(PANEL, DRAB.map(v => v * 1.1), OK).slab(-.1, 0, -.15, .1, .145, .15, .01).slab(-.105, .145, -.155,
              .105, .166, .155, .006)
            g.set(STEEL, [1, 1, .95], OK).tube(
              curve([[-.05, .166, 0], [-.05, .172, 0], [.05, .172, 0], [.05, .166, 0]], 8),
              .004,
              5
            ).slab(-.02, .09, .15, .02, .15, .158, .003)
            text(g, '9 MM', 0, .055, .1512, .035, [.85, .72, .2], { ink: 1, pad: 0 })
          }
          g.pop()
        }
        x += w + r.r(.02, .06)
      }
    }
    if (r.chance(.6)) {
      g.push().move(r.r(-.9, .9), 1.83, .22)
      for (let i = 0; i < 24; i++) {
        g.set(STEEL, [1.9, 1.35, .6], NO).cyl([-.1 + (i % 8) * .013, 0, (i >> 3) * .013], [-.1 + (i % 8) * .013, .019,
          (i >> 3) * .013], .0049, .0049, 8).set(STEEL, [1.6, .8, .5], NO).cyl([-.1 + (i % 8) * .013, .019,
            (i >> 3) * .013], [-.1 + (i % 8) * .013, .028, (i >> 3) * .013], .0044, .002, 7)
      }
      g.pop()
    }
    g.solid = was
    g.hit(0, 1, .24, 2.7, 2, .46)
    c.surf([-.6, 1.84, .28])
  }
}

export { ARM }
