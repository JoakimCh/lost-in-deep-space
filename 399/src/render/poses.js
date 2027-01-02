// How everything that lives, flies or lies about in numbers moves: one function per kind, fn name(p, r, ip, a, isN) ->
// vec3f. They all share one material, which looks up its kind by number: with a
// material of its own each kind brought another copy of the big surface shader, and twenty of those took a phone twenty
// seconds to make. Say pose(`fn ...`) where the module is loaded, never later
import { HOLE } from '../ship/bots.js'

const ALL = []

export const pose = src => {
  if (!ALL.includes(src)) ALL.push(src)
  return src
}

export const poseNo = src => {
  const i = ALL.indexOf(src)
  if (i < 0) throw new Error('a pose nobody announced: ' + src.slice(0, 40))
  return i
}

// A robot that is partly behind the plate of its hatch: `at` is the foot of that opening (w: which way it faces, under
// -90 none). There is nothing behind that plate, so what he would see
// through the opening is moved along his line of sight to just in front of it, in the right order, and what is beside
// it is held inside the thickness of the frame, where nobody sees it (put behind the wall, long triangles came out
// beside the frame). Same spot on the screen, so it looks as deep as it should
const THROUGH = `
  fn through(q: vec3f, ip: vec4f, at: vec4f, eye: vec3f) -> vec3f {
    if (at.w < -90. || distance(ip.xz, at.xz) > 2.2 || abs(ip.y - at.y) > .5) { return q; }
    let n = vec3f(sin(at.w), 0., cos(at.w));
    let R = vec3f(n.z, 0., -n.x);
    let d = dot(q - at.xyz, n);
    if (d >= .012) { return q; }
    let e = dot(eye - at.xyz, n);
    let flat = q - n * (d + .05);
    if (e < .05) { return flat; }
    let c = eye + (q - eye) * (e / (e - d)) - at.xyz;
    let x = dot(c, R);
    let w = ${HOLE.width / 2 + .055};
    let held = at.xyz + R * clamp(x, -w, w) + vec3f(0., min(c.y, ${HOLE.height + .055}), 0.);
    return held + (eye - held) * ((.012 + .024 * exp(d * 2.4)) / e);
  }
`

const through = (source, i) =>
  source.includes('/*hatch*/') ? `if (isN < .5) { return through(pose_${i}(p, r, ip, a, isN), ip, at, eye); } ` : ''

export const poseAny = () =>
  [THROUGH, ...ALL.map((source, i) => source.trim().replace(/^(\/\*hatch\*\/)?fn\s+\w+/, `fn pose_${i}`)), `
    fn poseAny(kind: f32, p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32, at: vec4f, eye: vec3f) -> vec3f {
      switch (i32(kind + .5)) {
        ${
    ALL.map((source, i) => `case ${i}: { ${through(source, i)}return pose_${i}(p, r, ip, a, isN); }`).join(' ')
  } default: { return p; }
      }
    }
  `].join('\n')
