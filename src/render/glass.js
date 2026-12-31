// Clear glass one looks through: the lids of the suspension pods. What makes it visible is what is on it (a dull film,
// thickest at the rim, and dried runs), and what it mirrors:
// more the flatter one looks at it, and a small bright spot for every lamp. Lit by the same lamps as everything else,
// so it goes dark with the room.
// Pieces come from `site.turning(pos, draw, 'y', 'glass')`; uv.y runs from 0 at the rim to 1 in the middle, uv.x round
// it. On layer 1, so it casts no shadow.
import { LAMP0, OPENING } from './lib.js'

const valueNoise = (name, place) => `
  let ${name}q = ${place};
  let ${name}i = floor(${name}q);
  let ${name}f = smoothstep(vec2f(0.), vec2f(1.), fract(${name}q));
  let ${name}h = fract(sin(vec4f(dot(${name}i, vec2f(12.99, 78.23)), dot(${name}i + vec2f(1., 0.), vec2f(12.99, 78.23)),
    dot(${name}i + vec2f(0., 1.), vec2f(12.99, 78.23)), dot(${name}i + 1., vec2f(12.99, 78.23)))) * 43758.5);
  let ${name} = mix(mix(${name}h.x, ${name}h.y, ${name}f.x), mix(${name}h.z, ${name}h.w, ${name}f.x), ${name}f.y);
`

const CLEAR = bare => `
  fn clear(wp: vec3f, n0: vec3f, cam: vec3f, u: vec2f, at: vec3f, even: vec3f) -> vec4f {
    let V = normalize(cam - wp);
    let N = normalize(n0) * select(-1., 1., dot(n0, V) > 0.);
    let c = clamp(dot(N, V), 0., 1.);
    let fr = .04 + .96 * pow(1. - c, 5.);
    let R = reflect(-V, N);
    let q = at.xy * 9. + at.zy * 5.;
    let i = floor(q);
    let f = smoothstep(vec2f(0.), vec2f(1.), fract(q));
    let h = fract(sin(vec4f(dot(i, vec2f(12.99, 78.23)), dot(i + vec2f(1., 0.), vec2f(12.99, 78.23)),
      dot(i + vec2f(0., 1.), vec2f(12.99, 78.23)), dot(i + 1., vec2f(12.99, 78.23)))) * 43758.5);
    let cloud = mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y);
    let s = (at.x + at.z) * 42.;
    let k = fract(sin(floor(s) * 12.99) * 43758.5);
    let run = step(.86, k) * smoothstep(.5, .2, abs(fract(s) - .5)) * smoothstep(.0, .25, u.y) * (.5 + .5 * cloud);
    // windows (game/panes.js): uv.x from 2 is dirt, from 4 dirt with green in it; uv.y from 2 is a crack or a broken
    // edge, white all through
    ${valueNoise('rag', 'vec2f((at.x + at.z) * 13. + at.y * 3., at.y * 11. - (at.x + at.z) * 2.)')}
    let rim = clamp(1. - clamp(u.y, 0., 1.) * (.75 + rag * .9), 0., 1.);
    var dirt = select(0., fract(u.x), u.x >= 2.);
    dirt = min(.98, dirt * (.62 + 1.1 * rim * rim) + .3 * smoothstep(.72, 1., rim + .3 * (cloud - .5)) *
      smoothstep(0., .25, dirt));
    let q2 = at.xy * 2.3 + at.zy * 1.7;
    let g2 = .5 + .25 * sin(q2.x * 2.1 + sin(q2.y * 1.7) * 1.4) + .25 * sin(q2.y * 2.9 + q2.x * 1.3);
    let edge = select(0., u.y - 2., u.y >= 2.);
    let hue = mix(vec3f(.55, .62, .62), select(vec3f(.5, .43, .32), vec3f(.34, .42, .2), u.x >= 4.),
      min(1., dirt * 1.3));
    ${
  bare
    ? 'let speck = 0.; let fine = .5; // Surfaces: Simple leaves out the thinnest dirt, here too'
    : `
      let q3 = at.xy * 47. + at.zy * 41.;
      let i3 = floor(q3);
      let f3 = fract(q3) - .5;
      let h3 = fract(sin(dot(i3, vec2f(12.99, 78.23))) * 43758.5);
      let speck = smoothstep(.5, .1, length(f3) / (.4 + h3)) * step(.45, h3);
      ${valueNoise('fine', 'vec2f(at.x + at.z + at.y * .3, at.y - (at.x + at.z) * .3) * 58.')}
    `
}
    let thin = clamp(edge + dirt * (.24 + .36 * g2 + .16 * cloud + .16 * fine + .22 * speck + .26 * run) + .05 +
      .07 * cloud + .42 * pow(1. - clamp(u.y * 1.5, 0., 1.), 2.5) + .13 * run, 0., .8 + .15 * max(dirt, edge));
    let film = 1. - pow(1. - thin, 1. / max(c, .16)); // seen along the glass, there is more of it in the way
    var E = even;
    var S = vec3f(0.);
    let nd = i32(gl(20).y);
    for (var j = 0; j < nd; j++) {
      let m = ${LAMP0} + j * 4;
      let l0 = gl(m);
      let d = l0.xyz - wp;
      let d2 = dot(d, d);
      let g = dot(R, d) * inverseSqrt(d2);
      // only the bright spot, and only where it is: the even light comes from the corners
      if (g < .8) { continue; }
      let lo = gl(m + 2).xyz;
      let hi = gl(m + 3);
      if (hi.w <= 0. || any(wp < lo) || any(wp > hi.xyz)) { continue; }
      let l1 = gl(m + 1);
      let r2 = l1.w * l1.w;
      if (d2 > r2) { continue; }
      ${OPENING}
      let w = 1. - d2 * d2 / (r2 * r2);
      S += open * l1.rgb * l0.w * hi.w * w * w / (d2 + .12) * (pow(g, 500.) * 7. + pow(g, 40.) * .25) * (.3 + fr);
    }
    let fp = gl(1);
    if (fp.w > 0.) {
      let d = fp.xyz - wp;
      let d2 = dot(d, d);
      let L = d * inverseSqrt(d2);
      let a = smoothstep(.8, .97, dot(-L, gl(2).xyz));
      let e = vec3f(1., .93, .8) * fp.w * a / (d2 + 2.6);
      E += e * (.35 + .65 * abs(dot(N, L)));
      S += e * pow(max(dot(R, L), 0.), 300.) * 2.;
    }
    let o = E * (hue * film * (.4 + .25 * dirt + 1.1 * edge) + fr * .1) + S;
    let sq = o / (1. + max(o.r, max(o.g, o.b)));
    // a bright spot covers what is behind it: the picture cannot store more than 1
    return vec4f(sq, max(clamp(film * (.55 + .4 * dirt) + fr * .4, 0., .92), (max(sq.r, max(sq.g, sq.b)) - .3) /
      .7));
  }
`

// the lamps' even light on it. It changes slowly, so it is worked out in the corners of the mesh (a pane has one every
// 12 cm): for every dot glass right in front of him cost 8.8 ms on the old tablet, now 6
const EVEN = `
  fn even(wp: vec3f, n0: vec3f) -> vec3f {
    let N = normalize(n0);
    var E = vec3f(0.);
    let nd = i32(gl(20).y);
    for (var j = 0; j < nd; j++) {
      let m = ${LAMP0} + j * 4;
      let lo = gl(m + 2).xyz;
      let hi = gl(m + 3);
      if (hi.w <= 0. || any(wp < lo) || any(wp > hi.xyz)) { continue; }
      ${OPENING}
      let l0 = gl(m);
      let l1 = gl(m + 1);
      let d = l0.xyz - wp;
      let d2 = dot(d, d);
      let r2 = l1.w * l1.w;
      if (d2 > r2) { continue; }
      let w = 1. - d2 * d2 / (r2 * r2);
      E += open * l1.rgb * l0.w * hi.w * w * w / (d2 + .12) * (.35 + .65 * abs(dot(N, d)) * inverseSqrt(d2));
    }
    return E;
  }
`

export const glassMat = renderer =>
  renderer.glass ||= renderer.material({
    name: 'glass',
    attributes: { position: 'float32x3', normal: 'snorm8x4', uv: 'float32x2' },
    sees: 'back first',
    blend: 'over',
    code: [EVEN, CLEAR(renderer.tier.bare)],
    gives: { wp: 'vec3f', nrm: 'vec3f', uv: 'vec2f', even: 'vec3f' },
    corner: 'o.wp = wp; o.nrm = turned(v.normal.xyz); o.uv = v.uv; o.even = even(wp, o.nrm);',
    dot: 'return clear(o.wp, o.nrm, eye.at.xyz, o.uv, o.wp + gl(19).xyz, o.even);'
  })
