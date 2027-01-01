// Puts a material and its shared effects together into one shader function, paint(place), in one of three ways:
//   baked   every relief is read from a picture that was made once
//   live    every relief is worked out for every dot
//   plain   an even grey, without any of it: what the light alone costs
// And bakes those pictures. Knows nothing about shapes, light or the page (stage.js, lab.js).
import { computePass, levels, shrink } from '../lib/gpu.js'

const PICTURE = 1024 // dots across, as in the game on a computer
const STEEPEST = .5 // the steepest slope a baked picture can hold

const KINDS = /* wgsl */ `
  // height: 0 to 1. slope: how much it rises along u and v. lost: the unevenness that is too fine to be seen from here,
  // as the mean square of its slope. It has not gone: it makes the surface duller (stage.js)
  struct Pattern { height: f32, slope: vec2f, lost: f32 }
  // bare: how much its metal lies open to the damp. rubbed: how much hands and feet keep it clean
  struct Surface { colour: vec3f, dull: f32, metal: f32, height: f32, slope: vec2f, lost: f32, bare: f32, rubbed: f32 }
  // at: where in the ship, in metres. dx, dy: how uv changes from dot to dot. reach: how many metres one dot covers
  // The ship's slow noise, read once for all effects, four values each: lumps of 70 cm (wide), 12 cm (broad), 2 cm
  // (small), 6 mm (grit) and 2 mm (fine), and drawn out downwards (runs)
  // weak: where things give way first, about -.8 to .8. All wear goes by it, and so rust follows wear
  struct Place { uv: vec2f, dx: vec2f, dy: vec2f, at: vec3f, normal: vec3f, reach: f32, wide: vec4f,
    broad: vec4f, small: vec4f, grit: vec4f, fine: vec4f, runs: vec4f, weak: f32 }
`

const CHANCE = /* wgsl */ `
  fn chance(p: vec2f) -> f32 {
    var q = fract(p.xyx * vec3f(.1031, .1030, .0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
`
// Noise that comes back after one picture when it is baked, and only after 64 when it is not
const grain = repeat => /* wgsl */ `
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
  fn readRelief(picture: texture_2d<f32>, uv: vec2f, dx: vec2f, dy: vec2f) -> Pattern {
    let read = textureSampleGrad(picture, pictured, uv, dx, dy);
    let slope = (read.xy * 2. - 1.) * ${STEEPEST};
    // the mean of the squares less the square of the mean: what the smaller copies have evened out
    return Pattern(read.a, slope, max(read.z * ${STEEPEST * STEEPEST} - dot(slope, slope) - .0005, 0.));
  }
`
// <key>Relief(place), for whatever has a relief: here one of its pictures covers so many of the material's
const relief = ({ key, size }, whole, live) => {
  const [uv, dx, dy] = ['uv', 'dx', 'dy'].map(name => `place.${name} * ${(whole / size).toFixed(4)}`)
  return `fn ${key}Relief(place: Place) -> Pattern { return ${
    live ? `${key}Pattern(${uv}, max(abs(${dx}), abs(${dy})))` : `readRelief(${key}Picture, ${uv}, ${dx}, ${dy})`
  }; }`
}

// What every effect can use
const SHARED = size => /* wgsl */ `
  // lumps too small to be seen from here would flicker, and even out
  fn lookUp(place: ptr<function, Place>) {
    // turned, or the straight rows of the noise show along the edges of a wall
    let at = mat3x3f(.36, .48, -.8, -.8, .6, 0., .48, .64, .6) * (*place).at;
    // each is pushed aside a little by the larger one, or all lumps are equally round
    let wide = slowNoise(at * .047);
    let broad = slowNoise(at * .27 + (wide.xyz - .5) * .09);
    let small = slowNoise(at * 1.37 + (broad.xyz - .5) * .07);
    let grit = mix(vec4f(.5), slowNoise(at * 5.1 + (small.xyz - .5) * .05), 1. - smoothstep(.003, .012, (*place).reach));
    let fine = mix(vec4f(.5), slowNoise(at * 17.3), 1. - smoothstep(.0009, .0036, (*place).reach));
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
  // how much a value rises along u and v for every metre, from how it changes between dots
  fn rise(x: f32, y: f32, place: Place) -> vec2f {
    let right = place.dx * ${size};
    let down = place.dy * ${size};
    let turn = right.x * down.y - right.y * down.x;
    return vec2f(x * down.y - y * right.y, y * right.x - x * down.x) / select(turn, 1e-12, abs(turn) < 1e-12);
  }
`

export const effectsOf = ({ own, effects }) => [...own.map(effect => ({ effect, hold: 1 })), ...effects]

// Everything with a relief that this material needs: itself, what is under it, and some effects
export const reliefsOf =
  material => [material, ...material.under ? [material.under.material] : [],
    ...effectsOf(material).map(({ effect }) => effect).filter(({ pattern }) => pattern)]

// A look in the order the shader has it: colours first, four numbers each, then single numbers, filled up to whole fours
const namesOf = ({ settings }) => {
  const names = Object.keys(settings)
  return { colours: names.filter(name => settings[name].colours),
    numbers: names.filter(name => !settings[name].colours) }
}
const filled = numbers => [...numbers, ...Array(-numbers.length & 3).fill(0)]
const packedLook = (material, values) => {
  const { colours, numbers } = namesOf(material)
  return [...colours.flatMap(name => [...values[name], 1]), ...filled(numbers.map(name => values[name]))]
}
// values: the settings of the material and the amount of every effect
export const packed = (material,
  values) => [...packedLook(material, values), ...filled(effectsOf(material).map(({ effect }) => values[effect.name]))]

const lookName = ({ key }) => `${key[0].toUpperCase()}${key.slice(1)}Look`
const lookCode = material => {
  const { colours, numbers } = namesOf(material)
  return `struct ${lookName(material)} { ${
    [...colours.map(name => `${name}: vec4f`), ...numbers.map(name => `${name}: f32`)].join(', ')
  } }`
}
// Needs in the shader: dial (the settings), <key>Picture for every relief, pictured (their sampler) and slowNoise(at)
export const settingsCode = material =>
  `${lookCode(material)}
  struct Settings { look: ${lookName(material)}, ${
    effectsOf(material).map(({ effect }) => `${effect.name}: f32`).join(', ')
  } }`

const beneath = ({ material, look }) => {
  const { colours, numbers } = namesOf(material)
  const given = [...colours.map(name => `vec4f(${look[name].join(', ')}, 1.)`), ...numbers.map(name => look[name])]
  return `${lookCode(material)}
  ${material.surface}
  fn beneath(place: Place) -> Surface {
    return ${material.key}Surface(${material.key}Relief(place), ${lookName(material)}(${given.join(', ')}));
  }`
}
export const paintCode = (material, way) => {
  if (way === 'plain') {
    return `${KINDS}
  fn paint(place: Place) -> Surface { return Surface(vec3f(.5), .4, 1., .5, vec2f(0.), 0., 0., 0.); }
`
  }
  const live = way === 'live'
  const reliefs = reliefsOf(material)
  const effects = effectsOf(material)
  return [KINDS, CHANCE, live ? grain(64) : READ, ...live ? reliefs.map(({ pattern }) => pattern) : [],
    ...reliefs.map(each => relief(each, material.size, live)), material.surface,
    material.under ? beneath(material.under) : '', SHARED(material.size), ...effects.map(({ effect }) => effect.code),
    `fn paint(bare: Place) -> Surface {
    var place = bare;
    var made = ${material.key}Surface(${material.key}Relief(place), dial.look);
    // spotless: nothing to look up
    if (${effects.map(({ effect }) => `dial.${effect.name}`).join(' + ')} <= 0.) { return made; }
    lookUp(&place);
    ${effects.map(({ effect: { name }, hold }) => `made = ${name}(made, place, dial.${name}, ${hold});`).join('\n    ')}
    return made;
  }`].join('\n')
}

// thing: a material or an effect with a relief
export function bake(device, { key, pattern }) {
  const usage = GPUTextureUsage
  const texture = device.createTexture({ size: [PICTURE, PICTURE], format: 'rgba8unorm',
    mipLevelCount: levels(PICTURE, PICTURE),
    usage: usage.STORAGE_BINDING | usage.TEXTURE_BINDING | usage.RENDER_ATTACHMENT })
  const pass = computePass(device, `
    ${KINDS}
    ${CHANCE}
    ${grain(1)}
    ${pattern}
    @group(0) @binding(0) var made: texture_storage_2d<rgba8unorm, write>;
    @compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) {
      let dot1 = 1. / ${PICTURE}.;
      let all = ${key}Pattern((vec2f(id.xy) + .5) * dot1, vec2f(dot1));
      let steep = (dot(all.slope, all.slope) + all.lost) / ${STEEPEST * STEEPEST};
      textureStore(made, id.xy, vec4f(all.slope / ${STEEPEST} * .5 + .5, steep, all.height));
    }
  `, `baking ${key}`)
  const enc = device.createCommandEncoder()
  pass.run(enc, [texture.createView({ baseMipLevel: 0, mipLevelCount: 1 })], PICTURE / 8, PICTURE / 8)
  device.queue.submit([enc.finish()])
  shrink(device, texture)
  return texture
}
