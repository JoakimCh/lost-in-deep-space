// Metal: rolled, brushed or polished, in any colour. Clean: whatever happens to it later is an effect.
//
// What a material file says (put together in ../paint.js):
//   key          what its functions in the shader begin with
//   name, size   size: how many metres one baked picture of it covers
//   settings     what can be changed while one looks. { words, colours } is a colour, { words, from, to, value } a number.
//                The shader gets them together, as a <Key>Look
//   under        what shows where it has come off: { material, look }, look being the settings of that one. The effects
//                find it as beneath(place)
//   own          effects that only this material has, written like the shared ones. They come first. Wear is always one
//                of them, by the name of wear: every material wears in its own way
//   effects      which shared effects it takes (../effects), one on top of the other, and how well each gets hold of it.
//                not: the colours that it never happens to
//   pattern      fn <key>Pattern(uv, wide) -> Pattern: its relief. This, and only this, is what gets baked. The shader way
//                works it out for every dot instead, so both show the same. uv counts in pictures, wide is how much of
//                one a dot covers
//   surface      fn <key>Surface(relief, look) -> Surface: what that looks like. Worked out for every dot in both ways,
//                so colour and the like can change without baking anew
import { DIRT } from '../effects/dirt.js'
import { RUST } from '../effects/rust.js'

// Rubbed and scratched. The brushing goes first, and bare spots are where rust starts
const WEAR = {
  name: 'wear',
  words: 'Worn',
  code: /* wgsl */ `
  fn wear(was: Surface, place: Place, amount: f32, hold: f32) -> Surface {
    if (amount <= 0.) { return was; }
    let worn = smoothstep(-.2, .35, place.weak + amount * 1.2 - .85);
    let marks = scratch(place, 5., amount) + scratch(place, 13., amount) + scratch(place, 31., amount);
    let cut = min(marks.z, 1.);
    var now = was;
    now.colour = was.colour * (1. - worn * (.1 + .25 * place.small.x)) * (1. + cut * .25);
    now.dull = mix(mix(was.dull, .42 + .25 * place.grit.y, worn), .3, cut * .6);
    now.slope = was.slope * (1. - worn * .75) + marks.xy;
    now.lost = was.lost * (1. - worn * .5) + cut * .004;
    now.bare = was.bare + (1. - was.bare) * max(worn, cut * .5);
    now.rubbed = worn;
    return now;
  }
  // at most one scratch in every cell, and none that leaves it. Gives its slope, and how much of it is here
  fn scratch(place: Place, cells: f32, amount: f32) -> vec3f {
    let p = place.uv * cells;
    let cell = floor(p);
    if (chance(cell + 3.7) > amount * .8 + place.weak * .3) { return vec3f(0.); }
    let turn = (chance(cell + 17.3) - .5) * 2.4;
    let along = vec2f(cos(turn), sin(turn));
    let inCell = p - cell - .5;
    let far = dot(inCell, along);
    let bent = (chance(cell + 41.9) - .5) * .5;
    let beside = dot(inCell, vec2f(-along.y, along.x)) - bent * (far * far - .06);
    let half = .15 + .28 * chance(cell + 29.1);
    // a third of a millimetre wide, or one dot where that is more, and then weaker
    let metres = .5 / cells;
    let wide = max(.00035, place.reach);
    let deep = max(1. - abs(beside) * metres / wide, 0.) * (1. - smoothstep(half * .6, half, abs(far))) * .00035 / wide;
    return vec3f(vec2f(-along.y, along.x) * sign(beside) * deep * .35, deep);
  }
`
}

export const METAL = {
  key: 'metal',
  name: 'Metal',
  size: .5,
  settings: {
    colour: { words: 'Colour',
      colours: { steel: [.56, .55, .53], aluminium: [.78, .79, .8], dark: [.2, .2, .21], brass: [.72, .5, .2],
        copper: [.75, .36, .22] } },
    dull: { words: 'Dull', from: .12, to: .9, value: .36 },
    brushed: { words: 'Brushed', from: 0, to: 1, value: .5 }
  },
  own: [WEAR],
  effects: [{ effect: RUST, hold: 1, not: ['aluminium', 'brass', 'copper'] }, { effect: DIRT, hold: .7 }],
  pattern: /* wgsl */ `
  // brush strokes: long along u, from 8 mm down to a third of a millimetre wide. The finest are finer than a baked picture
  // can hold
  fn metalPattern(uv: vec2f, wide: vec2f) -> Pattern {
    var all = Pattern(.5, vec2f(0.), 0.);
    addStrokes(&all, uv, wide, vec2f(2., 60.), .34, .045);
    addStrokes(&all, uv, wide, vec2f(5., 190.), .34, .06);
    addStrokes(&all, uv, wide, vec2f(12., 480.), .22, .065);
    addStrokes(&all, uv, wide, vec2f(30., 1400.), .1, .065);
    return all;
  }
  fn addStrokes(all: ptr<function, Pattern>, uv: vec2f, wide: vec2f, cells: vec2f, high: f32, steep: f32) {
    let some = grain(uv, cells, wide);
    (*all).height += some.height * high;
    (*all).slope += some.slope * vec2f(cells.x / cells.y, 1.) * steep;
    (*all).lost += some.lost * steep * steep;
  }
`,
  surface: /* wgsl */ `
  fn metalSurface(relief: Pattern, look: MetalLook) -> Surface {
    let stroke = (relief.height - .5) * look.brushed;
    var made: Surface;
    made.colour = look.colour.rgb * (1. + stroke * .25);
    made.dull = clamp(look.dull - stroke * .2, .05, 1.);
    made.metal = 1.;
    made.height = relief.height;
    made.slope = relief.slope * look.brushed;
    made.lost = relief.lost * look.brushed * look.brushed;
    made.bare = .7; // its skin still keeps some of the damp off, until that is worn away
    return made;
  }
`
}
