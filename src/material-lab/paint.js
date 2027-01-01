// Puts a material and its shared effects together into one shader function, paint(place), in one of three ways:
//   baked   its relief is read from a picture that was made once
//   live    its relief is worked out for every dot
//   plain   an even grey, without any of it: what the light alone costs
// And bakes that picture. Knows nothing about shapes, light or the page (stage.js, lab.js).
import { computePass, levels, shrink } from '../lib/gpu.js'

const PICTURE = 1024 // dots across, as in the game on a computer
const STEEPEST = .5 // the steepest slope a baked picture can hold

const KINDS = /* wgsl */ `
  // height: 0 to 1. slope: how much it rises along u and v. lost: the unevenness that is too fine to be seen from here,
  // as the mean square of its slope. It has not gone: it makes the surface duller (stage.js)
  struct Pattern { height: f32, slope: vec2f, lost: f32 }
  struct Surface { colour: vec3f, dull: f32, metal: f32, height: f32, slope: vec2f, lost: f32 }
  // at: where in the ship, in metres. dx, dy: how uv changes from dot to dot
  struct Place { uv: vec2f, dx: vec2f, dy: vec2f, at: vec3f, normal: vec3f }
`

// Noise that comes back after one picture when it is baked, and only after 64 when it is not
const grain = repeat => /* wgsl */ `
  fn chance(p: vec2f) -> f32 {
    var q = fract(p.xyx * vec3f(.1031, .1030, .0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  // cells: how many in a picture. Cells smaller than a dot would flicker: they fade out and are counted as lost
  fn grain(uv: vec2f, cells: vec2f, wide: vec2f) -> Pattern {
    let keep = 1. - smoothstep(.35, 1., max(wide.x * cells.x, wide.y * cells.y));
    if (keep <= 0.) { return Pattern(0., vec2f(0.), .17); }
    let p = uv * cells;
    let i = floor(p);
    let f = p - i;
    let soft = f * f * f * (f * (f * 6. - 15.) + 10.);
    let steep = 30. * f * f * (f - 1.) * (f - 1.);
    let every = cells * ${repeat}.;
    let low = (i % every + every) % every;
    let high = (low + 1.) % every;
    let a = chance(low);
    let b = chance(vec2f(high.x, low.y));
    let c = chance(vec2f(low.x, high.y));
    let twist = a - b - c + chance(high);
    return Pattern((a + (b - a) * soft.x + (c - a) * soft.y + twist * soft.x * soft.y - .5) * keep,
      steep * (vec2f(b - a, c - a) + twist * soft.yx) * keep, .17 * (1. - keep * keep));
  }
`

const READ = /* wgsl */ `
  fn reliefAt(place: Place) -> Pattern {
    let read = textureSampleGrad(picture, pictured, place.uv, place.dx, place.dy);
    let slope = (read.xy * 2. - 1.) * ${STEEPEST};
    // the mean of the squares less the square of the mean: what the smaller copies have evened out
    return Pattern(read.a, slope, max(read.z * ${STEEPEST * STEEPEST} - dot(slope, slope) - .0005, 0.));
  }
`
const WORK_OUT = /* wgsl */ `
  fn reliefAt(place: Place) -> Pattern { return pattern(place.uv, max(abs(place.dx), abs(place.dy))); }
`

// The settings in the order the shader has them: colours first, four numbers each, then single numbers
const settingsOf = ({ settings, effects }) => {
  const names = Object.keys(settings)
  return { colours: names.filter(name => settings[name].colours),
    numbers: [...names.filter(name => !settings[name].colours), ...effects.map(({ effect }) => effect.name)] }
}
export const packed = (material, values) => {
  const { colours, numbers } = settingsOf(material)
  return [...colours.flatMap(name => [...values[name], 1]), ...numbers.map(name => values[name])]
}
// how many numbers that is, filled up to whole fours
export const roomFor = material => {
  const { colours, numbers } = settingsOf(material)
  return colours.length * 4 + Math.ceil(numbers.length / 4) * 4
}

// Needs in the shader: dial (the settings), picture, pictured (its sampler) and slowNoise(at)
export const settingsCode = material => {
  const { colours, numbers } = settingsOf(material)
  return `struct Settings { ${
    [...colours.map(name => `${name}: vec4f`), ...numbers.map(name => `${name}: f32`)].join(', ')
  } }`
}
export const paintCode = (material, way) =>
  way === 'plain'
    ? `${KINDS}
  fn paint(place: Place) -> Surface { return Surface(vec3f(.5), .4, 1., .5, vec2f(0.), 0.); }
`
    : `${KINDS}
  ${way === 'live' ? grain(64) + material.pattern + WORK_OUT : READ}
  ${material.surface}
  ${material.effects.map(({ effect }) => effect.code).join('\n')}
  fn paint(place: Place) -> Surface {
    var made = surface(reliefAt(place));
    ${
      material.effects.map(({ effect: { name }, hold }) => `made = ${name}(made, place, dial.${name}, ${hold});`).join(
        '\n    '
      )
    }
    return made;
  }
`

export function bake(device, material) {
  const usage = GPUTextureUsage
  const texture = device.createTexture({ size: [PICTURE, PICTURE], format: 'rgba8unorm',
    mipLevelCount: levels(PICTURE, PICTURE),
    usage: usage.STORAGE_BINDING | usage.TEXTURE_BINDING | usage.RENDER_ATTACHMENT })
  const pass = computePass(device, `
    ${KINDS}
    ${grain(1)}
    ${material.pattern}
    @group(0) @binding(0) var made: texture_storage_2d<rgba8unorm, write>;
    @compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) {
      let dot1 = 1. / ${PICTURE}.;
      let all = pattern((vec2f(id.xy) + .5) * dot1, vec2f(dot1));
      let steep = (dot(all.slope, all.slope) + all.lost) / ${STEEPEST * STEEPEST};
      textureStore(made, id.xy, vec4f(all.slope / ${STEEPEST} * .5 + .5, steep, all.height));
    }
  `, `baking ${material.name}`)
  const enc = device.createCommandEncoder()
  pass.run(enc, [texture.createView({ baseMipLevel: 0, mipLevelCount: 1 })], PICTURE / 8, PICTURE / 8)
  device.queue.submit([enc.finish()])
  shrink(device, texture)
  return texture
}
