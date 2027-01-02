// The noise of the material lab, and how it is read.
//
// Slow noise decides where wear, rust and dirt lie. It is the ship's own (noiseData in ship/core.js): a small block of soft
// lumps with four independent values everywhere, 0 to 1, that comes back after 32 lumps. The game has it on the graphics
// chip anyway. Rounder lumps, plates and veins were tried: 8 MB instead of an eighth of one, half a millisecond, and no
// better.
// grain() is the other noise: it makes the relief of materials, and is baked with them (paint.js).
import { noiseData, NOISE_N } from '../ship/core.js'

export function makeNoise(device) {
  const size = [NOISE_N, NOISE_N, NOISE_N]
  const texture = device.createTexture({ size, dimension: '3d', format: 'rgba8unorm',
    usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST })
  device.queue.writeTexture({ texture }, noiseData, { bytesPerRow: NOISE_N * 4, rowsPerImage: NOISE_N }, size)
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
