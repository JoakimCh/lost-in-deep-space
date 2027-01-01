// Puts a material and its shared effects together into one shader function, paint(place), in one of three ways:
//   baked   every relief is read from a picture that was made once
//   live    every relief is worked out for every dot
//   plain   an even grey, without any of it: what the light alone costs
// And bakes those pictures. Knows nothing about shapes, light or the page (stage.js, lab.js).
import { computePass, levels, shrink } from '../lib/gpu.js'
import { CHANCE, grain, SLOW_NOISE } from './noise.js'

const PICTURE = 1024 // dots across, as in the game on a computer
const STEEPEST = .5 // the steepest slope a baked picture can hold

const KINDS = /* wgsl */ `
  // height: 0 to 1. slope: how much it rises along u and v. lost: the unevenness that is too fine to be seen from here,
  // as the mean square of its slope. It has not gone: it makes the surface duller (stage.js)
  struct Pattern { height: f32, slope: vec2f, lost: f32 }
  // bare: how much its metal lies open to the damp. catches: how well dirt holds on here, in a scratch or along an edge
  struct Surface { colour: vec3f, dull: f32, metal: f32, height: f32, slope: vec2f, lost: f32, bare: f32, catches: f32 }
  // at: where in the ship, in metres. dx, dy: how uv changes from dot to dot. reach: how many metres one dot covers
  // The slow noise of noise.js, read once for all effects, four values each: lumps of 70 cm (wide), 12 cm (broad), 2 cm
  // (small), 6 mm (grit) and 2 mm (fine), and drawn out downwards (runs)
  // weak: where things give way first, about -.8 to .8. All wear goes by it, and so rust follows wear
  // touched: where hands and feet come, 0 to about 1. sheltered: where they do not and dirt stays. Both are up to the shape
  struct Place { uv: vec2f, dx: vec2f, dy: vec2f, at: vec3f, normal: vec3f, reach: f32, wide: vec4f,
    broad: vec4f, small: vec4f, grit: vec4f, fine: vec4f, runs: vec4f, weak: f32,
    touched: f32, sheltered: f32 }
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
  // Scuffs: fine lines that lie together, all about the same way, as something dragged past leaves them. One line in every
  // long narrow cell at most, and every row of cells is pushed along, or the cells would show. along: which way they go.
  // many: 0 to 1. Gives their slope, and how much of a line is here
  fn scuff(place: Place, along: vec2f, cells: vec2f, many: f32) -> vec3f {
    if (many <= 0.) { return vec3f(0.); }
    let across = vec2f(-along.y, along.x);
    var p = vec2f(dot(place.uv, along), dot(place.uv, across) + (place.broad.x - .5) * .05) * cells;
    let row = floor(p.y);
    p.x += chance(vec2f(row, cells.y)) * 9.;
    let cell = vec2f(floor(p.x), row);
    if (chance(cell + 3.7) > many) { return vec3f(0.); }
    let half = .1 + .38 * chance(cell + 29.1);
    let far = (fract(p.x) - .5 - (chance(cell + 17.3) - .5) * (1. - 2. * half)) / half;
    let beside = (fract(p.y) - .5 - (chance(cell + 41.9) - .5) * .8) * ${size} / cells.y;
    // a fifth of a millimetre wide, or one dot where that is more, and then weaker
    let wide = max(.0002, place.reach);
    let deep = max(1. - abs(beside) / wide, 0.) * max(1. - far * far, 0.) * (.3 + .7 * chance(cell + 61.3)) * .0002 / wide;
    return vec3f(across * sign(beside) * deep * .3, deep);
  }
  fn scuffs(place: Place, amount: f32) -> vec3f {
    let here = amount * .7;
    let all = scuff(place, vec2f(.94, .34), vec2f(5., 150.), here * smoothstep(.5, .75, place.broad.x)) +
      scuff(place, vec2f(.98, -.2), vec2f(9., 260.), here * smoothstep(.45, .7, place.broad.w)) +
      scuff(place, vec2f(.5, -.87), vec2f(7., 190.), here * smoothstep(.55, .8, place.broad.z));
    return vec3f(all.xy, min(all.z, 1.));
  }
  // how much a value rises along u and v for every metre, from how it changes between dots
  fn rise(x: f32, y: f32, place: Place) -> vec2f {
    let right = place.dx * ${size};
    let down = place.dy * ${size};
    let turn = right.x * down.y - right.y * down.x;
    return vec2f(x * down.y - y * right.y, y * right.x - x * down.x) / select(turn, 1e-12, abs(turn) < 1e-12);
  }
`

const effectsOf = ({ own, effects }) => [...own.map(effect => ({ effect, hold: 1 })), ...effects]
// those with an amount of their own. The others come along with one of these
export const slidersOf = material => effectsOf(material).filter(({ by }) => !by)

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
  values) => [...packedLook(material, values), ...filled(slidersOf(material).map(({ effect }) => values[effect.name]))]

const lookName = ({ key }) => `${key[0].toUpperCase()}${key.slice(1)}Look`
const lookCode = material => {
  const { colours, numbers } = namesOf(material)
  return `struct ${lookName(material)} { ${
    [...colours.map(name => `${name}: vec4f`), ...numbers.map(name => `${name}: f32`)].join(', ')
  } }`
}
// Needs in the shader: dial (the settings), <key>Picture for every relief, pictured (their sampler), noise and smoothly
export const settingsCode = material =>
  `${lookCode(material)}
  struct Settings { look: ${lookName(material)}, ${
    slidersOf(material).map(({ effect }) => `${effect.name}: f32`).join(', ')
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
    material.under ? beneath(material.under) : '', SLOW_NOISE, SHARED(material.size),
    ...effects.map(({ effect }) => effect.code), `fn paint(bare: Place) -> Surface {
    var place = bare;
    var made = ${material.key}Surface(${material.key}Relief(place), dial.look);
    // spotless: nothing to look up
    if (${slidersOf(material).map(({ effect }) => `dial.${effect.name}`).join(' + ')} <= 0.) { return made; }
    lookUp(&place);
    ${
    effects.map(({ effect: { name }, hold, by = name }) => `made = ${name}(made, place, dial.${by}, ${hold});`).join(
      '\n    '
    )
  }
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
