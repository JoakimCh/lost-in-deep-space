// Puts a material and its shared effects together into one shader function, paint(place), and bakes the pictures that it
// reads its reliefs from. Knows nothing about shapes, light or the page (stage.js, lab.js).
import { computePass, levels, shrink } from '../lib/gpu.js'
import { WORN_MAP } from './effects/worn.js'
import { CHANCE, GRAIN, SLOW_NOISE } from './noise.js'

export const STEEPEST = .5 // the steepest slope a baked picture can hold

const KINDS = /* wgsl */ `
  // height: 0 to 1. slope: how much it rises along u and v. lost: the unevenness that is too fine to be seen from here,
  // as the mean square of its slope. It has not gone: it makes the surface duller (stage.js)
  struct Pattern { height: f32, slope: vec2f, lost: f32 }
  // bare: how much its metal lies open to the damp. catches: how well dirt holds on here. Under 0 it is
  // freshly scratched, and there is none
  struct Surface { colour: vec3f, dull: f32, metal: f32, height: f32, slope: vec2f, lost: f32, bare: f32, catches: f32 }
  // at: where in the ship, in metres. dx, dy: how uv changes from dot to dot. reach: how many metres one dot covers.
  // blur: how softly a sharp edge has to end here, in metres, so that it does not flicker
  // The slow noise of noise.js, read once for all effects, four values each: lumps of 70 cm (wide), 12 cm (broad), 2 cm
  // (small), 6 mm (grit) and 2 mm (fine), and drawn out downwards (runs)
  // weak: where things give way first, about -.8 to .8. All wear goes by it, and so rust follows wear
  // touched: where hands and feet come, 0 to about 1. sheltered: where they do not and dirt stays. Both are up to the shape
  // hit: how a blow has bent it, and how hard it was (effects/dents.js)
  // living: 1 where flesh grows instead of moss, in the foul parts of the ship
  struct Place { uv: vec2f, dx: vec2f, dy: vec2f, at: vec3f, normal: vec3f, reach: f32, blur: f32, wide: vec4f,
    broad: vec4f, small: vec4f, grit: vec4f, fine: vec4f, runs: vec4f, weak: f32,
    touched: f32, sheltered: f32, hit: vec3f, living: f32 }
  // one surface in place of the other: all of it, so that nothing is forgotten
  fn instead(was: Surface, by: Surface, much: f32) -> Surface {
    return Surface(mix(was.colour, by.colour, much), mix(was.dull, by.dull, much), mix(was.metal, by.metal, much),
      mix(was.height, by.height, much), mix(was.slope, by.slope, much), mix(was.lost, by.lost, much),
      mix(was.bare, by.bare, much), mix(was.catches, by.catches, much));
  }
`

// layers: all reliefs lie in one picture with so many layers, by key, as in the game. Without: each in its own
const readCode = layers => /* wgsl */ `
  fn readRelief(${layers ? 'layer: i32' : 'picture: texture_2d<f32>'}, uv: vec2f, dx: vec2f, dy: vec2f) -> Pattern {
    let read = textureSampleGrad(${layers ? 'reliefs, pictured, uv, layer' : 'picture, pictured, uv'}, dx, dy);
    let slope = (read.xy * 2. - 1.) * ${STEEPEST};
    // the mean of the squares less the square of the mean: what the smaller copies have evened out
    return Pattern(read.a, slope, max(read.z * ${STEEPEST * STEEPEST} - dot(slope, slope) - .0005, 0.));
  }
`
// <key>Relief(place), for whatever has a relief: here one of its pictures covers so many of the material's
const relief = ({ key, size, reading = '' }, whole, layers) => {
  const given = ['uv', 'dx', 'dy'].map(name => `place.${name} * ${(whole / size).toFixed(4)}`)
  return `fn ${key}Relief(place: Place) -> Pattern { return readRelief(${layers ? layers[key] : `${key}Picture`}, ${
    given.join(', ')
  }); }
  ${reading}`
}

// What every effect can use
const SHARED = size => /* wgsl */ `
  ${WORN_MAP}
  // how much of this dot is covered by what ends so many metres from here: more than 0 inside it
  fn covered(inside: f32, place: Place) -> f32 { return clamp(inside / place.blur + .5, 0., 1.); }
  // the same for a thin line, off metres away and half so wide to each side. Thinner than a dot it gets fainter
  fn lineOf(off: f32, half: f32, place: Place) -> f32 {
    return covered(half - off, place) * min(half * 2. / place.blur, 1.);
  }
  // how light the eye finds it
  fn lightOf(colour: vec3f) -> f32 { return dot(colour, vec3f(.25, .6, .15)); }
  // The edge where something has come off: broken is a map that is over 0 where it has. inside: how many metres from the
  // edge, over 0 in the hole. into: which way the hole lies, 1 long, and shorter
  // the less of the edge can be seen. gone: how much of this dot has come off
  // least: how much the map rises in a metre at the very least, or a flat one would have its edges far away
  struct Edge { inside: f32, into: vec2f, gone: f32 }
  fn edgeOf(broken: f32, place: Place, least: f32) -> Edge {
    let climb = rise(dpdx(broken), dpdy(broken), place);
    let steep = max(length(climb), least);
    // where the map jumps from dot to dot, the edge is thinner than a dot: its direction is chance, and showed as blocks
    let seen = smoothstep(.09, .02, length(climb) * place.blur);
    return Edge(broken / steep, climb / steep * seen, covered(broken / steep, place));
  }
  // Scratches from accidents: something heavy bumped into it or slid past. Few, each its own way, deep where it hit and
  // running out. At most one in every square, lying anywhere in it. many: how many of the squares have one, 0 to 1.
  // Gives its slope, and how much of it is here
  fn scratch(place: Place, cells: f32, many: f32) -> vec3f {
    let p = place.uv * cells;
    let cell = floor(p);
    let dice = chances(cell + 3.7);
    if (dice.x > many) { return vec3f(0.); }
    let more = chances(cell + 41.9);
    let turn = dice.y * 6.283;
    let along = vec2f(cos(turn), sin(turn));
    let half = .05 + .4 * dice.z * dice.w;
    let middle = (more.xy - .5) * (.96 - 2. * half);
    let away = p - cell - .5 - middle;
    let far = dot(away, along) / half;
    if (abs(far) > 1.) { return vec3f(0.); }
    let bent = (more.z - .5) * .25 * half * (far * far - .3);
    let beside = (dot(away, vec2f(-along.y, along.x)) - bent) * ${size} / cells;
    // how hard it pressed: suddenly there, less and less, and it skips a little. Hairs, and now and then a broad gouge
    let pressed = smoothstep(-1., -.85, far) * (1. - far) * .5 * smoothstep(.25, .5, place.fine.x + .3 - far * .15);
    let broad = (.0003 + .0026 * more.w * more.w * more.w) * (.3 + pressed) * (.5 + place.grit.y);
    let wide = max(broad, place.reach);
    let deep = smoothstep(1., .5, abs(beside) / wide) * min(pressed * 1.6, 1.) * broad / wide;
    return vec3f(vec2f(-along.y, along.x) * sign(beside) * deep * .5, deep);
  }
  fn scratches(place: Place, amount: f32) -> vec3f {
    // from afar there is nothing to see of them
    let seen = smoothstep(.006, .003, place.reach);
    if (seen <= 0.) { return vec3f(0.); }
    return scratch(place, 2.6, amount * .6) * seen;
  }
  // how much a value rises along u and v for every metre, from how it changes between dots
  fn rise(x: f32, y: f32, place: Place) -> vec2f {
    let right = place.dx * ${size};
    let down = place.dy * ${size};
    let turn = right.x * down.y - right.y * down.x;
    return vec2f(x * down.y - y * right.y, y * right.x - x * down.x) / select(turn, 1e-12, abs(turn) < 1e-12);
  }
`

const effectsOf = ({ own, effects }) => [...own.map(effect => ({ effect })), ...effects]
// All that a room has to say about the years, 0 to 1 each. Every material answers in its own way
export const AMOUNTS = ['wear', 'damp', 'moss']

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
  values) => [...packedLook(material, values), ...filled(AMOUNTS.map(name => values[name]))]

// The settings a material starts with, as WGSL, for whoever fills them in for each surface
export const startOf = material => {
  const { settings } = material
  const values = Object.fromEntries(
    Object.entries(settings).map(([name, { colours, value }]) => [name, colours ? Object.values(colours)[0] : value])
  )
  return `Settings(${lookWith(material, values)}, ${AMOUNTS.map(() => '0.').join(', ')})`
}

const lookName = ({ key }) => `${key[0].toUpperCase()}${key.slice(1)}Look`
const lookCode = material => {
  const { colours, numbers } = namesOf(material)
  return `struct ${lookName(material)} { ${
    [...colours.map(name => `${name}: vec4f`), ...numbers.map(name => `${name}: f32`)].join(', ')
  } }`
}
// What was picked from a list. Every pick has a shader of its own, in which the others do not stand: eight ways to lay tiles
// cost a millisecond as long as every dot had to ask which one it was. What has no number here is only known to each surface
const picked = ({ settings }, values) =>
  Object.entries(settings).filter(([name, { choices }]) => choices && typeof values[name] === 'number').map((
    [name]
  ) => [name, values[name]])
export const shaderOf = (material, values) => [material.key, ...picked(material, values).flat()].join(' ')

// Needs in the shader: <key>Picture for every relief, or reliefs if they are layers of one; pictured (their sampler),
// noise and smoothly
// paint(place, settings): everything reads the settings as dial, where the picks are fixed
export const settingsCode = material =>
  `${lookCode(material)}
  struct Settings { look: ${lookName(material)}, ${AMOUNTS.map(name => `${name}: f32`).join(', ')} }
  var<private> dial: Settings;`

const lookWith = (material, look) => {
  const { colours, numbers } = namesOf(material)
  const given = [...colours.map(name => `vec4f(${look[name].join(', ')}, 1.)`), ...numbers.map(name => look[name])]
  return `${lookName(material)}(${given.join(', ')})`
}
const beneath = ({ material, look }) => {
  return `${lookCode(material)}
  ${material.surface}
  fn beneath(place: Place) -> Surface {
    return ${material.key}Surface(${material.key}Relief(place), ${lookWith(material, look)}, place);
  }`
}
// an even grey without any of it: what the light alone costs
export const GREY = `${KINDS}
  fn paint(place: Place, settings: Settings) -> Surface { return Surface(vec3f(.5), .4, 1., .5, vec2f(0.), 0., 0., 0.); }
`
export const paintCode = (material, values, layers) => {
  const reliefs = reliefsOf(material)
  const effects = effectsOf(material)
  // How much there is of it: what its slider says, or what another one brings along. Where it has long been damp, moss comes
  // by itself, late and little
  const much = name =>
    [...Object.entries(material.along?.[name] ?? {}).map(([by, times]) => `min(dial.${by} * ${times}, 1.)`),
      ...name === 'moss' ? ['(dial.damp - .5) * .6'] : []].reduce((most, each) => `max(${most}, ${each})`,
        `dial.${name}`)
  const { last = '' } = material // what comes after all effects
  const done = last ? `${material.key}Last(made, place)` : 'made'
  return [KINDS, CHANCE, readCode(layers), ...reliefs.map(each => relief(each, material.size, layers)),
    material.surface, last, material.under ? beneath(material.under) : '', SLOW_NOISE, SHARED(material.size),
    ...effects.map(({ effect }) => effect.code), `fn paint(bare: Place, settings: Settings) -> Surface {
    var place = bare;
    dial = settings;
    ${picked(material, values).map(([name, value]) => `dial.look.${name} = ${value.toFixed(1)};`).join(' ')}
    var made = ${material.key}Surface(${material.key}Relief(place), dial.look, place);
    // spotless: nothing to look up
    if (${AMOUNTS.map(name => `dial.${name}`).join(' + ')} <= 0.) { return ${done}; }
    lookUp(&place);
    ${
    effects.filter(({ effect }) => effect.first).map(({ effect: { first, by = 'wear' } }) =>
      `${first}(&place, ${much(by)});`
    )
      .join('\n    ')
  }
    ${
    effects.map(({ effect: { name, by = 'wear' }, hold, when }) =>
      `if (${much(by)} > 0.${when ? ` && ${when}` : ''}) { made = ${name}(made, place, ${much(by)}${
        hold === undefined ? '' : `, ${hold}`
      }); }`
    ).join(
      '\n    '
    )
  }
    return ${done};
  }`].join('\n')
}

// thing: a material or an effect with a relief. across: how many dots
export function bake(device, { key, pattern }, across = 1024) {
  const usage = GPUTextureUsage
  const texture = device.createTexture({ size: [across, across], format: 'rgba8unorm',
    mipLevelCount: levels(across, across),
    usage: usage.STORAGE_BINDING | usage.TEXTURE_BINDING | usage.RENDER_ATTACHMENT | usage.COPY_SRC })
  const pass = computePass(device, `
    ${KINDS}
    ${CHANCE}
    ${GRAIN}
    ${pattern}
    @group(0) @binding(0) var made: texture_storage_2d<rgba8unorm, write>;
    @compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) {
      let dot1 = 1. / ${across}.;
      let all = ${key}Pattern((vec2f(id.xy) + .5) * dot1, vec2f(dot1));
      let steep = (dot(all.slope, all.slope) + all.lost) / ${STEEPEST * STEEPEST};
      textureStore(made, id.xy, vec4f(all.slope / ${STEEPEST} * .5 + .5, steep, all.height));
    }
  `, `baking ${key}`)
  const enc = device.createCommandEncoder()
  pass.run(enc, [texture.createView({ baseMipLevel: 0, mipLevelCount: 1 })], across / 8, across / 8)
  device.queue.submit([enc.finish()])
  shrink(device, texture)
  return texture
}
