// Every kind of noise the material lab has, and how it is read.
//
// Slow noise decides where wear, rust and dirt lie. It is a small block with four independent values everywhere, 0 to 1,
// that comes back after 32 lumps. What the lumps are like is a choice (NOISES). It is made once, so one can switch while
// one looks. Lumps is the cheapest: its block is 32 points across, the others need 128.
// grain() is the other noise: it makes the relief of materials, and is baked with them (paint.js).
import { computePass } from '../lib/gpu.js'
import { noiseData, NOISE_N } from '../ship/core.js'

const LUMPS = 32 // in a block, each way
const FINE = 4 // points across a lump, for the kinds that are made here

// code: fn block(p) -> vec4f, p counting in lumps. All are about equally strong, half of it above .5, so that the sliders
// mean the same whichever is chosen
export const NOISES = {
  lumps: { name: 'Lumps', about: "the ship's own: soft, all of a size" },
  clouds: { name: 'Clouds', about: 'rounder and looser, large next to small', code: /* wgsl */ `
    fn block(p: vec3f) -> vec4f { return clamp(.5 + swell(p) * .98, vec4f(0.), vec4f(1.)); }
  ` },
  flakes: { name: 'Flakes', about: 'angular plates, as paint breaks', code: /* wgsl */ `
    fn block(p: vec3f) -> vec4f {
      let cell = vec3i(floor(p));
      var nearest = vec4f(9.);
      var plate = vec4f(0.);
      for (var i = 0; i < 27; i++) {
        let other = cell + vec3i(i % 3, i / 3 % 3, i / 9) - 1;
        let away = vec3f(other) - p;
        let x = away.x + chance4(other, 1u);
        let y = away.y + chance4(other, 2u);
        let z = away.z + chance4(other, 3u);
        let far = x * x + y * y + z * z;
        plate = select(plate, chance4(other, 4u), far < nearest);
        nearest = min(nearest, far);
      }
      return .5 + (plate - .5) * .62;
    }
  ` },
  veins: { name: 'Veins', about: 'thin branching lines, like cracks', code: /* wgsl */ `
    fn block(p: vec3f) -> vec4f { return clamp(.5 + (.145 - abs(swell(p))) * 1.65, vec4f(0.), vec4f(1.)); }
  ` }
}

const SHARED = /* wgsl */ `
  fn chance4(cell: vec3i, which: u32) -> vec4f {
    var v = vec4u(vec3u((cell % ${LUMPS} + ${LUMPS}) % ${LUMPS}), which) * 1664525u + 1013904223u;
    v += v.yzxy * v.wxyz;
    v ^= v >> vec4u(16u);
    v += v.yzxy * v.wxyz;
    return vec4f(v >> vec4u(8u)) / 16777216.;
  }
  // slopes up or down at every corner, and is 0 there: so its lumps lie anywhere. About -.6 to .6
  fn swell(p: vec3f) -> vec4f {
    let cell = vec3i(floor(p));
    let f = fract(p);
    let soft = f * f * f * (f * (f * 6. - 15.) + 10.);
    var sum = vec4f(0.);
    for (var i = 0; i < 8; i++) {
      let corner = vec3i(i & 1, (i >> 1u) & 1, i >> 2u);
      let away = f - vec3f(corner);
      let near = mix(1. - soft, soft, vec3f(corner));
      sum += near.x * near.y * near.z * ((chance4(cell + corner, 1u) * 2. - 1.) * away.x +
        (chance4(cell + corner, 2u) * 2. - 1.) * away.y + (chance4(cell + corner, 3u) * 2. - 1.) * away.z);
    }
    return sum;
  }
`

export function makeNoise(device, kind) {
  const { code } = NOISES[kind]
  const across = code ? LUMPS * FINE : NOISE_N
  const usage = GPUTextureUsage
  const texture = device.createTexture({ size: [across, across, across], dimension: '3d', format: 'rgba8unorm',
    usage: usage.TEXTURE_BINDING | usage.COPY_DST | usage.STORAGE_BINDING })
  if (!code) {
    device.queue.writeTexture({ texture }, noiseData, { bytesPerRow: across * 4, rowsPerImage: across }, [across,
      across, across])
    return texture
  }
  const pass = computePass(device, `
    ${SHARED}
    ${code}
    @group(0) @binding(0) var made: texture_storage_3d<rgba8unorm, write>;
    @compute @workgroup_size(4, 4, 4) fn main(@builtin(global_invocation_id) id: vec3u) {
      textureStore(made, id, block((vec3f(id) + .5) / ${FINE}.));
    }
  `, `noise: ${kind}`)
  const enc = device.createCommandEncoder()
  pass.run(enc, [texture.createView()], across / 4, across / 4, across / 4)
  device.queue.submit([enc.finish()])
  return texture
}

// Needs in the shader: noise (the block) and smoothly (a sampler that goes round)
export const SLOW_NOISE = /* wgsl */ `
  // rounded between its points, or close up its lumps have straight creases
  fn slowNoise(at: vec3f) -> vec4f {
    let points = f32(textureDimensions(noise).x);
    let p = at * points - .5;
    let f = fract(p);
    return textureSampleLevel(noise, smoothly, (floor(p) + f * f * (3. - 2. * f) + .5) / points, 0.);
  }
  // Soft patches on a flat thing, one lump to a whole number: four kinds of them at once, or only the first. They come back
  // after 32 lumps
  fn patches4(p: vec2f) -> vec4f { return slowNoise(vec3f(p, 12.5) / 32.); }
  fn patches(p: vec2f) -> f32 { return patches4(p).x; }
  // lumps too small to be seen from here would flicker, and even out
  const TURNED = mat3x3f(.36, .48, -.8, -.8, .6, 0., .48, .64, .6);
  fn lookUp(place: ptr<function, Place>) {
    // turned, or the straight rows of the noise show along the edges of a wall
    let at = TURNED * (*place).at;
    // each is pushed aside a little by the larger one, or all lumps are equally round
    let wide = slowNoise(at * .047);
    let broad = slowNoise(at * .27 + (wide.xyz - .5) * .09);
    let small = slowNoise(at * 1.37 + (broad.xyz - .5) * .07);
    var grit = vec4f(.5);
    var fine = vec4f(.5);
    if ((*place).reach < .012) {
      grit = mix(slowNoise(at * 5.1 + (small.xyz - .5) * .05), grit, smoothstep(.003, .012, (*place).reach));
    }
    if ((*place).reach < .0036) { fine = mix(slowNoise(at * 17.3), fine, smoothstep(.0009, .0036, (*place).reach)); }
    (*place).wide = wide;
    (*place).broad = broad;
    (*place).small = small;
    (*place).grit = grit;
    (*place).fine = fine;
    (*place).runs = slowNoise((*place).at * vec3f(2.2, .09, 2.2));
    // the widest counts most: bad corners and quiet ones, not the same sprinkling everywhere
    (*place).weak = (wide.x - .5) * 1.3 + (broad.y - .5) * .7 + (small.z - .5) * .65 + (grit.x - .5) * .4 +
      (fine.w - .5) * .16;
  }
`

export const CHANCE = /* wgsl */ `
  fn chance(p: vec2f) -> f32 {
    var q = fract(p.xyx * vec3f(.1031, .1030, .0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  // Four numbers in one throw, for the price of one. Ask for them together: throwing the dice is the dearest thing a material does
  fn chances(p: vec2f) -> vec4f {
    var q = fract(p.xyxy * vec4f(.1031, .1030, .0973, .1099));
    q += dot(q, q.wzxy + 33.33);
    return fract((q.xxyz + q.yzzw) * q.zywx);
  }`

// Noise that comes back after one picture, so that a baked one fits to itself
export const GRAIN = /* wgsl */ `
  // cells: how many in a picture. Cells smaller than a dot would flicker: they fade out and are counted as lost
  fn grain(uv: vec2f, cells: vec2f, wide: vec2f) -> Pattern {
    let keep = 1. - smoothstep(.35, 1., max(wide.x * cells.x, wide.y * cells.y));
    if (keep <= 0.) { return Pattern(0., vec2f(0.), .17); }
    let p = uv * cells;
    let i = floor(p);
    let f = p - i;
    let soft = f * f * f * (f * (f * 6. - 15.) + 10.);
    let steep = 30. * f * f * (f - 1.) * (f - 1.);
    let low = (i % cells + cells) % cells;
    let high = (low + 1.) % cells;
    let a = chance(low);
    let b = chance(vec2f(high.x, low.y));
    let c = chance(vec2f(low.x, high.y));
    let twist = a - b - c + chance(high);
    return Pattern((a + (b - a) * soft.x + (c - a) * soft.y + twist * soft.x * soft.y - .5) * keep,
      steep * (vec2f(b - a, c - a) + twist * soft.yx) * keep, .17 * (1. - keep * keep));
  }
`

// A relief of which only the heights are worked out, by fn <key>High(uv, wide) -> f32, 0 to 1. deep: how many metres lie
// between the two. steepest: what it is held to. lost: how uneven it is beyond what the picture can hold
export const fromHeights = ({ key, size, deep, steepest = .42, lost }) => /* wgsl */ `
  fn ${key}Pattern(uv: vec2f, wide: vec2f) -> Pattern {
    let high = ${key}High(uv, wide);
    let steep = vec2f(${key}High(uv + vec2f(wide.x, 0.), wide) - high, ${key}High(uv + vec2f(0., wide.y), wide) - high) *
      ${deep / size} / wide;
    return Pattern(high, steep / max(1., length(steep) / ${steepest}), ${lost});
  }
`
