// How a surface answers light, and how the light becomes a picture. In a file of its own, so that the material lab
// (src/material-lab) shows a material under the very same sums as the game.

// ggx: the shine of one lamp. a: how dull, squared. F0: how much is thrown back straight on, in colour. nv: how
// squarely one looks at it
export const BRDF = /* wgsl */ `
  fn ggx(N: vec3f, V: vec3f, L: vec3f, a: f32, F0: vec3f, nv: f32) -> vec3f {
    let H = normalize(V + L);
    let nh = max(dot(N, H), 0.);
    let nl = max(dot(N, L), .001);
    let a2 = a * a;
    let d = nh * nh * (a2 - 1.) + 1.;
    let D = a2 / (3.14159 * d * d + 1e-6);
    let v = .5 / mix(2. * nl * nv, nl + nv, a);
    let F = F0 + (1. - F0) * pow(1. - max(dot(V, H), 0.), 5.);
    // only water glints that hard: glazed and painted things seen edge on burnt out
    return min(D * v * F, vec3f(mix(40., 4., smoothstep(.01, .06, a))));
  }
  // The shine of all that is around, not of a lamp: how much of it times F0 (x), and how much besides (y)
  fn allAround(ro: f32, nv: f32) -> vec2f {
    let ab = vec4f(-1., -.0275, -.572, .022) * ro + vec4f(1., .0425, 1.04, -.04);
    let a4 = min(ab.x * ab.x, exp2(-9.28 * nv)) * ab.x + ab.y;
    return vec2f(-1.04 * a4 + ab.z, 1.04 * a4 + ab.w);
  }
`

// AgX-like curve: long shoulder, muted highlights. lum: how bright the colour is
export const CURVE = /* wgsl */ `
  fn curve(colour: vec3f, lum: f32) -> vec3f {
    let x = max(colour, vec3f(0.));
    let c = (x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14);
    return mix(c, c * c * (3. - 2. * c), .55) * mix(vec3f(.93, 1.02, 1.03), vec3f(1.03, 1., .95),
      smoothstep(.0, .5, lum));
  }
`
