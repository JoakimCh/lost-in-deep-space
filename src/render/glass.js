// Clear glass one looks through: the lids of the suspension pods. What makes it visible is what is on it (a dull film, thickest at the rim, and dried runs), and what it mirrors:
// more the flatter one looks at it, and a small bright spot for every lamp. Lit by the same lamps as everything else, so it goes dark with the room.
// Pieces come from `c.turning(p, f, 'y', 'glass')`; uv.y runs from 0 at the rim to 1 in the middle, uv.x round it. On layer 1, so it casts no shadow.
import * as THREE from 'three/webgpu'
import { wgslFn, positionWorld, normalWorld, cameraPosition, uv } from 'three/tsl'
import { LAMP0 } from './lib.js'
const CLEAR = `fn clear(state0: vec4f, wp: vec3f, n0: vec3f, cam: vec3f, u: vec2f, at: vec3f) -> vec4f {
  let V = normalize(cam - wp); let N = normalize(n0) * select(-1., 1., dot(n0, V) > 0.); let c = clamp(dot(N, V), 0., 1.); let fr = .04 + .96 * pow(1. - c, 5.); let R = reflect(-V, N);
  let q = at.xy * 9. + at.zy * 5.; let i = floor(q); let f = smoothstep(vec2f(0.), vec2f(1.), fract(q)); let h = fract(sin(vec4f(dot(i, vec2f(12.99, 78.23)), dot(i + vec2f(1., 0.), vec2f(12.99, 78.23)), dot(i + vec2f(0., 1.), vec2f(12.99, 78.23)), dot(i + 1., vec2f(12.99, 78.23)))) * 43758.5); let cloud = mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y);
  let s = (at.x + at.z) * 42.; let k = fract(sin(floor(s) * 12.99) * 43758.5); let run = step(.86, k) * smoothstep(.5, .2, abs(fract(s) - .5)) * smoothstep(.0, .25, u.y) * (.5 + .5 * cloud);
  let thin = clamp(.05 + .07 * cloud + .42 * pow(1. - clamp(u.y * 1.5, 0., 1.), 2.5) + .13 * run, 0., .8); let film = 1. - pow(1. - thin, 1. / max(c, .16)); // seen along the glass, there is more of it in the way
  var E = vec3f(0.); var S = vec3f(0.); let nd = i32(gl(20).y);
  for (var j = 0; j < nd; j++) { let m = ${LAMP0} + j * 4; let lo = gl(m + 2).xyz; let hi = gl(m + 3); if (hi.w <= 0. || any(wp < lo) || any(wp > hi.xyz)) { continue; }
    let l0 = gl(m); let l1 = gl(m + 1); let d = l0.xyz - wp; let d2 = dot(d, d); let r2 = l1.w * l1.w; if (d2 > r2) { continue; } let w = 1. - d2 * d2 / (r2 * r2); let e = l1.rgb * l0.w * hi.w * w * w / (d2 + .12); let L = d * inverseSqrt(d2);
    E += e * (.35 + .65 * abs(dot(N, L))); let g = max(dot(R, L), 0.); S += e * (pow(g, 500.) * 7. + pow(g, 40.) * .25) * (.3 + fr); }
  let fp = gl(1); if (fp.w > 0.) { let d = fp.xyz - wp; let d2 = dot(d, d); let L = d * inverseSqrt(d2); let a = smoothstep(.8, .97, dot(-L, gl(2).xyz)); let e = vec3f(1., .93, .8) * fp.w * a / (d2 + 2.6); E += e * (.35 + .65 * abs(dot(N, L))); S += e * pow(max(dot(R, L), 0.), 300.) * 2.; }
  let o = E * (vec3f(.55, .62, .62) * film * .4 + fr * .1) + S; return vec4f(o / (1. + max(o.r, max(o.g, o.b))), clamp(film * .55 + fr * .4, 0., .85));
}`
export function glassMat(R) {
  if (R.glass) return R.glass; const m = R.glass = new THREE.NodeMaterial(); m.fragmentNode = wgslFn(CLEAR, R.kit.inc)({ state0: R.kit.state0, wp: positionWorld, n0: normalWorld, cam: cameraPosition, u: uv(), at: positionWorld.add(R.kit.O) })
  m.side = THREE.DoubleSide; m.transparent = true; m.depthWrite = false; m.blending = THREE.CustomBlending; m.blendSrc = m.blendSrcAlpha = THREE.OneFactor; m.blendDst = m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor; R.camera.layers.enable(1); return m
}
