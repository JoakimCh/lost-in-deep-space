// The walkers: what goes about the ship on two feet. Too tall, too thin, arms that reach the knees. What they are is
// never said.
// Built standing straight up; the bending is done by POSE from a few numbers. Measures are in metres before the size of
// its kind.
import { pose } from '../render/poses.js'
import { M, curve } from './geo.js'
import { body } from './shops.js'
import { inst, start } from '../game/insects.js'

// hp, size, walking and running speed, what a blow costs, how sharp its senses are
export const KINDS = {
  lean: { hp: 420, s: 1, walk: 1.05, run: 3.25, dmg: 26, keen: 1 },
  // quick, thin-skinned, notices more
  pale: { hp: 300, s: .93, walk: 1.3, run: 3.6, dmg: 20, keen: 1.3 },
  // slow, grown over, hard to bring down
  old: { hp: 780, s: 1.09, walk: .82, run: 2.75, dmg: 38, keen: .8 }
}

const HIP = 1.1
const KNEE = .57
const SH = 1.72
const ELB = 1.24
const NECK = 1.8
// rig.x: 0 torso, 1 head, 2 leg, 3 arm; rig.y: -1 or 1 for the side; rig.z: how far a point follows the knee or elbow,
// rig.w: the hip or shoulder.
// ia.x step, ia.y 0-1 how fast it goes, ia.z head turned (-1..1) + 4 * sixteenths of stooping, ia.w 0..1 arms going up
// and forward, below 0 falling down dead
const R = (oy, oz, a) => `
  {
    let c = cos(${a});
    let s = sin(${a});
    let y = q.y - (${oy}) * k;
    let z = q.z - (${oz}) * k;
    q.y = (${oy}) * k + c * y - s * z;
    q.z = (${oz}) * k + s * y + c * z;
  }
`

export const POSE = `
  fn posef(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f {
    var q = p;
    let k = 1. - isN;
    let n4 = floor((a.z + 2.) * .25);
    let turn = a.z - 4. * n4;
    let dead = clamp(-a.w, 0., 1.);
    let up = clamp(a.w, 0., 1.);
    let f = smoothstep(.35, 1., dead);
    let stoop = max(n4 / 16. * (1. - f), smoothstep(0., .5, dead) * (1. - f * .9));
    let go = a.y;
    let ph = a.x + step(0., r.y) * 3.1416;
    let sw = sin(ph);
    let ln = (.2 + go * .22) * (1. - f) + stoop * .85;
    let bend = .1 + go * .12 + stoop * .8;
    let drop = (1. - cos(bend)) * 1.05;
    if (r.x > 1.5 && r.x < 2.5) {
      let kn = bend * 2. + max(0., cos(ph)) * go * .95;
      ${R(KNEE, 0, 'kn * r.z')} ${R(HIP, 0, '(-bend - sw * go * .52 - max(0., cos(ph)) * go * .3) * r.w')}
    } else {
      if (r.x > 2.5) {
        let el = -(.3 + go * .35 + stoop * .5 + up * .35 + max(0., sw) * go * .3);
        ${R(ELB, 0, 'el * r.z')} ${
  R(SH, 0, '(-.12 - ln * .8 + sw * go * .42 - up * 1.2) * r.w')
} q.x += r.y * up * .1 * r.z * k;
      } else if (r.x > .5) {
        let c = cos(turn);
        let s = sin(turn);
        let z = q.z - .1 * k;
        q = vec3f(c * q.x + s * z, q.y, c * z - s * q.x + .1 * k);
        ${R(NECK, .06, '-ln * .75 + .1 - up * .2')}
      } else {
        q.x += sin(a.x) * go * .02 * q.y * k;
      }
      ${R(HIP, 0, 'ln * smoothstep(0., .25, max(r.w, r.x))')}
    }
    q.y += (abs(sin(a.x)) * go * .035 - drop) * k;
    q *= mix(ip.w * 0. + 1., 1., isN);
    let fa = f * 1.5;
    ${R(.06, -.1, 'fa')} q.y += f * .12 * k;
    let c = cos(ip.w);
    let s = sin(ip.w);
    q = vec3f(c * q.x + s * q.z, q.y, c * q.z - s * q.x);
    return q + ip.xyz * k;
  }
`

export function walkerGeo(kind, low) {
  const g = start({ lean: 401, pale: 402, old: 403 }[kind])
  const r = g.rng
  const K = KINDS[kind]
  const thin = kind === 'pale' ? .86 : kind === 'old' ? 1.16 : 1
  const rig = []
  const n = low ? 7 : 12
  const O = { rust: kind === 'old' ? .5 : .12, grow: 0, ex: 2 }
  const skin = (v = 1) =>
    g.set(M.FUR, (kind === 'pale' ? [2, 1.85, 1.8] : kind === 'old' ? [.5, .37, .27] : [.28, .235, .25]).map(q =>
      q * v
    ), O)
  const clamp = v => Math.max(0, Math.min(1, v))
  const soft = (y, at, w) => {
    const t = clamp((at + w - y) / (2 * w))
    return t * t * (3 - 2 * t)
  }
  const mark = (n0, f) => {
    for (let i = n0; i < g.n; i++) {
      const v = f(g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2])
      for (let j = 0; j < 4; j++) rig[i * 4 + j] = v[j]
    }
  }
  let m = g.n
  const w = v => v * thin
  const torso = y => [0, 0, 0, clamp((y - .95) / .3)]
  // hips, a waist you could close your hands round, a deep narrow chest, and shoulders pushed forward
  skin()
  body(g, 0, .98, 0, [[0, .03, .04], [.04, w(.115), w(.085)], [.13, w(.128), w(.088), -.01], [.27, w(.082), w(.066),
    -.005], [.38, w(.088), w(.078), .01], [.52, w(.135), w(.112), .012], [.66, w(.158), w(.118), 0], [.76, w(.15),
    w(.09), -.012], [.83, w(.075), w(.06), .015], [.87, .02, .02, .02]], low ? 12 : 22)
  // ribs
  if (!low) {
    skin(1.35)
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const y = 1.4 + i * .052
        const a = w(.093 + i * .012)
        const d = w(.08 + i * .0085)
        g.tube(
          curve([[s * a * .5, y + .02, -d * .92], [s * a * 1.03, y + .01, -d * .2], [s * a * .82, y - .02, d * .72], [
            s * .02,
            y - .035,
            d * 1.07
          ]], 9),
          t => .0095 - Math.abs(t - .5) * .006,
          6
        )
      }
    }
  }
  // spine
  skin(1.2)
  for (let i = 0; i < 13; i++) {
    g.blob(0, 1.1 + i * .056, -w(i < 3 ? .09 : i < 6 ? .07 : .098 + Math.min(0, 9 - i) * .008), .013, .02, .02,
      low ? 5 : 7, .1)
  }
  for (const s of [-1, 1]) {
    skin(1.1)
    g.tube([[s * .02, 1.755, .07], [s * .1, 1.775, .045], [s * w(.185), 1.735, -.01]], .013, 6)
    g.blob(s * w(.185), 1.695, -.006, .056, .085, .058, low ? 7 : 11, .06)
  }
  if (kind === 'old') {
    g.set(M.BARK, [.2, .17, .14], { rust: .9, grow: .12 })
    for (let i = 0; i < (low ? 14 : 26); i++) {
      const a = r.r(1.2, 5.1)
      const y = r.r(1.32, 1.78)
      const q = .14 + (y > 1.7 ? .03 : 0)
      g.blob(Math.sin(a) * q * 1.12, y, Math.cos(a) * q * .8, r.r(.03, .065), r.r(.035, .07), r.r(.025, .05), 6, .35)
    }
  }
  mark(m, (x, y) => torso(y))
  m = g.n
  // neck and head: long skull, no face to speak of, two eyes far in
  skin()
  g.tube(curve([[0, 1.74, -.005], [0, 1.8, .05], [0, 1.86, .085]], 7), t => .046 - t * .006, n)
  for (const s of [-1, 1]) g.tube([[s * .03, 1.75, .035], [s * .024, 1.86, .1]], .009, 5)
  body(g, 0, 1.815, .11, [[0, .012, .02, .05], [.02, .032, .045, .045], [.06, .044, .068, .025], [.12, .058, .088,
    .005], [.18, .066, .1, -.02], [.235, .06, .092, -.04], [.275, .036, .06, -.055], [.29, .004, .008, -.06]],
    low ? 12 : 20)
  skin(1.15)
  for (const s of [-1, 1]) {
    g.tube(curve([[s * .012, 1.955, .197], [s * .034, 1.962, .19], [s * .058, 1.945, .15]], 6), .0085, 5)
    g.tube(curve([[s * .02, 1.9, .19], [s * .042, 1.905, .17], [s * .056, 1.925, .12]], 6), .007, 5)
  }
  g.set(M.RUBBER, [.03, .02, .02], { rust: 0, grow: 0 })
  for (const s of [-1, 1]) g.blob(s * .031, 1.93, .178, .0165, .013, .014, 8, 0)
  if (!low) {
    g.tube(curve([[-.026, 1.862, .176], [0, 1.857, .194], [.026, 1.862, .176]], 6), .0032, 5)
    skin(.8)
    for (let i = 0; i < 5; i++) {
      g.tube([[-.018 + i * .009, 1.873, .191 - Math.abs(i - 2) * .003], [-.018 + i * .009, 1.848,
        .188 - Math.abs(i - 2) * .003]], .0016, 3)
    }
  }
  g.set(M.LAMP, kind === 'pale' ? [.95, .16, .08] : kind === 'old' ? [.75, .06, .01] : [.85, .035, .015], { rust: 0,
    grow: 0, ex: 1 })
  for (const s of [-1, 1]) g.blob(s * .031, 1.931, .196, .0086, .0074, .007, 8, 0)
  mark(m, () => [1, 0, 0, 1])
  for (const s of [-1, 1]) {
    m = g.n
    skin()
    const x = s * w(.088)
    g.tube(curve([[x * .8, 1.13, 0], [x, 1.0, .005], [x * 1.12, .8, .018], [x * 1.05, .6, .012]], low ? 7 : 14), t =>
      w(.072 - t * .03), n)
    g.blob(x * 1.05, .572, .014, w(.046), .055, w(.048), low ? 7 : 11, .05)
    g.tube(curve([[x * 1.05, .57, .008], [x * 1.06, .42, -.022], [x * 1.02, .22, -.012], [x, .07, 0]], low ? 7 : 14),
      t => w(.043 + Math.sin(Math.min(1, t * 1.7) * 3.14) * .012 - t * .016), n)
    if (!low) {
      skin(.8)
      for (const [a0, d] of [[.5, 1], [2.3, 1], [4.2, 1]]) {
        g.tube(curve([1.02, .9, .76, .64].map((y, i) => {
          const q = w(.068 - i * .009)
          const b = a0 + i * .16
          return [x * (1 + i * .03) + Math.sin(b) * q, y, .012 + Math.cos(b) * q]
        }), 9), t => .0085 - t * .003, 5)
        g.tube(curve([.53, .38, .22, .1].map((y, i) => {
          const q = w([.043, .052, .038, .026][i])
          const b = a0 - i * .12
          return [x * 1.04 + Math.sin(b) * q, y, [0, -.022, -.014, 0][i] + Math.cos(b) * q]
        }), 9), .0065, 5)
      }
      skin(1.25)
      g.blob(x * 1.06, .585, w(.05), .026, .034, .018, 8, .05)
      g.tube(curve([[x * 1.35, 1.12, w(.03)], [x * 1.2, 1.155, w(.075)], [x * .45, 1.1, w(.098)]], 7), .0105, 6)
    }
    skin(1.1)
    g.blob(x, .062, -.012, .032, .045, .036, 8, .05)
    for (const [u, l] of [[-.03, .15], [0, .19], [.03, .16]]) {
      g.tube(curve([[x + u * .3, .055, 0], [x + u * .8, .04, l * .55], [x + u, .012, l]], 6), t => .021 - t * .009, 6)
      g.set(M.CERAMIC, [.06, .05, .045], { rust: 0, grow: 0, ex: 2 }).tube([[x + u, .012, l - .004], [x + u * 1.05,
        .004, l + .03]], t => .007 * (1 - t * .85), 5)
      skin(1.1)
    }
    g.tube([[x, .05, -.01], [x, .014, -.075]], t => .02 - t * .008, 6)
    mark(m, (X, y) => [2, s, soft(y, KNEE, .07), soft(y, HIP - .02, .08)])
    m = g.n
    const a = s * w(.205)
    skin()
    g.tube(
      curve([[s * w(.17), 1.735, -.005], [a, 1.66, -.01], [a * 1.1, 1.45, -.012], [a * 1.1, 1.25, -.008]],
        low ? 7 : 13),
      t => w(.05 - Math.min(t, .3) * .035 - Math.max(0, t - .3) * .006),
      n
    )
    g.blob(a * 1.1, 1.24, -.012, w(.037), .062, w(.039), low ? 7 : 10, .05)
    g.tube(curve([[a * 1.1, 1.24, -.005], [a * 1.13, 1.05, .004], [a * 1.1, .76, 0]], low ? 7 : 13), t =>
      w(.033 + Math.sin(Math.min(1, t * 2.2) * 3.14) * .008 - t * .012), n)
    if (!low) {
      skin(.8)
      for (const a0 of [.4, 2.5, 4.5]) {
        g.tube(curve([1.66, 1.52, 1.38, 1.26].map((y, i) => {
          const q = w(.042 - i * .0025)
          const b = a0 + i * .2
          return [a * (1.03 + i * .023) + Math.sin(b) * q, y, -.01 + Math.cos(b) * q]
        }), 8), .006, 5)
        g.tube(curve([1.2, 1.06, .9, .74].map((y, i) => {
          const q = w([.034, .038, .03, .021][i])
          const b = a0 - i * .3
          return [a * 1.115 + Math.sin(b) * q, y, .002 + Math.cos(b) * q]
        }), 8), .0052, 5)
      }
    }
    const h = a * 1.1
    g.blob(h, .7, .004, .022, .062, .04, low ? 7 : 11, .04)
    for (let i = 0; i < 4; i++) {
      const z = -.03 + i * .021
      const l = [.2, .235, .225, .185][i]
      skin(1.1)
      g.tube(curve([[h, .67, z], [h + s * .012, .67 - l * .45, z * 1.35], [h - s * .006, .67 - l, z * 1.5]], 7), t =>
        .0125 - t * .005, 6)
      g.set(M.CERAMIC, [.06, .05, .045], { rust: 0, grow: 0, ex: 2 }).tube([[h - s * .006, .675 - l, z * 1.5], [
        h - s * .022,
        .635 - l,
        z * 1.55
      ]], t => .0068 * (1 - t * .85), 5)
    }
    skin(1.1)
    g.tube(curve([[h, .71, .03], [h - s * .012, .64, .062], [h - s * .02, .57, .064]], 6), t => .013 - t * .005, 6)
    if (kind === 'old') {
      g.set(M.BARK, [.2, .17, .14], { rust: .9, grow: .12 })
      for (let i = 0; i < 6; i++) {
        const y = r.r(.85, 1.6)
        g.blob(h + s * .02, y, r.r(-.03, .03), .03, .05, .035, 5, .35)
      }
    }
    mark(m, (X, y) => [3, s, soft(y, ELB, .06), soft(y, SH, .06)])
  }
  for (let i = 0; i < g.n * 3; i++) g.pos[i] *= K.s
  return inst(g, rig)
}

// joints grow with the body
const grown = kind => {
  const s = KINDS[kind].s
  return s === 1 ? POSE : POSE.replace(/\((\d?\.?\d+)\) \* k/g, (_, v) => `(${(+v * s).toFixed(4)}) * k`)
}

const OF = Object.fromEntries(Object.keys(KINDS).map(k => [k, pose(grown(k))]))
export const poseFor = kind => OF[kind]
