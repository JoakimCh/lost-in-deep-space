// The walkers: what goes about the ship on two feet. Too tall, too thin, arms that reach the knees. What they are is
// never said.
// Built standing straight up; the bending is done by POSE from a few numbers. Measures are in metres before the size of
// its kind.
import { pose } from '../render/poses.js'
import { MATERIAL, curve } from './geo.js'
import { body } from './shops.js'
import { inst, start } from '../game/insects.js'

// hp, size, walking and running speed, what a blow costs, how sharp its senses are
export const KINDS = {
  lean: { health: 420, size: 1, walk: 1.05, run: 3.25, damage: 26, keen: 1 },
  // quick, thin-skinned, notices more
  pale: { health: 300, size: .93, walk: 1.3, run: 3.6, damage: 20, keen: 1.3 },
  // slow, grown over, hard to bring down
  old: { health: 780, size: 1.09, walk: .82, run: 2.75, damage: 38, keen: .8 }
}

const HIP = 1.1
const KNEE = .57
const SHOULDER = 1.72
const ELB = 1.24
const NECK = 1.8
// rig.x: 0 torso, 1 head, 2 leg, 3 arm; rig.y: -1 or 1 for the side; rig.z: how far a point follows the knee or elbow,
// rig.w: the hip or shoulder.
// ia.x step, ia.y 0-1 how fast it goes, ia.z head turned (-1..1) + 4 * sixteenths of stooping, ia.w 0..1 arms going up
// and forward, below 0 falling down dead
const turnSource = (pivotY, pivotZ, angle) => `
  {
    let c = cos(${angle});
    let s = sin(${angle});
    let y = q.y - (${pivotY}) * k;
    let z = q.z - (${pivotZ}) * k;
    q.y = (${pivotY}) * k + c * y - s * z;
    q.z = (${pivotZ}) * k + s * y + c * z;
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
      ${turnSource(KNEE, 0, 'kn * r.z')} ${
  turnSource(HIP, 0, '(-bend - sw * go * .52 - max(0., cos(ph)) * go * .3) * r.w')
}
    } else {
      if (r.x > 2.5) {
        let el = -(.3 + go * .35 + stoop * .5 + up * .35 + max(0., sw) * go * .3);
        ${turnSource(ELB, 0, 'el * r.z')} ${
  turnSource(SHOULDER, 0, '(-.12 - ln * .8 + sw * go * .42 - up * 1.2) * r.w')
} q.x += r.y * up * .1 * r.z * k;
      } else if (r.x > .5) {
        let c = cos(turn);
        let s = sin(turn);
        let z = q.z - .1 * k;
        q = vec3f(c * q.x + s * z, q.y, c * z - s * q.x + .1 * k);
        ${turnSource(NECK, .06, '-ln * .75 + .1 - up * .2')}
      } else {
        q.x += sin(a.x) * go * .02 * q.y * k;
      }
      ${turnSource(HIP, 0, 'ln * smoothstep(0., .25, max(r.w, r.x))')}
    }
    q.y += (abs(sin(a.x)) * go * .035 - drop) * k;
    q *= mix(ip.w * 0. + 1., 1., isN);
    let fa = f * 1.5;
    ${turnSource(.06, -.1, 'fa')} q.y += f * .12 * k;
    let c = cos(ip.w);
    let s = sin(ip.w);
    q = vec3f(c * q.x + s * q.z, q.y, c * q.z - s * q.x);
    return q + ip.xyz * k;
  }
`

export function walkerGeo(kind, low) {
  const geo = start({ lean: 401, pale: 402, old: 403 }[kind])
  const dice = geo.dice
  const looks = KINDS[kind]
  const thin = kind === 'pale' ? .86 : kind === 'old' ? 1.16 : 1
  const rig = []
  const segments = low ? 7 : 12
  const smooth = { rust: kind === 'old' ? .5 : .12, grow: 0, variant: 2 }
  const skin = (v = 1) =>
    geo.set(MATERIAL.FUR,
      (kind === 'pale' ? [2, 1.85, 1.8] : kind === 'old' ? [.5, .37, .27] : [.28, .235, .25]).map(radius => radius * v),
      smooth)
  const clamp = v => Math.max(0, Math.min(1, v))
  const soft = (y, at, width) => {
    const share = clamp((at + width - y) / (2 * width))
    return share * share * (3 - 2 * share)
  }
  const mark = (innerVertexCount, draw) => {
    for (let vertexCount = innerVertexCount; vertexCount < geo.vertexCount; vertexCount++) {
      const v = draw(geo.pos[vertexCount * 3], geo.pos[vertexCount * 3 + 1], geo.pos[vertexCount * 3 + 2])
      for (let j = 0; j < 4; j++) rig[vertexCount * 4 + j] = v[j]
    }
  }
  let vertexCount = geo.vertexCount
  const thinned = v => v * thin
  const torso = y => [0, 0, 0, clamp((y - .95) / .3)]
  // hips, a waist you could close your hands round, a deep narrow chest, and shoulders pushed forward
  skin()
  body(geo, 0, .98, 0, [[0, .03, .04], [.04, thinned(.115), thinned(.085)], [.13, thinned(.128), thinned(.088), -.01], [
    .27,
    thinned(.082),
    thinned(.066),
    -.005
  ], [.38, thinned(.088), thinned(.078), .01], [.52, thinned(.135), thinned(.112), .012], [.66, thinned(.158),
    thinned(.118), 0], [.76, thinned(.15), thinned(.09), -.012], [.83, thinned(.075), thinned(.06), .015], [.87, .02,
    .02, .02]], low ? 12 : 22)
  // ribs
  if (!low) {
    skin(1.35)
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const y = 1.4 + i * .052
        const radius = thinned(.093 + i * .012)
        const rib = thinned(.08 + i * .0085)
        geo.tube(
          curve([[side * radius * .5, y + .02, -rib * .92], [side * radius * 1.03, y + .01, -rib * .2], [
            side * radius * .82,
            y - .02,
            rib * .72
          ], [
            side * .02,
            y - .035,
            rib * 1.07
          ]], 9),
          share => .0095 - Math.abs(share - .5) * .006,
          6
        )
      }
    }
  }
  // spine
  skin(1.2)
  for (let i = 0; i < 13; i++) {
    geo.blob(0, 1.1 + i * .056, -thinned(i < 3 ? .09 : i < 6 ? .07 : .098 + Math.min(0, 9 - i) * .008), .013, .02, .02,
      low ? 5 : 7, .1)
  }
  for (const side of [-1, 1]) {
    skin(1.1)
    geo.tube([[side * .02, 1.755, .07], [side * .1, 1.775, .045], [side * thinned(.185), 1.735, -.01]], .013, 6)
    geo.blob(side * thinned(.185), 1.695, -.006, .056, .085, .058, low ? 7 : 11, .06)
  }
  if (kind === 'old') {
    geo.set(MATERIAL.BARK, [.2, .17, .14], { rust: .9, grow: .12 })
    for (let i = 0; i < (low ? 14 : 26); i++) {
      const angle = dice.between(1.2, 5.1)
      const y = dice.between(1.32, 1.78)
      const width = .14 + (y > 1.7 ? .03 : 0)
      geo.blob(Math.sin(angle) * width * 1.12, y, Math.cos(angle) * width * .8, dice.between(.03, .065),
        dice.between(.035, .07), dice.between(.025, .05), 6, .35)
    }
  }
  mark(vertexCount, (x, y) => torso(y))
  vertexCount = geo.vertexCount
  // neck and head: long skull, no face to speak of, two eyes far in
  skin()
  geo.tube(curve([[0, 1.74, -.005], [0, 1.8, .05], [0, 1.86, .085]], 7), share => .046 - share * .006, segments)
  for (const side of [-1, 1]) geo.tube([[side * .03, 1.75, .035], [side * .024, 1.86, .1]], .009, 5)
  body(geo, 0, 1.815, .11, [[0, .012, .02, .05], [.02, .032, .045, .045], [.06, .044, .068, .025], [.12, .058, .088,
    .005], [.18, .066, .1, -.02], [.235, .06, .092, -.04], [.275, .036, .06, -.055], [.29, .004, .008, -.06]],
    low ? 12 : 20)
  skin(1.15)
  for (const side of [-1, 1]) {
    geo.tube(curve([[side * .012, 1.955, .197], [side * .034, 1.962, .19], [side * .058, 1.945, .15]], 6), .0085, 5)
    geo.tube(curve([[side * .02, 1.9, .19], [side * .042, 1.905, .17], [side * .056, 1.925, .12]], 6), .007, 5)
  }
  geo.set(MATERIAL.RUBBER, [.03, .02, .02], { rust: 0, grow: 0 })
  for (const side of [-1, 1]) geo.blob(side * .031, 1.93, .178, .0165, .013, .014, 8, 0)
  if (!low) {
    geo.tube(curve([[-.026, 1.862, .176], [0, 1.857, .194], [.026, 1.862, .176]], 6), .0032, 5)
    skin(.8)
    for (let i = 0; i < 5; i++) {
      geo.tube([[-.018 + i * .009, 1.873, .191 - Math.abs(i - 2) * .003], [-.018 + i * .009, 1.848,
        .188 - Math.abs(i - 2) * .003]], .0016, 3)
    }
  }
  geo.set(MATERIAL.LAMP, kind === 'pale' ? [.95, .16, .08] : kind === 'old' ? [.75, .06, .01] : [.85, .035, .015], {
    rust: 0,
    grow: 0,
    variant: 1
  })
  for (const side of [-1, 1]) geo.blob(side * .031, 1.931, .196, .0086, .0074, .007, 8, 0)
  mark(vertexCount, () => [1, 0, 0, 1])
  for (const side of [-1, 1]) {
    vertexCount = geo.vertexCount
    skin()
    const x = side * thinned(.088)
    geo.tube(curve([[x * .8, 1.13, 0], [x, 1.0, .005], [x * 1.12, .8, .018], [x * 1.05, .6, .012]], low ? 7 : 14),
      share => thinned(.072 - share * .03), segments)
    geo.blob(x * 1.05, .572, .014, thinned(.046), .055, thinned(.048), low ? 7 : 11, .05)
    geo.tube(curve([[x * 1.05, .57, .008], [x * 1.06, .42, -.022], [x * 1.02, .22, -.012], [x, .07, 0]], low ? 7 : 14),
      share => thinned(.043 + Math.sin(Math.min(1, share * 1.7) * 3.14) * .012 - share * .016), segments)
    if (!low) {
      skin(.8)
      for (const [step, index] of [[.5, 1], [2.3, 1], [4.2, 1]]) {
        geo.tube(curve([1.02, .9, .76, .64].map((y, i) => {
          const thick = thinned(.068 - i * .009)
          const angle = step + i * .16
          return [x * (1 + i * .03) + Math.sin(angle) * thick, y, .012 + Math.cos(angle) * thick]
        }), 9), share => .0085 - share * .003, 5)
        geo.tube(curve([.53, .38, .22, .1].map((y, i) => {
          const thick = thinned([.043, .052, .038, .026][i])
          const angle = step - i * .12
          return [x * 1.04 + Math.sin(angle) * thick, y, [0, -.022, -.014, 0][i] + Math.cos(angle) * thick]
        }), 9), .0065, 5)
      }
      skin(1.25)
      geo.blob(x * 1.06, .585, thinned(.05), .026, .034, .018, 8, .05)
      geo.tube(
        curve([[x * 1.35, 1.12, thinned(.03)], [x * 1.2, 1.155, thinned(.075)], [x * .45, 1.1, thinned(.098)]], 7),
        .0105,
        6
      )
    }
    skin(1.1)
    geo.blob(x, .062, -.012, .032, .045, .036, 8, .05)
    for (const [u, amount] of [[-.03, .15], [0, .19], [.03, .16]]) {
      geo.tube(curve([[x + u * .3, .055, 0], [x + u * .8, .04, amount * .55], [x + u, .012, amount]], 6), share =>
        .021 - share * .009, 6)
      geo.set(MATERIAL.CERAMIC, [.06, .05, .045], { rust: 0, grow: 0, variant: 2 }).tube([[x + u, .012, amount - .004],
        [x + u * 1.05, .004, amount + .03]], share => .007 * (1 - share * .85), 5)
      skin(1.1)
    }
    geo.tube([[x, .05, -.01], [x, .014, -.075]], share => .02 - share * .008, 6)
    mark(vertexCount, (x, y) => [2, side, soft(y, KNEE, .07), soft(y, HIP - .02, .08)])
    vertexCount = geo.vertexCount
    const hereX = side * thinned(.205)
    skin()
    geo.tube(
      curve([[side * thinned(.17), 1.735, -.005], [hereX, 1.66, -.01], [hereX * 1.1, 1.45, -.012], [hereX * 1.1, 1.25,
        -.008]], low ? 7 : 13),
      share => thinned(.05 - Math.min(share, .3) * .035 - Math.max(0, share - .3) * .006),
      segments
    )
    geo.blob(hereX * 1.1, 1.24, -.012, thinned(.037), .062, thinned(.039), low ? 7 : 10, .05)
    geo.tube(curve([[hereX * 1.1, 1.24, -.005], [hereX * 1.13, 1.05, .004], [hereX * 1.1, .76, 0]], low ? 7 : 13),
      share => thinned(.033 + Math.sin(Math.min(1, share * 2.2) * 3.14) * .008 - share * .012), segments)
    if (!low) {
      skin(.8)
      for (const place of [.4, 2.5, 4.5]) {
        geo.tube(curve([1.66, 1.52, 1.38, 1.26].map((y, i) => {
          const thick = thinned(.042 - i * .0025)
          const angle = place + i * .2
          return [hereX * (1.03 + i * .023) + Math.sin(angle) * thick, y, -.01 + Math.cos(angle) * thick]
        }), 8), .006, 5)
        geo.tube(curve([1.2, 1.06, .9, .74].map((y, i) => {
          const thick = thinned([.034, .038, .03, .021][i])
          const angle = place - i * .3
          return [hereX * 1.115 + Math.sin(angle) * thick, y, .002 + Math.cos(angle) * thick]
        }), 8), .0052, 5)
      }
    }
    const width = hereX * 1.1
    geo.blob(width, .7, .004, .022, .062, .04, low ? 7 : 11, .04)
    for (let i = 0; i < 4; i++) {
      const z = -.03 + i * .021
      const length = [.2, .235, .225, .185][i]
      skin(1.1)
      geo.tube(
        curve([[width, .67, z], [width + side * .012, .67 - length * .45, z * 1.35], [width - side * .006, .67 - length,
          z * 1.5]], 7),
        share => .0125 - share * .005,
        6
      )
      geo.set(MATERIAL.CERAMIC, [.06, .05, .045], { rust: 0, grow: 0, variant: 2 }).tube([[width - side * .006,
        .675 - length, z * 1.5], [
        width - side * .022,
        .635 - length,
        z * 1.55
      ]], share => .0068 * (1 - share * .85), 5)
    }
    skin(1.1)
    geo.tube(curve([[width, .71, .03], [width - side * .012, .64, .062], [width - side * .02, .57, .064]], 6), share =>
      .013 - share * .005, 6)
    if (kind === 'old') {
      geo.set(MATERIAL.BARK, [.2, .17, .14], { rust: .9, grow: .12 })
      for (let i = 0; i < 6; i++) {
        const y = dice.between(.85, 1.6)
        geo.blob(width + side * .02, y, dice.between(-.03, .03), .03, .05, .035, 5, .35)
      }
    }
    mark(vertexCount, (x, y) => [3, side, soft(y, ELB, .06), soft(y, SHOULDER, .06)])
  }
  for (let i = 0; i < geo.vertexCount * 3; i++) geo.pos[i] *= looks.size
  return inst(geo, rig)
}

// joints grow with the body
const grown = kind => {
  const size = KINDS[kind].size
  return size === 1 ? POSE : POSE.replace(/\((\d?\.?\d+)\) \* k/g, (_, v) => `(${(+v * size).toFixed(4)}) * k`)
}

const POSES = Object.fromEntries(Object.keys(KINDS).map(kind => [kind, pose(grown(kind))]))
export const poseFor = kind => POSES[kind]
